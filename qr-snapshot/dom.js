export const h = (tag, attrs = {}, ...ch) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
        if (k === 'class')
            el.className = v;
        else if (k.startsWith('on'))
            el.addEventListener(k.slice(2), v);
        else if (k === 'html')
            el.innerHTML = v;
        else if (k === 'text')
            el.textContent = v;
        else
            el.setAttribute(k, v);
    }
    for (const c of ch) {
        if (c)
            el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return el;
};
const _escMap = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": "&#39;" };
export const esc = s => s ? String(s).replace(/[&<>"']/g, c => _escMap[c]) : '';
export function formatDate(ts) {
    const d = new Date(ts);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
export const snapGlyph = path => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`;
