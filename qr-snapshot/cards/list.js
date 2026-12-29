import { T as __xT } from "../../textTable.js?v=1.2.0";
import { h, snapGlyph, formatDate } from "../dom.js?v=1.2.0";
import { showPrompt } from "../dialogs.js?v=1.2.0";
import { HistoryManager } from "../../core/history/undo.js?v=1.2.0";
import { PresetManager } from "../../core/presets/manager.js?v=1.2.0";
import { SnapshotManager } from "../../core/snapshots/manager.js?v=1.2.0";
import { UiStateManager } from "../../core/storage/settings.js?v=1.2.0";
import { closeSnapshotEditor } from "../editor/index.js?v=1.2.0";
import { onPhone } from "../layout.js?v=1.2.0";
import { showSnapshotGroupManager } from "../groups/manage.js?v=1.2.0";
import { appendLocalGroups } from "../groups/list.js?v=1.2.0";
import { showSnapshotMigrationModal } from "../migration/dialog.js?v=1.2.0";
import { paintSnapCards } from "./row.js?v=1.2.0";
import { handleSnapshotClick } from "./actions.js?v=1.2.0";
import { installSnapshotSelection } from "./selection.js?v=1.2.0";
function findMostSimilarPresetWithSnapshots(currentPresetName, allSnaps) {
    const otherPresetNames = Array.from(new Set(allSnaps.map(s => s.presetName)))
        .filter(name => name !== currentPresetName);
    if (otherPresetNames.length === 0)
        return null;
    let bestName = null;
    let maxScore = -1;
    const prefix = currentPresetName.split(/[\s-_vV\d.]+/)[0].toLowerCase();
    otherPresetNames.forEach(name => {
        let score = 0;
        const candidate = name.split(/[\s-_vV\d.]+/)[0];
        if (prefix && candidate && prefix === candidate.toLowerCase()) {
            score += 15;
        }
        let commonPrefixLen = 0;
        const minLen = Math.min(currentPresetName.length, name.length);
        for (let i = 0; i < minLen; i++) {
            if (currentPresetName[i].toLowerCase() === name[i].toLowerCase()) {
                commonPrefixLen++;
            }
            else {
                break;
            }
        }
        score += commonPrefixLen;
        if (score > maxScore) {
            maxScore = score;
            bestName = name;
        }
    });
    return maxScore > 2 ? bestName : otherPresetNames[0];
}
export function createSnapshotList({ isOpen, tasks, getQuery, rendered, rebuild, syncModalDynamicState }) {
    return function renderSnapshots(panel, preset, modal, viewMode = 'local') {
        closeSnapshotEditor(panel);
        modal.querySelector(':scope > .zero-snap-selection')?.remove();
        const refresh = (fresh = preset, mode = viewMode) => renderSnapshots(panel, fresh, modal, mode);
        function migrate(source = null) {
            if (!isOpen() || !panel.isConnected)
                return;
            return showSnapshotMigrationModal(preset, source, modal, fresh => {
                if (!isOpen() || !panel.isConnected)
                    return;
                UiStateManager.save({ snapshotViewMode: 'local' });
                refresh(fresh, 'local');
            });
        }
        const actionsForCard = { panel, preset, modal, isOpen, tasks, rendered, rebuild, refresh, migrate };
        panel.onclick = event => handleSnapshotClick(event, actionsForCard);
        rendered();
        panel.innerHTML = '';
        panel.appliedId = viewMode === 'local' ? SnapshotManager.lastApplied(preset.name) : null;
        const changeScope = mode => {
            if (viewMode === mode)
                return;
            if (panel.parentElement?.scrollTop)
                panel.parentElement.scrollTop = 0;
            UiStateManager.save({ snapshotViewMode: mode });
            refresh(preset, mode);
        };
        const followCurrent = () => {
            const select = modal.querySelector('.zero-preset-select');
            if (select?.disabled)
                return;
            const host = window.SillyTavern?.getContext?.()?.getPresetManager?.('openai');
            const name = host?.getSelectedPresetName?.() || PresetManager.listNamesSync().active;
            if (name === preset.name) {
                if (select?.value !== name)
                    syncModalDynamicState(modal);
                return changeScope('local');
            }
            const info = PresetManager.listNamesSync();
            const fresh = PresetManager.loadSync({ updateCache: false });
            if (!fresh || fresh.name !== info.active)
                return toastr.warning(__xT("0XbZbzZZeeFxPsSChhdwqdK-1wLI4ndmKr2kZK"));
            modal.querySelector('.zero-header')?.dismissPicker?.();
            UiStateManager.save({ snapshotViewMode: 'local' });
            rebuild(modal, fresh, info);
        };
        const query = getQuery().trim().toLowerCase();
        const other = viewMode === 'other', phone = onPhone(modal);
        panel.parentElement?.classList.toggle('other-scope', other);
        const allSnaps = SnapshotManager.list();
        let snaps = allSnaps.filter(s => (s.presetName !== preset.name) === other);
        const localCount = other ? allSnaps.length - snaps.length : snaps.length;
        const scope = (mode, name, n) => h('button', {
            type: 'button', class: 'zero-snapshot-toolbar-control', 'aria-label': name,
            'aria-pressed': String(viewMode === mode), onclick: () => mode === 'local' ? followCurrent() : changeScope(mode)
        }, name, h('small', { 'aria-hidden': 'true', text: n }));
        const scopes = h('div', { class: 'zero-snapshot-toolbar-scopes', role: 'group', 'aria-label': __xT("JaACMkFu04x") }, scope('local', __xT("SaA0lHvPyhr"), localCount), scope('other', __xT("rTsYKHvPyhr"), allSnaps.length - localCount));
        const main = h('div', { class: 'zero-snapshot-toolbar-main' }, scopes);
        const headerRow = h('div', { class: 'zero-snapshot-toolbar' }, main);
        const newSnapshot = () => showPrompt(modal, __xT("JaACMkIXODb"), __xT("RGbFJklT") + formatDate(Date.now()), async (name, group) => {
            const current = PresetManager.loadSync({ updateCache: false });
            if (!current || current.name !== preset.name)
                return toastr.warning(__xT("9nDZC7WJ_m8lGRLo6kvZDfBA6VrnHOtru3F_QNmk"));
            await SnapshotManager.create(name, current, null, group);
            if (!panel.isConnected)
                return;
            if (other)
                changeScope('local');
            else
                refresh();
        }, preset.name);
        const action = (title, label, icon, onclick) => h('button', {
            type: 'button', class: 'zero-snapshot-toolbar-control', title, 'aria-label': title, html: snapGlyph(icon), onclick
        }, label);
        const actions = h('div', { class: 'zero-snapshot-toolbar-actions zero-snapshot-secondary', role: 'group', 'aria-label': __xT("JaACMfIgCx1") }, action(__xT("JaACMkgl1DW"), phone && !other ? '' : __xT("OFEetz"), 'M3 6h7l2 2h9v12H3zM3 11h18', () => {
            showSnapshotGroupManager(panel, preset, modal, refresh);
        }), action(__xT("QCuuPqfU3fA"), phone && !other ? '' : __xT("zJ8Z-0"), 'M10 4h10v16H10M3 12h12m-5-5 5 5-5 5', () => migrate()));
        const create = h('button', { type: 'button', class: 'zero-snapshot-toolbar-control zero-snapshot-toolbar-new',
            title: __xT("PA5639_C3YA"), 'aria-label': __xT("PA5639_C3YA"), onclick: newSnapshot }, h('span', { class: 'zero-snapshot-toolbar-new-label', text: phone && !other ? __xT("Z_RPEz") : __xT("PA5639_C3YA") }));
        if (other)
            headerRow.append(actions);
        else
            main.append(actions);
        if (other)
            actions.append(create);
        else
            main.append(create);
        panel.tools.replaceChildren(headerRow);
        if (query) {
            snaps = snaps.filter(s => (s.name || '').toLowerCase().includes(query) ||
                (viewMode === 'other' && (s.presetName || '').toLowerCase().includes(query)));
        }
        if (viewMode === 'other') {
            headerRow.classList.add('zero-other-toolbar');
            const start = h('button', { type: 'button', class: 'zero-snapshot-toolbar-control zero-snap-batch', text: __xT("aTPhTlVl3_x") });
            start.disabled = !snaps.length;
            const actions = h('div', { class: 'zero-snapshot-toolbar-actions' });
            main.append(actions);
            const deletion = HistoryManager.pendingSnapshotDeletion;
            if (deletion)
                headerRow.appendChild(h('button', {
                    type: 'button', class: 'zero-snapshot-toolbar-control zero-snap-undo', text: __xT("xAwHR6Vl3_x"),
                    onclick: () => {
                        if (panel.isConnected && deletion === HistoryManager.pendingSnapshotDeletion)
                            HistoryManager.undo();
                    }
                }));
            actions.appendChild(start);
        }
        if (snaps.length === 0) {
            if (viewMode === 'local' && !query) {
                const emptyEl = h('div', { class: 'zero-empty', text: __xT("Lk_RGUoRP3PkJzskMd3QBz") });
                panel.appendChild(emptyEl);
                const similarPresetName = findMostSimilarPresetWithSnapshots(preset.name, allSnaps);
                if (similarPresetName) {
                    const banner = h('div', { class: 'zero-migration-banner' }, h('div', { class: 'zero-migration-banner-text' }, h('i', { class: 'fa-solid fa-lightbulb', style: 'color: var(--SmartThemeEmColor); margin-right: 6px;' }), `${__xT("yhchavFRtqpnhTIjUv4ImQRcTqbDvDuhSTy7IVaY9r52BK")}${similarPresetName}${__xT("Y6hfgBeZpzybp1qBpfayJErpJ9PbAz")}`), h('button', {
                        class: 'zero-btn primary sm',
                        text: __xT("CFkv2xPPlL32zdOM"),
                        onclick: () => {
                            migrate(similarPresetName);
                        }
                    }));
                    panel.appendChild(banner);
                }
            }
            else {
                panel.appendChild(h('div', { class: 'zero-empty', text: query ? __xT("7siWHLjCGUJC0dwPUYb") : __xT("zo615BevAxbioUsM5pB9pNJ7vwZQ3K") }));
            }
            return;
        }
        if (viewMode === 'local') {
            appendLocalGroups(panel, preset, snaps, query);
        }
        else {
            const container = h('div', { class: 'zero-other-snaps' });
            const cards = paintSnapCards(container, snaps, preset, panel);
            installSnapshotSelection({ header: headerRow, container, cards, snaps, panel, preset, modal, filtered: !!query, refresh });
            panel.appendChild(container);
        }
    };
}
