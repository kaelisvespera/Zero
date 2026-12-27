import { T as __xT } from "../textTable.js?v=1.1.23";
import { presetOrderIds, readGroupPayload } from "../qr-snapshot/shared-groups.js?v=1.1.23";
const idOf = row => typeof row === 'object' ? row?.identifier : row;
export function prepareTarget(saved, manager, shared) {
    const target = structuredClone(saved);
    const live = manager?.getPromptOrderForCharacter?.(manager.activeCharacter);
    target.prompts ??= [];
    if (!Array.isArray(target.prompts))
        throw new Error(__xT("6ebvcZDT_CXCqrL7RbemOUMhYPr"));
    let order = presetOrderIds(target);
    if (live?.length) {
        const id = manager.activeCharacter?.id ?? 100001;
        const buckets = target.prompt_order;
        if (Array.isArray(buckets) && buckets.some(row => Array.isArray(row?.order))) {
            let current = buckets.find(row => String(row?.character_id) === String(id));
            if (!current) {
                current = { character_id: id };
                buckets.push(current);
            }
            order = structuredClone(live);
            current.order = order;
        }
        else if (!buckets || (Array.isArray(buckets) && !buckets.length)) {
            order = structuredClone(live);
            target.prompt_order = [{ character_id: id, order }];
        }
        else {
            if (!Array.isArray(order))
                throw new Error(__xT("6ebvcZDT_CXCqrL72DUU9UMhYPr"));
            order.splice(0, order.length, ...structuredClone(live));
        }
        const definitions = new Map(target.prompts.map(p => [p.identifier, p]));
        for (const p of manager.serviceSettings?.prompts ?? []) {
            if (p?.identifier)
                definitions.set(p.identifier, { ...definitions.get(p.identifier), ...structuredClone(p) });
        }
        target.prompts = [...definitions.values()];
    }
    if (shared) {
        target.extensions ??= {};
        target.extensions.baibaiToolkit ??= {};
        target.extensions.baibaiToolkit.presetPromptGroups = structuredClone(shared);
    }
    if (!target.prompt_order || (Array.isArray(target.prompt_order) && !target.prompt_order.length)) {
        order = target.prompts.map(p => ({ identifier: p.identifier, enabled: p.enabled !== false }));
        target.prompt_order = [{ character_id: 100001, order }];
    }
    return { target, order };
}
export function insertPrompts({ target, order }, items, position, groups, useShared = true, enabledStates) {
    if (!Array.isArray(order))
        throw new Error(__xT("6ebvcZDT_CXCqrL72DUU9UMhYPr"));
    let index = position === 'top' ? 0 : order.length;
    let group;
    if (position?.edge) {
        index = position.edge === 'top' ? 0 : order.length;
    }
    else if (position?.afterGroup != null) {
        const members = new Set(groups.find(g => String(g.id) === position.afterGroup)?.ids.map(String));
        const last = order.findLastIndex(row => members.has(String(idOf(row))));
        if (last < 0)
            throw Error(__xT("wO1OBOmKjpLIoe35tASj-pDQ7kynK2"));
        index = last + 1;
    }
    else if (position?.startLoose) {
        const grouped = new Set(groups.flatMap(g => g.ids.map(String)));
        const first = order.findIndex(x => !grouped.has(String(idOf(x))));
        index = first < 0 ? order.length : first;
    }
    else if (position?.startGroup != null) {
        group = groups.find(g => String(g.id) === position.startGroup);
        if (!group)
            throw new Error(__xT("feCCrsqvWIaXtFdTDTc-_fRPbvLGLE-cLMb"));
        const members = new Set(group.ids.map(String));
        const first = order.findIndex(x => members.has(String(idOf(x))));
        index = first < 0 ? order.length : first;
    }
    else if (position !== 'top' && position !== 'bottom') {
        const anchor = position?.before ?? position?.after ?? position;
        const found = order.findIndex(row => String(idOf(row)) === String(anchor));
        if (found < 0 || !target.prompts.some(p => String(p.identifier) === String(anchor))) {
            throw new Error(__xT("ybkcwj1kKHivFaxQBMUBgBSnihtvQQNrXHNpUJIzvVFFnpHm"));
        }
        index = found + (position?.before != null ? 0 : 1);
        group = groups.find(g => g.ids.some(id => String(id) === String(anchor)));
        if (position?.groupId != null && position.groupId !== String(group?.id ?? '')) {
            throw new Error(__xT("feCCrsqvWIaXtFdTDTc-_fRPbvLGLE-cLMb"));
        }
    }
    const clones = items.map(item => ({
        ...structuredClone(item),
        identifier: 'system_prompt_zero_' + crypto.getRandomValues(new Uint32Array(4)).join('_'),
    }));
    if (enabledStates)
        clones.forEach((p, i) => p.enabled = !!enabledStates[i]);
    const ids = clones.map(p => p.identifier);
    target.prompts.push(...clones);
    const strings = typeof order[0] === 'string';
    order.splice(index, 0, ...ids.map((identifier, i) => strings ? identifier : { identifier, enabled: !!enabledStates?.[i] }));
    const payload = useShared && readGroupPayload(target);
    if (payload && group) {
        payload.prompts ??= {};
        const groupId = payload.groups.find(g => String(g?.id) === String(group.id))?.id ?? group.id;
        for (const id of ids)
            payload.prompts[id] = { groupId };
    }
    return { ids, group };
}
export function stitchOutsideGroups(position) {
    return !position?.startLoose && (position?.groupId !== '' || !!position.edge || position.afterGroup != null);
}
export function inheritStitchGroups(selections, { local, payload, keepPartial, position }) {
    const buckets = payload ? payload.groups : local;
    const newLocal = [];
    const byName = new Map();
    let order = buckets.length;
    for (const g of buckets) {
        if (g?.id == null)
            continue;
        byName.set(g.name, byName.has(g.name) ? null : g);
        if (payload && Number.isFinite(+g.order))
            order = Math.max(order, +g.order + 1);
    }
    let changed = false;
    const nextSuffix = new Map();
    for (const [source, { selected, copies }] of selections) {
        const complete = source.ids.every(id => selected.has(String(id)));
        if (!complete && !keepPartial)
            continue;
        const name = source.name;
        let dest = byName.get(name);
        if (!dest) {
            let label = name, n = nextSuffix.get(name) ?? 2;
            while (byName.has(label))
                label = name + ' (' + n++ + ')';
            nextSuffix.set(name, n);
            const id = copies[0] + '_group';
            dest = payload ? { id, name: label, order: order++, collapsed: false, enabled: true }
                : { id, name: label, ids: [], col: false };
            if (!payload && complete) {
                if (source.single != null)
                    dest.single = source.single;
                if (source.type != null)
                    dest.type = source.type;
                newLocal.push(dest);
            }
            else {
                buckets.push(dest);
            }
        }
        byName.set(dest.name, null);
        if (payload) {
            payload.prompts ??= {};
            for (const id of copies)
                payload.prompts[id] = { groupId: dest.id };
        }
        else {
            dest.ids.push(...copies);
        }
        changed = true;
    }
    if (newLocal.length) {
        let at = local.length;
        if (position === 'top' || position?.edge === 'top')
            at = 0;
        else if (position?.afterGroup != null)
            at = local.findIndex(g => String(g.id) === position.afterGroup) + 1;
        local.splice(at, 0, ...newLocal);
    }
    return changed;
}
