import { T as __xT } from "../../textTable.js?v=1.2.0";
export const ALL_PRESETS = '@all';
export const LOOSE_PRESETS = '@loose';
export const FOLDERS_CHANGED = 'zero-preset-folders-changed';
export const EMPTY_FOLDERS = Object.freeze({ folders: Object.freeze([]), members: Object.freeze([]) });
export function getPresetFolders() {
    const stored = SillyTavern.getContext().extensionSettings.zero?.presetFolders;
    return Array.isArray(stored?.folders) && Array.isArray(stored?.members) ? stored : EMPTY_FOLDERS;
}
export function savePresetFolders(value) {
    const ctx = SillyTavern.getContext();
    ctx.extensionSettings.zero ??= {};
    ctx.extensionSettings.zero.presetFolders = value;
    ctx.saveSettingsDebounced();
    window.dispatchEvent(new Event(FOLDERS_CHANGED));
}
export function bucketPresets(names, data = getPresetFolders()) {
    const entries = data.folders.map(folder => ({ id: folder.id, label: folder.name, names: [] }));
    const byId = new Map(entries.map(entry => [entry.id, entry]));
    const assignments = new Map(data.members);
    const loose = { id: LOOSE_PRESETS, label: entries.length ? __xT("NKklG9u4") : __xT("p3-VUHvPyhr"), names: [] };
    for (const name of names)
        (byId.get(assignments.get(name)) ?? loose).names.push(name);
    return [...entries, loose];
}
export function movePresets(data, names, destination) {
    if (destination !== LOOSE_PRESETS && !data.folders.some(folder => folder.id === destination))
        return data;
    const members = new Map(data.members);
    let changed = false;
    for (const name of names) {
        if (destination === LOOSE_PRESETS) {
            if (members.delete(name))
                changed = true;
        }
        else if (members.get(name) !== destination) {
            members.set(name, destination);
            changed = true;
        }
    }
    return changed ? { ...data, members: [...members] } : data;
}
export function removePresetFolder(data, id) {
    if (!data.folders.some(folder => folder.id === id))
        return data;
    return { folders: data.folders.filter(folder => folder.id !== id), members: data.members.filter(([, folder]) => folder !== id) };
}
export function renamePresetFolderMember(oldName, newName, fallbackId) {
    const data = getPresetFolders();
    const members = new Map(data.members);
    const folder = members.get(oldName) ?? fallbackId;
    if (!folder || oldName === newName || !data.folders.some(item => item.id === folder))
        return;
    members.delete(oldName);
    members.set(newName, folder);
    savePresetFolders({ ...data, members: [...members] });
}
export function syncPresetFolderSelect(select, names, selected, { placeholder = '', favorites = [] } = {}) {
    if (!select)
        return;
    const data = getPresetFolders();
    const groups = bucketPresets(names, data).filter(group => group.names.length);
    if (favorites.length)
        groups.push({ id: '@favorites', label: __xT("qmf5MyTHKS0JBK"), names: favorites });
    const signature = JSON.stringify([placeholder, groups]);
    if (signature !== select._zeroFolderOptions) {
        const doc = select.ownerDocument;
        const opts = doc.createDocumentFragment();
        if (placeholder)
            opts.append(new Option(placeholder, ''));
        for (const group of groups) {
            const parent = groups.length === 1 && !data.folders.length && !favorites.length && !placeholder
                ? opts : doc.createElement('optgroup');
            if (parent !== opts) {
                parent.label = group.label;
                parent.setAttribute('data-zero-preset-folder', group.id);
            }
            for (const name of group.names)
                parent.append(new Option(group.id === '@favorites' ? name.slice(1) : name, name));
            if (parent !== opts)
                opts.append(parent);
        }
        select.replaceChildren(opts);
        select._zeroFolderOptions = signature;
    }
    if (selected != null && select.value !== selected)
        select.value = selected;
}
export function bindPresetFolderLifecycle(eventSource, eventTypes) {
    const recent = new Map();
    if (eventTypes.PRESET_RENAMED_BEFORE)
        eventSource.on(eventTypes.PRESET_RENAMED_BEFORE, event => {
            if (event?.apiId !== 'openai')
                return;
            for (const [name, entry] of recent)
                if (Date.now() - entry.when > 60000)
                    recent.delete(name);
            const folder = new Map(getPresetFolders().members).get(event.oldName);
            if (folder)
                recent.set(event.oldName, { name: event.newName, folder, when: Date.now() });
        });
    for (const type of new Set([eventTypes.PRESET_RENAMED, eventTypes.PRESET_RENAMED_AFTER].filter(Boolean))) {
        eventSource.on(type, event => {
            if (event?.apiId !== 'openai' || !event.oldName || !event.newName)
                return;
            const prior = recent.get(event.oldName);
            recent.delete(event.oldName);
            renamePresetFolderMember(event.oldName, event.newName, prior?.name === event.newName && Date.now() - prior.when < 60000 ? prior.folder : undefined);
        });
    }
    for (const type of new Set([eventTypes.PRESET_DELETED, eventTypes.PRESET_DELETED_AFTER].filter(Boolean))) {
        eventSource.on(type, event => {
            if (event?.apiId !== 'openai' || !event.name)
                return;
            const current = getPresetFolders();
            const next = movePresets(current, [event.name], LOOSE_PRESETS);
            if (next !== current)
                savePresetFolders(next);
        });
    }
}
