import { debounceByKey } from "../../shared/debounce.js?v=1.2.0";
import { savePresetWithoutRegexToast } from "../../platform/preset-api.js?v=1.2.0";
import { getPresetRegexScripts } from "./scripts.js?v=1.2.0";
import { UiStateManager } from "../storage/settings.js?v=1.2.0";
const saveBindings = debounceByKey(async (name, pm, preset, before) => {
    try {
        const latest = pm.getCompletionPresetByName(name);
        if (!latest)
            return;
        if (latest !== preset) {
            if (latest === pm.getCompletionPresetByName(name))
                return;
            const rules = getPresetRegexScripts(latest);
            const changed = getPresetRegexScripts(preset);
            if (rules.length !== changed.length)
                return;
            for (const [i, original] of before) {
                if (JSON.stringify(rules[i]) !== JSON.stringify(original))
                    return;
            }
            for (const i of before.keys())
                rules[i].disabled = changed[i].disabled;
        }
        await savePresetWithoutRegexToast(pm, name, latest, { skipUpdate: pm.getSelectedPresetName() !== name });
    }
    catch (e) {
        console.warn('[Zero] Debounced regex save failed:', e);
    }
}, 150);
export async function syncBoundRegexOnPromptToggle(toggledItems = null, presetName = '') {
    try {
        const state = UiStateManager.get();
        if (state.autoToggleBoundRegex === false)
            return;
        const pm = SillyTavern.getContext().getPresetManager('openai');
        if (!pm)
            return;
        const targetPresetName = presetName || pm.getSelectedPresetName();
        if (!targetPresetName)
            return;
        const presetObj = pm.getCompletionPresetByName(targetPresetName);
        if (!presetObj || !Array.isArray(presetObj.prompts))
            return;
        const regexScripts = getPresetRegexScripts(presetObj);
        if (!Array.isArray(regexScripts) || regexScripts.length === 0)
            return;
        const isActivePreset = pm.getSelectedPresetName() === targetPresetName;
        const togglesMap = new Map();
        if (toggledItems instanceof Map) {
            toggledItems.forEach((enabled, id) => {
                if (id !== undefined && id !== null) {
                    togglesMap.set(String(id), !!enabled);
                }
            });
        }
        else if (Array.isArray(toggledItems)) {
            toggledItems.forEach(item => {
                if (item && item.identifier !== undefined && item.identifier !== null) {
                    togglesMap.set(String(item.identifier), !!item.enabled);
                }
                if (item && item.name !== undefined && item.name !== null) {
                    togglesMap.set(String(item.name), !!item.enabled);
                }
            });
        }
        else if (toggledItems && typeof toggledItems === 'object') {
            Object.entries(toggledItems).forEach(([id, enabled]) => {
                if (id !== undefined && id !== null) {
                    togglesMap.set(String(id), !!enabled);
                }
            });
        }
        const activePromptOrderMap = new Map();
        if (isActivePreset && pm.activeCharacter) {
            try {
                const promptOrder = pm.getPromptOrderForCharacter(pm.activeCharacter);
                if (Array.isArray(promptOrder)) {
                    promptOrder.forEach(o => {
                        if (o && o.identifier !== undefined && o.identifier !== null) {
                            activePromptOrderMap.set(String(o.identifier), o.enabled !== false);
                        }
                        if (o && o.name !== undefined && o.name !== null) {
                            activePromptOrderMap.set(String(o.name), o.enabled !== false);
                        }
                    });
                }
            }
            catch (e) {
                console.warn('[Zero] Failed to get prompt order for active character:', e);
            }
        }
        const promptEnabledMap = new Map();
        presetObj.prompts.forEach(p => {
            if (!p)
                return;
            const idStr = p.identifier !== undefined && p.identifier !== null ? String(p.identifier) : '';
            const nameStr = p.name ? String(p.name) : '';
            let isEnabled = null;
            if (idStr && togglesMap.has(idStr)) {
                isEnabled = togglesMap.get(idStr);
            }
            else if (nameStr && togglesMap.has(nameStr)) {
                isEnabled = togglesMap.get(nameStr);
            }
            else if (idStr && activePromptOrderMap.has(idStr)) {
                isEnabled = activePromptOrderMap.get(idStr);
            }
            else if (nameStr && activePromptOrderMap.has(nameStr)) {
                isEnabled = activePromptOrderMap.get(nameStr);
            }
            else {
                isEnabled = p.enabled !== false;
            }
            if (idStr)
                promptEnabledMap.set(idStr, isEnabled);
            if (nameStr)
                promptEnabledMap.set(nameStr, isEnabled);
        });
        const regexToPromptsMap = new Map();
        presetObj.prompts.forEach(p => {
            if (Array.isArray(p.bound_regex_ids) && p.bound_regex_ids.length > 0) {
                p.bound_regex_ids.forEach(rId => {
                    const rIdStr = String(rId).trim();
                    if (!rIdStr)
                        return;
                    if (!regexToPromptsMap.has(rIdStr)) {
                        regexToPromptsMap.set(rIdStr, []);
                    }
                    regexToPromptsMap.get(rIdStr).push(p);
                });
            }
        });
        const before = new Map();
        regexScripts.forEach((script, index) => {
            if (!script)
                return;
            const idKey = script.id !== undefined && script.id !== null ? String(script.id).trim() : '';
            const nameKey = script.scriptName ? String(script.scriptName).trim() : '';
            const boundPromptsSet = new Set();
            if (idKey && regexToPromptsMap.has(idKey)) {
                regexToPromptsMap.get(idKey).forEach(p => boundPromptsSet.add(p));
            }
            if (nameKey && regexToPromptsMap.has(nameKey)) {
                regexToPromptsMap.get(nameKey).forEach(p => boundPromptsSet.add(p));
            }
            const boundPrompts = Array.from(boundPromptsSet);
            if (boundPrompts.length === 0)
                return;
            const hasAnyEnabledBoundPrompt = boundPrompts.some(p => {
                const idStr = p.identifier !== undefined && p.identifier !== null ? String(p.identifier) : '';
                const nameStr = p.name ? String(p.name) : '';
                return (idStr && promptEnabledMap.get(idStr) === true) || (nameStr && promptEnabledMap.get(nameStr) === true);
            });
            const shouldBeDisabled = !hasAnyEnabledBoundPrompt;
            if (script.disabled !== shouldBeDisabled) {
                before.set(index, { ...script });
                script.disabled = shouldBeDisabled;
            }
        });
        if (before.size) {
            window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName: targetPresetName } }));
            saveBindings(targetPresetName, pm, presetObj, before);
        }
    }
    catch (e) {
        console.error('[Zero] syncBoundRegexOnPromptToggle failed:', e);
    }
}
