import { T as __xT } from "../textTable.js?v=1.1.25";
import { groupBridgeKey, presetOrderIds, projectGroups, readGroupPayload, serializeGroups } from "./shared-groups.js?v=1.1.25";
const MODULE_NAME = 'zero';
function getSettings() {
    const ctx = SillyTavern.getContext();
    if (!ctx.extensionSettings[MODULE_NAME]) {
        ctx.extensionSettings[MODULE_NAME] = { groups: {}, snapshots: [], hidden: {}, linkages: {}, uiState: { activeTab: 'snapshots', ungroupedCol: false, scrollPositions: {}, enablePresetOpLog: true } };
    }
    const s = ctx.extensionSettings[MODULE_NAME];
    if (!s.hidden)
        s.hidden = {};
    if (!s.linkages)
        s.linkages = {};
    if (!s.uiState)
        s.uiState = { activeTab: 'snapshots', ungroupedCol: false, scrollPositions: {}, enablePresetOpLog: true };
    if (s.uiState.enablePresetOpLog === undefined)
        s.uiState.enablePresetOpLog = true;
    if (!s.uiState.scrollPositions)
        s.uiState.scrollPositions = {};
    return s;
}
function saveSettings() {
    SillyTavern.getContext().saveSettingsDebounced();
}
export const PresetNotes = {
    read() {
        const rows = getSettings().presetNotes;
        return new Map(Array.isArray(rows) ? rows : []);
    },
    write(notes) {
        getSettings().presetNotes = [...notes];
        saveSettings();
    }
};
export const PresetStars = {
    read() {
        const list = getSettings().presetStars;
        return new Set(Array.isArray(list) ? list : []);
    },
    write(names) {
        getSettings().presetStars = [...names];
        saveSettings();
    },
    remove(names) {
        const stars = this.read();
        const size = stars.size;
        for (const name of names)
            stars.delete(name);
        if (size !== stars.size)
            this.write(stars);
    }
};
export const StitchOrigins = {
    get(name) {
        const data = getSettings().stitchOrigins;
        return data && Object.hasOwn(data, name) ? data[name] : {};
    },
    write(name, records) {
        const data = getSettings().stitchOrigins ??= {};
        if (records)
            Object.defineProperty(data, name, { value: records, configurable: true, enumerable: true, writable: true });
        else
            delete data[name];
        saveSettings();
    },
    copyGroups(name, groups) {
        const map = getSettings().groups ??= {};
        if (groups)
            map[name] = structuredClone(groups);
        else
            delete map[name];
        saveSettings();
    },
    rename(from, to) {
        const rows = this.get(from);
        if (Object.keys(rows).length) {
            this.write(to, rows);
            this.write(from, null);
        }
    }
};
let _openaiModule = null;
let _openaiPending = null;
export async function getOpenai() {
    if (_openaiModule)
        return _openaiModule;
    return _openaiPending ??= import("../../../../openai.js")
        .then(module => (_openaiModule = module))
        .catch(error => { console.warn('[Zero] OpenAI module unavailable:', error); return null; })
        .finally(() => { _openaiPending = null; });
}
export function preloadOpenai() {
    getOpenai().catch(() => { });
}
export const UiStateManager = {
    get() {
        return getSettings().uiState;
    },
    save(changes) {
        const s = getSettings();
        if (!s.uiState)
            s.uiState = { activeTab: 'snapshots', ungroupedCol: false, scrollPositions: {} };
        Object.assign(s.uiState, changes);
        saveSettings();
    },
    saveScrollPos(tabId, scrollTop) {
        const state = this.get();
        if (!state.scrollPositions)
            state.scrollPositions = {};
        state.scrollPositions[tabId] = scrollTop;
    },
    getScrollPos(tabId) {
        const state = this.get();
        return (state.scrollPositions && state.scrollPositions[tabId]) || 0;
    }
};
let presetSwitches = 0;
let _preset = null;
let _presetNames = null;
export const PresetManager = {
    cached() { return _preset; },
    getPromptManager() {
        if (_openaiModule?.promptManager)
            return _openaiModule.promptManager;
        if (window.promptManager)
            return window.promptManager;
        if (window.openai?.promptManager)
            return window.openai.promptManager;
        const ctx = window.SillyTavern?.getContext?.();
        if (ctx?.promptManager)
            return ctx.promptManager;
        if (ctx?.getOpenaiModule?.()?.promptManager)
            return ctx.getOpenaiModule().promptManager;
        return null;
    },
    loadSync({ updateCache = true } = {}) {
        try {
            const promptManager = this.getPromptManager();
            const ctx = window.SillyTavern?.getContext?.();
            const pm = ctx?.getPresetManager?.('openai');
            if (!pm)
                return updateCache ? _preset : null;
            const presetName = pm.getSelectedPresetName() || 'Default';
            const presetObj = pm.getCompletionPresetByName?.(presetName);
            const liveOrder = promptManager?.getPromptOrderForCharacter?.(promptManager.activeCharacter);
            const promptOrder = liveOrder?.length ? liveOrder : (presetOrderIds(presetObj) ?? []);
            const presetMapById = new Map();
            const presetMapByName = new Map();
            if (presetObj && Array.isArray(presetObj.prompts)) {
                for (const x of presetObj.prompts) {
                    if (x.identifier)
                        presetMapById.set(x.identifier, x);
                    if (x.name)
                        presetMapByName.set(x.name, x);
                }
            }
            const liveById = Array.isArray(promptManager?.serviceSettings?.prompts)
                ? new Map(promptManager.serviceSettings.prompts.filter(p => p?.identifier).map(p => [p.identifier, p])) : null;
            let prompts = [];
            if (Array.isArray(promptOrder) && promptOrder.length > 0) {
                prompts = promptOrder.map(row => {
                    const orderItem = typeof row === 'string' ? { identifier: row } : row;
                    if (!orderItem?.identifier)
                        return null;
                    const p = liveById ? liveById.get(orderItem.identifier) : promptManager?.getPromptById?.(orderItem.identifier);
                    const presetP = presetMapById.get(orderItem.identifier) ||
                        (p ? (presetMapByName.get(p.name) || presetMapById.get(p.name)) : null) ||
                        presetMapByName.get(orderItem.identifier);
                    if (!p && !presetP)
                        return null;
                    const base = presetP || p;
                    if (updateCache && p && presetP && presetP.content !== undefined) {
                        p.content = presetP.content;
                    }
                    return {
                        ...(p || {}),
                        ...(presetP || {}),
                        identifier: orderItem.identifier,
                        name: base.name || orderItem.identifier,
                        enabled: orderItem.enabled ?? (base.enabled !== false)
                    };
                }).filter(Boolean);
            }
            if (prompts.length === 0 && presetObj && Array.isArray(presetObj.prompts)) {
                prompts = presetObj.prompts.map(p => ({
                    ...p,
                    identifier: p.identifier || p.name,
                    name: p.name || p.identifier,
                    enabled: p.enabled !== false
                }));
            }
            if (!prompts.length && (!updateCache || !_preset))
                return null;
            const loaded = {
                name: presetName,
                prompts: prompts
            };
            if (updateCache)
                _preset = loaded;
            return loaded;
        }
        catch (e) {
            return updateCache ? _preset : null;
        }
    },
    async load() {
        const syncPreset = this.loadSync();
        if (syncPreset)
            return syncPreset;
        const openai = await getOpenai();
        const promptManager = openai.promptManager;
        const pm = window.SillyTavern?.getContext?.()?.getPresetManager?.('openai');
        const presetName = pm?.getSelectedPresetName() || 'Default';
        const presetObj = pm?.getCompletionPresetByName?.(presetName);
        const promptOrder = promptManager?.getPromptOrderForCharacter?.(promptManager.activeCharacter) || [];
        const presetMapById = new Map();
        const presetMapByName = new Map();
        if (presetObj && Array.isArray(presetObj.prompts)) {
            for (const x of presetObj.prompts) {
                if (x.identifier)
                    presetMapById.set(x.identifier, x);
                if (x.name)
                    presetMapByName.set(x.name, x);
            }
        }
        const prompts = promptOrder.map(orderItem => {
            const p = promptManager ? promptManager.getPromptById(orderItem.identifier) : null;
            const presetP = presetMapById.get(orderItem.identifier) ||
                (p ? (presetMapByName.get(p.name) || presetMapById.get(p.name)) : null) ||
                presetMapByName.get(orderItem.identifier);
            if (!p && !presetP)
                return null;
            const base = presetP || p;
            if (p && presetP && presetP.content !== undefined) {
                p.content = presetP.content;
            }
            return {
                ...(p || {}),
                ...(presetP || {}),
                identifier: orderItem.identifier,
                name: base.name || orderItem.identifier,
                enabled: orderItem.enabled
            };
        }).filter(Boolean);
        _preset = {
            name: presetName,
            prompts: prompts
        };
        setTimeout(() => this.cleanupGarbage(), 2000);
        return _preset;
    },
    listNamesSync() {
        try {
            const ctx = SillyTavern.getContext();
            const pm = ctx.getPresetManager?.('openai');
            if (pm) {
                const list = pm.getPresetList();
                const names = pm.isKeyedApi() ? (list.preset_names || []) : Object.keys(list.preset_names || {});
                const active = pm.getSelectedPresetName();
                if (names && names.length > 0) {
                    return { names, active };
                }
            }
        }
        catch (e) { }
        let names = [];
        let active = 'Default';
        const selectEl = document.getElementById('settings_preset_openai');
        if (selectEl) {
            names = Array.from(selectEl.options).map(opt => opt.textContent.trim()).filter(Boolean);
            if (selectEl.selectedIndex >= 0) {
                active = selectEl.options[selectEl.selectedIndex].textContent.trim();
            }
        }
        return { names, active };
    },
    async listNames() {
        try {
            const ctx = SillyTavern.getContext();
            const pm = ctx.getPresetManager?.('openai');
            if (pm) {
                const list = pm.getPresetList();
                const names = pm.isKeyedApi() ? (list.preset_names || []) : Object.keys(list.preset_names || {});
                const active = pm.getSelectedPresetName();
                if (names.length > 0) {
                    return { names, active };
                }
            }
        }
        catch (e) {
            console.warn('[Zero] Failed to get preset list from context:', e);
        }
        let names = [];
        let active = '';
        const selectEl = document.getElementById('settings_preset_openai');
        if (selectEl) {
            names = Array.from(selectEl.options).map(opt => opt.textContent.trim());
            if (selectEl.selectedIndex >= 0) {
                active = selectEl.options[selectEl.selectedIndex].textContent.trim();
            }
        }
        return { names, active };
    },
    isSwitchingPreset() { return presetSwitches > 0; },
    async switchPreset(name, options = {}) {
        presetSwitches++;
        try {
            return await this._applyPreset(name, options);
        }
        finally {
            presetSwitches--;
        }
    },
    async _applyPreset(name, options) {
        const select = document.getElementById('settings_preset_openai');
        const option = Array.from(select?.options || []).find(o => o.textContent.trim() === name)
            ?? Array.from(select?.options || []).find(o => o.value === name);
        if (!option)
            return false;
        const target = option.textContent.trim();
        const openai = await getOpenai();
        if (!select.isConnected || !Array.from(select.options).includes(option))
            return false;
        const { eventSource, event_types } = SillyTavern.getContext();
        const activeName = () => openai?.oai_settings?.preset_settings_openai;
        const matches = () => select.value === option.value && (!activeName() || activeName() === target);
        const awaited = typeof openai?.getPresetApplicationPromise === 'function';
        if (select.value !== option.value) {
            const after = event_types?.OAI_PRESET_CHANGED_AFTER;
            const detach = eventSource?.removeListener ?? eventSource?.off;
            if (!awaited && !(after && typeof eventSource?.on === 'function' && typeof detach === 'function'))
                return false;
            let finish, timer;
            const fallback = awaited ? null : new Promise(resolve => {
                finish = () => { if (matches())
                    resolve(true); };
                eventSource.on(after, finish);
                timer = setTimeout(() => resolve(false), 5000);
            });
            try {
                select.value = option.value;
                select.dispatchEvent(new Event('change', { bubbles: true }));
                if (awaited)
                    await openai.getPresetApplicationPromise();
                else if (!await fallback)
                    return false;
            }
            catch (error) {
                console.warn('[Zero] Preset did not finish applying:', error);
                return false;
            }
            finally {
                clearTimeout(timer);
                if (finish)
                    detach.call(eventSource, after, finish);
            }
        }
        else if (awaited) {
            try {
                await openai.getPresetApplicationPromise();
            }
            catch {
                return false;
            }
        }
        if (!matches())
            return false;
        this.invalidate();
        if (!options.skipLinkage)
            window.triggerZeroApiLinkage?.(target);
        return true;
    },
    _nativeFlushTimer: null,
    _nativeFlushPm: null,
    _scheduleNativeFlush(promptManager) {
        if (promptManager)
            this._nativeFlushPm = promptManager;
        clearTimeout(this._nativeFlushTimer);
        this._nativeFlushTimer = setTimeout(() => this.flushNativeRender(), 120);
    },
    flushNativeRender() {
        clearTimeout(this._nativeFlushTimer);
        this._nativeFlushTimer = null;
        const pm = this._nativeFlushPm;
        this._nativeFlushPm = null;
        if (!pm)
            return;
        try {
            Promise.resolve(pm.saveServiceSettings?.()).catch(error => console.error('[Zero] Native save failed:', error));
        }
        catch (error) {
            console.error('[Zero] Native save failed:', error);
        }
        try {
            if (typeof pm.render === 'function') {
                Promise.resolve(pm.render(false)).catch(error => console.error('[Zero] Native render failed:', error));
            }
            else
                pm.renderDebounced?.();
        }
        catch (error) {
            console.error('[Zero] Native render failed:', error);
        }
        const ctx = window.SillyTavern?.getContext?.();
        if (typeof ctx?.saveSettingsDebounced === 'function') {
            ctx.saveSettingsDebounced();
        }
    },
    async togglePrompt(identifier, enabled) {
        const ctx = window.SillyTavern?.getContext?.();
        const pm = ctx?.getPresetManager?.('openai');
        const activePresetName = _preset?.name || pm?.getSelectedPresetName?.();
        const resolvedMap = resolvePromptConstraints(activePresetName, new Map([[identifier, enabled]]), _preset?.prompts);
        if (resolvedMap.size > 0) {
            await this.batchToggleMap(resolvedMap, false, activePresetName);
        }
    },
    async batchToggleMap(toggleMap, skipOpLog = false, explicitPresetName = null) {
        if (!_preset)
            await this.load();
        const ctx = window.SillyTavern?.getContext?.();
        const pm = ctx?.getPresetManager?.('openai');
        const activePresetName = pm?.getSelectedPresetName?.();
        const targetPresetName = explicitPresetName || _preset?.name || activePresetName || 'Default';
        const isActivePreset = Boolean(activePresetName && activePresetName === targetPresetName);
        HistoryManager.record({ name: targetPresetName });
        if (_preset?.name === targetPresetName && Array.isArray(_preset.prompts)) {
            _preset.prompts.forEach(p => {
                if (toggleMap.has(p.identifier)) {
                    p.enabled = toggleMap.get(p.identifier);
                }
                else if (p.name && toggleMap.has(p.name)) {
                    p.enabled = toggleMap.get(p.name);
                }
            });
        }
        const promptManager = this.getPromptManager();
        if (isActivePreset && promptManager) {
            const promptOrder = promptManager.getPromptOrderForCharacter(promptManager.activeCharacter) || [];
            let changed = false;
            const tokenCounts = (promptManager.tokenHandler && typeof promptManager.tokenHandler.getCounts === 'function')
                ? promptManager.tokenHandler.getCounts() : null;
            promptOrder.forEach(o => {
                if (toggleMap.has(o.identifier) || (o.name && toggleMap.has(o.name))) {
                    const en = toggleMap.has(o.identifier) ? toggleMap.get(o.identifier) : toggleMap.get(o.name);
                    o.enabled = en;
                    changed = true;
                    if (tokenCounts)
                        tokenCounts[o.identifier] = null;
                }
            });
            if (Array.isArray(promptManager.prompts)) {
                promptManager.prompts.forEach(p => {
                    if (toggleMap.has(p.identifier) || (p.name && toggleMap.has(p.name))) {
                        p.enabled = toggleMap.has(p.identifier) ? toggleMap.get(p.identifier) : toggleMap.get(p.name);
                    }
                });
            }
            if (changed) {
                this._scheduleNativeFlush(promptManager);
            }
        }
        if (pm) {
            const presetObj = pm.getCompletionPresetByName?.(targetPresetName);
            if (presetObj) {
                if (Array.isArray(presetObj.prompts)) {
                    presetObj.prompts.forEach(p => {
                        if (toggleMap.has(p.identifier)) {
                            p.enabled = toggleMap.get(p.identifier);
                        }
                        else if (p.name && toggleMap.has(p.name)) {
                            p.enabled = toggleMap.get(p.name);
                        }
                    });
                }
                if (Array.isArray(presetObj.prompt_order)) {
                    presetObj.prompt_order.forEach(item => {
                        if (item && Array.isArray(item.order)) {
                            item.order.forEach(o => {
                                if (o && (toggleMap.has(o.identifier) || (o.name && toggleMap.has(o.name)))) {
                                    o.enabled = toggleMap.has(o.identifier) ? toggleMap.get(o.identifier) : toggleMap.get(o.name);
                                }
                            });
                        }
                        else if (item && (toggleMap.has(item.identifier) || (item.name && toggleMap.has(item.name)))) {
                            item.enabled = toggleMap.has(item.identifier) ? toggleMap.get(item.identifier) : toggleMap.get(item.name);
                        }
                    });
                }
            }
        }
        if (typeof ctx?.saveSettingsDebounced === 'function') {
            ctx.saveSettingsDebounced();
        }
        if (!skipOpLog && toggleMap && toggleMap.size > 0) {
            const currentPresetName = targetPresetName;
            const promptItems = new Map();
            const allPrompts = _preset?.prompts || [];
            const lookup = new Map();
            for (const p of allPrompts) {
                const key = String(p.identifier);
                if (!lookup.has(key))
                    lookup.set(key, p);
                if (p.name && !lookup.has(p.name))
                    lookup.set(p.name, p);
            }
            for (const [id, en] of toggleMap.entries()) {
                const p = lookup.get(String(id));
                const uniqueKey = p ? (p.identifier !== undefined && p.identifier !== null ? String(p.identifier) : (p.name || id)) : id;
                const name = p ? (p.name || p.identifier) : id;
                promptItems.set(uniqueKey, { name, enabled: Boolean(en) });
            }
            if (promptItems.size === 1) {
                const item = Array.from(promptItems.values())[0];
                OpLogManager.add(currentPresetName, 'toggle', __xT("0Nc3V0"), item.name, item.enabled ? __xT("EkgfnkV0E1tZ75sm5dW9hK") : __xT("EkgfnkV0E1tZ7wtOUQ19hK"));
            }
            else if (promptItems.size > 1) {
                const onNames = [];
                const offNames = [];
                for (const item of promptItems.values()) {
                    if (item.enabled)
                        onNames.push(item.name);
                    else
                        offNames.push(item.name);
                }
                OpLogManager.add(currentPresetName, 'batch_toggle', __xT("L3ttTkVCXwA"), `${__xT("KmjSRM6ldJ07sz")}${promptItems.size}${__xT("VoVlK-HyF9x")}`, `${__xT("Z-Sso_lT")}${onNames.length}${__xT("2Qr-TABdpdhO-fb8")}${offNames.length}${__xT("WiOIsz")}`, { on: onNames, off: offNames });
            }
        }
        if (UiStateManager.get().autoToggleBoundRegex !== false) {
            import("../preset-manager/utils.js?v=1.1.25").then(m => m.syncBoundRegexOnPromptToggle(toggleMap, targetPresetName)).catch(e => {
                console.warn('[Zero] Failed to sync bound regex on batchToggleMap:', e);
            });
        }
    },
    invalidate() { _preset = null; _presetNames = null; },
    renameSettings(oldName, newName) {
        const s = getSettings();
        if (s.groups && s.groups[oldName]) {
            s.groups[newName] = s.groups[oldName];
            delete s.groups[oldName];
        }
        if (s.hidden && s.hidden[oldName]) {
            s.hidden[newName] = s.hidden[oldName];
            delete s.hidden[oldName];
        }
        if (s.linkages && s.linkages[oldName]) {
            s.linkages[newName] = s.linkages[oldName];
            delete s.linkages[oldName];
        }
        if (s.snapshots && Array.isArray(s.snapshots)) {
            s.snapshots.forEach(snap => {
                if (snap.presetName === oldName) {
                    snap.presetName = newName;
                }
            });
        }
        if (oldName !== newName && s.appliedSnapshots && Object.hasOwn(s.appliedSnapshots, oldName)) {
            setApplied(s, newName, s.appliedSnapshots[oldName]);
            delete s.appliedSnapshots[oldName];
        }
        const notes = PresetNotes.read();
        if (notes.has(oldName) && newName !== oldName) {
            notes.set(newName, notes.get(oldName));
            notes.delete(oldName);
            s.presetNotes = [...notes];
        }
        const stars = PresetStars.read();
        if (stars.delete(oldName))
            s.presetStars = [...stars.add(newName)];
        StitchOrigins.rename(oldName, newName);
        SnapshotGroupManager.renameSettings(oldName, newName);
        OpLogManager.renameSettings(oldName, newName);
        saveSettings();
    },
    async save() {
        this.flushNativeRender();
        let btn = document.getElementById('update_oai_preset');
        if (!btn || btn.offsetParent === null) {
            const btns = Array.from(document.querySelectorAll('[data-preset-manager-update]'))
                .filter(b => b.offsetParent !== null);
            if (btns.length > 0)
                btn = btns[0];
        }
        if (btn) {
            btn.click();
            return true;
        }
        return false;
    },
    async cleanupGarbage() {
    }
};
export async function detectPresetRenames() {
    try {
        const ctx = SillyTavern.getContext();
        const pm = ctx.getPresetManager?.('openai');
        if (!pm)
            return;
        const activePresets = pm.getCompletionPresetNames?.() || [];
        if (activePresets.length === 0)
            return;
        const s = getSettings();
        const storedPresets = new Set();
        if (s.snapshots && Array.isArray(s.snapshots)) {
            s.snapshots.forEach(snap => {
                if (snap.presetName)
                    storedPresets.add(snap.presetName);
            });
        }
        if (s.groups)
            Object.keys(s.groups).forEach(name => storedPresets.add(name));
        if (s.hidden)
            Object.keys(s.hidden).forEach(name => storedPresets.add(name));
        if (s.linkages)
            Object.keys(s.linkages).forEach(name => storedPresets.add(name));
        const orphaned = Array.from(storedPresets).filter(name => !activePresets.includes(name));
        if (orphaned.length === 0)
            return;
        const brandNew = activePresets.filter(name => !storedPresets.has(name));
        if (brandNew.length === 0)
            return;
        for (const newName of brandNew) {
            const newPrompts = await getPresetPromptsWithEnabled(newName);
            if (newPrompts.length === 0)
                continue;
            const newIds = new Set(newPrompts.map(p => p.identifier));
            for (const oldName of orphaned) {
                const oldSnaps = s.snapshots.filter(snap => snap.presetName === oldName);
                const hasOldData = oldSnaps.length > 0 || (s.groups && s.groups[oldName]);
                if (!hasOldData)
                    continue;
                const oldIds = new Set();
                oldSnaps.forEach(snap => {
                    if (snap.entries)
                        snap.entries.forEach(e => oldIds.add(e.id));
                });
                if (oldIds.size === 0 && s.groups && s.groups[oldName]) {
                    s.groups[oldName].forEach(g => {
                        if (g.pids)
                            g.pids.forEach(id => oldIds.add(id));
                    });
                }
                if (oldIds.size === 0)
                    continue;
                let matches = 0;
                oldIds.forEach(id => {
                    if (newIds.has(id))
                        matches++;
                });
                const similarity = matches / Math.max(oldIds.size, newIds.size);
                if (similarity >= 0.95) {
                    console.log(`[Zero] Detected preset rename from "${oldName}" to "${newName}". Auto-migrating snapshots and settings.`);
                    PresetManager.renameSettings(oldName, newName);
                    const idx = orphaned.indexOf(oldName);
                    if (idx !== -1)
                        orphaned.splice(idx, 1);
                    break;
                }
            }
        }
    }
    catch (e) {
        console.error('[Zero] Failed to auto-detect preset renames:', e);
    }
}
export async function getPresetPromptsWithEnabled(presetName) {
    try {
        const ctx = SillyTavern.getContext();
        const pm = ctx.getPresetManager?.('openai');
        if (!pm)
            return [];
        const presetData = pm.getCompletionPresetByName(presetName);
        if (!presetData || !presetData.prompts)
            return [];
        let orderList = [];
        if (Array.isArray(presetData.prompt_order) && presetData.prompt_order.length > 0) {
            const globalOrder = presetData.prompt_order.find(item => item && String(item.character_id) === '100001');
            if (globalOrder && Array.isArray(globalOrder.order)) {
                orderList = globalOrder.order;
            }
            else {
                const first = presetData.prompt_order[0];
                if (first && Array.isArray(first.order)) {
                    orderList = first.order;
                }
                else {
                    orderList = presetData.prompt_order.filter(item => item && item.identifier);
                }
            }
        }
        const enabledMap = new Map();
        orderList.forEach(po => {
            if (po && po.identifier) {
                enabledMap.set(po.identifier, po.enabled === true);
            }
        });
        return presetData.prompts
            .filter(p => enabledMap.has(p.identifier))
            .map(p => ({
            identifier: p.identifier,
            name: p.name || p.identifier,
            enabled: enabledMap.get(p.identifier),
            content: p.content || ''
        }));
    }
    catch (e) {
        console.error('[Zero] Failed to read prompts for preset:', presetName, e);
        return [];
    }
}
let snapshotRevision = 0;
function saveSnapshots() {
    snapshotRevision++;
    saveSettings();
}
function setApplied(settings, name, record) {
    if (!record) {
        if (settings.appliedSnapshots)
            delete settings.appliedSnapshots[name];
        return;
    }
    const byPreset = settings.appliedSnapshots ??= {};
    Object.defineProperty(byPreset, name, { value: record, configurable: true, enumerable: true, writable: true });
}
function appliedFor(settings, name) {
    const records = settings.appliedSnapshots;
    return records && Object.hasOwn(records, name) ? records[name] : null;
}
export const SnapshotManager = {
    lastApplied(name) {
        return appliedFor(getSettings(), name);
    },
    remember(name, snap) {
        const settings = getSettings();
        if (snap && (snap.presetName !== name || !snap.id || !settings.snapshots?.includes(snap)))
            return;
        const id = snap?.id ?? null;
        if (appliedFor(settings, name) === id)
            return;
        setApplied(settings, name, id);
        saveSnapshots();
    },
    get revision() { return snapshotRevision; },
    list(presetName) {
        const all = getSettings().snapshots || [];
        if (!presetName)
            return all;
        return all.filter(s => s.presetName === presetName);
    },
    async create(name, preset, overrideParams = null, groupId = null) {
        HistoryManager.record();
        const decouple = UiStateManager.get().decoupleJailbreak === true;
        let snapEntries;
        let samplingParams = null;
        let additionalParams = null;
        if (decouple) {
            const jbGroups = GroupManager.getJailbreakGroups(preset.name);
            const jbPromptIds = new Set();
            jbGroups.forEach(g => g.ids.forEach(id => jbPromptIds.add(id)));
            snapEntries = preset.prompts
                .filter(p => !jbPromptIds.has(p.identifier))
                .map(p => ({ id: p.identifier, n: p.name, e: p.enabled }));
        }
        else {
            snapEntries = preset.prompts.map(p => ({ id: p.identifier, n: p.name, e: p.enabled }));
            if (overrideParams) {
                samplingParams = overrideParams.samplingParams;
                additionalParams = overrideParams.additionalParams;
            }
            else {
                try {
                    const params = await SamplingParamsHelper.read();
                    if (params) {
                        samplingParams = params.sampling;
                        additionalParams = params.additional;
                    }
                }
                catch (e) {
                    console.warn('[Zero] Failed to read sampling params for snapshot:', e);
                }
            }
        }
        const snap = {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
            name,
            presetName: preset.name,
            ts: Date.now(),
            entries: snapEntries,
            samplingParams,
            additionalParams
        };
        const s = getSettings();
        if (!s.snapshots)
            s.snapshots = [];
        s.snapshots.unshift(snap);
        const group = groupId != null && s.snapshotGroups?.[preset.name]?.find(g => g.id === groupId);
        if (group) {
            group.sids.push(snap.id);
            group.col = false;
        }
        saveSnapshots();
        return snap;
    },
    delete(id) {
        HistoryManager.record();
        const s = getSettings();
        s.snapshots = (s.snapshots || []).filter(snap => {
            if (snap.id !== id)
                return true;
            if (appliedFor(s, snap.presetName) === id)
                setApplied(s, snap.presetName, null);
            return false;
        });
        saveSnapshots();
    },
    deleteOthers(current, selected) {
        if (!selected.length)
            return;
        const ids = new Set(selected.map(s => s.id));
        const stale = () => { throw Error(__xT("ZOFoYr8z94h_LCbt5lRdCbyKYsoPKFTmGoivoS8BcEx")); };
        if (isRestoring || ids.size !== selected.length || selected.some(s => !s.id || !s.presetName || s.presetName === current))
            stale();
        const removed = [], memberships = [], markers = new Map();
        const expected = new Map(selected.map(s => [s.id, s]));
        function restore(list, entries) {
            const out = [];
            let pos = 0;
            for (const [index, item] of entries) {
                while (out.length < index && pos < list.length)
                    out.push(list[pos++]);
                out.push(item);
            }
            while (pos < list.length)
                out.push(list[pos++]);
            return out;
        }
        function toggle(deleting) {
            const settings = getSettings(), list = settings.snapshots || [];
            const affected = new Map();
            for (const snap of selected) {
                if (!affected.has(snap.presetName))
                    affected.set(snap.presetName, new Set());
                affected.get(snap.presetName).add(snap.id);
            }
            const groups = name => settings.snapshotGroups?.[name] || [];
            if (deleting) {
                const active = SillyTavern.getContext().getPresetManager('openai').getSelectedPresetName();
                if (active !== current)
                    stale();
                const next = [], pending = [], seen = new Set();
                list.forEach((snap, i) => {
                    if (!ids.has(snap.id)) {
                        next.push(snap);
                        return;
                    }
                    const original = expected.get(snap.id);
                    if (seen.has(snap.id) || snap.presetName === current || snap.presetName !== original.presetName ||
                        (!removed.length && original !== snap) || original.ts !== snap.ts || original.name !== snap.name)
                        stale();
                    seen.add(snap.id);
                    pending.push([i, snap]);
                });
                if (pending.length !== ids.size)
                    stale();
                removed.length = memberships.length = 0;
                for (const pair of pending)
                    removed.push(pair);
                for (const [name, ownIds] of affected)
                    for (const group of groups(name)) {
                        const positions = [];
                        const remaining = group.sids.filter((id, i) => {
                            if (!ownIds.has(id))
                                return true;
                            positions.push([i, id]);
                            return false;
                        });
                        if (positions.length)
                            memberships.push({ name, groupId: group.id, positions, remaining, group });
                    }
                markers.clear();
                for (const [name, ownIds] of affected) {
                    const record = appliedFor(settings, name);
                    if (!record || !ownIds.has(record))
                        continue;
                    markers.set(name, record);
                    setApplied(settings, name, null);
                }
                settings.snapshots = next;
                for (const m of memberships)
                    m.group.sids = m.remaining;
            }
            else {
                if (list.some(s => ids.has(s.id)))
                    stale();
                const targets = memberships.map(m => groups(m.name).find(g => g.id === m.groupId));
                if (targets.some(g => !g || g.sids.some(id => ids.has(id))))
                    stale();
                settings.snapshots = restore(list, removed);
                for (const [name, record] of markers) {
                    if (!appliedFor(settings, name))
                        setApplied(settings, name, record);
                }
                targets.forEach((g, i) => { g.sids = restore(g.sids, memberships[i].positions); });
            }
            saveSnapshots();
        }
        toggle(true);
        HistoryManager.recordCopy(toggle, 'deleteOtherSnapshots');
    },
    rename(id, newName) {
        HistoryManager.record();
        const snap = (getSettings().snapshots || []).find(x => x.id === id);
        if (snap) {
            snap.name = newName;
            saveSnapshots();
        }
    },
    saveSwitches(snap, original, changes) {
        const belongs = () => getSettings().snapshots?.includes(snap);
        if (!belongs() || snap.entries !== original)
            throw Error(__xT("2-AkbtWJstbDjSVxVt97SE-AmqAls4gYv4jLQ2BY"));
        if (!changes.size)
            return;
        const byId = new Set();
        const entries = original.map(entry => {
            const id = String(entry.id);
            byId.add(id);
            const patch = changes.get(id);
            return patch ? { ...entry, e: patch.enabled } : entry;
        });
        for (const [id, patch] of changes) {
            if (!byId.has(id))
                entries.push({ id: patch.identifier, n: patch.name, e: patch.enabled });
        }
        const before = { entries: original, ts: snap.ts };
        const after = { entries, ts: Date.now() };
        if (snap.library?.preset) {
            const saved = snap.library.preset, target = structuredClone(saved);
            const order = presetOrderIds(target);
            const matched = new Set();
            for (let i = 0; i < (order?.length ?? 0); i++) {
                const slot = order[i];
                const id = String(slot?.identifier ?? slot), patch = changes.get(id);
                if (!patch)
                    continue;
                if (typeof slot === 'object')
                    slot.enabled = patch.enabled;
                else
                    order[i] = { identifier: slot, enabled: patch.enabled };
                matched.add(id);
            }
            for (const p of target.prompts || []) {
                const id = String(p.identifier), patch = changes.get(id);
                if (!patch)
                    continue;
                if (Object.hasOwn(p, 'enabled') || !order)
                    p.enabled = patch.enabled;
                if (!order)
                    matched.add(id);
            }
            if (matched.size !== changes.size)
                throw Error(__xT("-OS2SxNMtdlXtFdTh6j-_AXO2T3Y23riDMW"));
            before.library = snap.library;
            after.library = { ...snap.library, preset: target };
        }
        const commit = (from, to) => {
            if (!belongs() || snap.entries !== from.entries || (from.library && snap.library !== from.library))
                throw Error(__xT("7gq7YQmK3joJk0ohc-pS8-njLvWAK0"));
            Object.assign(snap, to);
            try {
                saveSnapshots();
            }
            catch (err) {
                Object.assign(snap, from);
                throw err;
            }
        };
        commit(before, after);
        HistoryManager.recordCopy(redo => redo ? commit(before, after) : commit(after, before));
    },
    async overwrite(id, preset) {
        HistoryManager.record();
        const snap = (getSettings().snapshots || []).find(x => x.id === id);
        if (snap) {
            const decouple = UiStateManager.get().decoupleJailbreak === true;
            let snapEntries;
            let samplingParams = null;
            let additionalParams = null;
            if (decouple) {
                const jbGroups = GroupManager.getJailbreakGroups(preset.name);
                const jbPromptIds = new Set();
                jbGroups.forEach(g => g.ids.forEach(id => jbPromptIds.add(id)));
                snapEntries = preset.prompts
                    .filter(p => !jbPromptIds.has(p.identifier))
                    .map(p => ({ id: p.identifier, n: p.name, e: p.enabled }));
            }
            else {
                snapEntries = preset.prompts.map(p => ({ id: p.identifier, n: p.name, e: p.enabled }));
                try {
                    const params = await SamplingParamsHelper.read();
                    if (params) {
                        samplingParams = params.sampling;
                        additionalParams = params.additional;
                    }
                }
                catch (e) {
                    console.warn('[Zero] Failed to read sampling params for snapshot:', e);
                }
            }
            snap.presetName = preset.name;
            snap.ts = Date.now();
            delete snap.library;
            snap.entries = snapEntries;
            snap.samplingParams = samplingParams;
            snap.additionalParams = additionalParams;
            saveSnapshots();
        }
    },
    diff(snapshot, preset) {
        const decouple = UiStateManager.get().decoupleJailbreak === true;
        let jbPromptIds = new Set();
        if (decouple) {
            const jbGroups = GroupManager.getJailbreakGroups(preset.name);
            jbGroups.forEach(g => g.ids.forEach(id => jbPromptIds.add(id)));
        }
        const curMap = new Map();
        preset.prompts.forEach(p => {
            if (!decouple || !jbPromptIds.has(p.identifier)) {
                curMap.set(p.identifier, p);
            }
        });
        const result = [], ids = new Set();
        for (const e of snapshot.entries) {
            ids.add(e.id);
            const c = curMap.get(e.id);
            if (!c) {
                result.push({ id: e.id, name: e.n, snapEnabled: e.e, curEnabled: null, type: 'missing' });
            }
            else if (c.enabled !== e.e) {
                result.push({ id: e.id, name: e.n, snapEnabled: e.e, curEnabled: c.enabled, type: 'changed' });
            }
            else {
                result.push({ id: e.id, name: e.n, snapEnabled: e.e, curEnabled: c.enabled, type: 'same' });
            }
        }
        preset.prompts.forEach(p => {
            if ((!decouple || !jbPromptIds.has(p.identifier)) && !ids.has(p.identifier)) {
                result.push({ id: p.identifier, name: p.name, snapEnabled: null, curEnabled: p.enabled, type: 'new' });
            }
        });
        return result;
    },
    async apply(snapshot, preset) {
        if (!preset || snapshot.presetName !== preset.name || PresetManager.listNamesSync().active !== preset.name) {
            throw new Error('Snapshot target preset is not active');
        }
        const map = new Map();
        snapshot.entries.forEach(e => map.set(e.id, e.e));
        const decouple = UiStateManager.get().decoupleJailbreak === true;
        if (preset && Array.isArray(preset.prompts)) {
            let jbPromptIds = new Set();
            if (decouple) {
                const jbGroups = GroupManager.getJailbreakGroups(preset.name);
                jbGroups.forEach(g => g.ids.forEach(id => jbPromptIds.add(id)));
            }
            const snapIds = new Set(snapshot.entries.map(e => e.id));
            preset.prompts.forEach(p => {
                if (!snapIds.has(p.identifier) && (!decouple || !jbPromptIds.has(p.identifier))) {
                    map.set(p.identifier, false);
                }
            });
        }
        await PresetManager.batchToggleMap(map, true, preset.name);
        PresetManager.flushNativeRender();
        try {
            if (!decouple && (snapshot.samplingParams || snapshot.additionalParams)) {
                await SamplingParamsHelper.apply(snapshot.samplingParams, snapshot.additionalParams);
            }
            this.remember(preset.name, snapshot);
            OpLogManager.add(preset.name, 'snapshot_apply', __xT("36Q_UJ_C3YA"), snapshot.name, `${__xT("0Tr3y9_iid89qJ3s")}${snapshot.name}${__xT("MSDTJa76")}`);
        }
        finally {
            window.dispatchEvent(new CustomEvent('zero-snapshot-applied', { detail: { presetName: preset.name } }));
        }
    },
    async computeMapping(snapshot, preset, sourcePrompts = [], similarityThreshold = 0.8) {
        const snapEntries = snapshot.entries || [];
        const currentPrompts = preset.prompts || [];
        let manualLinks = {};
        try {
            const links = JSON.parse(localStorage.getItem('zero_manual_links') || '{}');
            const keyPair = `${snapshot.presetName}::${preset.name}`;
            manualLinks = links[keyPair] || {};
        }
        catch (e) {
            console.error('[Zero] Failed to read zero_manual_links:', e);
        }
        const matched = [];
        const missing = [];
        const unmatchedTargetPrompts = new Set(currentPrompts);
        const matchedSourceIds = new Set();
        const currentPromptsMap = new Map(currentPrompts.map(p => [p.identifier, p]));
        const sourcePromptsMap = new Map(sourcePrompts.map(p => [p.identifier, p]));
        snapEntries.forEach(se => {
            const tgt = currentPromptsMap.get(se.id);
            if (tgt) {
                matched.push({ snapEntry: se, targetPrompt: tgt, type: 'id' });
                matchedSourceIds.add(se.id);
                unmatchedTargetPrompts.delete(tgt);
            }
        });
        snapEntries.forEach(se => {
            if (matchedSourceIds.has(se.id))
                return;
            const targetId = manualLinks[se.id];
            if (targetId) {
                const tgt = currentPromptsMap.get(targetId);
                if (tgt && unmatchedTargetPrompts.has(tgt)) {
                    matched.push({ snapEntry: se, targetPrompt: tgt, type: 'manual_link' });
                    matchedSourceIds.add(se.id);
                    unmatchedTargetPrompts.delete(tgt);
                }
            }
        });
        const unmatchedTargetByName = new Map();
        unmatchedTargetPrompts.forEach(p => {
            const cleanName = (p.name || '').trim().toLowerCase();
            if (cleanName && !unmatchedTargetByName.has(cleanName)) {
                unmatchedTargetByName.set(cleanName, p);
            }
        });
        snapEntries.forEach(se => {
            if (matchedSourceIds.has(se.id))
                return;
            const cleanName = (se.n || '').trim().toLowerCase();
            if (!cleanName)
                return;
            const tgt = unmatchedTargetByName.get(cleanName);
            if (tgt && unmatchedTargetPrompts.has(tgt)) {
                matched.push({ snapEntry: se, targetPrompt: tgt, type: 'name' });
                matchedSourceIds.add(se.id);
                unmatchedTargetPrompts.delete(tgt);
                unmatchedTargetByName.delete(cleanName);
            }
        });
        const compareEnabled = UiStateManager.get().migrateContentCompare !== false;
        if (compareEnabled && Array.isArray(sourcePrompts) && sourcePrompts.length > 0 && similarityThreshold > 0) {
            const sourceInfos = new Map();
            for (const se of snapEntries) {
                if (matchedSourceIds.has(se.id))
                    continue;
                const sourceP = sourcePromptsMap.get(se.id);
                if (sourceP && typeof sourceP.content === 'string' && sourceP.content.trim()) {
                    sourceInfos.set(se.id, getBigrams(sourceP.content));
                }
            }
            const targetInfos = new Map();
            for (const p of unmatchedTargetPrompts) {
                if (typeof p.content === 'string' && p.content.trim()) {
                    targetInfos.set(p.identifier, getBigrams(p.content));
                }
            }
            let comparisonsCount = 0;
            for (const se of snapEntries) {
                if (matchedSourceIds.has(se.id))
                    continue;
                const info1 = sourceInfos.get(se.id);
                if (!info1)
                    continue;
                let bestMatch = null;
                let highestScore = -1;
                for (const p of unmatchedTargetPrompts) {
                    const info2 = targetInfos.get(p.identifier);
                    if (!info2)
                        continue;
                    const b1 = info1.cleanStr.length - 1;
                    const b2 = info2.cleanStr.length - 1;
                    if (b1 <= 0 || b2 <= 0)
                        continue;
                    const maxPossible = (2.0 * Math.min(b1, b2)) / (b1 + b2);
                    if (maxPossible < similarityThreshold || maxPossible <= highestScore)
                        continue;
                    const score = getStringSimilarityFromInfos(info1, info2);
                    comparisonsCount++;
                    if (comparisonsCount % 300 === 0) {
                        await new Promise(resolve => setTimeout(resolve, 0));
                    }
                    if (score >= similarityThreshold && score > highestScore) {
                        highestScore = score;
                        bestMatch = p;
                    }
                }
                if (bestMatch) {
                    matched.push({
                        snapEntry: se,
                        targetPrompt: bestMatch,
                        type: 'content',
                        score: highestScore
                    });
                    matchedSourceIds.add(se.id);
                    unmatchedTargetPrompts.delete(bestMatch);
                }
            }
        }
        snapEntries.forEach(se => {
            if (!matchedSourceIds.has(se.id)) {
                missing.push(se);
            }
        });
        const newEntries = Array.from(unmatchedTargetPrompts);
        return { matched, missing, newEntries };
    },
    async applySmart(snapshot, preset, resolvedToggles, saveAsCopyName = null, keepHistoricalParams = true, groupId = null) {
        HistoryManager.record();
        await PresetManager.batchToggleMap(resolvedToggles, false, preset.name);
        PresetManager.flushNativeRender();
        try {
            const decouple = UiStateManager.get().decoupleJailbreak === true;
            if (!decouple && keepHistoricalParams && (snapshot.samplingParams || snapshot.additionalParams)) {
                await SamplingParamsHelper.apply(snapshot.samplingParams, snapshot.additionalParams);
            }
            let copy = null;
            if (saveAsCopyName) {
                const nextPreset = await PresetManager.load();
                if (nextPreset?.name !== preset.name)
                    throw Error(__xT("ROmKyNQ2RyeXtFdTh6j-_fRPbvLGLpb6cZB"));
                copy = await this.create(saveAsCopyName, nextPreset, keepHistoricalParams ? {
                    samplingParams: snapshot.samplingParams,
                    additionalParams: snapshot.additionalParams
                } : null, groupId);
            }
            this.remember(preset.name, copy);
            return copy;
        }
        finally {
            window.dispatchEvent(new CustomEvent('zero-snapshot-applied', { detail: { presetName: preset.name } }));
        }
    }
};
const sharedCollapse = new Map();
export const GroupManager = {
    _isBaibaiMode() {
        return UiStateManager.get().compatBaibaiGroups === true;
    },
    _getOpenaiSettings() {
        if (_openaiModule?.oai_settings)
            return _openaiModule.oai_settings;
        if (typeof window !== 'undefined') {
            if (window.oai_settings)
                return window.oai_settings;
            if (window.openai?.oai_settings)
                return window.openai.oai_settings;
            const ctx = window.SillyTavern?.getContext?.();
            if (ctx?.oai_settings)
                return ctx.oai_settings;
            if (ctx?.getOpenaiModule?.()?.oai_settings)
                return ctx.getOpenaiModule().oai_settings;
        }
        return null;
    },
    _readSharedPreset(presetName, metadataOnly = false) {
        if (!presetName)
            return null;
        try {
            const ctx = SillyTavern.getContext();
            const presetManager = ctx.getPresetManager?.('openai');
            const saved = presetManager?.getCompletionPresetByName?.(presetName);
            const live = this._getOpenaiSettings();
            const isActive = live?.preset_settings_openai === presetName;
            const selected = isActive || (!live?.preset_settings_openai && presetManager?.getSelectedPresetName?.() === presetName);
            const manager = selected ? PresetManager.getPromptManager() : null;
            const service = manager?.serviceSettings;
            const livePayload = (isActive ? readGroupPayload(live) : null)
                ?? (service && (!service.preset_settings_openai || service.preset_settings_openai === presetName)
                    ? readGroupPayload(service) : null);
            const payload = livePayload ?? readGroupPayload(saved);
            if (!payload)
                return null;
            if (!payload.groups.length && !Object.keys(payload.prompts ?? {}).length && !this.sharedEditor(presetName)
                && (getSettings().groups?.[presetName]?.length || (this._isBaibaiMode() && saved?.extensions?.entryGrouping)))
                return null;
            if (metadataOnly)
                return { payload };
            const currentOrder = manager?.getPromptOrderForCharacter?.(manager.activeCharacter);
            const order = currentOrder?.length ? currentOrder : presetOrderIds(saved);
            const prompts = currentOrder?.length ? service?.prompts : livePayload ? live?.prompts : null;
            const definitions = Array.isArray(prompts) && Array.isArray(saved?.prompts)
                ? prompts.concat(saved.prompts) : prompts ?? saved?.prompts;
            return { payload, order, prompts: definitions };
        }
        catch (error) {
            console.warn('[Zero] Could not read shared groups:', error);
            return null;
        }
    },
    hasShared(presetName) {
        return Boolean(this._readSharedPreset(presetName, true));
    },
    sharedEditor(presetName) {
        const bridge = globalThis[groupBridgeKey];
        return bridge?.canEdit(presetName) ? bridge : null;
    },
    isReadOnly(presetName) {
        return this.hasShared(presetName) && !this.sharedEditor(presetName);
    },
    _getBaibaiGroups(presetName) {
        if (!presetName)
            return [];
        try {
            const ctx = SillyTavern.getContext();
            const pm = ctx.getPresetManager ? ctx.getPresetManager('openai') : null;
            const preset = pm && typeof pm.getCompletionPresetByName === 'function' ? pm.getCompletionPresetByName(presetName) : null;
            const entryGrouping = preset?.extensions?.entryGrouping;
            if (entryGrouping) {
                let rawEntries = [];
                if (Array.isArray(entryGrouping)) {
                    rawEntries = entryGrouping;
                }
                else if (typeof entryGrouping === 'object') {
                    rawEntries = entryGrouping.groups || entryGrouping.entries || entryGrouping.entryGroups || entryGrouping.items || [];
                }
                if (Array.isArray(rawEntries) && rawEntries.length > 0) {
                    const manager = pm.getSelectedPresetName?.() === presetName ? PresetManager.getPromptManager() : null;
                    const live = manager?.getPromptOrderForCharacter?.(manager.activeCharacter);
                    const slots = live?.length ? live : presetOrderIds(preset) ?? preset.prompts ?? [];
                    const allPromptIds = slots.map(row => row?.identifier ?? row);
                    const known = new Set(allPromptIds);
                    const groups = [];
                    const s = getSettings();
                    const zeroGroups = (s.groups && s.groups[presetName]) || [];
                    const zeroGroupMap = new Map();
                    const zeroGroupByName = new Map();
                    zeroGroups.forEach(zg => {
                        if (zg.id)
                            zeroGroupMap.set(zg.id, zg);
                        if (zg.name)
                            zeroGroupByName.set(zg.name, zg);
                    });
                    rawEntries.forEach((entry, idx) => {
                        if (!entry || typeof entry !== 'object')
                            return;
                        const gid = String(entry.id || ('eg_' + idx));
                        const name = String(entry.name || __xT("AnUllQJcyWLFg2"));
                        let memberIds = [];
                        if (Array.isArray(entry.memberIdentifiers)) {
                            memberIds = entry.memberIdentifiers.filter(id => known.has(id));
                        }
                        else if (entry.startIdentifier && entry.endIdentifier) {
                            const sIdx = allPromptIds.indexOf(entry.startIdentifier);
                            const eIdx = allPromptIds.indexOf(entry.endIdentifier);
                            if (sIdx >= 0 && eIdx >= 0) {
                                const from = Math.min(sIdx, eIdx);
                                const to = Math.max(sIdx, eIdx);
                                memberIds = allPromptIds.slice(from, to + 1);
                            }
                        }
                        const zeroMeta = zeroGroupMap.get(gid) || zeroGroupByName.get(name);
                        const isSingle = entry.single !== undefined ? Boolean(entry.single) : Boolean(zeroMeta?.single);
                        const gType = entry.type || zeroMeta?.type || 'normal';
                        groups.push({
                            id: gid,
                            name,
                            ids: memberIds,
                            col: false,
                            single: isSingle,
                            enabled: true,
                            type: gType,
                            order: idx
                        });
                    });
                    return groups;
                }
            }
        }
        catch (e) {
            console.error('[Zero] Error reading BaiBai preset groups:', e);
        }
        return [];
    },
    get(presetName) {
        const shared = this._readSharedPreset(presetName);
        if (shared)
            return projectGroups(shared.payload, shared.order, shared.prompts, sharedCollapse.get(presetName));
        const groups = getSettings().groups ?? {};
        if (Object.hasOwn(groups, presetName))
            return groups[presetName];
        return this._isBaibaiMode() ? this._getBaibaiGroups(presetName) : [];
    },
    _save(presetName, groups, collapseOnly = false) {
        const bridge = this.sharedEditor(presetName);
        if (bridge)
            return bridge.write(presetName, serializeGroups(groups, this._readSharedPreset(presetName, true)?.payload));
        if (this.hasShared(presetName))
            return false;
        const s = getSettings();
        if (!s.groups)
            s.groups = {};
        Object.defineProperty(s.groups, presetName, { value: groups, enumerable: true, configurable: true, writable: true });
        saveSettings();
        window.dispatchEvent(new CustomEvent('zero-local-groups-changed', { detail: { collapseOnly } }));
        return true;
    },
    create(presetName, name, prompts = [], identifiers = []) {
        if (this.isReadOnly(presetName))
            return;
        const wanted = new Set(identifiers.map(String));
        const ids = [];
        for (const prompt of prompts) {
            const id = String(prompt.identifier);
            if (wanted.delete(id))
                ids.push(id);
        }
        if (identifiers.length && !ids.length)
            return;
        if (!this.sharedEditor(presetName))
            HistoryManager.record();
        const members = new Set(ids);
        const groups = this.get(presetName).map(g => members.size ? { ...g, ids: g.ids.filter(id => !members.has(String(id))) } : g);
        const g = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, ids, col: false };
        groups.push(g);
        return this._save(presetName, groups) ? g : undefined;
    },
    remove(presetName, gid) {
        if (this.isReadOnly(presetName))
            return;
        if (!this.sharedEditor(presetName))
            HistoryManager.record();
        this._save(presetName, this.get(presetName).filter(g => g.id !== gid));
    },
    rename(presetName, gid, n) {
        if (this.isReadOnly(presetName))
            return;
        if (!this.sharedEditor(presetName))
            HistoryManager.record();
        const groups = this.get(presetName);
        const g = groups.find(x => x.id === gid);
        if (g) {
            g.name = n;
            this._save(presetName, groups);
        }
    },
    assign(presetName, gid, identifiers) {
        if (this.isReadOnly(presetName))
            return;
        if (!this.sharedEditor(presetName))
            HistoryManager.record();
        const groups = this.get(presetName);
        const tgt = groups.find(x => x.id === gid);
        if (!tgt)
            return;
        for (const g of groups)
            g.ids = g.ids.filter(id => !identifiers.includes(id));
        tgt.ids.push(...new Set(identifiers));
        this._save(presetName, groups);
    },
    unassign(presetName, identifier) {
        if (this.isReadOnly(presetName))
            return;
        if (!this.sharedEditor(presetName))
            HistoryManager.record();
        const groups = this.get(presetName);
        const idsToRemove = Array.isArray(identifier) ? identifier : [identifier];
        for (const g of groups)
            g.ids = g.ids.filter(id => !idsToRemove.includes(id));
        this._save(presetName, groups);
    },
    setCollapse(presetName, gid, collapsed) {
        this.setCollapses(presetName, new Set([String(gid)]), collapsed);
    },
    setCollapses(presetName, ids, collapsed) {
        if (!ids.size)
            return;
        if (this.hasShared(presetName)) {
            if (!sharedCollapse.has(presetName))
                sharedCollapse.set(presetName, new Map());
            const state = sharedCollapse.get(presetName);
            for (const id of ids)
                state.set(id, Boolean(collapsed));
            return;
        }
        const groups = this.get(presetName);
        let changed = false;
        for (const group of groups) {
            if (!ids.has(String(group.id)) || group.col === collapsed)
                continue;
            group.col = collapsed;
            changed = true;
        }
        if (changed)
            this._save(presetName, groups, true);
    },
    setSingle(presetName, gid, isSingle) {
        if (this.hasShared(presetName) || this.sharedEditor(presetName))
            return;
        const groups = this.get(presetName);
        const g = groups.find(x => x.id === gid);
        if (g) {
            g.single = isSingle;
            this._save(presetName, groups);
        }
    },
    setType(presetName, gid, type) {
        if (this.hasShared(presetName) || this.sharedEditor(presetName))
            return;
        const groups = this.get(presetName);
        const g = groups.find(x => x.id === gid);
        if (g) {
            g.type = type;
            this._save(presetName, groups);
        }
    },
    getJailbreakGroups(presetName) {
        return this.get(presetName).filter(g => g.type === 'jailbreak');
    },
    reorder(presetName, orderedIds) {
        if (this.isReadOnly(presetName))
            return;
        if (!this.sharedEditor(presetName))
            HistoryManager.record();
        const groups = this.get(presetName);
        const map = new Map(groups.map(g => [g.id, g]));
        const reordered = orderedIds.map(id => map.get(id)).filter(Boolean);
        groups.forEach(g => { if (!orderedIds.includes(g.id))
            reordered.push(g); });
        reordered.forEach((g, idx) => { g.order = idx; });
        this._save(presetName, reordered);
    },
    migrate(sourcePresetName, targetPresetName, promptIdMap) {
        if (this.hasShared(targetPresetName) || this.sharedEditor(targetPresetName))
            return new Map();
        HistoryManager.record();
        const sourceGroups = this.get(sourcePresetName);
        const targetGroups = this.get(targetPresetName);
        const groupIdMap = new Map();
        sourceGroups.forEach(srcG => {
            let tgtG = targetGroups.find(g => g.name === srcG.name);
            if (!tgtG) {
                tgtG = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: srcG.name, ids: [], col: srcG.col || false, type: srcG.type || 'normal', single: srcG.single || false };
                targetGroups.push(tgtG);
            }
            groupIdMap.set(srcG.id, tgtG.id);
            srcG.ids.forEach(srcId => {
                const tgtId = promptIdMap.get(srcId);
                if (tgtId && !tgtG.ids.includes(tgtId)) {
                    tgtG.ids.push(tgtId);
                }
            });
        });
        this._save(targetPresetName, targetGroups);
        return groupIdMap;
    }
};
export const PinnedManager = {
    get(presetName) {
        if (!presetName)
            return new Set();
        const s = getSettings();
        if (!s.pinned)
            s.pinned = {};
        return new Set(s.pinned[presetName] || []);
    },
    getSet(presetName) { return this.get(presetName); },
    isPinned(presetName, target) {
        if (!presetName || !target)
            return false;
        const set = this.get(presetName);
        if (typeof target === 'string') {
            return set.has(target);
        }
        const id = target.identifier || target.name;
        if (!id)
            return false;
        if (set.has(id))
            return true;
        if (target.identifier && set.has(target.identifier))
            return true;
        if (target.name && set.has(target.name))
            return true;
        return false;
    },
    isPinnedInSet(pinnedSet, target) {
        if (!pinnedSet || !target)
            return false;
        if (typeof target === 'string')
            return pinnedSet.has(target);
        const id = target.identifier || target.name;
        if (!id)
            return false;
        if (pinnedSet.has(id))
            return true;
        if (target.identifier && pinnedSet.has(target.identifier))
            return true;
        if (target.name && pinnedSet.has(target.name))
            return true;
        return false;
    },
    togglePin(presetName, target) {
        if (!presetName || !target)
            return;
        HistoryManager.record();
        const s = getSettings();
        if (!s.pinned)
            s.pinned = {};
        const list = s.pinned[presetName] || [];
        const set = new Set(list);
        const id = typeof target === 'string' ? target : (target.identifier || target.name);
        if (!id)
            return;
        let found = false;
        if (set.has(id)) {
            set.delete(id);
            found = true;
        }
        if (typeof target === 'object') {
            if (target.identifier && set.has(target.identifier)) {
                set.delete(target.identifier);
                found = true;
            }
            if (target.name && set.has(target.name)) {
                set.delete(target.name);
                found = true;
            }
        }
        if (!found) {
            set.add(id);
        }
        s.pinned[presetName] = Array.from(set);
        saveSettings();
    }
};
export const HiddenManager = {
    get(presetName) {
        const s = getSettings();
        return new Set(s.hidden[presetName] || []);
    },
    hide(presetName, identifier) {
        HistoryManager.record();
        const s = getSettings();
        if (!s.hidden[presetName])
            s.hidden[presetName] = [];
        if (!s.hidden[presetName].includes(identifier)) {
            s.hidden[presetName].push(identifier);
            saveSettings();
        }
    },
    show(presetName, identifier) {
        HistoryManager.record();
        const s = getSettings();
        if (s.hidden[presetName]) {
            s.hidden[presetName] = s.hidden[presetName].filter(id => id !== identifier);
            saveSettings();
        }
    },
    showAll(presetName) {
        HistoryManager.record();
        const s = getSettings();
        s.hidden[presetName] = [];
        saveSettings();
    },
    migrate(sourcePresetName, targetPresetName, promptIdMap) {
        HistoryManager.record();
        const s = getSettings();
        if (!s.hidden)
            s.hidden = {};
        const sourceHidden = s.hidden[sourcePresetName] || [];
        const targetHidden = s.hidden[targetPresetName] || [];
        sourceHidden.forEach(srcId => {
            const tgtId = promptIdMap.get(srcId);
            if (tgtId && !targetHidden.includes(tgtId)) {
                targetHidden.push(tgtId);
            }
        });
        s.hidden[targetPresetName] = targetHidden;
        saveSettings();
    }
};
export function resolvePromptConstraints(presetName, toggledItems, promptList = null) {
    const resolvedMap = new Map();
    if (!presetName)
        return resolvedMap;
    const groups = GroupManager.get(presetName) || [];
    const promptById = new Map();
    const promptByName = new Map();
    const addPromptToLookup = (p) => {
        if (!p)
            return;
        if (p.identifier !== undefined && p.identifier !== null) {
            promptById.set(String(p.identifier), p);
        }
        if (p.name) {
            promptByName.set(String(p.name), p);
        }
    };
    if (promptList instanceof Map) {
        promptList.forEach(p => addPromptToLookup(p));
    }
    else if (Array.isArray(promptList)) {
        promptList.forEach(p => addPromptToLookup(p));
    }
    else if (_preset && Array.isArray(_preset.prompts) && _preset.name === presetName) {
        _preset.prompts.forEach(p => addPromptToLookup(p));
    }
    else {
        try {
            const ctx = SillyTavern?.getContext?.();
            const pm = ctx?.getPresetManager?.('openai');
            const presetObj = pm?.getCompletionPresetByName?.(presetName);
            if (presetObj && Array.isArray(presetObj.prompts)) {
                presetObj.prompts.forEach(p => addPromptToLookup(p));
            }
        }
        catch (e) { }
    }
    const queue = [];
    if (toggledItems instanceof Map) {
        toggledItems.forEach((enabled, id) => {
            if (id !== undefined && id !== null) {
                queue.push({ id: String(id), enabled: Boolean(enabled) });
            }
        });
    }
    else if (Array.isArray(toggledItems)) {
        toggledItems.forEach(item => {
            if (item && item.identifier !== undefined) {
                queue.push({ id: String(item.identifier), enabled: Boolean(item.enabled) });
            }
            else if (item && item.name !== undefined) {
                queue.push({ id: String(item.name), enabled: Boolean(item.enabled) });
            }
        });
    }
    else if (toggledItems && typeof toggledItems === 'object') {
        Object.entries(toggledItems).forEach(([id, enabled]) => {
            queue.push({ id: String(id), enabled: Boolean(enabled) });
        });
    }
    const visited = new Set();
    for (let i = 0; i < queue.length; i++) {
        const item = queue[i];
        const idStr = String(item.id).trim();
        if (!idStr)
            continue;
        const targetEnabled = Boolean(item.enabled);
        const p = promptById.get(idStr) || promptByName.get(idStr);
        const pId = p && p.identifier !== undefined && p.identifier !== null ? String(p.identifier) : idStr;
        const pName = p && p.name ? String(p.name) : '';
        const visitKey = pId + ':' + targetEnabled;
        if (visited.has(visitKey))
            continue;
        visited.add(visitKey);
        resolvedMap.set(pId, targetEnabled);
        if (targetEnabled === true) {
            groups.forEach(g => {
                if (g.single === true && Array.isArray(g.ids)) {
                    const isMember = g.ids.some(gid => String(gid) === pId || (pName && String(gid) === pName));
                    if (isMember) {
                        g.ids.forEach(otherGid => {
                            const otherGidStr = String(otherGid);
                            if (otherGidStr !== pId && (!pName || otherGidStr !== pName)) {
                                const otherP = promptById.get(otherGidStr) || promptByName.get(otherGidStr);
                                const otherPId = otherP && otherP.identifier !== undefined ? String(otherP.identifier) : otherGidStr;
                                const curEnabled = resolvedMap.has(otherPId)
                                    ? resolvedMap.get(otherPId)
                                    : (otherP ? otherP.enabled !== false : true);
                                if (curEnabled !== false) {
                                    queue.push({ id: otherPId, enabled: false });
                                }
                            }
                        });
                    }
                }
            });
        }
    }
    return resolvedMap;
}
const SAMPLING_KEYS = [
    'temp_openai', 'top_p_openai', 'top_k_openai', 'min_p_openai', 'top_a_openai',
    'repetition_penalty_openai', 'freq_pen_openai', 'pres_pen_openai'
];
const ADDITIONAL_KEYS = ['custom_include_body', 'custom_exclude_body', 'custom_include_headers'];
export const SamplingParamsHelper = {
    async read() {
        const openai = await getOpenai();
        const s = openai?.oai_settings || GroupManager._getOpenaiSettings();
        if (!s)
            return null;
        const sampling = {};
        SAMPLING_KEYS.forEach(k => { sampling[k] = s[k]; });
        const additional = {};
        ADDITIONAL_KEYS.forEach(k => { additional[k] = s[k] ?? ''; });
        return { sampling, additional };
    },
    async apply(sampling, additional) {
        const openai = await getOpenai();
        const s = openai?.oai_settings || GroupManager._getOpenaiSettings();
        if (!s)
            return;
        for (const [keys, values] of [[SAMPLING_KEYS, sampling], [ADDITIONAL_KEYS, additional]]) {
            if (!values)
                continue;
            for (const key of keys) {
                const value = values[key];
                if (value == null)
                    continue;
                s[key] = value;
                const el = document.getElementById(key);
                if (!el)
                    continue;
                el.value = value;
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }
        SillyTavern.getContext().saveSettingsDebounced();
    }
};
export const SnapshotGroupManager = {
    get(presetName) {
        const s = getSettings();
        if (!s.snapshotGroups)
            s.snapshotGroups = {};
        return s.snapshotGroups[presetName] || [];
    },
    _save(presetName, groups) {
        const s = getSettings();
        if (!s.snapshotGroups)
            s.snapshotGroups = {};
        s.snapshotGroups[presetName] = groups;
        saveSettings();
    },
    create(presetName, name) {
        HistoryManager.record();
        const groups = this.get(presetName);
        const g = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, sids: [], col: false };
        groups.push(g);
        this._save(presetName, groups);
        return g;
    },
    remove(presetName, gid) {
        HistoryManager.record();
        this._save(presetName, this.get(presetName).filter(g => g.id !== gid));
    },
    rename(presetName, gid, n) {
        HistoryManager.record();
        const groups = this.get(presetName);
        const g = groups.find(x => x.id === gid);
        if (g) {
            g.name = n;
            this._save(presetName, groups);
        }
    },
    assign(presetName, gid, snapshotIds) {
        HistoryManager.record();
        const groups = this.get(presetName);
        for (const g of groups) {
            g.sids = g.sids.filter(id => !snapshotIds.includes(id));
        }
        const tgt = groups.find(x => x.id === gid);
        if (tgt) {
            tgt.sids.push(...snapshotIds);
        }
        this._save(presetName, groups);
    },
    unassign(presetName, snapshotId) {
        HistoryManager.record();
        const groups = this.get(presetName);
        for (const g of groups) {
            g.sids = g.sids.filter(id => id !== snapshotId);
        }
        this._save(presetName, groups);
    },
    setCollapse(presetName, gid, collapsed) {
        const groups = this.get(presetName);
        const g = groups.find(x => x.id === gid);
        if (g && g.col !== collapsed) {
            g.col = collapsed;
            this._save(presetName, groups);
        }
    },
    reorder(presetName, orderedIds) {
        HistoryManager.record();
        const groups = this.get(presetName);
        const map = new Map(groups.map(g => [g.id, g]));
        const reordered = orderedIds.map(id => map.get(id)).filter(Boolean);
        groups.forEach(g => { if (!orderedIds.includes(g.id))
            reordered.push(g); });
        this._save(presetName, reordered);
    },
    renameSettings(oldName, newName) {
        const s = getSettings();
        if (!s.snapshotGroups)
            return;
        if (s.snapshotGroups[oldName]) {
            s.snapshotGroups[newName] = s.snapshotGroups[oldName];
            delete s.snapshotGroups[oldName];
        }
        saveSettings();
    },
    migrate(sourcePresetName, targetPresetName, snapshotIdMap) {
        HistoryManager.record();
        const sourceGroups = this.get(sourcePresetName);
        const targetGroups = this.get(targetPresetName);
        const finalMap = new Map(snapshotIdMap || []);
        if (finalMap.size === 0) {
            const sourceSnaps = SnapshotManager.list(sourcePresetName) || [];
            const targetSnaps = SnapshotManager.list(targetPresetName) || [];
            sourceSnaps.forEach(srcS => {
                const matchedTgt = targetSnaps.find(tgtS => tgtS.name === srcS.name);
                if (matchedTgt) {
                    finalMap.set(srcS.id, matchedTgt.id);
                }
            });
        }
        sourceGroups.forEach(srcG => {
            let tgtG = targetGroups.find(g => g.name === srcG.name);
            if (!tgtG) {
                tgtG = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: srcG.name, sids: [], col: srcG.col || false };
                targetGroups.push(tgtG);
            }
            srcG.sids.forEach(srcSid => {
                const tgtSid = finalMap.get(srcSid);
                if (tgtSid && !tgtG.sids.includes(tgtSid)) {
                    tgtG.sids.push(tgtSid);
                }
            });
        });
        this._save(targetPresetName, targetGroups);
    }
};
export async function zeroTranslate(text) {
    if (typeof window.translate !== 'function')
        return text;
    if (!text || text.trim() === '')
        return '';
    const targetLang = (window.SillyTavern?.getContext?.()?.extensionSettings?.translate?.target_language || 'zh-cn').toLowerCase();
    const parts = text.split(/(\n\n+)/);
    const translateIndices = [];
    const translateTexts = [];
    for (let i = 0; i < parts.length; i += 2) {
        const part = parts[i];
        if (part.trim() === '')
            continue;
        let needTranslate = true;
        if (targetLang.startsWith('zh')) {
            if (!/[a-zA-Z\u3040-\u30ff\uac00-\ud7af]/.test(part)) {
                needTranslate = false;
            }
        }
        else if (targetLang.startsWith('en')) {
            if (!/[\u4e00-\u9fa5\u3040-\u30ff\uac00-\ud7af]/.test(part)) {
                needTranslate = false;
            }
        }
        if (needTranslate) {
            translateIndices.push(i);
            translateTexts.push(part);
        }
    }
    if (translateTexts.length === 0) {
        return text;
    }
    try {
        const combinedText = translateTexts.join('\n\n=====\n\n');
        const translatedCombined = await window.translate(combinedText);
        if (translatedCombined) {
            const translatedParts = translatedCombined.split(/\n+={3,}\s*\n+/);
            if (translatedParts.length === translateTexts.length) {
                for (let k = 0; k < translateIndices.length; k++) {
                    parts[translateIndices[k]] = translatedParts[k].trim();
                }
                return parts.join('');
            }
            else {
                console.warn('[Zero] Batch translation parts length mismatch. Expected:', translateTexts.length, 'Got:', translatedParts.length, 'Falling back to individual translation.');
            }
        }
    }
    catch (e) {
        console.error('[Zero] Batch translation failed, falling back to individual translation:', e);
    }
    for (let k = 0; k < translateIndices.length; k++) {
        const idx = translateIndices[k];
        try {
            const singleTranslated = await window.translate(parts[idx]);
            if (singleTranslated) {
                parts[idx] = singleTranslated;
            }
        }
        catch (err) {
            console.error('[Zero] Paragraph translation fallback failed for index:', idx, err);
        }
    }
    return parts.join('');
}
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
                const live = GroupManager._readSharedPreset(name, true)?.payload;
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
            PresetManager.invalidate();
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
            const freshPm = openai?.promptManager ?? PresetManager.getPromptManager();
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
const bigramCache = new Map();
export function getBigrams(str) {
    let cached = bigramCache.get(str);
    if (cached)
        return cached;
    const cleanStr = str.replace(/\s+/g, '');
    const bigrams = new Map();
    for (let i = 0; i < cleanStr.length - 1; i++) {
        const bigram = cleanStr.substr(i, 2);
        bigrams.set(bigram, (bigrams.get(bigram) || 0) + 1);
    }
    const result = { cleanStr, bigrams };
    bigramCache.set(str, result);
    if (bigramCache.size > 2000) {
        const firstKey = bigramCache.keys().next().value;
        bigramCache.delete(firstKey);
    }
    return result;
}
export function getStringSimilarityFromInfos(info1, info2) {
    if (info1.cleanStr === info2.cleanStr)
        return 1.0;
    if (info1.cleanStr.length < 2 || info2.cleanStr.length < 2)
        return 0;
    let intersection = 0;
    const map1 = info1.bigrams;
    const map2 = info2.bigrams;
    if (map1.size < map2.size) {
        for (const [bigram, count1] of map1.entries()) {
            const count2 = map2.get(bigram);
            if (count2 > 0) {
                intersection += count1 < count2 ? count1 : count2;
            }
        }
    }
    else {
        for (const [bigram, count2] of map2.entries()) {
            const count1 = map1.get(bigram);
            if (count1 > 0) {
                intersection += count1 < count2 ? count1 : count2;
            }
        }
    }
    return (2.0 * intersection) / (info1.cleanStr.length + info2.cleanStr.length - 2);
}
export function getStringSimilarity(str1, str2) {
    if (!str1 || !str2)
        return 0;
    if (str1 === str2)
        return 1.0;
    const info1 = getBigrams(str1);
    const info2 = getBigrams(str2);
    return getStringSimilarityFromInfos(info1, info2);
}
export const OpLogManager = {
    get(presetName) {
        const s = getSettings();
        if (!s.opLogs)
            s.opLogs = {};
        if (!presetName)
            return [];
        return s.opLogs[presetName] || [];
    },
    add(presetName, type, typeText, itemName, detail, itemsDetail = null) {
        if (!presetName) {
            presetName = _preset?.name || PresetManager.cached()?.name || 'Default';
        }
        const s = getSettings();
        if (!s.opLogs)
            s.opLogs = {};
        if (!s.opLogs[presetName])
            s.opLogs[presetName] = [];
        const list = s.opLogs[presetName];
        const entry = {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            ts: Date.now(),
            type: type || 'toggle',
            typeText: typeText || __xT("Gk29sK"),
            itemName: itemName || '',
            detail: detail || '',
            itemsDetail: itemsDetail || null
        };
        list.unshift(entry);
        if (list.length > 20) {
            list.length = 20;
        }
        saveSettings();
        return entry;
    },
    clear(presetName) {
        const s = getSettings();
        if (!s.opLogs)
            s.opLogs = {};
        s.opLogs[presetName] = [];
        saveSettings();
    },
    renameSettings(oldName, newName) {
        const s = getSettings();
        if (s.opLogs && s.opLogs[oldName]) {
            s.opLogs[newName] = s.opLogs[oldName];
            delete s.opLogs[oldName];
            saveSettings();
        }
    }
};
export const StreamManager = {
    isStreamEnabled() {
        const toggle = document.getElementById('stream_toggle');
        if (toggle) {
            return !!toggle.checked;
        }
        const textgen = document.getElementById('streaming_textgenerationwebui');
        if (textgen && textgen.offsetParent !== null)
            return !!textgen.checked;
        const kobold = document.getElementById('streaming_kobold');
        if (kobold && kobold.offsetParent !== null)
            return !!kobold.checked;
        const novel = document.getElementById('streaming_novel');
        if (novel && novel.offsetParent !== null)
            return !!novel.checked;
        try {
            const ctx = SillyTavern.getContext();
            if (ctx.oai_settings && typeof ctx.oai_settings.stream_openai === 'boolean') {
                return ctx.oai_settings.stream_openai;
            }
        }
        catch (e) { }
        return false;
    },
    async setStreamEnabled(enable, showToast = true) {
        const targetState = (typeof enable === 'boolean') ? enable : !this.isStreamEnabled();
        const toggle = document.getElementById('stream_toggle');
        if (toggle) {
            toggle.checked = targetState;
            toggle.dispatchEvent(new Event('change', { bubbles: true }));
            toggle.dispatchEvent(new Event('input', { bubbles: true }));
            if (typeof $ !== 'undefined') {
                $(toggle).trigger('change');
            }
        }
        else {
            try {
                const openai = await getOpenai();
                if (openai && openai.oai_settings) {
                    openai.oai_settings.stream_openai = targetState;
                }
            }
            catch (e) { }
        }
        ['#streaming_textgenerationwebui', '#streaming_kobold', '#streaming_novel'].forEach(sel => {
            const el = document.querySelector(sel);
            if (el) {
                el.checked = targetState;
                el.dispatchEvent(new Event('change', { bubbles: true }));
                el.dispatchEvent(new Event('input', { bubbles: true }));
                if (typeof $ !== 'undefined') {
                    $(el).trigger('change');
                }
            }
        });
        try {
            const ctx = SillyTavern.getContext();
            if (typeof ctx.saveSettingsDebounced === 'function') {
                ctx.saveSettingsDebounced();
            }
        }
        catch (e) { }
        if (showToast && typeof toastr !== 'undefined') {
            if (targetState) {
                toastr.success(__xT("pVACBNVMrDV68IFkZlqVQBSyhp8mkr2d1B8KoGQ5UJxfG5pIcv-t4XaEnQr"));
            }
            else {
                toastr.info(__xT("OqBKdTaB0mTl3dA9gimjpsAgiAPfn9Kl7Wi8mre5nd8xb7gkwsP28H_8MtFHuz"));
            }
        }
        return targetState;
    }
};
