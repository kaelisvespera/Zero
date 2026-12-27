import { T as __xT } from "../textTable.js?v=1.1.24";
import { readView } from "./migration.js?v=1.1.24";
import { performStitch } from "./stitch.js?v=1.1.24";
import { buckets, caption, chevron, empty, esc, head, more, options, search } from "./overview-ui.js?v=1.1.24";
const enabled = row => row.slot?.enabled ?? row.p.enabled ?? true;
const content = rows => `<div class="sheet-rows">${rows.map(r => `<div class="entry-copy" data-entry="${esc(r.id)}">
    <b>${esc(r.name)}</b>${enabled(r) ? '' : __xT("F7_uGjCxKqIwC1i3WXw930RnvA_Lw6EGw8yTNc0f2HOz-bESzLKZm4Afd9bVAuFi0Og1AVJDEukcdwZb1e6fTdN-9boYcPPhbvmBsDv1cur")}<p>${esc(r.p.content)}</p></div>`).join('')}</div>`;
const fingerprint = view => JSON.stringify([view.draft.target, view.groups, view.shared]);
const swapIcon = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h17l-4-4M21 17H4l4 4"/></svg>';
export function stitchPage(page) {
    const { main, bar, pm, pick, picker, state: s, mobile, signal } = page;
    const a = pick('src'), b = pick('dest', a);
    const grouped = !s.classic, unit = grouped ? __xT("kWr") : __xT("rwj");
    if (s.a !== a)
        Object.assign(s, { a, checked: new Set(), flat: new Set(), query: '', active: 0 });
    if (s.b !== b)
        Object.assign(s, { b, at: 'bottom' });
    const source = readView(pm, a), target = b ? readView(pm, b) : null;
    const groups = target ? buckets(target) : [];
    const rows = grouped ? buckets(source) : source.rows.map(r => ({ id: r.id, name: r.name, rows: [r] }));
    const chosen = grouped ? s.checked : s.flat;
    const places = [['top', __xT("KJDGgSVyUfj")], ...groups.filter(g => g.id != null).map(g => ['g:' + g.id, g.name + __xT("3FxCAa5-")]), ['bottom', __xT("KJDGgT_yoV0")]];
    if (!places.some(([id]) => id === s.at))
        s.at = 'bottom';
    const pairs = rows.map((g, i) => {
        const key = JSON.stringify([g.id, ...g.rows.map(r => r.id)]);
        return { g, i, key };
    });
    const valid = new Set(pairs.map(r => r.key));
    for (const k of chosen)
        if (!valid.has(k))
            chosen.delete(k);
    const link = `${__xT("HavV1m_ryJ61Vrv0O1FE2mYljh2GOo4e87m78vIQUFGc2miHApikIIlZkCSGXuqn60dROio4QklMJ0yHZcRGWAbFyz4QJJJq-dXqV2_EuMwB8WkLP_IQbORERz3kdd7hZvBGWUAH3yb")}${chevron}</span></button>`;
    const context = __xT("FVGBADZ89MmVpKFbudfZwFN1CNzqceRm9Re8S38Lr5yDRm68WWTsrwSd-z563NwavDDrDwZxEz9Z3SfTA22-SxaFjmLwvgfuPJO_e7yIgNHMdTiYlu3wIk2JgXz0HIfTGX11bY8wr9wi-8cdrZidWxKu7i4Q7PIKJyw8fn2VaQeGx08mFdLtls9ykRU_Ez7qnp5y5Slvaoriitzt14PVE-Otmxec5V6X7-gtGGblZEeDg_8l-Q3G6Pehyr5DfXn46YTyCYGF7ZuxSqaWesv1nHq6wCqOL5ADxQ9DTKPHbBb");
    const label = (side, title, field, name) => `<label class="pick-preset"><span>${!grouped && mobile ? `<span class="side-name">${title} </span>` : ''}${side}</span>${picker(field, title + __xT("Hm9LpSlT") + side, name)}</label>`;
    const placement = () => `${__xT("1YD9hJZzajFA7BaNMs-8d3vKTyBCi9fImWCEM5PauIX46934SEsIwiokSk4WqWsCIp41Qz7Bok9QxrvUEeDCqjBitOI76I7eavZudKK5dRpRKhYzA32F0X3ldMW1M8fbCmIA0gWCqrJuqJnH4RLtb_8KlukGsSALyUYWHvoxTwhpqL-6bbjUA0ZmoXcInKbWyqmT9etsdBnZ8thWpneUgaxlSQ6FGN4qBtj")}${options(places, s.at)}</select></label>`;
    const onTop = !grouped && mobile && !page.panel.classList.contains('zero-pc');
    if (onTop) {
        const header = document.createElement('div');
        header.className = 'z4-classic';
        header.innerHTML = __xT("tpcTUXY9GZNrhCcUIUtXsFe9SOPagCQ8_BQYA0oBqq1BS3eE4Q-g0D3LPvoVF6RblnON2RHgN0gpttzdtz8zG6z6_JPbc1U97YZpjFECuC5hFGg023VpSSJ6JNl5hMTHMVqEJg7jT4smconBoLdIrHHbOuKM60JC0Picj8xN5xWRXXP9NsValTlahsr");
        page.panel.querySelector('.pc-tools').prepend(header);
        signal.addEventListener('abort', () => header.remove(), { once: true });
    }
    main.innerHTML = `${!grouped && mobile && !onTop ? context : ''}
        <div class="control-bar stitch-tools ${grouped ? 'modern-tools' : 'classic-tools'}">
            ${!grouped && !mobile ? context : ''}
            <div class="stitch-ab-row">${label('A', __xT("wkLaFz"), 'src', a)}${__xT("kEnBQuaSaDBqCy-HEPxtZ2_4hL1CL-BkjgHZ_2GfKwM7KSoVAO82Y9L3AnLRVdSpe8WSwxbFRicJCMpkmByQ5hYstRRG3KuyoQOswowq-kt_IL_QYGliu23iR9Q9R-4VUTcOF419TBh6Vp6odxgDCFM3-ij_oAxdE2uP1m_bBqd07Bjoucyektm5FgRVRy4takdYNCSWST2zLK")}${swapIcon}</button>${label('B', __xT("Jhw2a2"), 'dest', b)}${__xT("AmSMbzSZ0DWHeFE4RaTQL8FPwGS3CUw8KhI8ITAtBQewXjLSkIl5Yt-2BEvLLQLef1ArZkD3Ac3AlukaieggP_QuUfl8SfZ21sEdb82YQt7jla63JVQz-ETABY4Uo8qpzVBOzkQijE-uWWyI4Xr9UPoCNZse83oLXVxcztPKuWjIS4sAP-9zHi7IkgDoe2DJCnRC2r1D602QiQ9kw_mYwRSj-Wb_lugB0GYnJp0aw_8AAO8Ad_vLQtIKTpg_-qcWy1eXYQZltB0M59NEP5g-OoFCFC6N_ppXTCBS7TaV-AwWl4fmoHT-tlIrsmee0vAuRXenEyATzBOR8Z9oLQskBHyKJALvCH0rh_dhL6oaSj70ku_e24VdfXTXRBAKIDLDN3MO6wfAofI3AfDheDz")}${esc(s.query)}">${grouped ? link : ''}</div>
        </div>
        <div class="split-grid"><section class="group-panel">
            ${head(grouped ? __xT("B3Tdxpgl1DW") : __xT("B3Tdx-HyF9x"), `<div class="pair-end"><span class="panel-meta"></span>${more(__xT("YKLGqrW38JGM2BW23ahMmKTmOH3"))}</div>`)}
            <div class="list-rows"></div>
        </section>${mobile ? '' : `<section class="group-panel merge-view">
            ${head(grouped ? __xT("F_kpNPvPm3b") : __xT("0l-awk5dYPgx0lu6"), placement())}
            <div class="panel-body"><div class="form-stack"><div data-plan></div><div data-detail></div></div></div>
            <div class="pc-stitch-bar"></div>
        </section>`}</div>`;
    const list = main.querySelector('.list-rows');
    const footer = mobile ? bar : main.querySelector('.pc-stitch-bar');
    footer.innerHTML = `<div class="stitch-total" aria-live="polite"><b></b><span>${!b ? __xT("6KnWz7jYY2_4aJNCBhc") : a === b ? __xT("Vn0cOo9Raf-7VLALk_bNFm5ZWjK") : __xT("cb_tqbKsyZ-T7To-T8puhK") + target.groups.length + __xT("Witetz")}${__xT("-ye79qWajV4z_PzuXw9s5Q6_e47J-HwzNz8LQK4Ge6GgTIge0iw2wEkWf2ocaRcVDA-N1Dn3LuWiZ3Cl45cDVpCl_3O-4PUJE_go_qsY9WRUL1j3Gcl8osYJYIbZIBjSEgR7dpPRTVsio8b7jqeACocffEHkCxF-g5YQYuP7DD-5D-4a4GY9_YMfGn6379ZhCwtde55NPJlMn1f9Ad2SMxeiKlvcgzwcJ3rpyK")}`;
    const write = footer.querySelector('[data-write]');
    const plan = picked => {
        const seq = groups.map(g => ({ g, added: false }));
        const pos = s.at === 'top' ? 0 : s.at === 'bottom' ? seq.length : groups.findIndex(g => 'g:' + g.id === s.at) + 1;
        seq.splice(pos, 0, ...picked.map(({ g }) => ({ g, added: true })));
        return `${__xT("0Jhvw6zL5WfGgGybPdRypwho2zOXb5ALpPa74Cpu4SUBDrY1dIHzkP-Gwye7x4bKebJ2vcmfoapKnSsn1NI_z4RbIwSY6OFB2zB")}${esc(b)}</small></div>
            <ol class="plan-list">${seq.map(({ g, added }) => `<li class="${added ? 'added' : ''}"><span>${added ? 'A' : 'B'}</span><b>${esc(g.name)}</b><small>${g.rows.length}${__xT("7uWGgUQNMEuuDKBHydkf6zp_ZrXswDZht1DJ_su2")}`).join('')}</ol>`;
    };
    const picked = () => pairs.filter(r => chosen.has(r.key));
    function update() {
        footer.querySelector('b').textContent = __xT("2idx-_lT") + chosen.size + ' ' + unit;
        write.disabled = !chosen.size || !b || a === b;
        if (!mobile)
            main.querySelector('[data-plan]').innerHTML = plan(picked());
    }
    let shown;
    function preview(i) {
        const g = rows[i];
        const detail = main.querySelector('[data-detail]');
        if (!g) {
            shown = null;
            if (detail)
                detail.replaceChildren();
            return;
        }
        s.active = i;
        if (mobile) {
            page.sheet(g.name, content(g.rows));
            return;
        }
        list.querySelector('.is-selected')?.classList.remove('is-selected');
        list.querySelector('[data-preview="' + i + '"]')?.parentElement.classList.add('is-selected');
        if (shown === g)
            return;
        shown = g;
        detail.innerHTML = `<div class="plan-heading">${esc(g.name)}<small>${g.rows.length}${__xT("5AqA58TybZjY9hov4Lj-Im-Gg98dLJkhwD3-Dt0WVcK")}${content(g.rows)}`;
    }
    const contains = (x, q) => String(x ?? '').toLowerCase().includes(q);
    function filter(q) {
        s.query = q;
        const visible = q ? pairs.filter(({ g }) => contains(g.name, q) || g.rows.some(r => contains(r.name, q) || contains(r.p.content, q))) : pairs;
        main.querySelector('.panel-meta').textContent = visible.length + ' ' + unit;
        list.classList.toggle('z4-list-big', visible.length > 60);
        list.innerHTML = visible.map(({ i, g, key }) => {
            const sub = grouped ? g.rows.length + __xT("uwoJD-sx8db7sz") + (g.id == null ? __xT("NKklG9u4") : source.shared ? __xT("dlmNKpgl1DW") : __xT("KJDGgSgl1DW")) : (g.rows[0].group?.name || __xT("NKklG9u4")) + (enabled(g.rows[0]) ? '' : __xT("2Q55hRD7_Huzo4k9"));
            return `${__xT("YwNd7z29DGblYBSpA1-n5D3B2OoxzPBQy93srOkNdnX_US2RBPDoauXvyo2U7b20nBFm4BXapm7tNw1kicKj4RykHTO5vRm49vmkZT8lUtQCR85l8bN7fnCNDTYoL1tpqtCy59lSKZKaBNCimsl8YN5xiozlVBcpx29byHN5fkiJf-k1ji3l4k97yfBzKzgL8qqzoLI_0CQ1uN-hUNgNKVk1KdwkAJHRmWQDDf9kYw1IPha1mNdjM21dTW53DNq2z0C-fgXQ7a0R5I18dMM9miKkVFs6hPjzjQxOvQHrsQLcfXahjLTBCC1-gzwD5IVuBiDMVevtf8o3JK")}${esc(g.name)}" data-pick="${i}" ${chosen.has(key) ? 'checked' : ''}></label>
                <button class="stitch-preview" data-preview="${i}">${caption(g.name, sub)}${chevron}</button></div>`;
        }).join('') || empty(__xT("7siWHLjCGUJC0YXiwfc"));
        if (!mobile)
            preview(visible.find(r => r.i === s.active)?.i ?? visible[0]?.i);
    }
    function place(field) {
        if (!field)
            return;
        field.onchange = () => {
            s.at = field.value;
            const other = main.querySelector('[data-place]');
            if (other)
                other.value = s.at;
            update();
            const preview = page.dialog()?.querySelector('[data-plan]');
            if (preview)
                preview.innerHTML = plan(picked());
        };
    }
    page.panel.querySelector('.z4-classic [data-layout],#zero-overview [data-layout]').onclick = () => { s.classic = grouped; s.query = ''; s.active = 0; page.redraw(); };
    main.querySelector('[data-swap]').onclick = () => {
        if (!b)
            return;
        page.select('src', b);
        page.select('dest', a);
        page.redraw();
    };
    list.onchange = e => {
        const row = pairs[e.target.dataset.pick];
        if (!row)
            return;
        if (e.target.checked)
            chosen.add(row.key);
        else
            chosen.delete(row.key);
        update();
    };
    list.onclick = e => {
        const btn = e.target.closest('[data-preview]');
        if (btn)
            preview(+btn.dataset.preview);
    };
    write.onclick = () => {
        const pickedRows = picked(), entries = pickedRows.flatMap(r => r.g.rows);
        const box = page.sheet(__xT("2lqnpnpLYwhwn8yjdxBbhK"), `${__xT("cAmqSz75NpYHC7TB8_jyZkF7gQ8mMRPRZHVT3eX4dO3qUqaqbo--v4nAMplVUQH04j6R-jx16pOm7L_QyuzoW_EZsVdiFq_wXHGe00w_wQGLY2nKqS4VL2")}${esc(a)}${__xT("tXVKKHw-kZz")}${entries.length}${__xT("-0wq8npLYwaJUdn2HWwxhK")}${esc(b)}${__xT("mdgkSAFKikxKQapU5pl7fYg6LMCEhRBGxxh6E-0O1Eb7jv6THbCRnPF1DlvdNJ0MtuM_BTC7NECj5AQQWQyTv_L7M8nd_QG4pO_NUtCQnZwz13Ve-ZJvzHiX45ZQxDz9RjA")}${placement()}<div data-plan>${plan(pickedRows)}</div></div>`, __xT("yMn7yjW8rJC34RxPDamBx51jDBciVawxMLSt0EYpvpdmIzSuqYGHejl0EZZ89jzZZI9r6LnaCjWBRkIQGnAyOAmrcW_c4Ww068K6oFgnlwswHPD93LaiQpnvmj9xqM4NPDoJGflWAA1pptZOckbpEmAM5NGCqY2LHh81smiUSh62UeKfvej9eZ8OySv0guL0iJsn0rfpWcL9cCrvntGzjzSJotCZvNHaM8Be28oGZA41FWG4YTGZZjl7Pc0NkaJa5dDTNFty_IKrPmqDlYrVKBs9JPHrODTsThB"));
        place(box.querySelector('[data-place]'));
        box.querySelector('[data-cancel]').onclick = () => { if (page.mayLeave()) {
            page.dismiss();
            page.resume();
        } };
        box.querySelector('[data-commit]').onclick = () => page.save(async () => {
            if ([source, target].some(v => fingerprint(v) !== fingerprint(readView(pm, v.name)))) {
                page.dismiss();
                page.refresh();
                throw Error(__xT("iI2e3QCSmnGl1JmJcCB60VPI3N9sy-0IcZB"));
            }
            const position = s.at.startsWith('g:') ? { afterGroup: s.at.slice(2) } : { edge: s.at, groupId: '' };
            const submit = box.querySelector('[data-commit]');
            submit.disabled = true;
            try {
                if (await performStitch(entries.map(r => r.p), b, position, entries.map(enabled), entries.map(() => a))) {
                    chosen.clear();
                    page.dismiss();
                    page.refresh();
                }
            }
            finally {
                submit.disabled = false;
            }
        });
    };
    search(main.querySelector('input[type=search]'), filter, signal);
    place(main.querySelector('[data-place]'));
    filter(s.query);
    update();
}
