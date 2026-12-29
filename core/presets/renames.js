import { getSettings } from "../storage/settings.js?v=1.2.0";
import { PresetManager } from "./manager.js?v=1.2.0";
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
