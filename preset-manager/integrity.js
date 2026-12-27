import { T as __xT } from "../textTable.js?v=1.1.24";
import { readGroupPayload, presetOrderIds } from "../qr-snapshot/shared-groups.js?v=1.1.24";
import { glyph } from "./catalog.js?v=1.1.24";
import { escapeHtml } from "./utils.js?v=1.1.24";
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
            if (locations && locations.length < 20)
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
export function showHealth(host, name) {
    const ctx = SillyTavern.getContext();
    const raw = ctx.getPresetManager('openai')?.getCompletionPresetByName(name);
    const locations = [];
    const checks = inspectStructure(raw, ctx.extensionSettings.zero?.groups?.[name], locations);
    const paper = host.querySelector('.zc-health');
    if (!paper)
        return;
    paper.onclick = null;
    if (!checks) {
        paper.textContent = __xT("GFmscVsp64HGhSkYXLiyd2");
        return;
    }
    const blank = checks[2][1];
    const shield = glyph('M12 3 4 6v6c0 4 3 7 8 9 5-2 8-5 8-9V6z M8 12l3 3 5-6');
    const pending = checks.reduce((n, [, issues]) => n + issues.length, 0);
    paper.innerHTML = __xT("EsVBpkGTZvpOHQbnCx0rLte7E6ea1Yojq8Htdpf5ks7lSiRUqXm-HCrMFOA82Sr_12j3a3oEr24JjAFILQ2nNb9vmxW") + (pending ? pending + __xT("uwoibfY6yxzhez") : __xT("Y6s_T37_1b1")) + '</b>' +
        checks.sort((a, b) => b[1].length - a[1].length).map(([label, issues]) => {
            const content = shield + '<span>' + label + '</span><small>' + (issues.length ? issues.length + __xT("uwoibfY6iD6lT0") : __xT("2idJ-DfB")) + '</small>';
            if (!issues.length)
                return '<div>' + content + '</div>';
            const rows = issues.slice(0, 20).map((value, i) => {
                const label = escapeHtml(String(value));
                return issues === blank ? '<button type="button" data-locate="' + i + '">' + label + __xT("23anmPuIpz26NA-X71JOlBRbJ1gxjz") : label;
            });
            return '<details><summary>' + content + '</summary><p>' + rows.join(issues === blank ? '' : __xT("hr3")) +
                (issues.length > 20 ? __xT("3FxxfSlT") + issues.length + __xT("Wi0UJ2") : '') + '</p></details>';
        }).join('');
    if (locations.length)
        paper.onclick = e => {
            const button = e.target.closest('button[data-locate]');
            if (!button)
                return;
            const location = locations[Number(button.dataset.locate)];
            const preset = ctx.getPresetManager('openai')?.getCompletionPresetByName(name);
            const prompt = preset?.prompts?.[location.index];
            if (!prompt || prompt.identifier !== location.id) {
                showHealth(host, name);
                return;
            }
            const report = paper.closest('details.zc-report');
            if (report)
                report.open = false;
            window.dispatchEvent(new CustomEvent('zero-open-editor', { detail: {
                    presetName: name, itemName: prompt.name || location.id, identifier: location.id, itemIndex: location.index
                } }));
        };
}
