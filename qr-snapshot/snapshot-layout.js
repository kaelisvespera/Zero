import { T as __xT } from "../textTable.js?v=1.1.20";
export const onPhone = modal => modal.dataset.snapshotLayout === 'phone';
export function desktopHeader(header, select, search, tools, mode, minimize, close, field) {
    header.append(select, field, search, tools);
    if (mode)
        header.append(mode);
    if (minimize)
        header.append(minimize);
    header.append(close);
}
export function phoneHeader(header, select, search, tools, close, field) {
    header.append(select, search, tools, close, field);
}
export function desktopSelection(header, bar) {
    header.append(bar);
}
export function phoneSelection(modal, bar) {
    modal.append(bar);
}
function desktopMenu(layer, box, anchor) {
    layer.classList.add('zero-action-popover');
    const a = anchor.getBoundingClientRect(), bounds = layer.getBoundingClientRect();
    const gap = 6, w = box.offsetWidth, h = box.offsetHeight;
    const left = Math.min(a.right - bounds.left - w, bounds.width - w - gap);
    const top = a.bottom - bounds.top + gap;
    const above = a.top - bounds.top - gap - h;
    box.style.left = Math.max(gap, left) + 'px';
    box.style.top = Math.max(gap, top + h + gap <= bounds.height ? top :
        above >= gap ? above : bounds.height - h - gap) + 'px';
}
function phoneSheet(layer, box, title, dismiss) {
    layer.classList.add('zero-action-sheet');
    const line = document.createElement('div');
    line.className = 'zero-sheet-title';
    const name = document.createElement('strong');
    name.textContent = title;
    const close = document.createElement('button');
    close.type = 'button';
    close.setAttribute('aria-label', __xT("hhYhXW5FsZczF5OP"));
    close.textContent = __xT("Qn3");
    close.onclick = dismiss;
    line.append(name, close);
    box.prepend(line);
}
export function showActions(modal, anchor, title, items, store) {
    modal.dismissActions?.();
    const layer = document.createElement('div'), box = document.createElement('div');
    layer.className = 'zero-actions-layer';
    box.className = 'zero-actions-box';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', title);
    box.setAttribute('aria-modal', 'true');
    const phone = onPhone(modal);
    const buttons = Array.from(items);
    function dismiss() {
        if (!layer.isConnected)
            return;
        if (store)
            store.append(...buttons.filter(button => button.dataset.tool));
        layer.remove();
        modal.dismissActions = null;
        anchor.setAttribute('aria-expanded', 'false');
        if (anchor.isConnected)
            anchor.focus({ preventScroll: true });
    }
    modal.dismissActions = dismiss;
    anchor.setAttribute('aria-expanded', 'true');
    box.append(...buttons);
    layer.append(box);
    modal.append(layer);
    if (phone)
        phoneSheet(layer, box, title, dismiss);
    else
        desktopMenu(layer, box, anchor);
    layer.onpointerdown = e => e.stopPropagation();
    layer.addEventListener('click', e => {
        const target = e.target.closest('button');
        if (e.target === layer || buttons.includes(target))
            dismiss();
    }, true);
    layer.onkeydown = e => {
        if (e.isComposing)
            return;
        const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Escape', 'Tab'];
        if (!keys.includes(e.key))
            return;
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'Escape')
            return dismiss();
        const controls = [...box.querySelectorAll('button:not(:disabled)')];
        const step = e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey) ? -1 : 1;
        const index = e.key === 'Home' ? 0 : e.key === 'End' ? controls.length - 1 :
            (controls.indexOf(document.activeElement) + step + controls.length) % controls.length;
        controls[index]?.focus();
    };
    buttons[0]?.focus({ preventScroll: true });
}
export function bindSnapshotViewport(modal, overlay) {
    const phone = onPhone(modal), viewport = window.visualViewport;
    function fit() {
        if (!phone) {
            modal.dismissActions?.();
            return;
        }
        const height = Math.round(viewport?.height ?? innerHeight);
        const top = Math.round(viewport?.offsetTop ?? 0);
        overlay.style.top = top + 'px';
        overlay.style.height = height + 'px';
        modal.style.setProperty('--snapshot-visible-height', height + 'px');
        modal.classList.toggle('zero-short', height <= 525);
    }
    const source = phone && viewport ? viewport : window;
    source.addEventListener('resize', fit);
    if (phone) {
        viewport?.addEventListener('scroll', fit);
        fit();
    }
    return () => {
        source.removeEventListener('resize', fit);
        if (phone)
            viewport?.removeEventListener('scroll', fit);
        modal.classList.remove('zero-short');
        modal.style.removeProperty('--snapshot-visible-height');
    };
}
