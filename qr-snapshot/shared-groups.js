// Read the grouping format already persisted by Myriad Umbrella / BaiBai.
export function readGroupPayload(settings) {
    const value = settings?.extensions?.baibaiToolkit?.presetPromptGroups;
    return Array.isArray(value?.groups) ? value : null;
}

export function presetOrderIds(preset) {
    const orders = preset?.prompt_order;
    if (!orders || typeof orders !== 'object') return null;
    const buckets = Array.isArray(orders) ? orders : Object.values(orders);
    const global = buckets.find(bucket => String(bucket?.character_id) === '100001' && Array.isArray(bucket.order));
    return global?.order ?? buckets.find(bucket => Array.isArray(bucket?.order))?.order
        ?? (Array.isArray(orders) ? orders : orders['100001'] ?? buckets.find(Array.isArray)) ?? null;
}

export function projectGroups(payload, rawOrder, rawPrompts, collapse) {
    const byId = new Map();
    for (const row of payload.groups) {
        if (typeof row?.id !== 'string' || !row.id || byId.has(row.id)) continue;
        // Match the preset editor, including numeric order values from imported presets.
        const order = Number(row.order);
        byId.set(row.id, {
            id: row.id, name: String(row.name || '未命名分组'), ids: [],
            col: collapse?.get(row.id) ?? Boolean(row.collapsed),
            single: false, type: 'normal', enabled: row.enabled !== false,
            order: Number.isFinite(order) ? order : byId.size,
        });
    }
    const meta = payload.prompts && typeof payload.prompts === 'object' ? payload.prompts : {};
    const prompts = Array.isArray(rawPrompts) ? rawPrompts : rawPrompts && typeof rawPrompts === 'object' ? Object.values(rawPrompts) : null;
    const ids = rows => rows.map(x => typeof x === 'string' ? x : x?.identifier).filter(x => typeof x === 'string' && x);
    const valid = prompts ? new Set(ids(prompts)) : null;
    const candidates = Array.isArray(rawOrder) ? ids(rawOrder) : (prompts ? ids(prompts) : []);
    for (const id of new Set(candidates)) {
        if (valid && !valid.has(id)) continue;
        const groupId = Object.hasOwn(meta, id) ? meta[id]?.groupId : null;
        byId.get(groupId)?.ids.push(id);
    }
    return [...byId.values()].sort((a, b) => a.order - b.order);
}

export const groupBridgeKey = Symbol.for("st-myriad-umbrella:preset-groups:v1");

export function serializeGroups(groups, previous) {
    const prior = new Map(previous?.groups.map(group => [group.id, group]) ?? []);
    const assignments = new Map();
    const rows = groups.map((group, order) => {
        for (const id of group.ids) assignments.set(id, { groupId: group.id });
        return { id: group.id, name: group.name, order, collapsed: prior.get(group.id)?.collapsed ?? Boolean(group.col), enabled: group.enabled !== false };
    });
    return { groups: rows, prompts: Object.fromEntries(assignments) };
}
