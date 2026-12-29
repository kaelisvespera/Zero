import { T as __xT } from "../../textTable.js?v=1.2.0";
import { getSettings, saveSettings } from "../storage/settings.js?v=1.2.0";
import { readGroupPayload } from "../groups/shared.js?v=1.2.0";
import { getOpenai, getPromptManager } from "../../platform/openai.js?v=1.2.0";
import { groupAccess } from "../groups/access.js?v=1.2.0";
import { presetCache } from "../presets/cache.js?v=1.2.0";
let undoStack = [];
let redoStack = [];
let alreadyRecorded = false;
let isRestoring = false;
function safeClone(obj) {
    if (obj === null || typeof obj !== 'object')
        return obj;
    if (typeof structuredClone === 'function') {
        try {
            return structuredClone(obj);
        }
        catch (e) { }
    }
    return JSON.parse(JSON.stringify(obj));
}
export const HistoryManager = {
    clear() {
        undoStack = [];
        redoStack = [];
        alreadyRecorded = false;
        isRestoring = false;
        this.updateButtonsState();
    },
    captureState(scope, preparedPreset) {
        try {
            const pm = SillyTavern.getContext().getPresetManager('openai');
            if (!pm)
                return null;
            const { presets, preset_names } = pm.getPresetList();
            const activePresetName = pm.getSelectedPresetName();
            const target = scope?.name && pm.getCompletionPresetByName(scope.name);
            const clonedPresets = target && preparedPreset ? [preparedPreset] : safeClone(target ? [target] : presets);
            const clonedNames = target ? [scope.name] : safeClone(preset_names);
            const zeroSettings = safeClone(getSettings());
            let manualLinks = {};
            try {
                manualLinks = JSON.parse(localStorage.getItem('zero_manual_links') || '{}');
            }
            catch (e) { }
            return {
                scope: target ? scope : null,
                presets: clonedPresets,
                preset_names: clonedNames,
                activePresetName: activePresetName,
                zeroSettings: zeroSettings,
                manualLinks
            };
        }
        catch (e) {
            console.error('[Zero] Failed to capture state for undo:', e);
            return null;
        }
    },
    record(scope, preparedPreset) {
        if (isRestoring || alreadyRecorded)
            return;
        const state = this.captureState(scope, preparedPreset);
        if (!state)
            return;
        alreadyRecorded = true;
        Promise.resolve().then(() => {
            alreadyRecorded = false;
        });
        undoStack.push(state);
        if (undoStack.length > 5) {
            undoStack.shift();
        }
        redoStack = [];
        this.updateButtonsState();
    },
    get pendingSnapshotDeletion() {
        const entry = undoStack.at(-1);
        return entry?.deletion ?? null;
    },
    recordCopy(toggleCopy, kind = 'copy') {
        undoStack.push({ toggleCopy, deletion: kind === 'deleteOtherSnapshots' ? Symbol() : null });
        if (undoStack.length > 5)
            undoStack.shift();
        redoStack = [];
        this.updateButtonsState();
    },
    async toggleCopy(from, to, redo) {
        if (isRestoring)
            return;
        const entry = from.at(-1);
        isRestoring = true;
        try {
            await entry.toggleCopy(redo);
            if (from.at(-1) === entry)
                to.push(from.pop());
            window.dispatchEvent(new Event('zero-history-changed'));
        }
        catch (err) {
            toastr.warning(err.message);
        }
        finally {
            isRestoring = false;
            this.updateButtonsState();
        }
    },
    async undo() {
        if (undoStack.length === 0 || isRestoring)
            return;
        if (undoStack.at(-1).toggleCopy)
            return this.toggleCopy(undoStack, redoStack, false);
        const currentState = this.captureState(undoStack.at(-1).scope);
        if (currentState) {
            redoStack.push(currentState);
            if (redoStack.length > 5) {
                redoStack.shift();
            }
        }
        const prevState = undoStack.pop();
        await this.restoreState(prevState);
        this.updateButtonsState();
        window.dispatchEvent(new Event('zero-history-changed'));
    },
    async redo() {
        if (redoStack.length === 0 || isRestoring)
            return;
        if (redoStack.at(-1).toggleCopy)
            return this.toggleCopy(redoStack, undoStack, true);
        const currentState = this.captureState(redoStack.at(-1).scope);
        if (currentState) {
            undoStack.push(currentState);
            if (undoStack.length > 5) {
                undoStack.shift();
            }
        }
        const nextState = redoStack.pop();
        await this.restoreState(nextState);
        this.updateButtonsState();
        window.dispatchEvent(new Event('zero-history-changed'));
    },
    async restoreState(snapshot) {
        try {
            isRestoring = true;
            const pm = SillyTavern.getContext().getPresetManager('openai');
            if (!pm)
                return;
            const list = pm.getPresetList();
            const isKeyed = pm.isKeyedApi();
            const currentPresetsMap = new Map();
            if (isKeyed) {
                if (Array.isArray(list.preset_names)) {
                    list.preset_names.forEach((name, idx) => {
                        const presetData = list.presets[idx];
                        if (presetData) {
                            currentPresetsMap.set(name, presetData);
                        }
                    });
                }
            }
            else {
                if (list.preset_names && typeof list.preset_names === 'object') {
                    for (const name in list.preset_names) {
                        const idx = list.preset_names[name];
                        const presetData = list.presets[idx];
                        if (presetData) {
                            currentPresetsMap.set(name, presetData);
                        }
                    }
                }
            }
            const snapshotPresetsMap = new Map();
            if (snapshot.scope) {
                const { name } = snapshot.scope;
                if (!currentPresetsMap.has(name)) {
                    toastr.warning(__xT("k2OLY80A-mfOHPRFVt9kUDKVSALPHYXigvpLcWnL"));
                    return;
                }
                snapshotPresetsMap.set(name, snapshot.presets[0]);
            }
            else if (isKeyed) {
                if (Array.isArray(snapshot.preset_names)) {
                    snapshot.preset_names.forEach((name, idx) => {
                        const presetData = snapshot.presets[idx];
                        if (presetData) {
                            snapshotPresetsMap.set(name, presetData);
                        }
                    });
                }
            }
            else {
                if (snapshot.preset_names && typeof snapshot.preset_names === 'object') {
                    for (const name in snapshot.preset_names) {
                        const idx = snapshot.preset_names[name];
                        const presetData = snapshot.presets[idx];
                        if (presetData) {
                            snapshotPresetsMap.set(name, presetData);
                        }
                    }
                }
            }
            for (const name of currentPresetsMap.keys()) {
                if (!snapshotPresetsMap.has(name))
                    continue;
                const past = snapshotPresetsMap.get(name);
                const live = groupAccess._readSharedPreset(name, true)?.payload;
                if (!live && !readGroupPayload(past))
                    continue;
                const updated = { ...past, extensions: { ...past.extensions } };
                const box = { ...updated.extensions.baibaiToolkit };
                if (live) {
                    const payload = structuredClone(live);
                    const versions = snapshot.scope?.groupChange;
                    if (versions?.includes(JSON.stringify(live.groups))) {
                        const previous = readGroupPayload(past)?.groups;
                        if (previous && !payload.groups.some(g => !previous.some(p => p.id === g.id)
                            && Object.entries(payload.prompts || {}).some(([k, v]) => v?.groupId === g.id && !snapshot.scope.inserted.includes(k)))) {
                            payload.groups = structuredClone(previous);
                        }
                    }
                    if (snapshot.scope?.inserted?.length) {
                        const validGroups = new Set(payload.groups.map(g => g.id));
                        const prior = readGroupPayload(past)?.prompts;
                        for (const id of snapshot.scope.inserted) {
                            const assignment = prior?.[id];
                            if (assignment && validGroups.has(assignment.groupId)) {
                                payload.prompts ??= {};
                                payload.prompts[id] = structuredClone(assignment);
                            }
                            else if (assignment && assignment.groupId == null) {
                                payload.prompts ??= {};
                                payload.prompts[id] = structuredClone(assignment);
                            }
                            else if (payload.prompts)
                                delete payload.prompts[id];
                        }
                    }
                    box.presetPromptGroups = payload;
                }
                else
                    delete box.presetPromptGroups;
                updated.extensions.baibaiToolkit = box;
                snapshotPresetsMap.set(name, updated);
            }
            const syncTasks = [];
            for (const name of currentPresetsMap.keys()) {
                if (!snapshot.scope && !snapshotPresetsMap.has(name)) {
                    syncTasks.push((async () => {
                        try {
                            await pm.deletePreset(name);
                        }
                        catch (e) {
                            console.error('[Zero] Failed to delete preset on undo/redo:', name, e);
                        }
                    })());
                }
            }
            for (const [name, presetData] of snapshotPresetsMap.entries()) {
                const currentData = currentPresetsMap.get(name);
                if (snapshot.scope || !currentData || JSON.stringify(currentData) !== JSON.stringify(presetData)) {
                    syncTasks.push((async () => {
                        try {
                            await pm.savePreset(name, presetData, { skipUpdate: true });
                        }
                        catch (e) {
                            console.error('[Zero] Failed to save preset on undo/redo:', name, e);
                        }
                    })());
                }
            }
            if (syncTasks.length > 0) {
                await Promise.all(syncTasks);
            }
            if (snapshot.scope) {
                const { name } = snapshot.scope;
                const index = Array.isArray(list.preset_names) ? list.preset_names.indexOf(name) : list.preset_names[name];
                list.presets[index] = snapshotPresetsMap.get(name);
            }
            else {
                list.presets.length = 0;
                const nameByIndex = Array.isArray(snapshot.preset_names) ? snapshot.preset_names : new Map(Object.entries(snapshot.preset_names ?? {}).map(([name, index]) => [Number(index), name]));
                snapshot.presets.forEach((preset, index) => {
                    const name = Array.isArray(nameByIndex) ? nameByIndex[index] : nameByIndex.get(index);
                    list.presets.push(snapshotPresetsMap.get(name) ?? preset);
                });
                if (Array.isArray(list.preset_names)) {
                    list.preset_names.length = 0;
                    snapshot.preset_names.forEach(n => list.preset_names.push(n));
                }
                else if (list.preset_names && typeof list.preset_names === 'object') {
                    for (const key in list.preset_names)
                        delete list.preset_names[key];
                    Object.assign(list.preset_names, snapshot.preset_names);
                }
            }
            const s = getSettings();
            for (const key in s) {
                delete s[key];
            }
            Object.assign(s, JSON.parse(JSON.stringify(snapshot.zeroSettings)));
            saveSettings();
            if (snapshot.manualLinks) {
                localStorage.setItem('zero_manual_links', JSON.stringify(snapshot.manualLinks));
            }
            else {
                localStorage.removeItem('zero_manual_links');
            }
            presetCache.current = null;
            const currentActiveName = pm.getSelectedPresetName();
            if (snapshot.scope && currentActiveName !== snapshot.scope.name)
                return;
            const targetActiveName = snapshot.scope ? currentActiveName : snapshot.activePresetName || currentActiveName;
            if (targetActiveName) {
                if (typeof pm.loadPreset === 'function') {
                    await pm.loadPreset(targetActiveName);
                }
                else {
                    const activeVal = pm.findPreset(targetActiveName);
                    if (activeVal !== undefined && activeVal !== null) {
                        await pm.selectPreset(activeVal);
                    }
                }
            }
            const openai = await getOpenai();
            const freshPm = openai?.promptManager ?? getPromptManager();
            if (freshPm && typeof freshPm.render === 'function') {
                if (typeof freshPm.renderDebounced === 'function') {
                    freshPm.renderDebounced();
                }
                else {
                    freshPm.render();
                }
            }
            if (typeof pm.render === 'function')
                pm.render();
            else if (typeof pm.populate === 'function')
                pm.populate();
        }
        catch (e) {
            console.error('[Zero] Failed to restore state:', e);
        }
        finally {
            isRestoring = false;
        }
    },
    updateButtonsState() {
        const hasUndo = undoStack.length > 0;
        const hasRedo = redoStack.length > 0;
        const $undoBtn = $('#zero-history-undo');
        const $redoBtn = $('#zero-history-redo');
        if ($undoBtn.length) {
            $undoBtn.prop('disabled', !hasUndo).css('opacity', hasUndo ? '1' : '0.4').css('cursor', hasUndo ? 'pointer' : 'default');
        }
        if ($redoBtn.length) {
            $redoBtn.prop('disabled', !hasRedo).css('opacity', hasRedo ? '1' : '0.4').css('cursor', hasRedo ? 'pointer' : 'default');
        }
    }
};
export { isRestoring };
