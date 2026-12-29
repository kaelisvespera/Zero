import { T as __xT } from "../textTable.js?v=1.2.0";
import { panels } from "./runtime.js?v=1.2.0";
const BTN_ID = 'zero-preset-btn';
function createButton() {
    const btn = document.createElement('div');
    btn.id = BTN_ID;
    btn.className = 'qr--button menu_button interactable';
    btn.tabIndex = 0;
    btn.role = 'button';
    btn.title = __xT("KJDGgY_C3YA");
    btn.setAttribute('aria-label', __xT("KJDGgY_C3YA"));
    btn.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            btn.click();
        }
    });
    btn.innerHTML = '<i class="fa-solid fa-camera"></i>';
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        panels.toggleUI();
    });
    return btn;
}
function injectButton() {
    const enabled = panels.UiStateManager.get().injectQrBarButton !== false;
    if (!enabled) {
        const existing = document.getElementById(BTN_ID);
        if (existing)
            existing.remove();
        return;
    }
    if (document.getElementById(BTN_ID))
        return;
    const btnContainer = document.querySelector('#qr--bar .qr--buttons');
    if (btnContainer) {
        btnContainer.prepend(createButton());
        return;
    }
    const qrBar = document.getElementById('qr--bar');
    if (qrBar) {
        qrBar.prepend(createButton());
    }
}
let retryTimer;
export function ensureEntries() {
    clearTimeout(retryTimer);
    let attempts = 0;
    function tryMount() {
        injectButton();
        panels.injectExtensionButton();
        if (panels.UiStateManager.get().injectQrBarButton !== false && !document.getElementById(BTN_ID) && attempts++ < 15) {
            retryTimer = setTimeout(tryMount, 500);
        }
    }
    tryMount();
}
const entrySelector = '#qr--bar, .qr--buttons, #extensionsMenu, #zero-preset-btn, #zero-preset-manager-btn';
let entryFrame = 0;
const observer = new MutationObserver(records => {
    if (entryFrame)
        return;
    const affected = records.some(record => !record.target.closest?.("#zero-preset-manager-panel, #zero-modal, #chat") && changesEntry(record));
    if (affected)
        entryFrame = requestAnimationFrame(() => {
            entryFrame = 0;
            injectButton();
            panels.injectExtensionButton();
        });
});
function changesEntry(record) {
    for (const nodes of [record.addedNodes, record.removedNodes]) {
        for (const node of nodes) {
            if (node.nodeType !== 1 || node.id === 'chat')
                continue;
            if (node.matches(entrySelector) || node.querySelector(entrySelector))
                return true;
        }
    }
    return false;
}
export function watchEntries(events, types) {
    window.updateZeroQrBarButtonInjection = ensureEntries;
    ensureEntries();
    observer.observe(document.body, { childList: true, subtree: true });
    if (types.CHAT_CHANGED)
        events.on(types.CHAT_CHANGED, injectButton);
}
