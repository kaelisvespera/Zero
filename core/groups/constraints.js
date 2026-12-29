import { GroupManager } from "./manager.js?v=1.2.0";
import { presetCache } from "../presets/cache.js?v=1.2.0";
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
    else if (presetCache.current && Array.isArray(presetCache.current.prompts) && presetCache.current.name === presetName) {
        presetCache.current.prompts.forEach(p => addPromptToLookup(p));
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
