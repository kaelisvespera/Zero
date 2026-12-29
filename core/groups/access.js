import { UiStateManager, getSettings } from "../storage/settings.js?v=1.2.0";
import { _openaiModule, getPromptManager } from "../../platform/openai.js?v=1.2.0";
import { readGroupPayload, presetOrderIds, groupBridgeKey } from "./shared.js?v=1.2.0";
const groupAccess = {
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
            const manager = selected ? getPromptManager() : null;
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
};
export { groupAccess };
