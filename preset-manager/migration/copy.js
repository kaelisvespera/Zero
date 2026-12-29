import { T as __xT } from "../../textTable.js?v=1.2.0";
import { buildCopy } from "../../core/migration/plan.js?v=1.2.0";
import { StitchOrigins } from "../../core/presets/metadata.js?v=1.2.0";
import { HistoryManager } from "../../core/history/undo.js?v=1.2.0";
import { rememberPreset, forgetPreset } from "../../core/presets/baseline.js?v=1.2.0";
import { readView } from "../../core/presets/read.js?v=1.2.0";
import { refreshNativePresetManager } from "../../platform/preset-api.js?v=1.2.0";
import { invalidatePresetsCache } from "../shell/preset-list.js?v=1.2.0";
const namesOf = pm => {
    const { preset_names } = pm.getPresetList();
    return Array.isArray(preset_names) ? preset_names.slice() : Object.keys(preset_names);
};
const fingerprint = v => JSON.stringify([v.draft.target, v.groups, v.shared]);
async function publish(pm, source, target, plans) {
    const { preset, groups, records } = buildCopy(source, target, plans, target.shared);
    const origin = { ...StitchOrigins.get(target.name), ...records };
    const stem = Array.from(target.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')).slice(0, 40).join('');
    const taken = new Set(namesOf(pm).map(n => n.toLowerCase()));
    const label = (stem.trim() || __xT("Z_bLOz")) + ' - Zero';
    let name = label;
    for (let i = 2; taken.has(name.toLowerCase()); i++)
        name = label + ' ' + i;
    let stamp;
    const indexCopy = () => {
        const { presets, preset_names } = pm.getPresetList();
        const idx = presets.push(structuredClone(preset)) - 1;
        if (pm.isKeyedApi())
            preset_names.push(name);
        else
            preset_names[name] = idx;
        $(pm.select).append(new Option(name, pm.isKeyedApi() ? name : idx));
    };
    const toggle = async (add) => {
        if (add) {
            if (namesOf(pm).some(n => n.toLowerCase() === name.toLowerCase()))
                throw Error(__xT("gPYPHrxPrzvrE_kXIDh"));
            await pm.savePreset(name, structuredClone(preset), { skipUpdate: true });
            indexCopy();
            rememberPreset(name, preset);
            if (!target.shared)
                StitchOrigins.copyGroups(name, groups);
            StitchOrigins.write(name, structuredClone(origin));
            stamp = fingerprint(readView(pm, name));
        }
        else {
            if (!namesOf(pm).includes(name) || pm.getSelectedPresetName() === name ||
                stamp !== fingerprint(readView(pm, name)))
                throw Error(__xT("dv46oI42tr6BICOWQIOfP4nx9-E62mAAkxYE7tv0Y9vnR_oHKv0KWkcG"));
            if (!confirm(`${__xT("7F9poNfycJNeajot5UpvWK")}${name}${__xT("Y7r_JCur7nJJGCDO")}`))
                throw Error(__xT("tch1NVMpqDarY2"));
            try {
                if (!await pm.deletePreset(name))
                    throw Error(__xT("yT-b3RCz0Xv-oV_w"));
            }
            catch (err) {
                if (!namesOf(pm).includes(name))
                    indexCopy();
                throw err;
            }
            StitchOrigins.copyGroups(name, null);
            StitchOrigins.write(name, null);
            forgetPreset(name);
        }
        refreshNativePresetManager(pm);
        try {
            invalidatePresetsCache();
            const view = document.getElementById('zero-preset-manager-panel')?.overview;
            if (view?.page?.tab === 'stitch')
                view.select('dest', add ? name : target.name);
            view?.refresh();
        }
        catch {
            toastr.warning(__xT("6IwD_oUm7viByyk_16R7wwoZucyltnxyH5Mvobpvrb0"));
        }
    };
    await toggle(true);
    HistoryManager.recordCopy(toggle);
    return name;
}
export { namesOf, fingerprint, publish };
