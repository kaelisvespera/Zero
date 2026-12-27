import { T as __xT } from "../textTable.js?v=1.1.26";
import { UiStateManager } from "../qr-snapshot/state.js?v=1.1.26";
export const BUILTIN_THEMES = {
    follow: {
        id: 'follow',
        name: __xT("-Yp-0G5LWMIc8QANakwBi-Zi"),
        isBuiltin: true,
    },
    morandi_beige: {
        id: 'morandi_beige',
        name: __xT("bX8CNM3lmv_zU2"),
        isBuiltin: true,
        colors: {
            accent: '#967259',
            bg: '#F4F0EA',
            cardBg: '#E8E2D7',
            cardBgLight: '#DFC9C0',
            text: '#3A3632',
            muted: '#78726A',
            border: '#D5CDBF',
            success: '#6E8B74',
            danger: '#B85B56',
            warning: '#C48344',
            info: '#5B7C8D'
        }
    },
    morandi_ink: {
        id: 'morandi_ink',
        name: __xT("bX8CNM3lfxkzU2"),
        isBuiltin: true,
        colors: {
            accent: '#6A8E85',
            bg: '#1C2024',
            cardBg: '#252A30',
            cardBgLight: '#2F353D',
            text: '#E0E4E8',
            muted: '#8B949E',
            border: '#323842',
            success: '#5B8C7A',
            danger: '#C06C66',
            warning: '#C49450',
            info: '#5C829B'
        }
    }
};
const DEFAULT_THEME_STATE = {
    activeTheme: 'follow',
    customThemes: {},
    bgOpacity: 1.0,
    bgImageUrl: '',
    fontFamily: 'inherit',
    fontSize: '14px',
    customPalette: {
        accent: '#4a90e2',
        bg: '#181824',
        cardBg: '#252538',
        cardBgLight: '#2e2e46',
        text: '#e0e0e0',
        muted: '#999999',
        border: '#444444',
        success: '#4CAF50',
        danger: '#ff4d4f',
        warning: '#ff8822',
        info: '#2196F3'
    }
};
export const ThemeManager = {
    panelTransparency(value = this.getSettings().panelTransparency) {
        return Number.isFinite(value) ? Math.max(0, Math.min(35, Math.round(value))) : 12;
    },
    applyGlass(root, value) {
        const amount = this.panelTransparency(value);
        if (root && root.style.getPropertyValue('--zero-glass-alpha') !== String((100 - amount) / 100)) {
            root.style.setProperty('--zero-glass-alpha', String((100 - amount) / 100));
            root.toggleAttribute('data-solid', amount === 0);
        }
        return amount;
    },
    panelSkin(mobile) {
        const pref = localStorage.getItem(mobile ? 'zero_mobile_skin' : 'zero_pc_skin');
        if (['paper', 'night', 'indigo', 'original'].includes(pref))
            return pref;
        const theme = this.getSettings();
        if (mobile && (theme.activeTheme !== 'follow' || theme.bgImageUrl || Number(theme.bgOpacity) < 1))
            return 'original';
        return 'paper';
    },
    getSettings() {
        const state = UiStateManager.get();
        if (!state.themeState) {
            state.themeState = JSON.parse(JSON.stringify(DEFAULT_THEME_STATE));
        }
        return state.themeState;
    },
    saveSettings(changes) {
        const current = this.getSettings();
        Object.assign(current, changes);
        const panel = document.getElementById('zero-preset-manager-panel');
        if (panel?.classList.contains('zm-mobile') && ['activeTheme', 'bgImageUrl', 'bgOpacity', 'customPalette'].some(k => k in changes)) {
            panel.applyTone?.('original');
        }
        UiStateManager.save({ themeState: current });
        this.applyTheme();
    },
    getThemeConfig(themeId) {
        const settings = this.getSettings();
        if (!themeId)
            themeId = settings.activeTheme || 'follow';
        if (BUILTIN_THEMES[themeId]) {
            return BUILTIN_THEMES[themeId];
        }
        if (settings.customThemes && settings.customThemes[themeId]) {
            return settings.customThemes[themeId];
        }
        return BUILTIN_THEMES.follow;
    },
    saveCustomTheme(name, colors) {
        const settings = this.getSettings();
        if (!settings.customThemes)
            settings.customThemes = {};
        const id = 'custom_' + Date.now();
        const newTheme = {
            id,
            name: name || __xT("hQk03pDN0AgzU2"),
            isBuiltin: false,
            colors: { ...colors }
        };
        settings.customThemes[id] = newTheme;
        settings.activeTheme = id;
        this.saveSettings({ customThemes: settings.customThemes, activeTheme: id });
        return newTheme;
    },
    deleteCustomTheme(themeId) {
        const settings = this.getSettings();
        if (settings.customThemes && settings.customThemes[themeId]) {
            delete settings.customThemes[themeId];
            if (settings.activeTheme === themeId) {
                settings.activeTheme = 'follow';
            }
            this.saveSettings({ customThemes: settings.customThemes, activeTheme: settings.activeTheme });
            return true;
        }
        return false;
    },
    hexToRgba(hex, alpha = 1) {
        if (!hex)
            return `rgba(20,20,30,${alpha})`;
        let c = hex.replace('#', '');
        if (c.length === 3) {
            c = c.split('').map(x => x + x).join('');
        }
        if (c.length !== 6)
            return hex;
        const num = parseInt(c, 16);
        const r = (num >> 16) & 255;
        const g = (num >> 8) & 255;
        const b = num & 255;
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    },
    parseCustomFont(fontInput) {
        if (!fontInput || typeof fontInput !== 'string') {
            return { imports: [], fontFamily: '', fontWeight: '' };
        }
        const raw = fontInput.trim();
        const imports = [];
        let fontFamily = '';
        let fontWeight = '';
        const importMatches = raw.match(/@import\s+(?:url\(['"]?([^'"]+)['"]?\)|['"]([^'"]+)['"])[^;]*;/gi);
        if (importMatches) {
            importMatches.forEach(m => imports.push(m.trim()));
        }
        else {
            const urlMatch = raw.match(/https?:\/\/[^\s"'\)]+\.css[^\s"'\)]*/i);
            if (urlMatch) {
                imports.push(`@import url("${urlMatch[0]}");`);
            }
        }
        const familyMatch = raw.match(/font-family\s*:\s*['"]?([^;'"]+)['"]?/i);
        if (familyMatch) {
            fontFamily = familyMatch[1].trim();
        }
        else {
            let clean = raw.replace(/@import\s+[^;]+;/gi, '').replace(/https?:\/\/[^\s"'\)]+/gi, '').replace(/[\{\}\(\)]/g, '').trim();
            const bodyFontMatch = clean.match(/body\s*\{[^}]*font-family\s*:\s*['"]?([^;'"]+)['"]?/i);
            if (bodyFontMatch) {
                fontFamily = bodyFontMatch[1].trim();
            }
            else {
                clean = clean.replace(/body|font-weight\s*:[^;]+|normal|bold|;/gi, '').trim();
                if (clean)
                    fontFamily = clean;
            }
        }
        const weightMatch = raw.match(/font-weight\s*:\s*([^;\}]+)/i);
        if (weightMatch) {
            fontWeight = weightMatch[1].trim();
        }
        return { imports, fontFamily, fontWeight };
    },
    applyTheme() {
        const settings = this.getSettings();
        const activeId = settings.activeTheme || 'follow';
        const themeConfig = this.getThemeConfig(activeId);
        let styleEl = document.getElementById('zero-custom-theme-styles');
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = 'zero-custom-theme-styles';
            document.head.appendChild(styleEl);
        }
        const opacity = settings.bgOpacity !== undefined ? settings.bgOpacity : 1.0;
        const bgUrl = (settings.bgImageUrl || '').trim();
        const fontInput = settings.fontFamily || 'inherit';
        const fontSize = settings.fontSize || '14px';
        const scope = `.zero-overlay, .zero-modal, .zero-modal-card, .zero-modal-content, .zero-confirm, .zero-preview-box, .zero-multiselect-bar, #zero-preset-manager-panel, #zero-quick-editor, #comparison-overlay, #move-modal, #links-manager-modal, #standalone-regex-manager-modal, #zero-contrast-summary-modal, #zero-op-log-modal, #zero-var-rename-modal, #zero-batch-var-modal, #zero-batch-entry-var-modal, #zero-replace-confirm-modal`;
        const modalTargets = `.zero-modal, .zero-modal-card, .zero-modal-content, #zero-preset-manager-panel, #comparison-overlay, #zero-quick-editor, #links-manager-modal, #standalone-regex-manager-modal, #zero-contrast-summary-modal, #move-modal`;
        let css = '';
        const { imports, fontFamily, fontWeight } = this.parseCustomFont(fontInput);
        if (imports.length > 0) {
            css += imports.join('\n') + '\n';
        }
        if (fontInput !== 'inherit' && fontFamily) {
            const fontRule = fontFamily.includes(',') || fontFamily.includes('"') || fontFamily.includes("'")
                ? fontFamily
                : `'${fontFamily.replace(/'/g, "\\'")}', system-ui, -apple-system, sans-serif`;
            css += `
            ${scope} {
                font-family: ${fontRule} !important;
                ${fontWeight ? `font-weight: ${fontWeight} !important;` : ''}
            }
            ${scope} i, ${scope} [class*="fa-"], ${scope} .fa, ${scope} .fas, ${scope} .far, ${scope} .fab {
                font-family: "Font Awesome 6 Free", "Font Awesome 6 Brands", "Font Awesome 5 Free", FontAwesome, sans-serif !important;
            }
            `;
        }
        css += `
        ${scope} {
            font-size: ${fontSize};
        }
        #zero-preset-manager-panel {
            max-width: 100vw !important;
            max-height: 100vh !important;
            box-sizing: border-box !important;
        }
        .zero-modal {
            box-sizing: border-box !important;
        }
        `;
        if (activeId === 'follow') {
            const followBgRgba = `rgb(from var(--SmartThemeBlurTintColor-Original, var(--SmartThemeBlurTintColor, rgba(20,20,30,0.95))) r g b / ${opacity})`;
            const followSolidBg = `rgb(from var(--SmartThemeBlurTintColor-Original, var(--SmartThemeBlurTintColor, rgba(20,20,30,0.95))) r g b / 1)`;
            css += `
            ${scope} {
                --zero-bg-color: ${followBgRgba};
                --zero-modal-bg: ${followSolidBg};
                --zero-card-bg: var(--SmartThemeChatTintColor, rgba(255,255,255,0.04));
                --zero-card-bg-light: color-mix(in srgb, var(--SmartThemeBodyColor, #fff) 6%, transparent);
                --zero-text-color: var(--SmartThemeBodyColor, #e0e0e0);
                --zero-muted-color: var(--SmartThemeEmColor, #999999);
                --zero-accent-color: var(--SmartThemeQuoteColor, #4a90e2);
                --zero-border-color: var(--SmartThemeBorderColor, #555555);
                --zero-success-color: #4CAF50;
                --zero-danger-color: #ff4d4f;
                --zero-warning-color: #ff8822;
                --zero-info-color: #2196F3;
                --zero-overlay-bg: rgba(0, 0, 0, 0.55);
                /* Keep the inherited TT tint. Reassigning it to its own fallback creates a CSS cycle. */
            }
            ${modalTargets} {
                background-color: ${followBgRgba} !important;
            }
            `;
        }
        else {
            const colors = themeConfig.colors || settings.customPalette || DEFAULT_THEME_STATE.customPalette;
            const bgRgba = this.hexToRgba(colors.bg, opacity);
            const bgSolid = this.hexToRgba(colors.bg, 1.0);
            css += `
            ${scope} {
                --zero-bg-color: ${bgRgba};
                --zero-modal-bg: ${bgSolid};
                --zero-card-bg: ${colors.cardBg};
                --zero-card-bg-light: ${colors.cardBgLight || this.hexToRgba(colors.text, 0.08)};
                --zero-text-color: ${colors.text};
                --zero-muted-color: ${colors.muted};
                --zero-accent-color: ${colors.accent};
                --zero-border-color: ${colors.border};
                --zero-success-color: ${colors.success || '#4CAF50'};
                --zero-danger-color: ${colors.danger || '#ff4d4f'};
                --zero-warning-color: ${colors.warning || '#ff8822'};
                --zero-info-color: ${colors.info || '#2196F3'};
                --zero-overlay-bg: ${this.hexToRgba('#000000', 0.6)};

                /* Override SillyTavern variable fallbacks for child elements */
                --SmartThemeBlurTintColor: ${bgRgba} !important;
                --SmartThemeChatTintColor: ${colors.cardBg} !important;
                --SmartThemeBodyColor: ${colors.text} !important;
                --SmartThemeEmColor: ${colors.muted} !important;
                --SmartThemeQuoteColor: ${colors.accent} !important;
                --SmartThemeBorderColor: ${colors.border} !important;
                color: ${colors.text};
            }

            ${modalTargets} {
                background: ${bgRgba} !important;
                border-color: ${colors.border} !important;
                color: ${colors.text} !important;
            }
            `;
        }
        if (bgUrl) {
            css += `
            ${modalTargets} {
                background-image: linear-gradient(rgba(0, 0, 0, ${0.4 * opacity}), rgba(0, 0, 0, ${0.6 * opacity})), url('${bgUrl.replace(/'/g, "\\'")}') !important;
                background-size: cover !important;
                background-position: center !important;
                background-repeat: no-repeat !important;
            }
            `;
        }
        if (styleEl.textContent !== css) {
            styleEl.textContent = css;
        }
        applyScrollbarVisibility(UiStateManager.get().showScrollbar !== false);
    }
};
export function applyScrollbarVisibility(visible = true) {
    let styleEl = document.getElementById('zero-scrollbar-styles');
    if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = 'zero-scrollbar-styles';
        document.head.appendChild(styleEl);
    }
    if (styleEl.dataset.visible === String(visible))
        return;
    styleEl.dataset.visible = String(visible);
    if (visible) {
        styleEl.textContent = `
            #zero-preset-manager-panel *::-webkit-scrollbar,
            .zero-modal *::-webkit-scrollbar,
            .zero-modal-card *::-webkit-scrollbar,
            #zero-quick-editor *::-webkit-scrollbar,
            #comparison-overlay *::-webkit-scrollbar,
            .zero-content::-webkit-scrollbar,
            .zero-preview-content::-webkit-scrollbar,
            .zero-hidden-box *::-webkit-scrollbar,
            .zero-group-mgr-box *::-webkit-scrollbar,
            .zero-migration-box *::-webkit-scrollbar {
                width: 6px !important;
                height: 6px !important;
                display: block !important;
            }
            #zero-preset-manager-panel *::-webkit-scrollbar-track,
            .zero-modal *::-webkit-scrollbar-track,
            .zero-modal-card *::-webkit-scrollbar-track,
            #zero-quick-editor *::-webkit-scrollbar-track,
            #comparison-overlay *::-webkit-scrollbar-track,
            .zero-content::-webkit-scrollbar-track,
            .zero-preview-content::-webkit-scrollbar-track,
            .zero-hidden-box *::-webkit-scrollbar-track,
            .zero-group-mgr-box *::-webkit-scrollbar-track,
            .zero-migration-box *::-webkit-scrollbar-track {
                background: transparent !important;
            }
            #zero-preset-manager-panel *::-webkit-scrollbar-thumb,
            .zero-modal *::-webkit-scrollbar-thumb,
            .zero-modal-card *::-webkit-scrollbar-thumb,
            #zero-quick-editor *::-webkit-scrollbar-thumb,
            #comparison-overlay *::-webkit-scrollbar-thumb,
            .zero-content::-webkit-scrollbar-thumb,
            .zero-preview-content::-webkit-scrollbar-thumb,
            .zero-hidden-box *::-webkit-scrollbar-thumb,
            .zero-group-mgr-box *::-webkit-scrollbar-thumb,
            .zero-migration-box *::-webkit-scrollbar-thumb {
                background: var(--SmartThemeBorderColor, rgba(255, 255, 255, 0.25)) !important;
                border-radius: 4px !important;
            }
            #zero-preset-manager-panel *::-webkit-scrollbar-thumb:hover,
            .zero-modal *::-webkit-scrollbar-thumb:hover,
            .zero-modal-card *::-webkit-scrollbar-thumb:hover,
            #zero-quick-editor *::-webkit-scrollbar-thumb:hover,
            #comparison-overlay *::-webkit-scrollbar-thumb:hover,
            .zero-content::-webkit-scrollbar-thumb:hover,
            .zero-preview-content::-webkit-scrollbar-thumb:hover,
            .zero-hidden-box *::-webkit-scrollbar-thumb:hover,
            .zero-group-mgr-box *::-webkit-scrollbar-thumb:hover,
            .zero-migration-box *::-webkit-scrollbar-thumb:hover {
                background: var(--SmartThemeQuoteColor, rgba(255, 255, 255, 0.45)) !important;
            }
            #zero-preset-manager-panel,
            #zero-preset-manager-panel *,
            .zero-modal,
            .zero-modal *,
            .zero-modal-card,
            .zero-modal-card *,
            #zero-quick-editor,
            #zero-quick-editor *,
            #comparison-overlay,
            #comparison-overlay *,
            .zero-content,
            .zero-content * {
                scrollbar-width: thin !important;
                scrollbar-color: var(--SmartThemeBorderColor, rgba(255, 255, 255, 0.25)) transparent !important;
                -ms-overflow-style: auto !important;
            }
        `;
    }
    else {
        styleEl.textContent = `
            #zero-preset-manager-panel *::-webkit-scrollbar,
            #zero-preset-manager-panel::-webkit-scrollbar,
            .zero-modal *::-webkit-scrollbar,
            .zero-modal::-webkit-scrollbar,
            .zero-modal-card *::-webkit-scrollbar,
            .zero-modal-card::-webkit-scrollbar,
            #zero-quick-editor *::-webkit-scrollbar,
            #zero-quick-editor::-webkit-scrollbar,
            #comparison-overlay *::-webkit-scrollbar,
            #comparison-overlay::-webkit-scrollbar,
            .zero-content::-webkit-scrollbar,
            .zero-content *::-webkit-scrollbar,
            .zero-preview-content::-webkit-scrollbar,
            .zero-hidden-box *::-webkit-scrollbar,
            .zero-group-mgr-box *::-webkit-scrollbar,
            .zero-migration-box *::-webkit-scrollbar {
                display: none !important;
                width: 0 !important;
                height: 0 !important;
            }
            #zero-preset-manager-panel,
            #zero-preset-manager-panel *,
            .zero-modal,
            .zero-modal *,
            .zero-modal-card,
            .zero-modal-card *,
            #zero-quick-editor,
            #zero-quick-editor *,
            #comparison-overlay,
            #comparison-overlay *,
            .zero-content,
            .zero-content *,
            .zero-preview-content,
            .zero-hidden-box *,
            .zero-group-mgr-box *,
            .zero-migration-box * {
                -ms-overflow-style: none !important;
                scrollbar-width: none !important;
            }
        `;
    }
}
