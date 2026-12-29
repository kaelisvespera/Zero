import { T as __xT } from "../../textTable.js?v=1.2.0";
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
export function viewGroups({ groups, rows, shared }) {
    if (!shared)
        return groups;
    const seen = new Set();
    for (const row of rows)
        if (row.group)
            seen.add(row.group);
    for (const group of groups)
        seen.add(group);
    return [...seen];
}
export function buildGroupedLayout(prompts, groups, collapsed = false, shared = true) {
    const rows = [];
    const loose = [];
    for (const slot of buildEntryLayout(prompts, groups)) {
        if (slot.prompt)
            loose.push(slot.prompt);
        else
            rows.push(slot);
    }
    if (!shared) {
        const byGroup = new Map(rows.map(row => [row.group, row]));
        groups.forEach((group, index) => { rows[index] = byGroup.get(group); });
    }
    if (loose.length) {
        let id = '__ungrouped';
        while (groups.some(group => group.id === id))
            id += '_';
        rows.push({ group: { id, name: __xT("NKklG9u4"), col: collapsed, virtual: true }, members: loose });
    }
    return rows;
}
