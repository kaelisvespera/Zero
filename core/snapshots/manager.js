import { T as __xT } from "../../textTable.js?v=1.2.0";
import { appliedFor, setApplied, saveSnapshots, snapshotRevision, listSnapshots } from "./records.js?v=1.2.0";
import { getSettings, UiStateManager } from "../storage/settings.js?v=1.2.0";
import { HistoryManager, isRestoring } from "../history/undo.js?v=1.2.0";
import { GroupManager } from "../groups/manager.js?v=1.2.0";
import { SamplingParamsHelper } from "./sampling.js?v=1.2.0";
import { presetOrderIds } from "../groups/shared.js?v=1.2.0";
import { PresetManager } from "../presets/manager.js?v=1.2.0";
import { OpLogManager } from "../history/operations.js?v=1.2.0";
import { getBigrams, getStringSimilarityFromInfos } from "../similarity.js?v=1.2.0";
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
    list: listSnapshots,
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
