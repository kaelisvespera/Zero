import { T as __xT } from "../../textTable.js?v=1.2.0";
import { textDiff } from "../../core/text-diff.js?v=1.2.0";
import { esc, head, segments, empty, caption, selectSegment } from "../../shared/ui/controls.js?v=1.2.0";
import { pruneManualLinks, compareEntries } from "./match.js?v=1.2.0";
import { showComparisonDetail } from "./detail.js?v=1.2.0";
import { showManualLinksManager } from "./links.js?v=1.2.0";
import { showContrastSummaryModal } from "./summary.js?v=1.2.0";
import { renderGroups, groupTools } from "../../shared/ui/group-list.js?v=1.2.0";
import { update } from "./sync.js?v=1.2.0";
const marks = { same: [__xT("b08fGdFp"), ''], changed: [__xT("2i5mAbto"), 'st-warn'], onlyA: [__xT("WNWGjz"), 'st-del'], onlyB: [__xT("Z_TV92"), 'st-add'] };
function detail(x, a, b, mobile) {
    const parts = textDiff(String(x.a?.content ?? ''), String(x.b?.content ?? ''));
    const part = (key, side, name, css) => {
        const p = x[key];
        const html = !p ? __xT("yFkeJ3g4CvG8JKwYH8Fjw0") : parts.map(r => !r[key] ? '' : r.same ? esc(r[key]) : `<span class="inline-${css}">${esc(r[key])}</span>`).join('') || __xT("v8XE5ZuaT1qRj9GO");
        const label = side + __xT("3FDRl_lT") + name + (p ? ' / ' + (p.name || p.identifier) : '');
        return `<section class="z8-side"><div class="panel-meta" title="${esc(label)}">${esc(label)}</div>
            <div class="preview-block" tabindex="0" aria-label="${side}${__xT("uwofxVeHYHbcsz")}${html}</div></section>`;
    };
    return `<div class="panel-head"><div><h2 class="panel-title">${esc(x.name)}</h2>
        <div class="panel-meta">${esc(x.a ? x.left : x.right)}${__xT("3FDRl_lT")}${x.changes.join(__xT("hr3")) || marks[x.kind][0]}</div></div>
        ${mobile ? __xT("I-SZ2SVwlR9dGXSdWx3NI3d73EhIhAtru4jiepUISkM8KXlfU9lo8W3AZx5cHfozdb1DRptLBwkW3tkZachyC-AG60dFyl9JYaszMuqSxiaftIV1Ob49mWTLQ60") : ''}</div>
        <div class="panel-body z8-pair">${part('a', 'A', a, 'del')}${part('b', 'B', b, 'add')}</div>`;
}
const total = title => head(title, `<div class="pair-end"><span class="panel-meta num"></span></div>`);
export async function comparePage(page) {
    const { main, picker, pick, mobile, signal, state: s } = page;
    const catalog = JSON.stringify(page.names);
    if (catalog !== s.catalog) {
        pruneManualLinks(page.names);
        s.catalog = catalog;
    }
    const a = pick('left'), b = pick('right', a);
    s.filter ??= 'all';
    const field = (side, key, name) => `<label class="field-inline"><span class="field-label">${side}</span>${picker(key, __xT("015IU4rzcpj7sz") + side, name)}</label>`;
    main.innerHTML = `<div class="control-bar">${field(__xT("8F5gV0"), 'left', a)}${field(__xT("8uU-aK"), 'right', b)}
        ${segments('filter', [['all', __xT("vNFnf2")], ['diff', __xT("U2ufGdFp")], ['onlyB', __xT("Z_TV92")], ['onlyA', __xT("WNWGjz")]], s.filter)}</div>
        <div class="split-grid"><section class="group-panel">${total(__xT("w3RiU9QxIV1"))}<div class="list-rows">${empty(__xT("yUn4OLjCGUjmhHHh8s2"))}</div></section>
        <section class="group-panel" data-detail hidden></section></div>`;
    const list = main.querySelector('.list-rows'), pane = main.querySelector('[data-detail]');
    if (!b || a === b) {
        list.innerHTML = empty(__xT("Vn0cOo9RH4-hm62lHa5_O_1A6z1"));
        return;
    }
    page.actions.push([__xT("irCi1eAUgyJ7Wcg4tCc"), () => { page.select('left', b); page.select('right', a); page.redraw(); }]);
    const result = await compareEntries(a, b, signal);
    if (signal.aborted)
        return;
    const rows = result.allItems;
    for (const x of rows)
        x.name = x.a?.name || x.b?.name || x.idA || x.idB;
    let scroll = 0, selected, filtered = [];
    if (s.pair !== JSON.stringify([a, b])) {
        s.pair = JSON.stringify([a, b]);
        s.expanded = new Set();
        s.id = null;
        s.search = '';
    }
    function query() {
        const box = page.sheet(__xT("L619Y9sf0LFHnSPW"), __xT("K6qDKIKRvnM3Mb01Stc6RmjOKM7soIVofdUtnWRwYJz-0pgU_xhnAQFxZHWSmFE8fD-MbKG1J34PZQocMDSPpDKV-j7U9E8cZpCAm9KDJqutxjzAuyGaKzSeoHeM7IwLRWmDA4S_45bzmvk18GX7hENQ-mR-1Dqe0Rk6pG8WzkqIzaU2") + esc(s.search) + '">', __xT("Lk4igEKK46fiO4YNx1T0LT64PYfJa34U_SpAPyFidthSddBIbyvT4sxGDjtM3No0gfNPx8mFeX4GW50ZgZLrHi_ZZst971B9bY5oTNUinSXoFIOkVymfNRtfZQmjmHRc6gMJctFVmQl_7yYUgd-BTsaiiyQStiJ4suPS1VsFxwfJ1v6BShucz04fZgV6MdnCynI_Gd8awjgYc-WlplXwp43tURWkNie9Talbk7gRNKH8nGEpXrgNPeidzfuUqeDryOHUOg83mi0kLwPAI1oZ_e9aY_b"));
        const input = box.querySelector('input');
        const run = value => { s.search = value.trim().toLowerCase(); page.dismiss(); draw(); };
        box.querySelector('[data-clear]').onclick = () => run('');
        box.querySelector('[data-search]').onclick = () => run(input.value);
        input.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing)
            run(input.value); };
    }
    function close() {
        list.parentElement.hidden = false;
        pane.hidden = true;
        pane.replaceChildren();
        main.scrollTop = scroll;
        list.querySelector('.is-selected')?.focus({ preventScroll: true });
    }
    function preview(index, btn) {
        selected = index;
        const x = rows[selected];
        list.querySelector('.is-selected')?.classList.remove('is-selected');
        btn?.classList.add('is-selected');
        s.id = x.idA ?? x.idB;
        pane.innerHTML = detail(x, a, b, mobile);
        const compare = document.createElement('button');
        compare.className = 'z4-more';
        compare.textContent = __xT("z18TRX6N2xplb0");
        compare.onclick = () => showComparisonDetail(filtered.indexOf(selected), filtered.map(i => rows[i]));
        pane.querySelector('.panel-head').append(compare);
        pane.hidden = false;
        if (mobile) {
            scroll = main.scrollTop;
            list.parentElement.hidden = true;
            main.scrollTop = 0;
            pane.querySelector('[data-list]').onclick = close;
        }
    }
    function draw() {
        let count = 0;
        if (mobile && !pane.hidden)
            close();
        list.classList.toggle('z4-list-big', rows.length > 60);
        let chosen;
        filtered = [];
        for (const [i, x] of rows.entries()) {
            if (s.search && ![x.name, x.b?.name, x.a?.content, x.b?.content].some(t => String(t ?? '').toLowerCase().includes(s.search)))
                continue;
            if (s.filter !== 'all' && (s.filter === 'diff' ? x.kind === 'same' : s.filter !== x.kind))
                continue;
            if ((x.idA ?? x.idB) === s.id)
                chosen = count;
            count++;
            filtered.push(i);
        }
        selected = filtered[chosen ?? 0];
        renderGroups(list, filtered, i => {
            const x = rows[i];
            const [mark, css] = marks[x.kind];
            return `<button class="list-row${selected === i ? ' is-selected' : ''}" data-diff-select="${i}">${caption(x.name, s.grouped ? '' : x.a ? x.left : x.right)}<span class="row-aside ${css}">${mark}</span></button>`;
        }, i => rows[i].a ? rows[i].left : rows[i].right, s);
        main.querySelector('.panel-meta').textContent = count + __xT("Wi0UJ2");
        if (!mobile) {
            pane.hidden = false;
            if (count)
                preview(selected, list.querySelector('.is-selected'));
            else
                pane.innerHTML = empty(__xT("_DmS6eG5kT1bm3T2OXMFj1rXnTWusEu5"));
        }
    }
    list.onclick = e => { const btn = e.target.closest('[data-diff-select]'); if (btn)
        preview(+btn.dataset.diffSelect, btn); };
    main.querySelector('.segmented').onclick = e => {
        const btn = e.target.closest('[data-filter]');
        if (btn && s.filter !== btn.dataset.filter) {
            s.filter = btn.dataset.filter;
            selectSegment(btn);
            draw();
        }
    };
    page.actions.push([__xT("FAwMZGHyF9x"), query], ...groupTools(s, draw, list), [__xT("eh-_ltp3x3z"), showManualLinksManager], [__xT("nl3CMGp5Jfj"), () => page.go('regex', { field: 'regex', name: a, compare: b })], [__xT("nl3CMu_SVYW"), () => showContrastSummaryModal(a, b, rows)], [__xT("CglqOinyxDMsreX4FtsGbL5ZWjK"), () => update(filtered.map(i => rows[i]), a, b, false, page.refresh)], [__xT("CglqOinyxDMsreP4FtsGbL5ZWWK"), () => update(filtered.map(i => rows[i]), a, b, true, page.refresh)]);
    draw();
}
