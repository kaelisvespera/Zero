import { ALL_PRESETS, LOOSE_PRESETS, bucketPresets, getPresetFolders, movePresets, removePresetFolder, renamePresetFolderMember, savePresetFolders } from './preset-folders.js';
import { PresetManager, HistoryManager } from '../qr-snapshot/state.js';
import { escapeHtml, refreshNativePresetManager } from './utils.js';
import { populatePresetSelects, getPresetsList } from './main.js';

let activeFilter = ALL_PRESETS;
let renderTicket = 0;

function selectedNames() {
    return [...document.querySelectorAll('#manage-preset-list input[data-manage-preset]:checked')]
        .map(input => input.closest('.manage-preset-row').dataset.name);
}

export function updateManageSelection() {
    const checked = selectedNames();
    const inputs = document.querySelectorAll('#manage-preset-list input[data-manage-preset]');
    const all = document.getElementById('manage-select-all');
    all.checked = inputs.length > 0 && checked.length === inputs.length;
    all.indeterminate = checked.length > 0 && checked.length < inputs.length;
    all.disabled = !inputs.length;
    const active = PresetManager.listNamesSync().active;
    const deletable = checked.filter(name => name !== active).length;
    const deleteBtn = document.getElementById('manage-delete');
    deleteBtn.disabled = !deletable;
    deleteBtn.title = '只删除勾选且未使用的预设';
    const bar = document.getElementById('manage-folder-move-bar');
    bar.hidden = !checked.length;
    if (!checked.length) setMoveForm(false);
    document.getElementById('manage-folder-count').textContent = '已选 ' + checked.length + ' 套';
}

function setMoveForm(open) {
    const form = document.getElementById('manage-folder-move-form');
    const trigger = document.getElementById('manage-folder-open-move');
    form.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
}

export function initManageFolders() {
    const panel = document.getElementById('zero-tab-manage');
    if (!panel || panel._zeroPresetFoldersBound) return;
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
        q("#manage-folder-form-title").textContent = folder ? "管理此组" : "新建分组";
        q("#manage-folder-save").textContent = folder ? "保存名称" : "创建分组";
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
        void renderManageTab({ retainSelection: false });
    });
    panel.addEventListener('change', event => {
        if (event.target.matches('input[data-manage-preset]')) updateManageSelection();
        if (event.target === destination) q('#manage-folder-move').disabled = !destination.value;
    });
    q("#manage-folder-open-move").addEventListener("click", () => setMoveForm(q("#manage-folder-move-form").hidden));
    q("#manage-folder-cancel-move").addEventListener("click", () => { setMoveForm(false); q("#manage-folder-open-move").focus(); });
    q("#manage-folder-open-new").addEventListener("click", () => openForm(null));
    q("#manage-folder-open-edit").addEventListener("click", () => {
        const selected = getPresetFolders().folders.find(folder => folder.id === activeFilter);
        if (selected) openForm(selected);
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
        if (rename && !target) return;
        if (!name) { input.focus(); return globalThis.toastr?.warning?.('请填写分组名称'); }
        if (['全部预设','未分组','我的预设','我的收藏夹'].includes(name) || data.folders.some(folder => folder.name === name && folder.id !== target?.id)) {
            return globalThis.toastr?.warning?.('这个分组名已被使用');
        }
        const id = target?.id ?? crypto.randomUUID();
        closeForm();
        await write({ ...data, folders: target ? data.folders.map(folder => folder.id === id ? { id, name } : folder) : [...data.folders, { id, name }] }, target ? '已修改分组名称' : '已新建分组');
    }
    q('#manage-folder-remove').addEventListener('click', async () => {
        const data = getPresetFolders();
        const next = removePresetFolder(data, editId);
        if (next === data) return;
        activeFilter = ALL_PRESETS;
        closeForm();
        await write(next, '已移除分组，预设保留在未分组');
    });
    q('#manage-folder-move').addEventListener('click', async () => {
        const chosen = destination.value;
        if (!chosen) return;
        const names = new Set((await getPresetsList()).names);
        const data = getPresetFolders();
        const next = movePresets(data, selectedNames().filter(name => names.has(name)), chosen);
        if (next !== data) {
            panel.querySelectorAll('input[data-manage-preset]:checked').forEach(input => { input.checked = false; });
            await write(next, chosen === LOOSE_PRESETS ? '已移出分组' : '已移动所选预设');
        }
    });
}

export async function renderManageTab({ retainSelection = true } = {}) {
    const listEl = document.getElementById('manage-preset-list');
    if (!listEl) return;
    const ticket = ++renderTicket;
    const priorSelection = new Set(retainSelection ? selectedNames() : []);
    try {
        const { active, names } = await getPresetsList();
        if (ticket !== renderTicket || !listEl.isConnected) return;
        const data = getPresetFolders();
        const groups = bucketPresets(names, data);
        const filter = document.getElementById('manage-folder-filter');
        const destination = document.getElementById('manage-folder-destination');
        filter.replaceChildren(new Option('全部预设', ALL_PRESETS), ...data.folders.map(folder => new Option(folder.name, folder.id)), new Option('未分组', LOOSE_PRESETS));
        if (![ALL_PRESETS, LOOSE_PRESETS].includes(activeFilter) && !data.folders.some(folder => folder.id === activeFilter)) activeFilter = ALL_PRESETS;
        filter.value = activeFilter;
        destination.replaceChildren(new Option('移到分组…', ''), ...data.folders.map(folder => new Option(folder.name, folder.id)), new Option('移出当前分组', LOOSE_PRESETS));
        document.getElementById('manage-folder-move').disabled = true;
        const currentFolder = data.folders.find(folder => folder.id === activeFilter);
        document.getElementById("manage-folder-context").hidden = !currentFolder;
        document.getElementById("manage-folder-context-name").textContent = currentFolder?.name ?? "";
        document.getElementById("manage-folder-open-move").disabled = !data.folders.length;
        const displayed = activeFilter === ALL_PRESETS ? groups : groups.filter(group => group.id === activeFilter);
        const rows = [];
        for (const group of displayed) {
            if (!group.names.length) continue;
            if (activeFilter === ALL_PRESETS && data.folders.length) rows.push('<h3 class="zero-folder-heading">' + escapeHtml(group.label) + '</h3>');
            for (const name of group.names) {
                const safe = escapeHtml(name);
                rows.push('<div class="manage-preset-row interactable" data-name="' + safe + '" style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:rgba(255,255,255,.03);border-radius:8px;font-size:13px">'
                    + '<input type="checkbox" data-manage-preset class="interactable" aria-label="选择 ' + safe + '"' + (priorSelection.has(name) ? ' checked' : '') + '>'
                    + '<span class="manage-preset-name" title="' + safe + '">' + safe + '</span>'
                    + (name === active ? '<small style="color:var(--SmartThemeQuoteColor);white-space:nowrap">使用中</small>' : '')
                    + '<button type="button" class="manage-preset-rename interactable zero-icon-btn" aria-label="重命名 ' + safe + '" title="重命名"><i class="fa-solid fa-pen-to-square" aria-hidden="true"></i></button></div>');
            }
        }
        listEl.innerHTML = rows.join('') || '<p class="zero-folder-empty">' + (names.length ? '此分组还没有预设。可切到「全部预设」，勾选后移入。' : '还没有预设，可用「批量导入」添加。') + '</p>';
        listEl.onclick = event => {
            const row = event.target.closest('.manage-preset-row');
            if (!row) return;
            if (event.target.closest('.manage-preset-rename')) return void handleRename(row.dataset.name);
            if (event.target.matches('input')) return;
            const box = row.querySelector('input');
            box.checked = !box.checked;
            updateManageSelection();
        };
        updateManageSelection();
    } catch (error) {
        console.error('[Zero] Failed to render manage tab:', error);
        if (ticket === renderTicket) listEl.textContent = '预设列表加载失败，请关闭后重开。';
    }
}

export async function handleRename(oldName) {
    if (!oldName) return;

    try {
        const { Popup } = await import('../../../../popup.js');
        const { getSanitizedFilename } = await import('../../../../utils.js');
        const { eventSource, event_types } = await import('/script.js');

        const newNameRaw = await Popup.show.input('重命名预设', '请输入新的预设名称：', oldName);
        if (newNameRaw === null) return; // User cancelled

        const newName = await getSanitizedFilename(newNameRaw.trim());
        if (!newName || newName === oldName) return;

        HistoryManager.record();
        const pm = SillyTavern.getContext().getPresetManager('openai');
        if (!pm) {
            toastr.error('未找到预设管理器');
            return;
        }

        const { preset_names, presets } = pm.getPresetList();
        const isKeyed = pm.isKeyedApi();
        const exists = isKeyed ? preset_names.includes(newName) : Object.keys(preset_names).includes(newName);
        if (exists) {
            toastr.error('该预设名称已存在');
            return;
        }

        const activeName = pm.getSelectedPresetName();
        const isEditingActive = (oldName === activeName);

        // 1. Retrieve the complete preset settings object synchronously from memory and merge extensions
        const presetObj = pm.getCompletionPresetByName(oldName);
        if (!presetObj) {
            toastr.error('未找到源预设数据');
            return;
        }
        const extensions = pm.readPresetExtensionField({ name: oldName, path: '' });
        if (extensions) {
            presetObj.extensions = extensions;
        }

        // 2. Perform native rename operations (emits events & preserves ST extensions)
        await eventSource.emit(event_types.PRESET_RENAMED_BEFORE, { apiId: 'openai', oldName, newName });

        // Save preset with skipUpdate: true to prevent auto-selecting and triggering change events
        await pm.savePreset(newName, presetObj, { skipUpdate: true });

        // Helper to manually add/update the new preset in native memory and dropdown lists silently
        const updateListManually = () => {
            presets.push(presetObj);
            const value = presets.length - 1;
            if (isKeyed) {
                preset_names.push(newName);
                $(pm.select).append($('<option></option>', { value: newName, text: newName }));
            } else {
                preset_names[newName] = value;
                $(pm.select).append($('<option></option>', { value: value, text: newName }));
            }
        };

        if (isEditingActive) {
            // Case 1: Renaming the currently active preset
            // First add the new preset to UI
            updateListManually();
            // Switch selection to the new preset (triggers a single change event)
            const activeVal = pm.findPreset(newName);
            if (activeVal !== undefined && activeVal !== null) {
                pm.selectPreset(activeVal);
            }
            // Delete the old preset (since it's no longer active, no additional switches occur)
            await pm.deletePreset(oldName);
        } else {
            // Case 2: Renaming an inactive preset
            // Delete the old preset first
            await pm.deletePreset(oldName);
            // Add the new preset to UI silently (no selection switch occurs)
            updateListManually();
        }

        await eventSource.emit(event_types.PRESET_RENAMED, { apiId: 'openai', oldName, newName });

        // 3. Rename Zero's internal settings (groups, hidden items, linkages, snapshots)
        PresetManager.renameSettings(oldName, newName);
        renamePresetFolderMember(oldName, newName);

        window.dispatchEvent(new Event('zero-presets-list-changed')); // 通知缓存失效
        refreshNativePresetManager(pm);
        
        await Promise.all([
            renderManageTab(),
            populatePresetSelects()
        ]);

    } catch (e) {
        console.error('[Zero] Failed to rename preset:', oldName, e);
        toastr.error('重命名失败，请检查控制台');
    }
}

export async function handleBatchDelete() {
    const pm = SillyTavern.getContext().getPresetManager('openai');
    const selected = selectedNames().filter(name => name !== pm.getSelectedPresetName() && pm.getCompletionPresetByName(name));
    if (!selected.length) return globalThis.toastr?.info?.("勾选未使用的预设才能删除");
    const { Popup } = await import('../../../../popup.js');
    if (!await Popup.show.confirm("删除所选预设？", "将删除 " + selected.length + " 套预设，当前使用的预设不会删除。")) return;
    HistoryManager.record();
    let successCount = 0;
    let failCount = 0;
    const removed = [];

    for (const name of selected) {
        try {
            if (name === pm.getSelectedPresetName() || !pm.getCompletionPresetByName(name)) continue;
            if (await pm.deletePreset(name) === false) { failCount++; continue; }
            removed.push(name);
            successCount++;
        } catch (e) {
            console.error('[Zero] Failed to delete preset:', name, e);
            failCount++;
        }
    }

    if (successCount > 0) {
        const current = getPresetFolders();
        const next = movePresets(current, removed, LOOSE_PRESETS);
        if (next !== current) savePresetFolders(next);
        window.dispatchEvent(new Event('zero-presets-list-changed')); // 通知缓存失效
        if (pm && pm.select) {
            for (const name of removed) {
                $(pm.select).find('option').filter(function() {
                    return $(this).text().trim() === name;
                }).remove();
            }
        }
        refreshNativePresetManager(pm);
    }
    if (failCount > 0) toastr.error(`${failCount} 个预设删除失败`);

    await renderManageTab();
    if (successCount) await populatePresetSelects();
}

export async function handleBatchImport(files) {
    HistoryManager.record();
    let successCount = 0;
    let failCount = 0;
    const pm = SillyTavern.getContext().getPresetManager('openai');
    const importedNames = [];

    for (const file of files) {
        try {
            const text = await file.text();
            const presetData = JSON.parse(text);
            
            let name = file.name.replace(/\.[^/.]+$/, "");
            
            await pm.savePreset(name, presetData, { skipUpdate: true });
            importedNames.push({ name, data: presetData });
            successCount++;
        } catch (e) {
            console.error('[Zero] Failed to import file:', file.name, e);
            failCount++;
        }
    }

    if (successCount > 0) {
        window.dispatchEvent(new Event('zero-presets-list-changed')); // 通知缓存失效
        
        if (pm) {
            const { presets, preset_names } = pm.getPresetList();
            const isKeyed = pm.isKeyedApi();
            
            for (const item of importedNames) {
                const { name, data } = item;
                const exists = isKeyed ? preset_names.includes(name) : Object.keys(preset_names).includes(name);
                
                if (exists) {
                    const idx = isKeyed ? preset_names.indexOf(name) : preset_names[name];
                    presets[idx] = data;
                } else {
                    presets.push(data);
                    const newIdx = presets.length - 1;
                    if (isKeyed) {
                        preset_names.push(name);
                        $(pm.select).append($('<option></option>', { value: name, text: name }));
                    } else {
                        preset_names[name] = newIdx;
                        $(pm.select).append($('<option></option>', { value: newIdx, text: name }));
                    }
                }
            }
            refreshNativePresetManager(pm);
        }
    }
    if (failCount > 0) toastr.error(`${failCount} 个文件导入失败`);

    await renderManageTab();
    await populatePresetSelects();
}
