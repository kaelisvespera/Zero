import { T as __xT } from "../textTable.js?v=1.2.0";
import * as initial from "./panels.js?v=1.2.0";
export let panels = initial;
let pending;
export function reloadPanels(ensureEntries, options = {}) {
    return pending ??= refresh(ensureEntries, options).finally(() => { pending = null; });
}
async function refresh(ensureEntries, { silent = false }) {
    try {
        const manifest = await fetch(new URL('../manifest.json', import.meta.url), { cache: 'no-store' });
        if (!manifest.ok)
            throw Error(__xT("VB_HjfzUtDOSR5N5vpSbXSpqUK1L9R8m"));
        const { version } = await manifest.json();
        if (!/^\d+\.\d+\.\d+$/.test(version))
            throw Error(__xT("7lP2_JNALdJsrehYpheRWITGRdB"));
        const next = await import(`./panels.js?v=${version}`);
        if (next.initPresetManager !== panels.initPresetManager) {
            if (!panels.disposePanel())
                return false;
            panels.disposeSnapshotUI();
            panels = next;
        }
        panels.PresetManager.invalidate();
        panels.invalidatePresetsCache();
        panels.initPresetManager();
        panels.initSnapshotUI();
        panels.markSnapshotDirty();
        ensureEntries();
        if (!silent)
            toastr.success(__xT("7lP2_JNALdJsrBZAIYEgpTL8a0r"));
        return true;
    }
    catch (error) {
        console.error('[Zero] Hot reload failed', error);
        if (!silent)
            toastr.error(__xT("iNLddnCaSIlVpJlO") + error.message);
        return false;
    }
}
