import { T as __xT } from "../../textTable.js?v=1.2.0";
import { h } from "../dom.js?v=1.2.0";
import { SnapshotManager } from "../../core/snapshots/manager.js?v=1.2.0";
import { UiStateManager } from "../../core/storage/settings.js?v=1.2.0";
import { getPresetPromptsWithEnabled } from "../../core/presets/renames.js?v=1.2.0";
import { popupChoices } from "../../shared/pickers/choices.js?v=1.2.0";
const modes = new Map([
    ['__all_snaps_and_groups', __xT("763fCfsq-Yb")],
    ['__prompt_groups_only', __xT("x4iyvtUp7mYCoap0")],
    ['__snapshot_groups_only', __xT("x4iyvEFI0LaCoap0")],
    ['__active_layout', __xT("1hX326Fm426ZQrwM")]
]);
export async function bindSources({ form, session, menuBox, contentBox, scrollContainer, dynamicContainer, summary, targetGroup, applyBtn, importOnlyBtn, filteredSourcePresets, preselectedSourceOrSnap, updateSummary, renderMappingUI }) {
    const { sourceSelect, snapSelect, nameInput, nameRow, copyCheckbox, copyRow, paramsRow } = form;
    let selectionTicket = 0;
    function resetSelection() {
        selectionTicket++;
        session.renderTicket++;
        session.selectedSnapshotObj = session.mappingResult = null;
        session.sourcePrompts = [];
        summary.hidden = true;
        applyBtn.disabled = importOnlyBtn.disabled = true;
        dynamicContainer.replaceChildren();
    }
    async function updateSnapshotsDropdown(requested) {
        snapSelect.replaceChildren();
        session.currentSourcePreset = sourceSelect.value;
        if (!session.currentSourcePreset)
            return resetSelection();
        const savedSnaps = SnapshotManager.list(session.currentSourcePreset);
        for (const [value, label] of modes)
            snapSelect.appendChild(h('option', { value, text: '[' + label + ']' }));
        savedSnaps.forEach(snap => {
            snapSelect.appendChild(h('option', { value: snap.id, text: snap.name }));
        });
        if (typeof requested === 'string' && savedSnaps.some(s => s.id === requested))
            snapSelect.value = requested;
        choices?.sync();
        await loadSelectedSnapshot();
    }
    async function loadSelectedSnapshot() {
        resetSelection();
        const ticket = selectionTicket;
        const snapId = snapSelect.value, source = session.currentSourcePreset;
        targetGroup.value = '@source';
        choices?.sync();
        const special = modes.has(snapId);
        const saved = special ? null : SnapshotManager.list(source).find(s => s.id === snapId);
        const prompts = special || saved ? await getPresetPromptsWithEnabled(source) : [];
        if (ticket !== selectionTicket || !menuBox.isConnected)
            return;
        session.sourcePrompts = prompts;
        session.selectedSnapshotObj = special ? {
            id: snapId, name: modes.get(snapId), presetName: source, ts: Date.now(),
            entries: prompts.map(p => ({ id: p.identifier, n: p.name || p.identifier, e: p.enabled === true }))
        } : saved;
        const batch = snapId === '__all_snaps_and_groups';
        const promptGroups = snapId === '__prompt_groups_only';
        const groupsOnly = promptGroups || snapId === '__snapshot_groups_only';
        const canCopy = !batch && !groupsOnly;
        nameRow.style.display = copyRow.style.display = canCopy ? 'flex' : 'none';
        if (canCopy) {
            if (saved)
                nameInput.value = saved.name;
            else if (snapId === '__active_layout')
                nameInput.value = source + __xT("uwztSYri0AgZg0");
            copyCheckbox.disabled = false;
            const pref = localStorage.getItem('zero_migration_save_copy');
            copyCheckbox.checked = pref === null || pref === 'true';
        }
        applyBtn.textContent = batch ? __xT("kd830JhlpopF03_T7wA") : groupsOnly ? (promptGroups ? __xT("lAQ12tUp7mYCoap0") : __xT("lAQ12EFI0LaCoap0")) : __xT("Or5nNNTuuxZCeK");
        importOnlyBtn.textContent = batch ? __xT("mHWN3aYfsDOSBK") : __xT("dyydQgoF");
        importOnlyBtn.style.display = groupsOnly ? 'none' : 'inline-flex';
        updateSummary();
        const decouple = UiStateManager.get().decoupleJailbreak === true;
        const showParams = !decouple && (snapId === '__all_snaps_and_groups' || (!snapId.startsWith('__')));
        paramsRow.style.display = showParams ? 'flex' : 'none';
        session.manualMappings.clear();
        session.saveMappings.clear();
        session.newEntriesCustomStates.clear();
        return renderMappingUI();
    }
    const choices = popupChoices(contentBox);
    sourceSelect.addEventListener('change', updateSnapshotsDropdown);
    snapSelect.addEventListener('change', loadSelectedSnapshot);
    if (filteredSourcePresets.length === 0) {
        scrollContainer.appendChild(h('div', { class: 'zero-empty', text: __xT("C7t3LfvCknk_OF_EKYRQjjkkO6Nn2ZzI_vr") }));
        applyBtn.disabled = true;
        importOnlyBtn.disabled = true;
    }
    else {
        let defaultSource = filteredSourcePresets[0];
        let preselectedSnapId = null;
        if (preselectedSourceOrSnap) {
            if (typeof preselectedSourceOrSnap === 'string') {
                if (filteredSourcePresets.includes(preselectedSourceOrSnap)) {
                    defaultSource = preselectedSourceOrSnap;
                }
            }
            else if (typeof preselectedSourceOrSnap === 'object' && preselectedSourceOrSnap.presetName) {
                if (filteredSourcePresets.includes(preselectedSourceOrSnap.presetName)) {
                    defaultSource = preselectedSourceOrSnap.presetName;
                    preselectedSnapId = preselectedSourceOrSnap.id;
                }
            }
        }
        sourceSelect.value = defaultSource;
        choices?.sync();
        await updateSnapshotsDropdown(preselectedSnapId);
    }
}
