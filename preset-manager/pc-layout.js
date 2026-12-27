import { T as __xT } from "../textTable.js?v=1.1.25";
import { glyph } from "./catalog.js?v=1.1.25";
import { createPickers } from "./migration-picker.js?v=1.1.25";
import { installCheckControls } from "./pc-inspect.js?v=1.1.25";
import { UiStateManager } from "../qr-snapshot/state.js?v=1.1.25";
import { ThemeManager } from "./theme.js?v=1.1.25";
import { WindowManager } from "./window.js?v=1.1.25";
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
paths.bell = 'M6 16h12l-1.5-3V9a4.5 4.5 0 0 0-9 0v4z M10 19a2 2 0 0 0 4 0';
paths.snapshot = 'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0';
const id = k => document.getElementById(k);
const icon = k => `<svg class="pc-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`;
const modes = { fullscreen: __xT("vNhBE2"), floating: __xT("a0xmc8qP"), docked_left: __xT("jTnCKRvj__Z"), docked_right: __xT("IaaCKRvj__Z") };
const prefSections = [
    ['toast', __xT("FEto0K"), 'bell'], ['decouple', __xT("7hXsBV5PmPMMFbpx"), 'snapshot'], ['stitch', __xT("F_kpNUo8N91"), 'stitch'],
    ['ui', __xT("l1AfNO6N_9UCv2"), 'layout'], ['contrast', __xT("nl3CM8o8N91"), 'diff'], ['check', __xT("JvsxC5o8N91"), 'checklist'],
    ['snapshot-modal', __xT("JaACMcSmpwc"), 'layout'], ['theme', __xT("zPVtbQ6NFBfgd0"), 'sun'],
    ['tutorial', __xT("5Fk_UzP2nYB"), 'summary'], ['reload', __xT("iNLddnCav1jXtc7Q"), 'reset']
];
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
    id('zero-setting-ui-active-exit').checked = settings.clickActiveTabToExit ?? (position === 'bottom');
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
    shell.innerHTML = '<div class="pc-settings-main"></div>';
    const main = shell.firstElementChild;
    const defaults = document.createElement('button');
    defaults.type = 'button';
    defaults.id = 'pc-defaults';
    defaults.className = 'z-btn';
    defaults.textContent = __xT("0Tr3yVVczKPyhdPO");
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
    panel.addEventListener('zero-window-settings', () => {
        const section = main.querySelector('[data-section=desktop-win]');
        if (!section)
            return;
        section.open = true;
        syncMode();
        section.scrollIntoView({ block: 'nearest' });
    });
    defaults.onclick = async () => {
        if (confirm(__xT("SSV2DpTWmzHrPWDKEKJLVwrS2an5NMR8oLJc7Fop4y8fv0CP0VF7PzVeiTI4aiW5_Kog3QPffS250FLcBjYaDwiw_BFhtJcGey8B6g5urxHWYJur"))) {
            (await import("./main.js?v=1.1.25")).resetPreferences();
            changeTone('paper');
            syncMode();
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
        if (size.closest('details')?.open)
            syncMode();
    }).observe(panel);
    const skin = document.createElement('label');
    skin.className = 'pc-skin';
    skin.innerHTML = `${icon("sun")}${__xT("saVUTWQWwOspDou3YARnCY6Z-6JYavbMbw9bGCFj11p-Dh7rd_78A_xkDUgjXhrkwahRpm6UoeIxOAAR")}${Object.entries(tones).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>`;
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
        if (!active) {
            const notes = settings.querySelector(':scope > .zero-update-notes');
            if (notes)
                settings.querySelector('.zc-about').append(notes);
            return;
        }
        if (!shell.isConnected) {
            settings.prepend(shell);
            style.value = UiStateManager.get().pcTabStyle || 'both';
            id('zero-setting-theme-font-select').append(...fonts);
            id('zero-setting-theme-fontsize').max = '20';
            exitText[0].textContent = __xT("J3v2BgNIEI9DcZPp");
            exitText[1].textContent = __xT("iqvGm9feT8abqFRx4aLAihPhDZQVZKKObjyU5ybiNxOvwaNuXfoa1jHS");
            const group = (name, part) => {
                const area = document.createElement('section');
                area.className = 'z8-pref ' + part;
                area.innerHTML = '<h3>' + name + '</h3>';
                main.append(area);
                return area;
            };
            const row = (parent, key, label, mark) => {
                const box = document.createElement('details');
                box.dataset.section = key;
                box.innerHTML = '<summary>' + icon(mark) + '<span>' + label + '</span></summary>';
                parent.append(box);
                return box;
            };
            const themePage = group(__xT("JcbB2X6Nr91j2K"), 'z8-appearance');
            themePage.append(skin);
            move(settings.querySelector('.zc-font'), themePage);
            move(settings.querySelector('.z8-glass'), themePage);
            const prefs = group(__xT("eR0C90"), 'z8-options');
            const desktop = group(__xT("yAxMRvfU6hj"), 'z8-desktop');
            move(id('zero-settings-nav-status-body'), desktop);
            const win = row(desktop, 'desktop-win', __xT("YUBfNO6NdWlqB0"), 'layout');
            win.dataset.page = 'desktop-win';
            win.append(size);
            win.ontoggle = () => { if (win.open)
                syncMode(); };
            move(id('zero-settings-desktop-win-body'), win);
            for (const [key, label, mark] of prefSections) {
                const details = row(prefs, key, label, mark);
                if (key === 'stitch') {
                    details.insertAdjacentHTML('beforeend', __xT("QdA7Y-U8Cu6SKRmBVStQC3btfhCDeE4BByrh5yXwxXChfMtS1ZQ35baoDJ_tMAcMog6fVpoOPtMmuCYyorcESMPhZ-5IQDkZF_L2pycqDgMm4E1XKe5CL9b1EH9qlNAUKrwBbaxE-FNLRW0eaCBD2tGKf8XxvX_zmOC_I6cGz7m63aaLHx1Tvi7wEghXY_zKdvsvYLT5-qPYCzgx6If_Exl_bmBwddOXMWkLc5dm"));
                    id('pc-instant').onchange = e => UiStateManager.save({ pcInstantInsert: e.target.checked });
                }
                move(id('zero-settings-' + key + '-body'), details);
            }
            group(__xT("RPSmasdfuTc9dAcoZr2"), 'z8-about');
            desktop.append(defaults);
        }
        const notes = settings.querySelector(':scope > .zero-update-notes,.zc-about > .zero-update-notes');
        if (notes) {
            move(notes, main.querySelector('.z8-about'));
        }
        id('pc-instant').checked = UiStateManager.get().pcInstantInsert !== false;
        skin.querySelector('select').value = panel.dataset.skin;
        syncMode();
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
    quick.innerHTML = __xT("PAqvNRWyPHNjCYAg-JSVbsraCA0uomvboX7O-QfHNqv_aLdkMDn4DGuY2o9rFqYiIazyvq2yRTuh8vgYYHj0xbPmOGXXtz") + __xT("dr7aLkQPnaVZWS2txdZEMHHhS1mSSbRYuTdl_VyKSz9hE_4w_BQxA_CxxtzG7XqJB3UJCWoNtPstHSEoATa_Wp1o_PftC_cU-TOzs85QPHSQB83T8fFvhQreA9oPM-Vk5yZgVtfmxPt3gm8AFStM0nzC4-SNPI00_mZXc8BsnfGPFX0jCwwkQ9nfJcPPK1WuOhmrfTI6ggV9ha17K26W3k4a-rvhtu6_TY2bUN1u23dt21Rx0GAZ3S2TsU0K0Ik2zB_U91jdpqc8HKFeB-JaKE5qIbqkTAQWcyZj3FqMMwZnMdEmjLM0QKaOef2dUcsWRKHeAHnDE472pFbZtCxgXtl4ieB7rvxBLB0tdh0z60wnmloa8hNy_igzXB4tZfPnmRmY6o8Npj_aNHAJXPLrhlsyLDWwOU3lVCUR_SZhz-UnBRTI2QkqoVbCGV7UuK");
    const settings = id('zero-tab-settings');
    const sections = settings.querySelectorAll(':scope > .zero-settings-section');
    const more = document.createElement('section');
    more.className = 'zc-card zc-advanced';
    more.innerHTML = __xT("T3FPaPEIOK2voA7jz1qvlBEbZrgxjz");
    more.append(...sections);
    for (const [key, , mark] of prefSections) {
        const symbol = more.querySelector('#zero-settings-' + key + '-toggle>div>i:first-child');
        if (symbol)
            symbol.outerHTML = glyph(paths[mark]);
    }
    const about = document.createElement('section');
    about.className = 'zc-card zc-about';
    about.innerHTML = __xT("wAqIasDy2cjYLvnbfmjkImlGt9nsLqfh9Y3tDFbWVcK");
    settings.append(more, about);
    mobileSkin.firstChild.textContent = __xT("ykrMRR_JY_2");
    mobileSkin.insertAdjacentHTML('afterbegin', glyph(paths.sun));
    const historyPath = 'M4 7v5h5 M4 12a8 8 0 1 1 2 6 M12 7v1';
    quick.querySelector('.zc-font').insertAdjacentHTML('afterbegin', glyph('M5 5h14 M12 5v14 M8 19h8'));
    quick.querySelector('h3').after(mobileSkin);
    settings.prepend(quick);
    const fontControls = quick.querySelector('.zc-font');
    const range = id('zero-setting-theme-fontsize');
    range.parentElement.classList.add('z8-font-model');
    const [minus, plus] = quick.querySelectorAll('.zc-font button');
    const syncSize = () => {
        fontControls.querySelector('output').textContent = range.value;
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
    const logButton = shortcut('log', __xT("o3BgK5E8xf1"), historyPath);
    logButton.hidden = UiStateManager.get().enablePresetOpLog === false;
    logButton.onclick = async () => {
        const qr = await import("../qr-snapshot/ui.js?v=1.1.25");
        const pm = window.SillyTavern?.getContext?.()?.getPresetManager?.('openai');
        if (panel.isConnected)
            qr.openOpLogModal(pm?.getSelectedPresetName?.());
    };
    const camera = shortcut('snapshot', __xT("KJDGgY_C3YA"), paths.snapshot);
    camera.onclick = async () => {
        const [main, qr] = await Promise.all([import("./main.js?v=1.1.25"), import("../qr-snapshot/ui.js?v=1.1.25")]);
        main.closePanel();
        if (panel.style.opacity === '0')
            await qr.openUI();
    };
    const field = mobileSkin.querySelector('select');
    field.onchange = () => changeTone(field.value);
    const host = panel.closest('#zero-layer-root');
    const glass = document.createElement('div');
    glass.className = 'z8-glass';
    glass.innerHTML = `<label for="zero-glass-transparency">${glyph('M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0C19 10 14 6 12 2Z M9 15q0 3 3 3')}${__xT("3uj0FfUDEPQTjDMzA4KCGRT7lOEhej6jM0C6WnpM_3V62qBgJJscneIixrVJ6FzEJY_OSunVWIap1rsOKRFaW4QiKMzaIg3HnkgGOsIsa3ydUYQvj2kg7aMIunMTnu24V5IZ5Si29hFL14W1Sju7HvzAUGhzht9y0Zj5Ec7vcVJT5ARyLCbEMBwOQwuZRljYyCFDhJgRDh7DEgRKohV5amnttOr-cQSu5h8HhgOkhQrhIy5NcrMeTvz08URytgErXfO_xfA2u4x3aN8TXHH2k180rkeW3pI5qyfcgOKweWs-EE6bebo1BTHZUJV8xXYgH47YGI4jy1Qlw6WkfcMIwcS4Et6McloshbpJidfghgokFo3cbxG3oXIqGKB-4eLPobyrl3N27JGHPNQLlosaglTuBMVsyiRizMDuSHbo_7WgFuWQnLlKZF2vcMHw70LurctE7OoU6cIJmMJ0")}`;
    fontControls.after(glass);
    const slider = glass.querySelector('input'), percent = glass.querySelector('output');
    function preview(value) {
        const next = ThemeManager.applyGlass(host, value);
        if (slider.valueAsNumber !== next)
            slider.value = next;
        percent.value = next + '%';
        slider.setAttribute('aria-valuetext', percent.value);
        slider.style.setProperty('--filled', next / 35 * 100 + '%');
    }
    function commit() {
        const value = slider.valueAsNumber;
        if (value !== ThemeManager.panelTransparency())
            UiStateManager.save({ themeState: { ...ThemeManager.getSettings(), panelTransparency: value } });
    }
    slider.oninput = () => preview(slider.valueAsNumber);
    slider.onchange = commit;
    panel.syncGlass = () => preview();
    preview();
    function changeTone(tone, save = true) {
        const mobile = !panel.classList.contains('zero-pc');
        if (save)
            localStorage.setItem(mobile ? 'zero_mobile_skin' : 'zero_pc_skin', tone);
        glass.hidden = tone !== 'paper' && tone !== 'night';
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
            quick.querySelector('h3').after(mobileSkin);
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
