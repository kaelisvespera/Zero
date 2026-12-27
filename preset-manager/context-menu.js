export function openContextMenu(event, items, owner) {
    const host = owner.closest('#zero-layer-root');
    if (!host || !owner.closest('.zero-pc') || !items.length)
        return;
    event.preventDefault();
    event.stopPropagation();
    document.getElementById('zero-stitch-actions')?.remove();
    const menu = document.createElement('div');
    menu.id = 'zero-stitch-actions';
    menu.className = 'zero-context stitch-action-dropdown';
    menu.setAttribute('role', 'menu');
    for (const { label, icon, run, danger } of items) {
        const item = document.createElement('div');
        item.tabIndex = -1;
        item.setAttribute('role', 'menuitem');
        if (danger)
            item.classList.add('zero-danger');
        const glyph = document.createElement('i');
        glyph.className = 'fa-solid fa-' + icon;
        item.append(glyph, document.createTextNode(label));
        if (run)
            item.onclick = e => {
                e.stopPropagation();
                menu.remove();
                if (owner.isConnected)
                    run();
            };
        menu.append(item);
    }
    menu.oncontextmenu = e => e.preventDefault();
    menu.onkeydown = e => {
        const node = document.activeElement;
        if (e.key === 'Escape')
            menu.remove();
        else if (e.key === 'ArrowDown')
            (node.nextElementSibling || menu.firstChild).focus();
        else if (e.key === 'ArrowUp')
            (node.previousElementSibling || menu.lastChild).focus();
        else if (e.key === 'Enter' || e.key === ' ')
            node.click();
        else if (e.key === 'Tab') {
            menu.remove();
            return;
        }
        else
            return;
        e.stopPropagation();
        e.preventDefault();
    };
    const rect = event.clientX || event.clientY ? null : owner.getBoundingClientRect();
    const x = rect ? rect.left + 12 : event.clientX;
    const y = rect ? rect.top + 12 : event.clientY;
    const left = Math.max(6, x), top = Math.max(6, y);
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
    menu.style.translate = 'min(0px, calc(100vw - ' + (left + 6) + 'px - 100%)) min(0px, calc(100dvh - ' + (top + 6) + 'px - 100%))';
    host.append(menu);
    const controller = new AbortController();
    const dismiss = e => { if (!menu.contains(e.target))
        menu.remove(); };
    const observer = new MutationObserver(() => { if (!menu.isConnected) {
        controller.abort();
        observer.disconnect();
    } });
    observer.observe(host, { childList: true });
    for (const key of ['pointerdown', 'focusin', 'scroll'])
        host.addEventListener(key, dismiss, { capture: true, signal: controller.signal });
    owner.closest('#zero-preset-manager-panel')?.overview?.page?.signal.addEventListener('abort', () => menu.remove(), { once: true, signal: controller.signal });
    menu.firstChild.focus({ preventScroll: true });
    if (menu.scrollHeight <= menu.clientHeight)
        menu.classList.add('zero-fits');
}
