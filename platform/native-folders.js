import { bucketPresets, FOLDERS_CHANGED, getPresetFolders, LOOSE_PRESETS } from "../core/presets/folders.js?v=1.2.0";
const GROUP_MARKER = 'data-zero-preset-folder';
export function installNativePresetFolders(ctx, doc = document) {
    let select;
    let scheduled = false;
    let optionOrder = new WeakMap();
    let ordinal = 0;
    const observer = new MutationObserver(schedule);
    function schedule() {
        if (scheduled)
            return;
        scheduled = true;
        queueMicrotask(() => {
            scheduled = false;
            sync();
        });
    }
    function sync() {
        const host = ctx.getPresetManager?.('openai')?.select;
        const next = host?.isConnected && host.id === 'settings_preset_openai'
            ? host : doc.getElementById('settings_preset_openai');
        if (next !== select) {
            observer.disconnect();
            select = next;
            optionOrder = new WeakMap();
            ordinal = 0;
            if (select)
                observer.observe(select, { childList: true, subtree: true, characterData: true });
        }
        if (!select || select.multiple || select.querySelector('optgroup:not([' + GROUP_MARKER + '])'))
            return;
        const data = getPresetFolders();
        const owned = [...select.querySelectorAll("optgroup[" + GROUP_MARKER + "]")];
        if (!data.members.length && !owned.length)
            return;
        const options = [...select.options];
        for (const option of options)
            if (!optionOrder.has(option))
                optionOrder.set(option, ordinal++);
        options.sort((a, b) => optionOrder.get(a) - optionOrder.get(b));
        const placeholders = options.filter(option => option.value === '');
        const actual = options.filter(option => option.value !== '');
        const byName = new Map(actual.map(option => [option.textContent, option]));
        if (actual.length !== byName.size)
            return;
        const groups = bucketPresets(actual.map(option => option.textContent), data).filter(group => group.names.length);
        const byId = new Map(owned.map(group => [group.getAttribute(GROUP_MARKER), group]));
        const selected = select.options[select.selectedIndex];
        const wasUnselected = select.selectedIndex < 0;
        const place = (parent, nodes) => {
            nodes.forEach((node, index) => {
                if (parent.children[index] !== node)
                    parent.insertBefore(node, parent.children[index] ?? null);
            });
        };
        if (groups.some(group => group.id !== LOOSE_PRESETS)) {
            const nextGroups = [];
            for (const group of groups) {
                const optgroup = byId.get(group.id) ?? doc.createElement('optgroup');
                optgroup.setAttribute(GROUP_MARKER, group.id);
                if (optgroup.label !== group.label)
                    optgroup.label = group.label;
                const members = group.names.map(name => byName.get(name));
                place(optgroup, members);
                nextGroups.push(optgroup);
            }
            place(select, [...placeholders, ...nextGroups]);
            for (const optgroup of owned)
                if (!nextGroups.includes(optgroup))
                    optgroup.remove();
        }
        else if (owned.length) {
            place(select, options);
            for (const optgroup of owned)
                optgroup.remove();
        }
        if (selected && select.options[select.selectedIndex] !== selected)
            selected.selected = true;
        else if (wasUnselected && select.selectedIndex !== -1)
            select.selectedIndex = -1;
        observer.takeRecords();
    }
    window.addEventListener(FOLDERS_CHANGED, schedule);
    window.addEventListener('zero-presets-list-changed', schedule);
    for (const type of new Set([
        ctx.event_types.APP_READY, ctx.event_types.SETTINGS_LOADED, ctx.event_types.SETTINGS_UPDATED,
        ctx.event_types.OAI_PRESET_CHANGED_AFTER, ctx.event_types.PRESET_RENAMED,
        ctx.event_types.PRESET_DELETED, ctx.event_types.OAI_PRESET_IMPORT_READY,
    ].filter(Boolean)))
        ctx.eventSource.on(type, schedule);
    schedule();
}
