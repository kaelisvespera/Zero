const maxEdits = 256;
function matches(a, b, budget) {
    let start = 0, endA = a.length, endB = b.length;
    while (start < endA && start < endB && a[start] === b[start])
        start++;
    while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
        endA--;
        endB--;
    }
    const runs = [];
    if (start)
        runs.push([0, 0, start]);
    if (start < endA && start < endB && Math.max(endA, endB) - start > 1 &&
        budget.left > 0 && Math.abs(endA - endB) <= maxEdits) {
        const frontier = new Map([[1, { x: start, run: null }]]);
        search: for (let d = 0; d <= maxEdits; d++) {
            for (let k = -d; k <= d; k += 2) {
                if (--budget.left < 0)
                    break search;
                const del = frontier.get(k - 1), ins = frontier.get(k + 1);
                const down = k === -d || (k !== d && del.x < ins.x);
                const prev = down ? ins : del;
                const from = prev.x + (down ? 0 : 1);
                let x = from, y = x - k;
                while (x < endA && y < endB && a[x] === b[y]) {
                    if (--budget.left < 0)
                        break search;
                    x++;
                    y++;
                }
                const run = x === from ? prev.run : { span: [from, from - k, x - from], prev: prev.run };
                frontier.set(k, { x, run });
                if (x >= endA && y >= endB) {
                    const path = [];
                    for (let r = run; r; r = r.prev)
                        path.push(r.span);
                    runs.push(...path.reverse());
                    break search;
                }
            }
        }
    }
    runs.push([endA, endB, a.length - endA]);
    return runs;
}
let segmenter;
function chars(text) {
    if (typeof Intl.Segmenter === 'function' && /[\u{10000}-\u{10ffff}\u200d\p{Mark}]/u.test(text)) {
        segmenter ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' });
        return Array.from(segmenter.segment(text), s => s.segment);
    }
    return Array.from(text);
}
export function textDiff(a, b, workLimit = 250000) {
    if (a === b)
        return [{ a, b, same: true }];
    const parts = [], budget = { left: workLimit };
    const lines = s => s.match(/[^\n]*\n|[^\n]+/g) || [];
    function compare(left, right, byLine) {
        let i = 0, j = 0;
        for (const [x, y, n] of matches(left, right, budget)) {
            if (i < x || j < y) {
                const oldText = left.slice(i, x).join(''), newText = right.slice(j, y).join('');
                if (byLine && x - i === y - j && x - i > 1 && x - i <= 2000) {
                    for (let k = 0; k < x - i; k++)
                        compare(chars(left[i + k]), chars(right[j + k]), false);
                }
                else if (byLine && oldText && newText) {
                    compare(chars(oldText), chars(newText), false);
                }
                else {
                    parts.push({ a: oldText, b: newText, same: false });
                }
            }
            if (n) {
                const same = left.slice(x, x + n).join('');
                parts.push({ a: same, b: same, same: true });
            }
            i = x + n;
            j = y + n;
        }
    }
    compare(lines(a), lines(b), true);
    return parts;
}
