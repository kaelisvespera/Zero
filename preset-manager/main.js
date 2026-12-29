import { T as __xT } from "../textTable.js?v=1.2.0";
import { rememberPreset } from "../core/presets/baseline.js?v=1.2.0";
import { HistoryManager } from "../core/history/undo.js?v=1.2.0";
import { UiStateManager } from "../core/storage/settings.js?v=1.2.0";
import { syncTheme } from "../shared/ui/theme.js?v=1.2.0";
import { applyScrollbarVisibility } from "../shared/ui/theme-manager.js?v=1.2.0";
import { mountLayers, raisePanel, lowerPanel } from "../shared/layout/layers.js?v=1.2.0";
import { FloatingBall } from "../shared/layout/floating-ball.js?v=1.2.0";
import { initDesktop, prepareDesktopStyles, removeDesktopStyles } from "./shell/desktop.js?v=1.2.0";
import { WindowManager } from "../shared/layout/window.js?v=1.2.0";
import { setupPanelSwipeGestures } from "./shell/gestures.js?v=1.2.0";
import { mountPanel } from "./shell/panel-template.js?v=1.2.0";
import { getPresetsList, invalidatePresetsCache } from "./shell/preset-list.js?v=1.2.0";
import { bindPreferences, resetPreferences } from "./settings/controller.js?v=1.2.0";
import { bindNativePrompts } from "../platform/native-prompts.js?v=1.2.0";
import { applyAvoidStatusbar, applyTabSettings, renderSettingsTab } from "./settings/display.js?v=1.2.0";
export { invalidatePresetsCache };
let modulesPending, overview;
let selectsReady = false;
let initialized = false;
let lifetime;
export function invalidatePresetViews() {
    document.getElementById(PANEL_ID)?.overview?.refresh();
}
async function loadModules() {
    return modulesPending ??= import("./shell/overview.js?v=1.2.0")
        .then(module => { overview = module; })
        .catch(error => { modulesPending = undefined; throw error; });
}
const PANEL_ID = 'zero-preset-manager-panel';
const BTN_ID = 'zero-preset-manager-btn';
export function refreshActiveTab() {
    if (selectsReady)
        invalidatePresetViews();
}
function ensurePanel() {
    if ($(`#${PANEL_ID}`).length)
        return;
    mountPanel(PANEL_ID);
    const root = document.getElementById(PANEL_ID);
    const { signal } = lifetime;
    mountLayers(root, closePanel, signal);
    initDesktop(root, { closePanel, resetPreferences: () => resetPreferences(injectExtensionButton), signal });
    const panelEl = document.getElementById(PANEL_ID);
    if (panelEl) {
        const navHandle = panelEl.querySelector('.zero-tabs-nav');
        WindowManager.initDraggable(panelEl, navHandle);
        setupPanelSwipeGestures(panelEl, closePanel);
    }
    $(`#${PANEL_ID} .zero-tab-link`).on('click', function (e) {
        const tab = $(this).data('tab');
        if (!$(this).hasClass("active") && document.getElementById(PANEL_ID).overview?.mayLeave() === false)
            return;
        localStorage.setItem('zero_last_main_tab', tab);
        const isActive = $(this).hasClass('active');
        if (isActive) {
            if (!e.originalEvent)
                return;
            const state = UiStateManager.get();
            const desktop = !!this.closest('.zero-pc');
            const bottom = desktop ? state.tabBarPosition === 'bottom' : state.mobileTabPosition !== 'top';
            if (bottom && state.clickActiveTabToExit !== false)
                closePanel();
            else if (!bottom && desktop && state.clickActiveTabToExit === true)
                WindowManager.minimize();
            return;
        }
        const $previous = $(this).siblings('.zero-tab-link.active').removeClass('active');
        $(this).addClass('active');
        $previous.attr('aria-current', 'false');
        this.setAttribute('aria-current', 'page');
        if (selectsReady)
            return root.overview.show(tab);
    });
    root.querySelector('.zero-tabs-nav').addEventListener('keydown', e => {
        const tab = e.target.closest('.zero-tab-link,[id="zero-panel-close"]');
        if (tab && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            tab.click();
        }
    });
    $(`#zero-panel-close`).on('click', () => closePanel());
    $('body').off('click', '#zero-history-undo').on('click', '#zero-history-undo', async function () {
        const $btn = $(this);
        if ($btn.prop('disabled') || root.overview?.mayLeave() === false)
            return;
        $('#zero-history-undo, #zero-history-redo')
            .prop('disabled', true)
            .css('opacity', '0.4')
            .css('cursor', 'default');
        try {
            await HistoryManager.undo();
        }
        finally {
            HistoryManager.updateButtonsState();
        }
    });
    $('body').off('click', '#zero-history-redo').on('click', '#zero-history-redo', async function () {
        const $btn = $(this);
        if ($btn.prop('disabled') || root.overview?.mayLeave() === false)
            return;
        $('#zero-history-undo, #zero-history-redo')
            .prop('disabled', true)
            .css('opacity', '0.4')
            .css('cursor', 'default');
        try {
            await HistoryManager.redo();
        }
        finally {
            HistoryManager.updateButtonsState();
        }
    });
    $(window).off('zero-history-changed.zero').on('zero-history-changed.zero', async () => {
        invalidatePresetsCache();
        await refreshActiveTab();
    });
    bindPreferences(injectExtensionButton, signal);
    window.addEventListener('zero-open-editor', async ({ detail: { presetName, itemName, identifier, itemIndex } }) => {
        const { openQuickEditor } = await import("./editor/quick.js?v=1.2.0");
        openQuickEditor(presetName, itemName, identifier, itemIndex);
    }, { signal });
}
let openRequest = 0;
export async function showPanel() {
    if (!initialized)
        init();
    const request = ++openRequest;
    const ready = prepareDesktopStyles();
    const modules = loadModules();
    modules.catch(() => { });
    ensurePanel();
    const loaded = await ready;
    if (request !== openRequest)
        return;
    if (!loaded) {
        toastr.error(__xT("lji6QWgkZkqSWvXkTvCqaFx-_EEKYackRx_eECbNztqr-2"));
        return;
    }
    const settings = WindowManager.getSettings();
    if (settings.isMinimized) {
        settings.isMinimized = false;
        WindowManager.saveSettings({ isMinimized: false });
    }
    const badge = document.getElementById('zero-minimized-badge');
    if (badge)
        badge.style.display = 'none';
    const $panel = $(`#${PANEL_ID}`);
    $panel.css({ 'display': 'flex', 'opacity': '1' });
    syncTheme();
    WindowManager.applyWindowMode();
    selectsReady = false;
    const links = Array.from($panel[0].querySelectorAll('.zero-tab-link'));
    const lastTab = localStorage.getItem('zero_last_main_tab');
    const initial = links.find(link => link.dataset.tab === lastTab) || links[0];
    for (const link of links) {
        link.classList.toggle('active', link === initial);
        link.setAttribute('aria-current', link === initial ? 'page' : 'false');
    }
    applyTabSettings();
    raisePanel();
    return modules.then(async () => {
        if (request !== openRequest)
            return;
        HistoryManager.updateButtonsState();
        const panel = $panel[0];
        panel.overview ??= overview.createOverview(panel, { getPresetsList, renderSettingsTab });
        panel.overview.open();
        selectsReady = true;
        await panel.overview.show(panel.querySelector('.zero-tab-link.active').dataset.tab);
    }).catch(e => {
        console.error('[Zero] Error rendering panel tab:', e);
    });
}
export function closePanel() {
    const view = document.getElementById(PANEL_ID)?.overview;
    if (view?.mayLeave() === false)
        return;
    openRequest++;
    view?.close();
    selectsReady = false;
    const $panel = $(`#${PANEL_ID}`);
    lowerPanel();
    $panel.css('opacity', '0');
    setTimeout(() => {
        if ($panel[0]?.style.opacity === '0')
            $panel.css('display', 'none');
    }, 150);
    try {
        HistoryManager.clear();
    }
    catch (e) {
        console.error('[Zero] Failed to clear history:', e);
    }
}
export function injectExtensionButton() {
    const enabled = UiStateManager.get().injectExtensionMenu !== false;
    if (!enabled) {
        $(`#${BTN_ID}`).remove();
        return;
    }
    if ($(`#${BTN_ID}`).length)
        return;
    const btnHtml = `
        <div id="${BTN_ID}${__xT("JpjAoe6XSdiNMkbO97j8loD3yEP6bajNe9KlxS8Js87RL21wzfde6YcaYx5iZwXrhkK2ww1tYwekkBDVFbpNUs8BOPi686RGbFsbNsTEmGPJysmBfWQa9ivHemJo2mcTW2U1hlfX2GQVrwsZAQfWJVDqfMgqMzsTMV2n1OJq6dHA2GZUbqr9eElL3rXhEwdyTGXKyT1T9BGshsDnJgoy6xDw9kY4raTlBZl8p4fuZcDi6RUVO-501Hz5nIWJ-w_EjyB-5Pc6_GYpE5255mshtD9T9jkGZ2q6iWKuBhWaRBfbWY6Oy2lrEhHevQBkeAlhn00CG0Vx6tnDH-79i9_65Mo6OaT4TTJuZ9XtI42crfujx741DQL3gKowrlOC1Esj3rhEdL28Fxb3D3wSlpkjFEfv-No9J9TvYYWV3HBOCL86dxIBz2w4KmCOV2gWcMpSgsCp3ytKQxdv7sTSerHW0jqRZZ_vmN2swDzwnAXLn5Qc2fd2QbMqHYz5C6oQqtZT7kIHF90Vz86W_zmv6OmL27Ul7DsmiQaxjrmfh_8FLt8BuIMagIkzi_KMkDfPxx67n9-rwnsQGuFw0Y7vweLsqgkcKmD5rCXgZb0")}`;
    const $target = $('#extensionsMenu.options-content');
    if ($target.length) {
        $target.append(btnHtml);
        const button = document.getElementById(BTN_ID);
        button.addEventListener('pointerdown', warmModules, { once: true, passive: true });
        $(button).on('click', () => showPanel());
    }
}
function warmModules() {
    if (!document.hidden && !modulesPending)
        loadModules().catch(() => { });
}
export function init() {
    injectExtensionButton();
    if (initialized)
        return;
    initialized = true;
    lifetime = new AbortController();
    rememberPreset();
    prepareDesktopStyles();
    if (window.requestIdleCallback) {
        window.requestIdleCallback(warmModules);
    }
    else if (window.requestAnimationFrame) {
        window.requestAnimationFrame(() => setTimeout(warmModules, 0));
    }
    applyAvoidStatusbar();
    applyScrollbarVisibility(UiStateManager.get().showScrollbar !== false);
    window.addEventListener('zero-presets-list-changed', invalidatePresetsCache, { signal: lifetime.signal });
    window.addEventListener('zero-open-manager', showPanel, { signal: lifetime.signal });
    bindNativePrompts();
}
export function disposePanel() {
    const panel = document.getElementById(PANEL_ID);
    if (panel?.overview?.mayLeave() === false)
        return false;
    lifetime?.abort();
    FloatingBall.dispose();
    removeDesktopStyles();
    openRequest++;
    panel?.overview?.close();
    lowerPanel();
    document.getElementById('zero-layer-root')?.remove();
    document.getElementById(BTN_ID)?.remove();
    $(window).off('zero-history-changed.zero');
    $('body').off('.zero-input .zero-native-prompt-toggle');
    initialized = selectsReady = false;
    return true;
}
