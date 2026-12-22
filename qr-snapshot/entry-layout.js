import { T as __xT } from "../textTable.js?v=1.1.15";
export function buildEntryLayout(prompts, groups) {
    const sections = groups.map(group => ({ group, members: [] }));
    const ownerById = new Map();
    for (const section of sections) {
        for (const id of section.group.ids) {
            const key = String(id);
            if (!ownerById.has(key))
                ownerById.set(key, section);
        }
    }
    const slots = [];
    for (const prompt of prompts) {
        const section = ownerById.get(String(prompt.identifier));
        if (!section) {
            slots.push({ prompt });
            continue;
        }
        if (!section.members.length)
            slots.push(section);
        section.members.push(prompt);
    }
    for (const section of sections)
        if (!section.members.length)
            slots.push(section);
    return slots;
}
export function buildGroupedLayout(prompts, groups, collapsed = false) {
    const rows = [];
    const loose = [];
    for (const slot of buildEntryLayout(prompts, groups)) {
        if (slot.prompt)
            loose.push(slot.prompt);
        else
            rows.push(slot);
    }
    if (loose.length) {
        let id = '__ungrouped';
        while (groups.some(group => group.id === id))
            id += '_';
        rows.push({ group: { id, name: __xT("NKklG9u4"), col: collapsed, virtual: true }, members: loose });
    }
    return rows;
}
