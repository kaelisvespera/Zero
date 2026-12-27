import { T as __xT } from "../textTable.js?v=1.1.24";
const dismiss = new Map(Object.entries({
    'zero-overview-sheet': '[data-back]',
    'zero-book-sheet': '[data-back]',
    'zero-library-form': '[data-lib=cancel]', 'zero-library-report': 'button',
    'zero-op-log-modal': '#close-zero-op-log-modal',
    'zero-quick-editor': '#close-quick-editor', 'comparison-overlay': '#close-comparison',
    'links-manager-modal': '#close-links-manager', 'move-modal': '#close-move-modal',
    'zero-contrast-summary-modal': '#close-contrast-summary-modal',
    'zero-collect-modal': '.close-collect-modal', 'zero-bind-regex-modal': '.close-bind-modal',
    'zero-bind-prompt-to-regex-modal': '.close-modal', 'zero-standalone-regex-modal': '.close-modal',
    'zero-inject-var-modal': '#close-inject-var-modal', 'zero-var-rename-modal': '#close-rename-var-modal',
    'zero-batch-var-modal': '#close-batch-var-modal', 'zero-batch-entry-var-modal': '#close-batch-entry-var-modal',
    'zero-replace-confirm-modal': '#close-step-replace-modal', 'zero-upgrade': '[data-back]',
    'zero-diff-update': '[data-back]', 'zero-phone-review': '[data-back]', 'zero-regex-lab': '[data-back]'
}));
let host, shield, observer, panel;
const dirty = new WeakSet();
function syncStack() {
    const stack = Array.from(host.children).filter(el => dismiss.has(el.id));
    if (panel.inert !== !!stack.length)
        panel.inert = !!stack.length;
    for (const el of stack)
        if (el.inert !== (el !== stack.at(-1)))
            el.inert = el !== stack.at(-1);
    stack.forEach((el, i) => el.style.setProperty('z-index', String(30002 + i * 2), 'important'));
    shield.style.zIndex = String(stack.length ? 29999 + stack.length * 2 : 1);
    shield.classList.toggle('raised', !!stack.length);
}
function adopt(el) {
    if (el.id === 'toast-container' && el.parentNode === document.body) {
        host.append(el);
        return;
    }
    if (!dismiss.has(el.id))
        return;
    if (el.parentNode !== host)
        host.append(el);
    if (!el.classList.contains('zero-modal-card'))
        el.style.setProperty('position', 'fixed', 'important');
}
export function overlayParent() {
    return host && host.style.display !== 'none' ? host : document.body;
}
export function mountLayers(el, close) {
    panel = el;
    host = document.createElement('div');
    host.id = 'zero-layer-root';
    host.style.cssText = 'display:none;position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;border:0;padding:0;margin:0;overflow:visible;background:transparent;color:inherit;z-index:2147483647;pointer-events:none';
    shield = document.createElement('div');
    shield.id = 'zero-layer-shield';
    shield.style.cssText = 'position:absolute;inset:0;pointer-events:auto';
    document.body.append(host);
    host.append(shield, panel);
    panel.style.pointerEvents = 'auto';
    observer = new MutationObserver(records => {
        let changed = false;
        for (const r of records) {
            for (const node of r.addedNodes)
                if (node.isConnected)
                    adopt(node);
            if (r.target === host)
                changed = true;
        }
        if (changed)
            syncStack();
    });
    document.addEventListener('toggle', e => {
        if (e.newState !== 'open' || e.target.popover !== 'manual' || host.contains(e.target) ||
            !host.popover || !host.matches(':popover-open') || document.querySelector('dialog:modal'))
            return;
        host.hidePopover();
        host.showPopover();
    }, true);
    const noteEdit = e => {
        if (e.target.matches('input,textarea,select,[contenteditable]') && !e.target.id.includes('search')) {
            const card = e.target.closest('.zero-modal-card');
            if (card)
                dirty.add(card);
        }
    };
    host.addEventListener('input', noteEdit, true);
    host.addEventListener('change', noteEdit, true);
    let pressed;
    host.addEventListener('pointerdown', e => { pressed = e.target; }, true);
    host.addEventListener('click', e => {
        if (e.target.closest('#toast-container'))
            return;
        const target = e.target, start = pressed;
        pressed = null;
        const top = Array.from(host.children).reverse().find(el => dismiss.has(el.id));
        if (top) {
            const card = top.matches('.zero-modal-card') ? top : top.querySelector('.zero-modal-card');
            if (!card || card.contains(target))
                return;
            e.preventDefault();
            e.stopImmediatePropagation();
            if (e.detail && start && card.contains(start))
                return;
            if (card.dismissPicker?.())
                return;
            if (!top.querySelector('[data-back]') && dirty.has(card) && !confirm(__xT("Jplmo3I45y3hx9p2EBLpBK6r")))
                return;
            top.querySelector(dismiss.get(top.id))?.click();
            return;
        }
        for (const id of ['zero-window-options', 'zero-stitch-actions', 'manage-folder-form', 'manage-folder-move-form']) {
            const menu = document.getElementById(id);
            if (!menu || menu.hidden || !menu.getClientRects().length)
                continue;
            if (menu.contains(target) || (id === 'zero-stitch-actions' && !menu.classList.contains('zero-context') && menu.previousElementSibling?.contains(target)))
                return;
            if (id === 'zero-stitch-actions')
                menu.remove();
            else if (id === 'zero-window-options')
                menu.hidden = true;
            else {
                if (id === 'manage-folder-form' && $('#manage-folder-name').val() && !confirm(__xT("p8at-rhDgzpjtEoIzeZ"))) {
                    e.stopImmediatePropagation();
                    e.preventDefault();
                    return;
                }
                document.getElementById(id === 'manage-folder-form' ? 'manage-folder-cancel' : 'manage-folder-cancel-move').click();
            }
            e.stopImmediatePropagation();
            e.preventDefault();
            return;
        }
        if (target === shield && (!e.detail || !start || start === shield)) {
            if (panel.dismissPresetPicker?.()) {
                e.stopImmediatePropagation();
                e.preventDefault();
                return;
            }
            e.stopImmediatePropagation();
            e.preventDefault();
            close();
        }
    }, true);
}
export function raisePanel() {
    if (!host)
        return;
    if (typeof host.showPopover === 'function') {
        host.popover = 'manual';
        if (host.matches(':popover-open'))
            host.hidePopover();
        host.style.removeProperty('display');
        try {
            host.showPopover();
        }
        catch {
            host.removeAttribute('popover');
            host.style.display = 'block';
        }
    }
    else {
        document.body.append(host);
        host.style.display = 'block';
    }
    for (const el of [document.body, panel, host])
        observer.observe(el, { childList: true });
    const toast = document.getElementById('toast-container');
    if (toast)
        adopt(toast);
    syncStack();
}
export function lowerPanel() {
    if (!host)
        return;
    panel.dismissPresetPicker?.();
    observer.disconnect();
    const toast = host.querySelector('#toast-container');
    if (toast)
        document.body.append(toast);
    if (host.popover && host.matches(':popover-open'))
        host.hidePopover();
    host.style.display = 'none';
    document.getElementById('zero-stitch-actions')?.remove();
    const menu = document.getElementById('zero-window-options');
    if (menu)
        menu.hidden = true;
}
