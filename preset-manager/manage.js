import { T as __xT } from "../textTable.js?v=1.1.18";
import { popupChoices } from "./migration-picker.js?v=1.1.18";
import { rememberPreset, forgetPreset } from "./baseline.js?v=1.1.18";
import { ALL_PRESETS, LOOSE_PRESETS, bucketPresets, getPresetFolders, movePresets, removePresetFolder, renamePresetFolderMember, savePresetFolders } from "./preset-folders.js?v=1.1.18";
import { PresetManager, HistoryManager, StitchOrigins } from "../qr-snapshot/state.js?v=1.1.18";
import { escapeHtml, refreshNativePresetManager } from "./utils.js?v=1.1.18";
import { populatePresetSelects, getPresetsList } from "./main.js?v=1.1.18";
let activeFilter = ALL_PRESETS;
let renderTicket = 0;
const desktop = () => document.getElementById('zero-preset-manager-panel')?.classList.contains('zero-pc');
const chosen = new Set();
export function clearBooks() {
    chosen.clear();
    for (const el of document.querySelectorAll('[data-manage-preset]'))
        el.checked = false;
    updateManageSelection();
}
function selectedNames() {
    if (desktop()) {
        for (const el of document.querySelectorAll('#manage-preset-list input[data-manage-preset]')) {
            const name = el.closest('.manage-preset-row').dataset.name;
            if (el.checked)
                chosen.add(name);
            else
                chosen.delete(name);
        }
        return [...chosen];
    }
    return [...document.querySelectorAll('#manage-preset-list .manage-preset-row:not([hidden]) input[data-manage-preset]:checked')]
        .map(input => input.closest('.manage-preset-row').dataset.name);
}
export function updateManageSelection() {
    const checked = selectedNames();
    const inputs = document.querySelectorAll('#manage-preset-list .manage-preset-row:not([hidden]) input[data-manage-preset]');
    const all = document.getElementById('manage-select-all');
    const visible = Array.from(inputs).filter(el => el.checked).length;
    all.checked = inputs.length > 0 && visible === inputs.length;
    all.indeterminate = visible > 0 && visible < inputs.length;
    const status = document.getElementById('lib-count');
    if (status) {
        status.textContent = __xT("2idx-_lT") + checked.length + ' / ' + PresetManager.listNamesSync().names.length + (visible < checked.length ? __xT("cRmQlj18KS07sz") + (checked.length - visible) + __xT("F2B") : '');
        document.getElementById('lib-clear').hidden = !checked.length;
        document.getElementById('manage-folder-open-move').disabled = !checked.length;
    }
    all.disabled = !inputs.length;
    const active = PresetManager.listNamesSync().active;
    const deletable = checked.filter(name => name !== active).length;
    const deleteBtn = document.getElementById('manage-delete');
    deleteBtn.disabled = !deletable;
    deleteBtn.title = __xT("9J8j621GWDpcovL2VGVwoXBmalTeQnki");
    const bar = document.getElementById('manage-folder-move-bar');
    bar.hidden = !checked.length;
    if (!checked.length)
        setMoveForm(false);
    document.getElementById('manage-folder-count').textContent = __xT("2idx-_lT") + checked.length + __xT("Wi0090");
}
function setMoveForm(open) {
    const form = document.getElementById('manage-folder-move-form');
    const trigger = document.getElementById('manage-folder-open-move');
    if (open && desktop())
        popupChoices(form);
    else
        form.dismissPicker?.();
    form.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
}
export function initManageFolders() {
    const panel = document.getElementById('zero-tab-manage');
    if (!panel || panel._zeroPresetFoldersBound)
        return;
    panel._zeroPresetFoldersBound = true;
    const q = selector => panel.querySelector(selector);
    const filter = q('#manage-folder-filter');
    const destination = q('#manage-folder-destination');
    const input = q('#manage-folder-name');
    const form = q('#manage-folder-form');
    let editId = null;
    const closeForm = () => { form.hidden = true; editId = null; input.value = ""; };
    function openForm(folder) {
        editId = folder?.id ?? null;
        input.value = folder?.name ?? "";
        q("#manage-folder-form-title").textContent = folder ? __xT("4__9Uiw51DW") : __xT("PA563pgl1DW");
        q("#manage-folder-save").textContent = folder ? __xT("uNAS_SIXODb") : desktop() && selectedNames().length ? __xT("A69eeGoclLNVofb8") + selectedNames().length + __xT("Wi0090") : __xT("aat63pgl1DW");
        q("#manage-folder-removal").hidden = !folder;
        form.hidden = false;
        input.focus({ preventScroll: true });
    }
    const refresh = async () => { await renderManageTab(); await populatePresetSelects(); };
    const write = async (next, message) => {
        savePresetFolders(next);
        await refresh();
        globalThis.toastr?.success?.(message);
    };
    filter.addEventListener('change', () => {
        activeFilter = filter.value;
        closeForm();
        setMoveForm(false);
        void renderManageTab({ retainSelection: desktop() });
    });
    panel.addEventListener('change', event => {
        if (event.target.matches('input[data-manage-preset]'))
            updateManageSelection();
        if (event.target === destination)
            q('#manage-folder-move').disabled = !destination.value;
    });
    q("#manage-folder-open-move").addEventListener("click", () => {
        if (desktop() && !getPresetFolders().folders.length)
            return openForm(null);
        setMoveForm(q("#manage-folder-move-form").hidden);
    });
    q("#manage-folder-cancel-move").addEventListener("click", () => { setMoveForm(false); q("#manage-folder-open-move").focus(); });
    q("#manage-folder-open-new").addEventListener("click", () => openForm(null));
    q("#manage-folder-open-edit").addEventListener("click", () => {
        const selected = getPresetFolders().folders.find(folder => folder.id === activeFilter);
        if (selected)
            openForm(selected);
    });
    q("#manage-folder-cancel").addEventListener("click", () => { const back = editId ? "#manage-folder-open-edit" : "#manage-folder-open-new"; closeForm(); q(back).focus(); });
    q("#manage-folder-save").addEventListener("click", () => void editFolder(Boolean(editId)));
    input.addEventListener('keydown', event => {
        if (event.key === 'Enter' && !event.isComposing) {
            event.preventDefault();
            void editFolder(Boolean(editId));
        }
    });
    async function editFolder(rename) {
        const name = input.value.trim();
        const data = getPresetFolders();
        const target = rename && data.folders.find(folder => folder.id === editId);
        if (rename && !target)
            return;
        if (!name) {
            input.focus();
            return globalThis.toastr?.warning?.(__xT("6K8Ct_jxXyuCteON9DA"));
        }
        if ([__xT("Y6s_TPvPyhr"), __xT("NKklG9u4"), __xT("p3-VUHvPyhr"), __xT("qmf5MyTHKS0JBK")].includes(name) || data.folders.some(folder => folder.name === name && folder.id !== target?.id)) {
            return globalThis.toastr?.warning?.(__xT("tJmNuuHrBOXgDcdJYht-y-4R"));
        }
        const id = target?.id ?? crypto.randomUUID();
        closeForm();
        let next = { ...data, folders: target ? data.folders.map(folder => folder.id === id ? { id, name } : folder) : [...data.folders, { id, name }] };
        if (desktop() && !target) {
            next = movePresets(next, selectedNames(), id);
            activeFilter = id;
            clearBooks();
            q('.pc-library-search').value = '';
        }
        await write(next, target ? __xT("uI3MaLjrXyuCteON9DA") : __xT("tcpCDUluyWLFg2"));
    }
    q('#manage-folder-remove').addEventListener('click', async () => {
        const data = getPresetFolders();
        const next = removePresetFolder(data, editId);
        if (next === data)
            return;
        activeFilter = ALL_PRESETS;
        closeForm();
        await write(next, __xT("xQ5v5sZ7I5Kmxrat3jup02NGlulB7PHcyKr3gz"));
    });
    q('#manage-folder-move').addEventListener('click', async () => {
        const chosen = destination.value;
        if (!chosen)
            return;
        const names = new Set((await getPresetsList()).names);
        const data = getPresetFolders();
        const next = movePresets(data, selectedNames().filter(name => names.has(name)), chosen);
        if (next !== data) {
            panel.querySelectorAll('input[data-manage-preset]:checked').forEach(input => { input.checked = false; });
            if (desktop()) {
                activeFilter = chosen;
                clearBooks();
                q('.pc-library-search').value = '';
            }
            await write(next, chosen === LOOSE_PRESETS ? __xT("tchXZUlfyWLFg2") : __xT("uI3qEucDzQklfJNCBhc"));
        }
    });
}
export async function renderManageTab({ retainSelection = true } = {}) {
    const listEl = document.getElementById('manage-preset-list');
    if (!listEl)
        return;
    const ticket = ++renderTicket;
    if (!desktop() || !retainSelection)
        chosen.clear();
    const priorSelection = new Set(retainSelection ? selectedNames() : []);
    try {
        const { active, names } = await getPresetsList();
        if (ticket !== renderTicket || !listEl.isConnected)
            return;
        const data = getPresetFolders();
        const groups = bucketPresets(names, data);
        const valid = new Set(names);
        for (const n of chosen)
            if (!valid.has(n))
                chosen.delete(n);
        const filter = document.getElementById('manage-folder-filter');
        const destination = document.getElementById('manage-folder-destination');
        filter.replaceChildren(new Option(__xT("Y6s_TPvPyhr"), ALL_PRESETS), ...data.folders.map(folder => new Option(folder.name, folder.id)), new Option(__xT("NKklG9u4"), LOOSE_PRESETS));
        if (![ALL_PRESETS, LOOSE_PRESETS].includes(activeFilter) && !data.folders.some(folder => folder.id === activeFilter))
            activeFilter = ALL_PRESETS;
        filter.value = activeFilter;
        destination.replaceChildren(new Option(__xT("0UTCNgTq7CZ3Fz"), ''), ...data.folders.map(folder => new Option(folder.name, folder.id)), new Option(__xT("NFJe2ONIEI9Coap0"), LOOSE_PRESETS));
        document.getElementById('manage-folder-move').disabled = true;
        const currentFolder = data.folders.find(folder => folder.id === activeFilter);
        document.getElementById("manage-folder-context").hidden = !currentFolder;
        document.getElementById("manage-folder-context-name").textContent = currentFolder?.name ?? "";
        document.getElementById("manage-folder-open-move").disabled = !data.folders.length;
        const displayed = activeFilter === ALL_PRESETS ? groups : groups.filter(group => group.id === activeFilter);
        const rows = [];
        for (const group of displayed) {
            if (!group.names.length)
                continue;
            if (activeFilter === ALL_PRESETS && data.folders.length)
                rows.push('<h3 class="zero-folder-heading">' + escapeHtml(group.label) + '</h3>');
            for (const name of group.names) {
                const safe = escapeHtml(name);
                rows.push('<div class="manage-preset-row interactable" data-folder="' + escapeHtml(group.label) + '" data-name="' + safe + '" style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:rgba(255,255,255,.03);border-radius:8px;font-size:13px">'
                    + __xT("nX9fhMnhbQD7YL2QT9k18d8xWnorTpF62a9eY6JJsJPDI6ojJ49UznRGiorWB2IZWa0_mm7S5idzIDaXpVVhOZ7PvuIWzUUbbkNvkwvXDzcOBcWPoCtZHnWgPqi6DRUg9DZ0l2I7RPTYCFl1_nM-3W9i5yL5TswQImeEXCC8pDQWT6WOOSxVPnQF2Mpr1mmk8Ttj2alWtmYOVCnF") + safe + '"' + (priorSelection.has(name) ? ' checked' : '') + '>'
                    + '<span class="manage-preset-name" title="' + safe + '">' + safe + '</span>'
                    + (name === active ? __xT("khMIGHahYbjv4yO_l7QgIZNUWkS199SLLYZCUowHVz_c1kuh94GCQLfGshNR9ZHW3JL6ty8R7TNMon7wuvypN-wyOppepAu2MrxKKoI8GYH_Ugl_sA1pOAM3pL4zHhwafjdU907FxAzjfeJLjqnviMJGQH9jY44P9zl2QChNUdKcv3lIeFbl6GLCS-WRtBSRWCJRMGbuuQ3taBCoU_b") : '')
                    + __xT("zJaEApQYJ0kBmcNxERCB5dK4xlb7Gr160GbKL-3JqxJIqrj_ogXuV-1QgnxmHBR_0IKjI-V8K7nGlPAs8BN9aW2ENnpd8UAzdr2sLnZO2Ltql7xSv-wmCx0_VlX3aKZdQz6U_tqP9Ca8KDKl_HMKjTVFAfsAHus4o_TB7Q8Dl9Q899UR4S3IJpCHf20pslN3sZu8fwYZZ16cFfiV_7t7AZbn-8tGtcFkw2AkhCYgK_J7nG2myfsRn9w53VA") + safe + __xT("g4GQg60HjOvLtdOfndJL08hzt3rC0f1d989KWq2JlQHHwsgsF7Rkz_jL5ZWi7RulKtDmfSTsI6Wdk-orEsp_5h29-55zBGQeDWNhI59_xwXEd7qJBvkbfdteO57ABk32BK4pcyr06--CHFPS4TgHsNcvQl-dU399D_4nu-oepJ8l77hUb72sZAwsZd3AEPJw4QNGff4YAmjnqGVyd_1XwLmm_Sj7DluUv7RgCNHaFOULxz"));
            }
        }
        listEl.innerHTML = rows.join('') || '<p class="zero-folder-empty">' + (names.length ? __xT("MYMNfcpesijDkI593tOsGTBVpc3nM6PpX3zNJRGmU7lsXRjLHwtgh_ZTO29D_GHeSb2") : __xT("zfnxWoQ41YV-nVm7MvBosQUc6V_ErW8gopse78jU1Qq5BK")) + '</p>';
        listEl.onclick = event => {
            const row = event.target.closest('.manage-preset-row');
            if (!row)
                return;
            if (event.target.closest('.manage-preset-rename'))
                return void handleRename(row.dataset.name);
            if (event.target.matches('input'))
                return;
            const box = row.querySelector('input');
            box.checked = !box.checked;
            updateManageSelection();
        };
        updateManageSelection();
    }
    catch (error) {
        console.error('[Zero] Failed to render manage tab:', error);
        if (ticket === renderTicket)
            listEl.textContent = __xT("6IwD_cq0pbYWL_zSIvdE5w01ieey9lng-sulmSwTFnK");
    }
}
export async function handleRename(oldName) {
    if (!oldName)
        return;
    try {
        const { Popup } = await import("../../../../popup.js");
        const { getSanitizedFilename } = await import("../../../../utils.js");
        const { eventSource, event_types } = await import("/script.js");
        const newNameRaw = await Popup.show.input(__xT("H0ullQJco3ucZ0"), __xT("VntNFEJ_xDPCOn6QXCKZVtLS56r"), oldName);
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
        if (chosen.delete(oldName))
            chosen.add(newName);
        const search = document.querySelector('.pc-library-search');
        if (search)
            search.value = '';
        document.getElementById('manage-preset-list').dataset.focusName = newName;
        window.dispatchEvent(new Event('zero-presets-list-changed'));
        refreshNativePresetManager(pm);
        await Promise.all([
            renderManageTab(),
            populatePresetSelects()
        ]);
    }
    catch (e) {
        console.error('[Zero] Failed to rename preset:', oldName, e);
        toastr.error(__xT("ta6_uuDQJY42k9IX8PJNJdZdmROX-YsJ"));
    }
}
export async function handleBatchDelete(onlyNames) {
    const pm = SillyTavern.getContext().getPresetManager('openai');
    const selected = (onlyNames ?? selectedNames()).filter(name => name !== pm.getSelectedPresetName() && pm.getCompletionPresetByName(name));
    if (!selected.length)
        return globalThis.toastr?.info?.(__xT("sJqgaA6txqQd9-Lx7ruB-l1BwjH6-yd8"));
    const { Popup } = await import("../../../../popup.js");
    const question = onlyNames ? __xT("urq8Twrzcpjstz") + escapeHtml(selected[0]) + __xT("-zOW7K") : __xT("tdv_QWrY7UnCJjsfzeZ");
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
    await renderManageTab();
    if (successCount)
        await populatePresetSelects();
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
async function showAdded(pm, name) {
    window.dispatchEvent(new Event('zero-presets-list-changed'));
    PresetManager.invalidate();
    refreshNativePresetManager(pm);
    activeFilter = ALL_PRESETS;
    chosen.clear();
    const list = document.getElementById('manage-preset-list');
    list.dataset.focusName = name;
    const search = document.querySelector('.pc-library-search');
    if (search)
        search.value = '';
    await renderManageTab({ retainSelection: false });
    await populatePresetSelects();
}
export async function createBook(name, source) {
    const pm = SillyTavern.getContext().getPresetManager('openai');
    if (freeName(name, new Set(namesOf(pm).map(n => n.toLowerCase()))) !== name)
        throw Error(__xT("6ynpJKB_ajLjhkWIuhw4pB-6gn1"));
    const view = source && (await import("./migration.js?v=1.1.18")).readView(pm, source);
    const data = view ? view.draft.target : { prompts: [], prompt_order: [{ character_id: 100001, order: [] }], extensions: { regex_scripts: [] } };
    HistoryManager.record();
    await addPreset(pm, name, data);
    if (view) {
        if (!view.shared)
            StitchOrigins.copyGroups(name, view.groups);
        StitchOrigins.write(name, structuredClone(StitchOrigins.get(source)));
    }
    await showAdded(pm, name);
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
        await showAdded(pm, added[0]);
    if (!desktop()) {
        if (added.length !== files.length)
            toastr.error((files.length - added.length) + __xT("-0BQAUIDnxj9AxvOwIIGlz"));
        return;
    }
    const { overlayParent } = await import("./layers.js?v=1.1.18");
    const root = document.createElement('div');
    root.id = 'zero-library-report';
    root.className = 'zero-pc-overlay';
    root.innerHTML = `${__xT("9ML9PiqzEmhHUA2Jz2gvMEluQFmsv5MQI9-eUjjxL5gh8uTVjv-zFEVav2atcGPz3ZA8KLczC25iDllKAwe3P-CxghhAStu0T7cPeKl5yUUABstACVn1O0e1jke7kOoHQzIpBGimcT5uj0C0jOojgrK9O0A")}${added.length} / ${files.length}${__xT("zjpfktsz7uK1G6-Hs8zlJEHFhHP5jYFPGSbZfyBDF_JunHkD4IosDvESVMA95N8nKD4f9h0Azhv_rrVBMxE2i9XoV7iHzhUpQte7Fa1TsHdBUpwFL6LzhC9V6qFjPQBJFZRXLp-0PFo4_DAy31rpQEkBdWSPQc7w4uX0q-DAijlvIk_v_2iRweOgaGSQypSsAgZZOf73gj06rynKXOQGcWzQw33mlCk2nLWzNA5Za5YE9s0JSxyLrR5d6uo11moaw87Nd4XY")}`;
    root.querySelector('pre').textContent = report.join('\n');
    root.querySelector('button').onclick = () => root.remove();
    overlayParent().append(root);
}
