import { T as __xT } from "../../textTable.js?v=1.2.0";
import { SnapshotManager } from "../../core/snapshots/manager.js?v=1.2.0";
import { StitchOrigins } from "../../core/presets/metadata.js?v=1.2.0";
import { UiStateManager } from "../../core/storage/settings.js?v=1.2.0";
import { PresetManager } from "../../core/presets/manager.js?v=1.2.0";
import { readView } from "../../core/presets/read.js?v=1.2.0";
import { commitView } from "../editor/commit.js?v=1.2.0";
import { escapeHtml as h } from "../../shared/ui/text.js?v=1.2.0";
import { overlayParent } from "../../shared/layout/layers.js?v=1.2.0";
const manager = () => SillyTavern.getContext().getPresetManager('openai');
const key = s => String(s?.identifier ?? s);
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
import { getPresetFolders, removePresetFolder, savePresetFolders, ALL_PRESETS } from "../../core/presets/folders.js?v=1.2.0";
import { handleRename, handleBatchDelete, createBook, handleBatchImport } from "./actions.js?v=1.2.0";
import { openContextMenu } from "../../shared/ui/context-menu.js?v=1.2.0";
export function installLibraryActions(page, rows) {
    const { state: s, main } = page;
    const ready = name => { Object.assign(s, { query: '', cat: ALL_PRESETS, fav: 'all', key: name }); page.refresh(); };
    const create = source => form(source ? __xT("tlPJlHvPyhr") : __xT("PA563HvPyhr"), __xT("KJDGgSIXODb"), source ? source + __xT("3FxsGpRz") : '', async (name) => {
        await createBook(name, source);
        ready(name);
    });
    const assign = (name, field) => {
        const other = field === 'src' ? 'dest' : 'src';
        if (page.pick(other) === name)
            page.select(other, page.names.find(n => n !== name) || '');
        page.go('stitch', { field, name });
    };
    const migrate = async (name) => (await import("../migration/dialog.js?v=1.2.0")).openMigration(name);
    function folders() {
        const data = getPresetFolders();
        const box = page.sheet(__xT("KJDGgSgl1DW"), `<div class="form-stack">${data.folders.map((folder, i) => `<div class="list-row"><b class="row-main">${h(folder.name)}</b>
            <button class="z4-btn" data-rename="${i}${__xT("ZNHRjMh00rmM5jazYVYT8sGMpmWf5l_qXz17njiUua1SdzsjT7m_tvdtiC8mN9RkTRrmhc4YJyAEmqbv7YvwupcNF2Mg-PywfhB6Wdwnc3xMutPRxyBWCdfi-2pVbZWx5k3REz")}${i}${__xT("egzacdvM64GzJDmwGekwy9o1_adBDWtPMKJFAqf5_Run6iSek-x")}`).join('')}</div>`, __xT("I3GJpMfKUuK8clL34N9Ai8JM8esdfDImtFOaA6pIPzXKNSFU8A0924uZwaaWnG6CGOFuQ-9xx_LMK2a_ftH0-alv4MjKrR-mG32KatUbaVO-sP5J0cg3nFe-nmVRQTMRFnZiS_21VdJ27721p-1zEIqf2sIhoJNG"));
        box.onclick = e => {
            const btn = e.target.closest('[data-rename],[data-delete],[data-new]');
            if (!btn)
                return;
            const item = data.folders[btn.dataset.rename ?? btn.dataset.delete];
            if (btn.hasAttribute('data-delete')) {
                if (!confirm(__xT("yQ1ptaTl") + item.name + __xT("OloDy7ou8pO_OVVEKSU9cHoPNNC5SM0w_vr")))
                    return;
                savePresetFolders(removePresetFolder(getPresetFolders(), item.id));
                page.dismiss();
                page.refresh();
                return;
            }
            page.dismiss(false);
            form(item ? __xT("fORcOZxPO8L2n-PKFDx") : __xT("A69eecfqu0MCoap0"), __xT("0TtVZpIXODb"), item?.name || '', async (name) => {
                const current = getPresetFolders();
                if (current.folders.some(f => f.id !== item?.id && f.name === name) || name === __xT("NKklG9u4"))
                    throw Error(__xT("_rCqbrlWHbCBti7j597GGoJCiftNNK"));
                const groups = current.folders.slice();
                if (item) {
                    const i = groups.findIndex(f => f.id === item.id);
                    if (i < 0)
                        throw Error(__xT("ncj5P5ak_xYuT2"));
                    groups[i] = { ...groups[i], name };
                }
                else
                    groups.push({ id: crypto.randomUUID(), name });
                savePresetFolders({ ...current, folders: groups });
            });
        };
    }
    function history(name) {
        const snaps = SnapshotManager.list(name), last = SnapshotManager.lastApplied(name);
        const box = page.sheet(__xT("DIrG0yzNf0fsdjxonZ2") + name, snaps.map((snap, i) => `<div class="list-row">
            <span class="row-main">${h(snap.name)}<small class="row-sub">${snap.id === last ? __xT("WcDKsS1lCz4sdjxonZ2") : ''}${snap.library ? __xT("763fCIvPyhr") : __xT("w3RiUpVCXwA")}${__xT("3FDRl_lT")}${new Date(snap.ts).toLocaleString()}</small></span>
            <button class="z4-btn" data-restore="${i}${__xT("egzacb8uPkmzJDmwGekwy9o1_adBDWtPMKJFAqf5_Run6iSek-x")}`).join('') || __xT("WgHJ4QDm4B4_yK"), __xT("oLx9RZ8TnyRAD7L5yxhBY9q__a0v6ihDyQCFibqXXGSVcFSpParHStqVIWL34UHxHqvkFXtQihhfMQ_RyhNC-fBAB4BpHplBAgPrgDkaXM1DKWfMIgKNufwDPRpWfa7dLQAnTvCmdpa0GHqImEep20NxW3nZpNxR-uYSipXn"));
        box.onclick = e => {
            const btn = e.target.closest('[data-restore],[data-create]');
            if (!btn)
                return;
            if (btn.hasAttribute('data-create')) {
                page.dismiss(false);
                return form(__xT("uNAS_Y_C3YA"), UiStateManager.get().decoupleJailbreak ? __xT("voWU2BY1sj5XG57U4VTb8Ke7K4Z_ZK") : __xT("FEm0ksM8CWYQz2AS-FbKknxhp_rAHpCq"), new Date().toLocaleString(), label => saveSnapshot(name, label));
            }
            page.save(async () => { await restoreSnapshot(name, snaps[btn.dataset.restore]); page.dismiss(); page.refresh(); });
        };
    }
    const upload = document.createElement('input');
    upload.type = 'file';
    upload.accept = '.json,application/json';
    upload.multiple = true;
    upload.onchange = () => page.save(async () => {
        const { added, report } = await handleBatchImport(Array.from(upload.files));
        upload.value = '';
        if (added.length)
            ready(added[0]);
        page.sheet(__xT("863xljp9vCZ"), report.map(line => '<p>' + h(line) + '</p>').join(''));
    });
    const current = () => s.key;
    const withName = fn => () => { if (current())
        return fn(current()); toastr.info(__xT("_VQX2hHoi8Vx0KUk")); };
    page.actions.push([__xT("PA563HvPyhr"), () => create()], [__xT("863xlIvPyhr"), () => upload.click()], [__xT("KJDGgSgl1DW"), folders], [__xT("tlPJlHvPyhr"), withName(create)], [__xT("3xAXAlSQ0VyyJls8dxBThK"), withName(n => assign(n, 'src'))], [__xT("3xAXAlSQ0V2wn8yjdxBbhK"), withName(n => assign(n, 'dest'))], [__xT("sO1XZ7mqnDOEy2"), withName(migrate)], [__xT("KTFnlY_C3YA"), withName(history)], [__xT("yL3K_T9mxEmFg2"), withName(n => form(__xT("yL3K_T9mxEmFg2"), __xT("-uyl-0"), '', value => editGroup(n, 'add', '', value)))]);
    main.querySelector('.list-rows').oncontextmenu = e => {
        const button = e.target.closest('.list-row')?.querySelector('[data-open]');
        if (!button || page.mobile)
            return;
        const name = rows[button.dataset.open].name;
        const actions = [
            [__xT("j3SFUYy81qz"), 'eye', () => button.click()], [__xT("tlPJlHvPyhr"), 'copy', () => create(name)],
            [__xT("3xAXAlSQ0VyyJls8dxBThK"), 'arrow-left', () => assign(name, 'src')], [__xT("3xAXAlSQ0V2wn8yjdxBbhK"), 'arrow-right', () => assign(name, 'dest')],
            [__xT("sO1XZ7mqnDOEy2"), 'shuffle', () => migrate(name)], [__xT("KTFnlY_C3YA"), 'camera', () => history(name)],
            [__xT("LLZroly-"), 'pen', () => form(__xT("H0ullQJco3ucZ0"), __xT("-uyl-0"), name, async (value) => { const next = await handleRename(name, value); if (next)
                    ready(next); })]
        ];
        if (name !== page.active)
            actions.push([__xT("2ASHXoqVjXXyhw15"), 'trash-can', () => page.save(() => handleBatchDelete([name]))]);
        openContextMenu(e, actions.map(([label, icon, run]) => ({ label, icon, run: () => page.mayLeave() && run() })), button);
    };
}
