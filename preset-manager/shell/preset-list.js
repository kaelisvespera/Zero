import { PresetManager } from "../../core/presets/manager.js?v=1.2.0";
let _presetsListCache = null;
let _presetsLastFetch = 0;
const PRESETS_CACHE_TTL = 60000;
export function invalidatePresetsCache() { _presetsLastFetch = 0; }
export async function getPresetsList(forceRefresh = false) {
    const now = Date.now();
    if (!forceRefresh && _presetsListCache && (now - _presetsLastFetch) < PRESETS_CACHE_TTL) {
        return _presetsListCache;
    }
    PresetManager.invalidate();
    const list = await PresetManager.listNames();
    _presetsListCache = list;
    _presetsLastFetch = now;
    return list;
}
