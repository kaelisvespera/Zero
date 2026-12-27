import { T as __xT } from "../textTable.js?v=1.1.25";
import { PresetStars } from "../qr-snapshot/state.js?v=1.1.25";
import { scopeBar, searchBox } from "./catalog.js?v=1.1.25";
import { rememberPreset } from "./baseline.js?v=1.1.25";
import { initContextMenus, openContextMenu } from "./context-menu.js?v=1.1.25";
import { form, showTree } from "./library.js?v=1.1.25";
import { setupStitch } from "./pc-stitch.js?v=1.1.25";
import { initWorkbench } from "./workbench.js?v=1.1.25";
import { touchLayout, syncTouchLayout } from "./touch-picker.js?v=1.1.25";
import { initMobile } from "./mobile.js?v=1.1.25";
import { initLayout, applySize } from "./pc-layout.js?v=1.1.25";
import { WindowManager } from "./window.js?v=1.1.25";
import { escapeHtml as h } from "./utils.js?v=1.1.25";
import { overlayParent } from "./layers.js?v=1.1.25";
const byId = id => document.getElementById(id);
const button = (id, label) => `<button type="button" class="z-desktop z-btn" id="${id}">${label}</button>`;
function windowMenu(panel) {
    const toggle = byId('zero-window-mode-btn');
    const menu = document.createElement('section');
    menu.id = 'zero-window-options';
    menu.hidden = true;
    panel.append(menu);
    toggle.addEventListener('click', e => {
        if (!panel.classList.contains('zero-pc'))
            return;
        e.stopPropagation();
        const { mode, floating, dockedWidth } = WindowManager.getSettings();
        const modes = { fullscreen: __xT("vNhBE2"), floating: __xT("a0xmc8qP"), docked_left: __xT("jTnCKRvj__Z"), docked_right: __xT("IaaCKRvj__Z") };
        menu.innerHTML = Object.entries(modes).map(([k, v]) => `<button class="z-btn" data-mode="${k}" aria-pressed="${mode === k}">${v}</button>`).join('') + `${__xT("9TSvzeCkDRLOEFNQ5Yu_fDuRsmI26YaectibtPrULPPEkUlVyBI_hEWSwsE_Ek3xO5_ZbsTTXsMGRdnKP58hDVNKLH8CRvKxJKK5EF6TZhgZIvG-JxHY6DdNHPYFOaZv")}${parseInt(mode.startsWith('docked') ? dockedWidth : floating?.width) || 880}${__xT("tBvWtxfhB0sR2vViJidKtOmrMB5GmHjveMFmPI3kabQ0kPi0mAdPBM2o83zVI7hcueaCuzMK4gDvv6v6w3Qgu3xTeG3_eZ7ApYmyAmNOg_zTkNMZPrvc61SRzk0uUjQUAMu1QbzgJCmw4FH_ueBlPuFCNkW95CLHniQ78OqtVo3ppeyuhEI6m0")}${parseInt(floating?.height) || 680}" ${mode.startsWith('docked') ? 'disabled' : ''}></label>
         <button class="z-btn" id="z-apply-size">${mode.startsWith('docked') ? __xT("BVPddafMOXdgzgHK") : __xT("MdD4VuZwJg9f-2dUV4c")}${__xT("85cKOlDIFImYGDiyI1rTCOyEKNjF0ezHP85fWfyT6cnNjH4PNvC1neRtw0Kub6BcEvNV6pzW9IFSpg-ZAgOXnKfPpijFjAWyG4NPEy3uw9lgJ8HPP4nm2VZssy5tKFZ2YfAVn8zG6SWEMcZePPo1nwd2HHFu5USEkjW")}`;
        menu.hidden = false;
        menu.style.top = toggle.getBoundingClientRect().top - panel.getBoundingClientRect().top > panel.clientHeight / 2 ? 'auto' : '52px';
        menu.style.bottom = menu.style.top === 'auto' ? '52px' : 'auto';
        menu.onclick = event => {
            const btn = event.target.closest('button');
            if (!btn)
                return;
            if (btn.id === 'pc-go-size') {
                if (!panel.querySelector('.zero-tab-link[data-tab=settings].active'))
                    panel.querySelector('[data-tab=settings]').click();
                panel.dispatchEvent(new Event('zero-window-settings'));
            }
            else if (btn.dataset.mode)
                $('#zero-setting-window-mode-select').val(btn.dataset.mode).trigger('change');
            else {
                const [w, h] = Array.from(menu.querySelectorAll('input'), el => el.valueAsNumber);
                applySize(mode, w, h);
            }
            menu.hidden = true;
        };
    });
}
function library(panel) {
    const list = byId('manage-preset-list');
    const search = searchBox(__xT("FAwMZIvPyhr"), () => refresh(false));
    search.classList.add('pc-library-search');
    const scopes = scopeBar([['all', __xT("vNFnf2")], ['stars', __xT("HpRBc0")], ['current', __xT("SaA0ltkq6D3")]], () => refresh(false));
    const folded = new Set(), filtered = new Set();
    const title = document.createElement('strong');
    title.textContent = __xT("KJDGgLHsc9K");
    title.className = 'zc-mobile-title';
    const top = byId('manage-import').parentElement;
    top.prepend(title);
    top.after(search, scopes);
    const noResults = document.createElement('p');
    noResults.className = 'zc-empty';
    noResults.textContent = __xT("7siWHLjCGUJC0YNCBhc");
    noResults.hidden = true;
    list.before(noResults);
    const preview = document.createElement('aside');
    preview.id = 'zero-preset-preview';
    preview.className = 'z-desktop';
    list.after(preview);
    const label = byId('manage-select-all').parentElement.previousElementSibling;
    const allLabel = byId('manage-select-all').nextElementSibling;
    const pc = () => panel.classList.contains('zero-pc');
    const wide = () => panel.clientWidth >= 850;
    const tab = byId('zero-tab-manage');
    const batch = document.createElement('button');
    batch.type = 'button';
    batch.id = 'zc-books-batch';
    byId('manage-folder-open-new').after(batch);
    label.parentElement.classList.add('zc-select-books');
    function setBatch(on) {
        tab.classList.toggle('zc-batch', on);
        batch.setAttribute('aria-pressed', String(on));
        batch.textContent = on ? __xT("iNPapz") : __xT("FF_5f2");
    }
    setBatch(false);
    batch.onclick = () => {
        if (tab.classList.contains('zc-batch')) {
            list.clearBooks?.();
            setBatch(false);
        }
        else
            setBatch(true);
    };
    let selected, displayed, version = 0;
    const create = document.createElement('button');
    create.type = 'button';
    create.className = 'z-btn zc-new';
    create.textContent = __xT("-HkPGUV2-VW");
    create.title = __xT("PA563HvPyhr");
    create.id = 'lib-new';
    byId('manage-import').after(create);
    const foot = document.createElement('footer');
    foot.className = 'lib-foot';
    foot.innerHTML = __xT("i-mQD47ZqrPwUWs4cxXaQb1Lim6MidmgpS7X1GZ6tCnB3dECaCAfiRRuCMssN6KlQ_ma2Tl9EWJAfffpUXwR1C-yNQvQWbj0t3PHaSsVQjcL_sUfNYP1anj_uJAq6jBQwGffSOxl_57XWIOGctjnXFbeF44bbekv3lwcR2zdMRnwo6dLf5W4wmwDu_ewQfINBGPV-eBKdzR0ovv2Ql2SdV-VeTcnF1t_JG-i_hThSR8Hig5ORZ4-42z0g1Yr29xr0kdadLZ--gZrWfx5P5WM0sHz0SxurJWmpEWsVe1WrrWIiFqS3sBCcYAQeZ9pMAckEZM1hS3PE7PVNjV3hOX3Hdip-YMRvMnXir0mCmVYsvmXKos70bgvXA-lir4ZVIW0Gt6bySB0kw4cOg5sopFTmmuaQ3SD8jGEeEiwcTfDkFpDaLICwck3KsjuJMsfI-W-N4kPpP_DLzMMuh22Wozm3cByhJqlX1Nc9mAcKidu8IgQzqWzLcmc65wVKES0lbvwKx_KM3SSu_CsCXUNom2");
    const [count, clear, , copy, go] = foot.children;
    new ResizeObserver(() => byId('zero-tab-manage').style.setProperty('--lib-foot', foot.offsetHeight + 'px')).observe(foot);
    const moved = new Map();
    function syncLibrary() {
        if (pc() && !foot.isConnected) {
            byId('zero-tab-manage').append(foot);
            for (const node of [byId('manage-select-all').parentElement, byId('manage-folder-open-move'), byId('manage-delete')]) {
                const marker = document.createComment('mobile');
                node.before(marker);
                moved.set(node, marker);
                foot.insertBefore(node, node.tagName === 'LABEL' ? count : clear);
            }
        }
        else if (!pc() && foot.isConnected) {
            for (const [node, marker] of moved)
                marker.replaceWith(node);
            moved.clear();
            foot.remove();
            if (list.querySelector('input:checked'))
                setBatch(true);
        }
    }
    syncLibrary();
    panel.addEventListener('zero-layout', syncLibrary);
    const make = source => form(source ? __xT("tlPJlHvPyhr") : __xT("PA563HvPyhr"), __xT("KJDGgSIXODb"), source ? source + __xT("uwQPoGsxWBrUT0") : '', async (value) => (await import("./manage.js?v=1.1.25")).createBook(value, source));
    create.onclick = () => make();
    clear.onclick = async () => (await import("./manage.js?v=1.1.25")).clearBooks();
    copy.onclick = () => selected && make(selected);
    go.onclick = () => selected && assign(selected, 'target', true);
    function markPairs() {
        const source = byId('stitch-preset-source').value, target = byId('stitch-preset-target').value;
        for (const row of list.querySelectorAll('.manage-preset-row')) {
            const a = source === row.dataset.name, b = target === row.dataset.name;
            const side = a && b ? 'A/B' : a ? 'A' : b ? 'B' : '';
            if (row.dataset.side !== side)
                row.dataset.side = side;
        }
    }
    async function assign(name, side, open = false) {
        const main = await import("./main.js?v=1.1.25");
        await main.populatePresetSelects();
        const field = $('#stitch-preset-' + side);
        if (!Array.from(field[0].options).some(o => o.value === name))
            return toastr.info(__xT("X4oP7Lg4vcj-oYoU"));
        const other = side === 'source' ? 'target' : 'source';
        const peer = $('#stitch-preset-' + other);
        if (peer.val() === name && field.val() !== name) {
            peer.val(field.val());
            localStorage.setItem(other === 'source' ? 'zero_last_stitch_a' : 'zero_last_stitch_b', peer.val() || '');
        }
        field.val(name).trigger('change');
        markPairs();
        if (open)
            $('.zero-tab-link[data-tab=stitch]').trigger('click');
    }
    const migrate = async (name) => (await import("./migration.js?v=1.1.25")).openMigration(name);
    function choose(row, force = false) {
        const name = row?.dataset.name;
        const prior = list.querySelector('.z-current');
        if (prior !== row) {
            prior?.classList.remove('z-current');
            prior?.removeAttribute('aria-current');
            row?.classList.add('z-current');
            row?.setAttribute('aria-current', 'true');
        }
        if (!force && selected === name && preview.childElementCount)
            return;
        if (name)
            rememberPreset(name);
        selected = name;
        copy.disabled = go.disabled = !name;
        inspect(name);
    }
    async function inspect(name, history) {
        const same = !!name && displayed?.name === name;
        history ??= same && displayed.history;
        const scroller = same && displayed.history === history && preview.querySelector('.pc-preview-list');
        const top = scroller?.scrollTop || 0;
        const folded = new Set(scroller ? Array.from(scroller.querySelectorAll('details:not([open])'), x => x.dataset.group) : []);
        const ticket = ++version;
        preview.stopObserving?.();
        if (!pc() || !wide() && !preview.classList.contains('pc-open')) {
            preview.replaceChildren();
            displayed = null;
            return;
        }
        if (!name) {
            displayed = null;
            preview.textContent = __xT("7siWHLjCGUJC0YNCBhc");
            return;
        }
        if (!scroller)
            preview.replaceChildren();
        try {
            const { readView } = await import("./migration.js?v=1.1.25");
            if (ticket !== version)
                return;
            const view = readView(SillyTavern.getContext().getPresetManager('openai'), name);
            showTree(preview, view, assign, migrate, (next = history) => {
                if (selected === name)
                    inspect(name, next);
            }, history);
            displayed = { name, history };
            for (const el of preview.querySelectorAll('details'))
                if (folded.has(el.dataset.group))
                    el.open = false;
            if (top)
                preview.querySelector('.pc-preview-list').scrollTop = top;
        }
        catch (err) {
            preview.textContent = err.message;
        }
    }
    function open(row) {
        if (!wide())
            preview.classList.add('pc-open');
        choose(row);
    }
    list.addEventListener('click', e => {
        const row = e.target.closest('.manage-preset-row');
        const button = e.target.closest('button');
        if (button?.matches('.zc-folder')) {
            const closed = search.value.trim() ? filtered : folded;
            const key = button.dataset.folderId;
            if (!closed.delete(key))
                closed.add(key);
            return refresh(false);
        }
        if (!row)
            return;
        if (button?.matches('.zc-star')) {
            const stars = PresetStars.read();
            if (!stars.delete(row.dataset.name))
                stars.add(row.dataset.name);
            PresetStars.write(stars);
            list.booksKey = null;
            button.setAttribute('aria-pressed', String(stars.has(row.dataset.name)));
            return refresh(false);
        }
        if (button?.matches('.zc-view')) {
            if (pc())
                return open(row);
            return previewOnPhone(row, button);
        }
        if (!pc() && !tab.classList.contains('zc-batch') && !e.target.closest('button,input,label')) {
            e.stopImmediatePropagation();
            return previewOnPhone(row, row.querySelector('.zc-view'));
        }
        if (!pc() || e.target.closest('button,input,label,.zc-tree'))
            return;
        e.stopImmediatePropagation();
        open(row);
    }, true);
    list.addEventListener('contextmenu', e => {
        const row = e.target.closest('.manage-preset-row');
        if (!row || !pc())
            return;
        const name = row.dataset.name, checkbox = row.querySelector('input');
        const items = [
            { label: __xT("KJCpgGHyF9x"), icon: 'eye', run: () => open(row) },
            { label: __xT("3xAXAlSQ0VyyJls8dxBThK"), icon: 'arrow-left', run: () => assign(name, 'source') },
            { label: __xT("3xAXAlSQ0V2wn8yjdxBbhK"), icon: 'arrow-right', run: () => assign(name, 'target') },
            { label: __xT("sO1XZ7mqnDOEy2"), icon: 'shuffle', run: () => migrate(name) },
            { label: checkbox.checked ? __xT("ATapxqQlnkz") : __xT("OcJeR6L-o3ucZ0"), icon: 'check', run: () => checkbox.click() },
            { label: __xT("LLZroly-"), icon: 'pen', run: () => row.querySelector('.manage-preset-rename').click() }
        ];
        items.push({ label: __xT("tlPJlHvPyhr"), icon: 'copy', run: () => make(name) }, { label: __xT("ShOH3bIEn4K"), icon: 'scissors', run: () => assign(name, 'target', true) });
        if (row.dataset.name !== SillyTavern.getContext().getPresetManager('openai').getSelectedPresetName())
            items.push({ label: __xT("2ASHXoqVjXXyhw15"), icon: 'trash-can', danger: true,
                run: async () => (await import("./manage.js?v=1.1.25")).handleBatchDelete([name]) });
        openContextMenu(e, items, row);
    });
    async function previewOnPhone(row, button) {
        if (byId('zero-book-sheet') || button.getAttribute('aria-expanded') === 'true')
            return;
        button.setAttribute('aria-expanded', 'true');
        try {
            const { readView } = await import("./migration.js?v=1.1.25");
            if (!row.isConnected || pc() || byId('zero-book-sheet'))
                return;
            const name = row.dataset.name;
            const { rows } = readView(SillyTavern.getContext().getPresetManager('openai'), name);
            const buckets = new Map();
            for (const r of rows) {
                if (!buckets.has(r.group))
                    buckets.set(r.group, []);
                buckets.get(r.group).push(r);
            }
            const shell = document.createElement('div');
            shell.id = 'zero-book-sheet';
            shell.className = 'zero-pc-overlay';
            shell.innerHTML = __xT("wO4453HexXJJ-jJna0AQAmfh52Q7-iCuamFut3BYPEfok_SRh8k5y9pIPE6vaMOQRU6kuNSZLTUBkY3TQ9-UinVsgxdquDnVrFPLTJj2NaDPwwPkZghb_WNhSUfRi-AJn9kuZeGNGXhEmWJAEygZcYtVOr1HM7X2oYOEiJDWbttkXZyX6jHu-QjGPQZde2fdSv8m9x9ez0RSDW1nKhJhYTen024H2nWbUeZqXXD5KsjbIzOv") + __xT("zJa0AhQY82kWmcsxHRCF5w04CabNGd26beSZL-zJxBjHr2yU2VmdgtAQymxLHwu_hHK3ItI8utnMlxzsqjNSaW2E3MhF8MzzEZ2mL8jObntQlN0S5ewLC40_maXQaK3dG06U_-sPsvaqKDKluIUijTHFA4sXH6R4oSTe7QuDQDQn9E7RM__QJOqHf009sly3L167fwFI1ki7FfLV_yt_APKnFU-QtcsksKkDhUGgX_qqn6rmjKEsC13Ei4A") +
                '<div class="zc-book-meta"><b>' + h(name) + '</b><small>' + buckets.size + __xT("uwz5Pesx8db7sz") + rows.length + __xT("5AqA58TybZjY9hov4Lj-Im-Gg98dLJkhwD3-Dt0WVcK") +
                '<div class="zc-tree"></div></section>';
            const tree = shell.querySelector('.zc-tree');
            if (!rows.length)
                tree.textContent = __xT("XbyPCGHyF9x");
            for (const [group, items] of buckets) {
                const part = document.createElement('details');
                part.innerHTML = '<summary><b>' + h(group?.name || __xT("NKklG9u4")) + '</b><small>' + items.length + __xT("xiRiz9u7ARor3eJ_3VYXII24gVkmxRgbzpfjUSYOqaq2TuGf3HNGQK");
                part.ontoggle = () => {
                    if (!part.open || part.childElementCount > 1)
                        return;
                    const fragment = document.createDocumentFragment();
                    for (const r of items) {
                        const node = document.createElement('div');
                        const enabled = r.slot?.enabled ?? r.p.enabled ?? true;
                        node.innerHTML = '<b>' + h(r.name) + '</b><small' + (enabled ? ' class="is-on"' : '') + '>' + (enabled ? __xT("0NIjW2") : __xT("rRFqj0")) + '</small>';
                        const content = String(r.p.content || '');
                        const body = document.createElement('p');
                        body.textContent = content.length > 160 ? content.slice(0, 160) + __xT("HP3") : content || __xT("cRsKZT--oY09Q0");
                        node.append(body);
                        if (content.length > 160) {
                            const more = document.createElement('button');
                            more.type = 'button';
                            more.textContent = __xT("blfH3e43rv3");
                            more.onclick = () => { body.textContent = content; more.remove(); };
                            node.append(more);
                        }
                        fragment.append(node);
                    }
                    part.append(fragment);
                };
                tree.append(part);
            }
            const close = shell.querySelector('[data-back]');
            close.onclick = () => {
                shell.remove();
                button.setAttribute('aria-expanded', 'false');
                if (button.isConnected)
                    requestAnimationFrame(() => button.focus({ preventScroll: true }));
            };
            overlayParent().append(shell);
            close.focus({ preventScroll: true });
        }
        catch (err) {
            toastr.warning(err.message);
        }
        finally {
            if (!byId('zero-book-sheet'))
                button.setAttribute('aria-expanded', 'false');
        }
    }
    let members = [];
    function refresh(force = true) {
        const desktop = pc();
        const text = search.value.trim().toLowerCase();
        if (!text)
            filtered.clear();
        if (force) {
            list.classList.toggle('zc-large', list.childElementCount > 90);
            members = Array.from(list.children, item => item.matches('.manage-preset-row') ?
                { item, name: item.dataset.name.toLowerCase(), star: item.querySelector('.zc-star'), current: !!item.querySelector('small') } :
                { item, head: item.querySelector('.zc-folder') });
            if (desktop)
                markPairs();
        }
        const closed = text ? filtered : folded;
        const rows = [];
        let heading, total = 0, stars = 0, found = 0, count = 0, hide = false;
        const finish = () => {
            if (!heading)
                return;
            heading.parentElement.hidden = !count;
            heading.lastChild.textContent = count;
        };
        for (const { item, head, name, star, current: active } of members) {
            if (head) {
                finish();
                heading = head;
                count = 0;
                hide = closed.has(head.dataset.folderId);
                head.setAttribute('aria-expanded', String(!hide));
            }
            else if (star) {
                const liked = star.getAttribute('aria-pressed') === 'true';
                const match = !text || name.includes(text);
                if (match) {
                    total++;
                    if (liked)
                        stars++;
                }
                const show = match && (scopes.value === 'all' || (scopes.value === 'stars' ? liked : active));
                if (show) {
                    count++;
                    found++;
                }
                const hidden = !show || hide;
                if (item.hidden !== hidden)
                    item.hidden = hidden;
                if (!hidden)
                    rows.push(item);
            }
        }
        finish();
        scopes.counts(total, stars);
        noResults.hidden = !!found || !members.some(m => m.star);
        label.textContent = desktop ? __xT("ZiQRyRQ29oBGS2KhVy6QsNUufSy17F2WoIK") : __xT("L3ttTkU_aqj");
        allLabel.textContent = desktop ? __xT("vNp5f2") : __xT("3r6eRGnmRBdCZz");
        if (!force && members.length)
            import("./manage.js?v=1.1.25").then(m => m.updateManageSelection());
        if (!desktop || wide())
            preview.classList.remove('pc-open');
        if (list.dataset.focusName) {
            selected = list.dataset.focusName;
            delete list.dataset.focusName;
        }
        const row = rows.find(el => el.dataset.name === selected) || rows.find(el => el.querySelector('small')) || rows[0];
        if (desktop || selected)
            choose(desktop ? row : null, force);
    }
    panel.querySelector('.zero-tab-link[data-tab=manage]').addEventListener('click', markPairs);
    window.addEventListener('zero-content-updated', e => {
        if (pc() && selected && e.detail?.presetName === selected && !byId('zero-tab-manage').classList.contains('zero-tab-inactive'))
            inspect(selected);
    });
    panel.addEventListener('zero-layout', () => refresh(false));
    list.refreshBooks = refresh;
    if (list.childElementCount)
        refresh();
    window.addEventListener('zero-preset-saved', () => {
        if (selected && !byId('zero-tab-manage').classList.contains('zero-tab-inactive'))
            inspect(selected);
    });
    let wasWide = false;
    new ResizeObserver(([entry]) => {
        if (!entry.contentRect.width)
            return;
        const next = entry.contentRect.width >= 850;
        if (wasWide !== next) {
            wasWide = next;
            refresh();
        }
    }).observe(panel);
}
let styles;
export function prepareDesktopStyles() {
    if (styles)
        return styles;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('./desktop.css?v=1.1.25', import.meta.url).href;
    styles = new Promise(resolve => {
        link.onload = () => resolve(true);
        link.onerror = () => {
            link.remove();
            styles = null;
            resolve(false);
        };
    });
    document.head.append(link);
    return styles;
}
export function initDesktop(panel) {
    const mq = matchMedia('(min-width: 800px)');
    const desktop = () => {
        const enabled = !touchLayout();
        panel.classList.toggle('zero-pc', enabled);
        panel.dispatchEvent(new Event('zero-layout'));
        for (const row of panel.querySelectorAll('.stitch-row'))
            row.draggable = enabled;
        if (!enabled && byId('zero-window-options'))
            byId('zero-window-options').hidden = true;
    };
    desktop();
    mq.addEventListener('change', desktop);
    windowMenu(panel);
    library(panel);
    initContextMenus(panel);
    const search = byId('stitch-peek-search-container');
    const drawer = byId('stitch-target-peek-drawer');
    const syncSearch = () => {
        byId('zero-tab-stitch').classList.toggle('z-peek-expanded', drawer.classList.contains('expanded'));
        const wide = drawer.classList.contains('expanded') && panel.stitchWide;
        const parent = byId(wide ? 'stitch-peek-header' : 'stitch-peek-body');
        if (parent !== search.parentElement)
            parent.prepend(search);
        byId('zero-tab-stitch').classList.toggle('pc-has-grid', wide);
        const header = byId('stitch-peek-header'), setup = panel.querySelector('.stitch-setup');
        if (wide && header.parentElement !== setup)
            setup.append(header);
        if (!wide && header.parentElement !== drawer)
            drawer.prepend(header);
    };
    const sizeStitch = width => {
        const wide = panel.classList.contains('zero-pc') && !byId('zero-tab-stitch').classList.contains('pc-original') && width >= 850;
        if (panel.stitchWide === wide)
            return;
        panel.stitchWide = wide;
        syncSearch();
        panel.dispatchEvent(new Event('zero-stitch-width'));
    };
    panel.prepareStitchWidth = () => sizeStitch(panel.classList.contains('zero-window-fullscreen') ? window.innerWidth : panel.clientWidth);
    panel.addEventListener('zero-layout', panel.prepareStitchWidth);
    new ResizeObserver(([entry]) => {
        if (entry.contentRect.width)
            sizeStitch(entry.contentRect.width);
    }).observe(panel);
    new MutationObserver(syncSearch).observe(drawer, { attributes: true, attributeFilter: ['class'] });
    const stitchTab = byId('zero-tab-stitch');
    byId('stitch-search-toggle').insertAdjacentHTML('afterend', button('pc-open-original', __xT("NahpMhIEn4K")));
    const original = byId('pc-open-original');
    original.title = __xT("OpFhGoOcPvE8krq5yn_5gK");
    original.onclick = () => {
        const classic = stitchTab.classList.toggle('pc-original');
        original.textContent = classic ? __xT("AqueNsV2MDj") : __xT("NahpMhIEn4K");
        original.title = classic ? __xT("Pfi6gnCa9M9QfYkC") : __xT("OpFhGoOcPvE8krq5yn_5gK");
        panel.prepareStitchWidth();
    };
    byId('zero-history-undo').insertAdjacentHTML('beforebegin', button('zero-upgrade-btn', __xT("ekOXCwsq-Yb")));
    byId('zero-window-mode-btn').insertAdjacentHTML('beforebegin', button('zero-theme-shortcut', ''));
    initLayout(panel);
    initMobile(panel);
    byId('zero-upgrade-btn').onclick = async () => (await import("./migration.js?v=1.1.25")).openMigration();
    byId('contrast-start').insertAdjacentHTML('beforebegin', button('contrast-standalone-regex', __xT("nl3CMGp5Jfj")) + __xT("xuQ0IxqWCT-YU5F8smK69XOmw9xxqONWKYVGOmAK6yQCn6AlXYgomVGdpj15tRuxADSQgbGtLiHogayYLtp1gIh2U2GxRHg7ui8pvpgyMtx2ixmGUuF1bOpRGpyGffHqQB2yEeFKImiE6fgDRKZT-ceigOxg-_pE9Ohv1SQqRzKafREddSHmhT1a9GUxdH6knK4Jk6hnTiSCJXdNHQbd71eaMmIsAbdVRLRbW3Mmm4kt6tnCUerDf3kGD1ZvV1mrMpZU_0pYBNICi1wijsgZT874-d_WL83q8z-OpdzX3djy-2Ag-uj"));
    byId('regex-migrate-selected-btn').insertAdjacentHTML('afterend', button('zero-regex-all', __xT("A-bY0KxJqvLsreX4FtsGbL5ZWjK")));
    byId('stitch-peek-search-toggle').insertAdjacentHTML('beforebegin', button('zero-only-stitched', __xT("zNQ2ZS4Xik2")));
    byId('zero-only-stitched').onclick = async function (e) {
        e.stopPropagation();
        this.setAttribute('aria-pressed', String(this.getAttribute('aria-pressed') !== 'true'));
        await (await import("./stitch.js?v=1.1.25")).renderTargetBPeek();
    };
    byId('stitch-swap-btn').insertAdjacentHTML('beforebegin', button('zero-only-selected', __xT("dyyez6Oa")));
    byId('zero-only-selected').onclick = function () {
        const enabled = byId('stitch-list').classList.toggle('z-selected-only');
        this.setAttribute('aria-pressed', String(enabled));
    };
    setupStitch(panel);
    initWorkbench(panel);
    syncTouchLayout(panel);
    panel.addEventListener('zero-layout', () => syncTouchLayout(panel));
}
