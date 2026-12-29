import { watchBaselines } from "./core/presets/baseline.js?v=1.2.0";
import { installNativePresetFolders } from "./platform/native-folders.js?v=1.2.0";
import { FOLDERS_CHANGED, bindPresetFolderLifecycle } from "./core/presets/folders.js?v=1.2.0";
import { panels } from "./platform/runtime.js?v=1.2.0";
import { bindPublicApi } from "./platform/public-api.js?v=1.2.0";
import { installCompatibility } from "./platform/compatibility.js?v=1.2.0";
import { watchEntries } from "./platform/entries.js?v=1.2.0";
import { registerZeroSlashCommands } from "./platform/commands.js?v=1.2.0";
export { registerZeroSlashCommands };
const MODULE_NAME = 'zero';
const ctx = SillyTavern.getContext();
const { eventSource, event_types } = ctx;
installCompatibility();
bindPublicApi();
bindPresetFolderLifecycle(eventSource, event_types);
watchBaselines(eventSource, event_types);
for (const type of new Set([event_types.PRESET_RENAMED, event_types.PRESET_RENAMED_AFTER].filter(Boolean))) {
    eventSource.on(type, e => {
        if (e?.apiId !== 'openai' || !e.oldName || !e.newName || e.oldName === e.newName)
            return;
        const settings = SillyTavern.getContext().extensionSettings.zero;
        if (Object.hasOwn(settings?.stitchOrigins ?? {}, e.oldName) ||
            Object.hasOwn(settings?.appliedSnapshots ?? {}, e.oldName) ||
            settings?.snapshots?.some(s => s.presetName === e.oldName)) {
            panels.PresetManager.renameSettings(e.oldName, e.newName);
        }
    });
}
installNativePresetFolders(ctx);
window.addEventListener(FOLDERS_CHANGED, () => panels.markSnapshotDirty());
window.addEventListener('zero-presets-list-changed', () => {
    panels.markSnapshotDirty();
});
if (event_types.OAI_PRESET_CHANGED_AFTER) {
    eventSource.on(event_types.OAI_PRESET_CHANGED_AFTER, () => {
        panels.invalidatePresetViews();
        panels.markSnapshotDirty();
    });
}
document.addEventListener('st-myriad-umbrella:preset-groups-changed', () => panels.markSnapshotDirty());
if (event_types.SETTINGS_UPDATED) {
    eventSource.on(event_types.SETTINGS_UPDATED, () => panels.markSnapshotDirty());
}
if (event_types.PRESET_RENAMED_AFTER) {
    eventSource.on(event_types.PRESET_RENAMED_AFTER, () => panels.markSnapshotDirty());
}
if (event_types.PRESET_DELETED_AFTER) {
    eventSource.on(event_types.PRESET_DELETED_AFTER, () => panels.markSnapshotDirty());
}
if (event_types.EXTENSION_UPDATED) {
    eventSource.on(event_types.EXTENSION_UPDATED, (extName) => {
        if (extName === MODULE_NAME || extName === 'Zero' || extName === 'zero') {
            console.log('[Zero] Extension update detected, triggering auto hot reload...');
            window.Zero.reload();
        }
    });
}
for (const hook of new Set([event_types.GENERATE_BEFORE_COMBINE_PROMPTS, event_types.CHAT_COMPLETION_PROMPT_READY])) {
    if (hook)
        eventSource.on(hook, () => panels.PresetManager.flushNativeRender());
}
let appReady = false;
panels.preloadOpenai();
function onAppReady() {
    if (appReady)
        return;
    appReady = true;
    panels.ThemeManager.applyTheme();
    panels.applyScrollbarVisibility(panels.UiStateManager.get().showScrollbar !== false);
    panels.initSnapshotUI();
    watchEntries(eventSource, event_types);
    panels.initPresetManager();
    registerZeroSlashCommands();
}
if (document.readyState === 'complete' || (window.SillyTavern && window.SillyTavern.getContext && window.SillyTavern.getContext().characterId !== undefined)) {
    onAppReady();
}
else {
    eventSource.on(event_types.APP_READY, onAppReady);
}
console.log('[Zero] Preset Manager extension loaded with API Config Manager linkage & Slash Commands support');
