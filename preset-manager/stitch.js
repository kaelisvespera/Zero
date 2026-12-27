import { T as __xT } from "../textTable.js?v=1.1.25";
import { popupChoices } from "./migration-picker.js?v=1.1.25";
import { getPresetPrompts, escapeHtml, debounce, savePresetWithoutRegexToast, showBindRegexModal, syncBoundRegexOnPromptToggle, migrateBoundRegexes } from "./utils.js?v=1.1.25";
import { overlayParent } from "./layers.js?v=1.1.25";
import { openContextMenu } from "./context-menu.js?v=1.1.25";
import { anchorRow } from "../qr-snapshot/scroll-anchor.js?v=1.1.25";
import { rowBlocks, stitchWindow } from "./row-blocks.js?v=1.1.25";
import { enableDrag } from "./drag.js?v=1.1.25";
import { prepareTarget, insertPrompts, stitchOutsideGroups, inheritStitchGroups } from "./stitch-data.js?v=1.1.25";
import { getOpenai, StitchOrigins, HistoryManager, UiStateManager, GroupManager, OpLogManager, PresetManager } from "../qr-snapshot/state.js?v=1.1.25";
import { buildGroupedLayout } from "../qr-snapshot/entry-layout.js?v=1.1.25";
import { matchStitch, highlightText as highlightTextUtil } from "../qr-snapshot/search-util.js?v=1.1.25";
let renderedOrder;
function activeOrder() {
    const name = SillyTavern.getContext().getPresetManager('openai')?.getSelectedPresetName?.();
    if (!name || !['stitch-preset-source', 'stitch-preset-target'].some(id => document.getElementById(id)?.value === name))
        return null;
    const manager = PresetManager.getPromptManager();
    const rows = manager?.getPromptOrderForCharacter?.(manager.activeCharacter);
    return rows?.length ? { name, rows } : null;
}
export function hostOrderChanged() {
    const current = activeOrder();
    if (!current || !renderedOrder)
        return Boolean(current) !== Boolean(renderedOrder);
    return current.name !== renderedOrder.name || current.rows.length !== renderedOrder.ids.length ||
        current.rows.some((r, i) => (r?.identifier ?? r) !== renderedOrder.ids[i]);
}
async function readStitchPrompts(presetName) {
    if (SillyTavern.getContext().getPresetManager('openai')?.getSelectedPresetName?.() === presetName) {
        const current = PresetManager.loadSync({ updateCache: false });
        if (current?.name === presetName)
            return current.prompts;
    }
    return getPresetPrompts(presetName);
}
function regexNames(preset) {
    const names = new Map();
    const scripts = preset?.extensions?.regex_scripts;
    if (Array.isArray(scripts)) {
        for (const script of scripts) {
            if (script)
                names.set(String(script.id || script.scriptName), script.scriptName || script.id);
        }
    }
    return names;
}
function stitchRows(allPrompts, visiblePrompts, name, searching) {
    const indices = new Map(visiblePrompts.map((prompt, index) => [prompt, index]));
    return buildGroupedLayout(allPrompts, GroupManager.get(name), UiStateManager.get().ungroupedCol === true, GroupManager.hasShared(name)).flatMap(row => {
        const members = row.members.filter(p => indices.has(p)).map(p => ({ prompt: p, index: indices.get(p) }));
        return members.length || (!searching && !row.group.virtual) ? [{ group: row.group, members }] : [];
    });
}
export let stitch_batch_mode = false;
let _cachedStitchPrompts = null;
let _cachedStitchName = null;
const scrollPositions = new Map();
const filteredPositions = new WeakMap();
let sourceRender = 0;
let targetRender = 0;
let savingStitch = false;
function rememberScroll(el) {
    const key = el?.dataset.zeroScrollKey;
    if (!key || !el.clientHeight)
        return;
    if (el.dataset.zeroFiltered)
        filteredPositions.set(el, el.scrollTop);
    else
        scrollPositions.set(key, el.scrollTop);
}
function restorePane(el, key, filtered) {
    if (!el || !key)
        return;
    const first = !el.dataset.zeroScrollKey;
    const sameFilter = el.dataset.zeroScrollKey === key && el.dataset.zeroFiltered === filtered;
    if (!sameFilter)
        filteredPositions.delete(el);
    el.dataset.zeroScrollKey = key;
    el.dataset.zeroFiltered = filtered || '';
    const top = filtered ? (sameFilter ? filteredPositions.get(el) ?? 0 : 0)
        : scrollPositions.get(key) ?? Number(localStorage.getItem(key) || 0);
    if (first && !top)
        return;
    if (el.clientHeight)
        el.scrollTop = top;
}
export function initScroll() {
    for (const el of document.querySelectorAll('#stitch-list, #stitch-peek-body')) {
        const persist = debounce(key => localStorage.setItem(key, scrollPositions.get(key)), 150);
        $(el).off('scroll.zero-stitch').on('scroll.zero-stitch', () => {
            const key = el.dataset.zeroScrollKey;
            if (!key)
                return;
            if (el.dataset.zeroFiltered)
                return filteredPositions.set(el, el.scrollTop);
            scrollPositions.set(key, el.scrollTop);
            persist(key);
        });
    }
}
export function restoreScroll() {
    const name = $('#stitch-preset-source').val() || $('#stitch-preset-target').val();
    restorePane(document.getElementById('stitch-list'), name && 'zero_scroll_stitch_list_' + name, $('#stitch-search-input').val()?.trim());
}
export function restorePeekScroll() {
    const name = $('#stitch-preset-target').val();
    const filter = $('.zero-pc #zero-only-stitched').attr('aria-pressed') === 'true' ? 'tracked:' : '';
    restorePane(document.getElementById('stitch-peek-body'), name && 'zero_scroll_stitch_peek_' + name, filter + ($('#stitch-peek-search-input').val()?.trim() || ''));
}
function bindPreview($list, prefix, prompts, highlight) {
    let openRow;
    const trigger = prefix === 'stitch' ? '.stitch-row-expand-trigger' : '.stitch-peek-expand-trigger';
    $list.off('click.preview').on('click.preview', trigger, function (e) {
        e.stopPropagation();
        const row = this.closest('.' + prefix + '-row');
        if (row.closest('.zero-pc')) {
            if (e.target.closest('.stitch-bound-regex-badge'))
                return;
            if (e.target.closest('.pc-pick')) {
                row.querySelector('.stitch-item-cb').click();
                return;
            }
            if (e.target.closest('span.stitch-peek-expand-trigger')) {
                const p = prompts[Number(row.dataset.index)], name = $('#stitch-preset-target').val();
                if (p)
                    import("./editor.js?v=1.1.25").then(m => m.openQuickEditor(name, p.name, p.identifier));
                return;
            }
        }
        const previous = openRow;
        const restore = anchorRow(row);
        if (previous) {
            $(previous).next().hide().empty();
            $(previous).find('.fa-chevron-up').removeClass('fa-chevron-up').addClass('fa-chevron-down');
            openRow = null;
        }
        if (previous === row)
            return restore();
        const $content = $(row).next();
        const prompt = prompts[Number($content.attr('data-index'))];
        $content.html(highlight(prompt?.content || '', 'content')).show();
        $(row).find('.fa-chevron-down').removeClass('fa-chevron-down').addClass('fa-chevron-up');
        openRow = row;
        restore();
    });
}
export function toggleStitchBatchMode() {
    stitch_batch_mode = !stitch_batch_mode;
    return stitch_batch_mode;
}
export function resetStitchBatchMode() {
    stitch_batch_mode = false;
}
export function toggleStitchActions(button, event) {
    const previous = document.getElementById('zero-stitch-actions');
    const closing = previous?.previousElementSibling === button;
    previous?.remove();
    if (!event && closing)
        return;
    const actions = [
        ['bind-regex', 'link', __xT("k_GT_ep5Jfj")],
        ['edit', 'pencil', __xT("phnF8K")],
        ['clone', 'clone', __xT("-u_XVz")],
        ['move', 'sort', __xT("8blnVz")],
        ['fav', 'star', __xT("HpRBc0")],
    ];
    if ($('#stitch-preset-source').val() && $('#stitch-preset-target').val()) {
        actions.push(['action', 'arrow-right-to-bracket', __xT("aAILW2")]);
    }
    actions.push(['delete', 'trash-can', __xT("WNWGjz")]);
    if (event) {
        const index = Number(button.dataset.index);
        return openContextMenu(event, actions.map(([action, icon, label]) => ({ action, icon, label, index })), button.closest('.stitch-row'));
    }
    const menu = document.createElement('div');
    menu.id = 'zero-stitch-actions';
    menu.className = 'stitch-action-dropdown';
    const index = Number(button.dataset.index);
    menu.innerHTML = actions.map(([action, icon, label]) => `<div class="stitch-${action}-btn interactable" data-index="${index}"><i class="fa-solid fa-${icon}"></i>${label}</div>`).join('');
    button.after(menu);
    const list = button.closest('#stitch-list,.zm-list').getBoundingClientRect();
    const bounds = button.getBoundingClientRect();
    if (list.bottom - bounds.bottom < menu.offsetHeight && bounds.top - list.top > list.bottom - bounds.bottom) {
        menu.style.top = 'auto';
        menu.style.bottom = '100%';
    }
}
function sourceBadge(from) {
    if (!from)
        return '';
    const name = String(from);
    return '<small class="z-desktop z-origin" title="' + escapeHtml(name) + '"><span>' + escapeHtml(name.trim().split(/\s/)[0] || __xT("2idcjTF-")) + '</span></small>';
}
function entryLabel(title, prompt) {
    const text = prompt.content?.slice?.(0, 120)?.trim() || __xT("XbyPCGp5rv3");
    return '<span class="pc-entry-name" title="' + escapeHtml(prompt.name || prompt.identifier || __xT("NKAroly-")) + '">' + title + '</span><small class="z-desktop z-snippet">' + escapeHtml(text) + '</small>';
}
function renderStitchRowHTML(pA, index, effectiveName, regexMapA, currentPresetNames, highlightText, badgeMode, origin) {
    const nameStr = highlightText(pA.name || pA.identifier || __xT("NKAroly-"), 'name');
    const boundIds = Array.isArray(pA.bound_regex_ids) ? pA.bound_regex_ids : [];
    let regexBadgeHtml = '';
    if (badgeMode === 'all') {
        if (boundIds.length > 0) {
            const boundNames = boundIds.map(id => regexMapA.get(String(id)) || id);
            const boundTitle = `${__xT("IT8rZ1XUkZz")}${boundIds.length}${__xT("-0BQAUoRP3UbjMCtYWwrhK")}` + boundNames.join('\n');
            regexBadgeHtml = `<span class="stitch-bound-regex-badge interactable" data-prompt-id="${escapeHtml(pA.identifier)}" data-preset="${escapeHtml(effectiveName)}" style="background: rgba(255,255,255,0.06); border: 1px solid var(--SmartThemeBorderColor); color: var(--SmartThemeQuoteColor); padding: 1px 6px; border-radius: 4px; font-size: 10px; cursor: pointer; display: inline-flex; align-items: center; gap: 3px;" title="${escapeHtml(boundTitle)}${__xT("ZFH0jxTXXcw-S9Uh3UKMxnCh5vO35igqkz1KnI6UNl1-dQUjyomftY4t3qnsN98kTRdghc4YMokhmJBvuYvbupZN-0Uy-4CwDbBIWdQn4h4zu-4Rq7BhCBQiy0p5sYfqw_3rEz")}${boundIds.length}): ${escapeHtml(boundNames.slice(0, 2).join(', '))}${boundNames.length > 2 ? '...' : ''}</span>`;
        }
        else {
            regexBadgeHtml = `<span class="stitch-bound-regex-badge interactable" data-prompt-id="${escapeHtml(pA.identifier)}" data-preset="${escapeHtml(effectiveName)}${__xT("YZzdWARzajtyoz4cMvgtLrA0rDfPzotIqdnmE2ZLFU3eL7SZWdY1N_hA9qvJnI8jF9CC8prYIsZ1-lJBI0C5Lk_gmXMIT1Y60MJ9BUaVdmctfUfZXgA18FIJomCYkn9JzQ-mhu_eGkrvi_rZG9WkK4SRYhhgYU0Ome-1pTNkkR8fBwGpjY2ivsiSIU6OadZ0fo3HjjOzTs2V--3l2d3UKm9Yui7mjyqBpts8iZVWwRgKv8zRB2ZKVIyiqU1ETb2MNX4iL7w0bBeQEVToIGlrQ-OdUWzOSqjVRBxnEdqygFHNNJEFt_Dtww2yQX1DRS72ameoKkLrkkHVXUqxyFHWOk0_hhV8CaCX1Me0rWpqs6V6DC92vmdaxB130SZcRuBRhHxBh8PATVKXwT0ABGwYp8Gl5JEeULM4c5LWt_QCwv3uB9_-a9YYCTh63BxjOuT2VnKQNbL3GCEDAxpUdFauxMEnI5aC_MQ4TZRbdn9QFGSNdZid1nGI9myPbUIAmN_GMCh2ulXUWvTESM7kMJZrTvxzmlV5PPTEN0CPWQeedv21WHyChtdu_mLmJYyPxoFtaN1jV8YP97xpuF0xB9pGnsF87sqs61UCswhtrfoZmoEYdsVS18p9vC8xkXrVU1o5SEmFZQ3J5ThHDmCwqHkqQYx2-su8V8WBO5ADJRqqJf9zxTQQI9juJivyQxfU4OA8ljbwDm3IpzYY90a9_LH0Tigp19xYIuBMnhS7llTVFtwOS_Yhue6gvgRcQNKR42XL4x_U1zkIq_of0z8TPACPvIi_jntjfCSWD7E50EuuCZ1VcNG0fJOXg4bMI9g18x69XrBX-thXOdxSZ8P5Zj1kpASqtyKu03dgxuzvk4rVYFb")}`;
        }
    }
    else if (badgeMode === 'bound_only') {
        if (boundIds.length > 0) {
            const boundNames = boundIds.map(id => regexMapA.get(String(id)) || id);
            const boundTitle = `${__xT("IT8rZ1XUkZz")}${boundIds.length}${__xT("-0BQAUoRP3UbjMCtYWwrhK")}` + boundNames.join('\n');
            regexBadgeHtml = `<span class="stitch-bound-regex-badge interactable" data-prompt-id="${escapeHtml(pA.identifier)}" data-preset="${escapeHtml(effectiveName)}" style="background: rgba(255,255,255,0.06); border: 1px solid var(--SmartThemeBorderColor); color: var(--SmartThemeQuoteColor); padding: 1px 6px; border-radius: 4px; font-size: 10px; cursor: pointer; display: inline-flex; align-items: center; gap: 3px;" title="${escapeHtml(boundTitle)}${__xT("ZFH0jxTXXcw-S9Uh3UKMxnCh5vO35igqkz1KnI6UNl1-dQUjyomftY4t3qnsN98kTRdghc4YMokhmJBvuYvbupZN-0Uy-4CwDbBIWdQn4h4zu-4Rq7BhCBQiy0p5sYfqw_3rEz")}${boundIds.length}): ${escapeHtml(boundNames.slice(0, 2).join(', '))}${boundNames.length > 2 ? '...' : ''}</span>`;
        }
    }
    let metaHtml = '';
    const metaParts = [];
    if (pA.fav_origin_preset) {
        let badgeColor = 'rgba(123, 140, 222, 0.15)';
        let badgeTextColor = 'var(--zero-info-color, #2196F3)';
        let originText = pA.fav_origin_preset;
        const exists = currentPresetNames.has(pA.fav_origin_preset);
        if (!exists) {
            badgeColor = 'rgba(255, 255, 255, 0.05)';
            badgeTextColor = 'rgba(255, 255, 255, 0.4)';
            originText = `${pA.fav_origin_preset}${__xT("2QrOhY7ngPEW-Vz8")}`;
        }
        metaParts.push(`<span style="background: ${badgeColor}; color: ${badgeTextColor}; padding: 1px 6px; border-radius: 4px; font-size: 10px; display: inline-flex; align-items: center; gap: 4px;"><i class="fa-solid fa-map-pin"></i> ${highlightText(originText, 'origin')}</span>`);
    }
    if (pA.fav_note) {
        metaParts.push(`${__xT("Yt6bI6aS73pSi3-g7_Fqiww5OW9JSOAT74u0TCPc6ohAweoVDcfCyelAKmNUe5Bw9Ap3aTqx9EzefrBpFV7kQPpiufu-YOMtYcVwCnp7vjcbtXUEDKBY-ZGWO8cHqoVSp2pBHFVBXLf8mYk_4ito8XTm9cYAhDz3B6jeMt96TL6mcJVH30FOMdlxpFGNY7UuROAvMYJLyd7IQoKHn7aNbZk9ADe2j9sWw2MfyVY_JsL-A2U8yquwae4RrtzfCZTnrLG-nczQVemT5jjSP9ONu1ZIlRlLeRP3O4TS29uEE2dkuZD7JtxNNYg77nBd7GFfE3NOJuiVz28Lx3rtwFt-8suUqyZbBqADrV5rbByZMr62jKXQjEnrR-pe9JpDoFI-ADmmqiFNUsNYpo6TGWqiAz")}${highlightText(pA.fav_note, 'note')}</span>`);
    }
    if (regexBadgeHtml) {
        metaParts.push(regexBadgeHtml);
    }
    if (metaParts.length > 0) {
        metaHtml = `<div class="stitch-item-meta" style="font-size: 11px; margin-top: 4px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; opacity: 0.85;">${metaParts.join('')}</div>`;
    }
    return `
        <div class="stitch-row interactable${pA.enabled === false ? ' pc-disabled' : ''}" draggable="${document.getElementById('zero-preset-manager-panel').classList.contains('zero-pc')}" data-entry-id="${escapeHtml(pA.identifier)}${__xT("xpbNBq4pTvKD3DmqYmGsUHtVKNpZlseBm_kriXKjjSOw_Y3M0tVhVKMAh0kJqidLg_015ZK1dakP7eZCCeEyxutQEEREoFVFFtBiS6MmFvB4iGcnyTx484VMf1U_OvgCMmJBbi5FDOnu6CgtKOd_-IfuZt36d4gHbqj3LJ7EnFqBdy3cKYD6m-JWRRKY1Y6mMessQ4dnRkN2einAt42TxHGIxOdZNMozp0EPtTNxfmFAvEaE4oA2LkvGHQayRnQbPJOiSWzYQGsR_8Atp8RUE1b2cMfMeidkTbS261u5K8-2ddvAYGVDzDGAjIe3EqG39cvmidrg8vJXnD8fTVzTGrworRozlM93Gwb1gPvGhbeUiVt46ixXzBK4kje9Y1Y_165pqVQayPMyM7scHuajW5aIoXQhyzwb4an7RoGpLu92NAoc35Rr5VQ4UpgVD71xupIdVBXir87PF3yG9-cDfLXozbTBOlLF2qM1Dn_YDZ0ZtwjoblNDoNaBbC2K1nwqgaPecIln4CVc5KMAltAJ2yU0Ir1wafi0jST4-7Ohk3MzLXn0FGAye3BGNjJM4Da1NPEaUiEA-xb9M66QrUb5P_QThc-h_sbmWqgyPJ6B2ccS4oiok5no5QBXGJQj2jgxiAN9O5BkiBQMpOzDNx9uqd9BGWDc5tl0MUH4W7SHPxXvuSzFI8o2YauLouY2x5HwLhN_4D4nbTS_ZoU364i7s1xjgou33cChZxI71wgMXJ1k60tjNd0h08UQBGcpCP9S61DzqlnK9h_AkC0DNv0H3B3FsqSlRvPaGw9De4CkcoIwWlXNodlD2YEGtLGhkZ2XjLDJBTAoXwLX80laPL9-BmblYQqKh-O0ZM3_5R5sVtpKkrWi_qZcgkyI7eknagSmEL36BHWX8OzCsZ3grrTSldzkZCgfs422FDZZpdvtObW7x3Aos3erPQcYrVectIRvAjd_NRA0JzpkdzqBDN5N3HU6Tl2wed_R7mVKcSs25kk2KZQnJCgOI1SiehAlWjPoDD1HESS-64pywv3PxsKHLP-csEKs8T3P1JyZeSjLxJKfPXiI2PJC-Ki_cPNWsAUgWEUmciH7-eFHdEIrDdVZKIqFwhLueBO2jQUdv2")}${stitch_batch_mode ? 'flex' : 'none'}; align-items: center; cursor: pointer;">
                <input type="checkbox" class="stitch-item-cb interactable" data-index="${index}" style="margin: 0; cursor: pointer;">
            </label>
            <small class="z-desktop pc-num">${String(index + 1).padStart(2, '0')}</small>
            <div class="stitch-row-expand-trigger${regexBadgeHtml && metaParts.length === 1 ? ' pc-bind-only' : ''}" style="flex: 1; overflow: hidden;">
                <div class="pc-pick" style="text-overflow: ellipsis; white-space: nowrap; overflow: hidden;">${entryLabel(nameStr, pA)}</div>
                ${metaHtml}
            </div>
            ${sourceBadge(origin?.from || (origin ? __xT("2idcjTF-") : ''))}
            <div class="pc-row-tools" style="display: ${stitch_batch_mode ? 'none' : 'flex'}${__xT("hGbIc-20PlMtfzFPO1a8SfhXV82bcPtfCzrRbMfzX_eplqI_OBBSGUjPJa7ou34UFBp0ES2Atu64MsscpIIrRCUmgu_L2RTBDkUyxoNYZATgnsurUPs5qKUc3xbPFD24gHFbat7QCfNC9yGl4UKhiVquQvarJJBWxtGIq7M6rREyySismVk32r_odbUyPaWOpoj_fs2btYnz8Rvrg6gn21m_PGS5yv1N1MtxepccjaihaWbWcLHyn-TC6rgwhZwiGnUflwLOIm2eXvAuqUW2IraOWx4HYOTN4XOnyUWXf70hPIUOdvIScddYVP1mmU5Ob8q0BqYVmHf0f4dnqht6zpbFchPUFPOvmoouD9tt9q_JmJPlbp0rXgBEIkxgxj60EdpS2eGKaBh1L36YfjzETrGMQ-3AdAvMUXGrHfSlzh_xSxdE8ftbih3GU_t3Zxt3dnvlYRMiAweCKrEO9SPNV5X3LFQpIGK6yhWZEh4izJ_-x1p3M-fWg85Ldy0R5ZSpRSjnqzlYv_B2z-QZk37jVpHqS7DEMfTINJA5bEoXh-IKN3QvszmdyUXtk-0a9fUmf5XN4ibDQotKvtMK6MRwwL00impjtVOX3jifcdtQMUoyt9lhotNoLVJazoe7pdKX9kWcHxNcbuhSi0I6iXjeLbj0eYzwWv9oNWOMvjA4pEiBTTFcZdpaL9rGRYMbZCJLfLofsT-IhkQJus4YVIPowk1DRe7ss7MCQAXUU7nFOZfPJoTrH4v1xv4cYj24JX0lkb0HsMuQoDxGoHGz40Rx4qiaO_yh3qnboNXG41Kz7Ip-ndmonQJq3VIeEgRquPE0n6w7lvNqtLUPm0UAEoAZRXcV72t79ba-rsbLD6eiwRLYI8Eq")}${index}"><i class="fa-solid fa-pencil"></i></button>
                <button class="stitch-menu-btn interactable" data-index="${index}${__xT("eAqfy6r7JSe-ogmo5KFLQw9QIGU9i8I0g72vVNEwlOyrW1DvMkSEcGA8F3-d41Uky7JcnETcz5oPvuLqJ-XuaZHrZ-YW8vr7b-41kdDJKDJFAUnnEq4Z2zSbZlsHWODzzuQThCvu35HWbxuH6lgjxbuThC3ppzaPPh1lWFC-02HlaER-1ZczMWjeccMhq2rrt-S3NwGRXTWV4Pfw3RIQUMnvzc_aG355aJyRGG2Jt7hVDa5JPTmZG75nMVNBXx6nFRUuHeCl0lNJ0KSOBibPrP_CVhutFOWzff2d02fKKagqXkV3_DIRv4X709eryS-nb47cENzA1wCR7AMqJQayJBUihdwfFFI0fAfxVe1i3CqyWgJZ8u-Yt4uOGf9d2tKeCcArng7PKMVXl5Lya6kL7NRh6_NzTan0gguTAHfdbLNu6UXxP6lLeg6BJhvgselOZ_HQTh-xhsXbDhSx5dpclP41Wvck59PgkqgHo2ZEIFXP6d8dHVm5-JK_9zgwu16jFo8HATFcuxX6_Mij489fAnyZZSCKPQr0_RZwdGmH2eDiLWajp9s-5qeJcbOIVcyzp7ymGOJCFzVp6xWFicdYDeWxfwdKGf3fM4pr9awJm_hRni_GtIXSZjVKoPk7PlthmOaeFIpagNK-wlygNuje2A2jJphcgKeoHx11f--BUu5B65i8h242NWNPRXTv8PMnj1QiGajX2szadDJnKQWb0BRFDhegXGac66YH4Ua-iXJ6loovrhStTOFc_TCoPugL3orrzjivZbHi5M0nKunFeolOZwmuWsm9QzKF84Hd4r9OVWjT")}${index}" style="
            display: none;
            padding: 8px;
            background: rgba(0,0,0,0.2);
            border-radius: 6px;
            margin-top: 2px;
            margin-bottom: 4px;
            font-family: monospace;
            font-size: 11px;
            white-space: pre-wrap;
            word-break: break-all;
            color: var(--SmartThemeBodyColor);
        "></div>
    `;
}
export async function renderStitchList(forceRefresh = true, refreshTarget = true) {
    document.querySelector('#zero-stitch-actions.zero-context')?.remove();
    const render = ++sourceRender;
    if (forceRefresh) {
        const active = activeOrder();
        renderedOrder = active && { name: active.name, ids: active.rows.map(r => r?.identifier ?? r) };
    }
    const mobile = document.getElementById('zero-tab-stitch')?.mobile;
    if (mobile?.active())
        return mobile.render();
    const nameA = $('#stitch-preset-source').val();
    const nameB = $('#stitch-preset-target').val();
    const effectiveName = nameA || nameB;
    const $list = $('#stitch-list');
    if (!effectiveName) {
        rememberScroll($list[0]);
        $list[0].stopWindow?.();
        $list.removeAttr('data-zero-scroll-key').empty();
        window.zero_stitch_promptsA = [];
        return renderTargetBPeek();
    }
    const isFav = effectiveName.startsWith(__xT("pdc"));
    const $noteBadge = $('.stitch-search-filter-badge[data-filter="note"]');
    const $originBadge = $('.stitch-search-filter-badge[data-filter="origin"]');
    if (isFav) {
        $noteBadge.show();
        $originBadge.show();
    }
    else {
        $noteBadge.hide().removeClass('active').css('background', 'rgba(255,255,255,0.08)').css('color', 'inherit').css('opacity', '0.5');
        $originBadge.hide().removeClass('active').css('background', 'rgba(255,255,255,0.08)').css('color', 'inherit').css('opacity', '0.5');
    }
    try {
        if (forceRefresh || _cachedStitchName !== effectiveName || !_cachedStitchPrompts) {
            const result = await readStitchPrompts(effectiveName);
            if (render !== sourceRender)
                return;
            _cachedStitchPrompts = result;
            _cachedStitchName = effectiveName;
        }
        let promptsA = _cachedStitchPrompts;
        const query = $('#stitch-search-input').val()?.trim();
        const queryLower = query?.toLowerCase();
        const activeFilters = [];
        $('.stitch-search-filter-badge.active').each(function () {
            activeFilters.push($(this).data('filter'));
        });
        const highlightText = (text, filterName) => {
            return highlightTextUtil(text, query, activeFilters.includes(filterName));
        };
        if (queryLower) {
            promptsA = promptsA.filter(p => matchStitch(p, queryLower, activeFilters));
        }
        const pm = SillyTavern.getContext().getPresetManager('openai');
        const presetListObj = pm ? pm.getPresetList() : null;
        const currentPresetNames = new Set(presetListObj ? (pm.isKeyedApi() ? (presetListObj.preset_names || []) : Object.keys(presetListObj.preset_names || {})) : []);
        const regexMapA = regexNames(pm?.getCompletionPresetByName(effectiveName));
        if (refreshTarget)
            await renderTargetBPeek();
        if (render !== sourceRender)
            return;
        rememberScroll($list[0]);
        const restoreChecks = document.getElementById('zero-tab-stitch').keep?.(effectiveName, _cachedStitchPrompts, promptsA);
        window.zero_stitch_promptsA = promptsA;
        window.zero_stitch_sourceName = effectiveName;
        if (promptsA.length === 0) {
            const msg = queryLower ? __xT("FLliNpjflvU5T0") : __xT("vLV5bqAidVPj22");
            $list[0].stopWindow?.();
            $list.html(`<p style="text-align: center; opacity: 0.5; font-size: 12px; margin-top: 20px;">${msg}</p>`);
            restoreChecks?.();
            restoreScroll();
            return;
        }
        const badgeMode = UiStateManager.get().stitchRegexBadgeMode || 'bound_only';
        const isGroupDisplay = UiStateManager.get().stitchGroupByPresetGroup !== false;
        const originsA = StitchOrigins.get(effectiveName);
        const { row: renderRow, observe } = stitchWindow($list[0], promptsA, (prompt, index) => renderStitchRowHTML(prompt, index, effectiveName, regexMapA, currentPresetNames, highlightText, badgeMode, originsA[prompt.identifier]), escapeHtml);
        if (isGroupDisplay) {
            const rows = stitchRows(_cachedStitchPrompts, promptsA, effectiveName, queryLower);
            $('#pc-total-a').text(rows.length + __xT("uwz5Pesx8db7sz") + promptsA.length + __xT("Wi0uhK"));
            const groupSections = [];
            for (const row of rows) {
                const { group: g, members: groupMembers } = row;
                const rowsHtml = rowBlocks(groupMembers.map(m => renderRow(m.prompt, m.index)), 46, 34);
                const isCollapsed = g.col === true && !queryLower;
                groupSections.push(`
                    <div class="stitch-group" data-gid="${escapeHtml(g.id)}" data-ungrouped="${g.virtual === true}">
                        <div class="stitch-group-header interactable" data-gid="${escapeHtml(g.id)}" style="
                            display: flex;
                            align-items: center;
                            justify-content: space-between;
                            padding: 7px 10px;
                            background: rgba(255, 255, 255, 0.04);
                            border: 1px solid rgba(255, 255, 255, 0.08);
                            border-radius: 6px;
                            cursor: pointer;
                            user-select: none;
                            margin-top: 4px;
                            margin-bottom: 4px;
                        ">
                            <div style="display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0;">
                                <i class="fa-solid fa-chevron-down stitch-group-chevron" style="font-size: 11px; opacity: 0.7; transition: transform 0.2s; ${isCollapsed ? 'transform: rotate(-90deg);' : ''}"></i>
                                <i class="fa-solid fa-folder" style="color: var(--SmartThemeQuoteColor); font-size: 12px; opacity: 0.9;"></i>
                                <span style="font-weight: 600; font-size: 13px; color: var(--SmartThemeBodyColor); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(g.name)}</span>
                                <span style="font-size: 10px; opacity: 0.6; background: rgba(255,255,255,0.08); padding: 1px 6px; border-radius: 8px; flex-shrink: 0;">${groupMembers.length}</span>
                            </div>
                            <div style="display: flex; align-items: center; gap: 6px;">
                                <label class="stitch-group-cb-label" style="display: ${stitch_batch_mode ? 'flex' : 'none'}; align-items: center; gap: 4px; font-size: 11px; margin: 0; cursor: pointer; opacity: 0.85;">
                                    <input type="checkbox" class="stitch-group-select-all interactable" data-gid="${escapeHtml(g.id)}${__xT("yJf5BVqSgUBBolDLchsP9zuec9AwSPTCe10-bctbAPyLZqEOZbPC0Zamae2ufFVB20fMFRVjuZyPXmobZi8i-mMzfXKZ_oLY373DZkNr2200Kqx3dtLJFMtmBIKvVzB9bH0FdC3NN-Sji95rGGUQLEX4nYuSRFZ1yKtNFLUy74HhsHGGikGjV7auh9D2_fn6GJlJqW3t_gcj3b14lSu02-O_Flmd68DXTRZ93IiJB5UIESzaqVkg9qAvfrV0ecd3dPIzhCZNG0Vo23d-0N3kRb14PEt-51poelZhoNS9MUGlup6z8IBLaBJxxP9n0uANTLnPowIUtSN4YRoCAID8uw6iN1T5RG-rJrxmD8EzEZvgKKECS7v6f4ZhKEqLHM2wYzvH6spvoWwXSMecW1Qg3-vSmuswpiyvjGWaX6oKn0o5rmg-VCThNnb9rt1QjgMSApJg5Lb2W30Ksi8kLay-TREes8p0J5Uz1nlGReuJ1HKjqV24OKQzKUMVsKhLiIE_JUAw0CSf6cIMO-WGDWpGNj0hUz0TllEQJmgEgYy78K8O41N8u9D9-xCZUt8vT15vndFzRCQhJfEubXlhH-tn5Q79inr23SpxkilyX6iIHGBCotHH6c-TffqaHAFpcHXq4RNHV_SYY5kmha8gQFcpXZNoBRInXSK6-I53xq8fzkQuDHRV93yDtbkxG8Q3wW5YvNqPEGnc6iBF3tI3xQvnenAmSAKsXY4suQudHaC6WyJ2wpw4frj")}${escapeHtml(g.id)}" style="
                            display: ${isCollapsed ? 'none' : 'flex'};
                            flex-direction: column;
                            gap: 2px;
                            padding-left: 8px;
                            border-left: 2px solid rgba(255,255,255,0.06);
                            margin-left: 8px;
                            margin-bottom: 6px;
                        ">
                            ${rowsHtml}
                        </div>
                    </div>
                `);
            }
            $list.html(groupSections.join(''));
        }
        else {
            $list.html(rowBlocks(promptsA.map(renderRow), 46, 40));
        }
        observe?.();
        $list.off('click.collapse').on('click.collapse', '.stitch-group-header', function (e) {
            if ($(e.target).closest('.stitch-group-select-all, .stitch-group-cb-label').length)
                return;
            const gid = this.dataset.gid;
            const restore = anchorRow(this);
            const $body = $(this).closest('.stitch-group').children('.stitch-group-body');
            const $chevron = $(this).find('.stitch-group-chevron');
            const isCurrentlyHidden = $body[0].style.display === 'none';
            if (isCurrentlyHidden) {
                $list[0].prepareGroup?.($body[0]);
                $body.css('display', 'flex');
                $chevron.css('transform', 'rotate(0deg)');
            }
            else {
                $body.css('display', 'none');
                $chevron.css('transform', 'rotate(-90deg)');
            }
            if (this.parentElement.dataset.ungrouped === 'true')
                UiStateManager.save({ ungroupedCol: !isCurrentlyHidden });
            else
                GroupManager.setCollapse(effectiveName, gid, !isCurrentlyHidden);
            restore();
            rememberScroll($list[0]);
        });
        $list.off('change.selectGroup').on('change.selectGroup', '.stitch-group-select-all', function (e) {
            e.stopPropagation();
            const isChecked = $(this).is(':checked');
            const $body = $(this).closest('.stitch-group').children('.stitch-group-body');
            $body.find('.stitch-item-cb').prop('checked', isChecked);
            this.dispatchEvent(new Event('zero-selection-change', { bubbles: true }));
        });
        $list.off('click.badge').on('click.badge', '.stitch-bound-regex-badge', async function (e) {
            e.stopPropagation();
            const promptId = String($(this).data('prompt-id'));
            const presetName = String($(this).data('preset') || effectiveName);
            const presetObj = pm ? pm.getCompletionPresetByName(presetName) : null;
            if (!presetObj || !Array.isArray(presetObj.prompts))
                return;
            const targetPrompt = presetObj.prompts.find(p => String(p.identifier) === promptId);
            if (targetPrompt) {
                await showBindRegexModal(targetPrompt, presetName, () => {
                    renderStitchList(true);
                });
            }
        });
        $('#zero-layer-root').off('click.bindRegex').on('click.bindRegex', '.stitch-bind-regex-btn', async function (e) {
            e.stopPropagation();
            this.parentElement.remove();
            const idx = parseInt($(this).data('index'));
            const targetPrompt = promptsA[idx];
            if (targetPrompt) {
                await showBindRegexModal(targetPrompt, effectiveName, () => {
                    renderStitchList(true);
                });
            }
        });
        restoreChecks?.();
        bindPreview($list, 'stitch', promptsA, highlightText);
        $('#stitch-mode-toggle').attr('aria-pressed', String(stitch_batch_mode));
        if (stitch_batch_mode) {
            $('#stitch-controls').css('display', 'flex');
            $('#stitch-mode-toggle').css('background', 'var(--SmartThemeQuoteColor)').css('color', 'white');
        }
        else {
            $('#stitch-controls').css('display', 'none');
            $('#stitch-mode-toggle').css('background', 'rgba(255,255,255,0.05)').css('color', 'inherit');
        }
        restoreScroll();
    }
    catch (e) {
        console.error('[Zero] Failed to render stitch list:', e);
        $list.html(__xT("XYLisk9ragn_byjxk1iJjvGsEkSOJz-DcYo0IxJiHeVwZNqu-JzT3C2q03oCH1aRguIfVeb9uqZna8uYa5cYdKlRTUNPI6mhOD9vVnamhQ7sdsPCpKsTiM2yOBSTnbzBi3TpDPZtWD0s5kH6CTsbnKrHVg81Iz4PfL3o-tS2DhnG7PNXIsLh30Tnn3iFqXDiOUxRZ1qKF81"));
    }
}
let _lastStitchAutoGroupState = null;
$(window).off('zero-history-changed.stitch').on('zero-history-changed.stitch', () => {
    _cachedStitchPrompts = null;
    _cachedStitchName = null;
    _lastStitchAutoGroupState = null;
});
export async function undoLastStitchGroup() {
    if (!_lastStitchAutoGroupState || !_lastStitchAutoGroupState.targetPresetName) {
        toastr.info(__xT("gj4jqxiu5W5D-GLxhtxUAeKxTlum-sUq"));
        return;
    }
    HistoryManager.record();
    const { targetPresetName, items } = _lastStitchAutoGroupState;
    if (!Array.isArray(items) || items.length === 0)
        return;
    const clonedIds = items.map(it => it.clonedIdentifier);
    GroupManager.unassign(targetPresetName, clonedIds);
    const restoreGroupMap = new Map();
    items.forEach(item => {
        if (item.originalSourceGroupName) {
            if (!restoreGroupMap.has(item.originalSourceGroupName)) {
                restoreGroupMap.set(item.originalSourceGroupName, []);
            }
            restoreGroupMap.get(item.originalSourceGroupName).push(item.clonedIdentifier);
        }
    });
    for (const [origGroupName, ids] of restoreGroupMap.entries()) {
        const tgtGroups = GroupManager.get(targetPresetName);
        let origGroup = tgtGroups.find(g => g.name === origGroupName);
        if (!origGroup) {
            origGroup = GroupManager.create(targetPresetName, origGroupName);
        }
        if (origGroup)
            GroupManager.assign(targetPresetName, origGroup.id, ids);
    }
    _lastStitchAutoGroupState = null;
    toastr.success(`${__xT("3OQX5inDAxTIoesGs9tfBiWYawdujz")}${items.length}${__xT("ciGNuzg4yX-BieHA0JwtiaQr")}`);
    window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName: targetPresetName } }));
    renderStitchList(true);
}
export async function performStitch(itemsA, targetName, position, enabledStates, itemSources) {
    const items = Array.isArray(itemsA) ? itemsA : [itemsA];
    if (savingStitch || !items.length || items.some(item => !item))
        return false;
    savingStitch = true;
    let committed = false;
    try {
        const pm = SillyTavern.getContext().getPresetManager('openai');
        const saved = targetName && pm.getCompletionPresetByName(targetName);
        if (!saved)
            throw new Error(__xT("08sn1mrDY2_4aJNCBhc"));
        const sources = itemSources ?? Array(items.length).fill($('#stitch-preset-source').val());
        if (sources.length !== items.length)
            throw Error(__xT("Pgo_8YMg6bnKmQKsk_bZmPL7_23"));
        const uniqueSources = new Set(sources);
        const sourceName = [...uniqueSources].join(__xT("hr3"));
        const manager = pm.getSelectedPresetName() === targetName ? PresetManager.getPromptManager() : null;
        const shared = GroupManager._readSharedPreset(targetName, true)?.payload;
        const groups = GroupManager.get(targetName);
        const draft = prepareTarget(saved, manager, shared);
        const before = manager ? structuredClone(draft.target) : null;
        const { ids, group } = insertPrompts(draft, items, position, groups, Boolean(shared), enabledStates);
        const metadata = new Map();
        const selections = new Map();
        const inherit = !group && stitchOutsideGroups(position);
        for (const source of uniqueSources) {
            const map = new Map();
            if (source)
                for (const g of GroupManager.get(source))
                    for (const id of g.ids)
                        map.set(String(id), g);
            metadata.set(source, { map, bindings: new Set() });
        }
        const assignments = items.map((item, i) => {
            const { map, bindings } = metadata.get(sources[i]);
            if (Array.isArray(item.bound_regex_ids))
                for (const id of item.bound_regex_ids)
                    bindings.add(id);
            const id = String(item.identifier);
            const sourceGroup = map.get(id);
            if (inherit && sources[i] && sources[i] !== targetName && sourceGroup?.name) {
                if (!selections.has(sourceGroup))
                    selections.set(sourceGroup, { selected: new Set(), copies: [] });
                const selection = selections.get(sourceGroup);
                selection.selected.add(id);
                selection.copies.push(ids[i]);
            }
            return { clonedIdentifier: ids[i], originalSourceGroupName: sourceGroup?.name, from: sources[i] };
        });
        let local, groupChange;
        if (group && !shared) {
            local = structuredClone(groups);
            local.find(g => g.id === group.id).ids.push(...ids);
        }
        else if (selections.size) {
            const payload = shared ? draft.target.extensions.baibaiToolkit.presetPromptGroups : null;
            const next = shared ? null : structuredClone(groups);
            const keepPartial = !shared && position?.groupId !== '' && !GroupManager.sharedEditor(targetName);
            if (inheritStitchGroups(selections, { local: next, payload, keepPartial, position })) {
                if (!shared)
                    local = next;
                else if (payload.groups.length !== shared.groups.length) {
                    groupChange = [JSON.stringify(shared.groups), JSON.stringify(payload.groups)];
                }
            }
        }
        if (UiStateManager.get().autoMigrateBoundRegex !== false) {
            for (const [source, { bindings }] of metadata)
                if (source && source !== targetName && bindings.size)
                    migrateBoundRegexes(pm.getCompletionPresetByName(source), draft.target, [...bindings]);
        }
        await savePresetWithoutRegexToast(pm, targetName, draft.target, { skipUpdate: true });
        HistoryManager.record({ name: targetName, inserted: ids, groupChange }, before);
        Object.assign(saved, draft.target);
        committed = true;
        const records = { ...StitchOrigins.get(targetName) };
        for (const [i, id] of ids.entries()) {
            records[id] = { from: sources[i] || targetName, source: items[i].identifier,
                group: assignments[i].originalSourceGroupName || '', at: Date.now() };
        }
        StitchOrigins.write(targetName, records);
        if (pm.getSelectedPresetName() === targetName) {
            if (typeof pm.updateList === 'function') {
                pm.updateList(targetName, draft.target);
                const openai = await getOpenai();
                await openai?.getPresetApplicationPromise?.();
            }
            else if (typeof pm.loadPreset === 'function') {
                await pm.loadPreset(targetName);
            }
            PresetManager.invalidate();
        }
        if (local && !GroupManager._save(targetName, local))
            throw new Error(__xT("ncj5Pelm3f4vB0"));
        await syncBoundRegexOnPromptToggle(new Map(ids.map((id, i) => [id, enabledStates?.[i] ?? false])), targetName);
        window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName: targetName } }));
        OpLogManager.add(targetName, 'stitch', __xT("aAILW2"), items.length === 1 ? (items[0].name || items[0].identifier) : `${__xT("DgS4o_lT")}${items.length}${__xT("VoVlK-HyF9x")}`, `${__xT("GafYg2")}${sourceName || __xT("rTms_dvPyhr")}${__xT("V9er9rcPrmjEa9NCBhc")}`);
        _lastStitchAutoGroupState = group && !shared ? { targetPresetName: targetName, items: assignments } : null;
        if (_lastStitchAutoGroupState) {
            $('body').off('click', '#undo-stitch-group-link').on('click', '#undo-stitch-group-link', function (e) {
                e.preventDefault();
                e.stopPropagation();
                undoLastStitchGroup();
            });
            toastr.success(`${__xT("ITI2ZS4XkZz")}${items.length}${__xT("23aMbW-vklVww15cTVG2GsGFgD4vAz")}${escapeHtml(group.name)}${__xT("tpqNx4b1IefCT8C19-NB58UivtooO8vUTGj52jQRQ9iq5Fult1cFs20fv3zfF2b02gK3j7NVWtr6TprO1rCOgiHoGYyzXJLGiaV5hCddFo6SSDEfc6DaI-FYxUbjoDj3rVc4Tk3RMrWLgFrFmQcLo3orakWiqnvjusf_7XbBtb6UMSxy9W0")}`, '', { timeOut: 10000, escapeHtml: false });
        }
        else if (UiStateManager.get().toastOnPresetStitch === true) {
            toastr.success(group ? `${__xT("uIlr9rcPrmfxVL_1AM2")}${group.name}${__xT("ar3")}` : `${__xT("mFyhGlSQ0V2htFdWq0kvWK")}${targetName}${__xT("ar3")}`);
        }
        return true;
    }
    catch (err) {
        console.error('[Zero] Perform stitch failed:', err);
        if (committed) {
            toastr.warning(__xT("8Y67JgoX3duH7yEPypb8PrqUWN9DFGh964NkHV200e5bTy9PHr7NL6Pe_qMVQG-Io-6HPuQFVn_Qr0"));
            return true;
        }
        toastr.error(__xT("fsmylo9QvkKsQ0") + escapeHtml(err.message));
        return false;
    }
    finally {
        savingStitch = false;
    }
}
export async function performMove(itemsA, presetName, position) {
    const items = Array.isArray(itemsA) ? itemsA : [itemsA];
    if (items.length === 0)
        return;
    try {
        const pm = SillyTavern.getContext().getPresetManager('openai');
        const view = (await import("./migration.js?v=1.1.25")).readView(pm, presetName);
        const before = structuredClone(view.draft.target), orderArray = view.draft.order;
        const idsToMove = items.map(p => p.identifier);
        const extracted = [];
        for (let i = orderArray.length - 1; i >= 0; i--) {
            const item = orderArray[i];
            const id = (item && typeof item === 'object') ? item.identifier : item;
            if (idsToMove.includes(id)) {
                extracted.unshift(item);
                orderArray.splice(i, 1);
            }
        }
        if (extracted.length !== items.length)
            throw new Error(__xT("VB_HjAnoex-qOfJ2rGrRk6jB3f1usEu5"));
        if (position === 'top') {
            orderArray.unshift(...extracted);
        }
        else if (position === 'bottom') {
            orderArray.push(...extracted);
        }
        else {
            const idx = orderArray.findIndex(o => {
                const id = (o && typeof o === 'object') ? o.identifier : o;
                return id === position;
            });
            if (idx !== -1) {
                orderArray.splice(idx + 1, 0, ...extracted);
            }
            else {
                throw Error(__xT("AMk40mDIsK8rEUSXoVr"));
            }
        }
        await (await import("./pc-work.js?v=1.1.25")).commitView(view, before);
        await renderStitchList();
        return true;
    }
    catch (err) {
        console.error('[Zero] Perform move failed:', err);
        toastr.error(__xT("npM_lFHZAAh"));
    }
}
export async function performBatchDelete(items, presetName) {
    try {
        const manager = SillyTavern.getContext().getPresetManager('openai');
        const view = (await import("./migration.js?v=1.1.25")).readView(manager, presetName);
        const preset = view.draft.target, before = structuredClone(preset);
        const idsToRemove = items.map(p => p.identifier);
        if (Array.isArray(preset.prompts)) {
            preset.prompts = preset.prompts.filter(p => !idsToRemove.includes(p.identifier));
        }
        else if (preset.prompts && typeof preset.prompts === 'object') {
            idsToRemove.forEach(id => {
                if (preset.prompts[id])
                    delete preset.prompts[id];
            });
        }
        if (preset.prompt_order) {
            if (Array.isArray(preset.prompt_order)) {
                preset.prompt_order.forEach(entry => {
                    if (entry && Array.isArray(entry.order)) {
                        entry.order = entry.order.filter(item => {
                            const id = (item && typeof item === 'object') ? item.identifier : item;
                            return !idsToRemove.includes(id);
                        });
                    }
                });
                preset.prompt_order = preset.prompt_order.filter(item => {
                    const id = (item && typeof item === 'object') ? item.identifier : item;
                    if (item && item.character_id)
                        return true;
                    return !idsToRemove.includes(id);
                });
            }
            else if (typeof preset.prompt_order === 'object') {
                Object.keys(preset.prompt_order).forEach(key => {
                    if (Array.isArray(preset.prompt_order[key])) {
                        preset.prompt_order[key] = preset.prompt_order[key].filter(item => {
                            const id = (item && typeof item === 'object') ? item.identifier : item;
                            return !idsToRemove.includes(id);
                        });
                    }
                });
            }
        }
        for (const id of idsToRemove) {
            if (view.shared && preset.extensions.baibaiToolkit.presetPromptGroups.prompts)
                delete preset.extensions.baibaiToolkit.presetPromptGroups.prompts[id];
        }
        if (!view.shared)
            for (const g of view.groups)
                g.ids = g.ids.filter(id => !idsToRemove.includes(id));
        await (await import("./pc-work.js?v=1.1.25")).commitView(view, before);
        const origins = { ...StitchOrigins.get(presetName) };
        for (const id of idsToRemove)
            delete origins[id];
        StitchOrigins.write(presetName, origins);
        await renderStitchList();
        await syncBoundRegexOnPromptToggle(null, presetName);
    }
    catch (err) {
        console.error('[Zero] Batch delete failed:', err);
        toastr.error(__xT("2ASHX6UJ2z6RN4b8") + err.message);
    }
}
export async function performSingleClone(item, presetName) {
    try {
        const manager = SillyTavern.getContext().getPresetManager('openai');
        const view = (await import("./migration.js?v=1.1.25")).readView(manager, presetName);
        const preset = view.draft.target, before = structuredClone(preset);
        const originalId = item.identifier;
        const newId = 'system_prompt_' + Date.now() + Math.floor(Math.random() * 1000);
        const clone = JSON.parse(JSON.stringify(item));
        clone.identifier = newId;
        clone.name = (clone.name || clone.identifier) + __xT("uwGoo6GqBDWDsz");
        clone.enabled = false;
        if (Array.isArray(preset.prompts)) {
            preset.prompts.push(clone);
        }
        else if (preset.prompts && typeof preset.prompts === 'object') {
            preset.prompts[newId] = clone;
        }
        if (preset.prompt_order) {
            const updateOrder = (order) => {
                const idx = order.findIndex(p => {
                    const id = (p && typeof p === 'object') ? p.identifier : p;
                    return id === originalId;
                });
                if (idx !== -1) {
                    const newItem = (order[0] && typeof order[0] === 'object') ? { identifier: newId, enabled: false } : newId;
                    order.splice(idx + 1, 0, newItem);
                }
            };
            if (Array.isArray(preset.prompt_order)) {
                preset.prompt_order.forEach(entry => {
                    if (entry && Array.isArray(entry.order))
                        updateOrder(entry.order);
                });
                const isFlatOrder = preset.prompt_order.some(p => (typeof p === 'string' || (p && p.identifier)));
                if (isFlatOrder)
                    updateOrder(preset.prompt_order);
            }
            else if (typeof preset.prompt_order === 'object') {
                Object.keys(preset.prompt_order).forEach(key => {
                    if (Array.isArray(preset.prompt_order[key]))
                        updateOrder(preset.prompt_order[key]);
                });
            }
        }
        const group = view.byId.get(String(originalId))?.group;
        if (group) {
            if (view.shared) {
                const payload = preset.extensions.baibaiToolkit.presetPromptGroups;
                payload.prompts ??= {};
                payload.prompts[newId] = { ...payload.prompts[originalId] };
            }
            else
                group.ids.splice(group.ids.indexOf(originalId) + 1, 0, newId);
        }
        await (await import("./pc-work.js?v=1.1.25")).commitView(view, before, clone.name);
        const origins = StitchOrigins.get(presetName);
        if (origins[originalId])
            StitchOrigins.write(presetName, { ...origins, [newId]: structuredClone(origins[originalId]) });
        OpLogManager.add(presetName, 'clone', __xT("tlPJl-HyF9x"), clone.name, __xT("H_rZCYQ-8Mz") + (item.name || item.identifier) + __xT("MS4ZQA8p"));
        await renderStitchList();
        await syncBoundRegexOnPromptToggle(null, presetName);
        return clone;
    }
    catch (err) {
        console.error('[Zero] Single clone failed:', err);
        toastr.error(__xT("Y3jL26UJ2z6RN4b8") + err.message);
        throw err;
    }
}
export async function showMoveModal(items, presetName) {
    try {
        const prompts = await getPresetPrompts(presetName);
        const itemIds = items.map(i => i.identifier);
        const validPrompts = prompts.filter(p => !itemIds.includes(p.identifier));
        const targetOptions = `
            ${document.querySelector('.zero-pc') ? __xT("oLZcVsQHHw7mGiohAuEPp9bgnhPXnEZlijiqmrT5Cdn3bDK1d9lYX42w8tFvuz") + [...GroupManager.get(presetName), { id: '', name: __xT("NKklG9u4") }].map(g => '<option value="zero-group:' + escapeHtml(String(g.id)) + '">' + escapeHtml(g.name) + __xT("rbDR0v8AHceKUmhIsOSb7CecZXow6wBYW_T5s2")).join('') + '</optgroup>' : ''}${__xT("oPra-Smh2uPAWM8Do0pwifTLkZbQVcuffjgbdBmnMCiHJfawy3PFWn1ovZKfvn_yvle03nAMPBSypkYrdegW5ri1KoUU5W91gk3lNBqYtIQMmZ5RJenVCmKBBbAgr4wyArDHl2EqNgVrOAcWNUNFBJWD6L0_SMdp5LmbvD9PJJh0gAGduXfCQuk8EmNDqvStBOpyT5XndtBFFS1YRhkCQonmUdl1CL2Z5ZzziSCjbFV8UCTwp2eBi82VB6jL7Guer_eBNsd9rWbt8wsrMro3elFfDvzAhjzRC7zFN48X_L5WW04kmEU6Zugau6XvuuH6Y0ydq1RymL8Y67xOvpj")}${validPrompts.map(p => `<option value="${p.identifier}${__xT("ufG3oGMnYPbKsz")}${escapeHtml(p.name || p.identifier)}${__xT("EboHFEsFqLZMSw0hv7knvOBNIeBZFrdZCwr")}`).join('')}
        `;
        const isBatch = items.length > 1;
        const title = isBatch ? __xT("npM_l-HyF9x") : __xT("npM_l-HyF9x");
        const desc = isBatch
            ? `${__xT("ArMqoo8x9Hbcsz")}${escapeHtml(presetName)}${__xT("_uVIWYVNDv6_DUfrAqyIiRekxxYuh92hR1Dz_su2")}${items.length}${__xT("h0BAl0xsHZ-T7rN5H8Fjw0")}` : `${__xT("ArMqoo8x9Hbcsz")}${escapeHtml(presetName)}${__xT("85o6izR_jUHSReYmI7oskQfq4K1kT66x")}${escapeHtml(items[0].name || items[0].identifier)}</b>`;
        const modalHtml = `
            <div id="move-modal" class="zero-overlay" style="position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: transparent; pointer-events: none; z-index: 20000; display: flex; align-items: center; justify-content: center; padding: 20px;">
                <div class="zero-modal-card" style="pointer-events: auto; background: var(--zero-bg-color, var(--SmartThemeBlurTintColor-Original, #1e1e28)); color: var(--zero-text-color, inherit); padding: 24px; border-radius: 16px; width: 100%; max-width: 360px; border: 1px solid var(--zero-border-color, var(--SmartThemeBorderColor)); display: flex; flex-direction: column;">
                    <div style="font-weight: bold; margin-bottom: 4px; font-size: 16px; color: var(--zero-text-color, inherit);">${title}</div>
                    <div style="font-size: 11px; color: var(--zero-muted-color, #999); margin-bottom: 16px;">${desc}${__xT("z7HUfwXAgrhZ2EnmXeywC5avg4NAGY5UQsd0uZNFq_F0Yl3xo3mMpxMmXnS_TbnZHbmzofuThuF6-0fNgcYWO_edgDQwkGJLJnjql9m42Ldkl_vImrv4YCqiD9DCDVZeTPqgOfgKluX6Njd92T3nO_Dx2pJzrPiivz1d_JaTTNKWfgc7EKN4JBa917Y24-HFhth6nUnHao-e8Kaf1Hj1pWuUiN122P9GN9h04efWU0JIjQ5DUaQsbDDcJTFkmSQFvjmbcMulFb_3qBADRKYgv4bghUZ5rtNeMTK0egauD_Xuf9hIFpbL2McZcYoZe84GJbuLayCac4kl4brAno6rEyof2Ez3ax72oymCQkf1T5nMLmqI_DfmsV4PdhLXXln9x3eYrnFhvh1bU05KGD8abfuIEE17m1lQGLLmeQZGi7M84bGgn5CYcKu136G5L4KbmWHxSDWk__NhCkJj2qVYg7uqyGyZuVMuB70aNMlIHfNAbhuDvRO0GDVrLYsDh3THrm3Wv2HSCpArwMIPCIRWH0fBBNEmhIJdMcyxtpd76Um1SweZwkhHK6EsFsB0Nbm_If7K1vT1OcPIucoR6zecOEwvXxKPxzPF4D0fNAQdRto86dxKaJNNtHucGGoJ5cV9bBZ9Ot1mYmRTEXA4neuShfE6JQkLNdvyhUpRX5e_fuxkfN6vAQa4g6UXxOxFpcZ151qcgZmTz4n2CQaNSOwEr4-2_ZXJngVM5Plrc1bt17B269wABGB5iyGJMp0ycyl5cfO-p7ifglJPrN4rcsWW9pReYs9CQY2Y-IyxxRP5mDGas_A5zBglr-KBscCsXxLKexGEpY9NWpm4qntt1jw8E45V-slElvK4u8dlwpHTTzoFrmhMKY-WD_R7qBqJmYrsHsMXk6KVkF9x4mqNjD_gHuPN7sp34pakRJug84GYwhqdrOCivCFulEa5HCGypFa5EPmsU9dvfKDHJsAfDT_YAJKVjQa9BRCbxMxhmYx5K8W9fRcciRwthpqxGld0mt5_uubE6eb1spv8TpzQnfF2Qlrg4EXMghXYPvOgE43qQcfGS0czNaOkI78PdWanh75S9pf8j21EXRLSm0gxfi-tkilQ5hkirkcxZGu_HTQT-LRjyObTvDzcBMDHDjztvJ42ZRc6K0NAWr5dbp_OsJgM9PlESi6kNFgCPZzPk0tu1D-SwHzUxr4c7cCg9ufmn1e4CIq3g8dbtp6aTDWr8BvC9ovG1w0c1zW_YjcXb6NHjmW5g8P8rF7q3NKAnt33NP9iLXGWgExM65S7kMLoCp-jB6JPAEHu0LTMlmQ3hs_bQmotlQRWOToCcZgWj7gwZr6qdGZcwXq6_hNW4hNmQfYawL9UP7BTjA8gzhMcTPyNNbqHQeO7Y4-0QsxPP_wba_TWOrC_Kf_4vnkuac0Il5XBZrLPWR4ZtCXoPJgnCfZ8-A2lQL4lfXurDicfhWWPWjRmxiQRoKDAtC7VLUE-srDACrE5PvW")}${targetOptions}${__xT("NtpzyHASK5uGJMuXsId0MnCSoMFGszpRyf1YVEj15UjU-78OnmV5-aBtFvq3d_t4Ph0AO_8k3XCUCQGYnyVCpiaki-KDEUz1f07Xky7p0iIUh7xqNOF1uQNOK0GiVPawVY30-s6HWnv60BJyTLPvU0Q5v3B2zrAV8UKoK8A1IbgOTbvNqz-zPV43FTRevNIBCCfivIoMQgIrvNR2Ecn1nBt1iV1A8xFzJbRBbutxHSYAq8qopK4pgfpesc8dYNBeaVa2u-3k458WqdW8V4_SIOUZrSfNB0at83T43yB-MCfp1iKv6TDv4PcjEDHX_ASf47XaPSD8x-mJjiZtPckKAzIkqttMMEcvK-erjVWeVLaqGumjKf2099G9jJBXiPm81RzXS7DYyqeIRqaXxGQqPLMwPVc07cD4yZCMr5rH2UCyrRMPqc9k2DthuZNn0elYJsKkvyOZuy7K_TQ6jOAc9Zi9r2cFDiX7xBHh8WR1lQABW0nceLOM3fDFisYiNxL40qWJ7mqHQsbUqiQiep11w3hTV-AokT5vLockph690O9gDSDBMkJp8KHt022VVRJKuTJLRZ0N7RBYAuYb2IJh6baZo61-01XmRSDa2SOMQ6_7A0ykWn28Nm88bHVcYqZDwrYeF9kBoUuqzdlP6ltQeyyGeaaRTFBi3BwVaOjyeFUMn6Af-SDSCx3B22luEUBWZifHzkz5X3OOuuG16Xg6Rwu_6RYdNAv6dw5Kxz63DrSHmaexdPj89H2EZoWmDqbngQTwWzEFopY8M1ESZb8KO3tr5Yuj2Ee4GEbp_5OAZ7avJJ07M9Ut0mvpLHWt5CTFF86wEMnG4nexZboTW39YEsCnb2uou2cyOhUit2Xwr4b9rSRZ8Ut1vOgaWwPveHrqiFhkT0HmzW-wmiKmUShNxafSfQLseyGufK_r8fO9klMV3_PmTB6YruE0uS6-2WrtWnJnWU5Ape-M4_bRCAiFLnUjOlmER4UavH5owjdlgXD7tTu7PmL9lpr1p-Pn_PdrZ-hDN0_yoBUYZFycL4h1Y0mIoFbJHpY3OOsDWPZmY3zQI4x1iCrnNK5EKGLzhzC_6AfT6kC0_ph04yh9HrO6rbiVPI_99962W9ZEJVgS33NNftbwWDdSfk0J9UVDazXC_1_9B8Jz9BC3n0_BZ3ePgFhBtWNSWfBJA-iAr5oyefKv2bMdQfZyAB85HU0HBy31l6O6h965680gBHLXJ4tHivr3mJKjKeGd3G38By293LUbNy3vrfcN07e5XTh7zVd-PvFt4RzXiw_ijjdYB0hxYGd-L9Q1X4tC9dMe2b-OeCZkacmc4NaQOp_NcLjXlC8qpEKp9uMOSEa-e1yGh1MPHcUA9vZyljuADtoxmtg6X1DUfXDG-x7GwrN64TDHJLk51mVJgtRP5tKG4jDMZMdsPSV_4kYWz82y1Au8OUps_dJCOltch97K5P2Fr9NRidxulmhAtEODfmqUOhCD4yW8JNMOE7DnhUWOSNZvqZPt3PlUh72Z78ZcwBNR70JdoIXmlrrQhPUhwaw0_4tt3Jc36Z8YuIV_jm_KCgALzUEixpVXAcxEJjmKGIBSV_zr_mjq9XLQbNq5aXjtINLyLvM_UqUTAp8kJAK-eTI0jlupI2ghwNa7PEsTahDBAAXMORGFFoT2pfGHKEnv1AnzrAMSIz1nsgHqG2vwtv0dxVASvthE7LQX6oDODnkSWKDLuo-Vd9c5YEQDOuZUzLtKiJkW71hQwY25Y5INhy09W0_1PtAXRO4Qqe5yzIHemf14j3m3ZWes1S8n5HV3cyxN5kWOPMggmO4uaV1jrR7sFZumFfiaivL_f49H4-EiVqpy8yUEkQmRF0")}`;
        $(overlayParent()).append(modalHtml);
        popupChoices(document.querySelector('#move-modal .zero-modal-card'));
        $('#close-move-modal').on('click', () => $('#move-modal').remove());
        $('#confirm-move').on('click', async () => {
            const position = $('#move-position-select').val();
            if (position?.startsWith('zero-group:') && document.querySelector('.zero-pc')) {
                try {
                    const { editGroup } = await import("./library.js?v=1.1.25");
                    await editGroup(presetName, 'move', position.slice(11), null, itemIds);
                    document.getElementById('pc-clear').click();
                    await renderStitchList();
                }
                catch (err) {
                    toastr.error(err.message);
                    return;
                }
            }
            else if (!await performMove(items, presetName, position))
                return;
            $('#move-modal').remove();
            if (isBatch) {
                $('.stitch-item-cb').prop('checked', false).first().trigger('change');
                resetStitchBatchMode();
            }
        });
    }
    catch (err) {
        console.error('[Zero] Failed to show move modal:', err);
        toastr.error(__xT("GFmscpwx1D31chUtzLok22"));
    }
}
function renderPeekRowHTML(pB, index, nameB, regexMapB, highlightText, badgeMode, origin) {
    const nameStr = highlightText(pB.name || pB.identifier || __xT("NKAroly-"), 'name');
    const boundIdsB = Array.isArray(pB.bound_regex_ids) ? pB.bound_regex_ids : [];
    let regexBadgeHtmlB = '';
    if (badgeMode === 'all') {
        if (boundIdsB.length > 0) {
            const boundNamesB = boundIdsB.map(id => regexMapB.get(String(id)) || id);
            const boundTitleB = `${__xT("IT8rZ1XUkZz")}${boundIdsB.length}${__xT("-0BQAUoRP3UbjMCtYWwrhK")}` + boundNamesB.join('\n');
            regexBadgeHtmlB = `<span class="stitch-peek-bound-regex-badge interactable" data-prompt-id="${escapeHtml(pB.identifier)}" data-preset="${escapeHtml(nameB)}" style="background: rgba(255,255,255,0.06); border: 1px solid var(--SmartThemeBorderColor); color: var(--SmartThemeQuoteColor); padding: 1px 5px; border-radius: 4px; font-size: 10px; cursor: pointer; display: inline-flex; align-items: center; gap: 3px;" title="${escapeHtml(boundTitleB)}${__xT("ZFH0jxTXXcw-S9Uh3UKMxnCh5vO35igqkz1KnI6UNl1-dQUjyomftY4t3qnsN98kTRdghc4YMokhmJBvuYvbupZN-0Uy-4CwDbBIWdQn4h4zu-4Rq7BhCBQiy0p5sYfqw_3rEz")}${boundIdsB.length})</span>`;
        }
        else {
            regexBadgeHtmlB = `<span class="stitch-peek-bound-regex-badge interactable" data-prompt-id="${escapeHtml(pB.identifier)}" data-preset="${escapeHtml(nameB)}${__xT("WSH9WmGkR6SD-yYx-sv2qMHoLzpILGUlh6rs4lWJjtPygbvyV5xkbmTKBwIwt-LE-tyeae9g33ajJOaQV2DXopAzftwvpUBXMiCvjlQ_bsUHXvXCbnuI8ZHASqheq2NGguUPIJbPTTWy5Vy2zZdjataI8CwxSDePb3XE6ptIzuGoEbOYXWgDVnaCaOutU33d3n_j78-bIdNf0rQSowyU7H1TetwsHEx4IElX0OokH00VBUU3nxMWb9dl09tLPC1mKqYW0VkiAMFFtbeDrJdXltoS6I8faKPoElpKiK1yrsawzzj0fE7Quv4Vq_h17YD5VWm3eh3DgNLx1dFU3YI0FltTlT-Y6S-j8Oag4OsXYBMW2zk3JEBanL6Djo5VG3Ko_lsuge2mhsSAeE2WPHt15YORQoDexxghrrj5EOmh5D21yBUXxuum7l43Ga_zAzU2SlMtM4OdPwHZPUtUqwBXfcOXaaxq920Di8frZvGM6-8BppoYtFfOwZxewymB6xt8CbBSbFDfOlfKrqw9kpS3NyzlABldxNWlxh54lp7YKNkk_4TqbmHRkeMs2LekQVYDMYaPCJ2QD8Th9_LtiL75TBXVxaKqRgY52wC0fhCiCl1mINwsqFd4XdjOaJZHPYJIF8uiB_j_nO3rsXdXFPOLrpxAQm53w56olikLkbzNWmiNf5ZWrlL6pBoJhcpL99r8iGNkXckTXqzHs1hq2k0SBQmaCNja-ASMHZMEPzfmdRUgh2_aDBYwvjreVC6_V_GAveZGOUaBrfnf9f7D8TQywrskg3evo_gzwegp3O6u1QPya47JeNp-z7wwhzmA_M0dYt3g-Tb4PvZo-lU9AYds6kSMWnHG4jrsHh4Em0")}`;
        }
    }
    else if (badgeMode === 'bound_only') {
        if (boundIdsB.length > 0) {
            const boundNamesB = boundIdsB.map(id => regexMapB.get(String(id)) || id);
            const boundTitleB = `${__xT("IT8rZ1XUkZz")}${boundIdsB.length}${__xT("-0BQAUoRP3UbjMCtYWwrhK")}` + boundNamesB.join('\n');
            regexBadgeHtmlB = `<span class="stitch-peek-bound-regex-badge interactable" data-prompt-id="${escapeHtml(pB.identifier)}" data-preset="${escapeHtml(nameB)}" style="background: rgba(255,255,255,0.06); border: 1px solid var(--SmartThemeBorderColor); color: var(--SmartThemeQuoteColor); padding: 1px 5px; border-radius: 4px; font-size: 10px; cursor: pointer; display: inline-flex; align-items: center; gap: 3px;" title="${escapeHtml(boundTitleB)}${__xT("ZFH0jxTXXcw-S9Uh3UKMxnCh5vO35igqkz1KnI6UNl1-dQUjyomftY4t3qnsN98kTRdghc4YMokhmJBvuYvbupZN-0Uy-4CwDbBIWdQn4h4zu-4Rq7BhCBQiy0p5sYfqw_3rEz")}${boundIdsB.length})</span>`;
        }
    }
    return `
        <div class="stitch-peek-row interactable${pB.enabled === false ? ' pc-disabled' : ''}" data-entry-id="${escapeHtml(pB.identifier)}" data-index="${index}" style="
            padding: 6px 10px;
            background: rgba(255,255,255,0.03);
            border-radius: 6px;
            font-size: 12px;
            cursor: pointer;
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 2px;
        ">
            <small class="z-desktop pc-num">${String(index + 1).padStart(2, '0')}</small>
            <span class="stitch-peek-expand-trigger" style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">${entryLabel(nameStr, pB)}</span>
            <div class="pc-row-tools" style="display: flex; align-items: center; gap: 4px;">
                ${sourceBadge(origin)}
                ${regexBadgeHtmlB}${__xT("94orAMW85mmVp3Eb_djPw-C18Rzlce5mLNyCSKvLV5exREl8wWRHrw_d-2573lOaBYCSDwZxrzEQ3gpTkz2BS4lFfMLevgfuPYO_eluISu1UdRaYiR_0IAKJgQzdHj4TGX1WbLswrJwk-Jrdsc7-W4buie4u7P_KIoBlfqZVFOeGxOymyILplEJyluMftkCqydKM9funH_SIiFctHwZ5EFgtmxeq5WLXui2YG6ZlfCyQhSe1wbOL3psXOm5FQL-9EJmlsg5zNExoWLaW08vFnH769EJrL5cDDX9NT3OHeBb")}${escapeHtml(pB.identifier)}${__xT("RxM02ceixFSqFqA9SXISUcxNjWi1SMn4j-18EfzUDGgdIQydGTdb-aXO1veFE1iEyrra0l1sqwEgkr1pZhHWRkMFiUZa2yZ6avj84poPnkd8HybEJzEJsoEmz2QJ5SxloRWHFSh96xeLbS-xZZ68Xg-NEBN1EU8icXODtLr4SyDMamL-sahVUIAiY0q4AnW4U-gUcpnQH5wjmFtB79My1J-tKjeKcrNmN9ilsLLiawEMUYzhqJsaxEaP0YygKWkzlLQv8C4wd6PjGBiBB_h4flM6X8maOO-J4VRIFNSL0kfmpay1CKrrlVc_ni7gvMaUFdLRajoRII4HaOEPVh_S1E7FQBfvQHW930GKhJxU9gWLexMA8NYVNBnf4qcV6D4dLlwvZ0-4Qj7SyVymbeJtyE5oAMt2jTFC78j-ymhj2rHEQb7EkIzybtarrapI00Ktmo2L0eN9gpT6ekNembXk0IKDGzfihgN9ZFDEHYcHtBJjkyv_uXkAG8BU6EPeuFXXJOYUk3esEiag_OBP6N2Ls8NmL4Rkze9Pr-O5ECNATzUS4Mh9ItQqLB7WXGHy8ZEnmOdp1FvDfU4gkb65vECUVwPqwEa8iPNwqAcHgVM86nkw0nrf9FmLO8hlwTXCYvbYGNJvDCVBHBonNIrcKVEQkVi5I0mvbhGvPjRc5JN9IciSFPHxsXLC2Cn3ArVSqKObcZp9KjTjHnwdiuargz1QQPO3-_pL8tMMFUMIzq37guJZbyabWXC2AuvQQVW9KO35TUXQd6fdW5VaAL1i7V3Ynt37JHKj_EBbudJzWIkBcjrXs3ahHCtyFguiaf7pITYVEpY4B-0LmghN2efXHCtvi9GG")}${index}" style="
            display: none;
            padding: 8px;
            background: rgba(0,0,0,0.2);
            border-radius: 6px;
            margin-top: 2px;
            margin-bottom: 4px;
            font-family: monospace;
            font-size: 11px;
            white-space: pre-wrap;
            word-break: break-all;
            color: var(--SmartThemeBodyColor);
        "></div>
    `;
}
export async function renderTargetBPeek() {
    const render = ++targetRender;
    const pane = document.getElementById('stitch-peek-body');
    const nameB = $('#stitch-preset-target').val();
    const $drawer = $('#stitch-target-peek-drawer');
    const $list = $('#stitch-peek-list');
    $list[0].insertSelected = null;
    if (!nameB) {
        delete $drawer[0].dataset.target;
        rememberScroll(pane);
        $drawer.removeClass('expanded').css('display', 'none');
        $list[0]?.stopWindow?.();
        $list.empty();
        pane?.removeAttribute('data-zero-scroll-key');
        return;
    }
    $drawer.css('display', 'flex');
    if ($drawer[0].dataset.target !== nameB && $drawer.closest('.zero-pc')[0]?.stitchWide) {
        $drawer.addClass('expanded');
        $('#stitch-peek-toggle-icon i').removeClass('fa-chevron-up').addClass('fa-chevron-down');
    }
    if ($drawer[0].dataset.target !== nameB)
        $('#zero-only-stitched').attr('aria-pressed', 'false');
    $drawer[0].dataset.target = nameB;
    const isFavB = nameB.startsWith(__xT("pdc"));
    const $noteBadgeB = $('.stitch-peek-search-filter-badge[data-filter="note"]');
    const $originBadgeB = $('.stitch-peek-search-filter-badge[data-filter="origin"]');
    if (isFavB) {
        $noteBadgeB.show();
        $originBadgeB.show();
    }
    else {
        $noteBadgeB.hide().removeClass('active').css('background', 'rgba(255,255,255,0.08)').css('color', 'inherit').css('opacity', '0.5');
        $originBadgeB.hide().removeClass('active').css('background', 'rgba(255,255,255,0.08)').css('color', 'inherit').css('opacity', '0.5');
    }
    try {
        const pm = SillyTavern.getContext().getPresetManager('openai');
        const fullPromptsB = await readStitchPrompts(nameB);
        if (render !== targetRender)
            return;
        let promptsB = fullPromptsB;
        const query = $('#stitch-peek-search-input').val()?.trim();
        const queryLower = query?.toLowerCase();
        const activeFilters = [];
        $('.stitch-peek-search-filter-badge.active').each(function () {
            activeFilters.push($(this).data('filter'));
        });
        const highlightText = (text, filterName) => {
            return highlightTextUtil(text, query, activeFilters.includes(filterName));
        };
        if (queryLower) {
            promptsB = promptsB.filter(p => matchStitch(p, queryLower, activeFilters));
        }
        const origins = StitchOrigins.get(nameB);
        const tracked = p => Object.hasOwn(origins, p.identifier) || String(p.identifier).startsWith('system_prompt_zero_');
        const onlyTracked = $('#zero-only-stitched').attr('aria-pressed') === 'true' && $drawer.closest('.zero-pc').length;
        $('#pc-total-b').text((GroupManager.hasShared(nameB) ? __xT("ruacsz") : __xT("9_dlWK")) + __xT("3FDRl_lT") + fullPromptsB.length + __xT("Wi0uhK"));
        $('#zero-only-stitched').text(__xT("mH9aPOMcHAA7sz") + fullPromptsB.filter(tracked).length);
        if (onlyTracked)
            promptsB = promptsB.filter(tracked);
        const regexMapB = regexNames(pm?.getCompletionPresetByName(nameB));
        rememberScroll(pane);
        const preserveEmptyGroups = !queryLower && !onlyTracked && $drawer.closest('.zero-pc').length && UiStateManager.get().stitchGroupByPresetGroup !== false && GroupManager.get(nameB).length;
        if (promptsB.length === 0 && !preserveEmptyGroups) {
            const msg = queryLower || onlyTracked ? __xT("FLliNpjflvU5T0") : __xT("IWfrQ-uilQFaUrxIfUtQ4e6OkEPRCYBwkCq_bV1vXY-hx7FKeVVRVs2A");
            $list[0].stopWindow?.();
            $list.html(`<p style="text-align: center; opacity: 0.5; font-size: 11px; padding: 10px; margin-bottom: 8px;">${msg}</p>`);
            const emptyInsertRow = __xT("31YHTOhYi31oVfksX1P3tYlOlAXg7-JpjKyELk-rdoI_t0oC28QI4WuxOT9facWiDO6Qq6bDRLZe1NARMRYJJeIHA35RcnfQuO-lPilcYGL1Naa3aYY5qbK5bhnjFK4Dotyuk4TLSzQaFlI1yhEV0uY5s6JsD3xfhPyYmsvwJfAQ5IoH1pURgqkbCyG8fQgotygjwkWxFpEnuV7F9EzxJxBuO7qtva_quSJ4-LJJ8pjZhst_1CIz7wmF9gy2t21x58vJU5wqAuXt8BsEglnNYTUgwF9S4oG8krao2OmBuuCxlbl17f5uVPVLiF4QDynQS-iaO6JrhfVSzV59HqYcFmTtzfkkOJ3t94YCw4777nYCkIZuY6gfiweYAh80ruxvwPpKBHBake7vAlYWuSPlZGYmkXr6KrhA_LnWDMZp0m_3d3X4eOv_UYo4FnHgCzqCI585U3bLXbV8jhmgP-DxxqA8gDss-wYBPcT3D_dNY8Ze5FjxEZFwoJgOUi5Bzpk2krmK_Tl9ZLs4GR4Vb29rNMdc30Mu7FAJNB7pfVuLFXheQw_6DiLvKufUu1Gzx2LYGkFOFBvrS0dp4poI9do45xLNnPg9vgfqIIUkxUYoKwF65bZqXzjZcMbtyCiowVYb0kbqsp6zHP0_A3QYqX7BBb8SQ8tc4ouzHPYtfFONOr9a0q7jP4ckj8GVRCu2x3dBNvNm4BKYWmxtyTwpLI-0NZICTYTna6ZkaxwtgMW5fOuhI2NoU153T6hRxqGSNHaiZoajcn3NNqm_ZQIA231mqNFrN3Wj3YtLE9kq4VqFucNi0EOM3wx7U4yxJhrXFDZVk_EBlsNgIqDlzXhTLFqxzNb19CgS0FThpKzDm6GlGX2UF-WVazwg91E96SX2b91FzhlxVbWHoEXnsndZZGvIdXSBDrMcJdKtCjTxCHy4ctnQYA98TIr29yE9ldjmsnH_dO2lyGz5L8-TP7Itf3256QuKYkDYJHceYuMcrx-sl6HaaHMm-3cVjd7ydkbUwwVsczXe6XUPk5q-sOLKvaSPum-yioUHLkfunXjjZ0t-dgQczqWHaFz2_DVp0GPWJloR7Jwk-UabwwhMsfXB6es-17t-VLz0R6aVXcBK6XoXSj7T0mEPMpFJtL94eadaj-cynuyeu22mV2Su-5R0FY9sWl-jZn_6RDRrvUjPlHvpEmpA9qC_grd0ZDxjQc2xmNO-uIeaSnIxLNr-G4SW1BsTUa8AaLiS6U6NzDgx7BgdIX3LduFgtqjFsGc5w7twUpZ4uJ08kM43Ki1lO87IQ7nTtCzyA6zSgW-WZ8MIydG9QdX86XGThNi3R_SBB0ayHpmgMSjc9LlfZWuuptqUh12avkCmtnpgT5zqTfcL6Af24BM4Ot7E5gZJOrHEP0VRXPsx0BqyB0ul2u-AJlkKF7tzCREMTTyFDgIwylDOjHYvsrHkTCaP98S1N2NzQOAkP4Tgk3pXsQb67YcxmcGPtuL_9UZcyCj2MgzUT8IeJFYbo3pb33rcqzyfxcMnVX_Wy30j_4yabRaoZJDJW_6jwIGhzPsiAbO2Z02p0pr50DVwcfoOv56Evzd-VLgc2sO7b20CkKdcWZNLc8_xE98mDPVCogwqf0lDsLI-wGGk1ErQcpsePVKuI9on4jCGyWeR0I7tTIN7XcOA1nTVoNzJutSko7Wastk1YHpYVZEw67ay5AAp14TUPkPDrYTCH-BiEvaVpBfhCU2uPh_stGShnL1scFhtkYp7PTD51f0");
            if (!onlyTracked && !queryLower)
                $list.append(emptyInsertRow);
        }
        else {
            const firstInsertRow = __xT("HyKtJnInyzm1LLXY44H8iPCSMilSOGp_g8hY4KJ-CjfBfgOHuh5YiCwJUHCkCUlsPWQR1_7p8SiXQdJbCRp7lUz4QLc7BHpYEoTDR8AGqtMXiLGr3SgG9JoLQFBXFaXNj0XRonFJQiuR-IS-_DfMjUETKc-w0UQFiNqHOC_uI3Q8Pr4waXo-jQAvKN5c5AxF4PJkW7aXUmjPnkih1n9nQoXbxQZmvdG9VoVtf4aaeRaXGzOdwu7q3H46h9oTdfGmqfeDKsBwZIhk28jdhJGl4DccVkvI0oTR7qXG__yClWxgYtoKjBdU-Vy2bI0YHWrctv8oT9V1KbgbA-zaGkhFteGuW0okdfBZsABtg4YvhC1yZSyp-RUIKJvgKdn4dyta-GZdx330kz1TXGPEUC97hmdDOdmC3R539BkvXFx3oT3xskaTGw0yKDdoD4cT3pXZ-zPHYBYBzYZ_kJFk1kzKX46cyefaMpL-l9TydtZgFh9lOVJ-u6uqna7mTNf0YI6m0CGuUxSzkXGJiOb3EegHX5dvPoJV3YtK6aB96UBcmGpsnW_g6Nr-t7exlXsnHdpKS5LRtUgnqQzUN08b12IRdnunfLOKiunjUeTg3gq_nvLotc_rzdV8C8bOR86O8u524CiAnsVsblx9M9UVf1dbTV32tK-0ek8JIgkDaKwtBgLM6mFjlVIn4SYnCMsCP57RpSO8dkK8YQJhhv7YiNp881H6EfdmO6Dc8OO2atteLmqKF9fFktzR6Tdzt38heUCFLHLCIjXMXX43KiEcYea8V4q0GdfSGYz2XRzYAN7KoO4kulUPO5pWIjhz7vHpclna6iZEQUQxrSbDYe66SQcX_yw4IfZVkgCqtH-8wkh2e8E1kTU7cuX9S_OLPlE9oeJ3rX5MsZPO899k9DvPAtwAH-BnTSU5_Nr0zEHIFemfa_oeZmp6sRKVliBXLD2Rj4t5wlHkkwHkPgOFb_R1oGg97X3B3ZT8zKW1Dz_IysLy8NDqDGLsRpj9KCAu-JwE-bmqPhmHT8lKp6KV7GmgCVGxpfVDLe3j8LuJPR3djLdCm53UBMTSyND7nrEoIy2HeQgxOJRVO1fh6Zcal9hd950gSBQoqh2lQz_2XjYP3rZY7u3zcd4s0gzzkCnQ9a2ooBkXTR7vydT2MAVe90GmEJ6NO55X7YX39_iwzruQV1RYmtdJUqx6K877Kangqpn8iQYlGSn3A3PKimZG0r8hpnxj72n-OqLEe7CyfZ2GSYJD_ukr4BTxUqSyPENQ8JXgp5lNwA8nbFIUFeXj5qF_Mwdcnn86b8tAmD5i7NI0diAuLIw3fcxvHnqh8h-RqWBERulsQIo-_71r3RIbKVlJZ4Sl_RwTs4kiPNUVoSQhA2OEvi4ulOvhUhIbQL7RzTwFsdqWqiRinDKzcwgrUcpHw_PJcLNVEl0d2PetPSaa9L36U6Hn7-sLVPzNiWArVtHVV3yhObkjKIWUIGWuFg_NCKU70R44fc8jrBD_JnZ1wPJe7ECUY6RIXnIonh7JVhaWJ6kqgdFr7GMa1QHG0yyeKsXtREP6gQ-ZJI2fm9sfh6yThg37bGVrtYlvI30REN8Dwr806s6Dz3Nsq12i4AJ9_6c42OhseQbKjH6lZtLc_vWdi50kZRVa51VxY3j-AOLymyaTs_PbUHaK1qi6Q7K5tJxqNWOF0Wwk-gKSfS-DUdxeCOsxNPIy_YqXy6Rp16rzTgV-7pp42VDsFP71NWmkKw2C3LTQEcfeAFLZ6189FG51UGfeeYPhhXnYMXigDEE4VNpY9f2CkogO9MTGaVALx7akc-wHitbnIXZdAMzMMhtcMRzQ5bzlBaHhLAPNZ69YEO3dVD0tCvjElQiGthb88W25128cLc2");
            const badgeMode = UiStateManager.get().stitchRegexBadgeMode || 'bound_only';
            const isGroupDisplay = UiStateManager.get().stitchGroupByPresetGroup !== false;
            const { row: renderRow, observe } = stitchWindow($list[0], promptsB, (prompt, index) => renderPeekRowHTML(prompt, index, nameB, regexMapB, highlightText, badgeMode, tracked(prompt) ? origins[prompt.identifier]?.from || __xT("2idcjTF-") : ''), escapeHtml, true);
            if (isGroupDisplay) {
                const rows = stitchRows(fullPromptsB, promptsB, nameB, queryLower || onlyTracked);
                $('#pc-total-b').text(rows.length + __xT("uwz5Pesx8db7sz") + promptsB.length + __xT("Wi0uhK")).attr('title', GroupManager.hasShared(nameB) ? __xT("dlmNKpgl1DW") : __xT("EASINSgl1DW"));
                const peekSections = [firstInsertRow];
                for (const row of rows) {
                    const { group: g, members: groupMembers } = row;
                    const rowsHtml = rowBlocks(groupMembers.map(m => renderRow(m.prompt, m.index)), 46, 34);
                    const isCollapsed = g.col === true && !queryLower;
                    peekSections.push(`
                        <div class="stitch-peek-group" data-gid="${escapeHtml(g.id)}" data-ungrouped="${g.virtual === true}">
                            <div class="stitch-peek-group-header interactable" data-gid="${escapeHtml(g.id)}" style="
                                display: flex;
                                align-items: center;
                                justify-content: space-between;
                                padding: 5px 8px;
                                background: rgba(255, 255, 255, 0.04);
                                border: 1px solid rgba(255, 255, 255, 0.08);
                                border-radius: 6px;
                                cursor: pointer;
                                user-select: none;
                                margin-top: 4px;
                                margin-bottom: 4px;
                            ">
                                <div style="display: flex; align-items: center; gap: 6px; flex: 1; min-width: 0;">
                                    <i class="fa-solid fa-chevron-down stitch-peek-group-chevron" style="font-size: 10px; opacity: 0.7; transition: transform 0.2s; ${isCollapsed ? 'transform: rotate(-90deg);' : ''}"></i>
                                    <i class="fa-solid fa-folder" style="color: var(--SmartThemeQuoteColor); font-size: 11px; opacity: 0.9;"></i>
                                    <span style="font-weight: 600; font-size: 12px; color: var(--SmartThemeBodyColor); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(g.name)}</span>
                                    <span style="font-size: 10px; opacity: 0.6; background: rgba(255,255,255,0.08); padding: 1px 5px; border-radius: 8px; flex-shrink: 0;">${groupMembers.length}${__xT("E_S3r0viH368rPwc8Bo6fWvn5y3cGXSpXqIqDxKd0fWRyubTkzOLqHmY9BFigdK7PPHMjBIm97UV9BTOJCZuWy0wV3y160lQAXfa0ykrxxjPPf8Cm7WdS1FL2eJGSYWaFtmqWh4vpmYRUl907WmZTfd2SwrehwMC_P_txhiQKH3SgGwvckzEgFuu3TY4AdmubGM3XoHWFufPwcYy2ybS5RQ5Or35bZsX0rJpI7JZePW9QtRCmO_qrihmXwSspebEraIQqmLqTck4dy9BTO0AwCVQHRquWMliWjbglFME87jZ5wB8HSSUZ1raZ_VicF_xWrNRbIX4OQrk6Q2YpCHBT-Rx-BU7TM7EfhJeW5RXPoCt8hPUau63ahoCdPi9T8f6ztbk6LcpZrRI3RogVjWsEIE9kG_G2T9BiFknIIASllzRQoKLUa6vqKK1qvBWW_AnP30k4PYT43ckMGSYN5bczW3Rsose6GGa_HuXN7UJHNq6yDbd-egbBw8N_iOEWn2Tao4Toblg68dgi-wiO3wA8ISsphkbl3aesl72q3GO0FCkNpBBMwVIdO9QGEHDT-R3tD8DLsGehRB4_aS0XM4B73D_oWBIa4qs2YYXhVbTME2iLUTuGA14uVPZc06JHgdEtb7z9efz7_ntk5Nc-FH6dSCnycuA8ifu6tBhtzdEHa1Ratyp9c6pXSi1AI3")}${escapeHtml(g.id)}" style="
                                display: ${isCollapsed ? 'none' : 'flex'};
                                flex-direction: column;
                                gap: 2px;
                                padding-left: 6px;
                                border-left: 2px solid rgba(255,255,255,0.06);
                                margin-left: 6px;
                                margin-bottom: 4px;
                            ">
                                ${rowsHtml}
                            </div>
                        </div>
                    `);
                }
                $list.html(peekSections.join(''));
            }
            else {
                $list.html(firstInsertRow + rowBlocks(promptsB.map(renderRow), 46, 40));
            }
            observe?.();
            $list.off('click.collapse').on('click.collapse', '.stitch-peek-group-header', function (e) {
                e.stopPropagation();
                const gid = this.dataset.gid;
                if (e.target.closest('.z-start-group')) {
                    const position = this.parentElement.dataset.ungrouped === 'true' ? { startLoose: true, groupId: '' } : { startGroup: this.dataset.gid };
                    return place(position);
                }
                const restore = anchorRow(this);
                const $body = $(this).siblings('.stitch-peek-group-body');
                const $chevron = $(this).find('.stitch-peek-group-chevron');
                const isCurrentlyHidden = $body[0].style.display === 'none';
                if (isCurrentlyHidden) {
                    $list[0].prepareGroup?.($body[0]);
                    $body.css('display', 'flex');
                    $chevron.css('transform', 'rotate(0deg)');
                }
                else {
                    $body.css('display', 'none');
                    $chevron.css('transform', 'rotate(-90deg)');
                }
                if (this.parentElement.dataset.ungrouped === 'true')
                    UiStateManager.save({ ungroupedCol: !isCurrentlyHidden });
                else
                    GroupManager.setCollapse(nameB, gid, !isCurrentlyHidden);
                restore();
                rememberScroll(document.getElementById('stitch-peek-body'));
            });
            $list.off('click.badge').on('click.badge', '.stitch-peek-bound-regex-badge', async function (e) {
                e.stopPropagation();
                const promptId = String($(this).data('prompt-id'));
                const presetName = String($(this).data('preset') || nameB);
                const presetObj = pm ? pm.getCompletionPresetByName(presetName) : null;
                if (!presetObj || !Array.isArray(presetObj.prompts))
                    return;
                const targetPrompt = presetObj.prompts.find(p => String(p.identifier) === promptId);
                if (targetPrompt) {
                    await showBindRegexModal(targetPrompt, presetName, () => {
                        renderTargetBPeek();
                    });
                }
            });
        }
        bindPreview($list, 'stitch-peek', promptsB, highlightText);
        const doInsertStitch = async (position, dragged) => {
            if (savingStitch || $('#stitch-preset-target').val() !== nameB)
                return;
            const selectedIndexes = dragged ?? $('.stitch-item-cb:checked').map(function () {
                return parseInt($(this).data('index'));
            }).get();
            if (selectedIndexes.length === 0) {
                toastr.warning(__xT("JVZOaKkwb6dvsEgeaxOju5l5DFUpdMV-ZauRJfhkc7PoV0"));
                return;
            }
            const items = selectedIndexes.map(idx => window.zero_stitch_promptsA[idx]);
            if ($drawer.closest('.zero-pc').length) {
                if ($('#stitch-preset-source').val() && $('#stitch-preset-source').val() !== window.zero_stitch_sourceName)
                    return toastr.warning(__xT("Y7ZIdXCSmnoJOJmJcCBthNQobvLGLE-cLMb"));
                const order = new Map((_cachedStitchPrompts || []).map((x, i) => [x.identifier, i]));
                items.sort((x, y) => order.get(x.identifier) - order.get(y.identifier));
            }
            const source = window.zero_stitch_sourceName;
            const version = sourceRender;
            if (!await performStitch(items, nameB, position))
                return;
            if ($('#stitch-preset-target').val() !== nameB)
                return;
            if ($list.closest('.zero-pc').length) {
                const last = pm.getCompletionPresetByName(nameB)?.prompts?.at(-1);
                const g = GroupManager.get(nameB).find(x => x.ids.includes(last?.identifier));
                if (last && $list[0].insertSelected === doInsertStitch) {
                    tab.pin(nameB, { after: last.identifier, groupId: String(g?.id ?? '') }, (g?.name || __xT("NKklG9u4")) + __xT("VoV7GlWk8Mz") + (last.name || last.identifier) + __xT("-zOwW2"));
                }
            }
            if (version === sourceRender) {
                $('#stitch-list .stitch-item-cb:checked, #stitch-list .stitch-group-select-all:checked')
                    .prop('checked', false).removeAttr('checked');
            }
            document.getElementById('stitch-list').dispatchEvent(new Event('zero-selection-change', { bubbles: true }));
            if (source === nameB && window.zero_stitch_sourceName === nameB)
                await renderStitchList();
            else
                await renderTargetBPeek();
            if (UiStateManager.get().collapseTargetBOnStitch === true) {
                const $drawer = $('#stitch-target-peek-drawer');
                if ($drawer.hasClass('expanded')) {
                    $drawer.removeClass('expanded');
                    $('#stitch-peek-toggle-icon i').removeClass('fa-chevron-down').addClass('fa-chevron-up');
                }
            }
        };
        const tab = document.getElementById('zero-tab-stitch');
        const place = position => {
            if (!$list.closest('.zero-pc').length)
                return doInsertStitch(position);
            const row = position.after && fullPromptsB.find(p => String(p.identifier) === position.after);
            const group = GroupManager.get(nameB).find(g => String(g.id) === (position.startGroup ?? position.groupId));
            const label = position === 'top' ? __xT("Z0AZGOP0") : (group?.name || __xT("NKklG9u4")) + ' / ' + (row ? __xT("a13") + (row.name || row.identifier) + __xT("-zOwW2") : __xT("Q3JOJ0"));
            tab.pin(nameB, position, label);
            if (UiStateManager.get().pcInstantInsert !== false && document.querySelector('.stitch-item-cb:checked'))
                return doInsertStitch(position);
        };
        $list[0].insertSelected = doInsertStitch;
        enableDrag(document.getElementById('stitch-list'), $list[0], () => sourceRender + ':' + targetRender, doInsertStitch);
        $list.off('click.insert').on('click.insert', '.stitch-peek-insert-top, .stitch-peek-insert-btn', function (e) {
            e.stopPropagation();
            if (this.classList.contains('stitch-peek-insert-top'))
                return place('top');
            const section = this.closest('.stitch-peek-group');
            place({ after: this.dataset.id, groupId: section?.dataset.ungrouped === 'true' ? '' : section?.dataset.gid });
        });
        restorePeekScroll();
    }
    catch (e) {
        console.error('[Zero] Failed to render target B peek:', e);
        $list.html(__xT("QdA8YaC8UN6hKTYBvSt6CX2t4ACZe9QBVtdy5TSwxODpfUNSVcQM5g6oqD_eMAcMog6UVpoOftMEui87bwq9WV0ZAzLhsB4rG7pRd4PwD3DF4mcXuiLMLmZ1LHEcllBU_Zwrb-WE2NlbRV3ehqwA2FnKM5KJvKwzmOCcI6cGuomo3tiLrW1sviRwBQpoYXWKHqm5Y5e5FvZbCzgx6IJf5HPC-vId8WfXIxk-c5dm"));
    }
}
