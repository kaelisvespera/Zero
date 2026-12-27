import { T as __xT } from "../textTable.js?v=1.1.26";
import { readGroupPayload, presetOrderIds } from "../qr-snapshot/shared-groups.js?v=1.1.26";
export function inspectStructure(preset, local, locations) {
    const prompts = preset?.prompts, order = presetOrderIds(preset);
    if (!Array.isArray(prompts) || !Array.isArray(order))
        return null;
    const idOf = p => String((typeof p === 'object' ? p?.identifier : p) ?? '').trim();
    const seen = new Set(), ids = new Set(), groups = new Set();
    const idsBad = [], groupsBad = [], empty = [];
    for (const [index, p] of prompts.entries()) {
        const id = idOf(p);
        if (!id || ids.has(id))
            idsBad.push(id ? __xT("H06T3Xe07pj7sz") + id : __xT("z8m9_Qe07pj7sz") + (p?.name || __xT("AnUllQJc9J9Ze2")));
        if (!id)
            continue;
        ids.add(id);
        if (!p.marker && !p.system_prompt && !String(p.content ?? '').trim()) {
            empty.push(p.name || id);
            if (locations)
                locations.push({ index, id: p.identifier });
        }
    }
    for (const row of order) {
        const id = idOf(row);
        if (!ids.has(id) || seen.has(id))
            idsBad.push((seen.has(id) ? __xT("vnIS_djf2jz7sz") : __xT("U8ds-HWNCz4bt0QDnZ2")) + (id || __xT("oXONIDIr")));
        seen.add(id);
    }
    const shared = readGroupPayload(preset);
    const source = shared?.groups ?? local;
    const assigned = new Set();
    for (const g of Array.isArray(source) ? source : []) {
        const key = String(g?.id ?? '');
        if (!key || groups.has(key))
            groupsBad.push(__xT("9IBp910ggLgZE0SZnZ2") + (g?.name || key));
        groups.add(key);
        if (!shared && Array.isArray(g?.ids))
            for (const value of g.ids) {
                const id = String(value);
                if (!ids.has(id) || assigned.has(id))
                    groupsBad.push((assigned.has(id) ? __xT("H06T33a67CZ7sz") : __xT("JL4h0nAF371mhHHhnZ2")) + id);
                assigned.add(id);
            }
    }
    if (shared)
        for (const [id, row] of Object.entries(shared.prompts || {})) {
            if (row?.groupId == null || row.groupId === '')
                continue;
            if (!ids.has(id) || !groups.has(String(row.groupId)))
                groupsBad.push(__xT("9IBp9HWNCz4ZE0SZnZ2") + id);
        }
    return [[__xT("w3RiUpSd1hr"), idsBad], [__xT("0TtVZ0OCCV0"), groupsBad], [__xT("NMddD4nGsD0_Rz"), empty]];
}
