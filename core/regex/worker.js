import { T as __xT } from "../../textTable.js?v=1.2.0";
export function replaceWorker() {
    self.onmessage = ({ data: { pattern, replacement, sample } }) => {
        try {
            const parts = pattern.match(/^\/([\s\S]*)\/([a-z]*)$/i);
            const re = parts ? new RegExp(parts[1], parts[2]) : new RegExp(pattern, 'g');
            const matches = sample.match(re);
            self.postMessage({ text: sample.replace(re, replacement).slice(0, 20000), count: matches ? (re.global ? matches.length : 1) : 0 });
        }
        catch (e) {
            self.postMessage(e.message);
        }
    };
}
function collectMatches({ texts, pattern, flags, replacement }) {
    const re = new RegExp(pattern, flags), found = [];
    let size = 0;
    for (const [index, body] of texts.entries()) {
        for (const match of body.matchAll(re)) {
            if (found.length >= 5000)
                throw Error('limit');
            const text = match[0];
            const value = replacement.replace(/\$(\$|&|[1-9]\d?)/g, (code, k) => k === '$' ? '$' : k === '&' ? text : +k < match.length ? match[k] ?? '' : code);
            size += value.length;
            if (size > 4000000)
                throw Error('limit');
            found.push({ index, at: match.index, text, value });
        }
    }
    return found;
}
export async function findMatches(data, custom, signal) {
    try {
        if (!custom)
            return collectMatches(data);
        const source = 'onmessage=e=>{try{postMessage((' + collectMatches.toString() + ')(e.data))}catch(e){postMessage(e.message)}}';
        const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
        let worker, timer, abort;
        try {
            worker = new Worker(url);
            return await new Promise((resolve, reject) => {
                abort = () => reject(Error(__xT("tcFFN6a-djwmCK")));
                signal.addEventListener('abort', abort, { once: true });
                timer = setTimeout(() => reject(Error(__xT("17pjbJYlM7PsbiPBF8D10Lu-ob0SUxdfeIBbYz"))), 1200);
                worker.onmessage = ({ data }) => Array.isArray(data) ? resolve(data) : reject(Error(data));
                worker.onerror = () => reject(Error(__xT("_DmS6riRTJUSmFYo6d4C-SAgKkFos-uE")));
                worker.postMessage(data);
            });
        }
        finally {
            if (abort)
                signal.removeEventListener('abort', abort);
            clearTimeout(timer);
            worker?.terminate();
            URL.revokeObjectURL(url);
        }
    }
    catch (error) {
        if (error.message === 'limit')
            throw Error(__xT("90lci5k29DnaIQNUEuOA15baFW0kUDZicJKZiGEixaXqG3rMZmPGrMxcFC35wlZWztaDY2"));
        throw error;
    }
}
export function applyMatches(matches) {
    const edits = new Map();
    for (const m of matches) {
        if (!m.apply)
            continue;
        const entry = m.promptObj;
        let edit = edits.get(entry);
        if (!edit)
            edits.set(entry, edit = { from: 0, parts: [] });
        edit.parts.push(entry.content.slice(edit.from, m.matchIndex), m.replacementText);
        edit.from = m.matchIndex + m.matchText.length;
    }
    for (const [entry, { parts, from }] of edits) {
        parts.push(entry.content.slice(from));
        entry.content = parts.join('');
    }
}
