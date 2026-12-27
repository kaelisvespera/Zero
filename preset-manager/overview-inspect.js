import { T as __xT } from "../textTable.js?v=1.1.24";
import { compareEntries } from "./contrast.js?v=1.1.24";
import { textDiff } from "./text-diff.js?v=1.1.24";
import { Checker } from "./checker.js?v=1.1.24";
import { inspectStructure } from "./integrity.js?v=1.1.24";
import { getPresetPrompts } from "./utils.js?v=1.1.24";
import { caption, empty, esc, head, more, segments, selectSegment } from "./overview-ui.js?v=1.1.24";
const marks = { same: [__xT("b08fGdFp"), ''], changed: [__xT("2i5mAbto"), 'st-warn'], onlyA: [__xT("WNWGjz"), 'st-del'], onlyB: [__xT("Z_TV92"), 'st-add'] };
function detail(x, a, b, mobile) {
    const parts = textDiff(String(x.a?.content ?? ''), String(x.b?.content ?? ''));
    const part = (key, side, name, css) => {
        const p = x[key];
        const html = !p ? __xT("yFkeJ3g4CvG8JKwYH8Fjw0") : parts.map(r => !r[key] ? '' : r.same ? esc(r[key]) : `<span class="inline-${css}">${esc(r[key])}</span>`).join('') || __xT("v8XE5ZuaT1qRj9GO");
        return `<div class="panel-meta">${side}${__xT("3FDRl_lT")}${esc(name)}${p ? ' / ' + esc(p.name || p.identifier) : ''}</div><div class="preview-block">${html}</div>`;
    };
    return `<div class="panel-head"><div><h2 class="panel-title">${esc(x.name)}</h2>
        <div class="panel-meta">${esc(x.a ? x.left : x.right)}${__xT("3FDRl_lT")}${x.changes.join(__xT("hr3")) || marks[x.kind][0]}</div></div>
        ${mobile ? __xT("I-SZ2SVwlR9dGXSdWx3NI3d73EhIhAtru4jiepUISkM8KXlfU9lo8W3AZx5cHfozdb1DRptLBwkW3tkZachyC-AG60dFyl9JYaszMuqSxiaftIV1Ob49mWTLQ60") : ''}</div>
        <div class="panel-body form-stack">${part('a', 'A', a, 'del')}${part('b', 'B', b, 'add')}</div>`;
}
const total = title => head(title, `<div class="pair-end"><span class="panel-meta num"></span>${more(__xT("hH51zc368XuXfMORKxZ"))}</div>`);
export async function comparePage({ main, picker, pick, mobile, signal, state: s }) {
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
    const result = await compareEntries(a, b, signal);
    if (signal.aborted)
        return;
    const rows = result.allItems;
    for (const x of rows)
        x.name = x.a?.name || x.b?.name || x.idA || x.idB;
    let scroll = 0;
    function close() {
        list.parentElement.hidden = false;
        pane.hidden = true;
        pane.replaceChildren();
        main.scrollTop = scroll;
        list.querySelector('.is-selected')?.focus({ preventScroll: true });
    }
    function preview(btn) {
        const x = rows[btn.dataset.diffSelect];
        list.querySelector('.is-selected')?.classList.remove('is-selected');
        btn.classList.add('is-selected');
        s.id = x.idA ?? x.idB;
        pane.innerHTML = detail(x, a, b, mobile);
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
        list.innerHTML = rows.map((x, i) => {
            if (s.filter !== 'all' && (s.filter === 'diff' ? x.kind === 'same' : s.filter !== x.kind))
                return '';
            if ((x.idA ?? x.idB) === s.id)
                chosen = count;
            count++;
            const [mark, css] = marks[x.kind];
            return `<button class="list-row" data-diff-select="${i}">${caption(x.name, x.a ? x.left : x.right)}<span class="row-aside ${css}">${mark}</span></button>`;
        }).join('') || empty(__xT("zo615rLF1p0sj-QQlv_-AuJ7jqsj_2"));
        main.querySelector('.panel-meta').textContent = count + __xT("Wi0UJ2");
        if (mobile && count)
            list.children[chosen ?? 0].classList.add('is-selected');
        if (!mobile) {
            pane.hidden = false;
            if (count)
                preview(list.children[chosen ?? 0]);
            else
                pane.innerHTML = empty(__xT("_DmS6eG5kT1bm3T2OXMFj1rXnTWusEu5"));
        }
    }
    list.onclick = e => { const btn = e.target.closest('[data-diff-select]'); if (btn)
        preview(btn); };
    main.querySelector('.segmented').onclick = e => {
        const btn = e.target.closest('[data-filter]');
        if (btn && s.filter !== btn.dataset.filter) {
            s.filter = btn.dataset.filter;
            selectSegment(btn);
            draw();
        }
    };
    draw();
}
function diagnostics(raw, local, prompts) {
    const locations = [], checks = inspectStructure(raw, local, locations);
    if (!checks)
        throw Error(__xT("UoZ0rtVwCfAVycnZMNYKC401iegXp6riX7abVu4Kp4r"));
    const output = [];
    for (const [name, problems] of checks) {
        if (!problems.length)
            output.push({ name, sub: __xT("AnZ9NEmYeWxqw2") });
        problems.forEach((sub, i) => {
            const loc = name === __xT("NMddD4nGsD0_Rz") ? locations[i] : null;
            output.push({ name, sub, issue: true, entry: loc && raw.prompts[loc.index], index: loc?.index });
        });
    }
    const { xml, variables } = Checker.performCheck(prompts);
    if (!xml.length)
        output.push({ name: __xT("sQd3h2Y7gx-DcZPp"), sub: __xT("ytBbeSashNsj-iukqCoZtErpXvzxN0") });
    for (const row of xml)
        output.push({ name: row.name, sub: row.errors.join(__xT("3FDRl_lT")), issue: true, entry: row.entry });
    if (!variables.length)
        output.push({ name: __xT("66FtTAdC6D3"), sub: __xT("AnZ9NEmYeWxqw2") });
    for (const v of variables) {
        const first = Object.values(v.occurrences).find(x => x.length)?.[0];
        output.push({ name: __xT("WrcSRisx8db7sz") + v.name, issue: true, entry: first?.entry,
            sub: `${__xT("FltF_AgNkZz")}${v.initCount}${__xT("2QrW53BdnIFVofb8")}${v.setCount}${__xT("2QrW53BdyLk1oVb8")}${v.addCount}${__xT("2QrW53Bdl2Zqowb8")}${v.getCount}${__xT("WiOuaK")}` });
    }
    return output;
}
export async function checkPage({ main, picker, pick, pm, signal, redraw, state: s }) {
    const name = pick('check');
    main.innerHTML = `<div class="control-bar">${picker('check', __xT("JvsxCdvPyhr"), name)}${more(__xT("sL2nDO6NxV4Xb0"))}</div>
        <section class="group-panel">${head(__xT("fj8TNCOiK8L4IsOP"), __xT("DF1Ej3NgtV5R9I9z9wvS8mDM-mWZ5NSqNK1XnfYUzaHbdkCjgom_tYPtoqnsNmNkRFrdhckYZyApmqAvu9YTupbNt0Mr-4uw83v5Z0rvg7EDMG4Rq7BmCrdia0pVbZKxEp3EEz"))}
        <div class="list-rows">${empty(__xT("NMLolHm0CJW3Fz"))}</div></section>`;
    const prompts = await getPresetPrompts(name);
    if (signal.aborted)
        return;
    const data = diagnostics(pm.getCompletionPresetByName(name), SillyTavern.getContext().extensionSettings.zero?.groups?.[name], prompts);
    const issues = data.filter(x => x.issue).length;
    s.filter ??= issues ? 'issues' : 'all';
    main.querySelector('.control-bar').insertAdjacentHTML('beforeend', segments('scope', [
        ['issues', __xT("mHWATxZzYPbCsz") + issues + ')'], ['all', __xT("tAYOKBCEK8L1N4A8") + data.length + ')']
    ], s.filter) + `${__xT("9TSpzyUkDNLEEtRQV9kAMTDWvncL65TeMtibtZ1UwHZmkMaVaBIjhEWS959NEQrxtU3kbEDT_5MURBlKIs8pDHtKvH8iRvrxDKXdE--TnA2PIvi-Ix1S6MQNKxS9d63v")}${issues}${__xT("f5GXp89qu94G9B85W_SSXbfq8z1fT66x")}`);
    const list = main.querySelector('.list-rows');
    function draw() {
        list.classList.toggle('z4-list-big', data.length > 60);
        list.innerHTML = data.map(({ issue, name, sub, entry }, i) => s.filter === 'issues' && !issue ? '' : `<div class="list-row">
            ${caption(name, sub)}<span class="row-aside"><span class="${issue ? 'st-warn' : 'st-ok'}">${issue ? __xT("HebyGfFJ") : __xT("FEt28K")}</span>
            ${entry ? `<button class="z4-btn" data-locate="${i}${__xT("EboeFaEeCU0MSw0hwokqvOBNq-BZFrdZCwr")}` : ''}</span></div>`).join('') || empty(__xT("n_MPnCSN22pulsgkdJZy3xCJ"));
    }
    main.onclick = e => {
        const btn = e.target.closest('button');
        if (!btn)
            return;
        if (btn.hasAttribute('data-recheck'))
            redraw();
        if (btn.dataset.scope) {
            s.filter = btn.dataset.scope;
            selectSegment(btn);
            draw();
        }
        if (btn.dataset.locate) {
            const { entry, index } = data[btn.dataset.locate];
            window.dispatchEvent(new CustomEvent('zero-open-editor', { detail: {
                    presetName: name, itemName: entry.name, identifier: entry.identifier, itemIndex: index
                } }));
        }
    };
    draw();
}
