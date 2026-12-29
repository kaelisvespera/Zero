import { T as __xT } from "../../textTable.js?v=1.2.0";
import { UiStateManager } from "../../core/storage/settings.js?v=1.2.0";
import { WindowManager } from "../../shared/layout/window.js?v=1.2.0";
import { ThemeManager, BUILTIN_THEMES } from "../../shared/ui/theme-manager.js?v=1.2.0";
const PANEL_ID = 'zero-preset-manager-panel';
export function applyAvoidStatusbar() {
    try {
        const avoid = UiStateManager.get().avoidStatusbar !== false;
        if (avoid) {
            $('body').addClass('zero-avoid-statusbar');
        }
        else {
            $('body').removeClass('zero-avoid-statusbar');
        }
    }
    catch (e) {
        console.error('[Zero] Failed to apply statusbar avoidance:', e);
    }
}
export function renderSettingsTab() {
    const panel = document.getElementById('zero-tab-settings');
    if (panel && !panel.querySelector('.zero-update-notes')) {
        panel.insertAdjacentHTML("beforeend", __xT("lPNs123EIO9KwDX-YaGrBAWTYMz-0rF2PRU8s6Wrt4ipKkgsW27ucu8bCUXsUrepRrMtPGbhh2XG6Lt3LfdNPC6TU3BaMoi9ylcFxtFpJQr_IAX-yF6m5C42hwM0voTgzlF-GEhLwsCnoNp91x_LYFYbJHNECoJr-a_lksSUMC16afE7LGFePA3r3U9ilkJnYWBliyuhi3aMu8lL61Kw6JekSN0wioxt8BxLZvgLaMnws-nj0RxZKdiQmpMB2K8OiLGypNrf8fAtpkbC2b2-JYDA7yl6SnPMaAG3JlAYCowkhl7Rdsbgy0NtMsU4pZXrzbv3kVl_c3HeKd28iyRx-yrIxT472TAP80-n4dnZqF_Zc7KmQTUTJWOu1Ronbm_jilMWHxV4-ZgnfsSK6zQMON-d88jCuKmaIrPhwy2H0pEXfyUH_NXqS-KKQ84p2KZAcmHEdkbtCyqdm0jA-7CGkvP8bI_Fnq8Wjh8hW4W0nxDjdEl5Z0w8N_GEvLvOFW2VcIoEO4E8YVDyY8J1thD9DVB6UoMffBPyJTOB_enlRZQMm9osa7ydRxpU86xyvG08BZRUykK-cmIt-fXqeKqc9NEQeBfzLU2ZkL0gNBQPgp35QdQcvw5chUSA82RMiTIw-J37d3veLbBKTbssp6wvgL2qvZq2lhEkibsAuYkRfBk_tOBe3n-dp8KI9av9O6V0Bb-6WsyDrgV1SYhzShJkDJ8NTJFahO5l54J3QjF4bSlwoai7f3RGm3PfvSixeS0jiqF4UlpjdVW-0mfm1VQhl9zAz73zf4uZIm89BkU7dT217c9svXOc7gmjoUklB-bBxM-prDOsXYD28VVpLIT9C_k-essGewGh1eP_7pqM83dnpulq-tfvEu7M7R4vrskv1uizi4D-MS4hlRtSIQffrMmTC3TplZml9dkpMq0T16gXZcf4a6bNOluKgC_KAqgr5Bk9ARQaAFa2Jf72n6Y3QoMlNSDDzEodp5HiRJSYhqhOx3Ifh8iHlYfj9O7sMjIuXxnXj-bjrl9GT-TEKTQgcv9AIbIr6XtZjBI0Wd6hnHO1mWCVS1lL4IHNTW8cIJKp_ImBVKwJjKvhdms59j5Ma-P_JFsnw5Df0TS-huqhx_KBIMwecm5JODOAGcZYQQvfvIIqnHtvWj8_5LYmM1Rkgg2k1bXm72H4A_S1RXfwFxCHljhmhi8MPQ5PsF-kEqSHxHDzUKCZHipckWWttpvo8LzW2aU4gZ32hTe32cs3udWg8EsAbD3NxpNEuWlyMjluAxM0k_AkeFAvW0xikxYkrfMZEYDVaD3Q6RbHZBm-LRacA-kGN57JuzfLafo46eCC4OTT6E5HKNyU-jrrTMNt7E4S_grnEpI9sCjJvXAW5bos0TP1jsxrdQbbXM5UKtkO6yO0EPae4WwRz4GhQ-91ybQsvMcvXG5qMIobEaA_q-_x4Lpo1V8AkdWDVqyt34m89HYKsR4ZufxUAguo_NZYLpvpDOn1oKy8Ket-WY2T1NG1Z0I1Fcv3y6YPASmF-rFmkieBvozABzkDVmAQuNLbOKIxbpJZPvlAyFqR1cGpcrHGL0nKcA9HBFf7bBCrgMnge7pmEjqSV1iRwkGC-ecuCQN-VWb--LeJ-p9xJVJfCXBdpUG4iQ98Wp1GcK0j90jKMhw79hgLGW1dei8h42eg8JEY-jhC3YVsYBQSFp6YXuIjF_Tl_UT1gA_dVblJ_w62iHV6OCJSojPTMnEC15ButnmuhZY5xFgnGwxzXu2g_KtBuLBr3xiyAorR77n-gENiM4WHiexmKsJpYXMgyOKLQbcZ_2RAG9tIDeMNixCJh30dSqWDAIa_Z4ViDCEmAfVDHnqzwm1PwfuQLfeyiufleaIzs_LDCsfQffJUGAsn1NaWSSl8EVyl2PFBWQmPjskYelJARo-H5sV8ZQoGifOVhqCOQ4MUqs-ZIBpRQ96v-9YsKk6Oi43HJ1IMOH4rdPiZdkc2rUQFj7EdsPStg-hYSgPJ8AtDBQFSuGEp_1DakHw4eXl-QDlhu26ktX-kM-VUmVyw_Zy75BOTeEa0NxT7_KCXiglgUKYqUFvbi1TnVhnRRfOddRUgicSxBjyiXTsgUuZXJWtROJeq0ym3-89tZ2Zr78IfEQ7qET_QTLDBRA_soUbcPgJPAs3vpobHMPxqHT9TG7mT-YId7fSjX_bM1voMjNesoREw2_LN1srkfVquP8EXKAy4K4PB8294sgkxYZMGp2lBpAmZw0AJEQuIYWKRZx4kriwC30l5Sr3xRVopP6bawlnqNwULU0moMUAn7Xe3toxgVNehn7NaufL6nd_RoI2slWPoLABNZiMzE4d0ZfBvK0eIxbyZhEGSYhccN4v8pi9dchY5CuTQQ5EFmpz8rDLfB5qivarz5zYZMM9GgRxHemoPUTf5ldC61upON_Jmkc1MVdiBjN9mp2KfBVoimzjxEAppX8TyKeVvVJ1xWUX7GeNTTNBwcLSCo_Nw-dFCb99y-EbG_NvkGv4lGQTpnTBCl2z1HYAyUEIEb2W-ZZ0N9vloDghUyTC_ix7IgIZS8IbjTRcsNTufluNHyod6CAKwCOhZWe1utW26BTpdQjSsifhiWR8bz3-80_0bHKji_T3GY2nIEmqhRsd84oghyBkdbv7By6naduQBY_dbKzSBcjj4qkvEFbH6ULuBuXNx_c_u8xophSLdS82n96fkMxBjvxkXPM5YT-KIUz1f1KBQLDkrgGFN7JmNGElF3Wd0FJWsvM2pIltXKah0G9uhQ8L-sk2SApAEEq4h4SNlA3LQ3CclH2GcvEsDyOyROORX4QuVWU4iunpSfSmznCHuxHndYhfMHgZhJTBLcsAjAZDMko5R8g8WGlyhDWTePO4YKCsYrFaXmoYMWjqZSv4XwfPKFkwLm9oundVOPi8CwT8N7Qq1jlm2GE6GMm02_JnLYJzpmbTZcX8oDQx7B7v2gS8BepmR8chyDhY6hRjIa7nx5bXUQEee_J8IHE0bRblJVn0w9EuEUh0TnGh0SY3zzhUlUzmnHk6cddomiGeJhg8Y89zRWLt3LmVnYh0T_7f3ktGfGG8FX7mnDt9sGtB80J2R6QKzjZNsQn3FLxhIVmDarjoqhjY2ppaALkkCQ79eYaSd0jTkjPhIRsbFPz"));
    }
    const isDecouple = UiStateManager.get().decoupleJailbreak === true;
    $(`input[name="zero-setting-decouple"][value="${isDecouple}"]`).prop('checked', true);
    $('.zero-settings-option-card').removeClass('active');
    $(`.zero-settings-option-card[data-val="${isDecouple}"]`).addClass('active');
    const state = UiStateManager.get();
    $('#zero-setting-toast-switch').prop('checked', state.toastOnSnapshotSwitch === true);
    $('#zero-setting-toast-overwrite').prop('checked', state.toastOnSnapshotOverwrite === true);
    $('#zero-setting-toast-stitch').prop('checked', state.toastOnPresetStitch === true);
    $('#zero-setting-confirm-snapshot').prop('checked', state.confirmOnSnapshot === true);
    $('#zero-setting-enable-op-log').prop('checked', state.enablePresetOpLog !== false);
    $('#zero-setting-compat-baibai-groups').prop('checked', state.compatBaibaiGroups === true);
    $('#zero-setting-stitch-group-display').prop('checked', state.stitchGroupByPresetGroup !== false);
    $('#zero-setting-stitch-collapse-b').prop('checked', state.collapseTargetBOnStitch === true);
    $('#zero-setting-stitch-auto-migrate-regex').prop('checked', state.autoMigrateBoundRegex !== false);
    $('#zero-setting-stitch-regex-badge-mode').val(state.stitchRegexBadgeMode || 'bound_only');
    $('#zero-setting-stitch-auto-toggle-regex').prop('checked', state.autoToggleBoundRegex !== false);
    $('#zero-setting-ui-search-anim').prop('checked', state.searchBarAnimation !== false);
    $('#zero-setting-ui-avoid-statusbar').prop('checked', state.avoidStatusbar !== false);
    $('#zero-setting-migrate-compare').prop('checked', state.migrateContentCompare !== false);
    $('#zero-setting-ui-inject-qr').prop('checked', state.injectQrBarButton !== false);
    $('#zero-setting-ui-inject-extmenu').prop('checked', state.injectExtensionMenu !== false);
    $('#zero-setting-ui-show-scrollbar').prop('checked', state.showScrollbar !== false);
    $('#zero-setting-ui-tab-style').val(panel?.closest('.zero-pc') ? state.pcTabStyle || 'both' : state.tabTitleStyle || 'both');
    $('#zero-setting-ui-tab-pos').val(panel?.closest('.zero-pc') ? state.tabBarPosition || 'top' : state.mobileTabPosition || 'bottom');
    $('#zero-setting-ui-tab-size').val(state.tabTitleSize || '15px');
    $('#zero-setting-ui-active-exit').prop('checked', state.clickActiveTabToExit ?? ($('#zero-setting-ui-tab-pos').val() === 'bottom'));
    $('#zero-setting-ui-snapshot-win-mode').val(state.snapshotWindowMode || 'fixed');
    $('#zero-setting-ui-modal-style').val(state.snapshotModalStyle || 'center');
    $('#zero-setting-ui-modal-anim').val(state.snapshotModalAnimation || 'slide');
    const windowState = state.windowState || {};
    $('#zero-setting-ui-show-win-mode-btn').prop('checked', windowState.showWinModeBtn !== false && state.showWinModeBtn !== false);
    $('#zero-setting-ui-show-win-min-btn').prop('checked', windowState.showWinMinimizeBtn !== false && state.showWinMinimizeBtn !== false);
    $('#zero-setting-ui-ball-autohide').prop('checked', state.enableBallAutoHide !== false);
    $('#zero-main-log').prop('hidden', state.enablePresetOpLog === false);
    const enableSwipe = state.enableSwipeGestures !== false;
    $('#zero-setting-ui-swipe-gestures').prop('checked', enableSwipe);
    $('#zero-setting-ui-swipe-down-action').val(state.swipeDownAction || 'close');
    $('#zero-setting-ui-swipe-down-action-wrap').css('opacity', enableSwipe ? '1' : '0.5').find('#zero-setting-ui-swipe-down-action').prop('disabled', !enableSwipe);
    const scale = state.snapshotModalScale || 80;
    $('#zero-setting-ui-modal-scale').val(scale);
    $('#zero-setting-ui-modal-scale-val').text(`${scale}%`);
    const contrastSimilarityEnable = localStorage.getItem('zero_contrast_similarity_enable') === 'true';
    const contrastSimilarityThreshold = localStorage.getItem('zero_contrast_similarity_threshold') || '80';
    const contrastNavTop = localStorage.getItem('zero_contrast_nav_top') === 'true';
    const contrastNavMiddle = localStorage.getItem('zero_contrast_nav_middle') === 'true';
    const contrastNavBottom = localStorage.getItem('zero_contrast_nav_bottom') !== 'false';
    $('#zero-setting-contrast-similarity-enable').prop('checked', contrastSimilarityEnable);
    $('#zero-setting-contrast-similarity-threshold').val(contrastSimilarityThreshold);
    $('#zero-setting-contrast-nav-top').prop('checked', contrastNavTop);
    $('#zero-setting-contrast-nav-middle').prop('checked', contrastNavMiddle);
    $('#zero-setting-contrast-nav-bottom').prop('checked', contrastNavBottom);
    const checkTreatUninitAsProblem = localStorage.getItem('zero_check_treat_uninit_as_problem') === 'true';
    const checkVarSimilarityThreshold = localStorage.getItem('zero_check_var_similarity_threshold') || '0.5';
    $('#zero-setting-check-treat-uninit-as-problem').prop('checked', checkTreatUninitAsProblem);
    $('#zero-setting-check-var-similarity-threshold').val(checkVarSimilarityThreshold);
    const winSettings = WindowManager.getSettings();
    $('#zero-setting-window-mode-select').val(winSettings.mode || 'fullscreen');
    $('#zero-setting-win-show-reset-btn').prop('checked', winSettings.showWinResetBtn !== false);
    $('#zero-setting-win-show-history-btn').prop('checked', winSettings.showHistoryBtns !== false);
    const themeSettings = ThemeManager.getSettings();
    const activeThemeId = themeSettings.activeTheme || 'follow';
    const $themeSelect = $('#zero-setting-theme-select');
    $themeSelect.empty();
    Object.values(BUILTIN_THEMES).forEach(t => {
        $themeSelect.append(`<option value="${t.id}">${t.name}</option>`);
    });
    if (themeSettings.customThemes) {
        Object.values(themeSettings.customThemes).forEach(t => {
            $themeSelect.append(`<option value="${t.id}${__xT("tjenb76jFy2ls2ronZ2")}${t.name}</option>`);
        });
    }
    $themeSelect.val(activeThemeId);
    const activeConfig = ThemeManager.getThemeConfig(activeThemeId);
    const colors = activeConfig.colors || themeSettings.customPalette || {};
    if (activeThemeId !== 'follow') {
        $('#zero-custom-theme-palette-box').css('display', 'flex');
        $('#zero-color-accent').val(colors.accent || '#967259');
        $('#zero-color-bg').val(colors.bg || '#F4F0EA');
        $('#zero-color-cardBg').val(colors.cardBg || '#E8E2D7');
        $('#zero-color-text').val(colors.text || '#3A3632');
        $('#zero-color-muted').val(colors.muted || '#78726A');
        $('#zero-color-border').val(colors.border || '#D5CDBF');
        if (!activeConfig.isBuiltin) {
            $('#zero-delete-custom-theme-btn').show();
        }
        else {
            $('#zero-delete-custom-theme-btn').hide();
        }
    }
    else {
        $('#zero-custom-theme-palette-box').hide();
    }
    document.getElementById('zero-preset-manager-panel')?.syncGlass?.();
    const opacityPct = Math.round((themeSettings.bgOpacity !== undefined ? themeSettings.bgOpacity : 0.95) * 100);
    $('#zero-setting-theme-opacity').val(opacityPct);
    $('#zero-setting-theme-opacity-val').text(`${opacityPct}%`);
    $('#zero-setting-theme-bgurl').val(themeSettings.bgImageUrl || '');
    const fontFamily = themeSettings.fontFamily || 'inherit';
    const fontOptions = ['inherit', 'Microsoft YaHei', 'PingFang SC', 'Segoe UI', 'Roboto', 'monospace'];
    if (panel?.closest('.zero-pc'))
        fontOptions.push('SimSun', 'KaiTi');
    if (fontOptions.includes(fontFamily)) {
        $('#zero-setting-theme-font-select').val(fontFamily);
        $('#zero-theme-custom-font-input-box').hide();
    }
    else {
        $('#zero-setting-theme-font-select').val('custom');
        $('#zero-theme-custom-font-input-box').show();
        $('#zero-setting-theme-custom-font').val(fontFamily);
    }
    const fontSizePx = parseInt(themeSettings.fontSize || '14px');
    $('#zero-setting-theme-fontsize').val(fontSizePx);
    document.getElementById('zero-preset-manager-panel')?.syncQuickSize?.();
    $('#zero-setting-theme-fontsize-val').text(`${fontSizePx}px`);
    panel?.dispatchEvent(new Event('zero-settings-ready', { bubbles: true }));
}
export function applyTabSettings() {
    const state = UiStateManager.get();
    const isBottom = document.getElementById(PANEL_ID)?.classList.contains('zero-pc') ? state.tabBarPosition === 'bottom' : state.mobileTabPosition !== 'top';
    const isIcon = (document.getElementById(PANEL_ID)?.classList.contains('zero-pc') ? state.pcTabStyle : state.tabTitleStyle) === 'icon';
    const $panel = $(`#${PANEL_ID}`);
    if (!$panel.length)
        return;
    $panel.css('flex-direction', isBottom ? 'column-reverse' : 'column');
    const $nav = $panel.find('.zero-tabs-nav');
    $panel[0].style.setProperty('--zm-tab-size', state.tabTitleSize || '15px');
    $panel[0].classList.toggle('zm-tabs-top', state.mobileTabPosition === 'top');
    if (isBottom) {
        $nav.css({
            'border-top': '1px solid var(--SmartThemeBorderColor, #444)',
            'border-bottom': 'none'
        });
    }
    else {
        $nav.css({
            'border-top': 'none',
            'border-bottom': '1px solid var(--SmartThemeBorderColor, #444)'
        });
    }
    const tabMeta = {
        contrast: { text: __xT("8uZzO0"), icon: '<i class="fa-solid fa-code-compare"></i>' },
        stitch: { text: __xT("aAILW2"), icon: '<i class="fa-solid fa-scissors"></i>' },
        regex: { text: __xT("BSPsVz"), icon: '<i class="fa-solid fa-terminal"></i>' },
        check: { text: __xT("q9FohK"), icon: '<i class="fa-solid fa-stethoscope"></i>' },
        manage: { text: __xT("xAPg02"), icon: '<i class="fa-solid fa-list-ul"></i>' },
        settings: { text: __xT("M9ZftK"), icon: '<i class="fa-solid fa-gear"></i>' }
    };
    $nav.find('> div:first-child').css({
        'display': 'flex',
        'flex': '1',
        'justify-content': 'space-around',
        'align-items': 'stretch'
    });
    const tabSize = state.tabTitleSize || '15px';
    $(`#${PANEL_ID} .zero-tab-link`).each(function () {
        const tab = $(this).data('tab');
        const meta = tabMeta[tab];
        if (meta) {
            if (isIcon) {
                $(this).html(meta.icon).attr('title', meta.text);
            }
            else {
                $(this).text(meta.text).removeAttr('title');
            }
        }
        $(this).css({
            'flex': '1',
            'text-align': 'center',
            'font-size': tabSize,
            'padding': '12px 6px',
            'transition': 'color 90ms, opacity 90ms',
            'cursor': 'pointer',
            'display': 'flex',
            'align-items': 'center',
            'justify-content': 'center'
        });
        $(this).find('i').css('font-size', 'inherit');
        const isActive = $(this).hasClass('active');
        if (isActive) {
            $(this).css({
                'font-weight': 'bold',
                'opacity': '1',
                'color': 'var(--SmartThemeQuoteColor)',
                'background': 'rgba(255, 255, 255, 0.02)',
                'border-bottom': isBottom ? 'none' : '3px solid var(--SmartThemeQuoteColor)',
                'border-top': isBottom ? '3px solid var(--SmartThemeQuoteColor)' : 'none'
            });
            $(this).find('i').css('color', 'var(--SmartThemeQuoteColor)');
        }
        else {
            $(this).css({
                'font-weight': 'normal',
                'opacity': '0.55',
                'color': 'inherit',
                'background': 'transparent',
                'border-bottom': isBottom ? 'none' : '3px solid transparent',
                'border-top': isBottom ? '3px solid transparent' : 'none'
            });
            $(this).find('i').css('color', 'inherit');
        }
    });
    $panel[0].dispatchEvent(new Event('zero-layout'));
    $('#zero-panel-close').show();
}
