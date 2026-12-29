import { T as __xT } from "../../textTable.js?v=1.2.0";
import { PresetManager } from "../../core/presets/manager.js?v=1.2.0";
import { ThemeManager } from "../../shared/ui/theme-manager.js?v=1.2.0";
import { onPhone } from "../layout.js?v=1.2.0";
import { h, snapGlyph } from "../dom.js?v=1.2.0";
import { field, groupSelect, subject } from "../dialogs.js?v=1.2.0";
import { buildCollapsibleSection, installSearch } from "./sections.js?v=1.2.0";
import { buildControls } from "./controls.js?v=1.2.0";
import { createMappingRenderer } from "./mapping.js?v=1.2.0";
import { bindSources } from "./source.js?v=1.2.0";
import { executeImport } from "./execute.js?v=1.2.0";
export async function showSnapshotMigrationModal(preset, preselectedSourceOrSnap, modal, onImported) {
    const panel = modal.querySelector('.zero-snap-list');
    let allPresets = [];
    try {
        const listInfo = await PresetManager.listNames();
        allPresets = (listInfo && listInfo.names) || PresetManager.listNamesSync()?.names || [];
    }
    catch (e) {
        console.warn('[Zero] PresetManager.listNames error in migration modal:', e);
        allPresets = PresetManager.listNamesSync()?.names || [];
    }
    const filteredSourcePresets = allPresets.filter(n => !n.startsWith(__xT("pdc")) && n !== preset.name);
    if (!panel?.isConnected || !modal.classList.contains('open'))
        return;
    const existingMigrationModal = document.getElementById('zero-migration-modal');
    existingMigrationModal?.dismiss?.();
    const lifetime = new AbortController();
    const { signal } = lifetime;
    const session = {
        currentSourcePreset: '', selectedSnapshotObj: null, sourcePrompts: [],
        mappingResult: null, renderTicket: 0, importing: false,
        manualMappings: new Map(), saveMappings: new Map(), newEntriesCustomStates: new Map(),
        newEntriesState: localStorage.getItem('zero_migration_new_entries_state') || 'default'
    };
    const menuBox = h('div', {
        id: 'zero-migration-modal', 'data-zero-skin': modal?.dataset.zeroSkin || 'original',
        'data-snapshot-layout': modal?.dataset.snapshotLayout || 'desktop',
        class: 'zero-migration-overlay'
    });
    ThemeManager.applyGlass(menuBox);
    menuBox.style.setProperty('position', 'fixed', 'important');
    menuBox.style.setProperty('inset', '0', 'important');
    menuBox.style.setProperty('width', '100vw', 'important');
    menuBox.style.setProperty('height', '100vh', 'important');
    menuBox.style.setProperty('height', '100%', 'important');
    menuBox.style.setProperty('pointer-events', 'auto', 'important');
    menuBox.style.setProperty('background', 'rgba(14, 37, 51, 0.40)', 'important');
    menuBox.style.setProperty('display', 'flex', 'important');
    menuBox.style.setProperty('align-items', onPhone(modal) ? 'flex-end' : 'center', 'important');
    menuBox.style.setProperty('justify-content', 'center', 'important');
    menuBox.style.setProperty('padding', onPhone(modal) ? '0' : '16px', 'important');
    menuBox.style.setProperty('box-sizing', 'border-box', 'important');
    menuBox.style.setProperty('overflow-y', 'auto', 'important');
    const previousFocus = document.activeElement;
    const closeMigrationModal = () => {
        if (signal.aborted)
            return;
        lifetime.abort();
        contentBox.dismissPicker?.();
        menuBox.remove();
        if (previousFocus?.isConnected)
            previousFocus.focus({ preventScroll: true });
    };
    menuBox.dismiss = closeMigrationModal;
    const handleKeyDown = (e) => {
        if (e.key === 'Escape' && !e.isComposing && !e.defaultPrevented && !document.getElementById('zero-compare-modal')) {
            e.stopPropagation();
            closeMigrationModal();
        }
    };
    document.addEventListener('keydown', handleKeyDown, { signal });
    const headerRow = h('div', {
        style: 'display: flex; align-items: center; justify-content: space-between; padding: 12px 16px 6px; border-bottom: 1px solid var(--zero-border-color, var(--SmartThemeBorderColor, rgba(255,255,255,0.08))); flex-shrink: 0;'
    }, h('div', { style: 'font-size: 15px; font-weight: bold; color: var(--SmartThemeBodyColor, #ddd); display: flex; align-items: center; gap: 8px;' }, h('span', { text: typeof preselectedSourceOrSnap === 'object' && preselectedSourceOrSnap ? __xT("x4X12ONIEIVx0KUk") : __xT("zPUNWGZ7f7fKsLoIVYA") })), h('button', {
        class: 'zero-close-btn interactable',
        type: 'button', title: __xT("TkLutbKsW1to7w-2HBwnhK"), 'aria-label': __xT("hhYhXWPP0IpJjpwP"), html: snapGlyph('M6 6l12 12M18 6 6 18'),
        style: 'background: transparent; border: none; color: inherit; cursor: pointer; font-size: 18px; opacity: 0.7; padding: 4px 8px; border-radius: 4px; display: flex; align-items: center; justify-content: center;',
        onclick: (e) => {
            e.stopPropagation();
            closeMigrationModal();
        }
    }));
    const descRow = h('div', {
        class: 'zero-migration-header-desc',
        style: 'margin: 0; padding: 4px 16px 10px; font-size: 11px; text-align: left; color: var(--SmartThemeEmColor, #aaa); border-bottom: 1px solid var(--zero-border-color, var(--SmartThemeBorderColor, rgba(255,255,255,0.05))); flex-shrink: 0; background: rgba(0,0,0,0.05);',
        text: __xT("Qn9Fs3mXmLgsdjxonZ2") + preset.name
    });
    const contentBox = h('div', {
        class: 'zero-confirm-box zero-migration-box',
        style: 'width: 94%; max-width: 620px; height: auto; max-height: calc(100vh - 32px); max-height: min(90dvh, 720px); margin: auto; display: flex; flex-direction: column; overflow: hidden; box-sizing: border-box; border-radius: 12px; box-shadow: 0 10px 32px rgba(5,22,34,.22); padding: 0;'
    }, headerRow, descRow);
    const scrollContainer = h('div', {
        class: 'zero-migration-scroll',
        style: 'overflow-y: auto; flex: 0 1 auto; min-height: 0; padding: 12px 16px; margin: 0;'
    });
    contentBox.appendChild(scrollContainer);
    const targetGroup = groupSelect(preset.name, '@source', true);
    const summary = h('div', { class: 'zero-sheet-stack zero-import-summary' }, subject(__xT("QCAxlJ_C3YA"), ''), field(__xT("JaACMkgl1DW"), targetGroup), h('small', { class: 'zero-copy-note' }));
    scrollContainer.append(summary);
    const settingsSection = buildCollapsibleSection('settings', __xT("esHgm136Lo29Viy74kz"), false);
    scrollContainer.appendChild(settingsSection.container);
    const searchInput = installSearch(scrollContainer, menuBox, signal);
    const form = buildControls(settingsSection, filteredSourcePresets, () => renderMappingUI());
    const { copyCheckbox } = form;
    const dynamicContainer = h('div');
    scrollContainer.appendChild(dynamicContainer);
    const applyBtn = h('button', { class: 'zero-btn primary', text: __xT("Or5nNNTuuxZCeK"), style: 'flex:1; justify-content:center;' });
    const importOnlyBtn = h('button', { class: 'zero-btn', text: __xT("dyydQgoF"), style: 'flex:1; justify-content:center;' });
    const cancelBtn = h('button', { class: 'zero-btn', text: __xT("kFmLF0"), style: 'flex:1; justify-content:center;', onclick: (e) => { e.stopPropagation(); closeMigrationModal(); } });
    applyBtn.disabled = importOnlyBtn.disabled = true;
    copyCheckbox.addEventListener('change', () => {
        importOnlyBtn.disabled = !copyCheckbox.checked || !session.mappingResult;
        updateSummary();
        localStorage.setItem('zero_migration_save_copy', copyCheckbox.checked.toString());
    });
    const btnRow = h('div', {
        class: 'zero-confirm-btns',
        style: 'margin: 0; padding: 12px 16px; display: flex; gap: 10px; flex-shrink: 0; border-top: 1px solid var(--zero-border-color, var(--SmartThemeBorderColor, rgba(255,255,255,0.08))); background: rgba(0,0,0,0.08);'
    }, cancelBtn, importOnlyBtn, applyBtn);
    contentBox.appendChild(btnRow);
    menuBox.appendChild(contentBox);
    menuBox.addEventListener('pointerdown', (e) => e.stopPropagation());
    menuBox.addEventListener('click', (e) => {
        if (e.target === menuBox) {
            e.stopPropagation();
            closeMigrationModal();
        }
    });
    const targetContainer = modal.closest('#zero-overlay') || document.body;
    targetContainer.appendChild(menuBox);
    headerRow.querySelector('button').focus({ preventScroll: true });
    function updateSummary() {
        const { selectedSnapshotObj, currentSourcePreset } = session;
        summary.hidden = !selectedSnapshotObj || String(selectedSnapshotObj.id).startsWith('__');
        summary.querySelector('strong').textContent = selectedSnapshotObj?.name || '';
        summary.querySelector('.zero-sheet-subject small').textContent = __xT("lmPE4esx8db7sz") + (selectedSnapshotObj?.presetName || currentSourcePreset);
        summary.querySelector('label').hidden = !copyCheckbox.checked;
        summary.querySelector('.zero-copy-note').textContent = copyCheckbox.checked ? __xT("5l275xrknZ--FZbeQ_vcJyFDI3tUsC_-2KvT5wdHB49lk-c0") : __xT("GELbYAyDJ40Knokxwh7_s_hVVKJkKTHezHa4M_hOx5MYNrBLu-OmI28Mktr");
    }
    const renderMappingUI = createMappingRenderer({ menuBox, dynamicContainer, applyBtn, importOnlyBtn,
        searchInput, form, preset, session, signal });
    const request = { preset, session, form, menuBox, targetGroup, closeMigrationModal, onImported, signal };
    applyBtn.addEventListener('click', () => executeImport(true, request));
    importOnlyBtn.addEventListener('click', () => executeImport(false, request));
    await bindSources({ form, session, menuBox, contentBox, scrollContainer, dynamicContainer, summary, targetGroup,
        applyBtn, importOnlyBtn, filteredSourcePresets, preselectedSourceOrSnap, updateSummary, renderMappingUI });
}
