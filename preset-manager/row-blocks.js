import { T as __xT } from "../textTable.js?v=1.1.15";
export function rowBlocks(rows, height) {
    if (rows.length < 6 || !document.getElementById('zero-preset-manager-panel')?.classList.contains('zero-pc')) {
        return rows.join('');
    }
    const blocks = [];
    const size = rows.length <= 18 ? rows.length : 12;
    for (let i = 0; i < rows.length; i += size) {
        const part = rows.slice(i, i + size);
        blocks.push('<div class="zero-row-block" style="contain-intrinsic-block-size:auto ' +
            height * part.length + 'px">' + part.join('') + '</div>');
    }
    return blocks.join('');
}
export function stitchWindow(list, prompts, build, escape, target = false) {
    list.stopWindow?.();
    const panel = list.closest('.zero-pc');
    if (!panel || prompts.length < 96 || !window.IntersectionObserver)
        return { row: build };
    let eager = 36;
    const row = (prompt, index) => {
        if (eager-- > 0)
            return build(prompt, index);
        const cls = target ? 'stitch-peek-row' : 'stitch-row';
        const name = escape(prompt.name || prompt.identifier || __xT("NKAroly-"));
        const body = target ?
            '<span class="stitch-peek-expand-trigger pc-entry-name">' + name + '</span>' +
                '<i class="fa-solid fa-plus stitch-peek-insert-btn interactable" data-id="' + escape(prompt.identifier) + '"></i>' :
            '<label><input type="checkbox" class="stitch-item-cb interactable" data-index="' + index + '"></label>' +
                '<span class="stitch-row-expand-trigger pc-pick pc-entry-name">' + name + '</span>' +
                '<button class="stitch-menu-btn" data-index="' + index + '"></button>';
        return '<div class="' + cls + ' interactable' + (prompt.enabled === false ? ' pc-disabled' : '') + '" data-entry-id="' +
            escape(prompt.identifier) + '" data-index="' + index + '" data-pending-row style="display:flex"' + (target ? '' : ' draggable="true"') + '>' +
            body + '</div>';
    };
    function observe() {
        const root = target ? list.parentElement : list;
        const template = document.createElement('template');
        const observer = new IntersectionObserver(records => {
            for (const { target: node, isIntersecting } of records) {
                if (!isIntersecting)
                    continue;
                observer.unobserve(node);
                if (list.contains(node))
                    fill(node);
            }
        }, { root, rootMargin: '850px 0px' });
        function fill(node) {
            const rows = node.hasAttribute('data-pending-row') ? [node] : node.querySelectorAll('[data-pending-row]');
            if (!rows.length)
                return;
            template.innerHTML = Array.from(rows, r => build(prompts[r.dataset.index], Number(r.dataset.index))).join('');
            for (const r of rows) {
                const full = template.content.firstElementChild, content = full.nextElementSibling;
                const cb = r.querySelector('input');
                const refocus = cb && document.activeElement === cb;
                if (cb)
                    full.querySelector('input').replaceWith(cb);
                const action = target ? '.stitch-peek-insert-btn' : '.stitch-menu-btn';
                const original = r.querySelector(action), replacement = full.querySelector(action);
                for (const attr of replacement.attributes)
                    original.setAttribute(attr.name, attr.value);
                original.replaceChildren(...replacement.childNodes);
                replacement.replaceWith(original);
                r.style.cssText = full.style.cssText;
                r.replaceChildren(...full.childNodes);
                full.remove();
                r.after(content);
                delete r.dataset.pendingRow;
                if (refocus)
                    cb.focus({ preventScroll: true });
            }
        }
        function materialize(e) {
            const r = e.target.closest('[data-pending-row]');
            if (r)
                fill(r);
        }
        function layout() {
            if (panel.classList.contains('zero-pc'))
                return;
            stop();
            fill(list);
        }
        function stop() {
            observer.disconnect();
            panel.removeEventListener('zero-layout', layout);
            for (const event of events)
                list.removeEventListener(event, materialize, true);
            delete list.stopWindow;
        }
        const events = ['pointerover', 'focusin'];
        for (const event of events)
            list.addEventListener(event, materialize, true);
        panel.addEventListener('zero-layout', layout);
        list.stopWindow = stop;
        const blocks = new Set();
        for (const r of list.querySelectorAll('[data-pending-row]'))
            blocks.add(r.closest('.zero-row-block') || r);
        for (const block of blocks)
            observer.observe(block);
    }
    return { row, observe };
}
