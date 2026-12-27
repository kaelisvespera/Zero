import { T as __xT } from "../textTable.js?v=1.1.25";
import { viewGroups } from "../qr-snapshot/entry-layout.js?v=1.1.25";
import { readView } from "./migration.js?v=1.1.25";
import { overlayParent } from "./layers.js?v=1.1.25";
import { GroupManager } from "../qr-snapshot/state.js?v=1.1.25";
import { escapeHtml, showBindRegexModal } from "./utils.js?v=1.1.25";
import { anchorRow } from "../qr-snapshot/scroll-anchor.js?v=1.1.25";
const h = s => escapeHtml(String(s ?? ''));
const id = k => document.getElementById(k);
const enabled = r => r.slot?.enabled ?? r.p.enabled ?? true;
const btn = (op, title) => `<button type="button" data-do="${op}">${title}</button>`;
const glyph = (path) => '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '"/></svg>';
const icons = {
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
    peek: 'm15 5 4 4m-15 11 1-5L17 3q1-1 2 0l2 2q1 1 0 2L9 19z',
    layout: 'M3 4h18v16H3zM12 4v16', filter: 'M3 5h18M6 12h12M9 19h6',
    folder: 'M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm0 4h18',
    toggle: 'm9 6 6 6-6 6', text: 'm6 9 6 6 6-6', swap: 'M3 7h17l-4-4M21 17H4l4 4',
    create: 'M12 4v16M4 12h16', tools: 'M4 12h.7M12 12h.7M20 12h.7',
};
const tool = (key, title) => '<button type="button" data-do="' + key + '" aria-label="' + title + '" title="' + title + '">' + glyph(icons[key]) + '</button>';
export function initMobile(panel) {
    const tab = id('zero-tab-stitch'), nav = panel.querySelector('.zero-tabs-nav');
    const original = [id('stitch-preset-source'), id('stitch-preset-target')];
    const work = document.createElement('section');
    work.className = 'zm-work';
    const cards = [__xT("wkLaFz"), __xT("Jhw2a2")].map((name, i) => `<div class="zm-pick" data-pane="${i}">
        <button type="button" data-do="${i ? 'to' : 'from'}"><span><b>${i ? 'B' : 'A'}</b>${name}</span><strong></strong></button>
        <select aria-label="${name}${__xT("qjya5KnRX0DzJDmw6-kVyEy1XTdbDVCPMKJFAqf5_Run6iSek-x")}`);
    work.innerHTML = `<div class="zm-tools">${cards.join(tool('swap', __xT("irCi1vW5hQa7WIHhuvz")))}</div>
        <div class="zm-panes">${[__xT("wkLaFz"), __xT("Jhw2a2")].map((name, i) => `<section class="zm-pane" data-pane="${i}">
            <div class="zm-find"><div>${tool('search', __xT("a_gkt0") + name + __xT("Bk5f0z"))}${__xT("MoEOO2iMdE74PZvbCOUD3mFYvEcngov8rz58dOdkuTmhdNkGeuFEkrZKkFitrZQ-S95v5MnOtt5XtOcgFbFR1XDrWu_utzk7CZa6j46UHm0E2-bAqS2IJETcAFRlImSM8oxJjStOvvuZhYbSbbgq4FKi")}${name}${__xT("VH0QEIhYjOe4hXcoj12")}${btn('cancel', __xT("kFmLF0"))}</div>
                ${i ? '' : btn('classic', __xT("NahpMhIEn4K") + glyph('M9 6l6 6-6 6'))}</div>
            <div class="zm-list-caption"><strong>${name}${__xT("aupe5IO325Cwgx6ODyqEK-A7MM8n46CTWJxb8csECbJiBI1zD8FY0gcaEgFE9MFSxFkKpAFV7gPhqetDm3xTjjxir55yWXPIUgCVl4IoXOwOqhYQcac")}${i ? tool('create', __xT("A69eeqybB5iCoap0")) : btn('selectedOnly', __xT("dyyez6Oa")) + tool('tools', __xT("cAgT_fIgCx1")) + tool('layout', __xT("OFVBa2"))}</div>
            ${i ? '' : '<div hidden class="zm-extra">' + btn('all', __xT("Y6HhTxp9vCZ")) + btn('invert', __xT("GuH5f2")) + btn('fold', __xT("lAtPle43a_z")) + btn('expand', __xT("blfH3e43a_z")) + '</div>'}
            <div class="zm-list"></div></section>`).join(__xT("Hwq9jeD5KDpjWsQVAG4Sy2fYdIepcidh1d98WYiNKWsROpDcP6uf_DJUSASdhGMMTpYT3wI7PBgSYnUUIqLX9ASCiYjpIsDAA_Y7QXmHxb2kOAT2e_Dy7P2ItP5_AyMBmO0xwLXSL2GkPDK-jJ-MpPeMVHWneZiR7QYtOYQxro0HCeIJnAvc7GRQUrE_W_w0SlQYyQVTX-5K6HfPCsB_5KNHjTdTGF-vFCObZfKD4YmWXOIJYTaEy9ILNW8buP-jO3zKHrB0O1DQ9RuckIVQD503mcNqyTyTo6f26hFPi9wElyp99uA9-T_fSyuGizU2_VhKkfL6fZyaWtxdY17RAX-zZlp99nHtSVQ5b0"))}</div>
        <div class="zm-bottom"><div>${btn('selected', __xT("9bShTiHyF9x")) + btn('place', __xT("-DE3DF8QeJz"))}</div>${btn('clear', __xT("OkjP-z")) + btn('preview', __xT("F_kpNPvPm3b"))}</div>`;
    const selectors = Array.from(work.querySelectorAll('select'));
    tab.append(work);
    const panes = Array.from(work.querySelectorAll('.zm-pane')), lists = panes.map(el => el.lastElementChild);
    const actions = new Map(Array.from(work.querySelectorAll('[data-do]'), el => [el.dataset.do, el]));
    const action = k => actions.get(k);
    const views = [null, null], chosen = new Map(), expanded = [new Set(), new Set()];
    let side = 0, split = localStorage.zero_mobile_split == null ? innerWidth >= 760 : localStorage.zero_mobile_split === '1', position, label, classic = localStorage.zero_mobile_classic === '1';
    const back = document.createElement('button');
    back.className = 'zm-back';
    back.type = 'button';
    back.innerHTML = __xT("F7_uGf5xKqIYCVD3sGBW39AzkO8r03lOwUyvNc1fbdOn-bNS3nKImx1fwYbmAu8ieO2SAW-D0GjbO62uwelPE1C-rborcZghTqmvsDu1cur");
    tab.prepend(back);
    const active = () => panel.classList.contains('zm-active');
    const pm = () => SillyTavern.getContext().getPresetManager('openai');
    const key = (id, source = views[0]?.name) => JSON.stringify([source, id]);
    const selectedGroups = new Map();
    function unselect(k) {
        const old = chosen.get(k);
        if (!old)
            return;
        chosen.delete(k);
        if (old.groupKey) {
            const left = selectedGroups.get(old.groupKey) - 1;
            if (left)
                selectedGroups.set(old.groupKey, left);
            else
                selectedGroups.delete(old.groupKey);
        }
    }
    function clearSelection() { chosen.clear(); selectedGroups.clear(); }
    function choose(row, on) {
        const k = key(row.id);
        if (!on)
            return unselect(k);
        if (chosen.has(k))
            return;
        const groupKey = row.group ? key(row.group.id) : null;
        if (groupKey)
            selectedGroups.set(groupKey, (selectedGroups.get(groupKey) || 0) + 1);
        chosen.set(k, { ...row, from: views[0].name, groupKey });
    }
    const selected = () => Array.from(chosen.values());
    const marker = document.createElement('div');
    marker.className = 'zm-marker';
    marker.textContent = __xT("F_kpNXIqN91");
    const pending = [null, null], layout = action('layout'), classicButton = action('classic');
    let selectedOnly = false;
    function resetFilter() { selectedOnly = false; setAttr(action('selectedOnly'), 'aria-pressed', false); }
    const setText = (el, text) => { if (el.textContent !== text)
        el.textContent = text; };
    const setAttr = (el, k, value) => { if (el.getAttribute(k) !== String(value))
        el.setAttribute(k, String(value)); };
    resetFilter();
    function summary() {
        const count = action('selected'), preview = action('preview'), clear = action('clear');
        const groups = selectedGroups.size ? selectedGroups.size + __xT("uwz5Pesx8db7sz") : '';
        setText(count, chosen.size ? __xT("2idx-_lT") + groups + chosen.size + __xT("VoWZCTWkGsz") : __xT("9bShTiHyF9x"));
        if (count.disabled !== !chosen.size)
            count.disabled = !chosen.size;
        const hide = !chosen.size && !position;
        if (clear.hidden !== hide)
            clear.hidden = hide;
        const disabled = !chosen.size || !views[1];
        if (preview.disabled !== disabled)
            preview.disabled = disabled;
        setText(preview, position ? __xT("F_kpNPvPm3b") : __xT("vxL0r6dN6n-1N7rL"));
    }
    function showSide() {
        const current = panes[split ? 0 : side];
        const owner = current.querySelector('.zm-list-caption');
        if (layout.parentElement !== owner) {
            owner.append(layout);
            current.querySelector('.zm-find').append(classicButton);
        }
        setAttr(work, 'data-side', side);
        work.classList.toggle('zm-split', split);
        setAttr(layout, 'aria-pressed', split);
        setAttr(layout, 'aria-label', split ? __xT("0a0MD2dN8v2") : __xT("0a0MDSgl8v2"));
        setAttr(action('from'), 'aria-pressed', !split && !side);
        setAttr(action('to'), 'aria-pressed', !split && !!side);
    }
    function groupState(el, n) {
        const total = el.rows.length;
        el.chosenCount = n;
        setText(el.querySelector('small'), (n ? n + '/' : '') + total + __xT("Wi0uhK"));
        setAttr(el, 'aria-pressed', n === 0 ? 'false' : n === total ? 'true' : 'mixed');
    }
    function updateOne(row, button) {
        const on = !chosen.has(key(row.id));
        choose(row, on);
        const folder = button.closest('.zm-folder'), group = folder.querySelector('[data-group]');
        if (selectedOnly && !on) {
            const line = button.closest('.zm-row'), next = line.nextElementSibling;
            if (next?.matches('pre'))
                next.remove();
            line.remove();
            const list = lists[0];
            for (const rows of [group.rows, list.visibleRows]) {
                const index = rows.indexOf(row);
                if (index >= 0)
                    rows.splice(index, 1);
            }
            if (group.rows.length)
                groupState(group, group.rows.length);
            else {
                folder.remove();
                list.groupCount--;
            }
            updateCaption(0);
            if (!list.visibleRows.length)
                list.innerHTML = __xT("HAGdFHYWwrlG1WwTy9QU-jQ2x-wZFd_ZCwr");
            summary();
            return;
        }
        setAttr(button, 'aria-pressed', on);
        groupState(group, group.chosenCount + (on ? 1 : -1));
        summary();
    }
    function refreshSelection(scope = lists[0]) {
        if (selectedOnly) {
            draw(0);
            summary();
            return;
        }
        for (const el of scope.querySelectorAll('[data-r]')) {
            setAttr(el, 'aria-pressed', chosen.has(key(views[0].rows[+el.dataset.r].id)));
        }
        for (const el of scope.querySelectorAll('[data-group]')) {
            groupState(el, el.rows.reduce((n, r) => n + Number(chosen.has(key(r.id))), 0));
        }
        summary();
    }
    function placement() {
        setText(action('place'), label ? __xT("nybmjR1x") + label : __xT("vAGpOBPjxzjIlHP2owzUwado"));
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
    const rowTools = tool('peek', __xT("amMgM0TERECeP0"));
    function rowMarkup(i, rows) {
        return rows.map(r => {
            const snippet = String(r.p.content || '').slice(0, 96).replace(/\s+/g, ' ').trim();
            return `<div class="zm-line zm-row${enabled(r) ? '' : ' zm-off'}"><button data-r="${r.index}" aria-label="${i ? __xT("En8nNlL-9JW1Yz") : __xT("tqt8pz")} ${h(r.name)}" aria-pressed="${!i && chosen.has(key(r.id))}"><span class="zm-dot"></span></button>
                        <button data-do="text" aria-expanded="false"><span><small>${String(r.index + 1).padStart(2, '0')}</small>${h(r.name)}</span><small>${h(snippet || __xT("XbyPCGp5rv3"))}</small></button>
                        ${rowTools}${i ? '' : `${__xT("-yy49JKaf4xQ_PhukfEe5Aa_RwiM-WVz6znjQKdG0aoOTjOeyGBLwsHWPKo7ae1Vf3-z1DJ3wFWfZKRlCsIlVp7l7bOg44RJ5k2k_JRYrxRjLH13krNIomeJdPSZIB3S1QRfdpPRe4s_o8W7DEykCGzfJq18CZt--sYcY6f7DYtRDtpaq-v0_eULZE2TJajvJZpesjesIDlwnVH9AI25M4ni3lvPgQpcMbrwyK")}${r.index}${__xT("XePp-zQzbCjagrO7MqlKUKYAkOVhx7lWdb7iEz3ew1tIZz1z")}`}</div>`;
        }).join('');
    }
    function ensureRows(folder, i) {
        const body = folder.lastElementChild;
        if (!body.hasAttribute('data-lazy'))
            return;
        const rows = folder.querySelector('[data-group]').rows;
        body.insertAdjacentHTML('beforeend', rowMarkup(i, rows));
        body.removeAttribute('data-lazy');
    }
    const captions = panes.map(pane => pane.querySelector('.zm-list-caption small'));
    function updateCaption(i) {
        const list = lists[i];
        setText(captions[i], list.groupCount + __xT("uwz5Pesx8db7sz") + list.visibleRows.length + __xT("Wi0uhK"));
    }
    function draw(i, top = lists[i].scrollTop) {
        const pane = panes[i], v = views[i], list = lists[i], q = pane.querySelector('input').value.trim().toLowerCase();
        const count = captions[i];
        list.groupCount = 0;
        if (!v) {
            count.textContent = "";
            list.visibleRows = [];
            list.textContent = i ? __xT("VwYonUNa3wFyuF5NAXJxN2") : __xT("VwYonUNaOwlOuu5NAXJxN2");
            return;
        }
        const groups = [...viewGroups(v), { id: '', name: __xT("NKklG9u4") }], map = new Map(groups.map(g => [String(g.id), []]));
        for (const r of v.rows) {
            if (!i && selectedOnly && !chosen.has(key(r.id)))
                continue;
            if (q && !r.name.toLowerCase().includes(q) && !String(r.p.content || '').toLowerCase().includes(q) && !r.group?.name.toLowerCase().includes(q))
                continue;
            (map.get(String(r.group?.id ?? '')) || map.get('')).push(r);
        }
        list.innerHTML = (i ? `<div class="zm-status"><b></b>${btn('top', __xT("iKIX8eyp"))}</div>` : '') +
            groups.map((g, k) => {
                const rows = map.get(String(g.id));
                if (!rows.length && (!i || q))
                    return '';
                if (g.id !== '' || rows.length)
                    list.groupCount++;
                const open = !!q || (!i && selectedOnly) || expanded[i].has(String(g.id));
                const mount = open || !!(i && position?.after && rows.some(r => r.id === position.after));
                return `<div class="zm-folder" data-k="${k}"><div class="zm-line zm-head">
            <button data-do="toggle" aria-expanded="${open}${__xT("egzwcbGRo0C_JM6wKik0yEN1KldyDWEPM2JBAI2tce90MabulYr")}${h(g.name)}">${glyph(icons.toggle) + (i ? glyph(icons.folder) : '')}</button>
            <button data-do="group" data-group="${h(g.name)}" title="${i ? __xT("vxreTjqrvHegaKQs") : __xT("zGHYZrBhgLfHzGXywBIs4FekXWYuhVVRx9eGcG6N")}"><span>${h(g.name)}</span><small>${rows.length}${__xT("O7_3CHUxGvIFC1l3BQwh30RnHh32woqGsse0Nc2fSdOQ-bNS3nK9mP0f1YSdAoti0XgyAVJDMFkcdb_VeR6QE1R-W3GWc4whhEsbsMC1JRr")}${i ? btn('start', __xT("Q3JOJ0")) : ''}</div>
                    <div class="zm-rows" ${mount ? '' : 'data-lazy'} style="--zm-height:${57 * rows.length}px" ${open ? '' : 'hidden'}>${mount ? rowMarkup(i, rows) : ''}</div></div>`;
            }).join('') + (i ? btn('bottom', __xT("TTWOgZfqu0ManBP7")) : '') + (!map.size || !Array.from(map.values()).some(a => a.length) ? __xT("HAGdFHYWwrlG1WwTy9QU-jQ2x-wZFd_ZCwr") : '');
        list.visibleRows = Array.from(map.values()).flat();
        updateCaption(i);
        for (const el of list.querySelectorAll('[data-k]')) {
            el.group = groups[Number(el.dataset.k)];
            const head = el.querySelector('[data-group]');
            head.rows = map.get(String(el.group.id));
            if (!i)
                groupState(head, head.rows.reduce((n, r) => n + Number(chosen.has(key(r.id))), 0));
        }
        if (top)
            list.scrollTop = top;
    }
    function render(changedSide) {
        if (!active())
            return;
        const tops = lists.map(list => list.scrollTop);
        for (const i of [0, 1]) {
            if (typeof changedSide === 'number' && i !== changedSide)
                continue;
            clearTimeout(pending[i]);
            const field = selectors[i], name = original[i].value;
            if (typeof changedSide !== 'number')
                field.innerHTML = original[i].innerHTML;
            field.value = name;
            setText(action(i ? 'to' : 'from').querySelector('strong'), field.selectedOptions[0]?.label || name || __xT("-DE3DHvPyhr"));
            if (views[i]?.name !== name) {
                if (!i && selectedOnly)
                    resetFilter();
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
                        unselect(k);
                window.zero_stitch_promptsA = views[0]?.rows.map(r => r.p) || [];
                window.zero_stitch_sourceName = name;
            }
            draw(i, tops[i]);
        }
        showSide();
        summary();
        if (changedSide !== 0)
            placement();
    }
    function sync() {
        const mobile = !panel.classList.contains('zero-pc');
        const was = active();
        panel.classList.toggle('zm-mobile', mobile);
        panel.classList.toggle('zm-active', mobile && !classic);
        work.hidden = !mobile || classic;
        back.hidden = !mobile || !classic;
        if (was !== active() && original[0].length) {
            if (active())
                render();
            else
                import("./stitch.js?v=1.1.25").then(m => m.renderStitchList());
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
        selectors[i].onchange = e => { set(i, e.target.value); render(i); };
        const input = pane.querySelector('input');
        input.oninput = () => {
            clearTimeout(pending[i]);
            pending[i] = setTimeout(() => {
                if (!active() || !panel.isConnected)
                    return;
                draw(i, 0);
                if (i)
                    placement();
            }, 100);
        };
    }
    const pick = (pos, text) => { position = pos; label = text; placement(); summary(); };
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
                    unselect(key(rows[i].id, rows[i].from)); });
                box.remove();
                refreshSelection();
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
                const { performStitch } = await import("./stitch.js?v=1.1.25");
                if (await performStitch(rows.map(r => r.p), views[1].name, position, checks.map(el => el.checked), rows.map(r => r.from))) {
                    clearSelection();
                    resetFilter();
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
                if (!chosen.has(key(r.id))) {
                    choose(r, true);
                    refreshSelection(lists[0].querySelector('[data-r="' + r.index + '"]')?.closest('.zm-folder') || lists[0]);
                }
                side = 1;
                showSide();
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
            if (op === 'search')
                field.focus();
            else {
                clearTimeout(pending[i]);
                field.value = '';
                draw(i, 0);
                if (i)
                    placement();
            }
            return;
        }
        if (op === 'selectedOnly') {
            selectedOnly = !selectedOnly;
            setAttr(el, 'aria-pressed', selectedOnly);
            draw(0, 0);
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
            import("./editor.js?v=1.1.25").then(m => m.openQuickEditor(v.name, row.name, row.id, row.index));
            return;
        }
        if (el.hasAttribute('data-r')) {
            const r = v.rows[Number(el.dataset.r)];
            if (i)
                return pick({ after: r.id, groupId: String(r.group?.id ?? '') }, g.name + ' / ' + r.name + __xT("WiOwW2"));
            return updateOne(r, el);
        }
        else if (op === 'text') {
            const row = el.closest('.zm-row'), next = row.nextElementSibling;
            setAttr(el, 'aria-expanded', !next?.matches('pre'));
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
        else if (op === 'from' || op === 'to') {
            const next = op === 'to' ? 1 : 0;
            if (side === next || split)
                return;
            side = next;
        }
        else if (op === 'place')
            side = 1;
        else if (op === 'preview' && !position) {
            side = 1;
            showSide();
            return;
        }
        else if (op === 'preview' || op === 'selected')
            return review(op === 'selected');
        else if (op === 'clear') {
            clearSelection();
            label = '';
            position = null;
            placement();
            if (selectedOnly) {
                resetFilter();
                draw(0);
                summary();
            }
            else
                refreshSelection();
            return;
        }
        else if (op === 'fold' || op === 'expand') {
            const input = panes[0].querySelector('input'), open = op === 'expand';
            expanded[0].clear();
            if (open)
                for (const g of [...v.groups, { id: '' }])
                    expanded[0].add(String(g.id));
            if (input.value || selectedOnly) {
                clearTimeout(pending[0]);
                input.value = '';
                resetFilter();
                draw(0);
                return;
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
            refreshSelection(folder || lists[0]);
            return;
        }
        if (op !== "text")
            showSide();
    });
    const grip = work.querySelector('.zm-grip');
    function adjust(value) {
        const ratio = Math.max(25, Math.min(75, Math.round(value)));
        if (grip.getAttribute('aria-valuenow') === String(ratio))
            return;
        grip.setAttribute('aria-valuenow', String(ratio));
        work.style.setProperty('--zm-ratio', ratio + '%');
    }
    let track = null;
    const vertical = () => grip.offsetHeight > grip.offsetWidth;
    grip.onfocus = () => setAttr(grip, 'aria-orientation', vertical() ? 'vertical' : 'horizontal');
    grip.onpointerdown = e => {
        e.preventDefault();
        const rect = grip.parentElement.getBoundingClientRect();
        track = vertical() ? { start: rect.left, size: rect.width, axis: 'clientX' } : { start: rect.top, size: rect.height, axis: 'clientY' };
        grip.setPointerCapture(e.pointerId);
    };
    grip.onpointermove = e => {
        if (track && grip.hasPointerCapture(e.pointerId) && track.size)
            adjust((e[track.axis] - track.start) * 100 / track.size);
    };
    grip.onkeydown = e => {
        const d = ({ ArrowLeft: -5, ArrowUp: -5, ArrowDown: 5, ArrowRight: 5 })[e.key];
        if (!d)
            return;
        e.preventDefault();
        e.stopPropagation();
        adjust(Number(grip.getAttribute('aria-valuenow')) + d);
        localStorage.zero_mobile_ratio = grip.getAttribute('aria-valuenow');
    };
    const ratio = Number(localStorage.zero_mobile_ratio);
    if (ratio >= 25 && ratio <= 75)
        adjust(ratio);
    grip.onpointerup = () => { track = null; localStorage.zero_mobile_ratio = grip.getAttribute('aria-valuenow'); };
    grip.onpointercancel = () => { track = null; };
    const bar = nav.querySelector('.pc-tools');
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'zm-more';
    more.title = __xT("dOck0ZCh6A8AWTrlDkltWQDWmrr");
    more.setAttribute('aria-label', more.title);
    more.innerHTML = glyph(icons.tools);
    const toggle = on => {
        bar.classList.toggle('zm-history', on);
        setAttr(more, 'aria-expanded', on);
    };
    more.onclick = () => toggle(!bar.classList.contains('zm-history'));
    toggle(false);
    bar.prepend(nav.querySelector('.pc-brand').cloneNode(true));
    id('zero-theme-shortcut').before(more);
}
