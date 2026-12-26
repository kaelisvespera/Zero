import { T as __xT, R as __xR } from "./textTable.js?v=1.1.21";
import { watchBaselines } from "./preset-manager/baseline.js?v=1.1.21";
import { installNativePresetFolders } from "./preset-manager/native-preset-folders.js?v=1.1.21";
import { FOLDERS_CHANGED, bindPresetFolderLifecycle } from "./preset-manager/preset-folders.js?v=1.1.21";
import { openUI, toggleUI, initSnapshotUI, markSnapshotDirty, flushToggles } from "./qr-snapshot/ui.js?v=1.1.21";
import { preloadOpenai, PresetManager, UiStateManager, StreamManager } from "./qr-snapshot/state.js?v=1.1.21";
import { init as initPresetManager, injectExtensionButton, invalidatePresetViews } from "./preset-manager/main.js?v=1.1.21";
import { ThemeManager, applyScrollbarVisibility } from "./preset-manager/theme.js?v=1.1.21";
const MODULE_NAME = 'zero';
const BTN_ID = 'zero-preset-btn';
const ctx = SillyTavern.getContext();
const { eventSource, event_types } = ctx;
if (!ctx.extensionSettings[MODULE_NAME]) {
    ctx.extensionSettings[MODULE_NAME] = { groups: {}, snapshots: [], hidden: {}, linkages: {} };
}
else if (!ctx.extensionSettings[MODULE_NAME].linkages) {
    ctx.extensionSettings[MODULE_NAME].linkages = {};
}
function setupToastrFilter() {
    if (typeof window.toastr === 'undefined' || window.toastr._zeroFiltered)
        return;
    window.toastr._zeroFiltered = true;
    const origInfo = window.toastr.info;
    const origSuccess = window.toastr.success;
    const origWarning = window.toastr.warning;
    window.toastr.info = function (message, title, options) {
        if (typeof message === 'string' && (message.includes(__xT("ESbzo1sFVfeLnF5NH5km20")) || message.includes(__xT("XPsfx0DqbvOETK")))) {
            return;
        }
        if (window._muteAllToasts)
            return;
        return origInfo.apply(this, arguments);
    };
    window.toastr.success = function (message, title, options) {
        if (window._muteAllToasts)
            return;
        return origSuccess.apply(this, arguments);
    };
    window.toastr.warning = function (message, title, options) {
        if (window._muteAllToasts)
            return;
        return origWarning.apply(this, arguments);
    };
}
setupToastrFilter();
let isSwitchingPresetLinkage = false;
async function triggerApiConfigLinkage(presetName) {
    if (!presetName || window._isLinkageTransitioning)
        return;
    console.log(`${__xT("OwJqhfPqzVGkoJW86WDxPblzW3KB5Oqpe1-h__tJxrtljQB2avFjl_SVVCEKuRE0ogXEhvFOufKgcqQbHLQ6Lh0a")}${presetName}"`);
    if (!window.ApiConfigManager || typeof window.ApiConfigManager.applyConfigByName !== 'function') {
        console.warn(__xT("2imPOBk3aUC-gCeOnoq8K017Cnn34GRTHYxH8jEEbRNMBqzzz8aI0ehawOFC9UuS4RAdpoyVQQZtqTND5b4qjcZim8LeW_QInODYl4Ioilp2PWomA3c"));
        return;
    }
    const rawPreset = String(presetName).trim();
    const cleanPreset = rawPreset.replace(__xR("4fGLJb8xmdbxsz", ""), '').trim();
    const linkages = ctx.extensionSettings[MODULE_NAME]?.linkages || {};
    let targetApiConfig = [linkages[rawPreset], linkages[cleanPreset]].find(name => typeof name === 'string' && name);
    if (targetApiConfig) {
        console.log(`${__xT("OItEqPnG6AGtmT7G_K18NzgLLflKThlYdvkq7urqKIqa1Rrdk-4X5z4tzjy2Ol95dhyzHbLkfPEJRtZuFhoKU4l2WuFTDJrBVOI6odVJCLfD20")}${targetApiConfig}"`);
    }
    if (!targetApiConfig && typeof window.ApiConfigManager.getConfigs === 'function') {
        const apiConfigs = window.ApiConfigManager.getConfigs() || [];
        const match = apiConfigs.find(c => {
            if (!c || !c.linkedPreset)
                return false;
            const lpRaw = String(c.linkedPreset).trim();
            const lpClean = lpRaw.replace(__xR("4fGLJb8xmdbxsz", ""), '').trim();
            return lpRaw === rawPreset || lpClean === cleanPreset || lpClean.toLowerCase() === cleanPreset.toLowerCase();
        });
        if (match) {
            targetApiConfig = match.name;
            console.log(`${__xT("3GSA2bwwNR90G7ddYW_dIlg7iChfhAtrGVfCepNIUTGCKlTf7Dlm89xAZW5_w9bXOta0tXFLwVk_3OgZVrh_CFzGwxi8a0o4BnUZM6nGGufddezTRhx5m1MLu60")}${targetApiConfig}"`);
        }
    }
    if (!targetApiConfig && typeof window.ApiConfigManager.getConfigs === 'function') {
        const apiConfigs = window.ApiConfigManager.getConfigs() || [];
        const match = apiConfigs.find(c => {
            if (!c || !c.name)
                return false;
            const cRaw = String(c.name).trim();
            const cClean = cRaw.replace(__xR("4fGLJb8xmdbxsz", ""), '').trim();
            return (cRaw === rawPreset ||
                cClean === cleanPreset ||
                cRaw.toLowerCase() === rawPreset.toLowerCase() ||
                cClean.toLowerCase() === cleanPreset.toLowerCase());
        });
        if (match) {
            targetApiConfig = match.name;
            console.log(`${__xT("XMDtecXHamnP1nwQonUp-h9_9ZzKZAbJFE6-sS_Gj-nG6nQgsUUOSeuF12QPPj0SWLi4XhthWnHUxIsib2-XlzOe23B4D3NTHQreeK")}${targetApiConfig}"`);
        }
    }
    if (targetApiConfig) {
        const activeApi = window.ApiConfigManager?.getActiveConfigName?.();
        if (activeApi && activeApi === targetApiConfig) {
            console.log(`${__xT("OwJqhfPqzVGkoJW86WDxPblzW3KB5Oqpe1-h__tJxrtljQB2avFjl_SVVCVjo_RqYBtkN7lywMqqMg59BBH6Lh0a")}${targetApiConfig}${__xT("c-GZ_wdew0_l_ilwHhbJ7O0e")}`);
            return;
        }
        console.log(`${__xT("zI4uNjncmVEcAlHy9X4yfoJ95Kbt2pV4PuBuM6NgVTTlmusojSOgIsBJbZGcvz9c_2qLdpZLFxwYV0")}${targetApiConfig}${__xT("smXTbnO041RaUYxIc8tJqoCJCkyOWl-f9v-ciqGN2bEoy1CQQnFCgqI_")}`);
        window._isLinkageTransitioning = true;
        window._muteAllToasts = true;
        await new Promise(r => setTimeout(r, 250));
        try {
            console.log(`${__xT("piSssUnmeQbV4QVbZywM9w67FrDpfkpcbfyjM-auOrR5BYMWhwiTzTdjWx1gUqg0CuW5M4hq1Ux4-rPSmmCeeF2YozgfaCnl")}${targetApiConfig}"...`);
            await window.ApiConfigManager.applyConfigByName(targetApiConfig, { skipLinkage: true, silent: true });
            console.log(`${__xT("zI4uNjncmVEcAlHy9X4yfoJ95Kbt2pV4PuBuM6NgVTTlmusojSOgIsBJbZQgwNrB_2qLdpZLFxwYV0")}${targetApiConfig}"`);
        }
        catch (e) {
            console.error(__xT("e8V0pQ6TxCphHo3n8B0ALhl756eB1vojx8H5dOP5WrnDSKtUAXslHxjMbg65aQH2d0faa7EEq6eLX1QhI0zUzHOTVWW"), e);
        }
        finally {
            setTimeout(() => {
                window._isLinkageTransitioning = false;
                window._muteAllToasts = false;
            }, 800);
        }
    }
    else {
        console.warn(`${__xT("Y-WlIvsoDp0AX1FfoW5ppvVhAyz6G3Mvc9FOF-bdPTfOIUcNY1aAyWWrI0C48HBlJQteiZfzBOEqNVX61DvWn6oluy-6tfdlkvgVFNHUxIzma4uZ")}${presetName}")`);
    }
}
window.triggerZeroApiLinkage = triggerApiConfigLinkage;
window.Zero = {
    reload: async (options = {}) => {
        try {
            console.log('[Zero] Executing Hot Reload...');
            document.getElementById(BTN_ID)?.remove();
            document.getElementById('zero-modal')?.remove();
            document.getElementById('zero-overlay')?.remove();
            document.getElementById('zero-preset-manager-modal')?.remove();
            document.getElementById('zero-entry-context-menu-modal')?.remove();
            document.getElementById('zero-inject-var-modal')?.remove();
            document.querySelectorAll('.zero-hot-reload-clean').forEach(el => el.remove());
            const ts = Date.now();
            try {
                const { PresetManager } = await import(`./qr-snapshot/state.js?v=${ts}`);
                PresetManager?.invalidate?.();
            }
            catch (e) { }
            const { init: initPM } = await import(`./preset-manager/main.js?v=${ts}`);
            initPM();
            const { initSnapshotUI } = await import(`./qr-snapshot/ui.js?v=${ts}`);
            initSnapshotUI?.();
            injectWithRetry();
            if (!options.silent) {
                toastr.success(__xT("0bqzaEMyhZfW9m9j3vEdCBogf5kOFxcJJcNlmyUaF-r"));
            }
            console.log('[Zero] Hot Reload completed.');
            return true;
        }
        catch (e) {
            console.error('[Zero] Hot Reload error:', e);
            if (!options.silent)
                toastr.error(__xT("Qm2kHarrZ7w98KronZ2") + e.message);
            return false;
        }
    },
    switchPreset: async (presetName, options = {}) => {
        if (!options.skipLinkage) {
            isSwitchingPresetLinkage = true;
        }
        try {
            return await PresetManager.switchPreset(presetName, options);
        }
        finally {
            if (!options.skipLinkage) {
                setTimeout(() => { isSwitchingPresetLinkage = false; }, 400);
            }
        }
    },
    getPresets: () => {
        const selectEl = document.getElementById('settings_preset_openai');
        if (selectEl) {
            const names = Array.from(selectEl.options).map(opt => opt.textContent.trim());
            const active = selectEl.selectedIndex >= 0 ? selectEl.options[selectEl.selectedIndex].textContent.trim() : '';
            return { names, active };
        }
        return { names: [], active: '' };
    },
    getLinkages: () => Object.fromEntries(Object.entries(ctx.extensionSettings[MODULE_NAME]?.linkages || {})
        .filter(([, name]) => typeof name === 'string' && name)),
    setLinkage: (presetName, apiConfigName) => {
        if (!ctx.extensionSettings[MODULE_NAME].linkages) {
            ctx.extensionSettings[MODULE_NAME].linkages = {};
        }
        if (apiConfigName) {
            ctx.extensionSettings[MODULE_NAME].linkages[presetName] = apiConfigName;
        }
        else {
            delete ctx.extensionSettings[MODULE_NAME].linkages[presetName];
        }
        ctx.saveSettingsDebounced();
    },
    isStreamEnabled: () => StreamManager.isStreamEnabled(),
    toggleStream: (enable, showToast = true) => StreamManager.setStreamEnabled(enable, showToast)
};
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
            PresetManager.renameSettings(e.oldName, e.newName);
        }
    });
}
installNativePresetFolders(ctx);
window.addEventListener(FOLDERS_CHANGED, () => markSnapshotDirty());
window.addEventListener('zero-presets-list-changed', () => {
    markSnapshotDirty();
});
if (typeof $ !== 'undefined') {
    $(document).on('change', '#settings_preset_openai', function () {
        markSnapshotDirty();
        if (event_types.PRESET_CHANGED)
            return;
        if (isSwitchingPresetLinkage || PresetManager.isSwitchingPreset())
            return;
        const selectEl = this;
        const selectedName = selectEl.options[selectEl.selectedIndex]?.textContent?.trim();
        if (selectedName) {
            isSwitchingPresetLinkage = true;
            try {
                triggerApiConfigLinkage(selectedName);
            }
            finally {
                setTimeout(() => { isSwitchingPresetLinkage = false; }, 400);
            }
        }
    });
}
if (event_types.PRESET_CHANGED) {
    eventSource.on(event_types.PRESET_CHANGED, (presetName) => {
        if (presetName?.apiId && presetName.apiId !== 'openai')
            return;
        markSnapshotDirty();
        if (isSwitchingPresetLinkage || PresetManager.isSwitchingPreset())
            return;
        const name = typeof presetName === 'string' ? presetName : presetName?.name;
        if (name) {
            triggerApiConfigLinkage(name);
        }
    });
}
if (event_types.OAI_PRESET_CHANGED_AFTER) {
    eventSource.on(event_types.OAI_PRESET_CHANGED_AFTER, () => {
        invalidatePresetViews();
        markSnapshotDirty();
    });
}
document.addEventListener('st-myriad-umbrella:preset-groups-changed', () => markSnapshotDirty());
if (event_types.SETTINGS_UPDATED) {
    eventSource.on(event_types.SETTINGS_UPDATED, () => markSnapshotDirty());
}
if (event_types.PRESET_RENAMED_AFTER) {
    eventSource.on(event_types.PRESET_RENAMED_AFTER, () => markSnapshotDirty());
}
if (event_types.PRESET_DELETED_AFTER) {
    eventSource.on(event_types.PRESET_DELETED_AFTER, () => markSnapshotDirty());
}
if (event_types.EXTENSION_UPDATED) {
    eventSource.on(event_types.EXTENSION_UPDATED, (extName) => {
        if (extName === MODULE_NAME || extName === 'Zero' || extName === 'zero') {
            console.log('[Zero] Extension update detected, triggering auto hot reload...');
            window.Zero.reload();
        }
    });
}
if (event_types.GENERATE_BEFORE_COMBINE_PROMPTS) {
    eventSource.on(event_types.GENERATE_BEFORE_COMBINE_PROMPTS, async () => {
        await flushToggles();
        PresetManager.flushNativeRender();
    });
}
if (event_types.CHAT_COMPLETION_PROMPT_READY) {
    eventSource.on(event_types.CHAT_COMPLETION_PROMPT_READY, async () => {
        await flushToggles();
        PresetManager.flushNativeRender();
    });
}
export async function registerZeroSlashCommands() {
    try {
        const ctx = SillyTavern.getContext();
        let SlashCommand = null;
        let SlashCommandParser = null;
        if (ctx.SlashCommand && ctx.SlashCommandParser) {
            SlashCommand = ctx.SlashCommand;
            SlashCommandParser = ctx.SlashCommandParser;
        }
        else {
            const scModule = await import("../../../slash-commands/SlashCommand.js");
            const scpModule = await import("../../../slash-commands/SlashCommandParser.js");
            SlashCommand = scModule.SlashCommand;
            SlashCommandParser = scpModule.SlashCommandParser;
        }
        if (!SlashCommand || !SlashCommandParser)
            return;
        SlashCommandParser.addCommandObject(SlashCommand.fromProps({
            name: 'zero-snapshot',
            aliases: ['zero-qr', 'zerosnapshot', 'zero-snapshots'],
            helpString: __xT("yaVVh0xsZl7Lp9cdtmSneNR1oMU_jw7Sol1nzO16cdMiH2"),
            callback: () => {
                toggleUI();
                return '';
            },
        }));
        SlashCommandParser.addCommandObject(SlashCommand.fromProps({
            name: 'zero-preset',
            aliases: ['zero-presets', 'zeropreset', 'zero-preset-manager'],
            helpString: __xT("07XXTC8ACYCU6JcI5ObY7_O35Vdg4MIM9ZELTK"),
            callback: async () => {
                const { showPanel } = await import("./preset-manager/main.js?v=1.1.21");
                showPanel();
                return '';
            },
        }));
        SlashCommandParser.addCommandObject(SlashCommand.fromProps({
            name: 'zero-reload',
            aliases: ['zero-hot-reload', 'zeroreload', 'zero-refresh'],
            helpString: __xT("tJ-lD-tAhIc74trqs7nFQBky3-uU7wd60IiXo6_51PITRDhMBrTfzz4ynQr"),
            callback: async () => {
                if (typeof window.Zero?.reload === 'function') {
                    await window.Zero.reload();
                }
                return '';
            },
        }));
        SlashCommandParser.addCommandObject(SlashCommand.fromProps({
            name: 'zero-stream',
            aliases: ['zerostream', 'zero-streaming'],
            helpString: __xT("4N4-RBq2hhpm4GzpL9Hk21EI8hSvPKVca4eiugtSbJasOHDW94izz24j9Bs_f51kWQgnk4hqTs4w-LwSrnCf6Rk3l22caCel"),
            callback: async (args) => {
                const { StreamManager } = await import("./qr-snapshot/state.js?v=1.1.21");
                const rawArg = typeof args === 'string' ? args : (args?.unnamed || '');
                const arg = String(rawArg).trim().toLowerCase();
                let target = undefined;
                if (arg === 'on' || arg === 'true' || arg === '1' || arg === __xT("0NIjW2"))
                    target = true;
                else if (arg === 'off' || arg === 'false' || arg === '0' || arg === __xT("rRFqj0"))
                    target = false;
                const res = await StreamManager.setStreamEnabled(target);
                return res ? __xT("vsls-Seu5yqrEikPcw0") : __xT("vsls-Seu5yqrE3fi1kh");
            },
        }));
        console.log('[Zero] Slash commands /zero-snapshot, /zero-preset, /zero-reload and /zero-stream registered successfully');
    }
    catch (e) {
        console.warn('[Zero] Failed to register slash commands:', e);
    }
}
function createButton() {
    const btn = document.createElement('div');
    btn.id = BTN_ID;
    btn.className = 'qr--button menu_button interactable';
    btn.tabIndex = 0;
    btn.role = 'button';
    btn.title = __xT("KJDGgY_C3YA");
    btn.setAttribute('aria-label', __xT("KJDGgY_C3YA"));
    btn.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            btn.click();
        }
    });
    btn.innerHTML = '<i class="fa-solid fa-camera"></i>';
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleUI();
    });
    return btn;
}
function injectButton() {
    const enabled = UiStateManager.get().injectQrBarButton !== false;
    if (!enabled) {
        const existing = document.getElementById(BTN_ID);
        if (existing)
            existing.remove();
        return;
    }
    if (document.getElementById(BTN_ID))
        return;
    const btnContainer = document.querySelector('#qr--bar .qr--buttons');
    if (btnContainer) {
        btnContainer.prepend(createButton());
        return;
    }
    const qrBar = document.getElementById('qr--bar');
    if (qrBar) {
        qrBar.prepend(createButton());
    }
}
function injectWithRetry(attempts = 0) {
    const enabled = UiStateManager.get().injectQrBarButton !== false;
    if (!enabled) {
        const existing = document.getElementById(BTN_ID);
        if (existing)
            existing.remove();
        return;
    }
    if (document.getElementById(BTN_ID))
        return;
    if (attempts > 15)
        return;
    injectButton();
    if (!document.getElementById(BTN_ID)) {
        setTimeout(() => injectWithRetry(attempts + 1), 500);
    }
}
window.updateZeroQrBarButtonInjection = () => {
    const enabled = UiStateManager.get().injectQrBarButton !== false;
    if (enabled) {
        injectWithRetry();
    }
    else {
        const existing = document.getElementById(BTN_ID);
        if (existing)
            existing.remove();
    }
};
const entrySelector = '#qr--bar, .qr--buttons, #extensionsMenu, #zero-preset-btn, #zero-preset-manager-btn';
let entryFrame = 0;
const observer = new MutationObserver(records => {
    if (entryFrame)
        return;
    const affected = records.some(record => !record.target.closest?.("#zero-preset-manager-panel, #zero-modal, #chat") && [...record.addedNodes, ...record.removedNodes].some(node => node.nodeType === 1 && (node.matches(entrySelector) || (!node.closest('#chat') && node.querySelector(entrySelector)))));
    if (affected)
        entryFrame = requestAnimationFrame(() => {
            entryFrame = 0;
            injectButton();
            injectExtensionButton();
        });
});
let appReady = false;
preloadOpenai();
function onAppReady() {
    if (appReady)
        return;
    appReady = true;
    preloadOpenai();
    ThemeManager.applyTheme();
    applyScrollbarVisibility(UiStateManager.get().showScrollbar !== false);
    initSnapshotUI();
    injectWithRetry();
    initPresetManager();
    registerZeroSlashCommands();
    observer.observe(document.body, { childList: true, subtree: true });
}
if (document.readyState === 'complete' || (window.SillyTavern && window.SillyTavern.getContext && window.SillyTavern.getContext().characterId !== undefined)) {
    onAppReady();
}
else {
    eventSource.on(event_types.APP_READY, onAppReady);
}
eventSource.on(event_types.CHAT_CHANGED, injectButton);
console.log('[Zero] Preset Manager extension loaded with API Config Manager linkage & Slash Commands support');
function setupVeridisCompatibility() {
    if (window._zeroVeridisCompatInstalled)
        return;
    window._zeroVeridisCompatInstalled = true;
    const zeroSelector = '#zero-quick-editor, #zero-preset-manager-panel, #zero-modal, #zero-preset-manager-modal, #zero-entry-context-menu-modal, #zero-inject-var-modal, #zero-op-log-modal, #links-manager-modal, .zero-quick-textarea';
    ['input', 'keydown', 'keyup', 'keypress'].forEach(eventType => {
        document.body.addEventListener(eventType, (e) => {
            const target = e.target;
            if (!target)
                return;
            const isTextInput = target.tagName === 'TEXTAREA' ||
                (target.tagName === 'INPUT' && target.type !== 'checkbox' && target.type !== 'radio');
            if (isTextInput && target.closest(zeroSelector)) {
                e.stopPropagation();
            }
        }, false);
    });
}
setupVeridisCompatibility();
