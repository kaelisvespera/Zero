import { T as __xT } from "../textTable.js?v=1.1.23";
import { glyph } from "./catalog.js?v=1.1.23";
import { createPickers } from "./migration-picker.js?v=1.1.23";
import { installCheckControls } from "./pc-inspect.js?v=1.1.23";
import { UiStateManager } from "../qr-snapshot/state.js?v=1.1.23";
import { ThemeManager } from "./theme.js?v=1.1.23";
import { WindowManager } from "./window.js?v=1.1.23";
const paths = {
    "stitch": "M4 5h4c6 0 4 14 10 14h3m-4-4 4 4-4 4M4 19h4c1 0 2-1 3-3m3-8c1-2 2-3 4-3h3M17 1l4 4-4 4",
    "diff": "M12 3v18M9 5H4v14h5m6-14h5v14h-5",
    "regex": "M15 3v10M10 5.5l10 5m0-5-10 5M5 18a1 1 0 1 0 2 0 1 1 0 0 0-2 0",
    "checklist": "M12 3 4 6v6c0 4 4 7 8 9 4-2 8-5 8-9V6zM8 12l3 3 5-6",
    "manage": "M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z",
    "layout": "M3 4h18v16H3zM15 4v16M3 9h12",
    "sun": "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0",
    "moon": "M21 14A9.5 9.5 0 0 1 10 3a9 9 0 1 0 11 11Z",
    "settings": "M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M12 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0m6 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0m-8 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
    "swap": "M3 8h18l-5-5M21 16H3l5 5",
    "filter": "M3 5h18l-7 8v6l-4 2v-8z",
    "summary": "M4 3h16v18H4zM8 8h8M8 12h8M8 16h4",
    "export": "M14 3h7v7M21 3 10 14M10 5H4v15h15v-6",
    "search": "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zm-2 5 6 6",
    "edit": "m15 5 4 4m-15 11 1-5L17 3q1-1 2 0l2 2q1 1 0 2L9 19z",
    "plus": "M12 5v14M5 12h14",
    "close": "M6 6l12 12M18 6 6 18",
    "undo": "M9 5 3 11l6 6M3 11h11a7 7 0 0 1 7 7",
    "redo": "M15 5l6 6-6 6m6-6H10a7 7 0 0 0-7 7",
    "reset": "M4 10a8 8 0 1 1 2 8M4 4v6h6"
};
const logo = '<svg class="logo" viewBox="0 0 36 36"><rect width="36" height="36" rx="10" fill="#086d62"/><path d="M9 10h18L10 26h17" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 15l5 5m6-4 5 5" stroke="#a5e6cb" stroke-width="2.5" stroke-linecap="round"/></svg>';
paths.min = 'M4 12h16';
const id = k => document.getElementById(k);
const icon = k => `<svg class="pc-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`;
const modes = { fullscreen: __xT("vNhBE2"), floating: __xT("a0xmc8qP"), docked_left: __xT("jTnCKRvj__Z"), docked_right: __xT("IaaCKRvj__Z") };
const pages = [
    ['desktop-win', __xT("YUBfNO6NdWlqB0"), ['desktop-win']],
    ['theme', __xT("JcbB2X6NZxjxU2"), ['theme', 'nav-status']],
    ['stitch', __xT("fsmylQ6N9YjYv2"), ['stitch']],
    ['contrast', __xT("015IUX6N4pelT0"), ['contrast', 'check']],
    ['snapshot', __xT("hZsIUX6NEjeXv0"), ['ui', 'decouple', 'snapshot-modal']],
    ['toast', __xT("jzznMO6NWEuNZ0"), ['toast']],
    ['about', __xT("ekOXCvv88Ex"), ['tutorial', 'reload']]
];
const sections = { contrast: __xT("8uZzO0"), check: __xT("q9FohK"), ui: __xT("l1AfNO6N_9UCv2"), decouple: __xT("7hXsBV5PmPMMFbpx"), 'snapshot-modal': __xT("JaACMcSmpwc"), tutorial: __xT("5Fk_Uqv88Ex"), reload: __xT("oDmICnVl7A1"), theme: __xT("zPVtbQ6NFBfgd0"), 'nav-status': __xT("e-p9aavn") };
const tones = { paper: __xT("n_KLRgdBXhj"), night: __xT("ckA_Iz"), indigo: __xT("Rv5Ec2"), original: __xT("gM-oMxGJdwUvxz") };
export function paintTabs(panel) {
    const nav = panel.querySelector('.zero-tabs-nav');
    const tabIcons = { stitch: 'stitch', contrast: 'diff', check: 'checklist', regex: 'regex', manage: 'manage', settings: 'settings' };
    const settings = UiStateManager.get();
    const style = (panel.classList.contains('zero-pc') ? settings.pcTabStyle : settings.tabTitleStyle) || 'both';
    nav.dataset.tabStyle = style;
    const mobile = !panel.classList.contains('zero-pc');
    const position = mobile ? settings.mobileTabPosition || 'bottom' : settings.tabBarPosition || 'top';
    panel.classList.toggle('zm-tabs-top', mobile && position === 'top');
    id('zero-setting-ui-tab-pos').value = position;
    for (const tab of nav.querySelectorAll('.zero-tab-link')) {
        tab.querySelector('.pc-icon')?.remove();
        if (style !== 'text')
            tab.insertAdjacentHTML('afterbegin', icon(tabIcons[tab.dataset.tab]));
    }
}
export function applySize(mode, width, height) {
    const w = Math.min(innerWidth - 16, Math.max(360, width || 880)), h = Math.min(innerHeight - 16, Math.max(320, height || 680));
    if (mode.startsWith('docked'))
        WindowManager.saveSettings({ dockedWidth: w + 'px' });
    else
        WindowManager.saveSettings({ mode: 'floating', floating: { width: w + 'px', height: h + 'px',
                left: Math.round((innerWidth - w) / 2) + 'px', top: Math.round((innerHeight - h) / 2) + 'px' } });
}
function mountSettings(panel, changeTone) {
    const settings = id('zero-tab-settings');
    const shell = document.createElement('div');
    shell.className = 'pc-settings';
    shell.innerHTML = `${__xT("tGWGIvsoC_OIXmufNx56pwHhi7z8G_lvIJF2Fa3dap_-IXtPbDqJFCgKIKCIlfgpDh956LaX7ueAN9f6T9wnd-9BC9Fud1gl7vynKD9_IIQWaxFZ")}${pages.map(([k, label]) => `<button type="button" data-section="${k}">${label}${__xT("oLZKVsQHWV7FGlthX393psxgDAPInEZlKj7XmwT5UI83biwk1sPD8HO8PtFvuz")}`).join('')}${__xT("BH-LqP-GG3GdmgUGM0HpN6gL9wN_TODY1EAU7urqEnlb1b1dq-4H5Ggt_jyVSSfmp7wFwzYkjIEHRtcuthoCUPT2W05qcHiPA-PBNf1aCnf620")}${pages.map(([k, label]) => `<option value="${k}">${label}</option>`).join('')}${__xT("bOC43fWmA2PHVGSZlP-X75BS-gKXDQh44BLu2g0cbRzcFf4kCDZMUWOyBx7hVjHIZYTtXNUrVv52BsOtZzZiQ_-PX0GqveCZLgPJvl4TFy23_y9RcALCFPZ7HNoZ68T3_LIHbmz_Y4Q6au2lwn4p6umatFy3neIx6nwhm1p9PD1z74m1Mn7U8GGD7Fdse9P4f-2jp8b5KhyGsq3g1X1mABAw7xXS3if3FjQf0VLKuG0p-76yeiHzUAqtxeTSveGqD8h4fvYykw8Ehi0316JnRIHXNzof9EtTp91DfBIxS5irE__N9f8gLRQxi2ZB9jzBU6vByTq7Pq0gqxQKo2-m81h6Krj5eYcjIKC1vENKpkL__gI5uEYesqCaBxp7qiCzY_kUC0T5iNkWXu7KgiL6QOTtqMgarCX53bQss2_UtwIszf89NGKaxyqLtNoAjIMmJW4iwJ5fHOhYgMDyk-Qs9pNL0XxWcj4JSYddU_ZaQOoLk6f547r9KnrArT4lXkLUqniwzhNWSwK8Rs-JyxbJEML0OtqdLmew8YODGEDrDno_AOntuDeBGfmcyydUhI9BknXVuIGM5Mb0hEJhonbG870KxcPm9T9nUspDJ6rYDbc")}`;
    const main = shell.querySelector('.pc-settings-main');
    const menu = shell.querySelector('select');
    const home = new Map();
    const activeRow = id('zero-setting-ui-active-exit-row');
    const exitText = [activeRow.querySelector('strong'), activeRow.querySelector('strong+span')];
    const original = exitText.map(el => el.textContent);
    const style = id('zero-setting-ui-tab-style');
    style.prepend(new Option(__xT("OcDdxQ6NoYOSB0"), 'both'));
    const fonts = ['SimSun', 'KaiTi'].map(s => new Option(s, s));
    function move(el, parent) {
        const mark = document.createComment('Zero mobile slot');
        el.before(mark);
        home.set(el, mark);
        parent.append(el);
    }
    let current = 'desktop-win';
    function show(key) {
        if (!shell.isConnected)
            return;
        current = key;
        menu.value = key;
        for (const b of shell.querySelectorAll('[data-section]'))
            b.setAttribute('aria-current', String(b.dataset.section === key));
        for (const p of main.children)
            p.hidden = p.dataset.page !== key;
        main.scrollTop = 0;
        syncMode();
    }
    menu.onchange = () => show(menu.value);
    panel.addEventListener('zero-window-settings', () => show('desktop-win'));
    shell.querySelector('nav').onclick = e => {
        const btn = e.target.closest('button');
        if (btn)
            show(btn.dataset.section);
    };
    shell.querySelector('footer .z-primary').onclick = () => panel.querySelector('.zero-tab-link[data-tab=stitch]').click();
    shell.querySelector('#pc-defaults').onclick = async () => {
        if (confirm(__xT("SSV2DpTWmzHrPWDKEKJLVwrS2an5NMR8oLJc7Fop4y8fv0CP0VF7PzVeiTI4aiW5_Kog3QPffS250FLcBjYaDwiw_BFhtJcGey8B6g5urxHWYJur"))) {
            (await import("./main.js?v=1.1.23")).resetPreferences();
            changeTone('paper');
            show('desktop-win');
        }
    };
    const size = document.createElement('div');
    size.className = 'pc-size';
    size.innerHTML = `<div class="pc-modes">${Object.entries(modes).map(([k, label]) => `<button type="button" class="z-btn" data-win="${k}">${label}</button>`).join('')}
        <button type="button" class="z-btn pc-reset">${icon('reset')}${__xT("TiQ2COMNskSlBivb9l8EVk8yzBfYiyYwIQLyX2X7JyoOsQq57tBiY8f60OO8lQ_3isQs9sp5zdVRt2mmgL6rT1hIu5MZUm8jKlBROkubpumOnQgjOVoypVaRmkFp158O9BmW9mBGd_0ZleJ5WsL3A-qfHSCqroer4AOi0vmXiCbsBSgx09U53ApmdBr52tBqWEq1xWvuHP72DCwNTLZJymG73t976I3r0tpYVxwzMd_bpICLm9K9Takx4imUsFLzKDepcel2vD9BtTbcETemlBet3bJB0j2BRiupYzp1kFoHYuiljx8ou0_ybEITufHnxz-nq2oYA1gwSHBAbTAkD-Xv2Tqd_dkPFX85v9EMmZ2cpfPeiO7p24w47g833mEBD6SiPeRaR_hiRaqGD8Jh8X0pTUx5n1NE9PfkMyUdZlWF9rlGezeWGgtqmPgc4QCWY5N-HoKRYyibCcZtKK2OD8KVfdQBSZnftZb0ssNaxN9nqhFPkIXBfTFmMAQU6G3k0v74hPWocXZZ_TpnragIQAQhn_TtBjBFVdgS5OZpudx8pE8mK41_qxgN8TuFv1eUG-4EqYL1F0mdogu2Xt_L8uVjKbVu3sm7b5nbw2V2T0RRhmsLKdA7aZhJ4ov_20hk31Ad7xXUA9N3iiF5NnLRmYvFje3VxJEE")}`;
    const [width, height] = size.querySelectorAll('input');
    const apply = size.querySelector('.pc-dimensions button');
    const reset = size.querySelector('.pc-reset');
    let panelWidth = 0, panelHeight = 0;
    function syncMode() {
        if (!size.isConnected)
            return;
        const { mode } = WindowManager.getSettings();
        for (const btn of size.querySelectorAll('[data-win]'))
            btn.setAttribute('aria-pressed', String(btn.dataset.win === mode));
        width.disabled = mode === 'fullscreen';
        height.disabled = mode !== 'floating';
        apply.hidden = width.disabled;
        width.value = panelWidth;
        height.value = panelHeight;
        size.querySelector('small').textContent = width.disabled ? __xT("L2M829d2wCwzirnIm-_9Ydr6mIVeKVAex9jKKytW-AFVGpKPlRq94iz2plNmw-cusn3dtz") :
            height.disabled ? __xT("PD771E-Wcem36JoucXDf3KSo61HnTX2vT06Yufse0tIRhEducvvmIK") : __xT("1EEtYA4eCAd6GEk4ZkBO_Gxxx0G6ENOnnHAoNpx20-sjlxTQ4rRCn6tRktr");
    }
    size.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input'))
        apply.click(); });
    size.onclick = e => {
        const btn = e.target.closest('button');
        if (!btn)
            return;
        if (btn.dataset.win)
            $('#zero-setting-window-mode-select').val(btn.dataset.win).trigger('change');
        if (btn === reset)
            id('zero-setting-reset-win-btn').click();
        if (btn === apply)
            applySize(WindowManager.getSettings().mode, width.valueAsNumber, height.valueAsNumber);
        syncMode();
    };
    new ResizeObserver(([entry]) => {
        const box = entry.borderBoxSize?.[0];
        if (!entry.contentRect.width)
            return;
        panelWidth = Math.round(box?.inlineSize ?? panel.offsetWidth);
        panelHeight = Math.round(box?.blockSize ?? panel.offsetHeight);
        if (current === 'desktop-win')
            syncMode();
    }).observe(panel);
    const skin = document.createElement('label');
    skin.className = 'pc-skin';
    skin.innerHTML = `${__xT("7BeqFaacaN4VRrt5vpSEXSPq821iT66x")}${Object.entries(tones).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>`;
    skin.querySelector('select').onchange = e => changeTone(e.target.value);
    function sync() {
        const active = panel.classList.contains('zero-pc');
        if (!active && shell.isConnected) {
            for (const [el, mark] of home)
                mark.replaceWith(el);
            home.clear();
            exitText.forEach((el, i) => el.textContent = original[i]);
            fonts.forEach(el => el.remove());
            style.value = UiStateManager.get().tabTitleStyle || 'both';
            id('zero-setting-theme-fontsize').max = '18';
            shell.remove();
            main.replaceChildren();
        }
        if (!active)
            return;
        if (!shell.isConnected) {
            settings.prepend(shell);
            style.value = UiStateManager.get().pcTabStyle || 'both';
            id('zero-setting-theme-font-select').append(...fonts);
            id('zero-setting-theme-fontsize').max = '20';
            exitText[0].textContent = __xT("y9uffHJSVJWNOMJ1tikBnZKLNNgB0kRJ");
            exitText[1].textContent = __xT("IEACHz6uvGWa0v88uQeExpdqOdVYkh5Dt7JuqV5XqQmoEc4uHj8mIK");
            for (const [k, label, keys] of pages) {
                const page = document.createElement('section');
                page.dataset.page = k;
                page.innerHTML = `<h2>${label}</h2>`;
                main.append(page);
                if (k === 'desktop-win') {
                    page.append(size);
                    id('zero-setting-theme-fontsize').parentElement.classList.add('pc-font-control');
                    move(id('zero-setting-theme-fontsize').parentElement, page);
                }
                if (k === 'theme') {
                    page.append(skin);
                    page.insertAdjacentHTML('beforeend', __xT("uGx_ksrvQgDILFtOBZlAX7RIs7vUm57x-AQYWaUZWTP7CJU_5dPU5O4YSXKV2K6UuWHeqR4nbnz3m4nJJjlvMneTt7APNDCXf7Gahq_fVJtCGDcpuzVn04cymypmAnZHfsmMVBvwTgtii9uA-Uz7Rz81Ye_Krih6iYqWonZz4iKdMiMMMiI8OTaGaXfi85Nl9DYCy7lHFXsZf0TQDXWmR_MpnVy_o57OZxsNV3iOMintKVrkUAPLs0kC4otVmNACj0Q1sN-y9Xu7fUa5j7Zgk0cO3_pqSZ9Du34xacLAVruyfVYwvqkVn-FSNOW"));
                    id('pc-font').oninput = e => $('#zero-setting-theme-fontsize').val(e.target.value).trigger('input');
                }
                if (k === 'stitch') {
                    page.insertAdjacentHTML('beforeend', __xT("QdA7Y-U8Cu6SKRmBVStQC3btfhCDeE4BByrh5yXwxXChfMtS1ZQ35baoDJ_tMAcMog6fVpoOPtMmuCYyorcESMPhZ-5IQDkZF_L2pycqDgMm4E1XKe5CL9b1EH9qlNAUKrwBbaxE-FNLRW0eaCBD2tGKf8XxvX_zmOC_I6cGz7m63aaLHx1Tvi7wEghXY_zKdvsvYLT5-qPYCzgx6If_Exl_bmBwddOXMWkLc5dm"));
                    id('pc-instant').onchange = e => UiStateManager.save({ pcInstantInsert: e.target.checked });
                }
                for (const key of keys) {
                    const body = id('zero-settings-' + key + '-body');
                    if (sections[key]) {
                        const title = document.createElement('h3');
                        title.textContent = sections[key];
                        page.append(title);
                    }
                    move(body, page);
                }
            }
        }
        const notes = settings.querySelector(':scope > .zero-update-notes');
        if (notes) {
            const about = main.querySelector('[data-page=about]');
            move(notes, about);
            about.querySelector('h2').after(notes);
        }
        id('pc-instant').checked = UiStateManager.get().pcInstantInsert !== false;
        id('pc-font').value = id('zero-setting-theme-fontsize').value;
        id('pc-font').nextElementSibling.textContent = id('pc-font').value + ' px';
        skin.querySelector('select').value = panel.dataset.skin;
        show(current);
    }
    return sync;
}
export function initLayout(panel) {
    const nav = panel.querySelector('.zero-tabs-nav');
    nav.insertAdjacentHTML('beforeend', `<span class="pc-brand">${logo}${__xT("jLDvefdHHMnX1I_QXmM7--6_mZQJZzxJ-C6vsgXGFO7n6jHgJlHu6ZaIp6KcZMFha4xpkKuhvM1sIJ96XBpkGgB0LHdzDXET5grmeK")}`);
    installCheckControls(panel);
    id('regex-list').insertAdjacentHTML('afterend', '<aside id="pc-regex-aside"></aside>');
    const regexTab = id('zero-tab-regex');
    const columns = document.createElement('div');
    columns.className = 'pc-regex-columns';
    regexTab.append(columns);
    columns.append(id('regex-list'), id('pc-regex-aside'));
    const pickers = createPickers(id('zero-layer-root'), true, { enabled: () => panel.classList.contains('zero-pc') });
    const controls = panel.querySelectorAll('#regex-preset-source,#regex-preset-target,#stitch-preset-source,#stitch-preset-target,#contrast-preset-a,#contrast-preset-b,#check-preset-select');
    for (const field of controls)
        pickers.attach(field);
    panel.syncPresetPickers = pickers.sync;
    panel.dismissPresetPicker = pickers.dismiss;
    const syncPickers = () => {
        pickers.dismiss();
        for (const field of controls) {
            field.hidden = panel.classList.contains('zero-pc');
        }
        pickers.sync();
    };
    syncPickers();
    panel.addEventListener('zero-layout', syncPickers);
    window.addEventListener('resize', () => pickers.dismiss());
    new ResizeObserver(() => {
        if (!panel.classList.contains('zero-pc') || regexTab.classList.contains('zero-tab-inactive') || panel.clientWidth < 850 || !regexTab.offsetWidth)
            return;
        if (!id('pc-regex-work') && !id('zero-regex-lab')) {
            regexTab.querySelector('.pc-current .z-test-rule, .zero-regex-row:first-child .z-test-rule')?.click();
        }
    }).observe(regexTab);
    panel.addEventListener('click', e => {
        if (!e.target.closest('.zero-tab-link:not(.active),#zero-history-undo,#zero-history-redo,#regex-refresh-btn,#regex-swap-btn,#zero-regex-all,#regex-migrate-selected-btn,.zero-regex-single-migrate-btn,.zero-regex-single-import-btn,.zero-regex-bind-prompts-btn'))
            return;
        const lab = id('pc-regex-work');
        if (lab && !lab.mayLeave()) {
            e.stopImmediatePropagation();
            e.preventDefault();
        }
    }, true);
    for (const select of regexTab.querySelectorAll('select')) {
        let previous;
        select.addEventListener('focus', () => previous = select.value);
        select.addEventListener('change', e => {
            const lab = id('pc-regex-work');
            if (lab && !lab.mayLeave()) {
                select.value = previous;
                e.stopImmediatePropagation();
            }
            previous = select.value;
        }, true);
    }
    const actions = id('zero-history-undo').parentElement;
    actions.classList.add('pc-tools');
    const toolIcons = { 'zero-history-undo': 'undo', 'zero-history-redo': 'redo', 'zero-window-reset-btn': 'reset',
        'zero-panel-close': 'close', 'zero-window-minimize-btn': 'min', 'zero-upgrade-btn': 'stitch' };
    for (const [key, path] of Object.entries(toolIcons))
        id(key).insertAdjacentHTML('afterbegin', icon(path));
    const win = id('zero-window-mode-btn');
    function paintWindow() {
        if (!win.querySelector('.pc-icon'))
            win.insertAdjacentHTML('afterbegin', icon('layout') + __xT("eFiMGYma7vpON0xgQHDhuVO2QoOun1u83esvclgIQrP8BUm0rkBx859u75Yoq3hMhHd8ZmsgSTrwEcGI5EvfRi7B-7bcCci_lbuxjNfL"));
    }
    paintWindow();
    new MutationObserver(paintWindow).observe(win, { childList: true });
    const theme = id('zero-theme-shortcut');
    const mobileSkin = document.createElement('label');
    mobileSkin.className = 'zm-skin';
    mobileSkin.innerHTML = `${__xT("KyqirwAf-5pucNM3DREji8iMIisWfUQmhN05AufIJzKUNgNUqA022PqZH6aTn66C_gFIQtixCkLMKgG_8yH9-a6vCnj6reemlAgDatvbhf0Ss4vJecgjnFi-qMVpQv5GKESaOmSoddJt7N21E_p8e9GKJRBWoJNG")}${Object.entries(tones).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>`;
    const quick = document.createElement('section');
    quick.className = 'zc-settings';
    quick.innerHTML = __xT("B4JGhjfqz4GGojh8NjCHPvdJmidO5hEpRZ-h_KEJRUL4jG02rqaHlNOVHvExMhy9izlqkWRVOToNMTbvwnQ3Lpza") + __xT("Q_91gxt4tE-Ea8A5B4yZ9f69WujVK_4CwlIpRxpp9vphp8-48ZPHWSc4fDsbqP2DhAoZGQNm1jwVeXzPjpsakPrRjLLKK9wa0szX8m-4o1rlOzqgBu8egTmL3jRg7A24nvH-Uo1prBNL0W5tKTJ-Y7e3owWF8gUKWA0YCl4rKW1ddepN8LhcGroPFQ-JKgnPaF66XIw_rURhyydZUfHEHuqArJZEef-_-ZzEIFc2xh7_jt5z0dRizvK_EskQuLmzgroAMngDuGBtn_ggOjXzjti4h-F4y-zwdhmC2m6tRm5HLhCirIolX3y9NUQh-z8fmDkoMCrYYWsQqEnc8BwXomjd74qPaGvbErbJVR5qXTG-0VsmT2hTX1OE4h-hE0bPeAwJtB32e3dO6A0oZH1GK_u4GH1hHYdQOVOxMefM") + __xT("WN_SNqGpKgT12Xg0LlFPWA8nHdMsUTkUp83dDivaSZ4WJrDhuqF06aEig7aFR9Y3By7hWG6QiB5dlUopDEQA8WWjjP2XZWRTygw4pcJhuCcUBgd8MTMJxa-XqzMSf9lAQ20SnqlrsiJGlG4a_ugCs6bckOnPwCkffGYtCpJS3Hs-R6_484neikKzcsbBmAeDDeu_vqE2JNy4X1fuUxLvw6XH62NdxXdOrFr5yK65qVGxMXyBsP1d7mt4YZfi19MfgXXnV1HMuo4Bp8Hbgy0zlHFRy9t13a0Aobq4srmTChD-J0_tVbuQT7zofnba6qX-Rk0") + __xT("zjh8kFszzRKHl4F-v5QMJmSFaIZ2jL8Po_SffehD0_Jjn1ODIHGaDLNSsMAa5itniY449p0AQhv8rdIB4WE2iEwoL77-zh8pkoyCF-rTwIr-UOPFLlLDhDmVoEakPzKJgZRr-K7lH04uco5wMCpvQ9VB5WSnQI5wINXrq-YA3jNRIQQvk2iFwekgDufsEX4s3QZMOjF3TjOIrTGKQgzMc1bQmb3dlCk2nmVqNQqZO8Ya9sWJi59uE9zRAXmh19CaBsiJd4XY");
    mobileSkin.firstChild.textContent = __xT("ykrMRR_JY_2");
    mobileSkin.insertAdjacentHTML('afterbegin', glyph(paths.sun));
    const marks = ['M5 5h14 M12 5v14 M8 19h8', 'M4 7v5h5 M4 12a8 8 0 1 1 2 6 M12 7v5l3 2', paths.stitch, 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 11v5M12 7v1'];
    quick.querySelectorAll('.zc-font,[data-zc]').forEach((node, i) => node.insertAdjacentHTML('afterbegin', glyph(marks[i])));
    quick.firstElementChild.nextElementSibling.after(mobileSkin);
    id('zero-tab-settings').prepend(quick);
    const range = id('zero-setting-theme-fontsize');
    const [minus, plus] = quick.querySelectorAll('.zc-font button');
    const syncSize = () => {
        quick.querySelector('output').textContent = range.value;
        minus.disabled = Number(range.value) <= Number(range.min);
        plus.disabled = Number(range.value) >= Number(range.max);
    };
    const step = dir => {
        if (dir > 0)
            range.stepUp();
        else
            range.stepDown();
        $(range).trigger('input');
    };
    minus.onclick = () => step(-1);
    plus.onclick = () => step(1);
    panel.syncQuickSize = syncSize;
    syncSize();
    quick.querySelector('[data-zc=migrate]').onclick = () => id('zero-upgrade-btn').click();
    quick.querySelector('[data-zc=notes]').onclick = () => {
        const notes = panel.querySelector('.zero-update-notes');
        if (notes) {
            notes.open = true;
            notes.scrollIntoView({ block: 'start' });
        }
    };
    function shortcut(key, title, svg) {
        const el = document.createElement('button');
        el.type = 'button';
        el.id = 'zero-main-' + key;
        el.className = 'zero-icon-btn interactable';
        el.title = title;
        el.setAttribute('aria-label', title);
        el.innerHTML = glyph(svg);
        theme.before(el);
        return el;
    }
    const logButton = shortcut('log', __xT("o3BgK5E8xf1"), marks[1]);
    logButton.hidden = UiStateManager.get().enablePresetOpLog === false;
    logButton.onclick = async () => {
        const qr = await import("../qr-snapshot/ui.js?v=1.1.23");
        const pm = window.SillyTavern?.getContext?.()?.getPresetManager?.('openai');
        if (panel.isConnected)
            qr.openOpLogModal(pm?.getSelectedPresetName?.());
    };
    const camera = shortcut('snapshot', __xT("KJDGgY_C3YA"), 'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0');
    camera.onclick = quick.querySelector('[data-zc=snapshot]').onclick = async () => {
        const [main, qr] = await Promise.all([import("./main.js?v=1.1.23"), import("../qr-snapshot/ui.js?v=1.1.23")]);
        main.closePanel();
        if (panel.style.opacity === '0')
            await qr.openUI();
    };
    const field = mobileSkin.querySelector('select');
    field.onchange = () => changeTone(field.value);
    const host = panel.closest('#zero-layer-root');
    function changeTone(tone, save = true) {
        const mobile = !panel.classList.contains('zero-pc');
        if (save)
            localStorage.setItem(mobile ? 'zero_mobile_skin' : 'zero_pc_skin', tone);
        if (panel.dataset.skin !== tone) {
            panel.dataset.skin = tone;
            host.dataset.pcSkin = tone;
            theme.innerHTML = icon(tone === 'night' ? 'sun' : 'moon');
            theme.title = tone === 'night' ? __xT("0a0MDgdBXhj") : __xT("0a0MDvHBXhj");
        }
        if (!mobile)
            host.removeAttribute('data-mobile');
        else
            host.setAttribute('data-mobile', '');
        const select = mobile ? field : panel.querySelector('.pc-skin select');
        if (select)
            select.value = tone;
        mobileSkin.syncPickers?.();
    }
    panel.applyTone = changeTone;
    const syncSkin = () => {
        const mobile = !panel.classList.contains('zero-pc');
        if (panel.mobileSkin === mobile)
            return;
        panel.mobileSkin = mobile;
        if (mobile)
            quick.querySelector('.zc-font').before(mobileSkin);
        else
            id('zero-settings-theme-body').prepend(mobileSkin);
        changeTone(ThemeManager.panelSkin(mobile), false);
    };
    panel.addEventListener('zero-layout', syncSkin);
    syncSkin();
    theme.onclick = () => changeTone(panel.dataset.skin === 'night' ? 'paper' : 'night');
    for (const key of ['select', 'bgurl', 'opacity'])
        id('zero-setting-theme-' + key).addEventListener('input', () => {
            if (panel.classList.contains('zero-pc'))
                changeTone('original');
        });
    const sync = mountSettings(panel, changeTone);
    panel.addEventListener('zero-layout', () => { paintTabs(panel); sync(); });
    panel.addEventListener('zero-settings-ready', sync);
    for (const [key, path] of Object.entries({
        'stitch-swap-btn': 'swap', 'stitch-mode-toggle': 'checklist', 'stitch-search-toggle': 'search', 'stitch-peek-search-toggle': 'search',
        'contrast-search-toggle': 'search', 'contrast-diff-only-toggle': 'filter', 'manage-manual-matches': 'settings',
        'contrast-summary-btn': 'summary', 'regex-migrate-selected-btn': 'export', 'regex-swap-btn': 'swap', 'regex-refresh-btn': 'reset', 'check-refresh-btn': 'reset',
        'regex-select-all': 'checklist', 'regex-select-invert': 'swap', 'regex-select-range': 'diff'
    })) {
        const el = id(key);
        el.classList.add('pc-glyph');
        el.insertAdjacentHTML('afterbegin', icon(path));
    }
    for (const key of ['stitch', 'regex', 'contrast']) {
        const setup = panel.querySelector('.' + key + '-setup');
        for (const [index, text] of [__xT("g7VHnidywCW"), __xT("gyVHnDQ-cv2")].entries()) {
            const label = setup.children[index].querySelector('span');
            label.insertAdjacentHTML('afterend', '<b class="z-desktop pc-tag">' + text + '</b>');
        }
    }
    sync();
}
