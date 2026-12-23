import { T as __xT } from "../textTable.js?v=1.1.17";
import { viewGroups } from "../qr-snapshot/entry-layout.js?v=1.1.17";
import { readView } from "./migration.js?v=1.1.17";
import { overlayParent } from "./layers.js?v=1.1.17";
import { GroupManager } from "../qr-snapshot/state.js?v=1.1.17";
import { escapeHtml, showBindRegexModal } from "./utils.js?v=1.1.17";
import { anchorRow } from "../qr-snapshot/scroll-anchor.js?v=1.1.17";
const h = s => escapeHtml(String(s ?? ''));
const id = k => document.getElementById(k);
const enabled = r => r.slot?.enabled ?? r.p.enabled ?? true;
const btn = (op, title) => `<button type="button" data-do="${op}">${title}</button>`;
const glyph = (path) => '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '"/></svg>';
const icons = {
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
    peek: 'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    toggle: 'm9 6 6 6-6 6', text: 'm6 9 6 6 6-6', swap: 'M3 7h17l-4-4M21 17H4l4 4',
    create: 'M12 4v16M4 12h16', tools: 'M4 12h.7M12 12h.7M20 12h.7',
};
const tool = (key, title) => '<button type="button" data-do="' + key + '" aria-label="' + title + '" title="' + title + '">' + glyph(icons[key]) + '</button>';
export function initMobile(panel) {
    const tab = id('zero-tab-stitch'), nav = panel.querySelector('.zero-tabs-nav');
    const original = [id('stitch-preset-source'), id('stitch-preset-target')];
    const work = document.createElement('section');
    work.className = 'zm-work';
    work.innerHTML = `<div class="zm-tools"><div class="zm-switch">${btn('from', __xT("6Dr")) + btn('to', __xT("WEZ"))}</div>${tool('swap', __xT("irCi1vW5hQa7WIHhuvz")) + btn('layout', __xT("OFVBa2")) + btn('classic', __xT("lR1LOz"))}</div>
        <div class="zm-panes">${[__xT("6Dr"), __xT("WEZ")].map((name, i) => `<section class="zm-pane" data-pane="${i}">
            <div class="zm-pick"><b>${name}</b><select aria-label="${i ? __xT("Jhw2a2") : __xT("wkLaFz")}${__xT("3rWm_ADdkG-YIzsUvF0X1Y3aTBOyjI_O1PfhJVLosysd2g7ql0y38LH-HLTY0ySCjqWnsz")}${tool('search', __xT("FAwMZGHyF9x")) + tool(i ? 'create' : 'tools', i ? __xT("A69eeqybB5iCoap0") : __xT("cAgT_fIgCx1"))}${__xT("XXHVANExpfuEqPphSvKsqUwbiEFM98iuxV8auilcMsog4Io-MgOaoiDpVTjpmQXCDHouPuU8-6BJp5YN8YUMGV3De-9tOMGO2DTxGgXC0p-cniuxu5PAFiVoQXgKM4UJK8T4vdei5IOLIoR-5k3XuyNe5Z4-doY6ixE_2QlnCy60GNWEpa4u8ZLKqH07unDiEQ9ttHCKKHeXoG_aL0i-MQ9dugZsz0")}${i ? __xT("Jhw2a2") : __xT("wkLaFz")}${__xT("U9rszorPzDaDUqGZLY7gg_3f_V4wJy3TJ6z7M9_La9pZv3pyH-ULsbe_v-uT762tvT2")}${btn('cancel', __xT("kFmLF0"))}</div>
            ${i ? '' : '<div hidden class="zm-extra">' + btn('all', __xT("Y6HhTxp9vCZ")) + btn('invert', __xT("GuH5f2")) + btn('fold', __xT("lAtPle43a_z")) + btn('expand', __xT("blfH3e43a_z")) + '</div>'}
            <div class="zm-list"></div></section>`).join(__xT("Hln4qT5ohSu6GXZDp5MgsaSRy9JBj2pNO0EGwYj1pP4v14AzCuuw4clrj3Fdwfzyx6BY1k-oXZQfkz4OBSq0ugwBhP79zn9X31a4I13hWdbs7OdBkPzN-lCSpADHWcwygXq_eXnG2pwNs0EWlUlDtst62R4HHq27BuN5KJJOtjA"))}</div>
        <div class="zm-bottom"><div>${btn('selected', __xT("9bShTiHyF9x")) + btn('place', __xT("OphTDpXrOLOs8540Fc3jY2"))}</div>${btn('clear', __xT("OkjP-z")) + btn('preview', __xT("XC7Ln0"))}</div>`;
    tab.append(work);
    const panes = Array.from(work.querySelectorAll('.zm-pane')), lists = panes.map(el => el.lastElementChild);
    const action = k => work.querySelector('[data-do=' + k + ']');
    const views = [null, null], chosen = new Map(), expanded = [new Set(), new Set()];
    let side = 0, split = localStorage.zero_mobile_split == null ? innerWidth >= 760 : localStorage.zero_mobile_split === '1', position, label, classic = localStorage.zero_mobile_classic === '1';
    const back = document.createElement('button');
    back.className = 'zm-back';
    back.textContent = __xT("whS9rMCa9M9QfYkC");
    back.type = 'button';
    tab.prepend(back);
    const active = () => panel.classList.contains('zm-active');
    const pm = () => SillyTavern.getContext().getPresetManager('openai');
    const key = (id, source = views[0]?.name) => JSON.stringify([source, id]);
    function choose(row, on) {
        if (on)
            chosen.set(key(row.id), { ...row, from: views[0].name });
        else
            chosen.delete(key(row.id));
    }
    const selected = () => Array.from(chosen.values());
    const marker = document.createElement('div');
    marker.className = 'zm-marker';
    marker.textContent = __xT("F_kpNXIqN91");
    function status() {
        work.dataset.side = String(side);
        work.classList.toggle('zm-split', split);
        action('layout').textContent = split ? __xT("ORWkpK") : __xT("OFVBa2");
        action('from').textContent = __xT("6Dr") + (chosen.size ? ' ' + chosen.size : '');
        action('to').textContent = __xT("WEZ") + (position ? __xT("WiOhbK") : '');
        for (const [i, op] of ['from', 'to'].entries())
            action(op).setAttribute('aria-pressed', String(side === i));
        action('selected').textContent = chosen.size ? __xT("2idx-_lT") + chosen.size + __xT("VoWZCTWkGsz") : __xT("9bShTiHyF9x");
        action('selected').disabled = !chosen.size;
        action('clear').hidden = !chosen.size && !position;
        action('place').textContent = label ? __xT("nybmjR1x") + label : __xT("OphTDpXrOLOs8540Fc3jY2");
        action('preview').disabled = !position || !chosen.size || !views[1];
        for (const el of lists[0].querySelectorAll('[data-r]')) {
            const flag = String(chosen.has(key(views[0].rows[+el.dataset.r].id)));
            if (el.getAttribute('aria-pressed') !== flag)
                el.setAttribute('aria-pressed', flag);
        }
        for (const el of lists[0].querySelectorAll('[data-group]')) {
            const rows = el.rows, n = rows.reduce((s, r) => s + Number(chosen.has(key(r.id))), 0);
            el.setAttribute('aria-pressed', String(n > 0 && n === rows.length));
            el.classList.toggle('partial', n > 0 && n < rows.length);
            const count = el.querySelector('small'), caption = (n ? n + '/' : '') + rows.length;
            if (count.textContent !== String(caption))
                count.textContent = caption;
        }
        const dest = lists[1];
        const caption = dest.querySelector('.zm-status b');
        if (!caption)
            return;
        caption.textContent = label || __xT("uGasbpiBRRsJJeQQpvQlnxnpGjZjl0");
        caption.parentElement.classList.toggle('placed', !!position);
        const top = dest.querySelector('[data-do=top]');
        top.textContent = position?.edge === 'top' ? __xT("2irmj2Im") : __xT("iKIX8eyp");
        if (marker.isConnected && marker.pos === position)
            return;
        marker.remove();
        marker.pos = position;
        dest.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed', 'false');
        if (!position)
            return;
        if (position.edge === 'top')
            return caption.parentElement.after(marker);
        if (position.edge === 'bottom')
            return dest.append(marker);
        if (position.after) {
            const row = views[1].byId.get(position.after);
            const el = dest.querySelector('[data-r="' + row?.index + '"]');
            el?.setAttribute('aria-pressed', 'true');
            return el?.parentElement.after(marker);
        }
        const group = Array.from(dest.querySelectorAll('[data-k]')).find(el => String(el.group.id) === String(position.afterGroup ?? position.startGroup ?? ''));
        if (position.afterGroup != null)
            group?.after(marker);
        else
            group?.lastElementChild.prepend(marker);
    }
    const rowTools = tool('peek', __xT("amMgM0TERECeP0")) + tool('text', __xT("blfH3ep5rv3"));
    function rowMarkup(i, rows) {
        return rows.map(r => `<div class="zm-line zm-row${enabled(r) ? '' : ' zm-off'}"><button data-r="${r.index}" aria-pressed="${!i && chosen.has(key(r.id))}"><span class="zm-dot"></span>${h(r.name)}</button>
                        ${rowTools}${i ? '' : `${__xT("-yy49JKaf4xQ_PhukfEe5Aa_RwiM-WVz6znjQKdG0aoOTjOeyGBLwsHWPKo7ae1Vf3-z1DJ3wFWfZKRlCsIlVp7l7bOg44RJ5k2k_JRYrxRjLH13krNIomeJdPSZIB3S1QRfdpPRe4s_o8W7DEykCGzfJq18CZt--sYcY6f7DYtRDtpaq-v0_eULZE2TJajvJZpesjesIDlwnVH9AI25M4ni3lvPgQpcMbrwyK")}${r.index}${__xT("XePp-zQzbCjagrO7MqlKUKYAkOVhx7lWdb7iEz3ew1tIZz1z")}`}</div>`).join('');
    }
    function ensureRows(folder, i) {
        const body = folder.lastElementChild;
        if (!body.hasAttribute('data-lazy'))
            return;
        const rows = folder.querySelector('[data-group]').rows;
        body.insertAdjacentHTML('beforeend', rowMarkup(i, rows));
        body.removeAttribute('data-lazy');
    }
    function draw(i, top = lists[i].scrollTop) {
        const pane = panes[i], v = views[i], list = lists[i], q = pane.querySelector('input').value.trim().toLowerCase();
        if (!v) {
            list.visibleRows = [];
            list.textContent = i ? __xT("VwYonUNa3wFyuF5NAXJxN2") : __xT("VwYonUNaOwlOuu5NAXJxN2");
            return;
        }
        const groups = [...viewGroups(v), { id: '', name: __xT("NKklG9u4") }], map = new Map(groups.map(g => [String(g.id), []]));
        for (const r of v.rows) {
            if (q && !r.name.toLowerCase().includes(q) && !String(r.p.content || '').toLowerCase().includes(q) && !r.group?.name.toLowerCase().includes(q))
                continue;
            (map.get(String(r.group?.id ?? '')) || map.get('')).push(r);
        }
        list.innerHTML = (i ? `<div class="zm-status"><b></b>${btn('top', __xT("iKIX8eyp"))}</div>` : '') +
            groups.map((g, k) => {
                const rows = map.get(String(g.id));
                if (!rows.length && (!i || q))
                    return '';
                const open = !!q || expanded[i].has(String(g.id));
                const mount = open || !!(i && position?.after && rows.some(r => r.id === position.after));
                return `<div class="zm-folder" data-k="${k}"><div class="zm-line zm-head">
                    <button data-do="toggle" aria-expanded="${open}${__xT("knPGVmkH1f7OG78h3REApE2gM3PxnEBlAW7ImLot_W-21ab21uBwClZ08tFvuz")}${glyph(icons.toggle)}</button>
                    <button data-do="group" data-group="${h(g.name)}">${h(g.name)}<small>${rows.length}</small></button>
                    ${i ? btn('start', __xT("Q3JOJ0")) : ''}</div>
                    <div class="zm-rows" ${mount ? '' : 'data-lazy'} style="--zm-height:${37 * rows.length}px" ${open ? '' : 'hidden'}>${mount ? rowMarkup(i, rows) : ''}</div></div>`;
            }).join('') + (i ? btn('bottom', __xT("TTWOgZfqu0ManBP7")) : '') + (!map.size || !Array.from(map.values()).some(a => a.length) ? __xT("HAGdFHYWwrlG1WwTy9QU-jQ2x-wZFd_ZCwr") : '');
        list.visibleRows = Array.from(map.values()).flat();
        for (const el of list.querySelectorAll('[data-k]')) {
            el.group = groups[Number(el.dataset.k)];
            el.querySelector('[data-group]').rows = map.get(String(el.group.id));
        }
        if (top)
            list.scrollTop = top;
    }
    function render() {
        if (!active())
            return;
        const tops = lists.map(list => list.scrollTop);
        for (const i of [0, 1]) {
            const field = panes[i].querySelector('select'), name = original[i].value;
            field.innerHTML = original[i].innerHTML;
            field.value = name;
            if (views[i]?.name !== name) {
                if (i) {
                    position = null;
                    label = '';
                }
                expanded[i].clear();
                panes[i].querySelector('input').value = '';
                if (tops[i])
                    lists[i].scrollTop = tops[i] = 0;
            }
            try {
                views[i] = name ? readView(pm(), name) : null;
            }
            catch (e) {
                views[i] = null;
                toastr.error(e.message);
            }
            if (i === 0) {
                for (const [k, row] of chosen)
                    if (row.from === name && !views[0]?.byId.has(row.id))
                        chosen.delete(k);
                window.zero_stitch_promptsA = views[0]?.rows.map(r => r.p) || [];
                window.zero_stitch_sourceName = name;
            }
            draw(i, tops[i]);
        }
        status();
    }
    function sync() {
        const mobile = !panel.classList.contains('zero-pc');
        const was = active();
        panel.classList.toggle('zm-mobile', mobile);
        panel.classList.toggle('zm-active', mobile && !classic);
        if (was !== active() && original[0].length) {
            if (active())
                render();
            else
                import("./stitch.js?v=1.1.17").then(m => m.renderStitchList());
        }
    }
    back.onclick = () => { classic = false; localStorage.zero_mobile_classic = '0'; sync(); };
    panel.addEventListener('zero-layout', sync);
    sync();
    tab.mobile = { active, render };
    const set = (i, name) => {
        original[i].value = name;
        localStorage.setItem('zero_last_stitch_' + (i ? 'b' : 'a'), name);
    };
    for (const [i, pane] of panes.entries()) {
        pane.querySelector('select').onchange = e => { set(i, e.target.value); render(); };
        let timer;
        pane.querySelector('input').oninput = () => { clearTimeout(timer); timer = setTimeout(() => { lists[i].scrollTop = 0; draw(i); status(); }, 100); };
    }
    const pick = (pos, text) => { position = pos; label = text; status(); };
    function review(only) {
        const rows = selected();
        if (!rows.length)
            return toastr.info(__xT("BdTWz7jYfXi8FSQS19W"));
        const box = document.createElement('div');
        box.id = 'zero-phone-review';
        box.className = 'zero-pc-overlay';
        box.innerHTML = `<section class="zero-modal-card z-work"><header><strong>${only ? __xT("ITIhTiHyF9x") : __xT("F_kpNPvPm3b")}${__xT("rQ-lUPBJh9EN5DPEzpL48sIEcBfgZ1YYlOQVZVFxsxXxSeup1BdhKOf2VNGAPvJbde8A2CmAoDUn-8hCXwpk9BsbiVpZCuR-O-AD-givYcNODyZhc04XUvDxvgmcObsGTqr-AMX_cZBFQtXys4uVNPlkV_WevApNxMDA7a1jGeBX2S3PsoWgfCyuYbKsEGxXtU8Lx-WS74MKHHPTqxdNPK")}${h([...new Set(rows.map(r => r.from))].join(__xT("hr3")))}${__xT("3FDGMklT")}${h(views[1]?.name || __xT("NKkx-4tk"))}${__xT("3FDRl_lT")}${h(label || __xT("9bShTXIqN91"))}</small>
            <div class="zm-line">${only ? __xT("uNAbUGHyF9x") : __xT("F_k-N_VCuwK")}${__xT("uMQzhhumaCFV-5G4eT4Ga1xT54mt4qOhnn7vDTJQzLmkAXZ5X5s9XIEL0Yry_ZCUpHWsaBG95d-CfLblEs8LJW5FOFtJ7k0umXmmdHLKYh1It-0E-OQnROtusdd_UgaSLd0_V6WuuuiypcGeCfG3IjVH11G5WpyD3o9qMCpXrl0xZSEUigDDqoqG")}${only ? '' : btn('restore', __xT("U23h85Nf"))}</div>
            <div class="zm-review">${rows.map(r => `<div><label class="z-pick-row"><input type="checkbox" ${only || enabled(r) ? 'checked' : ''}><span>${h(r.name)}<small>${h(r.from)}${__xT("3FDRl_lT")}${h(r.group?.name || __xT("NKklG9u4"))}${r.p.bound_regex_ids?.length ? __xT("-0vZlhKsuYfPAxtJeIguhK") + r.p.bound_regex_ids.length + __xT("Wi0uhK") : ''}${__xT("9otTgaVJDfCOENT1BwpuEe6mmiykspyW46v1vnTALLD7sq2gAAHmEeGgVUftio29j9w_nTECogKnqC5UqNza4Hh1wlqU7mfhqK9AWBbeF-U2Cvp4bZR13zy8JiAwLErLY70iqa2ecp4m6s3o4TIRMqCbwCkgHNtUoYHMBVq9V0-xSi83V-JeUvyD1coLbmN32kVYq6aFLXJjaE-3oWNCf67VLIGgnjuD8drzf6EPZkXOJGVjFJmy8K8p1TnV_ZnNAzZ")}`).join('')}${__xT("PAJgNRcyCIlUC50gvYbWb92a8h0Domyb3Oit-QHHuEY3avSk8Dn6DuRYht9YF8aiD6Qu1_7YvGmVl8j71dfOxgkmgR_ntz")}${rows.length}${__xT("CAqLniryJdlDCvjg0DSFbExafhO4oEFbQO7R-kQH_CY3a5wkPD8CD6tY-tEVFJLiZaz41XvYVemeln171dfdxS4mpiXXtz")}${only ? __xT("iNPapz") : __xT("vSD4gbIEn4K")}</button></footer></section>`;
        const checks = Array.from(box.querySelectorAll('input')), accept = box.querySelector('.z-primary'), master = box.querySelector('.zm-master');
        Array.from(box.querySelectorAll('details')).forEach((d, i) => d.ontoggle = () => { if (d.open)
            d.lastElementChild.textContent = rows[i].p.content || __xT("cRsKZT--oY09Q0"); });
        const reflect = () => {
            const n = checks.filter(x => x.checked).length;
            master.setAttribute('aria-checked', n === 0 ? 'false' : n === checks.length ? 'true' : 'mixed');
            box.querySelector('footer span').textContent = (only ? __xT("YybjqklT") : __xT("Z-Sso_lT")) + n + ' / ' + rows.length + __xT("Wi0uhK");
        };
        box.onchange = reflect;
        reflect();
        let x;
        master.onpointerdown = e => { x = e.clientX; master.setPointerCapture(e.pointerId); };
        master.onpointerup = e => {
            if (Math.abs(e.clientX - x) > 6) {
                checks.forEach(el => el.checked = e.clientX > x);
                reflect();
                master.dataset.swiped = '1';
            }
        };
        master.onpointercancel = () => delete master.dataset.swiped;
        master.onclick = () => {
            if (master.dataset.swiped) {
                delete master.dataset.swiped;
                return;
            }
            const on = master.getAttribute('aria-checked') !== 'true';
            checks.forEach(el => el.checked = on);
            reflect();
        };
        box.onclick = async (e) => {
            if (accept.disabled)
                return;
            if (e.target.matches('[data-back]'))
                return box.remove();
            const op = e.target.dataset.do;
            if (op === 'restore') {
                checks.forEach((el, i) => el.checked = enabled(rows[i]));
                reflect();
            }
            if (e.target !== accept)
                return;
            if (only) {
                checks.forEach((el, i) => { if (!el.checked)
                    chosen.delete(key(rows[i].id, rows[i].from)); });
                box.remove();
                status();
                return;
            }
            accept.disabled = true;
            try {
                const sources = new Map();
                for (const r of rows) {
                    if (!sources.has(r.from))
                        sources.set(r.from, readView(pm(), r.from));
                    if (JSON.stringify(sources.get(r.from).byId.get(r.id)?.p) !== JSON.stringify(r.p))
                        throw Error(__xT("OowSrOmKjpd-o-35tASj-pDQ7kynK2"));
                }
                const { performStitch } = await import("./stitch.js?v=1.1.17");
                if (await performStitch(rows.map(r => r.p), views[1].name, position, checks.map(el => el.checked), rows.map(r => r.from))) {
                    chosen.clear();
                    box.remove();
                    side = 1;
                    render();
                    toastr.success(__xT("PXkvdSzIKcnVbBg5SfWICZ3OikuNqb4yYxyyuDYJ"));
                }
            }
            catch (e) {
                toastr.error(e.message);
            }
            finally {
                accept.disabled = false;
            }
        };
        overlayParent().append(box);
    }
    work.addEventListener('click', e => {
        const menu = e.target.closest('.stitch-action-dropdown>div');
        if (menu) {
            const r = views[0]?.rows[Number(menu.dataset.index)];
            if (!r)
                return;
            if (menu.matches('.stitch-action-btn,.stitch-bind-regex-btn')) {
                e.stopPropagation();
                menu.parentElement.remove();
                if (menu.matches('.stitch-bind-regex-btn'))
                    return showBindRegexModal(r.p, views[0].name, render);
                choose(r, true);
                side = 1;
                status();
                return;
            }
            if (menu.matches('.stitch-delete-btn') && !confirm(__xT("3-KptaTl") + r.name + __xT("-zOW7K")))
                e.stopPropagation();
            return;
        }
        const el = e.target.closest('button');
        if (!el || el.matches('.stitch-menu-btn'))
            return;
        const i = Number(el.closest('[data-pane]')?.dataset.pane || 0), v = views[i], folder = el.closest('.zm-folder'), g = folder?.group;
        const op = el.dataset.do;
        if (op === 'search' || op === 'cancel') {
            const pane = panes[i], field = pane.querySelector('input');
            pane.querySelector('.zm-pick').hidden = op === 'search';
            pane.querySelector('.zm-find').hidden = op !== 'search';
            if (op === 'search')
                field.focus();
            else {
                field.value = '';
                draw(i);
                status();
            }
            return;
        }
        if (op === 'tools') {
            const extra = panes[0].querySelector('.zm-extra');
            extra.hidden = !extra.hidden;
            el.setAttribute('aria-expanded', String(!extra.hidden));
            return;
        }
        if (op === 'peek') {
            const row = v.rows[+el.closest('.zm-row').firstElementChild.dataset.r];
            import("./editor.js?v=1.1.17").then(m => m.openQuickEditor(v.name, row.name, row.id, row.index));
            return;
        }
        if (el.hasAttribute('data-r')) {
            const r = v.rows[Number(el.dataset.r)];
            if (i)
                return pick({ after: r.id, groupId: String(r.group?.id ?? '') }, g.name + ' / ' + r.name + __xT("WiOwW2"));
            choose(r, !chosen.has(key(r.id)));
        }
        else if (op === 'text') {
            const row = el.closest('.zm-row'), next = row.nextElementSibling;
            if (next?.matches('pre'))
                next.remove();
            else {
                const pre = document.createElement('pre');
                pre.textContent = v.rows[Number(row.firstElementChild.dataset.r)].p.content || __xT("cRsKZT--oY09Q0");
                row.after(pre);
            }
        }
        else if (op === 'swap') {
            const name = original[0].value;
            set(0, original[1].value);
            set(1, name);
            return render();
        }
        else if (op === 'classic') {
            classic = true;
            localStorage.zero_mobile_classic = '1';
            sync();
            return;
        }
        else if (op === 'layout') {
            split = !split;
            localStorage.zero_mobile_split = split ? '1' : '0';
        }
        else if (op === 'from')
            side = 0;
        else if (op === 'to' || op === 'place')
            side = 1;
        else if (op === 'preview' || op === 'selected')
            return review(op === 'selected');
        else if (op === 'clear') {
            chosen.clear();
            label = '';
            position = null;
        }
        else if (op === 'fold' || op === 'expand') {
            const input = panes[0].querySelector('input'), open = op === 'expand';
            expanded[0].clear();
            if (open)
                for (const g of [...v.groups, { id: '' }])
                    expanded[0].add(String(g.id));
            if (input.value) {
                input.value = '';
                draw(0);
                return status();
            }
            for (const section of lists[0].querySelectorAll('.zm-folder')) {
                if (open)
                    ensureRows(section, 0);
                section.lastElementChild.hidden = !open;
                section.querySelector('[data-do=toggle]').setAttribute('aria-expanded', String(open));
            }
            return;
        }
        else if (op === 'toggle') {
            const restore = anchorRow(el.closest('.zm-head')), body = folder.lastElementChild;
            if (body.hidden)
                ensureRows(folder, i);
            body.hidden = !body.hidden;
            expanded[i][body.hidden ? 'delete' : 'add'](String(g.id));
            el.setAttribute('aria-expanded', String(!body.hidden));
            restore();
            return;
        }
        else if (op === 'create') {
            const title = prompt(__xT("A69eeqybB5iCoap0"))?.trim();
            if (!title)
                return;
            const group = GroupManager.create(v.name, title);
            if (group) {
                expanded[1].add(String(group.id));
                render();
                return pick({ startGroup: String(group.id), groupId: String(group.id) }, title + __xT("uwQPoGsx7CUbxK"));
            }
        }
        else if (op === 'top' || op === 'bottom')
            return pick({ edge: op, groupId: '' }, el.textContent);
        else if (i && g) {
            if (op === 'group' && g.id && el.rows.length)
                return pick({ afterGroup: String(g.id), groupId: '' }, g.name + __xT("uwQPoGsx7CZ1Yz"));
            if (folder.lastElementChild.hidden)
                folder.querySelector('[data-do=toggle]').click();
            const pos = g.id ? { startGroup: String(g.id), groupId: String(g.id) } : { startLoose: true, groupId: '' };
            return pick(pos, g.name + __xT("uwQPoGsx7CUbxK"));
        }
        else if (op === 'all' || op === 'invert' || op === 'group') {
            const rows = el.rows || lists[0].visibleRows, all = rows.every(r => chosen.has(key(r.id)));
            for (const r of rows)
                choose(r, op === 'invert' ? !chosen.has(key(r.id)) : !all);
        }
        status();
    });
    const grip = work.querySelector('.zm-grip');
    grip.onpointerdown = e => { e.preventDefault(); grip.setPointerCapture(e.pointerId); };
    grip.onpointermove = e => {
        if (!grip.hasPointerCapture(e.pointerId))
            return;
        const rect = grip.parentElement.getBoundingClientRect();
        const ratio = grip.offsetHeight > grip.offsetWidth ? (e.clientX - rect.left) / rect.width : (e.clientY - rect.top) / rect.height;
        work.style.setProperty('--zm-ratio', Math.max(25, Math.min(75, ratio * 100)) + '%');
    };
    const ratio = Number(localStorage.zero_mobile_ratio);
    if (ratio >= 25 && ratio <= 75)
        work.style.setProperty('--zm-ratio', ratio + '%');
    grip.onpointerup = () => { localStorage.zero_mobile_ratio = parseFloat(work.style.getPropertyValue('--zm-ratio')) || 45; };
    nav.querySelector('.pc-tools').insertAdjacentHTML('afterbegin', '<strong class="zm-title">Zero</strong>');
}
