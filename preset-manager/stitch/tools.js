import { T as __xT } from "../../textTable.js?v=1.2.0";
import { UiStateManager } from "../../core/storage/settings.js?v=1.2.0";
import { StitchOrigins } from "../../core/presets/metadata.js?v=1.2.0";
import { openContextMenu } from "../../shared/ui/context-menu.js?v=1.2.0";
import { performBatchDelete, performSingleClone } from "./entries.js?v=1.2.0";
import { showMoveModal } from "./move.js?v=1.2.0";
import { showCollectModal } from "../manage/collect.js?v=1.2.0";
import { showBindRegexModal } from "../regex/bindings.js?v=1.2.0";
import { showInjectVariableModal } from "../editor/inject.js?v=1.2.0";
import { esc, search, empty, caption, head } from "../../shared/ui/controls.js?v=1.2.0";
export function joinCommands(page, { source, chosen, visible, selected, change, redraw, clear }) {
    const { name } = source;
    const edit = row => import("../editor/quick.js?v=1.2.0").then(m => m.openQuickEditor(name, row.name, row.id, row.index));
    const tools = rows => {
        const items = rows.map(r => r.p), single = items.length === 1;
        const actions = [
            [__xT("HpRBc0"), 'star', () => showCollectModal(items, name)],
            [__xT("k_GT_ep5Jfj"), 'link', () => showBindRegexModal(items, name, page.refresh)],
            [__xT("8blnVz"), 'sort', () => showMoveModal(items, name)]
        ];
        if (single)
            actions.unshift([__xT("phnF8K"), 'pencil', () => edit(rows[0])], [__xT("JAjxlj4NsSA"), 'code', () => showInjectVariableModal(items[0], name, page.refresh)], [__xT("-u_XVz"), 'clone', () => page.save(() => performSingleClone(items[0], name))]);
        if (!items.some(p => p.marker || p.system_prompt))
            actions.push([__xT("WNWGjz"), 'trash-can', () => page.save(async () => {
                    if (!confirm(__xT("GafYg2") + name + __xT("tXVPl-vikZz") + items.length + __xT("23aMbW-vklELohszX_Bqznn9CDpVa0")))
                        return;
                    await performBatchDelete(items, name);
                    page.refresh();
                })]);
        return actions;
    };
    const list = page.main.querySelector('.list-rows');
    const rowAt = el => visible().find(r => String(r.i) === el.closest('[data-preview]')?.dataset.preview);
    if (!page.mobile)
        list.oncontextmenu = e => {
            const pair = rowAt(e.target);
            if (!pair)
                return;
            const items = tools(chosen.has(pair.key) ? selected() : pair.g.rows);
            openContextMenu(e, items.map(([label, icon, run]) => ({ label, icon, run, danger: label === __xT("WNWGjz") })), e.target);
        };
    const batch = () => {
        const items = tools(selected());
        const box = page.sheet(__xT("esHgmsdfzlIsdjxonZ2") + selected().length + __xT("Wi0uhK"), '<div class="z8-actions">' + items.map(([label], i) => `<button class="z4-btn" data-run="${i}">${label}</button>`).join('') + '</div>');
        box.onclick = e => {
            const button = e.target.closest('[data-run]');
            if (!button)
                return;
            page.dismiss(false);
            items[button.dataset.run][2]();
        };
    };
    const range = () => {
        const rows = visible(), indices = rows.flatMap((r, i) => chosen.has(r.key) ? [i] : []);
        if (indices.length < 2)
            return toastr.info(__xT("1NL264l6kTHuu3LW7yHgtWrEp_5LWLCB"));
        for (const row of rows.slice(indices[0], indices.at(-1) + 1))
            chosen.add(row.key);
        change();
    };
    const s = page.state;
    page.actions.push([__xT("tABKKgNIEI9JoHuu"), () => { for (const row of visible())
            chosen.add(row.key); change(); }], [__xT("D32KKgNIEI9JoHuu"), () => { for (const row of visible())
            if (!chosen.delete(row.key))
                chosen.add(row.key); change(); }], [__xT("mTFfRqQlnkz"), range, () => chosen.size < 2], [s.only ? __xT("sbg6PG43a_z") : __xT("JTpFUvOxnkz"), () => { s.only = !s.only; redraw(); }], [__xT("03z6PpU_aqj"), clear], [__xT("wAjMwy8pIUqZ89oU"), batch, () => !chosen.size], [s.split ? __xT("STV5lEybB5i1NMr8") : __xT("E_2bIWk40Jrwn8yjdxBbhK"), () => { s.split = !s.split; page.redraw(); }]);
}
export function targetList(page, target, grouped, insert, drag) {
    const { main, state: s, mobile, signal } = page;
    const slot = main.querySelector('[data-target-list]');
    if (!slot || !target)
        return;
    const prefs = UiStateManager.get();
    const origins = StitchOrigins.get(target.name);
    const rows = target.rows;
    slot.innerHTML = head(__xT("qSgE4lWkP1z"), __xT("2vOvjJ-RIMenJFx4q0DnDi5TcieREcea4XET_4U0KZwYw699G9LdFFeUlUTzOdWfEx_bXKBRK0AoDC5_U8-o6BPAXkv2tvYeagKoZSWJjebV5CiFgk0fmWB7JKq0d2e1O1zZtgUN2WWx7OT7t2xnlhXABX7CChpm_GioXbbm164XOt6KccgVas8fYV-740_MRUE6a2")) + __xT("FVGSADz8EmsrpXvb_dffwFs1CRQ7cyCmLFefS3sLwsyqRmY8wBRmrd4d0K5M3NVaBYDYDB2xHzEG3bXTo0gvS4GFjLLavbPu4J0NeltIgN1zdT6Ylu_HIkrJbXzRHfPTzgHdbLowaIWoriQDSqtsWDjuzex_7ZQKqyBof8bVaQeMxORmOILWlETyNRUXtzCqH9QUbKLVb-AyumHJgM_L2c1lvWyP51nXAi2TGG0lfEeqg_ol0O3l64lhqfeO_FqRMsFdC5LFk1uUSJGWSsvgnVU6wCqOL5ADxQ9DTKPHbBb");
    const list = slot.querySelector('.list-rows'), tracked = slot.querySelector('[data-tracked]');
    let q = '';
    function paint() {
        const html = [];
        let last = null;
        const row = (index, name, sub, place) => `<div class="list-row z8-target" data-position="${esc(place)}">
            <button data-read="${index}">${caption(name, sub)}${__xT("uMzIhpCmaqFV-LL4eaxIaVrTaVs-4nHhDm7aDTGQNnsjAXB5osmEXjFLSYd9_PCU2IVvaBD95d-xfY0ldUngJWRFautP7zjudQmpdHaKBh1otFrEaQQZR0Nu5PdxUglSLd0GV6BuNN7spjDe4cAZw81y1wuSW0UDK7EfMCVXwT0fZbCU6QClqGi3")}${esc(name)}${__xT("DBj3vwIBSxfv4azq2ItSQBVyWS8skrWdWW8UoGI5J94DGv_IPv-34KlEqOr")}`;
        for (const r of rows) {
            if (tracked.checked && !Object.hasOwn(origins, r.id) && !r.id.startsWith('system_prompt_zero_'))
                continue;
            if (q && ![r.name, r.p.content, r.group?.name].some(t => String(t ?? '').toLowerCase().includes(q)))
                continue;
            if (r.group && r.group !== last && (grouped || prefs.stitchGroupByPresetGroup !== false)) {
                html.push(row(r.index, r.group.name, __xT("rA5VZO_J8VK"), 'g:' + r.group.id));
            }
            last = r.group;
            if (!grouped)
                html.push(row(r.index, r.name, r.group?.name || __xT("NKklG9u4"), 'r:' + r.id));
            else if (!r.group)
                html.push(row(r.index, r.name, __xT("NKklG9u4"), 'r:' + r.id));
        }
        list.innerHTML = html.join('') || empty(__xT("7siWHLjCGUJC0YXiwfc"));
    }
    paint();
    search(slot.querySelector('input[type=search]'), v => { q = v; paint(); }, signal);
    tracked.onchange = paint;
    list.onclick = e => {
        const el = e.target.closest('[data-position]');
        if (!el)
            return;
        if (e.target.closest('[data-add]'))
            return insert(el.dataset.position, !mobile && prefs.pcInstantInsert !== false);
        const r = rows[el.querySelector('[data-read]').dataset.read];
        const content = el.dataset.position.startsWith('g:') ? rows.filter(x => x.group === r.group) : [r];
        page.sheet(content.length === 1 ? r.name : r.group.name, content.map(x => `<div class="entry-copy"><b>${esc(x.name)}</b><p>${esc(x.p.content)}</p></div>`).join(''));
    };
    if (!mobile) {
        list.ondragover = e => { if (drag() && e.target.closest('[data-position]'))
            e.preventDefault(); };
        list.ondrop = e => {
            const el = e.target.closest('[data-position]');
            if (!el || !drag())
                return;
            e.preventDefault();
            insert(el.dataset.position, prefs.pcInstantInsert !== false, drag());
        };
        return;
    }
    const divider = main.querySelector('.z8-divider'), grid = slot.parentElement;
    const resize = value => {
        s.ratio = Math.max(25, Math.min(75, Math.round(value)));
        grid.style.setProperty('--part', s.ratio + '%');
        divider.setAttribute('aria-valuenow', s.ratio);
    };
    const landscape = matchMedia('(min-width:640px) and (max-height:540px)');
    const orient = () => divider.setAttribute('aria-orientation', landscape.matches ? 'vertical' : 'horizontal');
    orient();
    landscape.addEventListener('change', orient, { signal });
    resize(s.ratio ?? 50);
    divider.onpointerdown = e => divider.setPointerCapture(e.pointerId);
    divider.onpointermove = e => {
        if (!divider.hasPointerCapture(e.pointerId))
            return;
        const rect = grid.getBoundingClientRect();
        resize(landscape.matches ? (e.clientX - rect.left) * 100 / rect.width : (e.clientY - rect.top) * 100 / rect.height);
    };
    divider.onkeydown = e => {
        const arrows = landscape.matches ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
        if (!arrows.includes(e.key))
            return;
        e.preventDefault();
        resize(s.ratio + (e.key === arrows[0] ? -5 : 5));
    };
}
