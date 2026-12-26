import { T as __xT } from "../textTable.js?v=1.1.19";
import { popupChoices } from "../preset-manager/migration-picker.js?v=1.1.19";
import { syncPresetFolderSelect } from "../preset-manager/preset-folders.js?v=1.1.19";
import { anchorRow } from "./scroll-anchor.js?v=1.1.19";
import { PresetManager, SnapshotManager, GroupManager, HiddenManager, UiStateManager, LinkageManager, HistoryManager, SnapshotGroupManager, getPresetPromptsWithEnabled, getStringSimilarity, detectPresetRenames, getOpenai, OpLogManager, StreamManager } from "./state.js?v=1.1.19";
import { touchLayout } from "../preset-manager/touch-picker.js?v=1.1.19";
import { ThemeManager } from "../preset-manager/theme.js?v=1.1.19";
let overlay = null;
let _scrollSaveTimer = null;
let searchQuery = '';
let searchDebounceTimer = null;
let _currentPreset = null;
let _currentModal = null;
let stopStreamSync, refreshFrame = 0, revision = 0;
function clearStreamSync() {
    stopStreamSync?.();
    stopStreamSync = null;
}
function listenStream(button, update) {
    clearStreamSync();
    function streamSyncListener(e) {
        if (!button.isConnected) {
            clearStreamSync();
            return;
        }
        if (e.target && (e.target.id === 'stream_toggle' || e.target.id === 'streaming_textgenerationwebui' || e.target.id === 'streaming_kobold' || e.target.id === 'streaming_novel')) {
            update(button, StreamManager.isStreamEnabled());
        }
    }
    document.addEventListener('change', streamSyncListener);
    stopStreamSync = () => document.removeEventListener('change', streamSyncListener);
}
const h = (tag, attrs = {}, ...ch) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
        if (k === 'class')
            el.className = v;
        else if (k.startsWith('on'))
            el.addEventListener(k.slice(2), v);
        else if (k === 'html')
            el.innerHTML = v;
        else if (k === 'text')
            el.textContent = v;
        else
            el.setAttribute(k, v);
    }
    for (const c of ch) {
        if (c)
            el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return el;
};
const _escMap = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": "&#39;" };
const esc = s => s ? String(s).replace(/[&<>"']/g, c => _escMap[c]) : '';
function formatDate(ts) {
    const d = new Date(ts);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
export async function flushToggles() { }
window.addEventListener('beforeunload', () => PresetManager.flushNativeRender());
function showConfirm(modal, msg, onYes, requiresSetting = false) {
    if (requiresSetting && UiStateManager.get().confirmOnSnapshot !== true) {
        onYes();
        return;
    }
    const box = h('div', { class: 'zero-confirm' }, h('div', { class: 'zero-confirm-box' }, h('div', { class: 'zero-confirm-msg', html: msg.replace(/\n/g, '<br>') }), h('div', { class: 'zero-confirm-btns', style: 'margin-top:12px' }, h('button', { class: 'zero-btn', text: __xT("kFmLF0"), onclick: (e) => { e.stopPropagation(); box.remove(); } }), h('button', { class: 'zero-btn primary', text: __xT("YhiGnK"), onclick: (e) => { e.stopPropagation(); box.remove(); onYes(); } }))));
    box.addEventListener('pointerdown', (e) => e.stopPropagation());
    box.addEventListener('click', (e) => {
        if (e.target === box) {
            e.stopPropagation();
            box.remove();
        }
    });
    modal.appendChild(box);
}
function triggerIconAnimation(iconEl, className) {
    if (!iconEl)
        return;
    iconEl.classList.remove(className);
    void iconEl.offsetWidth;
    iconEl.classList.add(className);
    iconEl.addEventListener('animationend', function handler() {
        iconEl.classList.remove(className);
        iconEl.removeEventListener('animationend', handler);
    });
}
function showPrompt(modal, msg, defaultVal, onOk) {
    const input = h('input', { class: 'zero-input', type: 'text', value: defaultVal || '' });
    input.setAttribute('aria-label', msg);
    const box = h('div', { class: 'zero-confirm zero-name-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': msg }, h('div', { class: 'zero-confirm-box' }, h('div', { class: 'zero-confirm-msg', text: msg }), input, h('div', { class: 'zero-confirm-btns', style: 'margin-top:12px' }, h('button', { class: 'zero-btn', text: __xT("kFmLF0"), onclick: (e) => { e.stopPropagation(); box.remove(); } }), h('button', { class: 'zero-btn primary', text: __xT("YhiGnK"), onclick: (e) => { e.stopPropagation(); const v = input.value.trim(); if (v) {
            box.remove();
            onOk(v);
        } } }))));
    box.addEventListener('pointerdown', (e) => e.stopPropagation());
    box.addEventListener('click', (e) => {
        if (e.target === box) {
            e.stopPropagation();
            box.remove();
        }
    });
    modal.appendChild(box);
    input.focus({ preventScroll: true });
}
let modal = null;
let _isOpen = false;
let _isSnapshotDirty = true;
let _lastRenderedPresetName = null;
let _modalBuilt = false;
let renderedSnapshotRevision = -1;
let _lastToggleTime = 0;
let lastSnapshotRestoreTime = 0;
let snapshotFrame = 0;
export function markSnapshotDirty() {
    _isSnapshotDirty = true;
    _modalBuilt = false;
    if (_isOpen && modal && !snapshotFrame) {
        snapshotFrame = requestAnimationFrame(() => {
            snapshotFrame = 0;
            if (!_isOpen || !modal)
                return;
            syncModalDynamicState(modal);
        });
    }
}
function getOffscreenTransform(state) {
    const isDesktop = window.innerWidth >= 800;
    const winMode = state?.snapshotWindowMode || 'fixed';
    const isDesktopWindow = isDesktop && winMode !== 'fixed';
    const modalStyle = state?.snapshotModalStyle || 'center';
    const animStyle = state?.snapshotModalAnimation || 'slide';
    if (animStyle === 'none')
        return 'none';
    if (animStyle === 'scale' || animStyle === 'fade')
        return 'scale(0.94)';
    if (isDesktopWindow) {
        if (winMode === 'docked_right')
            return 'translate3d(105%, 0, 0)';
        if (winMode === 'docked_left')
            return 'translate3d(-105%, 0, 0)';
        return 'translate3d(0, 20px, 0) scale(0.96)';
    }
    else {
        if (modalStyle === 'right')
            return 'translate3d(105%, 0, 0)';
        if (modalStyle === 'left')
            return 'translate3d(-105%, 0, 0)';
        if (modalStyle === 'top')
            return 'translate3d(0, -105%, 0)';
        if (modalStyle === 'bottom')
            return 'translate3d(0, 105%, 0)';
        return 'translate3d(0, 25px, 0) scale(0.94)';
    }
}
let _globalOutsideClickListener = null;
function enableClickOutside() {
    disableClickOutside();
    _globalOutsideClickListener = (e) => {
        if (!_isOpen || !modal)
            return;
        if (Date.now() - _lastToggleTime < 200)
            return;
        if (document.getElementById('zero-layer-root')?.getClientRects().length)
            return;
        const target = e.target;
        if (!target)
            return;
        const path = e.composedPath ? e.composedPath() : [];
        if (path.includes(modal) || path.some(el => el === modal ||
            el?.id === 'zero-modal' ||
            el?.id === 'zero-overlay' ||
            el?.id === 'zero-entry-context-menu-modal' ||
            el?.id === 'zero-quick-editor' ||
            el?.id === 'zero-op-log-modal' ||
            el?.id === 'zero-inject-var-modal' ||
            el?.id === 'zero-collect-modal' ||
            el?.id === 'zero-migration-modal' ||
            el?.id === 'zero-compare-modal' ||
            el?.id === 'openai_prompt_manager_popup' ||
            (typeof el?.id === 'string' && el.id.includes('prompt_manager_popup')) ||
            el?.classList?.contains?.('openDrawer') ||
            el?.classList?.contains?.('completion_prompt_manager_popup') ||
            el?.classList?.contains?.('zero-migration-overlay') ||
            el?.classList?.contains?.('zero-compare-overlay') ||
            el?.classList?.contains?.('zero-modal') ||
            el?.classList?.contains?.('zero-modal-card') ||
            el?.classList?.contains?.('zero-confirm') ||
            el?.classList?.contains?.('zero-confirm-box') ||
            el?.classList?.contains?.('zero-preview-box') ||
            el?.classList?.contains?.('zero-menu-box') ||
            el?.classList?.contains?.('zero-group-mgr-box') ||
            el?.classList?.contains?.('zero-migration-box') ||
            el?.classList?.contains?.('zero-multiselect-bar'))) {
            return;
        }
        if (!document.body.contains(target))
            return;
        if (modal.contains(target) || modal === target)
            return;
        if (target.closest && (target.closest('#zero-modal') ||
            target.closest('#zero-touch-options') ||
            target.closest('#gr-global-dropdown-container') ||
            target.closest('.zero-modal') ||
            target.closest('.zero-modal-card') ||
            target.closest('#zero-preset-btn') ||
            target.closest('#zero-floating-ball') ||
            target.closest('#zero-snapshot-minimized-badge') ||
            target.closest('.zero-confirm') ||
            target.closest('.zero-confirm-box') ||
            target.closest('.zero-preview-box') ||
            target.closest('.zero-menu-box') ||
            target.closest('.zero-group-mgr-box') ||
            target.closest('.zero-migration-box') ||
            target.closest('.zero-multiselect-bar') ||
            target.closest('#zero-quick-editor') ||
            target.closest('#zero-op-log-modal') ||
            target.closest('#zero-inject-var-modal') ||
            target.closest('#zero-entry-context-menu-modal') ||
            target.closest('#zero-migration-modal') ||
            target.closest('#zero-compare-modal') ||
            target.closest('.zero-migration-overlay') ||
            target.closest('.zero-compare-overlay') ||
            target.closest('#toast-container') ||
            target.closest('#openai_prompt_manager_popup') ||
            target.closest('[id*="prompt_manager_popup"]') ||
            target.closest('.completion_prompt_manager_popup') ||
            target.closest('#dialogue_popup') ||
            target.closest('.drawer-close'))) {
            return;
        }
        closeUI();
    };
    document.addEventListener('pointerdown', _globalOutsideClickListener, true);
}
function disableClickOutside() {
    if (_globalOutsideClickListener) {
        document.removeEventListener('pointerdown', _globalOutsideClickListener, true);
        _globalOutsideClickListener = null;
    }
}
function applySnapshotModalGeometry(modalEl, overlayEl, state) {
    const modalStyle = state?.snapshotModalStyle || 'center';
    const scale = state?.snapshotModalScale || 80;
    const winMode = state?.snapshotWindowMode || 'fixed';
    const isDesktop = window.innerWidth >= 800;
    const isDesktopFloating = isDesktop && winMode === 'floating';
    const floatingPos = (() => {
        try {
            return JSON.parse(localStorage.getItem('zero_snapshot_floating_pos') || localStorage.getItem('zero_snapshot_modal_pos') || 'null');
        }
        catch {
            return null;
        }
    })();
    const dockRightWidth = state?.snapshotDockRightWidth || localStorage.getItem('zero_snapshot_dock_right_width') || '450px';
    const dockLeftWidth = state?.snapshotDockLeftWidth || localStorage.getItem('zero_snapshot_dock_left_width') || '450px';
    Object.assign(overlayEl.style, {
        position: 'fixed',
        top: '0',
        left: '0',
        width: '100vw',
        height: '100vh',
        zIndex: '20000',
        background: 'transparent',
        backgroundColor: 'transparent',
        pointerEvents: 'none',
        display: 'flex',
        overflow: 'hidden'
    });
    modalEl.style.pointerEvents = 'auto';
    if (modalStyle === 'center') {
        overlayEl.style.alignItems = 'center';
        overlayEl.style.justifyContent = 'center';
    }
    else if (modalStyle === 'top') {
        overlayEl.style.alignItems = 'flex-start';
        overlayEl.style.justifyContent = 'center';
    }
    else if (modalStyle === 'bottom') {
        overlayEl.style.alignItems = 'flex-end';
        overlayEl.style.justifyContent = 'center';
    }
    else if (modalStyle === 'left') {
        overlayEl.style.alignItems = 'stretch';
        overlayEl.style.justifyContent = 'flex-start';
    }
    else if (modalStyle === 'right') {
        overlayEl.style.alignItems = 'stretch';
        overlayEl.style.justifyContent = 'flex-end';
    }
    if (isDesktop && winMode !== 'fixed') {
        if (winMode === 'floating') {
            const vw = window.innerWidth, vh = window.innerHeight;
            const w = Math.min(vw, Math.max(260, floatingPos?.w ?? Math.min(Math.round(vw * 0.9), 540)));
            const hVal = Math.max(260, floatingPos?.h ?? Math.min(Math.round(vh * 0.85), 780));
            const l = Math.max(0, Math.min(floatingPos?.l ?? Math.round((vw - w) / 2), vw - w));
            const t = Math.max(0, Math.min(floatingPos?.t ?? Math.round((vh - hVal) / 2), vh - 50));
            modalEl.style.position = 'fixed';
            modalEl.style.left = `${l}px`;
            modalEl.style.top = `${t}px`;
            modalEl.style.right = 'auto';
            modalEl.style.bottom = 'auto';
            modalEl.style.width = `${w}px`;
            modalEl.style.height = `${hVal}px`;
            modalEl.style.maxHeight = '98vh';
            modalEl.style.borderRadius = '14px';
            modalEl.style.margin = '0';
        }
        else if (winMode === 'docked_right') {
            modalEl.style.position = 'fixed';
            modalEl.style.top = '0';
            modalEl.style.left = 'auto';
            modalEl.style.right = '0';
            modalEl.style.bottom = 'auto';
            modalEl.style.width = dockRightWidth;
            modalEl.style.height = '100vh';
            modalEl.style.maxHeight = '100vh';
            modalEl.style.borderRadius = '0';
            modalEl.style.margin = '0';
        }
        else if (winMode === 'docked_left') {
            modalEl.style.position = 'fixed';
            modalEl.style.top = '0';
            modalEl.style.left = '0';
            modalEl.style.right = 'auto';
            modalEl.style.bottom = 'auto';
            modalEl.style.width = dockLeftWidth;
            modalEl.style.height = '100vh';
            modalEl.style.maxHeight = '100vh';
            modalEl.style.borderRadius = '0';
            modalEl.style.margin = '0';
        }
    }
    else {
        modalEl.style.position = 'relative';
        modalEl.style.left = 'auto';
        modalEl.style.top = 'auto';
        modalEl.style.right = 'auto';
        modalEl.style.bottom = 'auto';
        modalEl.style.margin = '0';
        if (modalStyle === 'center') {
            modalEl.style.width = '92%';
            modalEl.style.maxWidth = '520px';
            modalEl.style.height = `${scale}vh`;
            modalEl.style.maxHeight = '90vh';
            modalEl.style.borderRadius = '14px';
        }
        else if (modalStyle === 'top') {
            modalEl.style.width = '100%';
            modalEl.style.maxWidth = '600px';
            modalEl.style.height = `${scale}vh`;
            modalEl.style.maxHeight = '100vh';
            modalEl.style.borderRadius = '0 0 14px 14px';
        }
        else if (modalStyle === 'bottom') {
            modalEl.style.width = '100%';
            modalEl.style.maxWidth = '600px';
            modalEl.style.height = `${scale}vh`;
            modalEl.style.maxHeight = '100vh';
            modalEl.style.borderRadius = '14px 14px 0 0';
        }
        else if (modalStyle === 'left') {
            modalEl.style.width = `${scale}vw`;
            modalEl.style.maxWidth = '100vw';
            modalEl.style.height = '100vh';
            modalEl.style.maxHeight = '100vh';
            modalEl.style.borderRadius = '0 14px 14px 0';
        }
        else if (modalStyle === 'right') {
            modalEl.style.width = `${scale}vw`;
            modalEl.style.maxWidth = '100vw';
            modalEl.style.height = '100vh';
            modalEl.style.maxHeight = '100vh';
            modalEl.style.borderRadius = '14px 0 0 14px';
        }
    }
}
export function initSnapshotUI() {
    if (!overlay || !document.body.contains(overlay)) {
        let existingOverlay = document.getElementById('zero-overlay');
        if (existingOverlay)
            existingOverlay.remove();
        overlay = document.createElement('div');
        overlay.id = 'zero-overlay';
        overlay.className = 'zero-overlay';
        overlay.addEventListener('click', (e) => {
            if (Date.now() - lastSnapshotRestoreTime < 350)
                return;
            if (e.target === overlay) {
                closeUI();
            }
        });
        modal = document.createElement('div');
        modal.id = 'zero-modal';
        modal.className = 'zero-modal zero-modal-card';
        overlay.appendChild(modal);
        const state = UiStateManager.get();
        applySnapshotModalGeometry(modal, overlay, state);
        modal.style.transform = getOffscreenTransform(state);
        overlay.style.display = 'none';
        overlay.style.visibility = 'hidden';
        modal.style.visibility = 'hidden';
        document.body.appendChild(overlay);
    }
    return { overlay, modal };
}
export function minimizeSnapshotUI() {
    UiStateManager.save({ snapshotIsMinimized: true });
    closeUI();
    import("../preset-manager/floating-ball.js?v=1.1.19").then(({ FloatingBall }) => {
        FloatingBall.show('snapshot', () => restoreSnapshotUI());
    }).catch(() => { });
}
export function restoreSnapshotUI() {
    lastSnapshotRestoreTime = Date.now();
    UiStateManager.save({ snapshotIsMinimized: false });
    import("../preset-manager/floating-ball.js?v=1.1.19").then(({ FloatingBall }) => {
        FloatingBall.hide('snapshot');
    }).catch(() => { });
    openUI();
}
export async function openUI() {
    const now = Date.now();
    if (now - _lastToggleTime < 150)
        return;
    _lastToggleTime = now;
    lastSnapshotRestoreTime = now;
    ThemeManager.applyTheme();
    if (searchDebounceTimer) {
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = null;
    }
    UiStateManager.save({ snapshotIsMinimized: false });
    import("../preset-manager/floating-ball.js?v=1.1.19").then(({ FloatingBall }) => {
        FloatingBall.hide('snapshot');
    }).catch(() => { });
    const { overlay: ov, modal: mo } = initSnapshotUI();
    mo.dataset.zeroSkin = ThemeManager.panelSkin(touchLayout());
    const state = UiStateManager.get();
    applySnapshotModalGeometry(mo, ov, state);
    const isDesktop = window.innerWidth >= 800;
    const isDesktopFloating = isDesktop && state.snapshotWindowMode === 'floating';
    _isOpen = true;
    ov.style.display = 'flex';
    ov.classList.add('open');
    mo.classList.add('open');
    ov.style.visibility = 'visible';
    mo.style.visibility = 'visible';
    mo.style.transform = 'translate3d(0, 0, 0) scale(1)';
    mo.style.opacity = '1';
    ov.style.opacity = '1';
    ov.style.background = 'transparent';
    ov.style.backgroundColor = 'transparent';
    ov.style.pointerEvents = 'none';
    mo.style.pointerEvents = 'auto';
    enableClickOutside();
    requestAnimationFrame(async () => {
        try {
            if (!PresetManager.getPromptManager())
                await getOpenai();
            if (!_isOpen || _lastToggleTime !== now)
                return;
            PresetManager.invalidate();
            let preset = PresetManager.loadSync();
            let listInfo = PresetManager.listNamesSync();
            if (!preset) {
                const res = await Promise.all([PresetManager.load(), PresetManager.listNames()]);
                preset = res[0];
                listInfo = res[1];
            }
            if (!_isOpen || _lastToggleTime !== now)
                return;
            if (!preset) {
                toastr.error(__xT("K69cL5CzFzIx0KUk"));
                closeUI();
                return;
            }
            const activePresetName = preset.name;
            const needsFullRebuild = !_modalBuilt || _isSnapshotDirty || renderedSnapshotRevision !== SnapshotManager.revision || (_lastRenderedPresetName && activePresetName && _lastRenderedPresetName !== activePresetName);
            if (needsFullRebuild) {
                mo.innerHTML = '';
                buildModal(mo, preset, listInfo);
                _modalBuilt = true;
                _isSnapshotDirty = false;
                _lastRenderedPresetName = preset.name;
            }
            else {
                syncModalDynamicState(mo, listInfo);
                const stream = mo.querySelector('.zero-stream-btn');
                if (stream && !stopStreamSync)
                    listenStream(stream, stream.updateState);
            }
            detectPresetRenames().catch(e => console.warn('[Zero] detectPresetRenames background check:', e));
        }
        catch (e) {
            console.error('[Zero] openUI RAF error:', e);
            toastr.error(__xT("zASblZfqu0MdzftG"));
            closeUI();
        }
    });
}
function syncModalDynamicState(modalEl, listInfo) {
    if (!modalEl)
        return;
    const freshList = listInfo || PresetManager.listNamesSync();
    const filteredNames = (freshList.names || []).filter(n => !n.startsWith(__xT("pdc")));
    const select = modalEl.querySelector('.zero-preset-select');
    const activeNativeName = freshList.active || (() => {
        const nativeSelect = document.getElementById('settings_preset_openai');
        return (nativeSelect && nativeSelect.selectedIndex >= 0) ? nativeSelect.options[nativeSelect.selectedIndex].textContent.trim() : null;
    })();
    syncPresetFolderSelect(select, filteredNames, activeNativeName);
    popupChoices(modalEl.querySelector('.zero-header'), [select]);
    const streamBtn = modalEl.querySelector('.zero-stream-btn');
    if (streamBtn) {
        const isStreamOn = StreamManager.isStreamEnabled();
        streamBtn.classList.toggle('active', isStreamOn);
        streamBtn.title = isStreamOn ? __xT("zkiH8OWPO-6S3Tm_0cUHCVdIR4kYxLW3y0cEqkN7MGtMop8bfxv3QK") : __xT("f_wAbaad_mcygBV7smelqfIXNQWtxCqjZXN1dhVaeE6hJO2z");
    }
}
export function toggleUI(forceState) {
    const isCurrentlyOpen = _isOpen && overlay && overlay.classList.contains('open');
    const targetState = typeof forceState === 'boolean' ? forceState : !isCurrentlyOpen;
    if (targetState) {
        openUI();
    }
    else {
        closeUI();
    }
}
export function closeUI() {
    disableClickOutside();
    const now = Date.now();
    if (now - _lastToggleTime < 150 && !_isOpen)
        return;
    _lastToggleTime = now;
    PresetManager.flushNativeRender();
    clearStreamSync();
    clearTimeout(searchDebounceTimer);
    clearTimeout(_scrollSaveTimer);
    if (snapshotFrame)
        cancelAnimationFrame(snapshotFrame);
    if (refreshFrame)
        cancelAnimationFrame(refreshFrame);
    refreshFrame = snapshotFrame = 0;
    revision++;
    if (overlay && modal) {
        modal.querySelector('.zero-header')?.dismissPicker?.();
        const content = modal.querySelector('.zero-content');
        if (content && UiStateManager.getScrollPos('snapshots') !== content.scrollTop) {
            UiStateManager.saveScrollPos('snapshots', content.scrollTop);
            SillyTavern.getContext().saveSettingsDebounced();
        }
        if (searchQuery || modal.querySelector('.zero-search-wrap.expanded,.zero-other-snaps.selecting,.zero-confirm'))
            _isSnapshotDirty = true;
        const state = UiStateManager.get();
        const winMode = state.snapshotWindowMode || 'fixed';
        if (modal && window.innerWidth >= 800 && winMode === 'floating') {
            const r = modal.getBoundingClientRect();
            try {
                localStorage.setItem('zero_snapshot_floating_pos', JSON.stringify({
                    l: Math.round(r.left),
                    t: Math.round(r.top),
                    w: Math.round(r.width),
                    h: Math.round(r.height)
                }));
            }
            catch (e) { }
        }
        _isOpen = false;
        overlay.classList.remove('open');
        modal.classList.remove('open');
        overlay.style.pointerEvents = 'none';
        modal.style.pointerEvents = 'none';
        const offscreenTransform = getOffscreenTransform(state);
        modal.style.transform = offscreenTransform;
        modal.style.opacity = '0';
        overlay.style.opacity = '0';
        setTimeout(() => {
            if (!_isOpen && overlay && modal) {
                overlay.style.visibility = 'hidden';
                modal.style.visibility = 'hidden';
                overlay.style.display = 'none';
            }
        }, 240);
    }
    try {
        HistoryManager.clear();
    }
    catch (e) {
        console.error('[Zero] Failed to clear history:', e);
    }
}
const snapGlyph = path => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`;
function buildModal(modal, preset, listInfo) {
    clearStreamSync();
    clearTimeout(_scrollSaveTimer);
    searchQuery = '';
    if (searchDebounceTimer) {
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = null;
    }
    const select = h('select', { class: 'zero-preset-select' });
    const filteredNames = (listInfo.names || []).filter(n => !n.startsWith(__xT("pdc")));
    syncPresetFolderSelect(select, filteredNames, preset.name);
    select.addEventListener('change', async () => {
        const name = select.value;
        select.disabled = true;
        const contentEl = modal.querySelector('.zero-content');
        if (contentEl) {
            contentEl.style.opacity = '0.5';
            contentEl.style.pointerEvents = 'none';
        }
        try {
            if (!await PresetManager.switchPreset(name))
                throw new Error('Preset switch not confirmed');
            PresetManager.invalidate();
            const newPreset = await PresetManager.load();
            const freshList = PresetManager.listNamesSync();
            if (newPreset?.name !== name)
                throw new Error('Unexpected active preset');
            if (newPreset) {
                modal.innerHTML = '';
                buildModal(modal, newPreset, freshList);
                _modalBuilt = true;
                _isSnapshotDirty = false;
                _lastRenderedPresetName = newPreset.name;
            }
        }
        catch (err) {
            console.error('[Zero] preset switch failed:', err);
            select.value = PresetManager.listNamesSync().active || preset.name;
            globalThis.toastr?.error?.(__xT("yT-b3buzOsHx0KUk"));
            if (contentEl) {
                contentEl.style.opacity = '1';
                contentEl.style.pointerEvents = '';
            }
            select.disabled = false;
        }
    });
    const panel = h('div', { class: 'zero-panel active', 'data-tab': 'snapshots' });
    const enableAnim = UiStateManager.get().searchBarAnimation !== false;
    const searchWrap = h('div', { class: 'zero-search-wrap' + (enableAnim ? '' : ' no-animation') });
    const searchRow1 = h('div', { class: 'zero-search-row1' });
    const searchBtn = h('button', {
        class: 'zero-search-btn',
        title: __xT("a_gkt0"),
        html: snapGlyph('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zm-2 5 6 6'),
        onclick: (e) => {
            e.preventDefault();
            e.stopPropagation();
            const isExpanded = searchWrap.classList.contains('expanded');
            if (isExpanded) {
                collapseSearch();
            }
            else {
                expandSearch();
            }
        }
    });
    const searchInput = h('input', {
        type: 'text',
        class: 'zero-search-input',
        placeholder: __xT("G_iUqWfgzQdENYF85bmQb8Vv"),
        value: searchQuery,
        style: 'font-size: inherit !important;'
    });
    const searchClear = h('button', {
        class: 'zero-search-clear',
        title: __xT("OkjGjz"),
        html: snapGlyph('M6 6l12 12M18 6 6 18'),
        onclick: (e) => {
            e.preventDefault();
            e.stopPropagation();
            searchInput.value = '';
            searchInput.focus();
            triggerSearch('');
        }
    });
    searchRow1.appendChild(searchBtn);
    searchRow1.appendChild(searchInput);
    searchRow1.appendChild(searchClear);
    searchWrap.appendChild(searchRow1);
    searchWrap.classList.add('hide-options');
    function expandSearch() {
        searchWrap.classList.add('expanded');
        const header = modal.querySelector('.zero-header');
        if (header)
            header.classList.add('searching');
        searchBtn.innerHTML = snapGlyph('M21 12H3l7-7M3 12l7 7');
        searchBtn.title = __xT("kD8VWz");
        setTimeout(() => searchInput.focus(), 50);
    }
    function collapseSearch() {
        searchWrap.classList.remove('expanded');
        const header = modal.querySelector('.zero-header');
        if (header)
            header.classList.remove('searching');
        searchBtn.innerHTML = snapGlyph('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zm-2 5 6 6');
        searchBtn.title = __xT("a_gkt0");
        searchInput.value = '';
        triggerSearch('');
    }
    function triggerSearch(val) {
        clearTimeout(searchDebounceTimer);
        if (!panel.isConnected || val === searchQuery)
            return;
        searchQuery = val;
        renderSnapshots(panel, preset, modal, UiStateManager.get().snapshotViewMode === 'other' ? 'other' : 'local');
    }
    searchInput.addEventListener('input', () => {
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => {
            triggerSearch(searchInput.value);
        }, 300);
    });
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            collapseSearch();
        }
    });
    const header = h('div', { class: 'zero-header' });
    import("../preset-manager/window.js?v=1.1.19").then(({ WindowManager }) => {
        const winMode = UiStateManager.get().snapshotWindowMode || 'fixed';
        if (window.innerWidth >= 800 && winMode === 'floating') {
            WindowManager.makeOverlayDraggable(modal, header, () => {
                if (modal) {
                    const r = modal.getBoundingClientRect();
                    try {
                        localStorage.setItem('zero_snapshot_floating_pos', JSON.stringify({
                            l: Math.round(r.left),
                            t: Math.round(r.top),
                            w: Math.round(r.width),
                            h: Math.round(r.height)
                        }));
                    }
                    catch (e) { }
                }
            });
        }
        else if (window.innerWidth >= 800 && winMode === 'docked_right') {
            WindowManager.initDockResizer(modal, 'docked_right', (widthStr) => {
                UiStateManager.save({ snapshotDockRightWidth: widthStr });
                try {
                    localStorage.setItem('zero_snapshot_dock_right_width', widthStr);
                }
                catch (e) { }
            });
        }
        else if (window.innerWidth >= 800 && winMode === 'docked_left') {
            WindowManager.initDockResizer(modal, 'docked_left', (widthStr) => {
                UiStateManager.save({ snapshotDockLeftWidth: widthStr });
                try {
                    localStorage.setItem('zero_snapshot_dock_left_width', widthStr);
                }
                catch (e) { }
            });
        }
    }).catch(() => { });
    const isOpLogEnabled = UiStateManager.get().enablePresetOpLog !== false;
    const windowState = UiStateManager.get().windowState || {};
    const showWinModeBtn = windowState.showWinModeBtn !== false && UiStateManager.get().showWinModeBtn !== false;
    const showWinMinimizeBtn = windowState.showWinMinimizeBtn !== false && UiStateManager.get().showWinMinimizeBtn !== false;
    const headerChildren = [
        select
    ];
    if (window.innerWidth >= 800 && showWinModeBtn) {
        const curWinMode = UiStateManager.get().snapshotWindowMode || 'fixed';
        const winModeIcons = {
            fixed: snapGlyph('M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5'),
            floating: snapGlyph('M7 7h14v14H7zM16 4V2H3v13h1'),
            docked_right: snapGlyph('M3 4h18v16H3zM15 4v16'),
            docked_left: snapGlyph('M3 4h18v16H3zM9 4v16')
        };
        const winModeTitles = {
            fixed: __xT("4C25dCwHBwKyNHeLcLsuv8gJAQ2PnsWlSmX3YEq1IDGca0cdVloGNHheeSUHuz"),
            floating: __xT("yvrRnx1J0wDDA5CCvx-_XP-O8pyVWDBwkCq4ehKrP4uwwTEwPva3AEX_"),
            docked_right: __xT("ARCmIYU76NzrzMyCDrYPBVK4b46EAY0pP0QMuKFmBoHRhhE47bq3QK"),
            docked_left: __xT("PwIlY6rJhI8585SkpanVbxkyvkIt4bk1bIuiCFZ2EsGH_ZMZMI8ZGatSnQr")
        };
        headerChildren.push(h('button', {
            class: 'zero-snapshot-win-mode-btn interactable',
            title: winModeTitles[curWinMode] || winModeTitles.fixed,
            html: winModeIcons[curWinMode] || winModeIcons.fixed,
            onclick: () => {
                const modeOrder = ['fixed', 'floating', 'docked_right', 'docked_left'];
                const curIdx = modeOrder.indexOf(curWinMode);
                const nextMode = modeOrder[(curIdx + 1) % modeOrder.length];
                UiStateManager.save({ snapshotWindowMode: nextMode });
                const modeNames = {
                    fixed: __xT("NbFGyPRQ5LTHc94X"),
                    floating: __xT("w5oiQRZwJg9f-gQBAwZ"),
                    docked_right: __xT("3hysTXvoOXLHc94X"),
                    docked_left: __xT("XbCsTXvoOXLHc94X")
                };
                _lastToggleTime = 0;
                closeUI();
                setTimeout(() => {
                    _lastToggleTime = 0;
                    openUI();
                }, 40);
            }
        }));
    }
    if (showWinMinimizeBtn) {
        headerChildren.push(h('button', {
            class: 'zero-snapshot-min-btn interactable',
            title: __xT("AOzqoI6lEV0p9XjBGCmDVDlOIMW"),
            html: snapGlyph('M4 12h16'),
            onclick: () => {
                minimizeSnapshotUI();
            }
        }));
    }
    if (isOpLogEnabled) {
        headerChildren.push(h('button', {
            class: 'zero-op-log-btn',
            title: __xT("M7l5vkkEzAR_ya6SWwUjCJGGbD8XFtWX19_vD-dM11K"),
            html: snapGlyph('M4 10a8 8 0 1 1 2 8M4 4v6h6m0-3v5l3 2'),
            onclick: () => openOpLogModal((select && select.value) ? select.value : preset.name)
        }));
    }
    const showStreamBtn = UiStateManager.get().showStreamBtn !== false;
    if (showStreamBtn) {
        const isStreamOn = StreamManager.isStreamEnabled();
        const streamBtn = h('button', {
            class: `zero-stream-btn interactable ${isStreamOn ? 'active' : ''}`,
            title: isStreamOn ? __xT("zkiH8OWPO-6S3Tm_0cUHCVdIR4kYxLW3y0cEqkN7MGtMop8bfxv3QK") : __xT("f_wAbaad_mcygBV7smelqfIXNQWtxCqjZXN1dhVaeE6hJO2z"),
            html: snapGlyph('M3 5h12M8 10h13M3 15h12M8 20h13'),
            onclick: async (e) => {
                const btn = e.currentTarget;
                const newState = await StreamManager.setStreamEnabled();
                updateStreamBtnState(btn, newState);
            }
        });
        function updateStreamBtnState(btn, active) {
            if (!btn)
                return;
            if (active) {
                btn.classList.add('active');
                btn.title = __xT("zkiH8OWPO-6S3Tm_0cUHCVdIR4kYxLW3y0cEqkN7MGtMop8bfxv3QK");
            }
            else {
                btn.classList.remove('active');
                btn.title = __xT("f_wAbaad_mcygBV7smelqfIXNQWtxCqjZXN1dhVaeE6hJO2z");
            }
        }
        streamBtn.updateState = updateStreamBtnState;
        listenStream(streamBtn, updateStreamBtnState);
        headerChildren.push(streamBtn);
    }
    headerChildren.push(h('button', {
        class: 'zero-manage-btn',
        title: __xT("1ab4eZfqu0PHjYHE"),
        html: snapGlyph('M3 5h5v5H3zM13 5h8M3 14h5v5H3zM13 14h8M13 19h8M13 10h8'),
        onclick: () => {
            closeUI();
            import("../preset-manager/main.js?v=1.1.19").then(m => m.showPanel());
        }
    }), h('button', {
        class: 'zero-save-btn',
        title: __xT("I1UwtLrDA5JxJDNCBhc"),
        html: snapGlyph('M4 3h13l4 4v14H3V3zM8 3v6h8V3M8 21v-8h8v8'),
        onclick: async (e) => {
            const btn = e.currentTarget;
            const icon = btn.innerHTML;
            if (btn.classList.contains('processing'))
                return;
            btn.classList.add('processing');
            const ok = await PresetManager.save();
            if (ok) {
                btn.innerHTML = snapGlyph('M4 12l5 5L20 6');
                btn.classList.add('zero-save-success');
                setTimeout(() => {
                    btn.innerHTML = icon;
                    btn.classList.remove('zero-save-success', 'processing');
                }, 1500);
            }
            else {
                btn.classList.remove('processing');
                toastr.info(__xT("ytvJLHaMkk5WkFuq59KQOS2Ljp14X0"));
            }
        }
    }), searchWrap, h('button', { class: 'zero-close-btn', title: __xT("dasKRJ_C3YA"), html: snapGlyph('M6 6l12 12M18 6 6 18'), onclick: closeUI }));
    headerChildren.forEach(c => header.appendChild(c));
    modal.appendChild(header);
    popupChoices(header, [select]);
    const content = h('div', { class: 'zero-content' }, panel);
    modal.appendChild(content);
    panel.onkeydown = e => {
        if (e.defaultPrevented || !e.target.matches('.zero-snap-header') || (e.key !== 'Enter' && e.key !== ' '))
            return;
        e.preventDefault();
        e.target.click();
    };
    renderSnapshots(panel, preset, modal, UiStateManager.get().snapshotViewMode === 'other' ? 'other' : 'local');
    content.onscroll = () => {
        clearTimeout(_scrollSaveTimer);
        _scrollSaveTimer = setTimeout(() => {
            if (!_isOpen || !content.isConnected || UiStateManager.getScrollPos('snapshots') === content.scrollTop)
                return;
            UiStateManager.saveScrollPos('snapshots', content.scrollTop);
            SillyTavern.getContext().saveSettingsDebounced();
        }, 400);
    };
    const top = UiStateManager.getScrollPos('snapshots');
    if (top)
        requestAnimationFrame(() => { if (_isOpen && content.isConnected)
            content.scrollTop = top; });
    setupSwipeGestures(modal, overlay, content);
}
function setupSwipeGestures(modalEl, overlayEl, contentEl) {
    if (!modalEl)
        return;
    modalEl.querySelector('.zero-swipe-handle')?.remove();
    const state = UiStateManager.get();
    if (state.enableSwipeGestures === false) {
        return;
    }
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 800;
    if (!hasTouch)
        return;
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let isTracking = false;
    let isDraggingDismiss = false;
    let gestureDirection = null;
    let canPullDown = false;
    let initialScrollTop = 0;
    const modalStyle = state?.snapshotModalStyle || 'center';
    const getDismissDirection = () => {
        if (modalStyle === 'left')
            return 'left';
        if (modalStyle === 'right')
            return 'right';
        if (modalStyle === 'top')
            return 'top';
        return 'bottom';
    };
    const dismissDir = getDismissDirection();
    const findScrollParent = (startNode, boundary) => {
        let node = startNode;
        while (node && node !== boundary && node !== document.body) {
            if (node.scrollHeight > node.clientHeight + 2) {
                const style = window.getComputedStyle(node);
                const overflowY = style.overflowY;
                if (overflowY === 'auto' || overflowY === 'scroll') {
                    return node;
                }
            }
            node = node.parentElement;
        }
        return null;
    };
    let activeScrollParent = null;
    const onTouchStart = (e) => {
        if (e.touches.length !== 1)
            return;
        const t = e.touches[0];
        const target = e.target;
        if (target.closest && target.closest('input, textarea, select, .zero-switch, .zero-slider, .zero-input, .zero-icon-btn, .zero-btn, .zero-range, .zero-group-mgr-drag, .dragging, .zero-confirm, .zero-preview-box')) {
            return;
        }
        if (window.innerWidth >= 800 && state.snapshotWindowMode === 'floating') {
            return;
        }
        startX = t.clientX;
        startY = t.clientY;
        startTime = Date.now();
        isTracking = true;
        isDraggingDismiss = false;
        gestureDirection = null;
        const swipeAction = state.swipeDownAction || 'close';
        activeScrollParent = findScrollParent(target, contentEl || modalEl);
        initialScrollTop = activeScrollParent ? activeScrollParent.scrollTop : (contentEl ? contentEl.scrollTop : 0);
        const isOnHandleOrHeader = !!(target.closest && target.closest('.zero-header'));
        canPullDown = (swipeAction !== 'none') && (isOnHandleOrHeader || (initialScrollTop <= 2));
    };
    const onTouchMove = (e) => {
        if (!isTracking || e.touches.length !== 1)
            return;
        const t = e.touches[0];
        const dx = t.clientX - startX;
        const dy = t.clientY - startY;
        if (!gestureDirection) {
            const absX = Math.abs(dx);
            const absY = Math.abs(dy);
            if (absX < 8 && absY < 8)
                return;
            const swipeAction = UiStateManager.get().swipeDownAction || 'close';
            if (dismissDir === 'bottom' || dismissDir === 'top') {
                if (absY > absX) {
                    if (swipeAction === 'none') {
                        isTracking = false;
                        return;
                    }
                    if (activeScrollParent && activeScrollParent.scrollTop > 2) {
                        canPullDown = false;
                    }
                    if ((dismissDir === 'bottom' && dy > 0 && canPullDown) || (dismissDir === 'top' && dy < 0 && canPullDown)) {
                        gestureDirection = 'vertical';
                        isDraggingDismiss = true;
                    }
                    else {
                        isTracking = false;
                        return;
                    }
                }
                else if (absX > absY * 1.3) {
                    isTracking = false;
                    return;
                }
            }
            else if (dismissDir === 'left' || dismissDir === 'right') {
                if (absX > absY) {
                    if (swipeAction === 'none') {
                        isTracking = false;
                        return;
                    }
                    if ((dismissDir === 'left' && dx < 0) || (dismissDir === 'right' && dx > 0)) {
                        gestureDirection = 'horizontal-dismiss';
                        isDraggingDismiss = true;
                    }
                }
            }
        }
        if (isDraggingDismiss) {
            if (e.cancelable)
                e.preventDefault();
            modalEl.style.transition = 'none';
            const damped = (val) => val <= 80 ? val : 80 + Math.pow(val - 80, 0.85) * 1.5;
            if (dismissDir === 'bottom') {
                const translateY = Math.max(0, dy);
                const dampedY = damped(translateY);
                modalEl.style.transform = `translate3d(0, ${dampedY}px, 0)`;
                if (overlayEl)
                    overlayEl.style.opacity = Math.max(0.2, 1 - dampedY / 400).toString();
            }
            else if (dismissDir === 'top') {
                const translateY = Math.min(0, dy);
                const dampedY = -damped(Math.abs(translateY));
                modalEl.style.transform = `translate3d(0, ${dampedY}px, 0)`;
                if (overlayEl)
                    overlayEl.style.opacity = Math.max(0.2, 1 - Math.abs(dampedY) / 400).toString();
            }
            else if (dismissDir === 'right') {
                const translateX = Math.max(0, dx);
                const dampedX = damped(translateX);
                modalEl.style.transform = `translate3d(${dampedX}px, 0, 0)`;
                if (overlayEl)
                    overlayEl.style.opacity = Math.max(0.2, 1 - dampedX / 400).toString();
            }
            else if (dismissDir === 'left') {
                const translateX = Math.min(0, dx);
                const dampedX = -damped(Math.abs(translateX));
                modalEl.style.transform = `translate3d(${dampedX}px, 0, 0)`;
                if (overlayEl)
                    overlayEl.style.opacity = Math.max(0.2, 1 - Math.abs(dampedX) / 400).toString();
            }
        }
    };
    const onTouchEnd = (e) => {
        if (!isTracking)
            return;
        isTracking = false;
        const elapsed = Math.max(1, Date.now() - startTime);
        if (isDraggingDismiss) {
            modalEl.style.transition = 'transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease';
            if (overlayEl)
                overlayEl.style.transition = 'opacity 0.2s ease';
            const t = e.changedTouches ? e.changedTouches[0] : null;
            const dx = t ? t.clientX - startX : 0;
            const dy = t ? t.clientY - startY : 0;
            let shouldDismiss = false;
            if (dismissDir === 'bottom') {
                const velocity = dy / elapsed;
                shouldDismiss = dy > 90 || (dy > 40 && velocity > 0.45);
            }
            else if (dismissDir === 'top') {
                const velocity = -dy / elapsed;
                shouldDismiss = dy < -90 || (dy < -40 && velocity > 0.45);
            }
            else if (dismissDir === 'right') {
                const velocity = dx / elapsed;
                shouldDismiss = dx > 80 || (dx > 35 && velocity > 0.45);
            }
            else if (dismissDir === 'left') {
                const velocity = -dx / elapsed;
                shouldDismiss = dx < -80 || (dx < -35 && velocity > 0.45);
            }
            if (shouldDismiss) {
                const swipeAction = UiStateManager.get().swipeDownAction || 'close';
                if (swipeAction === 'minimize') {
                    minimizeSnapshotUI();
                }
                else {
                    closeUI();
                }
                setTimeout(() => {
                    modalEl.style.transition = '';
                    if (overlayEl)
                        overlayEl.style.transition = '';
                }, 240);
            }
            else {
                modalEl.style.transform = 'translate3d(0, 0, 0)';
                if (overlayEl)
                    overlayEl.style.opacity = '1';
                setTimeout(() => {
                    modalEl.style.transition = '';
                    if (overlayEl)
                        overlayEl.style.transition = '';
                }, 240);
            }
            isDraggingDismiss = false;
        }
    };
    if (modalEl._zeroSwipeTouchStart) {
        modalEl.removeEventListener('touchstart', modalEl._zeroSwipeTouchStart);
        modalEl.removeEventListener('touchmove', modalEl._zeroSwipeTouchMove);
        modalEl.removeEventListener('touchend', modalEl._zeroSwipeTouchEnd);
        modalEl.removeEventListener('touchcancel', modalEl._zeroSwipeTouchEnd);
    }
    modalEl._zeroSwipeTouchStart = onTouchStart;
    modalEl._zeroSwipeTouchMove = onTouchMove;
    modalEl._zeroSwipeTouchEnd = onTouchEnd;
    modalEl.addEventListener('touchstart', onTouchStart, { passive: true });
    modalEl.addEventListener('touchmove', onTouchMove, { passive: false });
    modalEl.addEventListener('touchend', onTouchEnd, { passive: true });
    modalEl.addEventListener('touchcancel', onTouchEnd, { passive: true });
}
function showLinkageManager(panel, preset, modal) {
    const pName = preset.name;
    const menuBox = h('div', { class: 'zero-confirm' });
    const contentBox = h('div', { class: 'zero-confirm-box zero-group-mgr-box', style: 'max-width: 450px; height: 90vh; display: flex; flex-direction: column;' });
    contentBox.appendChild(h('div', { class: 'zero-confirm-msg', text: __xT("0l-awQf7GPVHjYHE") }));
    const tabContainer = h('div', { class: 'zero-tabs', style: 'margin-bottom: 12px; flex-shrink: 0;' });
    const listTab = h('div', {
        class: 'zero-tab active',
        html: __xT("reSdsCJmTOb14ofbj7wa9L-7yrDFfAHcFfynMaJun59TBwJWBwijzbPj9jm4f5bkHXgPk41qe54p-vkSdLDK6rJPqpwsesSM"),
        onclick: () => switchTab('list')
    });
    const createTab = h('div', {
        class: 'zero-tab',
        html: __xT("0vzALRtHuGrARBrx6HLLoHgsEajayssCq0GZbLOliADxAph2Pw_1dDk8OaPcIoyhey7PvZYIMupyE4cIKtV3A1xgo3CD4SfgJHRU951He0Ft46DDY3xms_4v"),
        onclick: () => switchTab('create')
    });
    tabContainer.appendChild(listTab);
    tabContainer.appendChild(createTab);
    contentBox.appendChild(tabContainer);
    const panelsContainer = h('div', { style: 'flex: 1; min-height: 0; display: flex; flex-direction: column;' });
    const listPanel = h('div', { style: 'display: flex; flex-direction: column; height: 100%; min-height: 0;' });
    const listContainer = h('div', { class: 'zero-group-mgr-list', style: 'overflow-y: auto; flex: 1; border: 1px solid rgba(255,255,255,0.06); border-radius: 6px; background: rgba(0,0,0,0.15); padding: 8px;' });
    listPanel.appendChild(listContainer);
    let sourceSelect = null;
    function renderList() {
        listContainer.innerHTML = '';
        const linkages = LinkageManager.get(pName);
        if (linkages.length === 0) {
            const emptyBtn = h('button', {
                class: 'zero-btn primary',
                style: 'margin-top: 12px; font-size: 12px;',
                text: __xT("lFmXziosxVWG0mCtdxYtH2"),
                onclick: () => switchTab('create')
            });
            const emptyContainer = h('div', { class: 'zero-empty', style: 'padding: 40px 0; display: flex; flex-direction: column; align-items: center; gap: 10px;' }, h('div', { text: __xT("jTaVdOf7GPWxhqQZ"), style: 'opacity: 0.5;' }), emptyBtn);
            listContainer.appendChild(emptyContainer);
            return;
        }
        const grouped = new Map();
        linkages.forEach(l => {
            if (!grouped.has(l.source))
                grouped.set(l.source, []);
            grouped.get(l.source).push(l.target);
        });
        grouped.forEach((targets, source) => {
            const sourcePrompt = preset.prompts.find(p => p.identifier === source);
            const sName = sourcePrompt ? (sourcePrompt.name || sourcePrompt.identifier) : source;
            const card = h('div', {
                style: 'background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); border-radius: 8px; margin-bottom: 10px; overflow: hidden; display: flex; flex-direction: column;'
            });
            const chevron = h('i', { class: 'fa-solid fa-chevron-right', style: 'opacity: 0.5; font-size: 10px; transition: transform 0.2s; flex-shrink: 0;' });
            const cardBody = h('div', { style: 'padding: 4px 6px; display: none; flex-direction: column; gap: 2px; border-top: 1px solid rgba(255,255,255,0.03);' });
            const cardHeader = h('div', {
                style: 'background: rgba(255,255,255,0.02); padding: 8px 12px; display: flex; align-items: center; gap: 8px; justify-content: space-between; cursor: pointer; user-select: none;',
                onclick: (e) => {
                    if (e.target.closest('.interactable'))
                        return;
                    const isCollapsed = cardBody.style.display === 'none';
                    cardBody.style.display = isCollapsed ? 'flex' : 'none';
                    chevron.style.transform = isCollapsed ? 'rotate(90deg)' : 'none';
                }
            }, h('div', { style: 'display: flex; align-items: center; gap: 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;' }, chevron, h('i', { class: 'fa-solid fa-code-fork', style: 'color: var(--SmartThemeQuoteColor); font-size: 12px;' }), h('span', { text: sName, style: 'font-weight: bold; font-size: 13px; color: var(--SmartThemeBodyColor); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;' })), h('span', {
                class: 'interactable',
                style: 'cursor: pointer; font-size: 11px; color: var(--SmartThemeQuoteColor); opacity: 0.8; padding: 2px 6px;',
                text: __xT("phnF8K"),
                onclick: (e) => {
                    e.stopPropagation();
                    sourceSelect.value = source;
                    linkChoices?.sync();
                    switchTab('create');
                }
            }));
            card.appendChild(cardHeader);
            targets.forEach(tgt => {
                const targetPrompt = preset.prompts.find(p => p.identifier === tgt);
                const tName = targetPrompt ? (targetPrompt.name || targetPrompt.identifier) : tgt;
                const targetRow = h('div', {
                    style: 'display: flex; align-items: center; justify-content: space-between; padding: 6px 8px; border-radius: 4px; font-size: 12px; transition: background 0.15s;'
                }, h('div', { style: 'display: flex; align-items: center; gap: 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;' }, h('i', { class: 'fa-solid fa-link', style: 'opacity: 0.4; font-size: 10px;' }), h('span', { text: tName, style: 'overflow: hidden; text-overflow: ellipsis; white-space: nowrap;' })), h('i', {
                    class: 'fa-solid fa-trash-can interactable',
                    style: 'cursor: pointer; opacity: 0.4; transition: opacity 0.15s; font-size: 11px; padding: 2px 4px;',
                    onclick: (e) => {
                        e.stopPropagation();
                        LinkageManager.remove(pName, source, tgt);
                        renderList();
                    }
                }));
                targetRow.addEventListener('mouseenter', () => {
                    targetRow.style.background = 'rgba(255,255,255,0.04)';
                    targetRow.querySelector('.fa-trash-can').style.opacity = '0.9';
                });
                targetRow.addEventListener('mouseleave', () => {
                    targetRow.style.background = 'transparent';
                    targetRow.querySelector('.fa-trash-can').style.opacity = '0.4';
                });
                cardBody.appendChild(targetRow);
            });
            card.appendChild(cardBody);
            listContainer.appendChild(card);
        });
    }
    const createPanel = h('div', { style: 'display: none; flex-direction: column; gap: 10px; height: 100%; min-height: 0;' });
    sourceSelect = h('select', { class: 'zero-preset-select', style: 'width: 100%;' });
    const targetContainer = h('div', {
        style: 'flex: 1; overflow-y: auto; border: 1px solid rgba(255,255,255,0.06); padding: 4px; border-radius: 6px; background: rgba(0,0,0,0.15); display: flex; flex-direction: column; gap: 2px;'
    });
    preset.prompts.forEach(p => {
        const name = p.name || p.identifier;
        sourceSelect.appendChild(h('option', { value: p.identifier, text: name }));
        const targetRow = h('label', { style: 'display: flex; align-items: center; gap: 8px; font-size: 12px; cursor: pointer; padding: 6px 8px; border-radius: 4px; transition: background 0.15s, border-color 0.15s; border-left: 3px solid transparent;' }, h('input', { type: 'checkbox', class: 'zero-linkage-target-cb', value: p.identifier }), h('span', { text: name, style: 'overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;' }));
        targetRow.querySelector('input').addEventListener('change', (e) => {
            targetRow.style.borderLeftColor = e.target.checked ? 'var(--SmartThemeQuoteColor)' : 'transparent';
            targetRow.style.background = e.target.checked ? 'rgba(123, 140, 222, 0.08)' : 'transparent';
        });
        targetRow.addEventListener('mouseenter', () => {
            const input = targetRow.querySelector('input');
            if (!input.disabled && !input.checked) {
                targetRow.style.background = 'rgba(255,255,255,0.04)';
            }
        });
        targetRow.addEventListener('mouseleave', () => {
            const input = targetRow.querySelector('input');
            if (!input.checked) {
                targetRow.style.background = 'transparent';
            }
        });
        targetContainer.appendChild(targetRow);
    });
    function updateTargetAvailability() {
        const srcVal = sourceSelect.value;
        const linkages = LinkageManager.get(pName);
        const currentTargets = new Set(linkages.filter(l => l.source === srcVal).map(l => l.target));
        const cbs = targetContainer.querySelectorAll('.zero-linkage-target-cb');
        cbs.forEach(cb => {
            const label = cb.closest('label');
            if (cb.value === srcVal) {
                cb.checked = false;
                cb.disabled = true;
                label.style.opacity = '0.2';
                label.style.pointerEvents = 'none';
                label.style.background = 'transparent';
                label.style.borderLeftColor = 'transparent';
            }
            else {
                cb.disabled = false;
                label.style.opacity = '1';
                label.style.pointerEvents = 'auto';
                cb.checked = currentTargets.has(cb.value);
                label.style.borderLeftColor = cb.checked ? 'var(--SmartThemeQuoteColor)' : 'transparent';
                label.style.background = cb.checked ? 'rgba(123, 140, 222, 0.08)' : 'transparent';
            }
        });
    }
    sourceSelect.addEventListener('change', updateTargetAvailability);
    setTimeout(updateTargetAvailability, 0);
    let searchQuery = '';
    let searchScopeName = true;
    let searchScopeContent = true;
    let searchDebounceTimer = null;
    function filterTargets(query) {
        const labels = targetContainer.querySelectorAll('label');
        labels.forEach(label => {
            const pId = label.querySelector('input').value;
            const p = preset.prompts.find(x => x.identifier === pId);
            if (!p) {
                label.style.display = 'none';
                return;
            }
            if (!query) {
                label.style.display = 'flex';
                return;
            }
            let matches = false;
            if (searchScopeName) {
                const name = (p.name || p.identifier || '').toLowerCase();
                if (name.includes(query))
                    matches = true;
            }
            if (searchScopeContent && !matches) {
                const content = (p.content || '').toLowerCase();
                if (content.includes(query))
                    matches = true;
            }
            label.style.display = matches ? 'flex' : 'none';
        });
    }
    function toggleAllTargets(check) {
        const cbs = targetContainer.querySelectorAll('.zero-linkage-target-cb');
        cbs.forEach(cb => {
            const label = cb.closest('label');
            if (!cb.disabled && label.style.display !== 'none') {
                cb.checked = check;
                label.style.borderLeftColor = check ? 'var(--SmartThemeQuoteColor)' : 'transparent';
                label.style.background = check ? 'rgba(123, 140, 222, 0.08)' : 'transparent';
            }
        });
    }
    const sourceSection = h('div', {
        style: 'background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); border-radius: 8px; padding: 8px 12px; display: flex; flex-direction: column; gap: 6px; flex-shrink: 0;'
    }, h('div', { style: 'display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--SmartThemeEmColor); font-weight: bold;' }, h('i', { class: 'fa-solid fa-arrow-turn-down', style: 'color: var(--SmartThemeQuoteColor);' }), h('span', { text: __xT("n3L1uzO_M4_SvIQhSqvdBmQS") })), sourceSelect);
    const linkChoices = popupChoices(contentBox, [sourceSelect]);
    const enableAnim = UiStateManager.get().searchBarAnimation !== false;
    const searchWrap = h('div', { class: 'zero-search-wrap' + (enableAnim ? '' : ' no-animation') });
    const searchRow1 = h('div', { class: 'zero-search-row1' });
    const searchBtn = h('button', {
        class: 'zero-search-btn',
        title: __xT("a_gkt0"),
        html: '<i class="fa-solid fa-magnifying-glass"></i>',
        onclick: (e) => {
            e.preventDefault();
            e.stopPropagation();
            const isExpanded = searchWrap.classList.contains('expanded');
            if (isExpanded) {
                collapseSearch();
            }
            else {
                expandSearch();
            }
        }
    });
    const searchInput = h('input', {
        type: 'text',
        class: 'zero-search-input',
        placeholder: __xT("pneg8rYKjCLjhnzjKTKmrmNZejK"),
        style: 'font-size: inherit !important;'
    });
    const searchClear = h('button', {
        class: 'zero-search-clear',
        title: __xT("OkjGjz"),
        html: '<i class="fa-solid fa-xmark"></i>',
        onclick: (e) => {
            e.preventDefault();
            e.stopPropagation();
            searchInput.value = '';
            triggerSearch('');
        }
    });
    searchRow1.appendChild(searchBtn);
    searchRow1.appendChild(searchInput);
    searchRow1.appendChild(searchClear);
    let nameBtn = null;
    let contentBtn = null;
    let targetSection = null;
    const searchRow2 = h('div', { class: 'zero-search-row2' }, h('span', { class: 'zero-search-opt-label', text: __xT("xULeRQ0DUx1jsz") }), h('button', {
        class: 'zero-chip zero-search-opt-btn name-btn' + (searchScopeName ? ' active' : ''),
        text: __xT("-uyl-0"),
        onclick: (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (searchScopeName && !searchScopeContent)
                return;
            searchScopeName = !searchScopeName;
            if (nameBtn)
                nameBtn.classList.toggle('active', searchScopeName);
            triggerSearch(searchInput.value);
        }
    }), h('button', {
        class: 'zero-chip zero-search-opt-btn content-btn' + (searchScopeContent ? ' active' : ''),
        text: __xT("XuaU9K"),
        onclick: (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (searchScopeContent && !searchScopeName)
                return;
            searchScopeContent = !searchScopeContent;
            if (contentBtn)
                contentBtn.classList.toggle('active', searchScopeContent);
            triggerSearch(searchInput.value);
        }
    }));
    searchWrap.appendChild(searchRow1);
    searchWrap.appendChild(searchRow2);
    nameBtn = searchRow2.querySelector('.name-btn');
    contentBtn = searchRow2.querySelector('.content-btn');
    function expandSearch() {
        searchWrap.classList.add('expanded');
        const titleEl = targetSection.querySelector('.target-title');
        const actionsEl = targetSection.querySelector('.target-quick-actions');
        if (enableAnim) {
            if (titleEl) {
                titleEl.style.opacity = '0';
                setTimeout(() => { titleEl.style.display = 'none'; }, 200);
            }
            if (actionsEl) {
                actionsEl.style.opacity = '0';
                setTimeout(() => { actionsEl.style.display = 'none'; }, 200);
            }
        }
        else {
            if (titleEl)
                titleEl.style.display = 'none';
            if (actionsEl)
                actionsEl.style.display = 'none';
        }
        searchBtn.innerHTML = '<i class="fa-solid fa-arrow-left"></i>';
        searchBtn.title = __xT("kD8VWz");
        setTimeout(() => searchInput.focus(), 50);
    }
    function collapseSearch() {
        searchWrap.classList.remove('expanded');
        const titleEl = targetSection.querySelector('.target-title');
        const actionsEl = targetSection.querySelector('.target-quick-actions');
        if (enableAnim) {
            if (titleEl) {
                titleEl.style.display = 'flex';
                setTimeout(() => { titleEl.style.opacity = '1'; }, 50);
            }
            if (actionsEl) {
                actionsEl.style.display = 'flex';
                setTimeout(() => { actionsEl.style.opacity = '1'; }, 50);
            }
        }
        else {
            if (titleEl) {
                titleEl.style.display = 'flex';
                titleEl.style.opacity = '1';
            }
            if (actionsEl) {
                actionsEl.style.display = 'flex';
                actionsEl.style.opacity = '1';
            }
        }
        searchBtn.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i>';
        searchBtn.title = __xT("a_gkt0");
        searchInput.value = '';
        triggerSearch('');
    }
    function triggerSearch(val) {
        searchQuery = val.trim().toLowerCase();
        filterTargets(searchQuery);
    }
    searchInput.addEventListener('input', () => {
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => {
            triggerSearch(searchInput.value);
        }, 1000);
    });
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            collapseSearch();
        }
    });
    targetSection = h('div', {
        style: 'background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); border-radius: 8px; padding: 10px; display: flex; flex-direction: column; gap: 8px; flex: 1; min-height: 0;'
    }, h('div', { style: 'display: flex; align-items: center; justify-content: space-between; flex-shrink: 0; min-height: 28px; position: relative; overflow: hidden;' }, h('div', { class: 'target-title', style: 'display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--SmartThemeEmColor); font-weight: bold; transition: opacity 0.2s;' }, h('i', { class: 'fa-solid fa-list-check', style: 'color: var(--SmartThemeQuoteColor);' }), h('span', { text: __xT("n0tfuvJLttFijOrRYEsVWilvwU0") })), searchWrap, h('div', { class: 'target-quick-actions', style: 'display: flex; gap: 8px; font-size: 11px; align-items: center; transition: opacity 0.2s;' }, h('span', {
        text: __xT("vNp5f2"),
        class: 'interactable',
        style: 'cursor: pointer; color: var(--SmartThemeQuoteColor);',
        onclick: () => toggleAllTargets(true)
    }), h('span', {
        text: __xT("OkjP-z"),
        class: 'interactable',
        style: 'cursor: pointer; opacity: 0.6;',
        onclick: () => toggleAllTargets(false)
    }))), targetContainer);
    const createForm = h('div', { style: 'display: flex; flex-direction: column; gap: 10px; flex: 1; min-height: 0;' }, sourceSection, targetSection, h('button', {
        class: 'zero-btn primary',
        style: 'width: 100%; justify-content: center; flex-shrink: 0; padding: 8px 0; font-weight: bold;',
        html: __xT("I-Sl22dw7N9pGXPdmj_kIX_76ChqhkErXVfPeOvI2SUiK_-f8DlK8WBAMBLqHfyz5A1MRhFLHwAV3tOZOrhSCFKGEx7NapN4EnM_M68Sj-pggmjTVrC1YCws_zc"),
        onclick: () => {
            const src = sourceSelect.value;
            const cbs = targetContainer.querySelectorAll('.zero-linkage-target-cb');
            const checkedTgts = [];
            const uncheckedTgts = [];
            cbs.forEach(cb => {
                if (cb.disabled)
                    return;
                if (cb.checked) {
                    checkedTgts.push(cb.value);
                }
                else {
                    uncheckedTgts.push(cb.value);
                }
            });
            let added = 0;
            let removed = 0;
            const currentLinkages = LinkageManager.get(pName);
            checkedTgts.forEach(tgt => {
                if (!currentLinkages.some(l => l.source === src && l.target === tgt)) {
                    LinkageManager.add(pName, src, tgt);
                    added++;
                }
            });
            uncheckedTgts.forEach(tgt => {
                if (currentLinkages.some(l => l.source === src && l.target === tgt)) {
                    LinkageManager.remove(pName, src, tgt);
                    removed++;
                }
            });
            if (added > 0 || removed > 0) {
                toastr.success(`${__xT("3Rzz6v1ZQYFaOhLjMe0FXgwqENvP0Rmx")}${added}${__xT("2QdWd3BdlLNW-Vb8")}${removed}${__xT("3Fx08S-T")}`);
                switchTab('list');
            }
            else {
                toastr.info(__xT("XDQ3Qo7LoX_ulsgku9A3S0gz"));
            }
        }
    }));
    createPanel.appendChild(createForm);
    panelsContainer.appendChild(listPanel);
    panelsContainer.appendChild(createPanel);
    contentBox.appendChild(panelsContainer);
    function switchTab(tabId) {
        if (tabId === 'list') {
            listTab.classList.add('active');
            createTab.classList.remove('active');
            listPanel.style.display = 'flex';
            createPanel.style.display = 'none';
            setTimeout(renderList, 0);
        }
        else {
            listTab.classList.remove('active');
            createTab.classList.add('active');
            listPanel.style.display = 'none';
            createPanel.style.display = 'flex';
            setTimeout(updateTargetAvailability, 0);
        }
    }
    renderList();
    contentBox.appendChild(h('div', { class: 'zero-confirm-btns', style: 'margin-top:16px; flex-shrink: 0;' }, h('button', {
        class: 'zero-btn',
        text: __xT("rRFqj0"),
        onclick: (e) => {
            e.stopPropagation();
            menuBox.remove();
        }
    })));
    menuBox.appendChild(contentBox);
    menuBox.addEventListener('pointerdown', (e) => e.stopPropagation());
    menuBox.addEventListener('click', (e) => {
        if (e.target === menuBox) {
            e.stopPropagation();
            menuBox.remove();
        }
    });
    modal.appendChild(menuBox);
}
function renderSnapshots(panel, preset, modal, viewMode = 'local') {
    renderedSnapshotRevision = SnapshotManager.revision;
    _currentPreset = preset;
    _currentModal = modal;
    panel.innerHTML = '';
    const changeScope = mode => {
        if (viewMode === mode)
            return;
        UiStateManager.save({ snapshotViewMode: mode });
        renderSnapshots(panel, preset, modal, mode);
    };
    const headerRow = h('div', { class: 'zero-snapshot-toolbar' }, h('div', { class: 'zero-snapshot-toolbar-main' }, h('div', { class: 'zero-snapshot-toolbar-scopes', role: 'group', 'aria-label': __xT("JaACMkFu04x") }, h('button', { type: 'button', class: 'zero-snapshot-toolbar-control', 'aria-pressed': String(viewMode === 'local'), text: __xT("SaA0lHvPyhr"), onclick: () => changeScope('local') }), h('button', { type: 'button', class: 'zero-snapshot-toolbar-control', 'aria-pressed': String(viewMode === 'other'), text: __xT("rTsYKHvPyhr"), onclick: () => changeScope('other') })), h('button', { type: 'button', class: 'zero-snapshot-toolbar-control zero-snapshot-toolbar-new', title: __xT("PA5639_C3YA"), html: __xT("q1G3YMpIRe9bSTNRXWRxy2vAKOYynBDhyfEpmHyaOZZM2SF6-2ZIt_K5sFYlRvOqHWRhWRfQe3NRh4WI4Xpt3625rh-I4xKTaA2ksjoOJ9TwlBnZ41BSKie_faqqMpVZJKTHrCZFg-363dWPEgLwm6A24uc-GV9CPoVKBgorEOqUTM1H1ks9j_Oqx0Bu6CX1ihpcTE4PwNAJSmmwYfursmac7UVeD6HFSieZ9BipcvFgGDTcnQi1d1TRvh0Of1Kd1kMjPWeaZ6ZXWyjVnRyuOTvLBBxpcDUx"), onclick: () => {
            showPrompt(modal, __xT("JaACMkIXODb"), __xT("RGbFJklT") + formatDate(Date.now()), async (name) => {
                await SnapshotManager.create(name, preset);
                if (viewMode !== 'local')
                    changeScope('local');
                else
                    renderSnapshots(panel, preset, modal, viewMode);
            });
        } })), h('div', { class: 'zero-snapshot-toolbar-actions', role: 'group', 'aria-label': __xT("JaACMfIgCx1") }, viewMode === 'local' ? h('button', { type: 'button', class: 'zero-snapshot-toolbar-control', title: __xT("JaACMkgl1DW"), 'aria-label': __xT("JaACMkgl1DW"), html: __xT("pjYLt4Vh90sR2vVinGduth9rxBLLmVcv2narPfBkbbzVk4G0mArDBC3oUAzsI7zcA-a7uk-K-jO5HTv6sAQEu3ATTi_IePyAT9mtAsyObkzrkNMZPrvN61VRuk0QUcPUlMuyQb1gqCss4-p__GwkPGsCQkWp5xsLF3Wx8pttst30petu2qIDm0"), onclick: () => showSnapshotGroupManager(panel, preset, modal) }) : null, h('button', { type: 'button', class: 'zero-snapshot-toolbar-control', title: __xT("bq9_lO83N91"), text: __xT("SD-nVz"), onclick: () => showLinkageManager(panel, preset, modal) }), h('button', { type: 'button', class: 'zero-snapshot-toolbar-control', title: __xT("QCuuPqfU3fA"), 'aria-label': __xT("QCuuPqfU3fA"), html: __xT("vuuKES4JcLmy00zgqtd_B9jay-Nwru_Dz6hY4pTK_-vd-Z3QaD9whVlosUKHQPtrN5YbhjUcuDxYrTwqFseX9UmMOAGVdOQdSzEtwIMRcpvflCMPMImUVdLI4Vg09TDPGyalg_Zu42FoXyxEJQI_GaVnx2H6n2uON4dcP-slLxZ6vY0BZfjR2IcbsBNL7TE73hDTrYGt"), onclick: () => showSnapshotMigrationModal(preset, null, modal) })));
    panel.appendChild(headerRow);
    const query = searchQuery ? searchQuery.trim().toLowerCase() : '';
    let snaps = viewMode === 'local' ? SnapshotManager.list(preset.name) : SnapshotManager.list().filter(s => s.presetName !== preset.name);
    if (query) {
        snaps = snaps.filter(s => (s.name || '').toLowerCase().includes(query) ||
            (viewMode === 'other' && (s.presetName || '').toLowerCase().includes(query)));
    }
    if (snaps.length === 0) {
        if (viewMode === 'local' && !query) {
            const emptyEl = h('div', { class: 'zero-empty', text: __xT("Lk_RGUoRP3PkJzskMd3QBz") });
            panel.appendChild(emptyEl);
            const similarPresetName = findMostSimilarPresetWithSnapshots(preset.name);
            if (similarPresetName) {
                const banner = h('div', { class: 'zero-migration-banner' }, h('div', { class: 'zero-migration-banner-text' }, h('i', { class: 'fa-solid fa-lightbulb', style: 'color: var(--SmartThemeEmColor); margin-right: 6px;' }), `${__xT("yhchavFRtqpnhTIjUv4ImQRcTqbDvDuhSTy7IVaY9r52BK")}${similarPresetName}${__xT("Y6hfgBeZpzybp1qBpfayJErpJ9PbAz")}`), h('button', {
                    class: 'zero-btn primary sm',
                    text: __xT("CFkv2xPPlL32zdOM"),
                    onclick: () => {
                        showSnapshotMigrationModal(preset, similarPresetName, modal);
                    }
                }));
                panel.appendChild(banner);
            }
        }
        else {
            panel.appendChild(h('div', { class: 'zero-empty', text: query ? __xT("7siWHLjCGUJC0dwPUYb") : __xT("zo615BevAxbioUsM5pB9pNJ7vwZQ3K") }));
        }
        return;
    }
    if (viewMode === 'local') {
        const sGroups = SnapshotGroupManager.get(preset.name);
        const assigned = new Map(), ungroupedSnaps = [];
        const grouped = sGroups.map(g => {
            const rows = [];
            for (const id of new Set(g.sids)) {
                if (!assigned.has(id))
                    assigned.set(id, []);
                assigned.get(id).push(rows);
            }
            return rows;
        });
        for (const snap of snaps) {
            const buckets = assigned.get(snap.id);
            if (buckets)
                for (const bucket of buckets)
                    bucket.push(snap);
            else
                ungroupedSnaps.push(snap);
        }
        sGroups.forEach((g, index) => {
            const groupSnaps = grouped[index];
            if (query && groupSnaps.length === 0)
                return;
            const collapsed = g.col;
            const groupEl = h('div', { class: 'zero-group zero-snapshot-group', 'data-sgid': g.id }, h('div', { class: 'zero-group-header zero-snap-group-header', onclick: () => toggleSnapshotGroup(groupEl, preset.name, g.id) }, h('i', { class: 'fa-solid fa-chevron-down chevron' + (collapsed ? ' collapsed' : '') }), h('span', { class: 'zero-group-title', text: g.name }), h('span', { class: 'zero-group-count', text: `${groupSnaps.length}${__xT("VoVlK9_C3YA")}` })), h('div', { class: 'zero-group-body' + (collapsed ? ' collapsed' : '') }, h('div', { class: 'zero-group-inner zero-snap-group-inner', style: 'padding: 8px 10px 4px;' })));
            if (collapsed)
                groupEl.pendingSnaps = groupSnaps;
            panel.appendChild(groupEl);
            if (!collapsed) {
                const inner = groupEl.querySelector('.zero-snap-group-inner');
                groupSnaps.forEach(snap => {
                    inner.appendChild(buildSnapCard(snap, preset, panel, modal, viewMode));
                });
            }
        });
        if (ungroupedSnaps.length > 0) {
            const hasGroups = sGroups.length > 0;
            if (hasGroups) {
                const collapsed = UiStateManager.get().ungroupedCol || false;
                const groupEl = h('div', { class: 'zero-group zero-snapshot-group', 'data-sgid': '__ungrouped' }, h('div', { class: 'zero-group-header zero-snap-group-header', onclick: () => toggleSnapshotGroup(groupEl, preset.name, '__ungrouped') }, h('i', { class: 'fa-solid fa-chevron-down chevron' + (collapsed ? ' collapsed' : '') }), h('span', { class: 'zero-group-title', text: __xT("NKklG9u4") }), h('span', { class: 'zero-group-count', text: `${ungroupedSnaps.length}${__xT("VoVlK9_C3YA")}` })), h('div', { class: 'zero-group-body' + (collapsed ? ' collapsed' : '') }, h('div', { class: 'zero-group-inner zero-snap-group-inner', style: 'padding: 8px 10px 4px;' })));
                if (collapsed)
                    groupEl.pendingSnaps = ungroupedSnaps;
                panel.appendChild(groupEl);
                if (!collapsed) {
                    const inner = groupEl.querySelector('.zero-snap-group-inner');
                    ungroupedSnaps.forEach(snap => {
                        inner.appendChild(buildSnapCard(snap, preset, panel, modal, viewMode));
                    });
                }
            }
            else {
                const container = h('div', { style: 'padding: 4px 2px 0;' });
                ungroupedSnaps.forEach(snap => {
                    container.appendChild(buildSnapCard(snap, preset, panel, modal, viewMode));
                });
                panel.appendChild(container);
            }
        }
    }
    else {
        const container = h('div', { class: 'zero-other-snaps', style: 'padding: 4px 2px 0;' });
        const cards = snaps.map(snap => buildSnapCard(snap, preset, panel, modal, viewMode));
        for (const card of cards)
            container.appendChild(card);
        installSnapshotSelection(headerRow, container, cards, snaps, panel, preset, modal, !!query);
        panel.appendChild(container);
    }
}
function installSnapshotSelection(header, container, cards, snaps, panel, preset, modal, filtered) {
    const actions = header.querySelector('.zero-snapshot-toolbar-actions');
    const selected = new Set();
    let active = false, last = -1;
    const control = (text, onclick) => h('button', { type: 'button', class: 'zero-snapshot-toolbar-control', text, onclick });
    const start = control(__xT("aTPhTlVl3_x"), () => setMode(true));
    const count = h('span', { role: 'status' });
    const all = control('', () => {
        const on = selected.size !== snaps.length;
        cards.forEach((_, i) => mark(i, on));
        last = -1;
        update();
    });
    const remove = control(__xT("WNWGjz"), () => {
        if (!selected.size || modal.querySelector('.zero-confirm'))
            return;
        const picked = [...selected].map(i => snaps[i]);
        const full = picked.filter(s => s.library).length;
        const preview = picked.slice(0, 4).map(s => esc(s.presetName) + ' / ' + esc(s.name)).join('\n');
        const more = picked.length > 4 ? __xT("-yEDlSPykZz") + (picked.length - 4) + __xT("Wi0UJ2") : '';
        const warning = full ? __xT("vgdL2F5ZBImaG4b8") + full + __xT("cizQu8_SA0mBBjUPzVhOyg0e") : '';
        showConfirm(modal, __xT("-pgntXfL6xfGhSkYAMOuhK") + picked.length + __xT("uwGzXLi6Ev2dQ0") + warning + '\n' + preview + more + __xT("RACcePYOdoVkShp4gh4uupO35VdACQVhEoe7t2"), () => {
            if (!bar.isConnected || !active || !panel.classList.contains('active'))
                return;
            try {
                SnapshotManager.deleteOthers(preset.name, picked);
                toastr.success(__xT("ITIPl-vikZz") + picked.length + __xT("-0BQAxHgYJaJdKo-cUVRXz"));
            }
            catch (err) {
                toastr.warning(err.message);
            }
            const fresh = PresetManager.cached();
            if (!fresh || fresh.name === preset.name)
                renderSnapshots(panel, preset, modal, 'other');
        });
    });
    remove.classList.add('zero-snap-delete-selected');
    const cancel = control(__xT("kFmLF0"), () => setMode(false));
    const bar = h('div', { class: 'zero-snap-selection', role: 'group', 'aria-label': __xT("5bjKKRCz0XBaQdVm") }, all, count, cancel, remove);
    bar.hidden = true;
    actions.appendChild(start);
    header.appendChild(bar);
    function update() {
        count.textContent = __xT("2idx-_lT") + selected.size;
        all.textContent = selected.size === snaps.length ? __xT("ATapxG43nkz") : filtered ? __xT("Y6HhTxp9vCZ") : __xT("vNp5f2");
        remove.disabled = !selected.size;
    }
    function mark(i, on) {
        if (on === selected.has(i))
            return;
        if (on)
            selected.add(i);
        else
            selected.delete(i);
        cards[i].setAttribute('aria-checked', String(on));
    }
    function setMode(on) {
        active = on;
        last = -1;
        selected.clear();
        actions.hidden = on;
        bar.hidden = !on;
        container.classList.toggle('selecting', on);
        header.classList.toggle('selecting', on);
        cards.forEach((card, i) => {
            card.firstElementChild.tabIndex = on ? -1 : 0;
            if (on) {
                card.dataset.pickIndex = i;
                card.setAttribute('role', 'checkbox');
                card.setAttribute('aria-checked', 'false');
                card.tabIndex = 0;
            }
            else {
                for (const attr of ['role', 'aria-checked', 'tabindex', 'data-pick-index'])
                    card.removeAttribute(attr);
            }
        });
        update();
        (on ? all : start).focus({ preventScroll: true });
    }
    function select(event) {
        if (!active)
            return;
        const card = event.target.closest('[data-pick-index]');
        if (!card)
            return;
        event.preventDefault();
        event.stopPropagation();
        const i = Number(card.dataset.pickIndex), on = !selected.has(i);
        const from = event.shiftKey && last >= 0 ? last : i;
        for (let k = Math.min(i, from); k <= Math.max(i, from); k++)
            mark(k, on);
        last = i;
        update();
    }
    container.addEventListener('click', select, true);
    function keydown(e) {
        if (!active)
            return;
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            setMode(false);
        }
        else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
            e.preventDefault();
            e.stopPropagation();
            if (selected.size !== snaps.length)
                all.click();
        }
        else if (e.key === ' ' || e.key === 'Enter')
            select(e);
    }
    container.addEventListener('keydown', keydown);
    bar.addEventListener('keydown', keydown);
}
function buildSnapCard(snap, preset, panel, modal, viewMode) {
    const card = h('div', { class: 'zero-snap' });
    const snapHeader = h('div', { class: 'zero-snap-header', role: 'button', tabindex: 0, 'aria-expanded': 'false' }, h('span', { class: 'zero-snap-name', text: snap.name }), h('span', { class: 'zero-snap-meta', text: `${snap.presetName}${__xT("3FDRl_lT")}${formatDate(snap.ts)}` }));
    const body = h('div', { class: 'zero-snap-body' });
    let expanded = false;
    snapHeader.addEventListener('click', () => {
        expanded = !expanded;
        snapHeader.setAttribute('aria-expanded', String(expanded));
        body.classList.toggle('expanded', expanded);
        if (expanded) {
            body.innerHTML = '';
            renderSnapshotDiff(body, snap, preset);
        }
    });
    const isOther = snap.presetName !== preset.name;
    const applyIcon = h('i', { class: 'fa-solid fa-check' });
    const overwriteIcon = h('i', { class: 'fa-solid fa-sync' });
    const btnRow = h('div', { class: 'zero-snap-actions' }, h('button', { class: 'zero-btn', title: __xT("_Nfn00"), onclick: () => {
            if (isOther) {
                showConfirm(modal, `${__xT("oB6zzzInS4QfQudWq0kvWK")}${snap.presetName}${__xT("p7O9LocsN3GYWfXm1VBCamWaWR1JvKRbsSouGMjrI-u-D2")}`, () => {
                    triggerIconAnimation(applyIcon, 'zero-anim-apply');
                    setTimeout(() => {
                        const contentEl = modal.querySelector('.zero-content');
                        if (contentEl)
                            contentEl.innerHTML = __xT("dr7aLkQPnaVZWS2txdZEMHHhS1mSSbRYuTdX_1UKTKEFE_XwixzDAKtxIyzU7KNJWbMkC1FN1CvwxNl42o93Wpjo_dfeC_xUO60lsJRQZdb8BqcTMfFphzheoJoPMtfkryZ0V-fmjdtCgssAt_tk0q3CCebXPfj0KLZucnAs4woiFX1j4VwjQEifUrZNKWhuUg9JU2bZlAhqht07c78F3zpascvwt6G_g925U3cuhArv2HsxHeA63bKTWs0N0c426j_n9VAdtqICHXEe5eJyKsCqU3JCTQPWjoZP3toMxVPzMrCmcLMbQ3eOpVg5UjoWT0HTA19DEf72ptWZRE42X-64XewUrL2BBB0EdhzzNzBPmluaIb__G7A4JPagjHOndRmUWOeARU4eQiQ_uCEpT-EymDWVOU3lVCUR_SZhz-UnBRTI2QkqoVbCGV7UuK");
                        requestAnimationFrame(() => {
                            setTimeout(async () => {
                                try {
                                    if (!await PresetManager.switchPreset(snap.presetName))
                                        throw new Error('Preset switch not confirmed');
                                    const nextPreset = await PresetManager.load();
                                    if (nextPreset?.name !== snap.presetName)
                                        throw new Error('Snapshot target mismatch');
                                    await SnapshotManager.apply(snap, nextPreset);
                                    if (UiStateManager.get().toastOnSnapshotSwitch === true) {
                                        toastr.success(`${__xT("3bCIeuETid89qJ3s")}${snap.name}${__xT("ar3")}`);
                                    }
                                    const newList = await PresetManager.listNames();
                                    modal.innerHTML = '';
                                    buildModal(modal, nextPreset, newList);
                                    _lastRenderedPresetName = nextPreset.name;
                                }
                                catch (e) {
                                    toastr.error(__xT("zDJqJmmJIVwh0VBe0vx1jCx3Zlvc0tyw"));
                                    console.error(e);
                                    const current = await PresetManager.load();
                                    if (current && modal.isConnected) {
                                        modal.innerHTML = '';
                                        buildModal(modal, current, PresetManager.listNamesSync());
                                    }
                                }
                            }, 10);
                        });
                    }, 400);
                }, true);
            }
            else {
                showConfirm(modal, `${__xT("Yr9oMMi6Ev2stz")}${snap.name}${__xT("oHoliuu_uDIotIaIY-9WcGj_qS9X9bEW")}`, async () => {
                    try {
                        triggerIconAnimation(applyIcon, 'zero-anim-apply');
                        const startTime = Date.now();
                        await SnapshotManager.apply(snap, preset);
                        if (UiStateManager.get().toastOnSnapshotSwitch === true) {
                            toastr.success(`${__xT("3bCIeuETid89qJ3s")}${snap.name}${__xT("ar3")}`);
                        }
                        const p = await PresetManager.load();
                        const elapsed = Date.now() - startTime;
                        const delay = Math.max(0, 600 - elapsed);
                        if (delay > 0)
                            await new Promise(r => setTimeout(r, delay));
                        if (_isOpen && card.isConnected && p?.name === preset.name && !modal.querySelector('.zero-confirm'))
                            renderSnapshots(panel, p, modal, viewMode);
                    }
                    catch (e) {
                        toastr.error(__xT("36Q_UuHZAAh"));
                        console.error(e);
                    }
                }, true);
            }
        } }, applyIcon), !isOther ? h('button', { class: 'zero-btn', title: __xT("OFEetz"), html: '<i class="fa-solid fa-folder-open"></i>', onclick: () => showSnapshotGroupAssignMenu(modal, panel, preset, snap) }) : null, isOther ? h('button', { class: 'zero-btn', title: __xT("9tO2QZTqAkhSth3Jv6QZW_1A6z1"), html: '<i class="fa-solid fa-file-import"></i>', onclick: () => showSnapshotMigrationModal(preset, snap, modal) }) : null, h('button', { class: 'zero-btn', title: __xT("LLZroly-"), html: '<i class="fa-solid fa-pen"></i>', onclick: () => {
            showPrompt(modal, __xT("00IZoxNU"), snap.name, (n) => {
                SnapshotManager.rename(snap.id, n);
                renderSnapshots(panel, preset, modal, viewMode);
            });
        } }));
    if (!isOther) {
        btnRow.appendChild(h('button', { class: 'zero-btn', title: __xT("X9NO0z"), onclick: () => {
                showConfirm(modal, `${__xT("80fNoWYN4EGMhLnKJ_TE9J-dYYK")}${snap.name}${__xT("-zOxd2")}`, async () => {
                    try {
                        triggerIconAnimation(overwriteIcon, 'zero-anim-overwrite');
                        const startTime = Date.now();
                        await SnapshotManager.overwrite(snap.id, preset);
                        if (UiStateManager.get().toastOnSnapshotOverwrite === true) {
                            toastr.success(`${__xT("RGbFJ6Tl")}${snap.name}${__xT("tXEn3IycW9x")}`);
                        }
                        const elapsed = Date.now() - startTime;
                        const delay = Math.max(0, 600 - elapsed);
                        if (delay > 0)
                            await new Promise(r => setTimeout(r, delay));
                        renderSnapshots(panel, preset, modal, viewMode);
                    }
                    catch (e) {
                        toastr.error(__xT("KvUYUFHZAAh"));
                        console.error(e);
                    }
                }, true);
            } }, overwriteIcon));
    }
    btnRow.appendChild(h('button', { class: 'zero-btn', title: __xT("WNWGjz"), html: '<i class="fa-solid fa-trash"></i>', onclick: () => {
            showConfirm(modal, `${__xT("urq8TLi6Ev2stz")}${snap.name}${__xT("-zOxd2")}`, () => {
                SnapshotManager.delete(snap.id);
                renderSnapshots(panel, preset, modal, viewMode);
            });
        } }));
    card.appendChild(snapHeader);
    card.appendChild(btnRow);
    card.appendChild(body);
    return card;
}
function toggleSnapshotGroup(groupEl, presetName, sgid) {
    const header = groupEl.querySelector('.zero-group-header');
    const restore = anchorRow(header);
    const body = groupEl.querySelector('.zero-group-body');
    const chevron = header.querySelector('.chevron');
    const isExpanding = body.classList.contains('collapsed');
    const willCollapse = !isExpanding;
    body.classList.toggle('collapsed', willCollapse);
    chevron?.classList.toggle('collapsed', willCollapse);
    if (sgid !== '__ungrouped') {
        SnapshotGroupManager.setCollapse(presetName, sgid, willCollapse);
    }
    else {
        UiStateManager.save({ ungroupedCol: willCollapse });
    }
    if (isExpanding) {
        const panel = groupEl.closest('.zero-panel');
        if (panel) {
            const allGroups = panel.querySelectorAll('.zero-snapshot-group');
            allGroups.forEach(otherGroup => {
                if (otherGroup !== groupEl) {
                    const otherBody = otherGroup.querySelector('.zero-group-body');
                    const otherChevron = otherGroup.querySelector('.zero-group-header .chevron');
                    const otherSgid = otherGroup.dataset.sgid;
                    if (otherBody && !otherBody.classList.contains('collapsed')) {
                        otherBody.classList.add('collapsed');
                        if (otherChevron)
                            otherChevron.classList.add('collapsed');
                        if (otherSgid === '__ungrouped') {
                            UiStateManager.save({ ungroupedCol: true });
                        }
                        else if (otherSgid) {
                            SnapshotGroupManager.setCollapse(presetName, otherSgid, true);
                        }
                    }
                }
            });
        }
        const inner = body.querySelector('.zero-group-inner');
        if (inner && !inner.hasChildNodes()) {
            const panel = groupEl.closest('.zero-panel');
            const modal = groupEl.closest('.zero-modal');
            const preset = _currentPreset;
            const groupSnaps = groupEl.pendingSnaps || [];
            delete groupEl.pendingSnaps;
            groupSnaps.forEach(snap => {
                inner.appendChild(buildSnapCard(snap, preset, panel, modal, 'local'));
            });
        }
    }
    restore();
}
function showSnapshotGroupManager(panel, preset, modal) {
    const pName = preset.name;
    const menuBox = h('div', { class: 'zero-confirm' });
    const contentBox = h('div', { class: 'zero-confirm-box zero-group-mgr-box' }, h('div', { class: 'zero-confirm-msg', text: __xT("zNzMwvFI0LaCoap0") }));
    const listContainer = h('div', { class: 'zero-group-mgr-list' });
    function renderList() {
        listContainer.innerHTML = '';
        const groups = SnapshotGroupManager.get(pName);
        if (groups.length === 0) {
            listContainer.appendChild(h('div', { class: 'zero-empty', text: __xT("XbyPCkgl1DW") }));
            return;
        }
        groups.forEach((g, idx) => {
            const row = h('div', {
                class: 'zero-group-mgr-row',
                draggable: true,
                'data-gid': g.id
            });
            row.addEventListener('dragstart', (e) => {
                row.classList.add('dragging');
                e.dataTransfer.setData('text/plain', g.id);
            });
            row.addEventListener('dragend', () => row.classList.remove('dragging'));
            row.addEventListener('dragover', (e) => {
                e.preventDefault();
                const draggingEl = listContainer.querySelector('.dragging');
                if (draggingEl && draggingEl !== row) {
                    const rect = row.getBoundingClientRect();
                    const next = (e.clientY - rect.top) / (rect.bottom - rect.top) > 0.5;
                    row.classList.toggle('drag-over-top', !next);
                    row.classList.toggle('drag-over-bottom', next);
                }
            });
            row.addEventListener('dragleave', () => {
                row.classList.remove('drag-over-top', 'drag-over-bottom');
            });
            row.addEventListener('drop', (e) => {
                e.preventDefault();
                row.classList.remove('drag-over-top', 'drag-over-bottom');
                const dragId = e.dataTransfer.getData('text/plain');
                if (dragId && dragId !== g.id) {
                    const currentIds = SnapshotGroupManager.get(pName).map(x => x.id);
                    const oldIndex = currentIds.indexOf(dragId);
                    if (oldIndex > -1) {
                        currentIds.splice(oldIndex, 1);
                        const adjustedNewIndex = currentIds.indexOf(g.id);
                        let insertIndex = adjustedNewIndex;
                        if (row.classList.contains('drag-over-bottom')) {
                            insertIndex += 1;
                        }
                        currentIds.splice(insertIndex, 0, dragId);
                        SnapshotGroupManager.reorder(pName, currentIds);
                        renderList();
                    }
                }
            });
            const dragHandle = h('span', { class: 'zero-group-mgr-drag', html: '<i class="fa-solid fa-bars"></i>' });
            row.appendChild(dragHandle);
            row.appendChild(h('div', { class: 'zero-group-mgr-name', text: g.name }));
            const actions = h('div', { class: 'zero-group-mgr-actions' });
            actions.appendChild(h('button', {
                class: 'zero-icon-btn',
                title: __xT("LLZroly-"),
                html: '<i class="fa-solid fa-pen"></i>',
                onclick: (e) => {
                    e.stopPropagation();
                    showPrompt(menuBox, __xT("008_jay-"), g.name, name => {
                        SnapshotGroupManager.rename(pName, g.id, name);
                        renderList();
                    });
                }
            }));
            actions.appendChild(h('button', {
                class: 'zero-icon-btn zero-group-mgr-del',
                title: __xT("V604Rpgl1DW"),
                html: '<i class="fa-solid fa-trash"></i>',
                onclick: (e) => {
                    e.stopPropagation();
                    showConfirm(menuBox, `${__xT("gnQ_u5rDf8_xVL_1AM2")}${g.name}${__xT("Ta48nxRA8AbmxbXZnh4r8INo6pHYSd_VE1m4QK")}`, () => {
                        SnapshotGroupManager.remove(pName, g.id);
                        renderList();
                    });
                }
            }));
            row.appendChild(actions);
            listContainer.appendChild(row);
        });
    }
    renderList();
    contentBox.appendChild(listContainer);
    contentBox.appendChild(h('button', { class: 'zero-btn', style: 'width:100%; justify-content:center; margin: 12px 0;', html: __xT("0JhTwGbLYBjngGvbCPR0pdcohK0qbvjLyIaI4CIu4kMrDrD11PH6kPTGWyecx4jKF3qdvGsv3o0NwLmXwucxzP7bVm-HKlMEUTK"), onclick: () => showPrompt(menuBox, __xT("0TtVZpIXODb"), '', name => { SnapshotGroupManager.create(pName, name); renderList(); }) }));
    contentBox.appendChild(h('div', { class: 'zero-confirm-btns' }, h('button', { class: 'zero-btn primary', style: 'width:100%;', text: __xT("iNPapz"), onclick: (e) => { e.stopPropagation(); menuBox.remove(); renderSnapshots(panel, preset, modal, 'local'); } })));
    menuBox.appendChild(contentBox);
    menuBox.addEventListener('pointerdown', (e) => e.stopPropagation());
    menuBox.addEventListener('click', (e) => {
        if (e.target === menuBox) {
            e.stopPropagation();
            menuBox.remove();
            renderSnapshots(panel, preset, modal, 'local');
        }
    });
    modal.appendChild(menuBox);
}
function showSnapshotGroupAssignMenu(modal, panel, preset, snap) {
    const pName = preset.name;
    const groups = SnapshotGroupManager.get(pName);
    const menuItems = [];
    const currentGroup = groups.find(g => g.sids.includes(snap.id));
    if (currentGroup) {
        menuItems.push({ label: __xT("fcCy-BxDXyuCtrw9VVb"), icon: 'fa-right-from-bracket', action: () => {
                SnapshotGroupManager.unassign(pName, snap.id);
                renderSnapshots(panel, preset, modal, 'local');
            } });
    }
    groups.forEach(g => {
        if (currentGroup && g.id === currentGroup.id)
            return;
        menuItems.push({ label: `${__xT("yQHgGaTl")}${g.name}${__xT("ar3")}`, icon: 'fa-folder', action: () => {
                SnapshotGroupManager.assign(pName, g.id, [snap.id]);
                renderSnapshots(panel, preset, modal, 'local');
            } });
    });
    if (menuItems.length === 0) {
        toastr.info(__xT("_VQX2pFzlHJCoap0"));
        return;
    }
    const menuBox = h('div', { class: 'zero-confirm' });
    const menuContent = h('div', { class: 'zero-confirm-box zero-menu-box' }, h('div', { class: 'zero-confirm-msg', text: `${__xT("0USoNLi6Ev2stz")}${snap.name}${__xT("ar3")}` }));
    menuItems.forEach(item => {
        menuContent.appendChild(h('button', {
            class: 'zero-menu-item',
            html: `<i class="fa-solid ${item.icon}"></i> ${item.label}`,
            onclick: (e) => { e.stopPropagation(); menuBox.remove(); item.action(); }
        }));
    });
    menuContent.appendChild(h('div', { class: 'zero-confirm-btns', style: 'margin-top:12px' }, h('button', { class: 'zero-btn', text: __xT("kFmLF0"), onclick: (e) => { e.stopPropagation(); menuBox.remove(); } })));
    menuBox.appendChild(menuContent);
    menuBox.addEventListener('pointerdown', (e) => e.stopPropagation());
    menuBox.addEventListener('click', (e) => {
        if (e.target === menuBox) {
            e.stopPropagation();
            menuBox.remove();
        }
    });
    modal.appendChild(menuBox);
}
function renderSnapshotDiff(container, snap, preset) {
    const diffs = SnapshotManager.diff(snap, preset);
    const html = diffs.map(d => {
        let cls = 'zero-diff-item';
        let statusHTML = '';
        if (d.type === 'changed') {
            cls += ' changed';
            statusHTML = `<span class="zero-diff-status off">${d.curEnabled ? 'ON' : 'OFF'}${__xT("-ye79qWajV4z_PzuXw9s5Aa_R47G-1fzX2nuQ3wG-lotTjdeaGwywmdWx0GoaRWVIA-u1C93dNWDZ35lP5cGVpCl3bOp44RJEpg4_8RYrjRiL1A3KclKo0JvwIbUIwcS9gRPdOXRh4mPonc7nCeACG1fMv1ACZu-2sYiYuQ7cD-gD-daZ-Y2_v-fXnu87hPSCZhSsc6sf9lwnVH97P2tMx9iklvlgzdcx3rpyK")}${d.snapEnabled ? 'ON' : 'OFF'}</span>`;
        }
        else if (d.type === 'missing') {
            cls += ' missing';
            statusHTML = __xT("0vzULetHueruRrBxGHL0oWXs5Tjyy98CfzG_bL4l3bDUAOK2cw_-dD48e6ZXIGEhSoiXvZYI4Rh1EZzIl7V6A1AgN3Dz4Bj1EvGuUn0HtKam4kfD4QKZCzx_");
        }
        else if (d.type === 'new') {
            cls += ' new-entry';
            if (d.curEnabled) {
                statusHTML = __xT("Hwqrjym5_YhuWEIV6-4BygQYdIy9c7Xhvd94WL-N_Bs9OOJcx66o_MiU2AbLhoeMeSv93r_7Zjg-YqUU8vLI9zwCQJJv3LNea7-8Q3iHZA2lOA62e_CW7xAI0dLxARiBBX0CwYPSr0GNPCW-cY-np4DMmIWjePnR7OYyOL4xGh9-8kD647mVubJw8Z9QW3V0S6zyyQVTuG536HOPZ8wo5_EHa_BtGtavSE0FZcZDnDmbX0HJL6aWy9dL_j8wuZTjtAzPHr00hZCX9yqckdW4DY03wcN7yeETKlfT6pRPo9wBlTX9sFA5-ROfbo6uizC2lwhQkji68ZecWp2dt17bAKmzJlpL9nPteVQ5b0");
            }
            else {
                statusHTML = __xT("cAmPSQF5ikv-CNYBISjLZAs7gQnOMTgRIHVt3yI4vQ_jUnnq2o-9v4DAZSlFUkf0uBuT-Ij17S0r7L_QOFQcW_tZV4LGLUK8yCDe0hk_LgGwYS-K-eXJe2");
            }
        }
        else {
            statusHTML = `<span class="zero-diff-status">${d.snapEnabled ? 'ON' : 'OFF'}</span>`;
        }
        return `<div class="${cls}"><span class="zero-diff-name">${esc(d.name)}</span><div>${statusHTML}</div></div>`;
    }).join('');
    container.innerHTML = html;
    if (snap.samplingParams) {
        const paramsDivider = h('div', { style: 'margin: 12px 10px 6px; border-top: 1px dashed rgba(255,255,255,0.06);' });
        container.appendChild(paramsDivider);
        const labels = {
            temp_openai: __xT("EkJQEz"), top_p_openai: 'Top P', top_k_openai: 'Top K',
            min_p_openai: 'Min P', top_a_openai: 'Top A', repetition_penalty_openai: __xT("oDH0_JPSD91"),
            freq_pen_openai: __xT("_DDEMYPSD91"), pres_pen_openai: __xT("T6__NYPSD91"),
            custom_include_body: __xT("0lFXDF_J4B1"), custom_exclude_body: __xT("_bh4RF_J4B1"), custom_include_headers: __xT("cE3mx_Sdz4b")
        };
        for (const [name, values] of [[__xT("z9Hq44ONXC3"), snap.samplingParams], [__xT("2JePlVONXC3"), snap.additionalParams]]) {
            const rows = Object.entries(values || {}).filter(([, v]) => v != null && String(v).trim());
            if (!rows.length)
                continue;
            const section = h('details', {}, h('summary', { text: name }));
            for (const [key, value] of rows)
                section.appendChild(h('div', { class: 'zero-diff-row' }, h('span', { text: labels[key] || key }), h('span', { text: String(value), style: 'white-space:pre-wrap; overflow-wrap:anywhere; min-width:0;' })));
            container.appendChild(section);
        }
    }
}
function findMostSimilarPresetWithSnapshots(currentPresetName) {
    const allSnaps = SnapshotManager.list();
    const otherPresetNames = Array.from(new Set(allSnaps.map(s => s.presetName)))
        .filter(name => name !== currentPresetName);
    if (otherPresetNames.length === 0)
        return null;
    let bestName = null;
    let maxScore = -1;
    otherPresetNames.forEach(name => {
        let score = 0;
        const w1 = currentPresetName.split(/[\s-_vV\d.]+/)[0];
        const w2 = name.split(/[\s-_vV\d.]+/)[0];
        if (w1 && w2 && w1.toLowerCase() === w2.toLowerCase()) {
            score += 15;
        }
        let commonPrefixLen = 0;
        const minLen = Math.min(currentPresetName.length, name.length);
        for (let i = 0; i < minLen; i++) {
            if (currentPresetName[i].toLowerCase() === name[i].toLowerCase()) {
                commonPrefixLen++;
            }
            else {
                break;
            }
        }
        score += commonPrefixLen;
        if (score > maxScore) {
            maxScore = score;
            bestName = name;
        }
    });
    return maxScore > 2 ? bestName : otherPresetNames[0];
}
async function showSnapshotMigrationModal(preset, preselectedSourceOrSnap = null, modal = null) {
    function buildCollapsibleSection(sectionId, titleText, defaultOpen = false, onExpand = null) {
        const storageKey = `zero_migration_section_${sectionId}`;
        const savedOpen = localStorage.getItem(storageKey);
        const isOpen = savedOpen === null ? defaultOpen : savedOpen === 'true';
        const chevron = h('i', { class: 'fa-solid fa-chevron-down chevron' + (isOpen ? '' : ' collapsed') });
        const header = h('div', { class: 'zero-group-header', style: 'padding: 8px 10px; background: rgba(255,255,255,0.03); cursor: pointer;' }, chevron, h('span', { class: 'zero-group-title', text: titleText }));
        const body = h('div', { class: 'zero-group-body' + (isOpen ? '' : ' collapsed') });
        const container = h('div', { class: 'zero-group', style: 'margin-bottom: 8px;' }, header, body);
        container.setAttribute('data-section-id', sectionId);
        let hasRendered = false;
        const triggerExpand = () => {
            if (!hasRendered && typeof onExpand === 'function') {
                hasRendered = true;
                onExpand(body);
            }
        };
        container.renderLazy = triggerExpand;
        header.addEventListener('click', () => {
            const isCollapsed = body.classList.toggle('collapsed');
            chevron.classList.toggle('collapsed', isCollapsed);
            localStorage.setItem(storageKey, (!isCollapsed).toString());
            if (!isCollapsed) {
                triggerExpand();
            }
        });
        if (isOpen) {
            triggerExpand();
        }
        return { container, body, header, chevron };
    }
    function showContentCompareModal(sourceP, targetP) {
        const compareBox = h('div', {
            id: 'zero-compare-modal',
            class: 'zero-compare-overlay'
        });
        compareBox.style.setProperty('position', 'fixed', 'important');
        compareBox.style.setProperty('inset', '0', 'important');
        compareBox.style.setProperty('width', '100vw', 'important');
        compareBox.style.setProperty('height', '100vh', 'important');
        compareBox.style.setProperty('z-index', '60000', 'important');
        compareBox.style.setProperty('pointer-events', 'auto', 'important');
        compareBox.style.setProperty('background', 'rgba(0, 0, 0, 0.7)', 'important');
        compareBox.style.setProperty('backdrop-filter', 'blur(3px)');
        compareBox.style.setProperty('display', 'flex', 'important');
        compareBox.style.setProperty('align-items', 'center', 'important');
        compareBox.style.setProperty('justify-content', 'center', 'important');
        compareBox.style.setProperty('padding', '16px', 'important');
        compareBox.style.setProperty('box-sizing', 'border-box', 'important');
        compareBox.style.setProperty('overflow-y', 'auto', 'important');
        let handleCompareKeyDown = null;
        const closeCompareModal = () => {
            if (handleCompareKeyDown)
                document.removeEventListener('keydown', handleCompareKeyDown);
            compareBox.remove();
        };
        handleCompareKeyDown = (e) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                closeCompareModal();
            }
        };
        document.addEventListener('keydown', handleCompareKeyDown);
        const header = h('div', {
            style: 'display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-bottom: 1px solid var(--zero-border-color, var(--SmartThemeBorderColor, rgba(255,255,255,0.08))); flex-shrink: 0;'
        }, h('div', { style: 'font-size: 14px; font-weight: bold; color: var(--SmartThemeBodyColor, #ddd); display: flex; align-items: center; gap: 8px;' }, h('i', { class: 'fa-solid fa-code-compare', style: 'color: var(--SmartThemeQuoteColor, #7b8cde);' }), h('span', { text: __xT("N3GI57Up7mw4ozQ_") })), h('button', {
            class: 'zero-close-btn interactable',
            title: __xT("TkLutbKsW1to7w-2HBwnhK"),
            style: 'background: transparent; border: none; color: inherit; cursor: pointer; font-size: 18px; opacity: 0.7; padding: 4px 8px; border-radius: 4px; display: flex; align-items: center; justify-content: center;',
            onclick: (e) => {
                e.stopPropagation();
                closeCompareModal();
            }
        }, h('i', { class: 'fa-solid fa-xmark' })));
        const content = h('div', {
            class: 'zero-confirm-box',
            style: 'width: 94%; max-width: 680px; height: min(80vh, 680px); max-height: calc(100vh - 32px); margin: auto; display: flex; flex-direction: column; overflow: hidden; box-sizing: border-box; box-shadow: 0 16px 48px rgba(0,0,0,0.6); border-radius: 12px; padding: 0;'
        }, header, h('div', { style: 'display: flex; flex-direction: column; gap: 12px; flex: 1; min-height: 0; overflow: hidden; padding: 14px 16px;' }, h('div', { style: 'flex: 1; display: flex; flex-direction: column; min-height: 0; overflow: hidden;' }, h('div', { style: 'font-weight: bold; margin-bottom: 4px; font-size:12px; color: var(--SmartThemeEmColor);', text: `${__xT("Pgo_85UAsPfQWM6QXCKWrsuZ2BK")}${sourceP.name || sourceP.identifier}` }), h('textarea', { readonly: true, class: 'zero-input', style: 'flex: 1; resize: none; font-family: monospace; font-size: 10px; padding: 8px; background: rgba(0,0,0,0.15); border: 1px solid rgba(255,255,255,0.06); border-radius: 4px;', text: sourceP.content || '' })), h('div', { style: 'flex: 1; display: flex; flex-direction: column; min-height: 0; overflow: hidden;' }, h('div', { style: 'font-weight: bold; margin-bottom: 4px; font-size:12px; color: var(--SmartThemeEmColor);', text: `${__xT("i-LtdZFIh02FQa7G5pB9pZsbU1gujz")}${targetP.name || targetP.identifier}` }), h('textarea', { readonly: true, class: 'zero-input', style: 'flex: 1; resize: none; font-family: monospace; font-size: 10px; padding: 8px; background: rgba(0,0,0,0.15); border: 1px solid rgba(255,255,255,0.06); border-radius: 4px;', text: targetP.content || '' }))), h('div', { class: 'zero-confirm-btns', style: 'display: flex; justify-content: flex-end; padding: 10px 16px; border-top: 1px solid var(--zero-border-color, var(--SmartThemeBorderColor, rgba(255,255,255,0.08))); background: rgba(0,0,0,0.08); flex-shrink: 0;' }, h('button', { class: 'zero-btn primary', text: __xT("rRFqj0"), onclick: (e) => { e.stopPropagation(); closeCompareModal(); } })));
        compareBox.appendChild(content);
        compareBox.addEventListener('pointerdown', (e) => e.stopPropagation());
        compareBox.addEventListener('click', (e) => {
            if (e.target === compareBox) {
                e.stopPropagation();
                closeCompareModal();
            }
        });
        const compareContainer = overlay || document.getElementById('zero-overlay') || document.body;
        compareContainer.appendChild(compareBox);
    }
    let allPresets = [];
    try {
        const listInfo = await PresetManager.listNames();
        allPresets = (listInfo && listInfo.names) || PresetManager.listNamesSync()?.names || [];
    }
    catch (e) {
        console.warn('[Zero] PresetManager.listNames error in migration modal:', e);
        allPresets = PresetManager.listNamesSync()?.names || [];
    }
    const filteredSourcePresets = allPresets.filter(n => !n.startsWith(__xT("pdc")) && n !== preset.name);
    const existingMigrationModal = document.getElementById('zero-migration-modal');
    if (existingMigrationModal)
        existingMigrationModal.remove();
    const menuBox = h('div', {
        id: 'zero-migration-modal',
        class: 'zero-migration-overlay'
    });
    menuBox.style.setProperty('position', 'fixed', 'important');
    menuBox.style.setProperty('inset', '0', 'important');
    menuBox.style.setProperty('width', '100vw', 'important');
    menuBox.style.setProperty('height', '100vh', 'important');
    menuBox.style.setProperty('z-index', '50000', 'important');
    menuBox.style.setProperty('pointer-events', 'auto', 'important');
    menuBox.style.setProperty('background', 'rgba(0, 0, 0, 0.65)', 'important');
    menuBox.style.setProperty('backdrop-filter', 'blur(2px)');
    menuBox.style.setProperty('display', 'flex', 'important');
    menuBox.style.setProperty('align-items', 'center', 'important');
    menuBox.style.setProperty('justify-content', 'center', 'important');
    menuBox.style.setProperty('padding', '16px', 'important');
    menuBox.style.setProperty('box-sizing', 'border-box', 'important');
    menuBox.style.setProperty('overflow-y', 'auto', 'important');
    let handleKeyDown = null;
    const closeMigrationModal = () => {
        if (handleKeyDown)
            document.removeEventListener('keydown', handleKeyDown);
        menuBox.remove();
    };
    handleKeyDown = (e) => {
        if (e.key === 'Escape') {
            e.stopPropagation();
            closeMigrationModal();
        }
    };
    document.addEventListener('keydown', handleKeyDown);
    const headerRow = h('div', {
        style: 'display: flex; align-items: center; justify-content: space-between; padding: 12px 16px 6px; border-bottom: 1px solid var(--zero-border-color, var(--SmartThemeBorderColor, rgba(255,255,255,0.08))); flex-shrink: 0;'
    }, h('div', { style: 'font-size: 15px; font-weight: bold; color: var(--SmartThemeBodyColor, #ddd); display: flex; align-items: center; gap: 8px;' }, h('i', { class: 'fa-solid fa-file-import', style: 'color: var(--SmartThemeQuoteColor, #7b8cde);' }), h('span', { text: __xT("zPUNWGZ7f7fKsLoIVYA") })), h('button', {
        class: 'zero-close-btn interactable',
        title: __xT("TkLutbKsW1to7w-2HBwnhK"),
        style: 'background: transparent; border: none; color: inherit; cursor: pointer; font-size: 18px; opacity: 0.7; padding: 4px 8px; border-radius: 4px; display: flex; align-items: center; justify-content: center;',
        onclick: (e) => {
            e.stopPropagation();
            closeMigrationModal();
        }
    }, h('i', { class: 'fa-solid fa-xmark' })));
    const descRow = h('div', {
        class: 'zero-migration-header-desc',
        style: 'margin: 0; padding: 4px 16px 10px; font-size: 11px; text-align: left; color: var(--SmartThemeEmColor, #aaa); border-bottom: 1px solid var(--zero-border-color, var(--SmartThemeBorderColor, rgba(255,255,255,0.05))); flex-shrink: 0; background: rgba(0,0,0,0.05);',
        text: __xT("lxwqoi7oo04DRvx3fbSU_lBAaNrAauzJAi3QJX206o6szpibeHOA5I_BOVWfBoxcPefe5yQHMXJaDz")
    });
    const contentBox = h('div', {
        class: 'zero-confirm-box zero-migration-box',
        style: 'width: 94%; max-width: 620px; height: min(82vh, 720px); max-height: calc(100vh - 32px); margin: auto; display: flex; flex-direction: column; overflow: hidden; box-sizing: border-box; border-radius: 12px; box-shadow: 0 16px 48px rgba(0,0,0,0.6); padding: 0;'
    }, headerRow, descRow);
    const scrollContainer = h('div', {
        class: 'zero-migration-scroll',
        style: 'overflow-y: auto; flex: 1; min-height: 0; padding: 12px 16px; margin: 0;'
    });
    contentBox.appendChild(scrollContainer);
    const settingsSection = buildCollapsibleSection('settings', __xT("nTbHPUo8N91"), false);
    scrollContainer.appendChild(settingsSection.container);
    let searchBtn = null;
    const searchInput = h('input', {
        class: 'zero-input',
        type: 'text',
        placeholder: __xT("G_iUq0g4yXOgDcSLqriyOGzi"),
        style: 'display: none; height: 22px; padding: 2px 8px; font-size: 11px; border-radius: 4px; box-sizing: border-box; width: 150px; border: 1px solid rgba(255,255,255,0.08); background: rgba(0,0,0,0.2);'
    });
    const closeSearchBtn = h('button', {
        class: 'zero-btn sm',
        style: 'display: none; padding: 2px 6px; height: 22px; margin-left: 4px; border-radius: 4px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); align-items: center; justify-content: center;',
        onclick: (e) => {
            e.stopPropagation();
            searchInput.value = '';
            searchInput.dispatchEvent(new Event('input'));
            searchInput.style.display = 'none';
            closeSearchBtn.style.display = 'none';
            if (searchBtn)
                searchBtn.style.display = 'inline-flex';
        }
    }, h('i', { class: 'fa-solid fa-xmark', style: 'font-size: 10px;' }));
    searchBtn = h('button', {
        class: 'zero-btn sm',
        style: 'padding: 2px 8px; height: 22px; display: inline-flex; align-items: center; justify-content: center; gap: 4px; font-size: 11px; border-radius: 4px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);',
        onclick: (e) => {
            e.stopPropagation();
            searchBtn.style.display = 'none';
            searchInput.style.display = 'inline-block';
            closeSearchBtn.style.display = 'inline-flex';
            searchInput.focus();
        }
    }, h('i', { class: 'fa-solid fa-magnifying-glass', style: 'font-size: 10px;' }), h('span', { text: __xT("FAwMZGHyF9x") }));
    const searchContainer = h('div', {
        style: 'display: flex; justify-content: flex-end; align-items: center; margin: 4px 10px 8px; height: 24px;'
    }, searchBtn, searchInput, closeSearchBtn);
    scrollContainer.appendChild(searchContainer);
    let searchTimeout = null;
    searchInput.addEventListener('input', () => {
        if (searchTimeout)
            clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            const q = searchInput.value.toLowerCase().trim();
            const sections = ['matched', 'new', 'missing'];
            if (q) {
                sections.forEach(secId => {
                    const secEl = menuBox.querySelector(`.zero-group[data-section-id="${secId}"]`);
                    if (secEl && typeof secEl.renderLazy === 'function') {
                        secEl.renderLazy();
                    }
                });
            }
            sections.forEach(secId => {
                const secEl = menuBox.querySelector(`.zero-group[data-section-id="${secId}"]`);
                if (!secEl)
                    return;
                const cards = secEl.querySelectorAll('.zero-migration-item');
                let visibleCount = 0;
                cards.forEach(card => {
                    const nameEl = card.querySelector('.zero-migration-item-name');
                    const nameText = nameEl ? nameEl.textContent.toLowerCase() : '';
                    if (nameText.includes(q)) {
                        card.style.display = '';
                        visibleCount++;
                    }
                    else {
                        card.style.display = 'none';
                    }
                });
                const headerTextEl = secEl.querySelector('.zero-group-title');
                if (headerTextEl) {
                    const totalCount = cards.length;
                    let baseTitle = '';
                    if (secId === 'matched')
                        baseTitle = __xT("yUnf-mjCGUJC0SQS19W");
                    else if (secId === 'new')
                        baseTitle = __xT("KRsOQ8FRFU6ZlCP82JqdBmQS");
                    else if (secId === 'missing')
                        baseTitle = __xT("hnMztc36UX4iWkQS19W");
                    if (q) {
                        headerTextEl.textContent = `${baseTitle}${__xT("uwGooo6sdEz7sz")}${visibleCount}/${totalCount})`;
                    }
                    else {
                        headerTextEl.textContent = `${baseTitle} (${totalCount})`;
                    }
                }
                if (q && visibleCount > 0) {
                    const body = secEl.querySelector('.zero-group-body');
                    const chevron = secEl.querySelector('.zero-group-header i');
                    if (body && body.classList.contains('collapsed')) {
                        body.classList.remove('collapsed');
                        if (chevron)
                            chevron.classList.remove('collapsed');
                    }
                }
            });
        }, 1000);
    });
    const formContainer = h('div', { style: 'padding: 8px 10px;' });
    settingsSection.body.appendChild(formContainer);
    const sourceSelect = h('select', { class: 'zero-preset-select', style: 'width:100%;' });
    syncPresetFolderSelect(sourceSelect, filteredSourcePresets, null);
    const sourceRow = h('div', { class: 'zero-migration-form-row' }, h('label', { text: __xT("B3TdxHvPyhr") }), sourceSelect);
    formContainer.appendChild(sourceRow);
    const snapSelect = h('select', { class: 'zero-preset-select', style: 'width:100%;' });
    const snapRow = h('div', { class: 'zero-migration-form-row' }, h('label', { text: __xT("-DE3D9_C3YA") }), snapSelect);
    formContainer.appendChild(snapRow);
    const nameInput = h('input', { class: 'zero-input', type: 'text', placeholder: __xT("yL3Q_aew2jao2K"), 'aria-label': __xT("yL3Q_aew2jao2K"), style: 'font-size:inherit !important;' });
    const nameRow = h('div', { class: 'zero-migration-form-row' }, h('label', { text: __xT("uNAS_SIXODb") }), nameInput);
    formContainer.appendChild(nameRow);
    let selectedThreshold = parseFloat(localStorage.getItem('zero_migration_similarity_threshold') || '0.8');
    const compareEnabled = UiStateManager.get().migrateContentCompare !== false;
    if (compareEnabled) {
        const thresholdSelect = h('select', { class: 'zero-preset-select', style: 'width:100%;' });
        const thresholdOptions = [
            { value: '1.0', text: __xT("jGGc_SbsKRwc8J_IDflcy5v7") },
            { value: '0.9', text: __xT("p2BDlhAsE10MhARsDMOCT2") },
            { value: '0.8', text: __xT("RQrwhRn7gx0bJW_Q") },
            { value: '0.7', text: __xT("SOrwhRn7gx0bJW_Q") },
            { value: '0.0', text: __xT("hhYhX18G6IMSoL7M") }
        ];
        thresholdOptions.forEach(opt => {
            const optionEl = h('option', { value: opt.value, text: opt.text });
            optionEl.selected = (parseFloat(opt.value) === selectedThreshold);
            thresholdSelect.appendChild(optionEl);
        });
        thresholdSelect.addEventListener('change', () => {
            selectedThreshold = parseFloat(thresholdSelect.value);
            localStorage.setItem('zero_migration_similarity_threshold', thresholdSelect.value);
            renderMappingUI();
        });
        const thresholdRow = h('div', { class: 'zero-migration-form-row' }, h('label', { text: __xT("f3v2ylsQEQa3-W_U") }), thresholdSelect);
        formContainer.appendChild(thresholdRow);
    }
    const savedCopyPref = localStorage.getItem('zero_migration_save_copy');
    const isCopyChecked = savedCopyPref === null ? true : savedCopyPref === 'true';
    const copyCheckbox = h('input', { type: 'checkbox' });
    copyCheckbox.checked = isCopyChecked;
    const copySwitch = h('label', { class: 'zero-switch' }, copyCheckbox, h('span', { class: 'zero-slider' }));
    const copyRow = h('div', { class: 'zero-migration-form-row', style: 'margin-bottom: 8px;' }, h('label', { text: __xT("M_XQyCFI0LF-oV_w"), style: 'width: 110px;' }), h('div', { style: 'display:flex; align-items:center; gap:6px; flex:1;' }, copySwitch, h('span', { text: __xT("rQNF2fy08SYR4oDbFYh6DfoIXnaHcm0l-s6UuDkTLD3"), style: 'font-size: 11px; color: var(--SmartThemeEmColor);' })));
    formContainer.appendChild(copyRow);
    const savedKeepParamsPref = localStorage.getItem('zero_migration_keep_historical_params');
    const isKeepParamsChecked = savedKeepParamsPref === null ? true : savedKeepParamsPref === 'true';
    const keepParamsCheckbox = h('input', { type: 'checkbox' });
    keepParamsCheckbox.checked = isKeepParamsChecked;
    const keepParamsSwitch = h('label', { class: 'zero-switch' }, keepParamsCheckbox, h('span', { class: 'zero-slider' }));
    keepParamsCheckbox.addEventListener('change', () => {
        localStorage.setItem('zero_migration_keep_historical_params', keepParamsCheckbox.checked.toString());
    });
    const decouple = UiStateManager.get().decoupleJailbreak === true;
    const paramsRow = h('div', { class: 'zero-migration-form-row', style: `margin-bottom: 8px; display: ${decouple ? 'none' : 'flex'};` }, h('label', { text: __xT("cb_tq5fd84mRju7a_HbNdz"), style: 'width: 110px;' }), h('div', { style: 'display:flex; align-items:center; gap:6px; flex:1;' }, keepParamsSwitch, h('span', { text: __xT("4QRzey86xWhQRrDpxjccCuCRoieAWOBoWImX8fgYvvA"), style: 'font-size: 11px; color: var(--SmartThemeEmColor);' })));
    formContainer.appendChild(paramsRow);
    const dynamicContainer = h('div');
    scrollContainer.appendChild(dynamicContainer);
    const applyBtn = h('button', { class: 'zero-btn primary', text: __xT("Or5nNNTuuxZCeK"), style: 'flex:1; justify-content:center;' });
    const importOnlyBtn = h('button', { class: 'zero-btn', text: __xT("dyydQgoF"), style: 'flex:1; justify-content:center;' });
    const cancelBtn = h('button', { class: 'zero-btn', text: __xT("kFmLF0"), style: 'flex:1; justify-content:center;', onclick: (e) => { e.stopPropagation(); closeMigrationModal(); } });
    importOnlyBtn.disabled = !isCopyChecked;
    copyCheckbox.addEventListener('change', () => {
        importOnlyBtn.disabled = !copyCheckbox.checked;
        localStorage.setItem('zero_migration_save_copy', copyCheckbox.checked.toString());
    });
    const btnRow = h('div', {
        class: 'zero-confirm-btns',
        style: 'margin: 0; padding: 12px 16px; display: flex; gap: 10px; flex-shrink: 0; border-top: 1px solid var(--zero-border-color, var(--SmartThemeBorderColor, rgba(255,255,255,0.08))); background: rgba(0,0,0,0.08);'
    }, cancelBtn, importOnlyBtn, applyBtn);
    contentBox.appendChild(btnRow);
    menuBox.appendChild(contentBox);
    menuBox.addEventListener('pointerdown', (e) => e.stopPropagation());
    menuBox.addEventListener('click', (e) => {
        if (e.target === menuBox) {
            e.stopPropagation();
            closeMigrationModal();
        }
    });
    const targetContainer = overlay || document.getElementById('zero-overlay') || document.body;
    targetContainer.appendChild(menuBox);
    let currentSourcePreset = '';
    let selectedSnapshotObj = null;
    let mappingResult = null;
    let manualMappings = new Map();
    let saveLinkages = new Map();
    let newEntriesState = localStorage.getItem('zero_migration_new_entries_state') || 'default';
    let newEntriesCustomStates = new Map();
    let sourcePrompts = [];
    let currentRenderTicket = 0;
    async function renderMappingUI() {
        const ticket = ++currentRenderTicket;
        dynamicContainer.innerHTML = __xT("_DJHu6MS9PwgHt_RrrYhfQqYGG1XAXM-y3ScKQ_i1BZDtlAMRotIZ04ga0x6P8v7SzWR5mbvMpXA-U_c41DAErqhl7mZRX1KFC0dYDxEndTFX7rOc5Z4QMiRqLoEFZN9tjFK7EbMbgiDdA4xpQhbeZaQe6b9yEaW1A13nBYiz_jTZ_lPrTPaJRlzjTJ_-KXSEe0WojG8pxbb0Xb3fixrsvSUrAgaLby54DCP-mybzZmXm4Fgq6GW4o-GkLu5lEo81kbY69QBqM9B1bs7F22n-Et5WzUAVKAZBcfJXvBeKhi4x0GUreyUr2VPP6cIkTOLxzoXUqFQr5dflJr9Pw3VLXOJKEQb2wFqeqSO0YDP81AYlEvc78ymxLcDIO7_qjDiM8xEUqLkGnMwdXuoKTmwfQ41z-vvQKq315ZJd3iRViR7qHrqsXzbJZZl_56yUXjZBmW");
        applyBtn.disabled = true;
        importOnlyBtn.disabled = true;
        if (!selectedSnapshotObj) {
            dynamicContainer.innerHTML = '';
            dynamicContainer.appendChild(h('div', { class: 'zero-empty', text: __xT("_VQX2hHoi8WaQdVm") }));
            applyBtn.disabled = true;
            importOnlyBtn.disabled = true;
            return;
        }
        const threshold = selectedThreshold;
        const snapObj = selectedSnapshotObj;
        const srcPrompts = sourcePrompts;
        const result = await SnapshotManager.computeMapping(snapObj, preset, srcPrompts, threshold);
        if (ticket !== currentRenderTicket)
            return;
        mappingResult = result;
        dynamicContainer.innerHTML = '';
        applyBtn.disabled = false;
        importOnlyBtn.disabled = !copyCheckbox.checked;
        const { matched, missing, newEntries } = mappingResult;
        if (matched.length > 0) {
            const section = buildCollapsibleSection('matched', `${__xT("ZSLAokQdqLLBiSgOEYJrOGxi")}${matched.length})`, false, (body) => {
                const inner = h('div', { style: 'padding: 8px 10px 4px;' });
                matched.forEach(m => {
                    const stateText = m.snapEntry.e ? 'ON' : 'OFF';
                    let matchTypeLabel = '';
                    let nameText = '';
                    if (m.type === 'content') {
                        const pct = Math.round((m.score || 1.0) * 100);
                        matchTypeLabel = pct === 100 ? __xT("KlmA_RPNUkA") : `${__xT("nkgQKLgDkZz")}${pct}%`;
                        nameText = `${m.snapEntry.n || m.snapEntry.id}${__xT("3FDkUSlT")}${m.targetPrompt.name || m.targetPrompt.identifier}`;
                    }
                    else if (m.type === 'name' || m.type === 'manual_link') {
                        matchTypeLabel = m.type === 'name' ? __xT("tlvIPuPNUkA") : __xT("bq9_laVec40");
                        nameText = `${m.snapEntry.n || m.snapEntry.id}${__xT("3FDkUSlT")}${m.targetPrompt.name || m.targetPrompt.identifier}`;
                    }
                    else {
                        matchTypeLabel = __xT("ZVo5oGsxdjwmCK");
                        nameText = m.targetPrompt.name || m.targetPrompt.identifier;
                    }
                    const row = h('div', { class: 'zero-migration-item' }, h('div', { style: 'display:flex; flex-direction:column; overflow:hidden; flex:1;' }, h('span', { class: 'zero-migration-item-name', text: nameText }), h('span', { class: 'zero-migration-item-meta', text: `${__xT("zPUNWkKCH2kMpzronZ2")}${stateText}` })), h('span', { class: 'zero-migration-badge matched', text: matchTypeLabel, style: 'flex-shrink:0;' }));
                    inner.appendChild(row);
                });
                body.appendChild(inner);
            });
            dynamicContainer.appendChild(section.container);
        }
        if (newEntries.length > 0) {
            const section = buildCollapsibleSection('new', `${__xT("1gqWeFb_Xxn_nCUf59ib8Ke7xZg8jz")}${newEntries.length})`, false, (body) => {
                const inner = h('div', { style: 'padding: 8px 10px 4px;' });
                const optDefault = h('option', { value: 'default', text: __xT("M_KxrZfqu0ZAOOFk") });
                optDefault.selected = (newEntriesState === 'default');
                const optOn = h('option', { value: 'on', text: __xT("Y6s_T_VCuwK") });
                optOn.selected = (newEntriesState === 'on');
                const optOff = h('option', { value: 'off', text: __xT("Y6s_T7p3Fk3") });
                optOff.selected = (newEntriesState === 'off');
                const globalSelect = h('select', { class: 'zero-preset-select', style: 'font-size: 11px; padding: 2px 6px; height: 24px;' }, optDefault, optOn, optOff);
                globalSelect.addEventListener('change', () => {
                    newEntriesState = globalSelect.value;
                    localStorage.setItem('zero_migration_new_entries_state', newEntriesState);
                    newEntries.forEach(ne => {
                        if (newEntriesState === 'on')
                            newEntriesCustomStates.set(ne.identifier, true);
                        else if (newEntriesState === 'off')
                            newEntriesCustomStates.set(ne.identifier, false);
                        else
                            newEntriesCustomStates.delete(ne.identifier);
                    });
                    renderMappingUI();
                });
                const globalControlRow = h('div', { style: 'display:flex; justify-content:space-between; align-items:center; padding: 4px 8px 8px; border-bottom: 1px dashed rgba(255,255,255,0.06); margin-bottom: 8px;' }, h('span', { text: __xT("BOfbctTt5x8U9R2Jc6CT0PY1RjK"), style: 'font-size:11px; color:var(--SmartThemeEmColor);' }), globalSelect);
                inner.appendChild(globalControlRow);
                popupChoices(globalControlRow, [globalSelect]);
                inner.appendChild(h('div', { class: 'zero-migration-section-desc', text: __xT("aC2ASYh-xLu14ynibXebqGEvkdM3lXsxdZBMR-5FIYKxV1r-U9OqC231uAFNqz") }));
                newEntries.forEach(ne => {
                    let isChecked = ne.enabled;
                    if (newEntriesCustomStates.has(ne.identifier)) {
                        isChecked = newEntriesCustomStates.get(ne.identifier);
                    }
                    else if (newEntriesState === 'on') {
                        isChecked = true;
                    }
                    else if (newEntriesState === 'off') {
                        isChecked = false;
                    }
                    const chk = h('input', { type: 'checkbox' });
                    chk.checked = isChecked;
                    chk.addEventListener('change', () => {
                        newEntriesCustomStates.set(ne.identifier, chk.checked);
                    });
                    const sw = h('label', { class: 'zero-switch' }, chk, h('span', { class: 'zero-slider' }));
                    const row = h('div', { class: 'zero-migration-item' }, h('span', { class: 'zero-migration-item-name', text: ne.name || ne.identifier }), h('div', { class: 'zero-migration-item-actions' }, h('span', { class: 'zero-migration-badge new', text: __xT("Z_TV92") }), sw));
                    inner.appendChild(row);
                });
                body.appendChild(inner);
            });
            dynamicContainer.appendChild(section.container);
        }
        if (missing.length > 0) {
            const section = buildCollapsibleSection('missing', `${__xT("qhmIGFP0l2HgDkgOEYJrOGxi")}${missing.length})`, false, (body) => {
                const inner = h('div', { style: 'padding: 8px 10px 4px;' });
                inner.appendChild(h('div', { class: 'zero-migration-section-desc', text: __xT("5z6n1p5G1E0kA5DxYdGZefA4BhbwVSA1ikpQtkBL9Pq6OBpp_DgQPcGJ6p2ca0GV0i5_5kS_SyBUNlt6bfoawz") }));
                function createSearchableSelect(options, currentValue, onChange) {
                    const container = h('div', { style: 'position: relative; flex: 1; min-width: 0;' });
                    let dropdown = null;
                    let listContainer = null;
                    const selectedOpt = options.find(o => o.value === currentValue);
                    const buttonText = selectedOpt ? selectedOpt.text : __xT("nGGX_bbsb8kSvIQhfcigOGci");
                    const btn = h('button', {
                        class: 'zero-preset-select zero-btn sm',
                        style: 'width: 100%; text-align: left; justify-content: space-between; display: flex; align-items: center; padding: 2px 6px; height: 24px; font-size: 11px; background: rgba(0,0,0,0.2); border: 1px solid rgba(255,255,255,0.08); border-radius: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;',
                        onclick: (e) => {
                            e.stopPropagation();
                            if (!dropdown)
                                return;
                            menuBox.querySelectorAll('.zero-search-select-dropdown').forEach(d => {
                                if (d !== dropdown) {
                                    d.style.display = 'none';
                                    const lc = d.querySelector('.zero-list-container');
                                    if (lc)
                                        lc.innerHTML = '';
                                }
                            });
                            const isShown = dropdown.style.display === 'block';
                            dropdown.style.display = isShown ? 'none' : 'block';
                            if (!isShown) {
                                searchInput.value = '';
                                filterOptions('');
                            }
                            else {
                                if (listContainer)
                                    listContainer.innerHTML = '';
                            }
                        }
                    }, h('span', { text: buttonText, style: 'overflow: hidden; text-overflow: ellipsis; white-space: nowrap;' }), h('i', { class: 'fa-solid fa-chevron-down', style: 'font-size: 9px; margin-left: 4px; opacity: 0.7;' }));
                    const searchInput = h('input', {
                        class: 'zero-input',
                        type: 'text',
                        placeholder: __xT("2Ys4QEEO20KIlHP2qriyOGzi"),
                        style: 'width: 100%; height: 20px; font-size: 10px; padding: 2px 6px; margin-bottom: 4px; box-sizing: border-box; background: rgba(0,0,0,0.4); border: 1px solid rgba(255,255,255,0.1); border-radius: 4px; color: #fff !important;'
                    });
                    listContainer = h('div', {
                        class: 'zero-list-container',
                        style: 'max-height: 160px; overflow-y: auto; display: block;'
                    });
                    dropdown = h('div', {
                        class: 'zero-search-select-dropdown',
                        style: 'display: none; position: absolute; left: 0; right: 0; top: 100%; z-index: 100; margin-top: 2px; padding: 4px; background: rgb(from var(--SmartThemeChatTintColor, rgba(40,40,55,1)) r g b / 1) !important; border: 1px solid rgba(255,255,255,0.15); border-radius: 6px; box-shadow: 0 4px 12px rgba(0,0,0,0.5);'
                    }, searchInput, listContainer);
                    function filterOptions(q) {
                        listContainer.innerHTML = '';
                        const query = q.toLowerCase().trim();
                        options.forEach(opt => {
                            if (query && !opt.text.toLowerCase().includes(query))
                                return;
                            const isSelected = opt.value === currentValue;
                            const optEl = h('div', {
                                style: `display: block; padding: 6px 10px; font-size: 11px; cursor: pointer; border-radius: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-bottom: 2px; ${isSelected ? 'background: var(--SmartThemeQuoteColor, #7b8cde) !important; color: #fff !important;' : 'color: var(--SmartThemeBodyColor, inherit) !important;'}`
                            }, opt.text);
                            optEl.addEventListener('mouseenter', () => {
                                if (!isSelected)
                                    optEl.style.background = 'rgba(255,255,255,0.06)';
                            });
                            optEl.addEventListener('mouseleave', () => {
                                if (!isSelected)
                                    optEl.style.background = '';
                            });
                            optEl.addEventListener('click', (e) => {
                                e.stopPropagation();
                                dropdown.style.display = 'none';
                                listContainer.innerHTML = '';
                                onChange(opt.value);
                            });
                            listContainer.appendChild(optEl);
                        });
                        if (listContainer.children.length === 0) {
                            listContainer.appendChild(h('div', {
                                style: 'padding: 6px; text-align: center; color: var(--SmartThemeEmColor); font-size: 10px; font-style: italic;',
                                text: __xT("fAdAlg83ik2")
                            }));
                        }
                    }
                    let selectSearchTimeout = null;
                    searchInput.addEventListener('input', () => {
                        if (selectSearchTimeout)
                            clearTimeout(selectSearchTimeout);
                        selectSearchTimeout = setTimeout(() => {
                            filterOptions(searchInput.value);
                        }, 1000);
                    });
                    document.addEventListener('click', () => {
                        if (dropdown)
                            dropdown.style.display = 'none';
                        if (listContainer)
                            listContainer.innerHTML = '';
                    });
                    container.appendChild(btn);
                    container.appendChild(dropdown);
                    return container;
                }
                missing.forEach(se => {
                    const selectOptions = [
                        { value: '', text: __xT("XNVnWLONlU1fI2frtHAI6fcjDfxRc9Ahg1Cn_mq2") }
                    ];
                    newEntries.forEach(ne => {
                        selectOptions.push({ value: ne.identifier, text: ne.name || ne.identifier });
                    });
                    let selectVal = manualMappings.get(se.id) || '';
                    const linkChk = h('input', { type: 'checkbox' });
                    linkChk.checked = saveLinkages.get(se.id) !== false;
                    linkChk.addEventListener('change', () => {
                        saveLinkages.set(se.id, linkChk.checked);
                    });
                    const linkSw = h('label', { class: 'zero-switch' }, linkChk, h('span', { class: 'zero-slider' }));
                    const compareBtn = h('button', { class: 'zero-btn sm', style: 'display:none; padding:2px 8px; font-size:11px;', text: __xT("nlNw4dd3efr") });
                    const identicalBadge = h('span', { class: 'zero-migration-badge matched', style: 'display:none; font-size:10px; margin-left:4px;', text: __xT("KlmA_SVJ03A") });
                    compareBtn.addEventListener('click', () => {
                        if (!selectVal)
                            return;
                        const targetP = newEntries.find(ne => ne.identifier === selectVal);
                        const sourceP = sourcePrompts.find(p => p.identifier === se.id);
                        if (targetP && sourceP) {
                            showContentCompareModal(sourceP, targetP);
                        }
                    });
                    let linkRow = null;
                    const updateLinkVisibility = (val) => {
                        const hasVal = !!val;
                        if (linkRow)
                            linkRow.style.display = hasVal ? 'flex' : 'none';
                        compareBtn.style.display = hasVal ? 'inline-flex' : 'none';
                        if (hasVal) {
                            const targetP = newEntries.find(ne => ne.identifier === val);
                            const sourceP = sourcePrompts.find(p => p.identifier === se.id);
                            if (targetP && sourceP) {
                                const score = getStringSimilarity(sourceP.content, targetP.content);
                                const pct = Math.round(score * 100);
                                identicalBadge.style.display = 'inline-block';
                                if (pct === 100) {
                                    identicalBadge.textContent = __xT("KlmA_SVJ03A");
                                    identicalBadge.className = 'zero-migration-badge matched';
                                }
                                else {
                                    identicalBadge.textContent = `${__xT("nkgQKLgDkZz")}${pct}%`;
                                    identicalBadge.className = 'zero-migration-badge new';
                                }
                            }
                            else {
                                identicalBadge.style.display = 'none';
                            }
                        }
                        else {
                            identicalBadge.style.display = 'none';
                        }
                    };
                    const select = createSearchableSelect(selectOptions, selectVal, (newVal) => {
                        selectVal = newVal;
                        if (newVal) {
                            manualMappings.set(se.id, newVal);
                        }
                        else {
                            manualMappings.delete(se.id);
                        }
                        updateLinkVisibility(newVal);
                    });
                    linkRow = h('div', { style: 'display:none; align-items:center; gap:6px; font-size:10px; color:var(--SmartThemeEmColor); margin-top:4px;' }, linkSw, h('span', { text: __xT("i0bfRDTq_IaM3bN_Cwqnnso2KkEgUXdPmzyAU2") }));
                    updateLinkVisibility(selectVal);
                    const row = h('div', { class: 'zero-migration-item', style: 'flex-direction:column; align-items:stretch; gap:4px; padding:8px 10px;' }, h('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:8px;' }, h('div', { style: 'display:flex; align-items:center; gap:4px; overflow:hidden; flex:1;' }, h('span', { class: 'zero-migration-item-name', text: se.n || se.id, style: 'font-weight:bold; max-width:100%;' }), identicalBadge), h('span', { class: 'zero-migration-badge missing', text: __xT("z8mD3ioxdJ0mYz"), style: 'flex-shrink:0;' })), h('div', { style: 'display:flex; justify-content:space-between; align-items:center; font-size:10px; color:var(--SmartThemeEmColor);' }, h('span', { text: `${__xT("wZIZUg9WdHb7sz")}${se.e ? 'ON' : 'OFF'}` })), h('div', { style: 'display:flex; align-items:center; gap:8px; margin-top:4px;' }, h('span', { text: __xT("da1weCFAG1z"), style: 'font-size:11px; color:var(--SmartThemeEmColor); flex-shrink:0;' }), select, compareBtn), linkRow);
                    inner.appendChild(row);
                });
                body.appendChild(inner);
            });
            dynamicContainer.appendChild(section.container);
        }
        if (searchInput.value) {
            searchInput.dispatchEvent(new Event('input'));
        }
    }
    async function updateSnapshotsDropdown() {
        snapSelect.innerHTML = '';
        currentSourcePreset = sourceSelect.value;
        if (!currentSourcePreset)
            return;
        const savedSnaps = SnapshotManager.list(currentSourcePreset);
        snapSelect.appendChild(h('option', { value: '__all_snaps_and_groups', text: __xT("sO5_yiqa4zcTj8K8") }));
        snapSelect.appendChild(h('option', { value: '__prompt_groups_only', text: __xT("dzYvhfH6vvrwn8Rt3MK9hK") }));
        snapSelect.appendChild(h('option', { value: '__snapshot_groups_only', text: __xT("dzYvhfH6jf828sRt3MK9hK") }));
        snapSelect.appendChild(h('option', { value: '__active_layout', text: __xT("dzwWzoSr1qAAOssmVdr9hK") }));
        savedSnaps.forEach(snap => {
            snapSelect.appendChild(h('option', { value: snap.id, text: snap.name }));
        });
        loadSelectedSnapshot();
    }
    async function loadSelectedSnapshot() {
        const snapId = snapSelect.value;
        selectedSnapshotObj = null;
        sourcePrompts = [];
        if (snapId === '__all_snaps_and_groups') {
            const prompts = await getPresetPromptsWithEnabled(currentSourcePreset);
            selectedSnapshotObj = {
                id: '__all_snaps_and_groups',
                name: __xT("763fCfsq-Yb"),
                presetName: currentSourcePreset,
                ts: Date.now(),
                entries: prompts.map(p => ({ id: p.identifier, n: p.name || p.identifier, e: p.enabled === true }))
            };
            sourcePrompts = prompts;
            nameRow.style.display = 'none';
            copyRow.style.display = 'none';
            applyBtn.textContent = __xT("kd830JhlpopF03_T7wA");
            importOnlyBtn.textContent = __xT("mHWN3aYfsDOSBK");
            importOnlyBtn.style.display = 'inline-flex';
            importOnlyBtn.disabled = false;
        }
        else if (snapId === '__prompt_groups_only') {
            const prompts = await getPresetPromptsWithEnabled(currentSourcePreset);
            selectedSnapshotObj = {
                id: '__prompt_groups_only',
                name: __xT("x4iyvtUp7mYCoap0"),
                presetName: currentSourcePreset,
                ts: Date.now(),
                entries: prompts.map(p => ({ id: p.identifier, n: p.name || p.identifier, e: p.enabled === true }))
            };
            sourcePrompts = prompts;
            nameRow.style.display = 'none';
            copyRow.style.display = 'none';
            applyBtn.textContent = __xT("lAQ12tUp7mYCoap0");
            importOnlyBtn.style.display = 'none';
        }
        else if (snapId === '__snapshot_groups_only') {
            const prompts = await getPresetPromptsWithEnabled(currentSourcePreset);
            selectedSnapshotObj = {
                id: '__snapshot_groups_only',
                name: __xT("x4iyvEFI0LaCoap0"),
                presetName: currentSourcePreset,
                ts: Date.now(),
                entries: prompts.map(p => ({ id: p.identifier, n: p.name || p.identifier, e: p.enabled === true }))
            };
            sourcePrompts = prompts;
            nameRow.style.display = 'none';
            copyRow.style.display = 'none';
            applyBtn.textContent = __xT("lAQ12EFI0LaCoap0");
            importOnlyBtn.style.display = 'none';
        }
        else if (snapId === '__active_layout') {
            const prompts = await getPresetPromptsWithEnabled(currentSourcePreset);
            selectedSnapshotObj = {
                id: '__active_layout',
                name: __xT("1hX326Fm426ZQrwM"),
                presetName: currentSourcePreset,
                ts: Date.now(),
                entries: prompts.map(p => ({ id: p.identifier, n: p.name || p.identifier, e: p.enabled === true }))
            };
            sourcePrompts = prompts;
            nameInput.value = `${currentSourcePreset}${__xT("uwztSYri0AgZg0")}`;
            nameRow.style.display = 'flex';
            copyRow.style.display = 'flex';
            copyCheckbox.disabled = false;
            const savedCopyPref = localStorage.getItem('zero_migration_save_copy');
            copyCheckbox.checked = savedCopyPref === null ? true : savedCopyPref === 'true';
            applyBtn.textContent = __xT("Or5nNNTuuxZCeK");
            importOnlyBtn.textContent = __xT("dyydQgoF");
            importOnlyBtn.style.display = 'inline-flex';
            importOnlyBtn.disabled = !copyCheckbox.checked;
        }
        else {
            selectedSnapshotObj = (SnapshotManager.list(currentSourcePreset) || []).find(s => s.id === snapId);
            if (selectedSnapshotObj) {
                nameInput.value = selectedSnapshotObj.name;
                sourcePrompts = await getPresetPromptsWithEnabled(currentSourcePreset);
            }
            nameRow.style.display = 'flex';
            copyRow.style.display = 'flex';
            copyCheckbox.disabled = false;
            const savedCopyPref = localStorage.getItem('zero_migration_save_copy');
            copyCheckbox.checked = savedCopyPref === null ? true : savedCopyPref === 'true';
            applyBtn.textContent = __xT("Or5nNNTuuxZCeK");
            importOnlyBtn.textContent = __xT("dyydQgoF");
            importOnlyBtn.style.display = 'inline-flex';
            importOnlyBtn.disabled = !copyCheckbox.checked;
        }
        const decouple = UiStateManager.get().decoupleJailbreak === true;
        const showParams = !decouple && (snapId === '__all_snaps_and_groups' || (!snapId.startsWith('__')));
        paramsRow.style.display = showParams ? 'flex' : 'none';
        manualMappings.clear();
        saveLinkages.clear();
        newEntriesCustomStates.clear();
        renderMappingUI();
    }
    const choices = popupChoices(contentBox);
    sourceSelect.addEventListener('change', updateSnapshotsDropdown);
    snapSelect.addEventListener('change', loadSelectedSnapshot);
    if (filteredSourcePresets.length === 0) {
        scrollContainer.appendChild(h('div', { class: 'zero-empty', text: __xT("C7t3LfvCknk_OF_EKYRQjjkkO6Nn2ZzI_vr") }));
        applyBtn.disabled = true;
        importOnlyBtn.disabled = true;
    }
    else {
        let defaultSource = filteredSourcePresets[0];
        let preselectedSnapId = null;
        if (preselectedSourceOrSnap) {
            if (typeof preselectedSourceOrSnap === 'string') {
                if (filteredSourcePresets.includes(preselectedSourceOrSnap)) {
                    defaultSource = preselectedSourceOrSnap;
                }
            }
            else if (typeof preselectedSourceOrSnap === 'object' && preselectedSourceOrSnap.presetName) {
                if (filteredSourcePresets.includes(preselectedSourceOrSnap.presetName)) {
                    defaultSource = preselectedSourceOrSnap.presetName;
                    preselectedSnapId = preselectedSourceOrSnap.id;
                }
            }
        }
        sourceSelect.value = defaultSource;
        choices?.sync();
        await updateSnapshotsDropdown();
        if (preselectedSnapId) {
            snapSelect.value = preselectedSnapId;
            choices?.sync();
            await loadSelectedSnapshot();
        }
    }
    async function executeImport(applyToggles) {
        if (!selectedSnapshotObj || !mappingResult)
            return;
        const { matched, missing, newEntries } = mappingResult;
        const promptIdMap = new Map();
        matched.forEach(m => {
            promptIdMap.set(m.snapEntry.id, m.targetPrompt.identifier);
        });
        for (const [snapEntryId, targetId] of manualMappings.entries()) {
            if (targetId) {
                promptIdMap.set(snapEntryId, targetId);
            }
        }
        const newManualLinks = {};
        for (const [snapEntryId, targetId] of manualMappings.entries()) {
            if (targetId && saveLinkages.get(snapEntryId) !== false) {
                newManualLinks[snapEntryId] = targetId;
            }
        }
        if (Object.keys(newManualLinks).length > 0) {
            try {
                const links = JSON.parse(localStorage.getItem('zero_manual_links') || '{}');
                const keyPair = `${selectedSnapshotObj.presetName}::${preset.name}`;
                if (!links[keyPair])
                    links[keyPair] = {};
                Object.assign(links[keyPair], newManualLinks);
                localStorage.setItem('zero_manual_links', JSON.stringify(links));
            }
            catch (e) {
                console.error('[Zero] Failed to save zero_manual_links:', e);
            }
        }
        menuBox.innerHTML = __xT("dr7aLkQPnaVZWS2txdZEMHHhS1mSSbRYuTdX_1UKTKEFE_XwixzDAKtxIyzU7KNJWbMkC1FN1CvwxNl42o93Wpjo_dfeC_xUO60lsJRQZdb8Bq3TMfFphzheoJoPMtfkryZ0V-fmjdtCgssAt_tk0q3CCebXPfj0KLZucnAs4woiFX1j4VwjQEifUrZNKWhuUg9JU2bZlAhqht07c78F3zpascvwt6G_g925U3cuhArv2HsxHeA63bKTWs0N0c426j_n9VAdtqICHXEe5eJyKsCqU3JCTQPWjoZP3toMxVPzMrCmcLMbQ3eOpVg5UjoWT0HTA19DEf72ptWZRE42X-64XewUrL2BBB0EdhzzNzBPmluaIb__G7A4JPagjHOndRmUWsnITdXeQNNAtvqpT-EymDWVOU3lVCUR_SZhz-UnBRTI2QkqoVbCGV7UuK");
        requestAnimationFrame(() => {
            setTimeout(async () => {
                try {
                    if (selectedSnapshotObj.id === '__prompt_groups_only') {
                        GroupManager.migrate(currentSourcePreset, preset.name, promptIdMap);
                        toastr.success(__xT("xQdQBQ-Nn8qUP0ooJFQJqHuY46Z5CnIV7tMXQK"));
                    }
                    else if (selectedSnapshotObj.id === '__snapshot_groups_only') {
                        SnapshotGroupManager.migrate(currentSourcePreset, preset.name, new Map());
                        toastr.success(__xT("xQdQBQ-Nn8qUP0ooJFQJqHuY9bsTDmIV7tMXQK"));
                    }
                    else if (selectedSnapshotObj.id === '__all_snaps_and_groups') {
                        const allSourceSnaps = SnapshotManager.list(currentSourcePreset) || [];
                        const snapshotIdMap = new Map();
                        for (const srcSnap of allSourceSnaps) {
                            const tempPreset = {
                                name: preset.name,
                                prompts: preset.prompts.map(p => {
                                    let isEnabled = p.enabled;
                                    const srcId = Array.from(promptIdMap.entries()).find(([s, t]) => t === p.identifier)?.[0];
                                    const srcEntry = srcId ? srcSnap.entries.find(e => e.id === srcId) : null;
                                    if (srcEntry) {
                                        isEnabled = srcEntry.e;
                                    }
                                    else {
                                        if (newEntriesCustomStates.has(p.identifier)) {
                                            isEnabled = newEntriesCustomStates.get(p.identifier);
                                        }
                                        else if (newEntriesState === 'on') {
                                            isEnabled = true;
                                        }
                                        else if (newEntriesState === 'off') {
                                            isEnabled = false;
                                        }
                                    }
                                    return { ...p, enabled: isEnabled };
                                })
                            };
                            const keepParams = keepParamsCheckbox.checked;
                            const newSnap = await SnapshotManager.create(srcSnap.name, tempPreset, keepParams ? {
                                samplingParams: srcSnap.samplingParams,
                                additionalParams: srcSnap.additionalParams
                            } : null);
                            if (newSnap && newSnap.id) {
                                snapshotIdMap.set(srcSnap.id, newSnap.id);
                            }
                        }
                        SnapshotGroupManager.migrate(currentSourcePreset, preset.name, snapshotIdMap);
                        GroupManager.migrate(currentSourcePreset, preset.name, promptIdMap);
                        HiddenManager.migrate(currentSourcePreset, preset.name, promptIdMap);
                        LinkageManager.migrate(currentSourcePreset, preset.name, promptIdMap);
                        if (applyToggles) {
                            const resolvedToggles = new Map();
                            preset.prompts.forEach(p => {
                                let isEnabled = p.enabled;
                                const srcId = Array.from(promptIdMap.entries()).find(([s, t]) => t === p.identifier)?.[0];
                                const srcP = srcId ? sourcePrompts.find(x => x.identifier === srcId) : null;
                                if (srcP) {
                                    isEnabled = srcP.enabled;
                                }
                                else {
                                    if (newEntriesCustomStates.has(p.identifier)) {
                                        isEnabled = newEntriesCustomStates.get(p.identifier);
                                    }
                                    else if (newEntriesState === 'on') {
                                        isEnabled = true;
                                    }
                                    else if (newEntriesState === 'off') {
                                        isEnabled = false;
                                    }
                                }
                                resolvedToggles.set(p.identifier, isEnabled);
                            });
                            await PresetManager.batchToggleMap(resolvedToggles);
                        }
                        toastr.success(__xT("qbkw9Y4rPReej_qyCBQv9OJDeCe73auhg_6foX1gSGEdD2"));
                    }
                    else {
                        const resolvedToggles = new Map();
                        matched.forEach(m => {
                            resolvedToggles.set(m.targetPrompt.identifier, m.snapEntry.e);
                        });
                        newEntries.forEach(ne => {
                            let isEnabled = ne.enabled;
                            if (newEntriesCustomStates.has(ne.identifier)) {
                                isEnabled = newEntriesCustomStates.get(ne.identifier);
                            }
                            else if (newEntriesState === 'on') {
                                isEnabled = true;
                            }
                            else if (newEntriesState === 'off') {
                                isEnabled = false;
                            }
                            resolvedToggles.set(ne.identifier, isEnabled);
                        });
                        for (const [snapEntryId, targetId] of manualMappings.entries()) {
                            const se = missing.find(x => x.id === snapEntryId);
                            if (se && targetId) {
                                resolvedToggles.set(targetId, se.e);
                            }
                        }
                        const newSnapName = nameInput.value.trim() || selectedSnapshotObj.name;
                        const copyName = copyCheckbox.checked ? newSnapName : null;
                        let newSnap = null;
                        const keepParams = keepParamsCheckbox.checked;
                        if (applyToggles) {
                            newSnap = await SnapshotManager.applySmart(selectedSnapshotObj, preset, resolvedToggles, copyName, keepParams);
                            toastr.success(__xT("7gq7YQmK2NExFcNqNwn-z6JECDpTa0"));
                        }
                        else if (copyName) {
                            const tempPreset = {
                                name: preset.name,
                                prompts: preset.prompts.map(p => ({
                                    ...p,
                                    enabled: resolvedToggles.has(p.identifier) ? resolvedToggles.get(p.identifier) : p.enabled
                                }))
                            };
                            newSnap = await SnapshotManager.create(copyName, tempPreset, keepParams ? {
                                samplingParams: selectedSnapshotObj.samplingParams,
                                additionalParams: selectedSnapshotObj.additionalParams
                            } : null);
                            toastr.success(`${__xT("hZsIUlGqBDWstz")}${copyName}${__xT("Y7LYepC08dW2zdOM")}`);
                        }
                        if (newSnap && newSnap.id) {
                            const srcGroups = SnapshotGroupManager.get(currentSourcePreset);
                            const srcG = srcGroups.find(g => g.sids.includes(selectedSnapshotObj.id));
                            if (srcG) {
                                const snapshotIdMap = new Map([[selectedSnapshotObj.id, newSnap.id]]);
                                SnapshotGroupManager.migrate(currentSourcePreset, preset.name, snapshotIdMap);
                            }
                        }
                    }
                    closeMigrationModal();
                    const p = await PresetManager.load();
                    const panel = overlay.querySelector('.zero-panel.active');
                    if (panel) {
                        renderSnapshots(panel, p || preset, modal, 'local');
                    }
                }
                catch (e) {
                    console.error('[Zero] Import failed:', e);
                    toastr.error(__xT("sYLI6_Yc8Rff432SGe6-j43wDpFl-haB"));
                    closeMigrationModal();
                }
            }, 50);
        });
    }
    applyBtn.addEventListener('click', () => executeImport(true));
    importOnlyBtn.addEventListener('click', () => executeImport(false));
}
export function openOpLogModal(presetName) {
    if (!presetName)
        presetName = PresetManager.cached()?.name || 'Default';
    const escapeHtml = esc;
    const existing = document.getElementById('zero-op-log-modal');
    if (existing)
        existing.remove();
    const logs = OpLogManager.get(presetName);
    const logModal = document.createElement('div');
    logModal.id = 'zero-op-log-modal';
    logModal.className = 'completion_prompt_manager_popup TH-script-editor-container regex_editor_template';
    Object.assign(logModal.style, {
        position: 'fixed',
        top: '0', left: '0', width: '100vw', height: '100vh',
        background: 'rgba(0,0,0,0.55)',
        zIndex: '22000',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        boxSizing: 'border-box'
    });
    const formatTime = (ts) => {
        const d = new Date(ts);
        const pad = (n) => String(n).padStart(2, '0');
        return `${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    };
    const getTypeColor = (type) => {
        switch (type) {
            case 'toggle': return 'var(--zero-accent-color, var(--SmartThemeQuoteColor, #7b8cde))';
            case 'batch_toggle': return 'var(--zero-warning-color, #ff8822)';
            case 'add': return 'var(--zero-success-color, #4CAF50)';
            case 'delete': return 'var(--zero-danger-color, #ff4d4f)';
            case 'snapshot_apply': return 'var(--zero-info-color, #2196F3)';
            default: return 'var(--zero-accent-color, var(--SmartThemeQuoteColor, #7b8cde))';
        }
    };
    let logItemsHtml = '';
    if (!logs || logs.length === 0) {
        logItemsHtml = `${__xT("Q_9BgZN4-vt5anr5B4yx9Im9rNf0KXkCwaIyRxppECpap8L4qrZOWSZ48DshqZhDahouGAEmpPupa20PxpshkZBRjnLlKmQag5Qf8ET4i1dIOkygHN8egRaLXBRm7kb4Jv1yUoKpLxNs01NtGlqrYiT3NwWL8SEKv30ECiwr7W1Bde4NcMh6GrUPFg00AttQsGwjkHg_LsRPvGPZ8wHVHuNAB9ZTefa_RZzbIF12IhiojFuzedRnzLz_d5AXuY6zRrooMJkD7eBgn3pgpWKnjtT4teFAytzwsAm729Gt0L5yLpRi5PG8XKs97Uzr-QyfsDkjMCrYYWsQq96cnjwQom1dz4Jca6RbVZbnVTNq66oW0FmTSkKo6kjwjbtyEaDyybwAtdA2yAdH6zcondHiK_846IHtH5kQJnY8u0QL")}${escapeHtml(presetName)}${__xT("oHzr8vDOKEo2mFeOMdfGuKVqP21lT66x")}`;
    }
    else {
        logItemsHtml = logs.map(l => {
            const color = getTypeColor(l.type);
            const timeStr = formatTime(l.ts);
            let detailHtml = '';
            if (l.detail) {
                detailHtml += `<div style="font-size: 12px; opacity: 0.75; line-height: 1.4; padding-left: 2px;">${escapeHtml(l.detail)}</div>`;
            }
            if (l.itemsDetail && (Array.isArray(l.itemsDetail.on) || Array.isArray(l.itemsDetail.off))) {
                const onList = (l.itemsDetail.on || []).map(n => escapeHtml(n));
                const offList = (l.itemsDetail.off || []).map(n => escapeHtml(n));
                const totalCount = onList.length + offList.length;
                if (totalCount > 0) {
                    detailHtml += `${__xT("jh4j5VemGCge4YrAmxu7WDZCcetVlfbxSIgiZzzPr5_xCcpBbdsjL_qb1xto-RJvmks8U_djXHZ7Vw95SqmUklcgb2sDiGsBSCxk32-6W575wDyJrrBnPvH5KUwAgAhDOaBoqMxuBO8a5CAHv9mEij_LmHFZ22OURFj83EjhZ6nL7dk5xqgyUBlL01Rjk6MEj15dDI2V7jlw5iROBc3oIs9kNe9HBxHws-BgrS4wg7v8zF4uYNYKdDK6hESFJKrcYYVuPSvmqLgTuHoFrvqttofADBm-EB7ZKG3-_3JWbw4X_svA95GvxT8wNWJ55rCgwC5qS0_p1sX0b626gkSbv0MKCBDKVwRHSBnT7F1RWrmyrTvruujUVwISbDL40__Ls4hHTwfSOfD3nkF3tQ0DVfgYpGtrbo9owCmyp0g3G5XIc3CU66PEd8E7DMRA4K-J52nZ_tBh9XkuGTZhK5RX97x90MjTAyZvkYroERRu05A4XsCX2NEqvoiHSZCoqaEfZV-ZNQC0Fa-u1XfnGyDcXDZisdgW0bEypwG1upzf6_iEwq31wwepxo3WyBW1B5nw6N7X6oZOVFRyLA9-ttzyTmgIKccqQ8ZfVuajLrUPpbBy42q5_8UyIeWZliSWy9uGxJeLP3KNhR3l_r4DVz6jZ3ZqEHXXwr2D9yLxTb0MSgpiMMzvDx6RYpbpze2p6lM4Wiip_pHjKvamftoV3aaz69pRfmteIwTcCHmAqrdSdXC-p-qevbxg2U2F3NePA5pvECCrvuTjDbX7AHqEla3m-Il1x-XycZDYG8qkuC3ojKSe_xh0FeYKpMsFhCWKi5aThZ6FAe4a-4w2Ei0AgDlToVxYWYoraRLBtzzfn3PMpYZ0PCv3PqLvZqNE4KvCucfEjKO4pqi6G5Q4OF9JLOtZqLliwT4qHseJUuuVQoAa-FTUMMDdUISNnA-UUQ4Qj8qUMCoMLL17aqi4KfgJCjt2sblWxTPXZe4uii3wzJNZadHunnnf76A")}${totalCount})
                            </summary>
                            <div style="margin-top: 6px; padding: 8px 10px; background: rgba(0,0,0,0.25); border: 1px solid rgba(255,255,255,0.06); border-radius: 6px; display: flex; flex-direction: column; gap: 4px; max-height: 150px; overflow-y: auto; word-break: break-all;">
                                ${onList.length ? `${__xT("F7_XGjqx_Ec9CVi3rgwr3OUnwb_twuvG5UeFNc2fRHOo-bES3mKim41fLDbgAu8ibOgWAV6DCFAnd2XVtu63EHR-sbGEcxXhvqsAwLTBJRr")}${onList.length}]:</strong> ${onList.join(__xT("hr3"))}</div>` : ''}
                                ${offList.length ? `${__xT("F7_XGjqx_Ec9CVi3rgwr3OUnwb_twuvG5UeFNc2fRHOo-bES3mKim41fLDbgAu8ibOgWAV6D8NAqdSQVTu63EH5-sbGEcxXhvqmavGrwJRr")}${offList.length}]:</strong> ${offList.join(__xT("hr3"))}</div>` : ''}
                            </div>
                        </details>
                    `;
                }
            }
            return `
                <div style="display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); border-radius: 8px;">
                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                        <div style="display: flex; align-items: center; gap: 6px; min-width: 0;">
                            <span style="font-size: 10px; font-weight: bold; padding: 2px 6px; border-radius: 4px; background: ${color}22; color: ${color}; border: 1px solid ${color}44; white-space: nowrap;">${escapeHtml(l.typeText || __xT("Gk29sK"))}</span>
                            <span style="font-size: 13px; font-weight: bold; color: var(--SmartThemeBodyColor); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(l.itemName || __xT("6JG4gdvPyhr"))}</span>
                        </div>
                        <span style="font-size: 11px; opacity: 0.5; font-family: monospace; flex-shrink: 0;">${timeStr}</span>
                    </div>
                    ${detailHtml}
                </div>
            `;
        }).join('');
    }
    logModal.innerHTML = `${__xT("Kw5m3ow5_mZwIlK07yj8IXB-qgbwqkqtKPQ2ZGZDCV3mq0jdS2vRmoDw-uHsjuSbk4q7XiiFv6RZOiQi9LZ3PDS-AEImpFVfqFZxEPLP7Y-563tUm3_PBwB92V3_8HaSDT1wPoslmnwTF7PBmrDIJ9p02i7rTUQwM_-C6nBQ9wzRXgJCU1A6fVjMzucCJKB3wiLLQT21pekjjldK-uMug4QZkCUmZuLaIPR9zGV7mtBnEJ4XzFc-NNuE6FsM2dSCOTx7fH_RAwEDIKFVJLRUZpBH5_0KULxubWpKsPqtkgOjpqgn422G4vXm9U6g38ieYwnZRZbF3uIEpNys1kSM60ToJhD4e3NFiBzXRWfqPF3qpcdMwjOYPROI9GxQV_uF3GaWJNJsT06k1sTkOw_fZRpHkPECSmke7hOJOovUQw1lxjVWu8mUFWOAktTwBdcSUkT-sBlV022klVf9L_Hrno_NOZ0ctMEaxwSXUe_Z3_oQcVVx6rGiiUiVpHv9zpqFE2w0GE416EZ0wDnaJwXUcih03ZAYvJH4G2L9EnmPOHZQxKYHo5qxBw69oZYkZGJBMhRFlIZr72D4mKLnK6sVxWa4Myuw2RU7P5jaytC5y1GE-81tI_DCFn1yYvZeP195l0SP_GYziRrvA93kbGUIy4HzI1hgliCh0QTkG7-zOXAGI7YCk0gumrR8IGqIRX0ghNASEkMjuM17nXQ2Imut14qtjTUcjlBjRDxWsIBZJwSWxGbnzYaYJmqOwh0hJmqf8_ito-uK0dCZ6Nl_Ka16N1rovxusCK8Ga1nW2aU-VKW025PmhzdT0EP-XnalaYyQm350_gMo8vECa3i5DOjtqfz547avmwPE4BGIp7ic2I_lRoKGDfq6nqF8etBpaDpG2c0bfO6DW3mve6UY1VEkW1ObPgBHoaPb2zMIXo6MTRAHEpijHvXSIMZAHnsHpA1KxoRj9h6FrfGH7o8gioJ4BXw3fmre1brBGvsxpxu-rBs6ptVJX8S5eVUawvngHba5DKy_tIYZNKY_mqtGK-ju-eDpbFQ-SiSyY6qLQrG5KgOip762J8nJdSm4DED-8UskXm4TJhqCIQauadsLprOxtCdy9Abyot350MRZTpGWOzqFTraNAb4wsJbOEu1iQIlxb1OZ91vX1KMQVnd3t9tuEuomcw_pVnd-0R76avZAFMJUN4sGTCat9jIrSOwwHnEKqVSMWDUxlVMabKOoyP5j6BoTpBr4UZdi_wTXfV79PuUCxK-ASv2T_uga5kzGcaHaAf4k6_tsNRhw0egI0ndqOs0qKuyBmLAZ_qO3surdcCASaPcoKgRTsTUgDb1CZs09fEFcNHipdQyA-Xb1DLsNUc8u8yDzq-RVUPDNDJWW40eLqboSD36PW7AcxEeGGQpbA6OHjbBmd1uCqP0VwpdUHemS_7qeCoy1eY75NxIQxgcULpToE1qI_M57wur6wiK48DfHSlcW8qQuvn9l3rPYFzY9sI57omU2ia1tBQuejrbLvzdWsu3SFwOdf4_mV5h5eG1fkHDS0E_C-8ZcBE-tI869HBCJNUANqcb74rMn-zPNM-4quC-lVzhR3hb-fYxWpEUi3p6-kcC63c27Lc5Yq050cK8uvAlCsgeLGdehcIcYXI28KSjbtqfx51bUU7iwPxpfyTN_TiT9pSvVwAg1EzwI0iNJuexIXiJOYBJivEOobE_dkP_VACQ86VJ9YNr9MCSKeHX0MZdMik6iuhhdkoTEMLJkZcpS8xXBsGErhidh-dsaTYnP9MIcbDK8cc5KRTIUGK2O4a_j9SRBBV_DJ_vKNWemjOE76Log_f52xTjgiB286E4X-cinLGFJrv7x1HDk6SVfD4FDBe1oi0mW5_3vqQNk4-UYby0Ocyggozx4MBOwB8q-8kzhmmrU67kJRwnUmtczG0NWo28ELTOWuYMlZ9oVMrjSeUtFm2ij0ao9nTL2fwEBofoJsRP_yIOW3zcwDLoZZVU7iXU-GoUKhtfHd7U08GrW38CKp4B7aQWcS6nayJevtmAGxifHiQ21ge2Dyp4lWV1O6R9UntrexgFEq06ScGd2n7faOXCwDxSyC1uR31qljaCjuguD4I3BrC-TNBjGIc8D1bLY76jubI9rEoP5dr7gZqAHQ3c6w6pXUgPSY9D6zjm-0o-jlzeKM7nFXZB4BJ9bkEI-p6DDPWNndh9jzYDRX-k0iNg2xARvgAUvL66M2Z3LLijKAbXeVJ7cY8S4X1HCIFXkoIZA16Op72qorpeo2Mn8CaJsk7U_MoE7RW3Bdr9OZ13ovzvB-LxQzy-sQ4DB6gywUYZqEd0dwOLC2TDYU8hyIq2G30e7Of5NNL6LRTx49X7dw3vWSyosrfYvvoNhBB_qN97h8-EgEN3OWq0aWkwTwCNWxpDgcTJwE2WMsQLu3oPzxytJvgIO-2KNpoEHmvlinYgMw_Gg4avD_mDRv2jwFx1a9njC0TbjWUTzAl3USiEk_1Kg3VIBDPSKOiRR4A8-97fLUODAzj8QTQgtp-VKiPS_nhQeIQjv84ffgt3XIhQDGCH4moUz644ToNa0ofkv-nbBcSRZEcnZ360bgASW281zLvQCPoykowVpx-f6sL999MotvPWaxT7_Sg-Z5KIFEkJa4GX1w0f1vhGAniy_6c05hpRyx57kKXEBSo7Uj3yqiEuIgxXlattpM7oiXHaon7QsUP320WlO7TcdI_ls5g5R_wX_F2O15LwA7UTkhgCqzhD2hEDvtyML9174BnOUUX1YBHrndZkG4te2cVFYwDF_a5rOQSIT_SX8RNos")}${logs.length}${__xT("0zB4lpKsE1tRJZm2ExwuhK")}${escapeHtml(presetName)})</span>
                </div>
                <div id="close-zero-op-log-modal" class="interactable" style="cursor: pointer; padding: 4px 8px; opacity: 0.7;"><i class="fa-solid fa-xmark"></i></div>
            </div>

            <!-- Body (Logs List) -->
            <div id="zero-op-log-list" style="padding: 14px; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 8px;">
                ${logItemsHtml}${__xT("5xygxuX01hutgw5WO7UwoG4QEhe_mMN0T-nQWrc6rOLeWvzH4jIXUktdva7vu7nW-7EQvdyRfpe3Z2PlLcwz2W-btSMp6Ys7s687uC43pFp6EF0lfPMHwGol2Ah9tmFK2qbzdRU6upApGk1_6Rz_6w3h0PcOoDE3Y0m8xiplE-JQg3H916gPZQF-f9L7JYUffceieLXlqABRxS3AFTnI0SWAj-ewQr6wmeCZBHv6e_Dq72LKPyMn_YSxWfOKuY9igP49TbSYBE-OVFKObE4x6bKacmRdUHIBJvr3eRUJv1_Uk7n9a4zv-7xIfEb5uKDHCYRVm67KXPIyntkStYQWDgmk-r5x_tHrN3Pdj15lH0-3XLPQyJuzr1dbEGkSUgVtuYw3HNkTN75PM6Lc57_Cy8OnXCJNhIfj8-sSC3GMhGmBA5ITmd5ry_K6sypd-G2bmKyf2Bc-As-kvmBuerzU4pToGGKdlS9zNIyZgAkshsOZ9Enx8oUS3CkQ_FX8l5Vr6Ka3C_-658LIeXEDWMuAuRJSu9NZKjeSheNh8Xlp_m8wQPH_l4f-9W5lOgxHvdrLmysUhQQsBhHUpt_vzOLE4unRM4cUMcU628NQH0Sl0BIFTfVGcHejY_l2V4jLue9Kfawg8GLu7_aygQ9-ftja7DzaT1wQp_P29eIr5P0uPdwS9zsrjhVp17wXtdvWAxYQ3yQIARKhED70XUdr7l2xQM9NjYZYUsbHINsIW03-Cto4H5X5rOYO8ZHlUc1MT_X1es13ZhZ4R2nAf-e_FbCoXFjwfw0wQ9s8F3-zCcp_F8Ik1MR0-d2-doMQZPQ6bKJeNt21T7fMQw3he_kTmOPj3KP8sch1q6n0YecsW9wbPNp_zsXDg19laahreD2lS-0Gp6EQM-Mnhwr0b1r8uYb-q80SEfex4bvzm6wqNeNJ3_yq3WIeaNjc6dx-FURDwDBH7oXlpt6SJuplrTYgXO2ugTwfyGRAQBcU5_kMwTZ6FvXsN4SWPl2l4SHFWICp8cQ_KuRxT8cXihRBo1bwAnhHM_w2Zttz8QvgSAq1x_ypgGuQL3OUAtZ8laworbWhYvfx2srjJdW70MHvh_lQqZZLA3ZNBxHcSgpnG_ZnzPTtQDyAY5t-37DY3M_jHFP39gCkD55BD2-VHzrp6B2MRUBWlvxonzbwKWAPS9g1ZeMpDk92BNgRD_jOSIIAkSUYI_1rO0Pa1bUO7Crj9gjP8GdkNSZKUu-CL15GK_qwURaZy8Wibse1AYwXmrNTi-7SPfKEr6sDUNZDSHf811TOXNtJoa_fCcR0DYXOiOcv7kYgW110-clCoucKSBzGeS2Cp17hS67b8RtihNBsj2C-IndxtWszuuC9RhaHpp_c7BeBbf3SK0zFzDu6j85hs2OreQ_srzWTfa1AV_jnQsTx9SGSPXyJMXS61MoC893_93Ro-GwZzB-YHTSbJ3-XNnlnZ3_iH5Z1zpWkl2vyL9cf3ouNJdgbP4Y6pH5IwT0zmEXG8bwnUdHF7BbLUFM807j4nqYxgG-mDNVdkytfM_tesPP0re1HW5e4bshTInjcvY0-EPgIq_snqa3I9oNkucB_NoN-YhYubEaxi8K0XFkkfujj7H9OSuPXh5WH4gH3CW-b0RsiLUFk_aAqOym5hWHnI4r49_bhN9LvzVzSJmErt1Q_El7l7e5-wsd1RUelZJZ7Jlz86LbzjfuwFTstQ0NRGggquxfyNxF73rvvM0sR3hV4wVB1OWTzI5EexybMwVARX6Gsu_nPmbqCo3JUeTdBdkWNjGjKMSxliWJNfTJDaEMEzIK2wLdMOsMzLGo6GM_HSyT0ZOPKc9JPrhcykz_s-p7wrJ_d5tFznlMeDHdYev7FTCgcI2wQfB_MDWQj6p9fd7fej-2YVAI5sjIbPezj366wPIqegO0PLgtBioqw7iIjeVWhiJE4eT5veeA1bclLGdS6PoR62sFgVWddA_Hv2ATkrTI0GdxEL8GsBiRrxgqJT0GN048WWqTHB-s948EJqJqs0ceVA2zXjS3Hl4EWeUWrDCqcm6tbcwbB2S4LXb0pPyC-Uz14o60_DFCRT5H-ErRWqlK-TgqbQ4gpqpVGB6Xv3NkbjLnKYiQap_squhN14Mw3Qm9Bmu_XsdKijkxQnATywuhSj727yYeqovyc3iJvq7-VWQWAK52eC9PnOB9yMqga21UIQheyY6ioEDw07_IRWFrM3tzOshspKehSJQrdLp2StIbzX4tn35sTZC18FUjqp_il6sRpyLfyzSxzteTY5cc6nZ68T8fEwcMdcI1W8lmW5alu4_5HnfdMYAema2EVDV55Lf4TcPhZC0FWpL6iKQ2cvrXssMDimp7bQSttt_8b70b8tQ4g_2FLf87EYWViHP7GT5ypmyVgoJ_XRMuoA0Pq3DTI6z")}`;
    document.body.appendChild(logModal);
    const closeLogModal = () => logModal.remove();
    logModal.querySelector('#close-zero-op-log-modal').addEventListener('click', closeLogModal);
    logModal.querySelector('#confirm-zero-op-log-btn').addEventListener('click', closeLogModal);
    logModal.querySelector('#clear-zero-op-log-btn').addEventListener('click', () => {
        OpLogManager.clear(presetName);
        toastr.success(`${__xT("ITIWxtXm8Mz")}${presetName}${__xT("Y75Pwj5FsZcVnuVX")}`);
        openOpLogModal(presetName);
    });
    logModal.addEventListener('click', (e) => {
        if (e.target === logModal)
            closeLogModal();
    });
}
window.addEventListener('zero-snapshot-applied', ({ detail }) => {
    if (_currentPreset?.name === detail?.presetName)
        _isSnapshotDirty = true;
});
$(window).off('zero-history-changed.snapshot zero-content-updated.snapshot').on('zero-history-changed.snapshot zero-content-updated.snapshot', () => {
    _isSnapshotDirty = true;
    revision++;
    if (!_isOpen || !_currentModal?.isConnected || refreshFrame)
        return;
    refreshFrame = requestAnimationFrame(async () => {
        refreshFrame = 0;
        const request = revision;
        if (!_isOpen)
            return;
        PresetManager.invalidate();
        const fresh = await PresetManager.load();
        if (request !== revision || !_isOpen || !fresh || !modal?.isConnected || modal.querySelector('.zero-confirm,.zero-other-snaps.selecting'))
            return;
        const content = modal.querySelector('.zero-content'), panel = content?.querySelector('.zero-panel.active');
        if (!panel || fresh.name !== _lastRenderedPresetName) {
            modal.replaceChildren();
            buildModal(modal, fresh, PresetManager.listNamesSync());
            _lastRenderedPresetName = fresh.name;
        }
        else {
            const top = content.scrollTop;
            renderSnapshots(panel, fresh, modal, UiStateManager.get().snapshotViewMode === 'other' ? 'other' : 'local');
            content.scrollTop = top;
        }
        _isSnapshotDirty = false;
        _modalBuilt = true;
    });
});
