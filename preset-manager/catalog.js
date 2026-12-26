export function scopeBar(choices, change) {
    const bar = document.createElement('div');
    bar.className = 'zc-scopes';
    const buttons = choices.map(([id, label]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.scope = id;
        b.textContent = label;
        b.setAttribute('aria-pressed', String(id === choices[0][0]));
        b.append(document.createElement('small'));
        b.onclick = () => select(id);
        bar.append(b);
        return b;
    });
    function select(id, notify = true) {
        if (bar.value === id)
            return;
        bar.value = id;
        for (const b of buttons)
            b.setAttribute('aria-pressed', String(b.dataset.scope === id));
        if (notify)
            change(id);
    }
    bar.value = choices[0][0];
    bar.select = select;
    bar.counts = (...counts) => buttons.forEach((b, i) => {
        const text = counts[i] == null ? '' : String(counts[i]);
        if (b.lastChild.textContent !== text)
            b.lastChild.textContent = text;
    });
    return bar;
}
export function searchBox(placeholder, update) {
    const box = document.createElement('input');
    box.type = 'search';
    box.className = 'zc-search';
    box.placeholder = placeholder;
    box.setAttribute('aria-label', placeholder);
    box.oninput = e => { if (!e.isComposing)
        update(); };
    box.oncompositionend = () => update();
    box.onkeydown = e => {
        if (e.key === 'Escape' && box.value) {
            e.stopPropagation();
            e.preventDefault();
            box.value = '';
            update();
        }
    };
    return box;
}
export function glyph(path) {
    return '<svg width="17" height="17" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="' + path + '"/></svg>';
}
