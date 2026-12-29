import { T as __xT } from "../../textTable.js?v=1.2.0";
import { getSettings, saveSettings } from "../storage/settings.js?v=1.2.0";
import { getPromptManager } from "../../platform/openai.js?v=1.2.0";
import { presetOrderIds, projectGroups, serializeGroups } from "./shared.js?v=1.2.0";
import { HistoryManager } from "../history/undo.js?v=1.2.0";
import { groupAccess } from "./access.js?v=1.2.0";
const sharedCollapse = new Map();
export const GroupManager = {
    ...groupAccess,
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
                    const manager = pm.getSelectedPresetName?.() === presetName ? getPromptManager() : null;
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
