import { T as __xT } from "../textTable.js?v=1.1.23";
import { GroupManager, SnapshotManager, StitchOrigins, UiStateManager, PresetManager } from "../qr-snapshot/state.js?v=1.1.23";
import { viewGroups } from "../qr-snapshot/entry-layout.js?v=1.1.23";
import { readView } from "./migration.js?v=1.1.23";
import { commitView } from "./pc-work.js?v=1.1.23";
import { rowBlocks } from "./row-blocks.js?v=1.1.23";
import { escapeHtml as h } from "./utils.js?v=1.1.23";
import { overlayParent } from "./layers.js?v=1.1.23";
const manager = () => SillyTavern.getContext().getPresetManager('openai');
const key = s => String(s?.identifier ?? s);
const id = s => document.getElementById(s);
const btn = (op, label, extra = '') => `<button type="button" class="z-btn" data-lib="${op}" ${extra}>${label}</button>`;
export function form(title, label, value, submit, action = __xT("66cm9K")) {
    const root = document.createElement('div');
    root.className = 'zero-pc-overlay';
    root.id = 'zero-library-form';
    root.innerHTML = `<form class="zero-modal-card z-work"><header><strong>${h(title)}</strong></header>
        <label>${h(label)}<input type="text" maxlength="90" required></label><small role="alert"></small>
        <footer>${btn('cancel', __xT("kFmLF0"))}<span></span><button class="z-btn z-primary">${action}</button></footer></form>`;
    overlayParent().append(root);
    const input = root.querySelector('input'), save = root.querySelector('.z-primary');
    input.value = value;
    input.focus();
    input.select();
    root.querySelector('[data-lib=cancel]').onclick = () => root.remove();
    root.querySelector('form').onsubmit = async (e) => {
        e.preventDefault();
        if (save.disabled)
            return;
        save.disabled = true;
        try {
            if (!input.value.trim())
                throw Error(__xT("-X5Q3jDf2jao2K"));
            await submit(input.value.trim());
            root.remove();
        }
        catch (err) {
            root.querySelector('small').textContent = err.message;
            save.disabled = false;
        }
    };
}
export async function editGroup(name, op, gid, value, ids = []) {
    const view = readView(manager(), name), { draft, groups, shared } = view;
    const before = structuredClone(draft.target);
    const payload = shared && draft.target.extensions.baibaiToolkit.presetPromptGroups;
    const buckets = shared ? payload.groups : groups;
    const group = buckets.find(g => String(g.id) === gid);
    if (gid && !group)
        throw Error(__xT("zJfrcwTjO9OitDIX8PjgkjjL_p5vG4wi"));
    if (op === 'move') {
        const wanted = new Set(ids.map(String));
        if (!wanted.size || ids.some(x => !view.byId.has(String(x))))
            throw Error(__xT("0oBDvOmKjpd-o-35tASj-pDQ7kynK2"));
        const taken = draft.order.filter(s => wanted.has(key(s)));
        if (taken.length !== ids.length)
            throw Error(__xT("v7P-Y4V2vmaXtFdTh6j-_fRPbvLGLE-cLMb"));
        const rest = draft.order.filter(s => !wanted.has(key(s)));
        const tail = rest.findLastIndex(s => String(view.byId.get(key(s))?.group?.id ?? '') === gid);
        rest.splice(tail < 0 ? rest.length : tail + 1, 0, ...taken);
        draft.order.splice(0, draft.order.length, ...rest);
        if (shared) {
            payload.prompts ??= {};
            for (const k of wanted) {
                const meta = { ...payload.prompts[k] };
                if (group)
                    meta.groupId = group.id;
                else
                    delete meta.groupId;
                payload.prompts[k] = meta;
            }
        }
        else {
            for (const g of groups)
                g.ids = g.ids.filter(x => !wanted.has(String(x)));
            group?.ids.push(...taken.map(key));
        }
    }
    else {
        if (!value || value === __xT("NKklG9u4") || buckets.some(g => g !== group && g.name === value))
            throw Error(__xT("VYLpOBQZCy7gviXn2Jjj5gI6"));
        if (group)
            group.name = value;
        else
            buckets.push({ id: crypto.randomUUID(), name: value, ...(shared ? { order: buckets.length } : { ids: [], col: false }) });
    }
    await commitView(view, before);
}
async function saveSnapshot(name, label) {
    const view = readView(manager(), name);
    const prompts = view.rows.map(r => ({ ...r.p, enabled: r.slot?.enabled ?? r.p.enabled ?? true }));
    const current = manager().getSelectedPresetName() === name;
    const snap = await SnapshotManager.create(label, { name, prompts }, current ? null : { samplingParams: null, additionalParams: null });
    if (!UiStateManager.get().decoupleJailbreak) {
        snap.library = { shared: view.shared, preset: view.draft.target, groups: view.groups, origins: structuredClone(StitchOrigins.get(name)) };
        SillyTavern.getContext().saveSettingsDebounced();
    }
}
async function restoreSnapshot(name, snap) {
    const pm = manager();
    const full = snap.library;
    if (!full) {
        const change = pm.getSelectedPresetName() !== name;
        if ((change || UiStateManager.get().confirmOnSnapshot) && !confirm((change ? __xT("wbZU2o7OFrnhJJ3s") + name + __xT("-z0XEz") : '') + __xT("Yr9oMMi6Ev2stz") + snap.name + __xT("-zOW7K")))
            return;
        if (change)
            await PresetManager.switchPreset(name);
        const current = await PresetManager.load();
        if (current?.name !== name)
            throw Error(__xT("whS9rZfqu0MdzftG"));
        await SnapshotManager.apply(snap, current);
    }
    else {
        if (!confirm(__xT("AK4ZQ6Tl") + snap.name + __xT("Y7ruJ3o8N5vs8Y3s") + name + __xT("SlfgvDCf8CP4atLW0WOUQm8BB8APEQYrM-ExnowPFnK")))
            return;
        const view = readView(pm, name), before = view.draft.target;
        const target = structuredClone(full.preset);
        if (view.shared !== full.shared)
            throw Error(__xT("SQ7_LJmrnsbfKXSU0bB6deywh6OfX4pEoPzuez"));
        view.draft.target = target;
        view.groups = structuredClone(full.groups);
        await commitView(view, before);
        StitchOrigins.write(name, structuredClone(full.origins));
        SnapshotManager.remember(name, snap);
        window.dispatchEvent(new CustomEvent('zero-snapshot-applied', { detail: { presetName: name } }));
    }
    if (UiStateManager.get().toastOnSnapshotSwitch)
        toastr.success(__xT("tcFjCQJQ4B4_yK"));
}
export function showTree(preview, view, assign, migrate, redraw, history = false) {
    const { name, rows } = view, groups = viewGroups(view);
    const origins = StitchOrigins.get(name);
    const sections = new Map(groups.map(g => [g, []]));
    sections.set(undefined, []);
    for (const row of rows)
        sections.get(row.group).push(row);
    const snapshots = history ? SnapshotManager.list(name) : [];
    const lastApplied = history ? SnapshotManager.lastApplied(name) : null;
    function snapshotRow(s, i) {
        const applied = lastApplied && s.id === lastApplied;
        return `<div class="lib-snap${applied ? ' is-last-applied' : ''}">
            ${applied ? __xT("Vem3OwQ3-8ChgPlOMtqVK-W7CMno46UTrDx-8c5EPAJKBc0zjsav02AaHOaF9MoSMFAUpo5VzOZOqTyDmhxVjqOPrWzNLO1W4gCFlZQokOB0q0iQJlc") : ''}<b>${h(s.name)}</b>
            <small>${new Date(s.ts).toLocaleString()}${__xT("3FDRl_lT")}${s.entries.length}${__xT("uwoJD-sx8db7sz")}${s.library ? __xT("763fCIvPyhr") : __xT("w3RiUpVCXwA") + (s.samplingParams || s.additionalParams ? __xT("M7yiG2No") : '')}</small>
            ${btn('restore', __xT("BpOv90"), 'data-snap="' + i + '"')}</div>`;
    }
    const rules = view.draft.target.extensions?.regex_scripts?.length || 0;
    const entry = r => `<div class="lib-entry"><button data-index="${r.index}" title="${h(r.name)}">${h(r.name)}<small>${h(r.p.content?.slice(0, 72) || '')}</small></button>
        ${origins[r.id] ? '<span class="lib-origin" title="' + h(origins[r.id].from) + '">' + h(String(origins[r.id].from || __xT("2idcjTF-")).split(/\s/)[0]) + '</span>' : ''}
        ${r.p.bound_regex_ids?.length ? __xT("MHBg0Z044xYMOGWdtELRtZPCYcldWXY93Jbb3JhRR6Hn7I-PDdMt4fmf3_v5mY-IcNExUKfcf5A") : ''}
        <select data-row="${r.index}${__xT("CbJ5NRxyZHlQCYcgeDShbmbaU3OUo97bigi0-crDzrmteAh989nkDG8Yht9hF8aix6QD1K7YdGm1lnc7mHfvxbwmteXItz")}${h(String(r.group?.id ?? ''))}">${h(r.group?.name || __xT("NKklG9u4"))}</option></select></div>`;
    const pending = [];
    let remaining = 14;
    const entries = items => {
        if (rows.length < 90 || !window.IntersectionObserver)
            return rowBlocks(items.map(entry), 46);
        let result = '';
        for (let n = 0; n < items.length; n += 12) {
            const part = items.slice(n, n + 12);
            if (remaining > 0)
                result += rowBlocks(part.map(entry), 46);
            else
                result += '<div class="zero-row-block" data-page-index="' + (pending.push(part) - 1) + '" style="height:' + part.length * 46 + 'px"></div>';
            remaining -= part.length;
        }
        return result;
    };
    preview.innerHTML = `<header>${btn('return', __xT("9g1hlwrzcpqgw2"), 'data-back-list')}
        <strong title="${h(name)}">${h(name)}${__xT("3FDRl_lT")}${rows.length}${__xT("23F35duIpz2NNAaXiZJvlBybfrgxjz")}${btn('rename', __xT("aPj"), __xT("LAGhFVGW7qIuSBWhVo6t8gIo3R9aKgLlPwr"))}
        ${btn('source', __xT("Uv_6KaWkPcz"), 'data-dest="source"') + btn('target', __xT("Uv_6KaWkP1z"), 'data-dest="target"') + btn('migrate', __xT("sO1XZ7mqnDOEy2"), 'data-migrate')}</header>
        <div class="lib-bar">${btn('tree', __xT("ncj5Pg6N9J9Ze2"), 'aria-pressed="' + !history + '"') + btn('history', __xT("KTFnlY_C3YA"), 'aria-pressed="' + history + '"')}
        <small>${rules}${__xT("f5Gfq0esQYpVRwo5L_S9XSIqIK1JT66x")}${history ? btn('snapshot', __xT("uNAS_Y_C3YA")) : btn('add', __xT("WlMXblrr5yhmhHHhFDx"))}</div>
        <div class="pc-preview-list">` + (history ? snapshots.map(snapshotRow).join('') || __xT("T3FkaP8IUNEknPq8NJ8VlrRbcZgxjz") :
        Array.from(sections, ([g, items]) => !g && !items.length ? '' : `<details open data-group="${h(String(g?.id ?? ''))}" style="--lib-estimate:${36 + 46 * items.length}px"><summary><span class="lib-folder" aria-hidden="true"></span>${h(g?.name || __xT("NKklG9u4"))}${__xT("h13")}${items.length}${g ? btn('group', __xT("aPj"), __xT("VbxW0LUAlJCU6n0IHgTuFqNxoA7gUXdP7tMts2")) : ''}</summary>
        ${entries(items)}</details>`).join('') || __xT("MiRo4J87L0xmI-Eta8tOtpdqELIGn_BDUzDLu_q2XAJHTGafNdNGQK")) + '</div>';
    if (pending.length) {
        const root = preview.querySelector('.pc-preview-list');
        const observer = new IntersectionObserver(changes => {
            for (const { target, isIntersecting } of changes) {
                if (!isIntersecting || !target.isConnected)
                    continue;
                observer.unobserve(target);
                const block = pending[target.dataset.pageIndex];
                target.style.containIntrinsicBlockSize = 'auto ' + target.style.height;
                target.innerHTML = block.map(entry).join('');
                target.style.height = '';
                delete target.dataset.pageIndex;
            }
        }, { root, rootMargin: '480px 0px' });
        for (const block of root.querySelectorAll('[data-page-index]'))
            observer.observe(block);
        preview.stopObserving = () => { observer.disconnect(); delete preview.stopObserving; };
    }
    const fill = e => {
        const el = e.target;
        if (!el.matches('select[data-row]') || el.dataset.ready)
            return;
        const prior = el.value;
        el.replaceChildren(new Option(__xT("NKklG9u4"), ''), ...groups.map(g => new Option(g.name, g.id)));
        el.value = prior;
        el.dataset.ready = '1';
    };
    preview.onpointerdown = fill;
    preview.querySelector('.pc-preview-list').addEventListener('focus', fill, true);
    preview.onchange = async (e) => {
        if (!e.target.matches('select[data-row]'))
            return;
        const row = rows[+e.target.dataset.row];
        e.target.disabled = true;
        try {
            await editGroup(name, 'move', e.target.value, null, [row.id]);
        }
        catch (err) {
            toastr.error(err.message);
        }
        redraw();
    };
    preview.onclick = async (e) => {
        const b = e.target.closest('button');
        if (!b)
            return;
        e.preventDefault();
        try {
            const op = b.dataset.lib;
            if (op === 'return')
                return preview.classList.remove('pc-open');
            if (op === 'rename')
                return (await import("./manage.js?v=1.1.23")).handleRename(name);
            if (op === 'migrate')
                return migrate(name);
            if (b.dataset.dest)
                return assign(name, op);
            if (op === 'tree' || op === 'history')
                return redraw(op === 'history');
            if (op === 'group' || op === 'add') {
                const gid = b.closest('details')?.dataset.group || '';
                const prev = groups.find(g => String(g.id) === gid)?.name || '';
                return form(gid ? __xT("Dxwbgb5uO8rtJap0") : __xT("yL3K_T9mxEmFg2"), __xT("0TtVZpIXODb"), prev, async (value) => {
                    await editGroup(name, op, gid, value);
                    redraw();
                });
            }
            if (op === 'snapshot')
                return form(__xT("uNAS_Y_C3YA"), UiStateManager.get().decoupleJailbreak ? __xT("voWU2BY1sj5XG57U4VTb8Ke7K4Z_ZK") : __xT("FEm0ksM8CWYQz2AS-FbKknxhp_rAHpCq"), new Date().toLocaleString(), async (label) => {
                    await saveSnapshot(name, label);
                    redraw(true);
                });
            if (op === 'restore') {
                b.disabled = true;
                try {
                    await restoreSnapshot(name, snapshots[b.dataset.snap]);
                    redraw(true);
                }
                finally {
                    b.disabled = false;
                }
                return;
            }
            const r = rows[Number(b.dataset.index)];
            if (r)
                await (await import("./editor.js?v=1.1.23")).openQuickEditor(name, r.name, r.id, r.index);
        }
        catch (err) {
            toastr.error(err.message);
        }
    };
}
