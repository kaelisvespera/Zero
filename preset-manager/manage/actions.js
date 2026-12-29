import { T as __xT } from "../../textTable.js?v=1.2.0";
import { rememberPreset, forgetPreset } from "../../core/presets/baseline.js?v=1.2.0";
import { LOOSE_PRESETS, getPresetFolders, movePresets, renamePresetFolderMember, savePresetFolders } from "../../core/presets/folders.js?v=1.2.0";
import { PresetNotes, PresetStars, StitchOrigins } from "../../core/presets/metadata.js?v=1.2.0";
import { PresetManager } from "../../core/presets/manager.js?v=1.2.0";
import { HistoryManager } from "../../core/history/undo.js?v=1.2.0";
import { escapeHtml } from "../../shared/ui/text.js?v=1.2.0";
import { refreshNativePresetManager } from "../../platform/preset-api.js?v=1.2.0";
export async function handleRename(oldName, requestedName) {
    if (!oldName)
        return;
    try {
        const { Popup } = await import("../../../../../popup.js");
        const { getSanitizedFilename } = await import("../../../../../utils.js");
        const { eventSource, event_types } = await import("/script.js");
        const newNameRaw = requestedName ?? await Popup.show.input(__xT("H0ullQJco3ucZ0"), __xT("VntNFEJ_xDPCOn6QXCKZVtLS56r"), oldName);
        if (newNameRaw === null)
            return;
        const newName = await getSanitizedFilename(newNameRaw.trim());
        if (!newName || newName === oldName)
            return;
        HistoryManager.record();
        const pm = SillyTavern.getContext().getPresetManager('openai');
        if (!pm) {
            toastr.error(__xT("ONp_n_XripXV03EDbmW8g0"));
            return;
        }
        const { preset_names, presets } = pm.getPresetList();
        const isKeyed = pm.isKeyedApi();
        const exists = isKeyed ? preset_names.includes(newName) : Object.keys(preset_names).includes(newName);
        if (exists || Object.hasOwn(Object.prototype, newName) || namesOf(pm).some(x => x.toLowerCase() === newName.toLowerCase())) {
            toastr.error(__xT("oBuLOHvpOw2acOFH-Pk8g2"));
            return;
        }
        const activeName = pm.getSelectedPresetName();
        const isEditingActive = (oldName === activeName);
        const presetObj = pm.getCompletionPresetByName(oldName);
        if (!presetObj) {
            toastr.error(__xT("ONp_n_XrNEfGhSkYVU1jr2"));
            return;
        }
        const extensions = pm.readPresetExtensionField({ name: oldName, path: '' });
        if (extensions) {
            presetObj.extensions = extensions;
        }
        await eventSource.emit(event_types.PRESET_RENAMED_BEFORE, { apiId: 'openai', oldName, newName });
        await pm.savePreset(newName, presetObj, { skipUpdate: true });
        const updateListManually = () => {
            presets.push(presetObj);
            const value = presets.length - 1;
            if (isKeyed) {
                preset_names.push(newName);
                $(pm.select).append($('<option></option>', { value: newName, text: newName }));
            }
            else {
                preset_names[newName] = value;
                $(pm.select).append($('<option></option>', { value: value, text: newName }));
            }
        };
        if (isEditingActive) {
            updateListManually();
            const activeVal = pm.findPreset(newName);
            if (activeVal !== undefined && activeVal !== null) {
                await pm.selectPreset(activeVal);
            }
            await pm.deletePreset(oldName);
        }
        else {
            await pm.deletePreset(oldName);
            updateListManually();
        }
        await eventSource.emit(event_types.PRESET_RENAMED, { apiId: 'openai', oldName, newName });
        PresetManager.renameSettings(oldName, newName);
        renamePresetFolderMember(oldName, newName);
        for (const k of ['zero_last_stitch_a', 'zero_last_stitch_b', 'zero_last_a', 'zero_last_b', 'zero_last_check_preset']) {
            if (localStorage.getItem(k) === oldName)
                localStorage.setItem(k, newName);
        }
        window.dispatchEvent(new Event('zero-presets-list-changed'));
        refreshNativePresetManager(pm);
        return newName;
    }
    catch (e) {
        console.error('[Zero] Failed to rename preset:', oldName, e);
        toastr.error(__xT("ta6_uuDQJY42k9IX8PJNJdZdmROX-YsJ"));
    }
}
export async function handleBatchDelete(onlyNames) {
    const pm = SillyTavern.getContext().getPresetManager('openai');
    const selected = onlyNames.filter(name => name !== pm.getSelectedPresetName() && pm.getCompletionPresetByName(name));
    if (!selected.length)
        return globalThis.toastr?.info?.(__xT("sJqgaA6txqQd9-Lx7ruB-l1BwjH6-yd8"));
    const { Popup } = await import("../../../../../popup.js");
    const question = onlyNames && selected.length === 1 ? __xT("urq8Twrzcpjstz") + escapeHtml(selected[0]) + __xT("-zOW7K") : __xT("tdv_QWrY7UnCJjsfzeZ");
    if (!await Popup.show.confirm(question, __xT("0TfPl-vikZz") + selected.length + __xT("sMK1IeuilQFDgPP77J9A4FnsTtW_UDa7W9FAb2xPqhSxOUlR7naugJI_") + selected.map(escapeHtml).join('<br>')))
        return;
    HistoryManager.record();
    let successCount = 0;
    let failCount = 0;
    const removed = [];
    for (const name of selected) {
        try {
            if (name === pm.getSelectedPresetName() || !pm.getCompletionPresetByName(name))
                continue;
            if (await pm.deletePreset(name) === false) {
                failCount++;
                continue;
            }
            forgetPreset(name);
            StitchOrigins.write(name, null);
            removed.push(name);
            successCount++;
        }
        catch (e) {
            console.error('[Zero] Failed to delete preset:', name, e);
            failCount++;
        }
    }
    if (successCount > 0) {
        PresetStars.remove(removed);
        const notes = PresetNotes.read();
        const count = notes.size;
        for (const name of removed)
            notes.delete(name);
        if (notes.size !== count)
            PresetNotes.write(notes);
        const current = getPresetFolders();
        const next = movePresets(current, removed, LOOSE_PRESETS);
        if (next !== current)
            savePresetFolders(next);
        window.dispatchEvent(new Event('zero-presets-list-changed'));
        if (pm && pm.select) {
            for (const name of removed) {
                $(pm.select).find('option').filter(function () {
                    return $(this).text().trim() === name;
                }).remove();
            }
        }
        refreshNativePresetManager(pm);
    }
    if (failCount > 0)
        toastr.error(`${failCount}${__xT("-0BQAUoRP3MTujdFwIIGlz")}`);
}
const namesOf = pm => { const names = pm.getPresetList().preset_names; return Array.isArray(names) ? names.slice() : Object.keys(names); };
function freeName(stem, names) {
    const base = stem.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/[. ]+$/, '').trim() || __xT("PA563HvPyhr");
    let name = base, n = 1;
    while (names.has(name.toLowerCase()) || Object.hasOwn(Object.prototype, name))
        name = base + ' (' + (++n) + ')';
    return name;
}
async function addPreset(pm, name, data) {
    if (namesOf(pm).some(n => n.toLowerCase() === name.toLowerCase()))
        throw Error(__xT("I1KCZUak1wxCeK"));
    await pm.savePreset(name, data, { skipUpdate: true });
    const { presets, preset_names } = pm.getPresetList();
    rememberPreset(name, data);
    const idx = presets.push(data) - 1;
    if (pm.isKeyedApi())
        preset_names.push(name);
    else
        preset_names[name] = idx;
    if (pm.select)
        $(pm.select).append(new Option(name, pm.isKeyedApi() ? name : idx));
}
function showAdded(pm) {
    window.dispatchEvent(new Event('zero-presets-list-changed'));
    PresetManager.invalidate();
    refreshNativePresetManager(pm);
}
export async function createBook(name, source) {
    const pm = SillyTavern.getContext().getPresetManager('openai');
    if (freeName(name, new Set(namesOf(pm).map(n => n.toLowerCase()))) !== name)
        throw Error(__xT("6ynpJKB_ajLjhkWIuhw4pB-6gn1"));
    const view = source && (await import("../../core/presets/read.js?v=1.2.0")).readView(pm, source);
    const data = view ? view.draft.target : { prompts: [], prompt_order: [{ character_id: 100001, order: [] }], extensions: { regex_scripts: [] } };
    HistoryManager.record();
    await addPreset(pm, name, data);
    if (view) {
        if (!view.shared)
            StitchOrigins.copyGroups(name, view.groups);
        StitchOrigins.write(name, structuredClone(StitchOrigins.get(source)));
    }
    showAdded(pm);
}
export async function handleBatchImport(files) {
    const pm = SillyTavern.getContext().getPresetManager('openai');
    const names = new Set(namesOf(pm).map(n => n.toLowerCase()));
    const added = [], report = [];
    HistoryManager.record();
    for (const file of files) {
        try {
            const data = JSON.parse((await file.text()).replace(/^\uFEFF/, ''));
            if (!data || typeof data !== 'object' || Array.isArray(data) || (!Array.isArray(data.prompts) && !data.prompt_order && data.openai_max_context == null && data.temperature == null))
                throw Error(__xT("RRKjerfqu0UJz2OS"));
            const name = freeName(file.name.replace(/\.json$/i, ''), names);
            await addPreset(pm, name, data);
            added.push(name);
            names.add(name.toLowerCase());
            report.push(__xT("IT8Q_ed3kZz") + name + __xT("3FDRl_lT") + (data.prompts?.length || 0) + __xT("Wi0uhK"));
        }
        catch (err) {
            report.push(__xT("9bRQ_ed3kZz") + file.name + __xT("3FDRl_lT") + (err instanceof SyntaxError ? __xT("N-oL_yxsqNwc8z_soVL_3Mux") : err.message));
        }
    }
    if (added.length)
        showAdded(pm);
    return { added, report };
}
