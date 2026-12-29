import { T as __xT } from "../../textTable.js?v=1.2.0";
export const key = rule => String(rule.id || rule.scriptName);
export function indexRules(rules) {
    const ids = new Map(), names = new Map();
    function add(map, value, rule) {
        if (!value)
            return;
        const k = String(value);
        map.set(k, map.has(k) ? null : rule);
    }
    for (const rule of rules) {
        add(ids, rule.id, rule);
        add(names, rule.scriptName, rule);
    }
    return rule => {
        const byId = rule.id ? ids.get(String(rule.id)) : undefined;
        const byName = rule.scriptName ? names.get(String(rule.scriptName)) : undefined;
        if (byId === null || byName === null || (byId && byName && byId !== byName))
            return null;
        return byId || byName;
    };
}
const comparedFields = [
    'scriptName', 'findRegex', 'replaceString', 'placement', 'disabled', 'markdownOnly',
    'promptOnly', 'trimStrings', 'runOnEdit', 'substituteRegex', 'minDepth', 'maxDepth',
];
export function comparisonRows(left, right) {
    const lookup = indexRules(right), reverse = indexRules(left);
    const used = new Set(), rows = [];
    function add(a, b, conflict) {
        const changes = a && b ? comparedFields.filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k])) : [];
        const type = a && b ? 'both' : a ? 'onlyA' : 'onlyB';
        const status = conflict ? __xT("0hC9g5O3dJB") : a && b ? changes.length ? __xT("U2umz6UW") : __xT("83wYW2") : a ? __xT("dygOliiT") : __xT("dygOliMT");
        rows.push({ a, b, type, status, changes, conflict });
    }
    for (const a of left) {
        const b = lookup(a);
        const conflict = b === null || reverse(a) !== a || (!!b && reverse(b) !== a);
        if (b && !conflict)
            used.add(b);
        add(a, conflict ? undefined : b, conflict);
    }
    for (const b of right) {
        if (!used.has(b))
            add(undefined, b, reverse(b) !== undefined || lookup(b) !== b);
    }
    return rows;
}
export function bindings(preset) {
    const map = new Map();
    for (const prompt of preset.prompts || []) {
        if (!Array.isArray(prompt.bound_regex_ids))
            continue;
        for (const id of prompt.bound_regex_ids) {
            const k = String(id);
            if (!map.has(k))
                map.set(k, []);
            map.get(k).push(prompt.name || prompt.identifier);
        }
    }
    return map;
}
export function planTransfer(sourceRules, targetRules, selected, expected) {
    if (!selected.length)
        throw Error(__xT("_VQX29yzYQtmcvQZ"));
    const source = indexRules(sourceRules), target = indexRules(targetRules);
    const updates = new Map(), append = [], remap = new Map();
    for (const rule of selected) {
        const current = source(rule), old = target(rule);
        if (!current || old === null || updates.has(old))
            throw Error(__xT("BJV7TL2PNLA8VqcusP0NqnssP86dES8wegFETqtt0V2ms7g7"));
        if (JSON.stringify(current) !== JSON.stringify(rule) ||
            (expected && JSON.stringify(old) !== JSON.stringify(expected.rule))) {
            throw Error(__xT("0RRO6wTjO9OitDIX8PjgkjjL_p5vG4wi"));
        }
        if (!old) {
            append.push(rule);
            continue;
        }
        updates.set(old, rule);
        if (key(old) !== key(rule))
            remap.set(key(old), rule.id || rule.scriptName);
    }
    return {
        overwriteCount: updates.size,
        apply(draft) {
            const merged = targetRules.map(rule => updates.get(rule) || rule).concat(append);
            draft.extensions ??= {};
            draft.extensions.regex_scripts = structuredClone(merged);
            if (!remap.size)
                return;
            for (const prompt of draft.prompts || []) {
                if (Array.isArray(prompt.bound_regex_ids)) {
                    prompt.bound_regex_ids = prompt.bound_regex_ids.map(id => remap.get(String(id)) ?? id);
                }
            }
        },
    };
}
