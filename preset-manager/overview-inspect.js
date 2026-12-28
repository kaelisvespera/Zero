import { T as __xT } from "../textTable.js?v=1.1.29";
import { GroupManager } from "../qr-snapshot/state.js?v=1.1.29";
import { update } from "./pc-work.js?v=1.1.29";
import { showComparisonDetail, showManualLinksManager, showContrastSummaryModal, pruneManualLinks } from "./contrast.js?v=1.1.29";
import { inspectIssue, installCheckTools, entryChecks } from "./check-tools.js?v=1.1.29";
import { getPresetRegexScripts } from "./utils.js?v=1.1.29";
import { compareEntries } from "./contrast.js?v=1.1.29";
import { textDiff } from "./text-diff.js?v=1.1.29";
import { Checker } from "./checker.js?v=1.1.29";
import { inspectStructure } from "./integrity.js?v=1.1.29";
import { getPresetPrompts } from "./utils.js?v=1.1.29";
import { caption, empty, esc, groupHeading, head, segments, selectSegment } from "./overview-ui.js?v=1.1.29";
const mountRows = new WeakMap();
function renderGroups(list, visible, item, group, state) {
    if (!visible.length) {
        list.innerHTML = empty(__xT("zo615rLF1p0sj-QQlv_-AuJ7jqsj_2"));
        return;
    }
    if (!state.grouped) {
        list.innerHTML = visible.map(item).join('');
        return;
    }
    const groups = new Map();
    for (const i of visible) {
        const name = group(i);
        if (!groups.has(name))
            groups.set(name, []);
        groups.get(name).push(i);
    }
    const sections = document.createDocumentFragment();
    for (const [name, entries] of groups) {
        const fold = document.createElement('details');
        fold.className = 'mg-group z8-fold';
        fold.innerHTML = groupHeading(name, entries.length + __xT("Wi0UJ2"));
        const mount = () => fold.insertAdjacentHTML('beforeend', entries.map(item).join(''));
        if (state.expanded.has(name)) {
            fold.open = true;
            mount();
        }
        else
            mountRows.set(fold, mount);
        sections.append(fold);
    }
    list.replaceChildren(sections);
}
function groupTools(state, draw, list) {
    state.expanded ??= new Set();
    list.addEventListener('toggle', e => {
        if (!e.target.matches('.z8-fold'))
            return;
        const fold = e.target, name = fold.querySelector('.mg-group-name').textContent;
        if (fold.open) {
            state.expanded.add(name);
            mountRows.get(fold)?.();
            mountRows.delete(fold);
        }
        else
            state.expanded.delete(name);
    }, true);
    const toggle = [label(), () => { state.grouped = !state.grouped; toggle[0] = label(); draw(); }];
    function label() { return state.grouped ? __xT("cm8JDm65r91j2K") : __xT("cmnrNdLRr91j2K"); }
    function all(open) {
        if (!state.grouped)
            toggle[1]();
        for (const group of list.querySelectorAll('.z8-fold'))
            group.open = open;
    }
    return [toggle, [__xT("Y6s_TKd4I41"), () => all(true)], [__xT("Y6s_TZ4Tp4c"), () => all(false)]];
}
const marks = { same: [__xT("b08fGdFp"), ''], changed: [__xT("2i5mAbto"), 'st-warn'], onlyA: [__xT("WNWGjz"), 'st-del'], onlyB: [__xT("Z_TV92"), 'st-add'] };
function detail(x, a, b, mobile) {
    const parts = textDiff(String(x.a?.content ?? ''), String(x.b?.content ?? ''));
    const part = (key, side, name, css) => {
        const p = x[key];
        const html = !p ? __xT("yFkeJ3g4CvG8JKwYH8Fjw0") : parts.map(r => !r[key] ? '' : r.same ? esc(r[key]) : `<span class="inline-${css}">${esc(r[key])}</span>`).join('') || __xT("v8XE5ZuaT1qRj9GO");
        const label = side + __xT("3FDRl_lT") + name + (p ? ' / ' + (p.name || p.identifier) : '');
        return `<section class="z8-side"><div class="panel-meta" title="${esc(label)}">${esc(label)}</div>
            <div class="preview-block" tabindex="0" aria-label="${side}${__xT("uwofxVeHYHbcsz")}${html}</div></section>`;
    };
    return `<div class="panel-head"><div><h2 class="panel-title">${esc(x.name)}</h2>
        <div class="panel-meta">${esc(x.a ? x.left : x.right)}${__xT("3FDRl_lT")}${x.changes.join(__xT("hr3")) || marks[x.kind][0]}</div></div>
        ${mobile ? __xT("I-SZ2SVwlR9dGXSdWx3NI3d73EhIhAtru4jiepUISkM8KXlfU9lo8W3AZx5cHfozdb1DRptLBwkW3tkZachyC-AG60dFyl9JYaszMuqSxiaftIV1Ob49mWTLQ60") : ''}</div>
        <div class="panel-body z8-pair">${part('a', 'A', a, 'del')}${part('b', 'B', b, 'add')}</div>`;
}
const total = title => head(title, `<div class="pair-end"><span class="panel-meta num"></span></div>`);
export async function comparePage(page) {
    const { main, picker, pick, mobile, signal, state: s } = page;
    const catalog = JSON.stringify(page.names);
    if (catalog !== s.catalog) {
        pruneManualLinks(page.names);
        s.catalog = catalog;
    }
    const a = pick('left'), b = pick('right', a);
    s.filter ??= 'all';
    const field = (side, key, name) => `<label class="field-inline"><span class="field-label">${side}</span>${picker(key, __xT("015IU4rzcpj7sz") + side, name)}</label>`;
    main.innerHTML = `<div class="control-bar">${field(__xT("8F5gV0"), 'left', a)}${field(__xT("8uU-aK"), 'right', b)}
        ${segments('filter', [['all', __xT("vNFnf2")], ['diff', __xT("U2ufGdFp")], ['onlyB', __xT("Z_TV92")], ['onlyA', __xT("WNWGjz")]], s.filter)}</div>
        <div class="split-grid"><section class="group-panel">${total(__xT("w3RiU9QxIV1"))}<div class="list-rows">${empty(__xT("yUn4OLjCGUjmhHHh8s2"))}</div></section>
        <section class="group-panel" data-detail hidden></section></div>`;
    const list = main.querySelector('.list-rows'), pane = main.querySelector('[data-detail]');
    if (!b || a === b) {
        list.innerHTML = empty(__xT("Vn0cOo9RH4-hm62lHa5_O_1A6z1"));
        return;
    }
    page.actions.push([__xT("irCi1eAUgyJ7Wcg4tCc"), () => { page.select('left', b); page.select('right', a); page.redraw(); }]);
    const result = await compareEntries(a, b, signal);
    if (signal.aborted)
        return;
    const rows = result.allItems;
    for (const x of rows)
        x.name = x.a?.name || x.b?.name || x.idA || x.idB;
    let scroll = 0, selected, filtered = [];
    if (s.pair !== JSON.stringify([a, b])) {
        s.pair = JSON.stringify([a, b]);
        s.expanded = new Set();
        s.id = null;
        s.search = '';
    }
    function query() {
        const box = page.sheet(__xT("L619Y9sf0LFHnSPW"), __xT("K6qDKIKRvnM3Mb01Stc6RmjOKM7soIVofdUtnWRwYJz-0pgU_xhnAQFxZHWSmFE8fD-MbKG1J34PZQocMDSPpDKV-j7U9E8cZpCAm9KDJqutxjzAuyGaKzSeoHeM7IwLRWmDA4S_45bzmvk18GX7hENQ-mR-1Dqe0Rk6pG8WzkqIzaU2") + esc(s.search) + '">', __xT("Lk4igEKK46fiO4YNx1T0LT64PYfJa34U_SpAPyFidthSddBIbyvT4sxGDjtM3No0gfNPx8mFeX4GW50ZgZLrHi_ZZst971B9bY5oTNUinSXoFIOkVymfNRtfZQmjmHRc6gMJctFVmQl_7yYUgd-BTsaiiyQStiJ4suPS1VsFxwfJ1v6BShucz04fZgV6MdnCynI_Gd8awjgYc-WlplXwp43tURWkNie9Talbk7gRNKH8nGEpXrgNPeidzfuUqeDryOHUOg83mi0kLwPAI1oZ_e9aY_b"));
        const input = box.querySelector('input');
        const run = value => { s.search = value.trim().toLowerCase(); page.dismiss(); draw(); };
        box.querySelector('[data-clear]').onclick = () => run('');
        box.querySelector('[data-search]').onclick = () => run(input.value);
        input.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing)
            run(input.value); };
    }
    function close() {
        list.parentElement.hidden = false;
        pane.hidden = true;
        pane.replaceChildren();
        main.scrollTop = scroll;
        list.querySelector('.is-selected')?.focus({ preventScroll: true });
    }
    function preview(index, btn) {
        selected = index;
        const x = rows[selected];
        list.querySelector('.is-selected')?.classList.remove('is-selected');
        btn?.classList.add('is-selected');
        s.id = x.idA ?? x.idB;
        pane.innerHTML = detail(x, a, b, mobile);
        const compare = document.createElement('button');
        compare.className = 'z4-more';
        compare.textContent = __xT("z18TRX6N2xplb0");
        compare.onclick = () => showComparisonDetail(filtered.indexOf(selected), filtered.map(i => rows[i]));
        pane.querySelector('.panel-head').append(compare);
        pane.hidden = false;
        if (mobile) {
            scroll = main.scrollTop;
            list.parentElement.hidden = true;
            main.scrollTop = 0;
            pane.querySelector('[data-list]').onclick = close;
        }
    }
    function draw() {
        let count = 0;
        if (mobile && !pane.hidden)
            close();
        list.classList.toggle('z4-list-big', rows.length > 60);
        let chosen;
        filtered = [];
        for (const [i, x] of rows.entries()) {
            if (s.search && ![x.name, x.b?.name, x.a?.content, x.b?.content].some(t => String(t ?? '').toLowerCase().includes(s.search)))
                continue;
            if (s.filter !== 'all' && (s.filter === 'diff' ? x.kind === 'same' : s.filter !== x.kind))
                continue;
            if ((x.idA ?? x.idB) === s.id)
                chosen = count;
            count++;
            filtered.push(i);
        }
        selected = filtered[chosen ?? 0];
        renderGroups(list, filtered, i => {
            const x = rows[i];
            const [mark, css] = marks[x.kind];
            return `<button class="list-row${selected === i ? ' is-selected' : ''}" data-diff-select="${i}">${caption(x.name, s.grouped ? '' : x.a ? x.left : x.right)}<span class="row-aside ${css}">${mark}</span></button>`;
        }, i => rows[i].a ? rows[i].left : rows[i].right, s);
        main.querySelector('.panel-meta').textContent = count + __xT("Wi0UJ2");
        if (!mobile) {
            pane.hidden = false;
            if (count)
                preview(selected, list.querySelector('.is-selected'));
            else
                pane.innerHTML = empty(__xT("_DmS6eG5kT1bm3T2OXMFj1rXnTWusEu5"));
        }
    }
    list.onclick = e => { const btn = e.target.closest('[data-diff-select]'); if (btn)
        preview(+btn.dataset.diffSelect, btn); };
    main.querySelector('.segmented').onclick = e => {
        const btn = e.target.closest('[data-filter]');
        if (btn && s.filter !== btn.dataset.filter) {
            s.filter = btn.dataset.filter;
            selectSegment(btn);
            draw();
        }
    };
    page.actions.push([__xT("FAwMZGHyF9x"), query], ...groupTools(s, draw, list), [__xT("eh-_ltp3x3z"), showManualLinksManager], [__xT("nl3CMGp5Jfj"), () => page.go('regex', { field: 'regex', name: a, compare: b })], [__xT("nl3CMu_SVYW"), () => showContrastSummaryModal(a, b, rows)], [__xT("CglqOinyxDMsreX4FtsGbL5ZWjK"), () => update(filtered.map(i => rows[i]), a, b, false, page.refresh)], [__xT("CglqOinyxDMsreP4FtsGbL5ZWWK"), () => update(filtered.map(i => rows[i]), a, b, true, page.refresh)]);
    draw();
}
function diagnostics(raw, local, prompts) {
    const locations = [], checks = inspectStructure(raw, local, locations);
    const data = [];
    if (!checks)
        data.push({ name: __xT("GFmscVsp64sRJKuN9OJwe0"), issue: true, sub: __xT("6KcOs7W5O8L2n0pvAwZ") });
    for (const [name, problems] of checks || []) {
        if (!problems.length)
            data.push({ name, sub: __xT("AnZ9NEmYeWxqw2") });
        problems.forEach((sub, i) => {
            const loc = name === __xT("NMddD4nGsD0_Rz") ? locations[i] : null;
            data.push({ name, sub, issue: true, entry: loc && raw.prompts[loc.index] });
        });
    }
    const { xml, allVars } = Checker.performCheck(prompts);
    if (!xml.length)
        data.push({ name: __xT("sQd3h2Y7gx-DcZPp"), sub: __xT("ytBbeSashNsj-iukqCoZtErpXvzxN0") });
    for (const row of xml)
        data.push({ name: row.name, sub: row.errors.join(__xT("3FDRl_lT")), issue: true, entry: row.entry, xml: row });
    if (!allVars.length)
        data.push({ name: __xT("66FtTAdC6D3"), sub: __xT("AnZ9NEmYeWxqw2") });
    for (const v of allVars) {
        const first = Object.values(v.occurrences).find(x => x.length)?.[0];
        data.push({ name: __xT("WrcSRisx8db7sz") + v.name, issue: v.isProblem, entry: first?.entry, variable: v,
            sub: `${__xT("FltF_AgNkZz")}${v.initCount}${__xT("2QrW53BdnIFVofb8")}${v.setCount}${__xT("2QrW53BdyLk1oVb8")}${v.addCount}${__xT("2QrW53Bdl2Zqowb8")}${v.getCount}${__xT("WiOuaK")}` });
    }
    for (const rule of getPresetRegexScripts(raw)) {
        const rawPattern = String(rule.findRegex ?? '');
        const parts = rawPattern.match(/^\/([\s\S]*)\/([a-z]*)$/i);
        let bad = !rawPattern;
        try {
            new RegExp(parts?.[1] ?? rawPattern, parts?.[2] ?? '');
        }
        catch {
            bad = true;
        }
        data.push({ name: bad ? __xT("0azz2qd4Z8Gk-kCk") : rule.disabled ? __xT("ZQ0ZQ2cItjGCEmrlwa1VORa5BsK") : __xT("euAtGCoahw9RjRIEeOvgl2"),
            target: 'regex', key: rule.id || rule.scriptName, issue: bad || rule.disabled,
            sub: __xT("NML-Nesx8db7sz") + rule.scriptName + __xT("3FDRl_lT") + (bad ? __xT("GJmpKsAHiZMIEY2dFoEBgBSnI3tCnTyibODUMOVAjj8xu-c0") : rule.disabled ? __xT("CZsTNelmBBhCeK") : __xT("UDgoFN4gyGbn30kjAYrPiO0e")) });
    }
    entryChecks(data, raw, prompts);
    return { data, allVars };
}
export async function checkPage(page) {
    const { main, picker, pick, pm, signal, redraw, state: s } = page;
    const name = pick('check');
    main.innerHTML = `<div class="control-bar">${picker('check', __xT("JvsxCdvPyhr"), name)}</div>
        <section class="group-panel">${head(__xT("fj8TNCOiK8L4IsOP"), '<span class="panel-meta num"></span>')}
        <div class="list-rows">${empty(__xT("NMLolHm0CJW3Fz"))}</div></section>`;
    const prompts = await getPresetPrompts(name);
    if (signal.aborted)
        return;
    const { data, allVars } = diagnostics(pm.getCompletionPresetByName(name), SillyTavern.getContext().extensionSettings.zero?.groups?.[name], prompts);
    const issues = data.filter(x => x.issue).length;
    s.filter ??= issues ? 'issues' : 'all';
    main.querySelector('.control-bar').insertAdjacentHTML('beforeend', segments('scope', [
        ['issues', __xT("mHWATxZzYPbCsz") + issues + ')'], ['all', __xT("tAYOKBCEK8L1N4A8") + data.length + ')']
    ], s.filter) + `${__xT("MoEYOgYMwv7oP4EbqQUG3sNYvqc4gov8rz5IdOHkklmedNVGtNapkBjKAFimrxk-eYL95DDOho57t0cgabFW1KLr5u_5YzWLkVSoN8v1s4MZVRbAZpg8Jslc0XQf7xaj_3xVDM949Ek6hvKSxXLRZu45")}${issues}${__xT("f5GXp89qu94G9B85W_SSXbfq8z1fT66x")}`);
    const list = main.querySelector('.list-rows');
    function draw() {
        const visible = data.flatMap((x, i) => s.filter === 'issues' && !x.issue ? [] : [i]);
        main.querySelector('.panel-head .num').textContent = visible.length + __xT("Wi0uhK");
        list.classList.toggle('z4-list-big', visible.length > 60);
        const item = i => {
            const x = data[i], target = x.target || 'manage';
            return `<div class="list-row">
                <div class="row-main"><div class="row-title"><span class="${x.issue ? 'st-warn' : 'st-ok'}">${x.issue ? __xT("HebyGfFJ") : __xT("FEt28K")}${__xT("JaZv_J7ABPqmrgd4O71OrFtZ2BK")}${esc(x.name)}</div>
                    <div class="row-sub">${esc(name)}${__xT("3FDRl_lT")}${esc(x.sub)}</div></div>
                <div class="row-aside">${x.variable || x.xml || x.entry ? `<button class="z4-more" data-fix="${i}${__xT("EboeF0vaX12MSw0hwokqvOBNq-BZFrdZCwr")}` : ''}
                    <button class="z4-btn" data-target="${target}" data-locate="${i}${__xT("8I-5PwIuDnquUnaZdD7pgK0fiV4TJybTPaQoMEPLRDhw-XbMOuIe2auaYkwfJ70tvT2")}`;
        };
        renderGroups(list, visible, item, i => data[i].target === 'regex' ? __xT("BSPsVz") : groupById.get(String(data[i].entry?.identifier)) || __xT("NKklG9u4"), s);
    }
    const groupById = new Map(GroupManager.get(name).flatMap(g => g.ids.map(id => [String(id), g.name])));
    main.onclick = e => {
        const btn = e.target.closest('button');
        if (!btn)
            return;
        if (btn.dataset.scope) {
            s.filter = btn.dataset.scope;
            selectSegment(btn);
            draw();
        }
        if (btn.hasAttribute('data-fix'))
            return inspectIssue(page, name, prompts, allVars, data[btn.dataset.fix]);
        if (btn.hasAttribute('data-locate')) {
            const x = data[btn.dataset.locate];
            if (x.target === 'regex')
                page.go('regex', { field: 'regex', name, key: x.key });
            else
                page.go('manage', { key: name, entry: x.entry?.identifier });
        }
    };
    page.actions.push([__xT("oDmICfVdhqZ"), redraw], ...groupTools(s, draw, list));
    installCheckTools(page, name, prompts, allVars);
    draw();
}
