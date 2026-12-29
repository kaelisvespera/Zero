import { T as __xT } from "../../textTable.js?v=1.2.0";
import { h, formatDate, snapGlyph } from "../dom.js?v=1.2.0";
import { sheet, field, subject, showConfirm, showPrompt, groupSelect, groupKey } from "../dialogs.js?v=1.2.0";
import { SnapshotManager } from "../../core/snapshots/manager.js?v=1.2.0";
import { SnapshotGroupManager } from "../../core/snapshots/groups.js?v=1.2.0";
import { pendingEdits } from "../editor/index.js?v=1.2.0";
export function showSnapshotGroupManager(panel, preset, modal, refresh) {
    const pName = preset.name;
    const listContainer = h('div', { class: 'zero-group-mgr-list' });
    const input = h('input', { class: 'zero-input', type: 'text', placeholder: __xT("xZP-tcUFnsC4-twKKxZ"), 'aria-label': __xT("yLlrNdLR2jao2K") });
    const body = h('div', { class: 'zero-sheet-stack' }, listContainer, field(__xT("yLlrNdLR2jao2K"), input));
    const { frame: menuBox, box } = sheet(modal, { title: __xT("JaACMkgl1DW"), body, ok: __xT("PA563pgl1DW"), cancel: __xT("iNPapz"),
        accept() {
            const name = input.value.trim();
            if (!name || SnapshotGroupManager.get(pName).some(g => g.name === name)) {
                toastr.warning(name ? __xT("X4zM2jqr_HuAzwk4") : __xT("6KIy6vWxXyuCteON9DA"));
                input.focus();
                return false;
            }
            SnapshotGroupManager.create(pName, name);
            input.value = '';
            renderList();
            return false;
        },
        onClose() { if (panel.isConnected)
            refresh(); } });
    box.classList.add('zero-group-mgr-box');
    function browse(group, items) {
        const applied = SnapshotManager.lastApplied(pName);
        const rows = h('div', { class: 'zero-group-directory' }, h('div', { class: 'zero-directory-info' }, h('span', { text: pName }), h('small', { text: items.length + __xT("WitCsz") })));
        if (!items.length)
            rows.append(h('p', { class: 'zero-empty', text: __xT("G0na001a0gNshPwPUYb") }));
        for (const item of items) {
            const line = h('div', { class: 'zero-directory-row' }, h('strong', { text: item.name }), h('time', { text: formatDate(item.ts) }));
            if (applied === item.id)
                line.append(h('span', { class: 'zero-snap-applied', text: __xT("-RQZ4rwD6D3") }));
            if (pendingEdits(item))
                line.append(h('span', { class: 'zero-pending', text: __xT("NKucAyF1") }));
            rows.append(line);
        }
        const { box: details } = sheet(menuBox, { title: group.name, body: rows, cancel: __xT("kD8VWz") });
        details.querySelector('.primary').remove();
        details.querySelector('.zero-confirm-btns').classList.add('single');
    }
    function renderList() {
        listContainer.innerHTML = '';
        const groups = SnapshotGroupManager.get(pName);
        const byId = new Map(SnapshotManager.list(pName).map(s => [s.id, s]));
        if (groups.length === 0) {
            listContainer.appendChild(h('div', { class: 'zero-empty', text: __xT("XbyPCkgl1DW") }));
            return;
        }
        groups.forEach((g, idx) => {
            const row = h('div', {
                class: 'zero-group-mgr-row',
                draggable: true,
                'data-gid': g.id
            });
            row.addEventListener('dragstart', (e) => {
                row.classList.add('dragging');
                e.dataTransfer.setData('text/plain', g.id);
            });
            row.addEventListener('dragend', () => row.classList.remove('dragging'));
            row.addEventListener('dragover', (e) => {
                e.preventDefault();
                const draggingEl = listContainer.querySelector('.dragging');
                if (draggingEl && draggingEl !== row) {
                    const rect = row.getBoundingClientRect();
                    const next = (e.clientY - rect.top) / (rect.bottom - rect.top) > 0.5;
                    row.classList.toggle('drag-over-top', !next);
                    row.classList.toggle('drag-over-bottom', next);
                }
            });
            row.addEventListener('dragleave', () => {
                row.classList.remove('drag-over-top', 'drag-over-bottom');
            });
            row.addEventListener('drop', (e) => {
                e.preventDefault();
                const below = row.classList.contains('drag-over-bottom');
                row.classList.remove('drag-over-top', 'drag-over-bottom');
                const dragId = e.dataTransfer.getData('text/plain');
                if (dragId && dragId !== g.id) {
                    const currentIds = SnapshotGroupManager.get(pName).map(x => x.id);
                    const oldIndex = currentIds.indexOf(dragId);
                    if (oldIndex > -1) {
                        currentIds.splice(oldIndex, 1);
                        const adjustedNewIndex = currentIds.indexOf(g.id);
                        let insertIndex = adjustedNewIndex;
                        if (below) {
                            insertIndex += 1;
                        }
                        currentIds.splice(insertIndex, 0, dragId);
                        SnapshotGroupManager.reorder(pName, currentIds);
                        renderList();
                    }
                }
            });
            const items = g.sids.map(id => byId.get(id)).filter(Boolean);
            const view = h('button', { class: 'zero-group-view', type: 'button', title: __xT("Xl07wxqrjIhaQdVm"), 'aria-label': __xT("HkMajCpzWe564pVTfcX9OGWi") + g.name, onclick: () => browse(g, items) }, h('span', { class: 'zero-group-mgr-drag', html: snapGlyph('M3 6h7l2 2h9v12H3zM3 11h18') }), h('span', { class: 'zero-group-mgr-name', text: g.name }), h('small', { text: items.length + __xT("WitCsz") }));
            row.append(view);
            const actions = h('div', { class: 'zero-group-mgr-actions' });
            actions.appendChild(h('button', {
                class: 'zero-icon-btn',
                title: __xT("LLZroly-"),
                html: snapGlyph('m5 15 11-11 4 4-11 11-5 1zM14 6l4 4'),
                onclick: (e) => {
                    e.stopPropagation();
                    showPrompt(menuBox, __xT("008_jay-"), g.name, name => {
                        SnapshotGroupManager.rename(pName, g.id, name);
                        renderList();
                    });
                }
            }));
            actions.appendChild(h('button', {
                class: 'zero-icon-btn zero-group-mgr-del',
                title: __xT("V604Rpgl1DW"),
                html: snapGlyph('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7M14 10v7'),
                onclick: (e) => {
                    e.stopPropagation();
                    showConfirm(menuBox, `${__xT("gnQ_u5rDf8_xVL_1AM2")}${g.name}${__xT("Ta48nxRA8AbmxbXZnh4r8INo6pHYSd_VE1m4QK")}`, () => {
                        SnapshotGroupManager.remove(pName, g.id);
                        renderList();
                    });
                }
            }));
            row.appendChild(actions);
            listContainer.appendChild(row);
        });
    }
    renderList();
}
export function showSnapshotGroupAssignMenu(modal, preset, snap, refresh) {
    const current = SnapshotGroupManager.get(preset.name).find(g => g.sids.includes(snap.id))?.id ?? null;
    const select = groupSelect(preset.name, current ?? '');
    const body = h('div', { class: 'zero-sheet-stack' }, subject(__xT("SaA0l9_C3YA"), snap.name), field(__xT("JaACMkgl1DW"), select));
    const { box } = sheet(modal, { title: __xT("OEjfCkgl1DW"), body, accept() {
            const group = groupKey(select);
            if (group === current)
                return;
            if (group !== null)
                SnapshotGroupManager.assign(preset.name, group, [snap.id]);
            else
                SnapshotGroupManager.unassign(preset.name, snap.id);
            refresh();
        } });
    box.classList.add('zero-menu-box');
}
