import { T as __xT } from "../../textTable.js?v=1.2.0";
import { UiStateManager } from "../../core/storage/settings.js?v=1.2.0";
import { WindowManager } from "../../shared/layout/window.js?v=1.2.0";
import { ThemeManager, BUILTIN_THEMES, applyScrollbarVisibility } from "../../shared/ui/theme-manager.js?v=1.2.0";
import { applyAvoidStatusbar, applyTabSettings, renderSettingsTab } from "./display.js?v=1.2.0";
export function resetPreferences(injectExtensionButton) {
    window.dispatchEvent(new Event("zero-preferences-reset"));
    UiStateManager.save({
        toastOnSnapshotSwitch: false, toastOnSnapshotOverwrite: false, toastOnPresetStitch: false, confirmOnSnapshot: false,
        enablePresetOpLog: true, compatBaibaiGroups: false, stitchGroupByPresetGroup: true, collapseTargetBOnStitch: false,
        autoMigrateBoundRegex: true, stitchRegexBadgeMode: 'bound_only', autoToggleBoundRegex: true, pcInstantInsert: true,
        searchBarAnimation: true, avoidStatusbar: true, migrateContentCompare: true, injectQrBarButton: true, injectExtensionMenu: true,
        showScrollbar: true, pcTabStyle: 'both', tabTitleStyle: 'both', tabBarPosition: 'top', mobileTabPosition: 'bottom',
        tabTitleSize: '15px', clickActiveTabToExit: null, snapshotWindowMode: 'fixed', snapshotModalStyle: 'center',
        snapshotModalAnimation: 'slide', enableBallAutoHide: true, enableSwipeGestures: true,
        swipeDownAction: 'close', snapshotModalScale: 80, decoupleJailbreak: false, windowState: null, showWinModeBtn: true, showWinMinimizeBtn: true
    });
    for (const key of ['contrast_similarity_enable', 'contrast_similarity_threshold', 'contrast_nav_top', 'contrast_nav_middle', 'contrast_nav_bottom', 'check_treat_uninit_as_problem', 'check_var_similarity_threshold'])
        localStorage.removeItem('zero_' + key);
    ThemeManager.saveSettings({ activeTheme: 'follow', bgOpacity: 1, panelTransparency: ThemeManager.panelTransparency(null), bgImageUrl: '', fontFamily: 'inherit', fontSize: '14px' });
    WindowManager.applyWindowMode();
    applyTabSettings();
    applyScrollbarVisibility(true);
    applyAvoidStatusbar();
    window.updateZeroQrBarButtonInjection?.();
    injectExtensionButton();
    renderSettingsTab();
}
export function bindPreferences(injectExtensionButton, signal) {
    const $settingsTab = $('#zero-tab-settings');
    $settingsTab.on('click', '#zero-settings-toast-toggle', function () {
        const $body = $('#zero-settings-toast-body');
        const $chevron = $(this).find('.zero-settings-chevron');
        $body.slideToggle(150, function () {
            if ($body.is(':visible')) {
                $body.css('display', 'flex');
                $chevron.addClass('expanded');
            }
            else {
                $chevron.removeClass('expanded');
            }
        });
    });
    $settingsTab.on('click', '#zero-settings-decouple-toggle', function () {
        const $body = $('#zero-settings-decouple-body');
        const $chevron = $(this).find('.zero-settings-chevron');
        $body.slideToggle(150, function () {
            if ($body.is(':visible')) {
                $body.css('display', 'flex');
                $chevron.addClass('expanded');
            }
            else {
                $chevron.removeClass('expanded');
            }
        });
    });
    $settingsTab.on('click', '#zero-settings-stitch-toggle', function () {
        const $body = $('#zero-settings-stitch-body');
        const $chevron = $(this).find('.zero-settings-chevron');
        $body.slideToggle(150, function () {
            if ($body.is(':visible')) {
                $body.css('display', 'flex');
                $chevron.addClass('expanded');
            }
            else {
                $chevron.removeClass('expanded');
            }
        });
    });
    $settingsTab.on('click', '#zero-settings-ui-toggle', function () {
        const $body = $('#zero-settings-ui-body');
        const $chevron = $(this).find('.zero-settings-chevron');
        $body.slideToggle(150, function () {
            if ($body.is(':visible')) {
                $body.css('display', 'flex');
                $chevron.addClass('expanded');
            }
            else {
                $chevron.removeClass('expanded');
            }
        });
    });
    $settingsTab.on('click', '#zero-settings-contrast-toggle', function () {
        const $body = $('#zero-settings-contrast-body');
        const $chevron = $(this).find('.zero-settings-chevron');
        $body.slideToggle(150, function () {
            if ($body.is(':visible')) {
                $body.css('display', 'flex');
                $chevron.addClass('expanded');
            }
            else {
                $chevron.removeClass('expanded');
            }
        });
    });
    $settingsTab.on('click', '#zero-settings-check-toggle', function () {
        const $body = $('#zero-settings-check-body');
        const $chevron = $(this).find('.zero-settings-chevron');
        $body.slideToggle(150, function () {
            if ($body.is(':visible')) {
                $body.css('display', 'flex');
                $chevron.addClass('expanded');
            }
            else {
                $chevron.removeClass('expanded');
            }
        });
    });
    $settingsTab.on('click', '#zero-settings-tutorial-toggle', function () {
        const $body = $('#zero-settings-tutorial-body');
        const $chevron = $(this).find('.zero-settings-chevron');
        $body.slideToggle(150, function () {
            if ($body.is(':visible')) {
                $body.css('display', 'flex');
                $chevron.addClass('expanded');
            }
            else {
                $chevron.removeClass('expanded');
            }
        });
    });
    $settingsTab.on('click', '#zero-settings-nav-status-toggle', function () {
        const $body = $('#zero-settings-nav-status-body');
        const $chevron = $(this).find('.zero-settings-chevron');
        $body.slideToggle(150, function () {
            if ($body.is(':visible')) {
                $body.css('display', 'flex');
                $chevron.addClass('expanded');
            }
            else {
                $chevron.removeClass('expanded');
            }
        });
    });
    $settingsTab.on('click', '#zero-settings-snapshot-modal-toggle', function () {
        const $body = $('#zero-settings-snapshot-modal-body');
        const $chevron = $(this).find('.zero-settings-chevron');
        $body.slideToggle(150, function () {
            if ($body.is(':visible')) {
                $body.css('display', 'flex');
                $chevron.addClass('expanded');
            }
            else {
                $chevron.removeClass('expanded');
            }
        });
    });
    $settingsTab.on('click', '#zero-settings-reload-toggle', function () {
        const $body = $('#zero-settings-reload-body');
        const $chevron = $(this).find('.zero-settings-chevron');
        $body.slideToggle(150, function () {
            if ($body.is(':visible')) {
                $body.css('display', 'flex');
                $chevron.addClass('expanded');
            }
            else {
                $chevron.removeClass('expanded');
            }
        });
    });
    $settingsTab.on('click', '#zero-trigger-hot-reload-btn', async function () {
        if (typeof window.Zero?.reload === 'function') {
            await window.Zero.reload();
        }
        else {
            toastr.error(__xT("iNL3K-dPesLdQ_I0"));
        }
    });
    $settingsTab.on('change', '#zero-setting-toast-switch', function () {
        const checked = $(this).is(':checked');
        UiStateManager.save({ toastOnSnapshotSwitch: checked });
        toastr.success(checked ? __xT("WFa1o34veG3J7iVA4vZZwtXv") : __xT("WFFnQW7YeG3J7iVA4vZZwtXv"));
    });
    $settingsTab.on('change', '#zero-setting-toast-overwrite', function () {
        const checked = $(this).is(':checked');
        UiStateManager.save({ toastOnSnapshotOverwrite: checked });
        toastr.success(checked ? __xT("WFa1o34veG3J7DsMhYjZwtXv") : __xT("WFFnQW7YeG3J7DsMhYjZwtXv"));
    });
    $settingsTab.on('change', '#zero-setting-toast-stitch', function () {
        const checked = $(this).is(':checked');
        UiStateManager.save({ toastOnPresetStitch: checked });
        toastr.success(checked ? __xT("WFa1o34vWmJ7rtXwGfzZwtXv") : __xT("WFFnQW7YWmJ7rtXwGfzZwtXv"));
    });
    $settingsTab.on('change', '#zero-setting-confirm-snapshot', function () {
        const checked = $(this).is(':checked');
        UiStateManager.save({ confirmOnSnapshot: checked });
        toastr.success(checked ? __xT("WFa1o34veG3J7D_xfCsyLJvx") : __xT("WFFnQW7YeG3J7D_xfCsyLJvx"));
    });
    $settingsTab.on('change', '#zero-setting-enable-op-log', function () {
        const checked = $(this).is(':checked');
        UiStateManager.save({ enablePresetOpLog: checked });
        $('#zero-main-log').prop('hidden', !checked);
        toastr.success(checked ? __xT("3OGp2rJ4MVGDhm7pxWp28-6913c-M0") : __xT("3OouezzxMVGDhm7pxWp28-6913c-M0"));
    });
    $settingsTab.on('change', '#zero-setting-ui-search-anim', function () {
        const checked = $(this).is(':checked');
        UiStateManager.save({ searchBarAnimation: checked });
        toastr.success(checked ? __xT("W7BkoseK-DD1--cOYTcX96n8RMA") : __xT("W7wFQ7BX-DD1--cOYTcX96n8RMA"));
    });
    $settingsTab.on('change', '#zero-setting-ui-avoid-statusbar', function () {
        const checked = $(this).is(':checked');
        UiStateManager.save({ avoidStatusbar: checked });
        applyAvoidStatusbar();
        toastr.success(checked ? __xT("6_ZYzAdvdkO50_R7S8ww5K") : __xT("6_PxGBRYdkO50_R7S8ww5K"));
    });
    $settingsTab.on('change', '#zero-setting-ui-tab-style', function () {
        const val = $(this).val();
        UiStateManager.save(this.closest('.zero-pc') ? { pcTabStyle: val } : { tabTitleStyle: val });
        applyTabSettings();
        toastr.success(__xT("H3F3axsIF0gycqkfoqvqzXiVdC9NXK"));
    });
    $settingsTab.on('change', '#zero-setting-ui-tab-pos', function () {
        const val = $(this).val();
        UiStateManager.save(this.closest('.zero-pc') ? { tabBarPosition: val } : { mobileTabPosition: val });
        applyTabSettings();
        $('#zero-setting-ui-active-exit').prop('checked', UiStateManager.get().clickActiveTabToExit ?? (val === 'bottom'));
        toastr.success(__xT("XaPb_qNA1PJXFe2NS_Ge9ymEA5A"));
    });
    $settingsTab.on('change', '#zero-setting-ui-active-exit', function () {
        const checked = $(this).is(':checked');
        UiStateManager.save({ clickActiveTabToExit: checked });
        applyTabSettings();
        toastr.success(checked ? __xT("xQdXTC-K1ITzZUAI2QSv7DYcfXQVD2VEe1bvv0") : __xT("xQrybFWX1ITzZUAI2QSv7DYcfXQVD2VEe1bvv0"));
    });
    $settingsTab.on('change', '#zero-setting-ui-snapshot-win-mode', function () {
        const val = $(this).val();
        UiStateManager.save({ snapshotWindowMode: val });
        toastr.success(__xT("sRsDfmVAgGSI3e4fHwbWBvVF"));
    });
    $settingsTab.on('change', '#zero-setting-ui-show-win-mode-btn', function () {
        const checked = $(this).is(':checked');
        const state = UiStateManager.get();
        const ws = state.windowState || {};
        ws.showWinModeBtn = checked;
        UiStateManager.save({ showWinModeBtn: checked, windowState: ws });
        WindowManager.applyWindowMode();
        toastr.success(checked ? __xT("3OGp2rJ4ONVMjXy9cfFoGji67qLjdz") : __xT("3OouezzxONVMjXy9cfFoGji67qLjdz"));
    });
    $settingsTab.on('change', '#zero-setting-ui-show-win-min-btn', function () {
        const checked = $(this).is(':checked');
        const state = UiStateManager.get();
        const ws = state.windowState || {};
        ws.showWinMinimizeBtn = checked;
        UiStateManager.save({ showWinMinimizeBtn: checked, windowState: ws });
        WindowManager.applyWindowMode();
        toastr.success(checked ? __xT("8gFPgc5rur3499IitlhwscfFc_P0Yv0ms21") : __xT("8ga5y2Sdur3499IitlhwscfFc_P0Yv0ms21"));
    });
    $settingsTab.on('change', '#zero-setting-ui-ball-autohide', function () {
        const checked = $(this).is(':checked');
        UiStateManager.save({ enableBallAutoHide: checked });
        import("../../shared/layout/floating-ball.js?v=1.2.0").then(m => m.FloatingBall.updateAutoHideState()).catch(() => { });
        toastr.success(checked ? __xT("W7BkoseKMDq0aaxd-EqBnf6ncgj") : __xT("W7wFQ7BXMDq0aaxd-EqBnf6ncgj"));
    });
    $settingsTab.on('change', '#zero-setting-ui-swipe-gestures', function () {
        const checked = $(this).is(':checked');
        UiStateManager.save({ enableSwipeGestures: checked });
        $('#zero-setting-ui-swipe-down-action-wrap').css('opacity', checked ? '1' : '0.5').find('#zero-setting-ui-swipe-down-action').prop('disabled', !checked);
        toastr.success(checked ? __xT("3OGp2rJ4ruYCo5ymSVQj8YYYKp2YrK") : __xT("3OouezzxruYCo5ymSVQj8YYYKp2YrK"));
    });
    $settingsTab.on('change', '#zero-setting-ui-swipe-down-action', function () {
        const val = $(this).val();
        UiStateManager.save({ swipeDownAction: val });
        toastr.success(__xT("uTWd8ofZFGyglu_4HwbWBvVF"));
    });
    $settingsTab.on('change', '#zero-setting-ui-modal-style', function () {
        const val = $(this).val();
        UiStateManager.save({ snapshotModalStyle: val });
        toastr.success(__xT("sRsDfpQg1QQD3G4fHwbWBvVF"));
    });
    $settingsTab.on('change', '#zero-setting-ui-modal-anim', function () {
        const val = $(this).val();
        UiStateManager.save({ snapshotModalAnimation: val });
        toastr.success(__xT("sRsDfpQg1QGACTk-HwbWBvVF"));
    });
    $settingsTab.on('change', '#zero-setting-compat-baibai-groups', function () {
        const checked = $(this).is(':checked');
        UiStateManager.save({ compatBaibaiGroups: checked });
        toastr.success(checked ? __xT("HJFBAhiQhjex0K9_7ruB-iKxTlkSGzff") : __xT("HJaD6xxzhjex0K9_7ruB-iKxTlkSGzff"));
    });
    $settingsTab.on('change', '#zero-setting-stitch-group-display', function () {
        const checked = $(this).is(':checked');
        UiStateManager.save({ stitchGroupByPresetGroup: checked });
        toastr.success(checked ? __xT("8gFPgc5r8P0Y0LHQwJC9cHoPNNyawfrED5j") : __xT("8ga5y2Sd8P0Y0LHQwJC9cHoPNNyawfrED5j"));
    });
    $settingsTab.on('change', '#zero-setting-stitch-collapse-b', function () {
        const checked = $(this).is(':checked');
        UiStateManager.save({ collapseTargetBOnStitch: checked });
        toastr.success(checked ? __xT("HJFBAhiQzwQI-vmc3KrxAdeJ1_ammvsJ") : __xT("HJaD6xxzzwQI-vmc3KrxAdeJ1_ammvsJ"));
    });
    $settingsTab.on('change', '#zero-setting-stitch-auto-migrate-regex', function () {
        const checked = $(this).is(':checked');
        UiStateManager.save({ autoMigrateBoundRegex: checked });
        toastr.success(checked ? __xT("xQdXTC-KJZT-7qQv8RmHJGfIY3jQbKV79GJfvz") : __xT("xQrybFWXJZT-7qQv8RmHJGfIY3jQbKV79GJfvz"));
    });
    $settingsTab.on('change', '#zero-setting-stitch-regex-badge-mode', function () {
        const val = $(this).val();
        UiStateManager.save({ stitchRegexBadgeMode: val });
        toastr.success(__xT("Re8Ngu0-iP9H87djy3DhxLr8JEHDH1pBTDsGnPGm"));
    });
    $settingsTab.on('change', '#zero-setting-stitch-auto-toggle-regex', function () {
        const checked = $(this).is(':checked');
        UiStateManager.save({ autoToggleBoundRegex: checked });
        toastr.success(checked ? __xT("CgmS2nvFLwhYLb-IEx7w3wtlaIyXWshSr5K89-Si0Vx") : __xT("CgsNeegaLwhYLb-IEx7w3wtlaIyXWshSr5K89-Si0Vx"));
    });
    $settingsTab.on('change', '#zero-setting-ui-tab-size', function () {
        const val = $(this).val();
        UiStateManager.save({ tabTitleSize: val });
        applyTabSettings();
        toastr.success(__xT("H3F3axsIF0gycqkfuf5qzgiVdC9NXK"));
    });
    $settingsTab.on('input', '#zero-setting-ui-modal-scale', function () {
        const val = $(this).val();
        $('#zero-setting-ui-modal-scale-val').text(`${val}%`);
    });
    $settingsTab.on('change', '#zero-setting-ui-modal-scale', function () {
        const val = parseInt($(this).val());
        UiStateManager.save({ snapshotModalScale: val });
        toastr.success(__xT("sRsDfpQg1QQN4ckIHwbWBvVF"));
    });
    $settingsTab.on('change', '#zero-setting-migrate-compare', function () {
        const checked = $(this).is(':checked');
        UiStateManager.save({ migrateContentCompare: checked });
        toastr.success(checked ? __xT("3OGp2rJ4MVGDhmgUOJrzGpmm5f8t70") : __xT("lbpEx1O-m4VowSkRShy4FTaTFyGiQ8wyWpoaTWrtO2ZIKSG-jcb"));
    });
    $settingsTab.on('change', '#zero-setting-ui-inject-qr', function () {
        const checked = $(this).is(':checked');
        UiStateManager.save({ injectQrBarButton: checked });
        if (typeof window.updateZeroQrBarButtonInjection === 'function') {
            window.updateZeroQrBarButtonInjection();
        }
        toastr.success(checked ? __xT("xQdXTC-KAJCv6fcIHQRrQRkGoTefM_5m4-Npv0") : __xT("xQrybFWXAJCv6fcIHQRrQRkGoTefM_5m4-Npv0"));
    });
    $settingsTab.on('change', '#zero-setting-ui-inject-extmenu', function () {
        const checked = $(this).is(':checked');
        UiStateManager.save({ injectExtensionMenu: checked });
        injectExtensionButton();
        toastr.success(checked ? __xT("HJFBAhiQ7a7KHRauw-dGu59fGktn1ovf") : __xT("HJaD6xxz7a7KHRauw-dGu59fGktn1ovf"));
    });
    $settingsTab.on('change', '#zero-setting-ui-show-scrollbar', function () {
        const checked = $(this).is(':checked');
        UiStateManager.save({ showScrollbar: checked });
        applyScrollbarVisibility(checked);
        toastr.success(checked ? __xT("W7BkoseKTCU1fC1a3ap0p8lERnh") : __xT("6_U9tC59g9RSaiN8nP26d2"));
    });
    $settingsTab.on('click', '.zero-settings-option-card', function () {
        const val = $(this).data('val') === true;
        $(`input[name="zero-setting-decouple"][value="${val}"]`).prop('checked', true);
        $('.zero-settings-option-card').removeClass('active');
        $(this).addClass('active');
        const currentVal = UiStateManager.get().decoupleJailbreak === true;
        if (currentVal !== val) {
            UiStateManager.save({ decoupleJailbreak: val });
            toastr.success(val ? __xT("sRsDfEO0Ogkvizkj0AFdBmQS") : __xT("7gq7YA-Fml0IoPkQlv_YquY02VrNXK"));
        }
    });
    $settingsTab.on('click', '#zero-settings-theme-toggle', function () {
        const $body = $('#zero-settings-theme-body');
        const $chevron = $(this).find('.zero-settings-chevron');
        $body.slideToggle(150, function () {
            if ($body.is(':visible')) {
                $body.css('display', 'flex');
                $chevron.addClass('expanded');
            }
            else {
                $chevron.removeClass('expanded');
            }
        });
    });
    $settingsTab.on('click', '#zero-settings-desktop-win-toggle', function () {
        const $body = $('#zero-settings-desktop-win-body');
        const $chevron = $(this).find('.zero-settings-chevron');
        $body.slideToggle(150, function () {
            if ($body.is(':visible')) {
                $body.css('display', 'flex');
                $chevron.addClass('expanded');
            }
            else {
                $chevron.removeClass('expanded');
            }
        });
    });
    $settingsTab.on('change', '#zero-setting-theme-select', function () {
        const val = $(this).val();
        ThemeManager.saveSettings({ activeTheme: val });
        renderSettingsTab();
        toastr.success(__xT("WFa9QzdPloihB676Pb4pB_49"));
    });
    const updateCustomPaletteFromInputs = () => {
        const colors = {
            accent: $('#zero-color-accent').val(),
            bg: $('#zero-color-bg').val(),
            cardBg: $('#zero-color-cardBg').val(),
            text: $('#zero-color-text').val(),
            muted: $('#zero-color-muted').val(),
            border: $('#zero-color-border').val(),
        };
        const settings = ThemeManager.getSettings();
        if (settings.activeTheme && !BUILTIN_THEMES[settings.activeTheme] && settings.customThemes?.[settings.activeTheme]) {
            settings.customThemes[settings.activeTheme].colors = { ...settings.customThemes[settings.activeTheme].colors, ...colors };
            ThemeManager.saveSettings({ customThemes: settings.customThemes });
        }
        else {
            ThemeManager.saveSettings({ customPalette: { ...settings.customPalette, ...colors } });
        }
    };
    $settingsTab
        .on('input change', '#zero-color-accent, #zero-color-bg, #zero-color-cardBg, #zero-color-text, #zero-color-muted, #zero-color-border', function () {
        updateCustomPaletteFromInputs();
    });
    $settingsTab.on('click', '#zero-save-custom-theme-btn', function () {
        const colors = {
            accent: $('#zero-color-accent').val(),
            bg: $('#zero-color-bg').val(),
            cardBg: $('#zero-color-cardBg').val(),
            text: $('#zero-color-text').val(),
            muted: $('#zero-color-muted').val(),
            border: $('#zero-color-border').val(),
        };
        const name = prompt(__xT("1Nr9009AYWBjo1hrP-OUJYx1_k5lV_3T"), __xT("7wvGyKsZEQF5FVb8") + (Object.keys(ThemeManager.getSettings().customThemes || {}).length + 1));
        if (name && name.trim()) {
            const newTheme = ThemeManager.saveCustomTheme(name.trim(), colors);
            renderSettingsTab();
            toastr.success(`${__xT("3OzBbYlNbpT_nlXzi3z18E9cN-PvAz")}${newTheme.name}${__xT("ar3")}`);
        }
    });
    $settingsTab.on('click', '#zero-delete-custom-theme-btn', function () {
        const settings = ThemeManager.getSettings();
        const activeId = settings.activeTheme;
        if (activeId && !BUILTIN_THEMES[activeId]) {
            const themeConfig = ThemeManager.getThemeConfig(activeId);
            if (confirm(`${__xT("we262u_OQnk6zkRpl6wFV786JDeqLshhNqr")}${themeConfig.name}${__xT("MS4uoNBx")}`)) {
                ThemeManager.deleteCustomTheme(activeId);
                renderSettingsTab();
                toastr.success(__xT("W7BSQvc78pIAEi0ldYVecNJVE50"));
            }
        }
    });
    let opacitySaveTimer = null;
    const cancelOpacitySave = () => clearTimeout(opacitySaveTimer);
    window.addEventListener('zero-preferences-reset', cancelOpacitySave, { signal });
    signal.addEventListener('abort', cancelOpacitySave, { once: true });
    $settingsTab.on('input', '#zero-setting-theme-opacity', function () {
        const val = parseInt($(this).val());
        $('#zero-setting-theme-opacity-val').text(`${val}%`);
        if (opacitySaveTimer)
            clearTimeout(opacitySaveTimer);
        opacitySaveTimer = setTimeout(() => {
            ThemeManager.saveSettings({ bgOpacity: val / 100 });
        }, 100);
    });
    $settingsTab.on('change', '#zero-setting-theme-bgurl', function () {
        const url = $(this).val().trim();
        ThemeManager.saveSettings({ bgImageUrl: url });
        toastr.success(url ? __xT("uI3kHarrencOhrH3NYB") : __xT("uIlhmEmMencOhrH3NYB"));
    });
    $settingsTab.on('click', '#zero-clear-theme-bgurl-btn', function () {
        $('#zero-setting-theme-bgurl').val('');
        ThemeManager.saveSettings({ bgImageUrl: '' });
        toastr.success(__xT("uIlhmEmMencOhrH3NYB"));
    });
    $settingsTab.on('change', '#zero-setting-theme-font-select', function () {
        const val = $(this).val();
        if (val === 'custom') {
            $('#zero-theme-custom-font-input-box').slideDown(150);
        }
        else {
            $('#zero-theme-custom-font-input-box').slideUp(150);
            ThemeManager.saveSettings({ fontFamily: val });
            toastr.success(__xT("uI3kHarrj5KghF44iBZ"));
        }
    });
    $settingsTab.on('change', '#zero-setting-theme-custom-font', function () {
        const fontInput = $(this).val().trim();
        if (fontInput) {
            ThemeManager.saveSettings({ fontFamily: fontInput });
            toastr.success(__xT("SRYMbrxlXt8oaUZZNIwWQtRMqpA3J-LWt3iLEGje9r0ms7g7"));
        }
    });
    $settingsTab.on('input', '#zero-setting-theme-fontsize', function () {
        const val = parseInt($(this).val());
        $('#zero-setting-theme-fontsize-val').text(`${val}px`);
        document.getElementById('zero-preset-manager-panel')?.syncQuickSize?.();
        ThemeManager.saveSettings({ fontSize: `${val}px` });
    });
    const handleModeSwitch = (mode) => {
        WindowManager.saveSettings({ mode });
        const modeNames = { fullscreen: __xT("Y61t3lHL8w1"), floating: __xT("w5oiQRZwJg9f-gQBAwZ"), docked_right: __xT("3hysTXvoOXLHc94X"), docked_left: __xT("XbCsTXvoOXLHc94X") };
        toastr.success(`${__xT("tcadNTa9MS2BQ0")}${modeNames[mode] || mode}`);
        $('#zero-setting-window-mode-select').val(mode);
    };
    $('body').off('click', '#zero-window-mode-btn').on('click', '#zero-window-mode-btn', function () {
        const settings = WindowManager.getSettings();
        const modes = ['fullscreen', 'floating', 'docked_right', 'docked_left'];
        const currentIdx = modes.indexOf(settings.mode || 'fullscreen');
        const nextMode = modes[(currentIdx + 1) % modes.length];
        handleModeSwitch(nextMode);
    });
    $settingsTab.on('change', '#zero-setting-window-mode-select', function () {
        handleModeSwitch($(this).val());
    });
    $settingsTab.on('change', '#zero-setting-win-show-reset-btn', function () {
        WindowManager.saveSettings({ showWinResetBtn: $(this).is(':checked') });
    });
    $settingsTab.on('change', '#zero-setting-win-show-history-btn', function () {
        WindowManager.saveSettings({ showHistoryBtns: $(this).is(':checked') });
    });
    $('body').off('click', '#zero-window-reset-btn, #zero-setting-reset-win-btn').on('click', '#zero-window-reset-btn, #zero-setting-reset-win-btn', function () {
        WindowManager.resetPosition();
        $('#zero-setting-window-mode-select').val('floating');
        toastr.success(__xT("3OzWijnt_F2JICEYZBaYjUevUV7UU0"));
    });
    $('body').off('click', '#zero-window-minimize-btn').on('click', '#zero-window-minimize-btn', function () {
        WindowManager.minimize();
    });
    $settingsTab.on('change', '#zero-setting-contrast-similarity-enable', function () {
        const checked = $(this).is(':checked');
        localStorage.setItem('zero_contrast_similarity_enable', checked.toString());
    });
    $settingsTab.on('input change', '#zero-setting-contrast-similarity-threshold', function (e) {
        const rawVal = $(this).val();
        if (e.type === 'change' || (rawVal !== '' && !isNaN(parseInt(rawVal)))) {
            let val = parseInt(rawVal);
            if (isNaN(val) || val < 1)
                val = 1;
            if (val > 100)
                val = 100;
            if (e.type === 'change') {
                $(this).val(val);
            }
            localStorage.setItem('zero_contrast_similarity_threshold', val.toString());
        }
    });
    $settingsTab.on('change', '#zero-setting-contrast-nav-top', function () {
        const checked = $(this).is(':checked');
        localStorage.setItem('zero_contrast_nav_top', checked.toString());
    });
    $settingsTab.on('change', '#zero-setting-contrast-nav-middle', function () {
        const checked = $(this).is(':checked');
        localStorage.setItem('zero_contrast_nav_middle', checked.toString());
    });
    $settingsTab.on('change', '#zero-setting-contrast-nav-bottom', function () {
        const checked = $(this).is(':checked');
        localStorage.setItem('zero_contrast_nav_bottom', checked.toString());
    });
    $settingsTab.on('change', '#zero-setting-check-treat-uninit-as-problem', function () {
        const checked = $(this).is(':checked');
        localStorage.setItem('zero_check_treat_uninit_as_problem', checked.toString());
    });
    $settingsTab.on('input change', '#zero-setting-check-var-similarity-threshold', function (e) {
        const rawVal = $(this).val();
        if (e.type === 'change' || (rawVal !== '' && !isNaN(parseFloat(rawVal)))) {
            let val = parseFloat(rawVal);
            if (isNaN(val))
                val = 0.5;
            val = Math.max(0.1, Math.min(1.0, val));
            if (e.type === 'change') {
                $(this).val(val);
            }
            localStorage.setItem('zero_check_var_similarity_threshold', val.toString());
        }
    });
}
