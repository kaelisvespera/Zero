import { T as __xT } from "../../textTable.js?v=1.2.0";
import { GroupManager } from "../../core/groups/manager.js?v=1.2.0";
import { PresetManager } from "../../core/presets/manager.js?v=1.2.0";
import { SnapshotManager } from "../../core/snapshots/manager.js?v=1.2.0";
import { UiStateManager } from "../../core/storage/settings.js?v=1.2.0";
import { buildGroupedLayout } from "./entry-layout.js?v=1.2.0";
import { rowBlocks } from "../../shared/layout/row-blocks.js?v=1.2.0";
import { presetOrderIds } from "../../core/groups/shared.js?v=1.2.0";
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
        return panel.editor.detached() ? undefined : closeSnapshotEditor(panel, true);
    const snap = card.snapshot;
    const source = snap.entries;
    const { rows, sections } = readRows(snap);
    const changes = pendingEdits(snap)?.changes || new Map();
    const scroller = panel.parentElement;
    const phone = !!panel.closest('[data-snapshot-layout=phone]');
    const rowHeight = phone ? 44 : 38;
    const title = card.querySelector('.zero-snap-header');
    const wrap = card.closest('.zero-snapshot-group');
    const anchor = panel.editor && !panel.editor.detached() ? title.getBoundingClientRect().top : null;
    closeSnapshotEditor();
    editingPanel = panel;
    const dock = card.querySelector('.zero-edit-dock'), side = panel.side;
    const actions = phone ? null : card.querySelector('.zero-snap-actions');
    let timer, observer, query = '', base = source, focused = false;
    const status = h('span', { class: 'zero-edit-count', role: 'status' });
    const search = h('input', { type: 'search', class: 'zero-edit-filter', placeholder: __xT("G_iUq0g4yXOgDcSLAvCLYVSF"), 'aria-label': __xT("L619YEFI0LFHnSPW") });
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
    const sectionsWithParams = [[__xT("z9Hq44ONXC3"), snap.samplingParams], [__xT("2JePlVONXC3"), snap.additionalParams]]
        .map(([name, data]) => [name, Object.entries(data || {}).filter(([, v]) => v != null && String(v).trim())])
        .filter(([, entries]) => entries.length);
    if (sectionsWithParams.length) {
        const caption = ['temp_openai', 'top_p_openai'].flatMap(key => {
            const value = snap.samplingParams?.[key];
            return value != null && String(value).trim() ? [labels[key] + ' ' + value] : [];
        });
        const params = h('details', { class: 'zero-edit-params' }, h('summary', {}, h('b', { text: __xT("JXTusZ36Q8lsVLIXDCh") }), h('small', { text: caption.join(__xT("3FDRl_lT")) || __xT("qFsZnK") })));
        params.ontoggle = () => {
            if (!params.open || params.childElementCount > 1)
                return;
            for (const [name, entries] of sectionsWithParams) {
                params.append(h('strong', { text: name + __xT("uwQPoGsx4WYfZ0") }));
                for (const [key, value] of entries)
                    params.append(h('div', {}, h('span', { text: labels[key] || key }), h('span', { text: String(value) })));
            }
        };
        editor.append(params);
    }
    const enabled = r => changes.get(r.id)?.enabled ?? r.base;
    const byId = new Map(rows.map(r => [r.id, r])), counts = new Map(), changed = new Set();
    function paintTotal(info) {
        info.node.data = (info.single ? __xT("D1neRGsx8db7sz") : '') + (query ? __xT("7e3Z-klT") + info.rows.length : __xT("2idXzSlT") + info.on + ' / ' + info.rows.length);
    }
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
        for (const info of changed)
            paintTotal(info);
        changed.clear();
    }
    function updateRow(row, value) {
        if (enabled(row) === value)
            return;
        if (value === row.base)
            changes.delete(row.id);
        else
            changes.set(row.id, { identifier: row.identifier, name: row.name, enabled: value });
        for (const info of counts.get(row.index) || []) {
            info.on += value ? 1 : -1;
            changed.add(info);
        }
        const control = byIndex.get(row.index);
        if (control) {
            control.checked = value;
            control.closest('label').classList.toggle('is-changed', changes.has(row.id));
        }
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
        keepVisible(bar);
    };
    function render() {
        visible.clear();
        byIndex.clear();
        counts.clear();
        changed.clear();
        const fragment = document.createDocumentFragment();
        const closed = query ? filteredFolded : folded;
        for (const section of sections) {
            const { group, members } = section;
            const matches = query ? members.filter(r => r.search.includes(query) ||
                (r.textIndex ??= String(r.content).toLowerCase()).includes(query)) : members;
            if (!matches.length)
                continue;
            const container = h('section', { class: 'zero-edit-section' });
            const info = { rows: matches, single: group.single, on: 0, node: document.createTextNode('') };
            if (!query)
                for (const row of matches) {
                    if (enabled(row))
                        info.on++;
                    let owners = counts.get(row.index);
                    if (!owners)
                        counts.set(row.index, owners = []);
                    owners.push(info);
                }
            paintTotal(info);
            const header = h('button', { type: 'button', class: 'zero-edit-group' }, h('span', { text: group.name }), h('small', {}, info.node));
            const body = h('div', { class: 'zero-edit-rows' });
            function paint() {
                body.hidden = closed.has(section);
                header.setAttribute('aria-expanded', String(!body.hidden));
                if (body.hidden || body.childElementCount)
                    return;
                const markup = matches.map(row => '<label class="zero-edit-row' + (changes.has(row.id) ? ' is-changed' : '') + '"><span class="zero-edit-name">' +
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
                else {
                    keepVisible(container);
                    closed.add(section);
                }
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
    function detached() { return editor.parentElement === side; }
    function keepVisible(node) {
        const host = detached() ? side : scroller;
        if (!host.scrollTop)
            return;
        if (node === bar && bar.parentElement === dock)
            node = list;
        const delta = node.getBoundingClientRect().top - host.getBoundingClientRect().top
            - (detached() ? side.firstElementChild.offsetHeight + bar.offsetHeight : dock.offsetHeight);
        if (delta < -1)
            host.scrollTop += delta;
    }
    function filter() {
        clearTimeout(timer);
        const next = search.value.trim().toLowerCase();
        if (query === next)
            return;
        query = next;
        filteredFolded.clear();
        render();
        if (detached())
            side.scrollTop = 0;
        else
            keepVisible(bar);
    }
    search.oninput = e => { clearTimeout(timer); if (!e.isComposing)
        timer = setTimeout(filter, 120); };
    search.oncompositionend = () => { clearTimeout(timer); timer = setTimeout(filter, 120); };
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
    reset.onclick = () => {
        for (const id of [...changes.keys()]) {
            const row = byId.get(id);
            if (row)
                updateRow(row, row.base);
        }
        changes.clear();
        updateStatus();
    };
    save.onclick = () => {
        if (!changes.size)
            return;
        try {
            SnapshotManager.saveSwitches(snap, base, changes);
            base = snap.entries;
            for (const id of changes.keys()) {
                const row = byId.get(id);
                if (!row)
                    continue;
                row.base = enabled(row);
                if (row.added)
                    byIndex.get(row.index)?.closest('label')?.querySelector('small')?.remove();
                row.added = false;
                byIndex.get(row.index)?.closest('label')?.classList.remove('is-changed');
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
    let focusButton;
    const caption = h('div', { class: 'zero-side-head' }, h('strong', { text: snap.name }));
    function setFocus(on) {
        focused = on;
        panel.closest('.zero-modal').classList.toggle('zero-focusing', on);
        place();
        (on ? caption.querySelector('button') : focusButton)?.focus({ preventScroll: true });
    }
    if (phone) {
        focusButton = h('button', { type: 'button', class: 'zero-edit-focus', title: __xT("pFo_x3gEwA1"), 'aria-label': __xT("pFo_x3gEwA1"),
            html: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5"/></svg>' }, __xT("hTqnF2"));
        dock.append(focusButton);
        focusButton.onclick = () => setFocus(true);
        caption.prepend(h('button', { type: 'button', text: __xT("mKVPGxvqEVx"), onclick: () => setFocus(false) }));
    }
    function releaseDock() {
        if (!actions || bar.parentElement !== dock)
            return;
        dock.after(actions);
        editor.prepend(bar);
    }
    function place(initial = false) {
        if (focused || panel.split) {
            releaseDock();
            side.replaceChildren(caption, editor);
            side.hidden = false;
            side.scrollTop = 0;
        }
        else {
            if (actions)
                dock.append(actions, bar);
            card.append(editor);
            side.replaceChildren();
            side.hidden = true;
        }
        if (!initial)
            measure();
    }
    panel.editor = { card, detached, place, back() {
            if (!focused)
                return false;
            setFocus(false);
            return true;
        }, close(restore) {
            editingPanel = null;
            clearTimeout(timer);
            observer?.disconnect();
            panel.editor = null;
            if (focused)
                panel.closest('.zero-modal').classList.remove('zero-focusing');
            focusButton?.remove();
            if (restore && !detached()) {
                const delta = card.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
                if (delta < 0)
                    scroller.scrollTop += delta;
            }
            side.replaceChildren();
            side.hidden = true;
            releaseDock();
            editor.remove();
            card.classList.remove('is-editing');
            card.style.removeProperty('--edit-head');
            title.setAttribute('aria-expanded', 'false');
            wrap?.classList.remove('editing-snapshot');
            panel.classList.remove('editing-snapshot');
            if (restore)
                title.focus({ preventScroll: true });
        } };
    card.classList.add('is-editing');
    wrap?.classList.add('editing-snapshot');
    panel.classList.add('editing-snapshot');
    title.setAttribute('aria-expanded', 'true');
    place(true);
    updateStatus();
    render();
    function measure() {
        const height = dock.offsetHeight + 'px';
        if (card.style.getPropertyValue('--edit-head') !== height)
            card.style.setProperty('--edit-head', height);
        if (detached()) {
            const top = caption.offsetHeight + bar.offsetHeight + 'px';
            if (side.style.getPropertyValue('--side-top') !== top)
                side.style.setProperty('--side-top', top);
        }
    }
    if (typeof ResizeObserver === 'function') {
        observer = new ResizeObserver(measure);
        observer.observe(dock);
        observer.observe(bar);
    }
    measure();
    if (anchor !== null)
        scroller.scrollTop += title.getBoundingClientRect().top - anchor;
}
