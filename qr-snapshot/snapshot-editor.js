import { T as __xT } from "../textTable.js?v=1.1.22";
import { GroupManager, PresetManager, SnapshotManager, UiStateManager } from "./state.js?v=1.1.22";
import { buildGroupedLayout } from "./entry-layout.js?v=1.1.22";
import { rowBlocks } from "../preset-manager/row-blocks.js?v=1.1.22";
import { presetOrderIds } from "./shared-groups.js?v=1.1.22";
const pending = new WeakMap();
let editingPanel;
export function pendingEdits(snap) {
    const draft = pending.get(snap);
    if (draft && draft.source !== snap.entries)
        pending.delete(snap);
    return pending.get(snap);
}
function readRows(snap) {
    const name = snap.presetName;
    const pm = window.SillyTavern?.getContext?.()?.getPresetManager?.('openai');
    const live = !snap.library && pm?.getSelectedPresetName?.() === name ? PresetManager.loadSync({ updateCache: false }) : null;
    const data = snap.library?.preset || live || pm?.getCompletionPresetByName?.(name);
    const groups = GroupManager.get(name);
    const definitions = new Map((data?.prompts || []).map(p => [String(p.identifier), p]));
    const order = live ? live.prompts : presetOrderIds(data) || data?.prompts || [];
    const entries = new Map((snap.entries || []).map(e => [String(e.id), e]));
    const rows = [], seen = new Set();
    const excluded = new Set();
    if (UiStateManager.get().decoupleJailbreak) {
        for (const g of groups)
            if (g.type === 'jailbreak')
                for (const id of g.ids)
                    excluded.add(String(id));
    }
    function append(id, def, missing) {
        if (seen.has(id) || excluded.has(id))
            return;
        const original = entries.get(id);
        if (!original && (!def || snap.library))
            return;
        seen.add(id);
        const label = String(def?.name || original?.n || id);
        rows.push({ id, index: rows.length, identifier: original?.id ?? def.identifier, name: label,
            base: !!original?.e, missing, added: !original, content: def?.content || '',
            search: (label + ' ' + (original?.n || '') + ' ' + id).toLowerCase() });
    }
    for (const slot of order) {
        const id = String(slot?.identifier ?? slot);
        append(id, definitions.get(id), false);
    }
    for (const [id] of entries)
        append(id, definitions.get(id), !!data);
    return { rows, sections: buildGroupedLayout(rows, groups, false, GroupManager.hasShared(name)) };
}
export function closeSnapshotEditor(panel = editingPanel, restore = false) {
    panel?.editor?.close(restore);
}
export function toggleSnapshotEditor(card, panel, h, esc, onSaved) {
    if (panel.editor?.card === card)
        return closeSnapshotEditor(panel, true);
    const snap = card.snapshot;
    const source = snap.entries;
    const { rows, sections } = readRows(snap);
    const changes = pendingEdits(snap)?.changes || new Map();
    const scroller = panel.parentElement;
    const phone = !!panel.closest('[data-snapshot-layout=phone]');
    const rowHeight = phone ? 44 : 38;
    const title = card.querySelector('.zero-snap-header');
    const wrap = card.closest('.zero-snapshot-group');
    closeSnapshotEditor();
    editingPanel = panel;
    let timer, observer, query = '', base = source;
    const status = h('span', { class: 'zero-edit-count', role: 'status' });
    const search = h('input', { type: 'search', class: 'zero-edit-filter', placeholder: phone ? __xT("L613gYCYrsEmceVY") : __xT("G_iUq0g4yXOgDcSLAvCLYVSF"), 'aria-label': __xT("L619YEFI0LFHnSPW") });
    const save = h('button', { type: 'button', class: 'zero-edit-save', text: __xT("uNAS_Y_C3YA") });
    const reset = h('button', { type: 'button', class: 'zero-edit-reset', text: __xT("uDnWVK"), title: __xT("tmyCQsaeGfFuEMALsaQyWeliRsA") });
    const foldAll = h('button', { type: 'button', class: 'zero-edit-fold' });
    const bar = h('div', { class: 'zero-edit-bar' }, search, foldAll, status, reset, save);
    const list = h('div', { class: 'zero-edit-list' });
    const editor = h('div', { class: 'zero-snap-editor' }, bar, list);
    const labels = {
        temp_openai: __xT("EkJQEz"), top_p_openai: 'Top P', top_k_openai: 'Top K', min_p_openai: 'Min P', top_a_openai: 'Top A',
        repetition_penalty_openai: __xT("oDH0_JPSD91"), freq_pen_openai: __xT("_DDEMYPSD91"), pres_pen_openai: __xT("T6__NYPSD91"),
        custom_include_body: __xT("0lFXDF_J4B1"), custom_exclude_body: __xT("_bh4RF_J4B1"), custom_include_headers: __xT("cE3mx_Sdz4b")
    };
    for (const [name, values] of [[__xT("z9Hq44ONXC3"), snap.samplingParams], [__xT("2JePlVONXC3"), snap.additionalParams]]) {
        const rows = Object.entries(values || {}).filter(([, v]) => v != null && String(v).trim());
        if (!rows.length)
            continue;
        const params = h('details', { class: 'zero-edit-params' }, h('summary', { text: name }));
        for (const [key, value] of rows)
            params.append(h('div', {}, h('span', { text: labels[key] || key }), h('span', { text: String(value) })));
        editor.append(params);
    }
    const enabled = r => changes.get(r.id)?.enabled ?? r.base;
    const folded = new Set(), filteredFolded = new Set();
    const byIndex = new Map();
    const single = new Map();
    for (const section of sections) {
        if (section.group.col && section.members.length)
            folded.add(section);
        if (section.group.single)
            for (const row of section.members)
                single.set(row, section.members);
    }
    function updateStatus() {
        const dirty = changes.size > 0;
        if (dirty)
            pending.set(snap, { source: base, changes });
        else
            pending.delete(snap);
        card.classList.toggle('has-edits', dirty);
        status.textContent = dirty ? __xT("2idB8klT") + changes.size : '';
        reset.disabled = save.disabled = !dirty;
    }
    function updateRow(row, value) {
        if (enabled(row) === value)
            return;
        if (value === row.base)
            changes.delete(row.id);
        else
            changes.set(row.id, { identifier: row.identifier, name: row.name, enabled: value });
        const control = byIndex.get(row.index);
        if (control)
            control.checked = value;
    }
    const visible = new Map();
    function syncFold() {
        const closed = query ? filteredFolded : folded;
        foldAll.disabled = !visible.size;
        foldAll.textContent = closed.size ? __xT("Y6s_TKd4I41") : __xT("Y6s_TZ4Tp4c");
    }
    foldAll.onclick = () => {
        filter();
        const closed = query ? filteredFolded : folded;
        const expand = closed.size > 0;
        for (const [section, paint] of visible) {
            if (expand ? closed.delete(section) : !closed.has(section)) {
                if (!expand)
                    closed.add(section);
                paint();
            }
        }
        syncFold();
        align();
    };
    function render() {
        visible.clear();
        byIndex.clear();
        const fragment = document.createDocumentFragment();
        const closed = query ? filteredFolded : folded;
        for (const section of sections) {
            const { group, members } = section;
            const matches = query ? members.filter(r => r.search.includes(query) ||
                (r.textIndex ??= String(r.content).toLowerCase()).includes(query)) : members;
            if (!matches.length)
                continue;
            const container = h('section', { class: 'zero-edit-section' });
            const header = h('button', { type: 'button', class: 'zero-edit-group' }, h('span', { text: group.name }), h('small', { text: (group.single ? __xT("D1neRGsx8db7sz") : '') + matches.length + __xT("Wi0uhK") }));
            const body = h('div', { class: 'zero-edit-rows' });
            function paint() {
                body.hidden = closed.has(section);
                header.setAttribute('aria-expanded', String(!body.hidden));
                if (body.hidden || body.childElementCount)
                    return;
                const markup = matches.map(row => '<label class="zero-edit-row"><span class="zero-edit-name">' +
                    esc(row.name) + '</span>' + (row.missing ? __xT("NGZW-jIy-qfhgrf7IE_NfjNH6j2RxiiWs3iXEzzeBrtlZz1z") : row.added ? __xT("VQ0qeAKsktCgdn1dYmRCEjlbNLUCj2-Ez09nU6_-nAo7bK") : '') +
                    '<span class="zero-switch"><input type="checkbox" role="switch" data-entry="' + row.index + '"' +
                    (enabled(row) ? ' checked' : '') + '><span class="zero-slider"></span></span></label>');
                body.innerHTML = matches.length > 24 ? rowBlocks(markup, rowHeight, rowHeight) : markup.join('');
                for (const input of body.querySelectorAll('input'))
                    byIndex.set(Number(input.dataset.entry), input);
            }
            visible.set(section, paint);
            header.onclick = () => {
                if (closed.has(section))
                    closed.delete(section);
                else
                    closed.add(section);
                paint();
                syncFold();
            };
            paint();
            container.append(header, body);
            fragment.append(container);
        }
        if (!fragment.childElementCount)
            fragment.append(h('div', { class: 'zero-empty', text: query ? __xT("7siWHLjCGUJC0SQS19W") : __xT("C8WXHoKC_2-n8pQS19W") }));
        list.replaceChildren(fragment);
        syncFold();
    }
    list.onchange = e => {
        const row = rows[Number(e.target.dataset.entry)];
        if (!row)
            return;
        const value = e.target.checked;
        if (value && single.has(row))
            for (const other of single.get(row))
                if (other !== row)
                    updateRow(other, false);
        updateRow(row, value);
        updateStatus();
    };
    const align = () => {
        const delta = card.getBoundingClientRect().top - scroller.getBoundingClientRect().top - scroller.clientTop;
        if (Math.abs(delta) > 1)
            scroller.scrollTop += delta;
    };
    function filter() {
        clearTimeout(timer);
        const next = search.value.trim().toLowerCase();
        if (query === next)
            return;
        query = next;
        filteredFolded.clear();
        render();
        align();
    }
    search.oninput = () => { clearTimeout(timer); timer = setTimeout(filter, 120); };
    search.onkeydown = e => {
        if (e.isComposing)
            return;
        if (e.key === 'Escape' || e.key === 'Enter') {
            e.stopPropagation();
            e.preventDefault();
            if (e.key === 'Escape')
                search.value = '';
            filter();
        }
    };
    reset.onclick = () => { changes.clear(); updateStatus(); render(); };
    save.onclick = () => {
        if (!changes.size)
            return;
        try {
            SnapshotManager.saveSwitches(snap, base, changes);
            base = snap.entries;
            for (const row of rows)
                if (changes.has(row.id)) {
                    row.base = enabled(row);
                    if (row.added)
                        byIndex.get(row.index)?.closest('label')?.querySelector('small')?.remove();
                    row.added = false;
                }
            changes.clear();
            updateStatus();
            onSaved();
            toastr.success(__xT("Re8mYxKI5mE76uLo3v6UilppFfwvhj33v4qHjwMk"));
        }
        catch (err) {
            toastr.warning(err.message);
        }
    };
    const savedTop = scroller.scrollTop;
    panel.editor = { card, close(restore) {
            editingPanel = null;
            clearTimeout(timer);
            observer?.disconnect();
            panel.editor = null;
            editor.remove();
            card.classList.remove('is-editing');
            card.style.removeProperty('--edit-head');
            card.style.removeProperty('--edit-bar');
            title.setAttribute('aria-expanded', 'false');
            wrap?.classList.remove('editing-snapshot');
            panel.classList.remove('editing-snapshot');
            if (restore) {
                scroller.scrollTop = savedTop;
                title.focus({ preventScroll: true });
            }
        } };
    card.classList.add('is-editing');
    wrap?.classList.add('editing-snapshot');
    panel.classList.add('editing-snapshot');
    title.setAttribute('aria-expanded', 'true');
    card.append(editor);
    updateStatus();
    render();
    function measure() {
        card.style.setProperty('--edit-head', title.offsetHeight + 'px');
        card.style.setProperty('--edit-bar', bar.offsetHeight + 'px');
    }
    if (typeof ResizeObserver === 'function') {
        observer = new ResizeObserver(measure);
        observer.observe(title);
        observer.observe(bar);
    }
    measure();
    align();
}
