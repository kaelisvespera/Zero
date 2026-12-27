import { T as __xT } from "../textTable.js?v=1.1.25";
import { GroupManager, HistoryManager, PresetManager, getOpenai } from "../qr-snapshot/state.js?v=1.1.25";
import { groupComparison } from "./result-groups.js?v=1.1.25";
import { textDiff } from "./text-diff.js?v=1.1.25";
import { icon } from "./workbench.js?v=1.1.25";
import { presetOrderIds } from "../qr-snapshot/shared-groups.js?v=1.1.25";
import { readView } from "./migration.js?v=1.1.25";
import { insertPrompts } from "./stitch-data.js?v=1.1.25";
import { escapeHtml, migrateBoundRegexes, savePresetWithoutRegexToast } from "./utils.js?v=1.1.25";
import { overlayParent } from "./layers.js?v=1.1.25";
const h = x => escapeHtml(String(x ?? ''));
const manager = () => SillyTavern.getContext().getPresetManager('openai');
const busy = new Set();
export async function commitView(view, before, itemName) {
    const pm = manager(), { name, groups, shared, draft: { target } } = view;
    if (busy.has(name))
        throw Error(__xT("euAGoJSObVMJdXgYRnQm2K"));
    busy.add(name);
    try {
        const existing = pm.getCompletionPresetByName(name);
        await savePresetWithoutRegexToast(pm, name, target, { skipUpdate: true });
        const prior = before.extensions?.baibaiToolkit?.presetPromptGroups?.prompts || {};
        const next = target.extensions?.baibaiToolkit?.presetPromptGroups?.prompts || {};
        const inserted = shared ? [...new Set([...Object.keys(prior), ...Object.keys(next)])].filter(id => JSON.stringify(prior[id]) !== JSON.stringify(next[id])) : [];
        const prevGroups = before.extensions?.baibaiToolkit?.presetPromptGroups?.groups;
        const nextGroups = target.extensions?.baibaiToolkit?.presetPromptGroups?.groups;
        const groupChange = shared && JSON.stringify(prevGroups) !== JSON.stringify(nextGroups)
            ? [JSON.stringify(prevGroups), JSON.stringify(nextGroups)] : null;
        HistoryManager.record({ name, inserted, groupChange }, before);
        Object.assign(existing, target);
        if (!shared && !GroupManager.isReadOnly(name) && JSON.stringify(groups) !== JSON.stringify(GroupManager.get(name)))
            GroupManager._save(name, groups);
        if (pm.getSelectedPresetName() === name) {
            if (pm.updateList) {
                pm.updateList(name, target);
                await (await getOpenai())?.getPresetApplicationPromise?.();
            }
            else
                await pm.loadPreset?.(name);
            PresetManager.invalidate();
        }
        window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName: name, itemName } }));
    }
    finally {
        busy.delete(name);
    }
}
function update(items, a, b, reverse, refresh) {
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
    const syncRegex = $('#contrast-auto-migrate-regex-toggle').prop('checked');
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
    const count = () => { apply.disabled = !selected().length; apply.textContent = __xT("_8g82sLsnD07sz") + selected().length + __xT("Wi0uhK"); };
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
            await commitView(target, before);
            modal.remove();
            toastr.success(__xT("AH8NWG1L1QCrEUOIX4c"));
            refresh();
        }
        catch (e) {
            toastr.error(e.message);
        }
        finally {
            saving = false;
            count();
        }
    };
    overlayParent().append(modal);
}
export function prepareDiff(items, a, b, hasDiff) {
    const map = n => new Map(GroupManager.get(n).flatMap(g => g.ids.map(id => [String(id), g.name])));
    const A = map(a), B = map(b);
    const meta = name => {
        const preset = name && manager().getCompletionPresetByName(name);
        const enabled = new Map((preset ? presetOrderIds(preset) || [] : []).map(o => [o?.identifier ?? o, o?.enabled]));
        const rules = new Map((preset?.extensions?.regex_scripts || []).map(r => [String(r.id || r.scriptName), r.scriptName]));
        return { enabled, binding: p => JSON.stringify((p.bound_regex_ids || []).map(k => rules.get(String(k)) ?? __xT("Ke148klT") + k).sort()) };
    };
    const ma = meta(a), mb = meta(b);
    for (const x of items) {
        x.left = A.get(String(x.idA)) || __xT("NKklG9u4");
        x.right = B.get(String(x.idB)) || __xT("NKklG9u4");
        x.changes = [];
        if (!x.a || !x.b) {
            x.kind = x.type;
            continue;
        }
        if (x.a.name !== x.b.name)
            x.changes.push(__xT("skSvW2"));
        if (x.left !== x.right)
            x.changes.push(__xT("8bNetz"));
        x.moved = !!x.changes.length;
        if (x.a.content !== x.b.content)
            x.changes.push(__xT("BSM2h0"));
        if (ma.binding(x.a) !== mb.binding(x.b))
            x.changes.push(__xT("k_GT_ep5Jfj"));
        if ((ma.enabled.get(x.idA) ?? x.a.enabled ?? true) !== (mb.enabled.get(x.idB) ?? x.b.enabled ?? true))
            x.changes.push(__xT("Eaw_U8gaIqz"));
        if (hasDiff({ ...x.a, name: x.b.name, content: x.b.content }, x.b))
            x.changes.push(__xT("TFQzp2"));
        x.kind = x.changes.length ? 'changed' : 'same';
    }
}
function clip(text, n) {
    if (text.length <= n)
        return text;
    return text.slice(0, /[\uDC00-\uDFFF]/.test(text[n]) ? n - 1 : n);
}
export function previews(x, compact = false) {
    const a = String(x.a?.content ?? ''), b = String(x.b?.content ?? '');
    const limit = compact ? 86 : 240;
    const plain = s => h(clip(s, limit)) + (s.length > limit ? __xT("HP3") : '');
    if (!x.a || !x.b || a === b)
        return { A: plain(a), B: plain(b) };
    let first = 0;
    while (first < a.length && a[first] === b[first])
        first++;
    let start = Math.max(0, first - (compact ? 12 : 60));
    if (start && /[\uDC00-\uDFFF]/.test(a[start]))
        start--;
    const parts = textDiff(a.slice(start, start + 300), b.slice(start, start + 300), 2048);
    function side(text, key) {
        let html = start ? __xT("HP3") : '', remaining = limit;
        for (const part of parts) {
            if (!part[key])
                continue;
            const s = clip(part[key], remaining);
            if (!s)
                break;
            html += part.same ? h(s) : `<mark class="wb-${key.toUpperCase()}">${h(s)}</mark>`;
            remaining -= s.length;
            if (!remaining || s.length < part[key].length)
                break;
        }
        return html + (text.length > start + limit ? __xT("HP3") : '');
    }
    return { A: side(a, 'a'), B: side(b, 'b') };
}
function diffCells(x) {
    const preview = previews(x);
    const cell = (p, group, side) => p ? `<div class="pc-side"><div><b>${h(p.name || p.identifier)}</b> <small>${h(group)}</small>
        <button class="pc-edit-side" data-side="${side}${__xT("f8ojiQs_P51ORd85vpbYXgQqiaGFAFmx")}${side}">${icon('edit')}</button></div><p>${preview[side]}</p></div>` : __xT("I-SC2bfwluEVGX_dWW_lI_d7iqpXhQFruwfIepyIT_UiK_-fMJNN8VrAcj5QHfRzLb1ZRhELVwkE3tHZeZpBCFdBDcrfrFGsnv0Bjy-o935ztj_1pb4HmV6LQ60");
    const how = x.moved ? x.changes.filter(t => [__xT("skSvW2"), __xT("8bNetz")].includes(t)).join(__xT("hr3")) :
        x.type === 'manual' ? __xT("yS9nVz") : x.score != null ? __xT("yOQdASlT") + Math.round(x.score * 100) + '%' : !x.a || !x.b ? __xT("NKkBGegF") : x.idA === x.idB ? __xT("ph8KVK") : x.how || __xT("-NgvW2");
    const state = { changed: __xT("2i5mAbto"), same: __xT("83wYW2"), onlyA: __xT("dygOliiT"), onlyB: __xT("dygOliMT") }[x.kind];
    return `${cell(x.a, x.left, 'A')}<div class="wb-middle">
        <label title="${h(x.changes.join(__xT("3FDRl_lT")))}"><input type="checkbox"><b class="${x.kind}">${state}</b></label>
        <div>${x.b && x.kind !== 'same' ? __xT("I-SZ2SVwlR9dGXSdWx3NI3O7lvhxhkErXVfPe0tI2kU4KKlf89l381bAZWLxHfFzBh1GRpyLrwAF390E6EgR871GyB7qapU4_HCzMuqSxiaftIV1Ob49mWTLQ60") : ''}${__xT("tXb5dJIhk7zauwOzk2JRk03_BR_h6PXTZ7hbyt_hXVMHNsBtk3ePhzf2UyKc9TEKJ_fZBMcKzzryTEYHqQ_7ekQ-p3GjgikEWJhbMw7AgTY-H413LwNJCmfEQ_lGpm9-W46rH7kS")}${icon('diff')}</button>
        ${x.a && x.kind !== 'same' ? __xT("I-SZ2SVwlR9dGXSdWx3NI3O7lvhxhkErXVfPe0tI2kU4KKlf89ll81bAZWLxHfFzBh1GRpyLrwAF390E6EgR871Gyx7qapU4_PCzMuqSxiaftIV1Ob49mWTLQ60") : ''}</div>
        ${x.type === 'manual' ? `<button class="unlink-trigger" data-ida="${h(x.idA)}${__xT("P_j7ZHaUB1S1XwtExkeQadUnPtBehYWqEBQCYNS9vbmx6EiSoHvxJ9ZZE6mB8SFUzAhrIFGPblrsFingsrtJSz")}` : `<small>${h(how)}</small>`}
        </div>${cell(x.b, x.right, 'B')}`;
}
export function renderDiffRows(items) {
    const large = items.length > 60 && typeof IntersectionObserver !== 'undefined';
    return items.map((x, i) => {
        const normal = (p, g) => !p || String(p.name || p.identifier).length + (g || '').length <= 32;
        const lazy = large && normal(x.a, x.left) && normal(x.b, x.right);
        const brief = p => !p || !/[\r\n]/.test(p.content) && String(p.content || '').length <= 16;
        const cls = lazy ? ' wb-windowed' + (brief(x.a) && brief(x.b) ? ' wb-brief' : '') : '';
        return `<div class="contrast-row interactable wb-diff-row${cls}" data-index="${i}" data-type="${x.type}" data-kind="${x.kind}">${lazy ? '' : diffCells(x)}</div>`;
    }).join('') + __xT("cAmqSz75NpYHC7TB8_jyZkF7gQ8mMRPRDHVr3Rd4LO_qUq9qbo-YvPJAIkN-UAg0oBuy-cc13_Og7TKdBKZARTDj5LtkS2AMQYZOd_f_WgGHYSiKpeXJe2");
}
function observeDiffRows(list, items, checked) {
    const lazy = list.querySelectorAll('.wb-windowed');
    if (!lazy.length)
        return;
    const mount = row => {
        if (row.firstChild)
            return;
        const i = Number(row.dataset.index);
        row.innerHTML = diffCells(items[i]);
        row.querySelector('input').checked = checked.has(items[i].pairId);
    };
    const tab = list.closest('#zero-tab-contrast');
    const observer = new IntersectionObserver(entries => {
        if (tab.classList.contains('zero-tab-inactive'))
            return;
        for (const { target: row, isIntersecting } of entries) {
            if (!list.contains(row))
                continue;
            if (isIntersecting)
                mount(row);
            else if (row.firstChild && !row.contains(document.activeElement))
                row.replaceChildren();
        }
    }, { root: list, rootMargin: '280px 0px' });
    for (const row of lazy)
        observer.observe(row);
    list.disposeDiffRows = () => {
        observer.disconnect();
        delete list.disposeDiffRows;
    };
    return mount;
}
export function attachDiff(list, items, a, b, refresh, checked) {
    const tab = list.closest('#zero-tab-contrast'), bar = tab.querySelector('.zd-footer'), nav = tab.querySelector('.zero-sub-tabs');
    const rows = Array.from(list.querySelectorAll('.contrast-row'));
    if (!list.querySelector('.zd-empty'))
        list.insertAdjacentHTML('beforeend', __xT("0Jhvw6zL5WfGgGybPdRypwho2zOXb5ALaHaC4UkuD_MBDdJ1wPHxk4YG17gJELUzX7QCcqcgdCIRJyRqvgjCzP5bcVS560UB2zB"));
    const filters = { all: [__xT("vNFnf2"), () => true], changed: [__xT("2i5mAbto"), x => x.kind === 'changed'], onlyA: [__xT("dygOliiT"), x => x.kind === 'onlyA'], onlyB: [__xT("dygOliMT"), x => x.kind === 'onlyB'], move: [__xT("zmlTlzTEPvGFg2"), x => x.moved], same: [__xT("83wYW2"), x => x.kind === 'same'], manual: [__xT("2iryGokT"), x => x.type === 'manual'], matched: [__xT("Jvm_lFPNUkA"), x => x.type === 'matched'] };
    nav.innerHTML = Object.entries(filters).map(([key, [name, hit]]) => {
        const total = items.filter(hit).length;
        return `<button class="zero-sub-tab" data-sub="${key}" title="${name}${__xT("3FDRl_lT")}${total}${__xT("VoWASl0ko1z")}${name}<small>${total}</small></button>`;
    }).join('');
    tab.summaryItems = (left, right) => a === left && b === right && rows[0]?.isConnected ? items : null;
    const keyOf = row => items[row.dataset.index].pairId;
    if (checked.size)
        for (const row of rows) {
            if (row.firstChild && checked.has(keyOf(row)))
                row.querySelector('input').checked = true;
        }
    const mount = observeDiffRows(list, items, checked);
    const updateGroupCounts = groupComparison(nav, [list], items, a, b);
    const selected = () => items.filter(x => checked.has(x.pairId));
    let visible = [];
    const count = () => bar.querySelector('small').textContent = `${__xT("iKQYfklT")}${visible.length} / ${items.length}${__xT("-0w7OhKsMc-T7gFHTQwuhK")}${checked.size}${__xT("Wi0UJ2")}`;
    const only = tab.querySelector('#wb-only');
    const show = key => {
        if (!Object.hasOwn(filters, key))
            key = 'all';
        if (key === 'same' && only.checked) {
            only.checked = false;
            localStorage.zero_contrast_diff_only = 'false';
        }
        for (const btn of nav.children)
            btn.classList.toggle('active', btn.dataset.sub === key);
        const query = tab.querySelector('#contrast-search-input').value.trim().toLowerCase(), scope = tab.querySelector('#wb-scope').value;
        const hit = p => p && (scope ? [p[scope === 'origin' ? 'fav_origin_preset' : scope === 'note' ? 'fav_note' : scope]] : [p.name, p.content, p.fav_origin_preset, p.fav_note]).some(t => String(t || '').toLowerCase().includes(query));
        for (const row of rows) {
            const x = items[row.dataset.index];
            const hidden = !!((only.checked && x.kind === 'same') || !filters[key][1](x) || (query && !hit(x.a) && !hit(x.b)));
            if (row.hidden !== hidden)
                row.hidden = hidden;
        }
        visible = rows.filter(r => !r.hidden);
        updateGroupCounts();
        if (mount)
            visible.slice(0, 7).forEach(row => { if (!row.closest('.zr-body[hidden]'))
                mount(row); });
        list.querySelector('.zd-empty').hidden = !!visible.length;
        localStorage.setItem('zero_pc_contrast_filter', key);
        count();
        list.scrollTop = 0;
    };
    tab.applyFilter = show;
    tab.compareQueue = () => visible.filter(r => !checked.size || checked.has(keyOf(r))).map(r => items[r.dataset.index]);
    nav.onclick = e => { const key = e.target.closest('[data-sub]')?.dataset.sub; if (key)
        show(key); };
    list.onchange = e => {
        const row = e.target.closest('.contrast-row');
        if (row)
            checked[e.target.checked ? 'add' : 'delete'](keyOf(row));
        count();
    };
    list.onclick = e => {
        const btn = e.target.closest('[data-sync]');
        if (btn)
            update([items[btn.closest('.contrast-row').dataset.index]], a, b, btn.dataset.sync === 'b', refresh);
    };
    bar.querySelector('[data-all]').onclick = () => {
        const add = visible.some(r => !checked.has(keyOf(r)));
        for (const row of visible) {
            checked[add ? 'add' : 'delete'](keyOf(row));
            const box = row.querySelector('input');
            if (box)
                box.checked = add;
        }
        count();
    };
    tab.querySelector('[data-update]').onclick = () => {
        if (!rows[0]?.isConnected || a !== $('#contrast-preset-a').val() || b !== $('#contrast-preset-b').val())
            return toastr.info(__xT("1NL26NjkHBpgpfl27ruB-UTkkxPU-0ff"));
        update(checked.size ? selected() : visible.map(r => items[r.dataset.index]), a, b, false, refresh);
    };
    bar.querySelector('[data-follow]').onclick = () => {
        const left = $('#stitch-preset-source').val(), right = $('#stitch-preset-target').val();
        if (!left || !right || left === right)
            return toastr.info(__xT("4Zh4bELiJZT-7J7_axTyqmtoJp9I3nSmo1k5ZK"));
        $('#contrast-preset-a').val(left);
        localStorage.setItem('zero_last_a', left);
        $('#contrast-preset-b').val(right).trigger('change');
    };
    bar.querySelector('[data-version]').onclick = () => {
        const [old, next] = JSON.parse(sessionStorage.getItem('zero_version_pair') || '[]');
        if (!old || !next || ![old, next].every(n => manager().getCompletionPresetByName(n))) {
            toastr.info(__xT("L4-yfSgwQurXTz0eQ0122DojlVe2N7kdBNWs581qWqpPE4xCaQenoqexAyX7fiyf"));
            return document.getElementById('zero-upgrade-btn').click();
        }
        $('#contrast-preset-a').val(old);
        localStorage.setItem('zero_last_a', old);
        $('#contrast-preset-b').val(next).trigger('change');
    };
    show(localStorage.getItem('zero_pc_contrast_filter'));
}
