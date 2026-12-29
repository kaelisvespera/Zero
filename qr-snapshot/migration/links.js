import { T as __xT } from "../../textTable.js?v=1.2.0";
import { h } from "../dom.js?v=1.2.0";
import { getStringSimilarity } from "../../core/similarity.js?v=1.2.0";
import { buildCollapsibleSection } from "./sections.js?v=1.2.0";
import { showContentCompareModal } from "./compare.js?v=1.2.0";
export function appendMissing(dynamicContainer, result, session, picker, menuBox, signal) {
    const { missing, newEntries } = result;
    const { manualMappings, saveMappings, sourcePrompts } = session;
    const { createSearchableSelect } = picker;
    if (missing.length > 0) {
        const section = buildCollapsibleSection('missing', `${__xT("qhmIGFP0l2HgDkgOEYJrOGxi")}${missing.length})`, false, (body) => {
            const inner = h('div', { style: 'padding: 8px 10px 4px;' });
            inner.appendChild(h('div', { class: 'zero-migration-section-desc', text: __xT("5z6n1p5G1E0kA5DxYdGZefA4BhbwVSA1ikpQtkBL9Pq6OBpp_DgQPcGJ6p2ca0GV0i5_5kS_SyBUNlt6bfoawz") }));
            const byId = entries => {
                const index = new Map();
                for (const entry of entries)
                    if (!index.has(entry.identifier))
                        index.set(entry.identifier, entry);
                return index;
            };
            const targets = byId(newEntries), sources = byId(sourcePrompts);
            const selectOptions = [
                { value: '', text: __xT("XNVnWLONlU1fI2frtHAI6fcjDfxRc9Ahg1Cn_mq2") }
            ];
            newEntries.forEach(ne => {
                selectOptions.push({ value: ne.identifier, text: ne.name || ne.identifier });
            });
            missing.forEach(se => {
                let selectVal = manualMappings.get(se.id) || '';
                const linkChk = h('input', { type: 'checkbox' });
                linkChk.checked = saveMappings.get(se.id) !== false;
                linkChk.addEventListener('change', () => {
                    saveMappings.set(se.id, linkChk.checked);
                });
                const linkSw = h('label', { class: 'zero-switch' }, linkChk, h('span', { class: 'zero-slider' }));
                const compareBtn = h('button', { class: 'zero-btn sm', style: 'display:none; padding:2px 8px; font-size:11px;', text: __xT("nlNw4dd3efr") });
                const identicalBadge = h('span', { class: 'zero-migration-badge matched', style: 'display:none; font-size:10px; margin-left:4px;', text: __xT("KlmA_SVJ03A") });
                compareBtn.addEventListener('click', () => {
                    if (!selectVal)
                        return;
                    const targetP = targets.get(selectVal);
                    const sourceP = sources.get(se.id);
                    if (targetP && sourceP) {
                        showContentCompareModal(sourceP, targetP, menuBox.parentElement, signal);
                    }
                });
                let linkRow = null;
                const updateLinkVisibility = (val) => {
                    const hasVal = !!val;
                    if (linkRow)
                        linkRow.style.display = hasVal ? 'flex' : 'none';
                    compareBtn.style.display = hasVal ? 'inline-flex' : 'none';
                    if (hasVal) {
                        const targetP = targets.get(val);
                        const sourceP = sources.get(se.id);
                        if (targetP && sourceP) {
                            const score = getStringSimilarity(sourceP.content, targetP.content);
                            const pct = Math.round(score * 100);
                            identicalBadge.style.display = 'inline-block';
                            if (pct === 100) {
                                identicalBadge.textContent = __xT("KlmA_SVJ03A");
                                identicalBadge.className = 'zero-migration-badge matched';
                            }
                            else {
                                identicalBadge.textContent = `${__xT("nkgQKLgDkZz")}${pct}%`;
                                identicalBadge.className = 'zero-migration-badge new';
                            }
                        }
                        else {
                            identicalBadge.style.display = 'none';
                        }
                    }
                    else {
                        identicalBadge.style.display = 'none';
                    }
                };
                const select = createSearchableSelect(selectOptions, selectVal, (newVal) => {
                    selectVal = newVal;
                    if (newVal) {
                        manualMappings.set(se.id, newVal);
                    }
                    else {
                        manualMappings.delete(se.id);
                    }
                    updateLinkVisibility(newVal);
                });
                linkRow = h('div', { style: 'display:none; align-items:center; gap:6px; font-size:10px; color:var(--SmartThemeEmColor); margin-top:4px;' }, linkSw, h('span', { text: __xT("i0bfRDTq_IaM3bN_Cwqnnso2KkEgUXdPmzyAU2") }));
                updateLinkVisibility(selectVal);
                const row = h('div', { class: 'zero-migration-item', style: 'flex-direction:column; align-items:stretch; gap:4px; padding:8px 10px;' }, h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px;' }, h('div', { style: 'display:flex; align-items:center; gap:4px; overflow:hidden; flex:1;' }, h('span', { class: 'zero-migration-item-name', text: se.n || se.id, style: 'font-weight:bold; max-width:100%;' }), identicalBadge), h('span', { class: 'zero-migration-badge missing', text: __xT("z8mD3ioxdJ0mYz"), style: 'flex-shrink:0;' })), h('div', { style: 'display:flex; justify-content:space-between; align-items:center; font-size:10px; color:var(--SmartThemeEmColor);' }, h('span', { text: `${__xT("wZIZUg9WdHb7sz")}${se.e ? 'ON' : 'OFF'}` })), h('div', { style: 'display:flex; align-items:center; gap:8px; margin-top:4px;' }, h('span', { text: __xT("da1weCFAG1z"), style: 'font-size:11px; color:var(--SmartThemeEmColor); flex-shrink:0;' }), select, compareBtn), linkRow);
                inner.appendChild(row);
            });
            body.appendChild(inner);
        });
        dynamicContainer.appendChild(section.container);
    }
}
