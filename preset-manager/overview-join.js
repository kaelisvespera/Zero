import { T as __xT } from "../textTable.js?v=1.1.26";
import { UiStateManager } from "../qr-snapshot/state.js?v=1.1.26";
import { joinCommands, targetList } from "./join-tools.js?v=1.1.26";
import { readView } from "./migration.js?v=1.1.26";
import { performStitch } from "./stitch.js?v=1.1.26";
import { buckets, caption, chevron, empty, esc, head, options, search } from "./overview-ui.js?v=1.1.26";
const enabled = row => row.slot?.enabled ?? row.p.enabled ?? true;
const content = rows => `<div class="sheet-rows">${rows.map(r => `<div class="entry-copy" data-entry="${esc(r.id)}">
    <b>${esc(r.name)}</b>${enabled(r) ? __xT("VQ0qeAKsktCgdn1dYmbvheiBNLUCj2-Ez09nU6_-nAo7bK") : __xT("4H4nNjmc9wEfA3Vy9X4CfQ99v2bb2pV4JuwKMGvgkkEXmztoikOD4SvUeZGCs-QPqFQXVKALSxwaV0")}<p>${esc(r.p.content)}</p></div>`).join('')}</div>`;
const fingerprint = view => JSON.stringify([view.draft.target, view.groups, view.shared]);
const swapIcon = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h17l-4-4M21 17H4l4 4"/></svg>';
export function stitchPage(page) {
    const { main, bar, pm, pick, picker, state: s, mobile, signal } = page;
    const a = pick('src'), b = pick('dest', a);
    const grouped = !s.classic, unit = grouped ? __xT("kWr") : __xT("rwj");
    const prefs = UiStateManager.get();
    const cart = grouped ? (s.groupCart ??= new Map()) : (s.entryCart ??= new Map());
    if (s.a !== a)
        Object.assign(s, { a, query: '', active: 0, only: false });
    if (s.b !== b)
        Object.assign(s, { b, at: 'bottom' });
    const source = readView(pm, a), target = b ? readView(pm, b) : null;
    const groups = target ? buckets(target) : [];
    const rows = grouped ? buckets(source) : source.rows.map(r => ({ id: r.id, name: r.name, rows: [r] }));
    const chosen = cart.get(a)?.keys ?? new Set();
    const places = [['top', __xT("qSgE4_VCz4b")], ...groups.filter(g => g.id != null).map(g => ['g:' + g.id, g.name + __xT("3FxCAa5-")]), ['bottom', __xT("qSgE4l_yoV0")]];
    const anchor = () => s.at.startsWith('r:') && target?.byId.get(s.at.slice(2));
    function includePlace() {
        const row = anchor();
        if (row && !places.some(([id]) => id === s.at))
            places.push([s.at, row.name + __xT("3FxCAa5-")]);
    }
    includePlace();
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
    const local = () => pairs.filter(r => chosen.has(r.key));
    const other = Array.from(cart).filter(([name]) => name !== a).map(([, entry]) => entry);
    const previous = other.flatMap(entry => entry.pairs);
    const split = !!(s.split && target);
    const targetPanel = '<section class="group-panel z8-goal" data-target-list></section>';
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
        <div class="split-grid${split && mobile ? " z8-split" : ""}"><section class="group-panel">
            ${head(grouped ? __xT("B3Tdxpgl1DW") : __xT("B3Tdx-HyF9x"), `<div class="pair-end"><span class="panel-meta"></span></div>`)}
            <div class="list-rows"></div>
        </section>${mobile ? (split ? __xT("uGxPkscvAgCjLF8O9ZluXiCIEtYKmYNxyhQOWtvZVlZNCJu_BPPM5O_Y2gXw23iUQWHLqRHnpmzlmMFsnXJxfashSoAuNDRXj7GdhqIfVY-8GCrpu2VG0Z1y17pgAnZHqsmPVB8w2XtXiHrjax3wty93Qvs_9-j6oJqFo8rzUGX5MiYM4eIuOTmGSXj38YRldYvNyieHSgmnfhiQZgWHRKipM4eUovNOJWs3V3GOxi8EKH0kfAZrshPC47-hm7cCx2z5siTy9X6IfDn54tZ2kOjOKkpoSxDDih4NaIlAH16tfHiwYvkpntUSNOW") + targetPanel : '') : `<section class="group-panel merge-view">
            ${head(grouped ? __xT("F_kpNPvPm3b") : __xT("0l-awk5dYPgx0lu6"), placement())}
            <div class="panel-body"><div class="form-stack">${split ? targetPanel : ""}<div data-plan></div><div data-detail></div></div></div>
            <div class="pc-stitch-bar"></div>
        </section>`}</div>`;
    const list = main.querySelector('.list-rows');
    const footer = mobile ? bar : main.querySelector('.pc-stitch-bar');
    footer.innerHTML = `<div class="stitch-total" aria-live="polite"><b></b><span>${!b ? __xT("6KnWz7jYY2_4aJNCBhc") : a === b ? __xT("Vn0cOo9Raf-7VLALk_bNFm5ZWjK") : __xT("cb_tqbKsyZ-T7To-T8puhK") + target.groups.length + __xT("Witetz")}${__xT("-ye79qWajV4z_PzuXw9s5Q6_e47J-HwzNz8LQK4Ge6GgTIge0iw2wEkWf2ocaRcVDA-N1Dn3LuWiZ3Cl45cDVpCl_3O-4PUJE_go_qsY9WRUL1j3Gcl8osYJYIbZIBjSEgR7dpPRTVsio8b7jqeACocffEHkCxF-g5YQYuP7DD-5D-4a4GY9_YMfGn6379ZhCwtde55NPJlMn1f9Ad2SMxeiKlvcgzwcJ3rpyK")}`;
    const write = footer.querySelector('[data-write]');
    const plan = picked => {
        const seq = groups.map(g => ({ g, added: false }));
        const row = anchor();
        const pos = s.at === 'top' ? 0 : s.at === 'bottom' ? seq.length : groups.findIndex(g => row ? g.rows.includes(row) : 'g:' + g.id === s.at) + 1;
        seq.splice(pos, 0, ...picked.map(({ g }) => ({ g, added: true })));
        return `<div class="plan-heading">${row ? esc(row.name) + __xT("3FxCAa5-") : grouped ? __xT("PSd8GRwvi9YQuo5U9OJwe0") : __xT("0l-awf7O0IFXkdPO")}<small>${esc(b)}</small></div>
            <ol class="plan-list">${seq.map(({ g, added }) => `<li class="${added ? 'added' : ''}"><span>${added ? 'A' : 'B'}</span><b>${esc(g.name)}</b><small>${g.rows.length}${__xT("7uWGgUQNMEuuDKBHydkf6zp_ZrXswDZht1DJ_su2")}`).join('')}</ol>`;
    };
    const picked = () => Array.from(cart.values()).flatMap(x => x.pairs);
    const status = i => chosen.has(pairs[i]?.key) ? __xT("2i5LGaOa") : __xT("dye_ODp5");
    function update() {
        const count = chosen.size + previous.length;
        if (chosen.size)
            cart.set(a, { keys: chosen, pairs: local(), source });
        else
            cart.delete(a);
        footer.querySelector('b').textContent = __xT("2idx-_lT") + count + ' ' + unit + (previous.length ? __xT("3FDRl_lT") + cart.size + __xT("Wi0090") : '');
        write.disabled = !count || !b || a === b || cart.has(b);
        const flag = main.querySelector('[data-flag]');
        if (flag)
            flag.textContent = status(s.active);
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
            const field = list.querySelector('[data-pick="' + i + '"]');
            const verb = field.checked ? __xT("ATapxqQlnkz") : grouped ? __xT("rA5VZEQlnkz") : __xT("8TOhTiHyF9x");
            const box = page.sheet(g.name, content(g.rows), '<button class="z4-btn z4-btn-primary" data-toggle>' + verb + '</button>');
            box.querySelector('[data-toggle]').onclick = () => { page.dismiss(); field.click(); page.resume(); };
            return;
        }
        list.querySelector('.is-selected')?.classList.remove('is-selected');
        list.querySelector('[data-preview="' + i + '"]')?.parentElement.classList.add('is-selected');
        if (shown === g)
            return;
        shown = g;
        detail.innerHTML = '<div class="plan-heading">' + (grouped ? esc(g.name) : __xT("w3RiU-p5rv3")) + '<small data-flag>' + status(i) + '</small></div>' + content(g.rows);
    }
    const contains = (x, q) => String(x ?? '').toLowerCase().includes(q);
    let visible, dragged;
    list.dataset.only = String(!!s.only);
    function filter(q) {
        s.query = q;
        const previousRows = visible;
        visible = pairs.filter(({ g, key }) => (!s.only || chosen.has(key)) && (!q || contains(g.name, q) || g.rows.some(r => contains(r.name, q) || contains(r.p.content, q) || contains(r.group?.name, q))));
        if (previousRows?.length === visible.length && visible.every((r, i) => r === previousRows[i]))
            return;
        main.querySelector('.panel-meta').textContent = visible.length + ' ' + unit;
        list.classList.toggle('z4-list-big', visible.length > 60);
        list.innerHTML = visible.map(({ i, g, key }) => {
            const entry = g.rows[0], bound = entry.p.bound_regex_ids?.length;
            const badge = prefs.stitchRegexBadgeMode;
            const hint = badge === 'none' ? '' : bound ? __xT("2Q55hRD7O5MkoVb8") + bound : badge === 'all' ? __xT("-0vZlhKsWCrNI6N9H5km20") : '';
            const sub = grouped ? g.rows.length + __xT("uwoJD-sx8db7sz") + (g.id == null ? __xT("NKklG9u4") : source.shared ? __xT("dlmNKpgl1DW") : __xT("KJDGgSgl1DW")) :
                (prefs.stitchGroupByPresetGroup === false ? __xT("Bk5f0z") : entry.group?.name || __xT("NKklG9u4")) + (enabled(entry) ? '' : __xT("2Q55hRD7_Huzo4k9")) + hint;
            return `<div class="list-row join-row" draggable="${!mobile && split}${__xT("0o7B9A8947SAmJF47678BQjPtdkxCMPr4VK9bqkX94rW7symbBF2DNpfBpwMmmJ-9PnP_1QUjWypqcUpj75cctr6JMT2izE7AGP3_SifPEiKWas6ZrDFACTuCK2f44sDV9FL3zUFRhgvjFviNfqwvVetqQnDeBvqlMVYTJisrILIvUOgh4fyirfcHQ13CbAJEwwSC-ZM3QuHSYa4w3Gc0fnausjnUeMs8NfaCgrKSxJef2-qWb4vE-cO4dGBHiFb")}${esc(g.name)}" data-pick="${i}" ${chosen.has(key) ? 'checked' : ''}></label>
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
    page.panel.querySelector('.z4-classic [data-layout],#zero-overview [data-layout]').onclick = () => { s.classic = grouped; s.at = 'bottom'; s.only = false; s.query = ''; s.active = 0; page.redraw(); };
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
        if (s.only)
            filter(s.query);
        update();
    };
    list.onclick = e => {
        const btn = e.target.closest('[data-preview]');
        if (btn)
            preview(+btn.dataset.preview);
    };
    const change = () => {
        if (s.only || list.dataset.only === 'true')
            filter(s.query);
        list.dataset.only = String(!!s.only);
        for (const field of list.querySelectorAll('[data-pick]'))
            field.checked = chosen.has(pairs[field.dataset.pick].key);
        update();
    };
    joinCommands(page, { source, chosen, visible: () => visible, selected: () => local().flatMap(r => r.g.rows),
        change, redraw: change, clear() { chosen.clear(); cart.clear(); s.only = false; page.redraw(); } });
    if (!mobile && split) {
        list.ondragstart = e => {
            const pick = e.target.closest('.join-row')?.querySelector('[data-pick]');
            if (!pick)
                return;
            dragged = pairs[pick.dataset.pick];
            e.dataTransfer.setData('text/plain', dragged.g.name);
            e.dataTransfer.effectAllowed = 'copy';
        };
        list.ondragend = () => { dragged = null; };
    }
    targetList(page, target, grouped, (at, instant, row) => {
        if (row && !chosen.has(row.key)) {
            chosen.add(row.key);
            change();
        }
        if (write.disabled)
            return toastr.info(__xT("hbP7YhyDuDAdzIVbgH-LNc1CfI2SxJpkdW8-o6p56ngnNZBLu--xz5838k3"));
        s.at = at;
        includePlace();
        if (instant)
            commit();
        else
            write.click();
    }, () => dragged);
    async function commit() {
        if (write.disabled)
            return;
        await page.save(async () => {
            const sources = [...cart.values()];
            const entries = sources.flatMap(item => item.pairs.flatMap(r => r.g.rows.map(row => ({ row, name: item.source.name }))));
            if ([...sources.map(item => item.source), target].some(v => !pm.getCompletionPresetByName(v.name) || fingerprint(v) !== fingerprint(readView(pm, v.name)))) {
                cart.clear();
                s.only = false;
                page.dismiss();
                page.refresh();
                throw Error(__xT("kd9L7l64E83nUratjVj-j7ulohKIeh_8ZKL4C2"));
            }
            const row = anchor();
            const position = row ? { after: row.id, groupId: String(row.group?.id ?? '') } :
                s.at.startsWith('g:') ? { afterGroup: s.at.slice(2) } : { edge: s.at, groupId: '' };
            if (await performStitch(entries.map(x => x.row.p), b, position, entries.map(x => enabled(x.row)), entries.map(x => x.name))) {
                cart.clear();
                s.only = false;
                if (prefs.collapseTargetBOnStitch)
                    s.split = false;
                page.dismiss();
                page.refresh();
            }
        });
    }
    write.onclick = () => {
        const pickedRows = picked(), entries = pickedRows.flatMap(r => r.g.rows);
        const box = page.sheet(__xT("2lqnpnpLYwhwn8yjdxBbhK"), `${__xT("cAmqSz75NpYHC7TB8_jyZkF7gQ8mMRPRZHVT3eX4dO3qUqaqbo--v4nAMplVUQH04j6R-jx16pOm7L_QyuzoW_EZsVdiFq_wXHGe00w_wQGLY2nKqS4VL2")}${esc([...cart.keys()].join(__xT("hr3")))}${__xT("tXVKKHw-kZz")}${entries.length}${__xT("-0wq8npLYwaJUdn2HWwxhK")}${esc(b)}${__xT("VQONeArs7oDzgfm7iJ4-snlqx4sxDn5c1_FT6a23LeC5BK")}${anchor() ? __xT("ugKoIpaMrJ30OG2NS_GGhJ9IBJK") : __xT("XQLwL5qvWIhVFitywhDXaNVxqJMvy1zI_vr")}</div>
            ${placement()}<div data-plan>${plan(pickedRows)}</div></div>`, __xT("yMn7yjW8rJC34RxPDamBx51jDBciVawxMLSt0EYpvpdmIzSuqYGHejl0EZZ89jzZZI9r6LnaCjWBRkIQGnAyOAmrcW_c4Ww068K6oFgnlwswHPD93LaiQpnvmj9xqM4NPDoJGflWAA1pptZOckbpEmAM5NGCqY2LHh81smiUSh62UeKfvej9eZ8OySv0guL0iJsn0rfpWcL9cCrvntGzjzSJotCZvNHaM8Be28oGZA41FWG4YTGZZjl7Pc0NkaJa5dDTNFty_IKrPmqDlYrVKBs9JPHrODTsThB"));
        place(box.querySelector('[data-place]'));
        box.querySelector('[data-cancel]').onclick = () => { if (page.mayLeave()) {
            page.dismiss();
            page.resume();
        } };
        box.querySelector('[data-commit]').onclick = commit;
    };
    search(main.querySelector('input[type=search]'), filter, signal);
    place(main.querySelector('[data-place]'));
    filter(s.query);
    update();
}
