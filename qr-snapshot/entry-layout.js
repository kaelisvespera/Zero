// Place each group at its first member in the host prompt order.
export function buildEntryLayout(prompts, groups) {
    const sections = groups.map(group => ({ group, members: [] }));
    const ownerById = new Map();
    for (const section of sections) {
        for (const id of section.group.ids) {
            const key = String(id);
            if (!ownerById.has(key)) ownerById.set(key, section);
        }
    }
    const slots = [];
    for (const prompt of prompts) {
        const section = ownerById.get(String(prompt.identifier));
        if (!section) {
            slots.push({ prompt });
            continue;
        }
        if (!section.members.length) slots.push(section);
        section.members.push(prompt);
    }
    for (const section of sections) if (!section.members.length) slots.push(section);
    return slots;
}
