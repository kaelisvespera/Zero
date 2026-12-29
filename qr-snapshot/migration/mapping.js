import { T as __xT } from "../../textTable.js?v=1.2.0";
import { h } from "../dom.js?v=1.2.0";
import { SnapshotManager } from "../../core/snapshots/manager.js?v=1.2.0";
import { popupChoices } from "../../shared/pickers/choices.js?v=1.2.0";
import { buildCollapsibleSection } from "./sections.js?v=1.2.0";
import { createMappingPicker } from "./picker.js?v=1.2.0";
import { appendMissing } from "./links.js?v=1.2.0";
export function createMappingRenderer({ menuBox, dynamicContainer, applyBtn, importOnlyBtn, searchInput, form, preset, session, signal }) {
    const picker = createMappingPicker(signal);
    const { copyCheckbox } = form;
    const { newEntriesCustomStates } = session;
    return async function renderMappingUI() {
        picker.close();
        const { selectedSnapshotObj, sourcePrompts } = session;
        const ticket = ++session.renderTicket;
        session.mappingResult = null;
        dynamicContainer.innerHTML = __xT("_DJHu6MS9PwgHt_RrrYhfQqYGG1XAXM-y3ScKQ_i1BZDtlAMRotIZ04ga0x6P8v7SzWR5mbvMpXA-U_c41DAErqhl7mZRX1KFC0dYDxEndTFX7rOc5Z4QMiRqLoEFZN9tjFK7EbMbgiDdA4xpQhbeZaQe6b9yEaW1A13nBYiz_jTZ_lPrTPaJRlzjTJ_-KXSEe0WojG8pxbb0Xb3fixrsvSUrAgaLby54DCP-mybzZmXm4Fgq6GW4o-GkLu5lEo81kbY69QBqM9B1bs7F22n-Et5WzUAVKAZBcfJXvBeKhi4x0GUreyUr2VPP6cIkTOLxzoXUqFQr5dflJr9Pw3VLXOJKEQb2wFqeqSO0YDP81AYlEvc78ymxLcDIO7_qjDiM8xEUqLkGnMwdXuoKTmwfQ41z-vvQKq315ZJd3iRViR7qHrqsXzbJZZl_56yUXjZBmW");
        applyBtn.disabled = true;
        importOnlyBtn.disabled = true;
        if (!selectedSnapshotObj) {
            dynamicContainer.innerHTML = '';
            dynamicContainer.appendChild(h('div', { class: 'zero-empty', text: __xT("_VQX2hHoi8WaQdVm") }));
            applyBtn.disabled = true;
            importOnlyBtn.disabled = true;
            return;
        }
        const threshold = form.threshold;
        const snapObj = selectedSnapshotObj;
        const srcPrompts = sourcePrompts;
        const result = await SnapshotManager.computeMapping(snapObj, preset, srcPrompts, threshold);
        if (ticket !== session.renderTicket || !menuBox.isConnected)
            return;
        session.mappingResult = result;
        dynamicContainer.innerHTML = '';
        applyBtn.disabled = false;
        importOnlyBtn.disabled = snapObj.id !== '__all_snaps_and_groups' && !copyCheckbox.checked;
        const { matched, newEntries } = result;
        if (matched.length > 0) {
            const section = buildCollapsibleSection('matched', `${__xT("ZSLAokQdqLLBiSgOEYJrOGxi")}${matched.length})`, false, (body) => {
                const inner = h('div', { style: 'padding: 8px 10px 4px;' });
                matched.forEach(m => {
                    const stateText = m.snapEntry.e ? 'ON' : 'OFF';
                    let matchTypeLabel = '';
                    let nameText = '';
                    if (m.type === 'content') {
                        const pct = Math.round((m.score || 1.0) * 100);
                        matchTypeLabel = pct === 100 ? __xT("KlmA_RPNUkA") : `${__xT("nkgQKLgDkZz")}${pct}%`;
                        nameText = `${m.snapEntry.n || m.snapEntry.id}${__xT("3FDkUSlT")}${m.targetPrompt.name || m.targetPrompt.identifier}`;
                    }
                    else if (m.type === 'name' || m.type === 'manual_link') {
                        matchTypeLabel = m.type === 'name' ? __xT("tlvIPuPNUkA") : __xT("eh-_laVec40");
                        nameText = `${m.snapEntry.n || m.snapEntry.id}${__xT("3FDkUSlT")}${m.targetPrompt.name || m.targetPrompt.identifier}`;
                    }
                    else {
                        matchTypeLabel = __xT("ZVo5oGsxdjwmCK");
                        nameText = m.targetPrompt.name || m.targetPrompt.identifier;
                    }
                    const row = h('div', { class: 'zero-migration-item' }, h('div', { style: 'display:flex; flex-direction:column; overflow:hidden; flex:1;' }, h('span', { class: 'zero-migration-item-name', text: nameText }), h('span', { class: 'zero-migration-item-meta', text: `${__xT("zPUNWkKCH2kMpzronZ2")}${stateText}` })), h('span', { class: 'zero-migration-badge matched', text: matchTypeLabel, style: 'flex-shrink:0;' }));
                    inner.appendChild(row);
                });
                body.appendChild(inner);
            });
            dynamicContainer.appendChild(section.container);
        }
        if (newEntries.length > 0) {
            const section = buildCollapsibleSection('new', `${__xT("1gqWeFb_Xxn_nCUf59ib8Ke7xZg8jz")}${newEntries.length})`, false, (body) => {
                const inner = h('div', { style: 'padding: 8px 10px 4px;' });
                const optDefault = h('option', { value: 'default', text: __xT("M_KxrZfqu0ZAOOFk") });
                optDefault.selected = (session.newEntriesState === 'default');
                const optOn = h('option', { value: 'on', text: __xT("Y6s_T_VCuwK") });
                optOn.selected = (session.newEntriesState === 'on');
                const optOff = h('option', { value: 'off', text: __xT("Y6s_T7p3Fk3") });
                optOff.selected = (session.newEntriesState === 'off');
                const globalSelect = h('select', { class: 'zero-preset-select', style: 'font-size: 11px; padding: 2px 6px; height: 24px;' }, optDefault, optOn, optOff);
                globalSelect.addEventListener('change', () => {
                    session.newEntriesState = globalSelect.value;
                    localStorage.setItem('zero_migration_new_entries_state', session.newEntriesState);
                    newEntries.forEach(ne => {
                        if (session.newEntriesState === 'on')
                            newEntriesCustomStates.set(ne.identifier, true);
                        else if (session.newEntriesState === 'off')
                            newEntriesCustomStates.set(ne.identifier, false);
                        else
                            newEntriesCustomStates.delete(ne.identifier);
                    });
                    renderMappingUI();
                });
                const globalControlRow = h('div', { style: 'display:flex; justify-content:space-between; align-items:center; padding: 4px 8px 8px; border-bottom: 1px dashed rgba(255,255,255,0.06); margin-bottom: 8px;' }, h('span', { text: __xT("BOfbctTt5x8U9R2Jc6CT0PY1RjK"), style: 'font-size:11px; color:var(--SmartThemeEmColor);' }), globalSelect);
                inner.appendChild(globalControlRow);
                popupChoices(globalControlRow, [globalSelect]);
                inner.appendChild(h('div', { class: 'zero-migration-section-desc', text: __xT("aC2ASYh-xLu14ynibXebqGEvkdM3lXsxdZBMR-5FIYKxV1r-U9OqC231uAFNqz") }));
                newEntries.forEach(ne => {
                    let isChecked = ne.enabled;
                    if (newEntriesCustomStates.has(ne.identifier)) {
                        isChecked = newEntriesCustomStates.get(ne.identifier);
                    }
                    else if (session.newEntriesState === 'on') {
                        isChecked = true;
                    }
                    else if (session.newEntriesState === 'off') {
                        isChecked = false;
                    }
                    const chk = h('input', { type: 'checkbox' });
                    chk.checked = isChecked;
                    chk.addEventListener('change', () => {
                        newEntriesCustomStates.set(ne.identifier, chk.checked);
                    });
                    const sw = h('label', { class: 'zero-switch' }, chk, h('span', { class: 'zero-slider' }));
                    const row = h('div', { class: 'zero-migration-item' }, h('span', { class: 'zero-migration-item-name', text: ne.name || ne.identifier }), h('div', { class: 'zero-migration-item-actions' }, h('span', { class: 'zero-migration-badge new', text: __xT("Z_TV92") }), sw));
                    inner.appendChild(row);
                });
                body.appendChild(inner);
            });
            dynamicContainer.appendChild(section.container);
        }
        appendMissing(dynamicContainer, result, session, picker, menuBox, signal);
        if (searchInput.value) {
            searchInput.dispatchEvent(new Event('input'));
        }
    };
}
