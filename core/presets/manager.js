import { T as __xT } from "../../textTable.js?v=1.2.0";
import { presetCache } from "./cache.js?v=1.2.0";
import { getOpenai, getPromptManager } from "../../platform/openai.js?v=1.2.0";
import { presetOrderIds } from "../groups/shared.js?v=1.2.0";
import { resolvePromptConstraints } from "../groups/constraints.js?v=1.2.0";
import { HistoryManager } from "../history/undo.js?v=1.2.0";
import { OpLogManager } from "../history/operations.js?v=1.2.0";
import { UiStateManager, getSettings, saveSettings } from "../storage/settings.js?v=1.2.0";
import { setApplied } from "../snapshots/records.js?v=1.2.0";
import { PresetNotes, PresetStars, StitchOrigins } from "./metadata.js?v=1.2.0";
import { SnapshotGroupManager } from "../snapshots/groups.js?v=1.2.0";
let presetSwitches = 0;
export const PresetManager = {
    cached() { return presetCache.current; },
    getPromptManager,
    loadSync({ updateCache = true } = {}) {
        try {
            const promptManager = this.getPromptManager();
            const ctx = window.SillyTavern?.getContext?.();
            const pm = ctx?.getPresetManager?.('openai');
            if (!pm)
                return updateCache ? presetCache.current : null;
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
            if (!prompts.length && (!updateCache || !presetCache.current))
                return null;
            const loaded = {
                name: presetName,
                prompts: prompts
            };
            if (updateCache)
                presetCache.current = loaded;
            return loaded;
        }
        catch (e) {
            return updateCache ? presetCache.current : null;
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
        presetCache.current = {
            name: presetName,
            prompts: prompts
        };
        setTimeout(() => this.cleanupGarbage(), 2000);
        return presetCache.current;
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
        const activePresetName = presetCache.current?.name || pm?.getSelectedPresetName?.();
        const resolvedMap = resolvePromptConstraints(activePresetName, new Map([[identifier, enabled]]), presetCache.current?.prompts);
        if (resolvedMap.size > 0) {
            await this.batchToggleMap(resolvedMap, false, activePresetName);
        }
    },
    async batchToggleMap(toggleMap, skipOpLog = false, explicitPresetName = null) {
        if (!presetCache.current)
            await this.load();
        const ctx = window.SillyTavern?.getContext?.();
        const pm = ctx?.getPresetManager?.('openai');
        const activePresetName = pm?.getSelectedPresetName?.();
        const targetPresetName = explicitPresetName || presetCache.current?.name || activePresetName || 'Default';
        const isActivePreset = Boolean(activePresetName && activePresetName === targetPresetName);
        HistoryManager.record({ name: targetPresetName });
        if (presetCache.current?.name === targetPresetName && Array.isArray(presetCache.current.prompts)) {
            presetCache.current.prompts.forEach(p => {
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
            const allPrompts = presetCache.current?.prompts || [];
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
            import("../regex/sync.js?v=1.2.0").then(m => m.syncBoundRegexOnPromptToggle(toggleMap, targetPresetName)).catch(e => {
                console.warn('[Zero] Failed to sync bound regex on batchToggleMap:', e);
            });
        }
    },
    invalidate() { presetCache.current = null; },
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
