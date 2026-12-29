import { T as __xT } from "../../textTable.js?v=1.2.0";
import { escapeHtml } from "../../shared/ui/text.js?v=1.2.0";
import { migrateBoundRegexes } from "../../core/regex/scripts.js?v=1.2.0";
import { manager } from "../../platform/preset-manager.js?v=1.2.0";
import { readView } from "../../core/presets/read.js?v=1.2.0";
import { UiStateManager } from "../../core/storage/settings.js?v=1.2.0";
import { insertPrompts } from "../../core/stitch/entries.js?v=1.2.0";
import { commitView } from "../editor/commit.js?v=1.2.0";
import { overlayParent } from "../../shared/layout/layers.js?v=1.2.0";
const h = x => escapeHtml(String(x ?? ''));
export function update(items, a, b, reverse, refresh) {
    if (!a || !b || a === b)
        return toastr.info(__xT("Vn0cOo9RH4-hm62lHa5_O_1A6z1"));
    const modal = document.createElement('div');
    modal.id = 'zero-diff-update';
    modal.className = 'zero-pc-overlay';
    const [src, dest, from, to] = reverse ? [b, a, 'b', 'a'] : [a, b, 'a', 'b'];
    const candidates = items.filter(x => x[from] && x.kind !== 'same');
    const pm = manager();
    let source, target;
    try {
        source = readView(pm, src);
        target = readView(pm, dest);
    }
    catch (e) {
        return toastr.error(e.message);
    }
    const stamp = v => JSON.stringify([v.draft.target, v.groups]);
    const snapshots = [stamp(source), stamp(target)];
    const groups = new Map();
    for (const g of target.groups)
        groups.set(g.name, groups.has(g.name) ? null : g);
    const destination = x => groups.get(source.byId.get(String(x[from].identifier))?.group?.name);
    const syncRegex = UiStateManager.get().autoMigrateBoundRegex !== false;
    const available = new Set((source.draft.target.extensions?.regex_scripts || []).map(r => String(r.id || r.scriptName)));
    const blocked = x => syncRegex && x[from].bound_regex_ids?.some(id => !available.has(String(id)));
    const placement = x => {
        if (blocked(x))
            return __xT("d3TXSH19VZZ3U_T4KMX8sf5eDT-ccw8_ggG429QP_fUxutg7");
        const label = source.byId.get(String(x[from].identifier))?.group?.name;
        if (!label)
            return __xT("NKklG9u4");
        if (groups.get(label))
            return __xT("iKchGklT") + label;
        if (!groups.has(label))
            return __xT("PA563Vw9kZz") + label;
        return __xT("YXTWy7T-IwSBzi35WBaZqaTaGjZjl0");
    };
    modal.innerHTML = `${__xT("byBCGZNDIrMsUwXg7k_MsPhkZi_P8WuWlSUV2nUJC4Kn1PkAnJweCk4FNWG7j2bIWFpbps9hCPQIwkcDi36luPrptqtCj5GLJK47JKG-_Qo_viNg8tsFU0UioSh2zvVOaO4NgA5VHnXgbT21onybcvpxN1hQWJ4MIbIvdHxa8WmyZHshjjch5e1mnWhvw9aFYunuMWSJmTm38eUDyRrHM3tIjMXgU6qo")}${h(src)}${__xT("3FDGMklT")}${h(dest)}${__xT("zJFaAp4Yq0kHmc7x5RCh5rj4DlbNGdW6beSZLaZJ8jJxqrj_QQKkVF1Q0MxvHBo_hHKjItg8KycrGvpvYsIS5d3EAnpv8Dbzrr2WLnhOTm-XlNWSviwSCx0_ETXXaK1dA06z_huPBEFCKMAlQPUXjepFXfmkHGu4kST27kqD7DQ69m5R-QL37xmx5pViCNjcFGWOCDUw19MwrkyJn35QPbVVYHtyTci5BRDaLh5lz2D67COIXuVln9kBds1")}${syncRegex ? __xT("6Zm0zwHDC-Wf3sgBTwsLY0PQ") : ''}${__xT("t3wYSgWhZ8_0bfTmbf9lARVZQoYqSvrOK9mdoYpQIFGi2meHz_iCIIGZ7qSbXoUn3KrtONq4l_lPJ0yHIcTUWkbF2zxCJn9q-IXMV2dE6mwL8WfLCpIjb0FEpz34dBNhRLbWbHVo46h")}${candidates.map((x, i) => `<label class="z-pick-row"><input type="checkbox" data-i="${i}" ${blocked(x) ? 'disabled' : x[to] && x.score == null ? 'checked' : ''}>
            <b>${h(x[from].name || x[from].identifier)}</b><span>${x[to] ? h(x.changes.join(__xT("3FDRl_lT"))) : __xT("Z_TV92")}${x.score != null ? __xT("tBgubUdf5z_ys0gX3kb") : ''}${__xT("3FDRl_lT")}${h(placement(x))}</span></label>`).join('') || __xT("KogjQT9g0j4maT0sk6-SpNLVFO0")}${__xT("YtuWIuTSK3pHi_JgckaUirI5yWE8S00T7V6-TUgciohIwyFV8Zj8yyDA3nl7eLWwBhhcaSNxHvzdfdxpeV7pQPXio4umYpmtecVTCnw75BI4tC9wyNPW-4aWesI-q6wS-KpaHFkBumjDmvP_Ci-c83amr1vAhCx3mafyM-96SLugcqHH30F1MwJxgi6mnNEuFgkRMdEQTv93QoxH87anbPQ96DyhjmuWsKU4yWG_88L1Ab78aE6gaTORY7zqC4Jnmno5nfbQEemR5fcSZD0ouWbIuNldeTd3TwRF2mCEw0rMuxM7jo4xNL477nw27GsfHhNwJGlVi085x3xtBFtT89yUJ7ZbBqcDVfLhbBUZMr65j34QjEnBRtge1Jp4oaQ-iDm-qNoNJslkeCCJNWqIAz")}`;
    const find = s => modal.querySelector(s), checks = Array.from(modal.querySelectorAll('input:enabled'));
    const selected = () => checks.filter(el => el.checked).map(el => candidates[Number(el.dataset.i)]);
    const apply = find('.z-primary');
    const count = () => { const n = selected().length; apply.disabled = !n; apply.textContent = __xT("_8g82sLsnD07sz") + n + __xT("Wi0uhK"); };
    count();
    modal.onchange = count;
    let saving = false;
    find('[data-back]').onclick = () => { if (!saving)
        modal.remove(); };
    find('[data-all]').onclick = () => { const checked = selected().length < checks.length; for (const el of checks)
        el.checked = checked; count(); };
    find('[data-reverse]').onclick = () => { if (!saving) {
        modal.remove();
        update(items, a, b, !reverse, refresh);
    } };
    apply.onclick = async () => {
        if (saving)
            return;
        saving = true;
        apply.disabled = true;
        let committed = false;
        try {
            if (stamp(readView(pm, src)) !== snapshots[0] || stamp(readView(pm, dest)) !== snapshots[1])
                throw Error(__xT("fP_J_gmKjpLIoe35tASj-pDQUfrYrK"));
            target = readView(pm, dest);
            const before = structuredClone(target.draft.target);
            const seen = new Set(), bindings = new Set();
            groups.clear();
            for (const g of target.groups)
                groups.set(g.name, groups.has(g.name) ? null : g);
            for (const x of selected()) {
                const p = source.byId.get(String(x[from].identifier))?.p;
                let q = x[to] && target.byId.get(String(x[to].identifier))?.p;
                if (!p || (x[to] && !q) || seen.has(q?.identifier) || p.content !== x[from].content || q?.content !== x[to]?.content)
                    throw Error(__xT("5l5lsgQd89ZmE3ds8Cr19OJDvFCWUackRx_eECbNCXngzz"));
                const original = source.byId.get(String(p.identifier));
                const groupName = original.group?.name;
                let g = destination(x);
                if (groupName && !groups.has(groupName)) {
                    g = { id: crypto.randomUUID(), name: groupName, ids: [], col: false };
                    groups.set(groupName, g);
                    if (target.shared) {
                        const payload = target.draft.target.extensions.baibaiToolkit.presetPromptGroups;
                        payload.groups.push({ id: g.id, name: g.name, order: payload.groups.length });
                    }
                    target.groups.push(g);
                }
                if (q) {
                    seen.add(q.identifier);
                    for (const key of ['name', 'content', 'role', 'injection_position', 'injection_depth', 'injection_order', 'forbid_overrides']) {
                        if (Object.hasOwn(p, key))
                            q[key] = p[key];
                        else
                            delete q[key];
                    }
                }
                else {
                    if (p.marker || p.system_prompt)
                        throw Error(__xT("b9tPTFxn3mzXkyrG4HYAqe8JulThkOZ6HPiO5Ctt0V3wApXX"));
                    const tail = g && target.draft.order.findLast(slot => g.ids.includes(slot?.identifier ?? slot));
                    const position = tail ? { after: tail.identifier ?? tail, groupId: String(g.id) } : g ? { startGroup: String(g.id) } : 'bottom';
                    const { ids } = insertPrompts(target.draft, [p], position, target.groups, target.shared);
                    if (g && target.shared)
                        g.ids.push(ids[0]);
                    q = target.draft.target.prompts.find(r => r.identifier === ids[0]);
                    delete q.bound_regex_ids;
                }
                if (g) {
                    if (target.shared) {
                        const payload = target.draft.target.extensions.baibaiToolkit.presetPromptGroups;
                        payload.prompts ??= {};
                        payload.prompts[q.identifier] = { ...payload.prompts[q.identifier], groupId: g.id };
                    }
                    else {
                        for (const group of target.groups)
                            group.ids = group.ids.filter(id => id !== q.identifier);
                        target.groups.find(r => r.id === g.id).ids.push(q.identifier);
                    }
                }
                if (!groupName) {
                    if (target.shared) {
                        const meta = target.draft.target.extensions.baibaiToolkit.presetPromptGroups.prompts?.[q.identifier];
                        if (meta)
                            delete meta.groupId;
                    }
                    else
                        for (const group of target.groups)
                            group.ids = group.ids.filter(id => id !== q.identifier);
                }
                const on = original.slot?.enabled ?? p.enabled ?? true;
                const slot = target.draft.order.find(o => (o?.identifier ?? o) === q.identifier);
                if (typeof slot === 'object')
                    slot.enabled = on;
                if (typeof slot === 'string' || Object.hasOwn(q, 'enabled'))
                    q.enabled = on;
                if (syncRegex) {
                    const ids = p.bound_regex_ids || [];
                    if (ids.some(id => !source.draft.target.extensions?.regex_scripts?.some(r => String(r.id || r.scriptName) === String(id))))
                        throw Error(__xT("a13") + (p.name || p.identifier) + __xT("qn0iRlQ75JC4uPXXgHO5exbpCdj5ZDVhbMMTCyWmmoIYN51R0HjTngoXGAb"));
                    q.bound_regex_ids = [...ids];
                    for (const id of ids)
                        bindings.add(id);
                }
            }
            if (bindings.size)
                migrateBoundRegexes(source.draft.target, target.draft.target, [...bindings]);
            const result = await commitView(target, before);
            committed = true;
            modal.remove();
            refresh();
            if (!result.failed.length)
                toastr.success(__xT("AH8NWG1L1QCrEUOIX4c"));
        }
        catch (e) {
            if (!committed)
                toastr.error(e.message);
            else {
                console.error('[Zero] Failed to refresh comparison:', e);
                toastr.warning(__xT("yC7V_2n66MqCwT_Thsfs-H_qr87YX6Uffb2AFBrl8Y5Cd3sNsy5VEHuF7_3ZAk66jE1nBUwo41S74XLxE8B"));
            }
        }
        finally {
            if (!committed) {
                saving = false;
                count();
            }
        }
    };
    overlayParent().append(modal);
}
