import { T as __xT } from "../textTable.js?v=1.2.0";
import { touchDevice as snapshotPhone } from "../shared/pickers/touch.js?v=1.2.0";
import { ThemeManager } from "../shared/ui/theme-manager.js?v=1.2.0";
import { PresetManager } from "../core/presets/manager.js?v=1.2.0";
import { OpLogManager } from "../core/history/operations.js?v=1.2.0";
import { h, formatDate } from "./dom.js?v=1.2.0";
export function createOperationLog() {
    let activeLog;
    function disposeOperationLog() {
        activeLog?.remove();
        activeLog = null;
    }
    function openOpLogModal(presetName) {
        if (!presetName)
            presetName = PresetManager.cached()?.name || 'Default';
        document.getElementById('zero-op-log-modal')?.remove();
        const host = document.getElementById('zero-layer-root');
        const owner = document.getElementById('zero-main-log');
        const list = h('div', { id: 'zero-op-log-list' });
        function draw() {
            const entries = OpLogManager.get(presetName);
            const rows = document.createDocumentFragment();
            for (const item of entries) {
                const title = h('span', {}, h('b', { text: item.itemName || __xT("6JG4gdvPyhr") }), h('span', { class: 'log-action', text: __xT("3FDRl_lT") + (item.typeText || __xT("Gk29sK")) }));
                const row = h('article', {}, h('div', { class: 'log-main' }, title, h('time', { text: formatDate(item.ts) })));
                const sets = ['on', 'off'].filter(key => Array.isArray(item.itemsDetail?.[key]) && item.itemsDetail[key].length);
                const note = item.detail ? h('span', { class: 'log-note', text: item.detail }) : null;
                if (sets.length) {
                    const count = sets.reduce((n, key) => n + item.itemsDetail[key].length, 0);
                    const summary = h('summary', {}, note, h('span', { class: 'log-count', text: __xT("tby9ZaWk6Zz") + count + ')' }));
                    const changes = h('details', {}, summary);
                    summary.addEventListener('click', () => {
                        const items = h('div', { class: 'log-diff' });
                        let block;
                        for (const key of sets) {
                            for (const name of item.itemsDetail[key]) {
                                if (!block || block.childElementCount === 24) {
                                    block = h('ul');
                                    items.append(block);
                                }
                                block.append(h('li', {}, h('span', { class: 'log-' + key, text: key === 'on' ? __xT("0NIjW2") : __xT("rRFqj0") }), document.createTextNode(String(name))));
                            }
                        }
                        changes.append(items);
                    }, { once: true });
                    row.append(changes);
                }
                else if (note)
                    row.append(note);
                rows.append(row);
            }
            if (!entries.length)
                rows.append(h('p', { text: __xT("jTaVdW5FsZIrh5OX") }));
            list.replaceChildren(rows);
            clear.disabled = !entries.length;
            status.textContent = presetName + __xT("3FDRl_lT") + entries.length + __xT("k4GxoosxYPSiT0");
        }
        const status = h('small');
        const close = () => {
            modal.remove();
            if (activeLog === modal)
                activeLog = null;
            queueMicrotask(() => owner?.focus({ preventScroll: true }));
        };
        const clear = h('button', { type: 'button', id: 'clear-zero-op-log-btn', text: __xT("03z6PsE8xf1"), onclick: () => {
                OpLogManager.clear(presetName);
                draw();
                exit.focus({ preventScroll: true });
                toastr.success(__xT("ITIWxtXm8Mz") + presetName + __xT("Y75Pwj5FsZcVnuVX"));
            } });
        const exit = h('button', { type: 'button', id: 'close-zero-op-log-modal', text: __xT("Qn3"), 'aria-label': __xT("hhYhXW5FsZIrh5OX"), onclick: close });
        const modal = h('div', { id: 'zero-op-log-modal', onkeydown: e => {
                if (e.key === 'Escape') {
                    e.stopPropagation();
                    e.preventDefault();
                    close();
                }
            } }, h('section', { class: 'zero-modal-card', role: 'dialog', 'aria-modal': 'true', 'aria-label': __xT("o3BgK5E8xf1") }, h('header', {}, h('strong', { text: __xT("o3BgK5E8xf1") }), status, exit), list, h('footer', {}, clear, h('button', { type: 'button', id: 'confirm-zero-op-log-btn', text: __xT("iNPapz"), onclick: close }))));
        draw();
        modal.dataset.zeroSkin = host?.dataset.pcSkin || ThemeManager.panelSkin(snapshotPhone());
        ThemeManager.applyGlass(modal);
        activeLog = modal;
        (host || document.body).append(modal);
        exit.focus({ preventScroll: true });
    }
    return { openOpLogModal, disposeOperationLog };
}
