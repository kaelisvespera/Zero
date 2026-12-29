import { T as __xT } from "../../textTable.js?v=1.2.0";
import { PresetManager } from "../../core/presets/manager.js?v=1.2.0";
import { SnapshotManager } from "../../core/snapshots/manager.js?v=1.2.0";
import { GroupManager, HiddenManager } from "../../core/groups/manager.js?v=1.2.0";
import { SnapshotGroupManager } from "../../core/snapshots/groups.js?v=1.2.0";
import { groupKey } from "../dialogs.js?v=1.2.0";
function saveManualLinks(selectedSnapshotObj, preset, manualMappings, saveMappings) {
    const newManualLinks = {};
    for (const [snapEntryId, targetId] of manualMappings.entries()) {
        if (targetId && saveMappings.get(snapEntryId) !== false) {
            newManualLinks[snapEntryId] = targetId;
        }
    }
    if (Object.keys(newManualLinks).length > 0) {
        try {
            const links = JSON.parse(localStorage.getItem('zero_manual_links') || '{}');
            const keyPair = `${selectedSnapshotObj.presetName}::${preset.name}`;
            if (!links[keyPair])
                links[keyPair] = {};
            Object.assign(links[keyPair], newManualLinks);
            localStorage.setItem('zero_manual_links', JSON.stringify(links));
        }
        catch (e) {
            console.error('[Zero] Failed to save zero_manual_links:', e);
        }
    }
}
function initialToggle(prompt, session) {
    const { newEntriesCustomStates, newEntriesState } = session;
    if (newEntriesCustomStates.has(prompt.identifier))
        return newEntriesCustomStates.get(prompt.identifier);
    if (newEntriesState === 'on')
        return true;
    if (newEntriesState === 'off')
        return false;
    return prompt.enabled;
}
async function importAll(preset, session, promptIdMap, keepParams, applyToggles) {
    const { currentSourcePreset, sourcePrompts } = session;
    const allSourceSnaps = SnapshotManager.list(currentSourcePreset) || [];
    const snapshotIdMap = new Map();
    const byTarget = new Map();
    for (const [id, target] of promptIdMap)
        if (!byTarget.has(target))
            byTarget.set(target, id);
    for (const srcSnap of allSourceSnaps) {
        const bySource = new Map();
        for (const entry of srcSnap.entries || [])
            if (!bySource.has(entry.id))
                bySource.set(entry.id, entry);
        const tempPreset = {
            name: preset.name,
            prompts: preset.prompts.map(p => {
                const srcId = byTarget.get(p.identifier);
                const entry = srcId ? bySource.get(srcId) : null;
                return { ...p, enabled: entry ? entry.e : initialToggle(p, session) };
            })
        };
        const newSnap = await SnapshotManager.create(srcSnap.name, tempPreset, keepParams ? {
            samplingParams: srcSnap.samplingParams,
            additionalParams: srcSnap.additionalParams
        } : null);
        if (newSnap && newSnap.id) {
            snapshotIdMap.set(srcSnap.id, newSnap.id);
        }
    }
    SnapshotGroupManager.migrate(currentSourcePreset, preset.name, snapshotIdMap);
    GroupManager.migrate(currentSourcePreset, preset.name, promptIdMap);
    HiddenManager.migrate(currentSourcePreset, preset.name, promptIdMap);
    if (applyToggles) {
        const resolvedToggles = new Map();
        const sourceById = new Map(sourcePrompts.map(p => [p.identifier, p]));
        preset.prompts.forEach(p => {
            const srcId = byTarget.get(p.identifier);
            const src = srcId ? sourceById.get(srcId) : null;
            resolvedToggles.set(p.identifier, src ? src.enabled : initialToggle(p, session));
        });
        await PresetManager.batchToggleMap(resolvedToggles);
        SnapshotManager.remember(preset.name, null);
    }
    toastr.success(__xT("qbkw9Y4rPReej_qyCBQv9OJDeCe73auhg_6foX1gSGEdD2"));
}
async function importOne(preset, session, form, applyToggles, destination, inheritGroup) {
    const { currentSourcePreset, selectedSnapshotObj, manualMappings, mappingResult } = session;
    const { matched, missing, newEntries } = mappingResult;
    const { nameInput, copyCheckbox, keepParamsCheckbox } = form;
    const resolvedToggles = new Map();
    matched.forEach(m => {
        resolvedToggles.set(m.targetPrompt.identifier, m.snapEntry.e);
    });
    for (const ne of newEntries)
        resolvedToggles.set(ne.identifier, initialToggle(ne, session));
    const missingById = new Map(missing.map(e => [e.id, e]));
    for (const [snapEntryId, targetId] of manualMappings.entries()) {
        const se = missingById.get(snapEntryId);
        if (se && targetId) {
            resolvedToggles.set(targetId, se.e);
        }
    }
    const newSnapName = nameInput.value.trim() || selectedSnapshotObj.name;
    const copyName = copyCheckbox.checked ? newSnapName : null;
    let newSnap = null;
    const keepParams = keepParamsCheckbox.checked;
    if (applyToggles) {
        newSnap = await SnapshotManager.applySmart(selectedSnapshotObj, preset, resolvedToggles, copyName, keepParams, destination);
        toastr.success(__xT("7gq7YQmK2NExFcNqNwn-z6JECDpTa0"));
    }
    else if (copyName) {
        const tempPreset = {
            name: preset.name,
            prompts: preset.prompts.map(p => ({
                ...p,
                enabled: resolvedToggles.has(p.identifier) ? resolvedToggles.get(p.identifier) : p.enabled
            }))
        };
        newSnap = await SnapshotManager.create(copyName, tempPreset, keepParams ? {
            samplingParams: selectedSnapshotObj.samplingParams,
            additionalParams: selectedSnapshotObj.additionalParams
        } : null, destination);
        toastr.success(`${__xT("hZsIUlGqBDWstz")}${copyName}${__xT("Y7LYepC08dW2zdOM")}`);
    }
    if (newSnap?.id && inheritGroup) {
        const srcGroups = SnapshotGroupManager.get(currentSourcePreset);
        const srcG = srcGroups.find(g => g.sids.includes(selectedSnapshotObj.id));
        if (srcG) {
            const snapshotIdMap = new Map([[selectedSnapshotObj.id, newSnap.id]]);
            SnapshotGroupManager.migrate(currentSourcePreset, preset.name, snapshotIdMap);
        }
    }
}
export function executeImport(applyToggles, { preset, session, form, menuBox, targetGroup, closeMigrationModal, onImported, signal }) {
    const { currentSourcePreset, selectedSnapshotObj, mappingResult, manualMappings, saveMappings } = session;
    if (session.importing)
        return;
    if (!selectedSnapshotObj || !mappingResult || !menuBox.isConnected)
        return;
    const current = SillyTavern.getContext().getPresetManager?.('openai')?.getSelectedPresetName?.();
    if (current && current !== preset.name)
        return toastr.warning(__xT("feCCrFQ2RyeXt9XRwAj-_fRPbvLGLE-cLMb"));
    const destination = groupKey(targetGroup);
    const inheritGroup = targetGroup.value === '@source';
    const { matched } = mappingResult;
    const promptIdMap = new Map();
    matched.forEach(m => {
        promptIdMap.set(m.snapEntry.id, m.targetPrompt.identifier);
    });
    for (const [snapEntryId, targetId] of manualMappings.entries()) {
        if (targetId) {
            promptIdMap.set(snapEntryId, targetId);
        }
    }
    session.importing = true;
    saveManualLinks(selectedSnapshotObj, preset, manualMappings, saveMappings);
    menuBox.innerHTML = __xT("dr7aLkQPnaVZWS2txdZEMHHhS1mSSbRYuTdX_1UKTKEFE_XwixzDAKtxIyzU7KNJWbMkC1FN1CvwxNl42o93Wpjo_dfeC_xUO60lsJRQZdb8Bq3TMfFphzheoJoPMtfkryZ0V-fmjdtCgssAt_tk0q3CCebXPfj0KLZucnAs4woiFX1j4VwjQEifUrZNKWhuUg9JU2bZlAhqht07c78F3zpascvwt6G_g925U3cuhArv2HsxHeA63bKTWs0N0c426j_n9VAdtqICHXEe5eJyKsCqU3JCTQPWjoZP3toMxVPzMrCmcLMbQ3eOpVg5UjoWT0HTA19DEf72ptWZRE42X-64XewUrL2BBB0EdhzzNzBPmluaIb__G7A4JPagjHOndRmUWsnITdXeQNNAtvqpT-EymDWVOU3lVCUR_SZhz-UnBRTI2QkqoVbCGV7UuK");
    let timer;
    const frame = requestAnimationFrame(() => {
        timer = setTimeout(async () => {
            try {
                if (!menuBox.isConnected)
                    return;
                const live = SillyTavern.getContext().getPresetManager?.('openai')?.getSelectedPresetName?.();
                if (live && live !== preset.name) {
                    closeMigrationModal();
                    return toastr.warning(__xT("feCCrFQ2RyeXt9XRwAj-_fRPbvLGLE-cLMb"));
                }
                if (selectedSnapshotObj.id === '__prompt_groups_only') {
                    GroupManager.migrate(currentSourcePreset, preset.name, promptIdMap);
                    toastr.success(__xT("xQdQBQ-Nn8qUP0ooJFQJqHuY46Z5CnIV7tMXQK"));
                }
                else if (selectedSnapshotObj.id === '__snapshot_groups_only') {
                    SnapshotGroupManager.migrate(currentSourcePreset, preset.name, new Map());
                    toastr.success(__xT("xQdQBQ-Nn8qUP0ooJFQJqHuY9bsTDmIV7tMXQK"));
                }
                else if (selectedSnapshotObj.id === '__all_snaps_and_groups') {
                    await importAll(preset, session, promptIdMap, form.keepParamsCheckbox.checked, applyToggles);
                }
                else {
                    await importOne(preset, session, form, applyToggles, destination, inheritGroup);
                }
                closeMigrationModal();
                onImported(await PresetManager.load() || preset);
            }
            catch (e) {
                console.error('[Zero] Import failed:', e);
                toastr.error(__xT("sYLI6_Yc8Rff432SGe6-j43wDpFl-haB"));
                closeMigrationModal();
            }
        }, 50);
    });
    signal.addEventListener('abort', () => {
        cancelAnimationFrame(frame);
        clearTimeout(timer);
    }, { once: true });
}
