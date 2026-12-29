import { T as __xT, R as __xR } from "../textTable.js?v=1.2.0";
import { panels, reloadPanels } from "./runtime.js?v=1.2.0";
import { ensureEntries } from "./entries.js?v=1.2.0";
const MODULE_NAME = 'zero';
const ctx = SillyTavern.getContext();
const { eventSource, event_types } = ctx;
if (!ctx.extensionSettings[MODULE_NAME]) {
    ctx.extensionSettings[MODULE_NAME] = { groups: {}, snapshots: [], hidden: {}, linkages: {} };
}
else if (!ctx.extensionSettings[MODULE_NAME].linkages) {
    ctx.extensionSettings[MODULE_NAME].linkages = {};
}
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
export function bindPublicApi() {
    window.triggerZeroApiLinkage = triggerApiConfigLinkage;
    window.Zero = {
        reload: options => reloadPanels(ensureEntries, options),
        switchPreset: async (presetName, options = {}) => {
            if (!options.skipLinkage) {
                isSwitchingPresetLinkage = true;
            }
            try {
                return await panels.PresetManager.switchPreset(presetName, options);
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
        isStreamEnabled: () => panels.StreamManager.isStreamEnabled(),
        toggleStream: (enable, showToast = true) => panels.StreamManager.setStreamEnabled(enable, showToast)
    };
    if (typeof $ !== 'undefined') {
        $(document).on('change', '#settings_preset_openai', function () {
            panels.markSnapshotDirty();
            if (event_types.PRESET_CHANGED)
                return;
            if (isSwitchingPresetLinkage || panels.PresetManager.isSwitchingPreset())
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
            panels.markSnapshotDirty();
            if (isSwitchingPresetLinkage || panels.PresetManager.isSwitchingPreset())
                return;
            const name = typeof presetName === 'string' ? presetName : presetName?.name;
            if (name) {
                triggerApiConfigLinkage(name);
            }
        });
    }
}
