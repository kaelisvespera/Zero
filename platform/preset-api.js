import { beginPresetSave } from "./compatibility.js?v=1.2.0";
import { presetOrderIds } from "../core/groups/shared.js?v=1.2.0";
export async function getPresetPrompts(name) {
    try {
        const ctx = SillyTavern.getContext();
        const pm = ctx.getPresetManager('openai');
        if (!pm)
            throw new Error('OpenAI PresetManager not found');
        const presetData = pm.getCompletionPresetByName(name);
        if (!presetData || !presetData.prompts)
            return [];
        const order = presetOrderIds(presetData);
        if (!Array.isArray(order) || !Array.isArray(presetData.prompts))
            return [];
        const promptsById = new Map(presetData.prompts.filter(p => p?.identifier).map(p => [p.identifier, p]));
        const ids = new Set(order.map(row => typeof row === "string" ? row : row?.identifier));
        return [...ids].map(id => promptsById.get(id)).filter(Boolean);
    }
    catch (e) {
        console.error('[Zero] getPresetPrompts failed for:', name, e);
        return [];
    }
}
export function refreshNativePresetManager(pm) {
    if (!pm)
        return;
    try {
        if (typeof pm.render === 'function')
            pm.render();
        else if (typeof pm.populate === 'function')
            pm.populate();
    }
    catch (e) {
        console.warn('[Zero] Failed to refresh native preset manager:', e);
    }
    try {
        window.dispatchEvent(new Event('zero-presets-list-changed'));
    }
    catch (e) { }
}
export async function savePresetWithoutRegexToast(pm, presetName, presetData, options = {}) {
    const finish = beginPresetSave();
    try {
        if (options.loadOnly) {
            if (typeof pm.loadPreset === 'function') {
                await pm.loadPreset(presetName);
            }
        }
        else {
            await pm.savePreset(presetName, presetData, options);
            window.dispatchEvent(new Event('zero-preset-saved'));
        }
    }
    finally {
        finish?.();
    }
}
