import { T as __xT } from "../textTable.js?v=1.2.0";
import { touchDevice as snapshotPhone } from "../shared/pickers/touch.js?v=1.2.0";
import { ThemeManager } from "../shared/ui/theme-manager.js?v=1.2.0";
import { PresetManager } from "../core/presets/manager.js?v=1.2.0";
import { UiStateManager } from "../core/storage/settings.js?v=1.2.0";
import { HistoryManager } from "../core/history/undo.js?v=1.2.0";
import { detectPresetRenames } from "../core/presets/renames.js?v=1.2.0";
import { getOpenai } from "../platform/openai.js?v=1.2.0";
import { closeSnapshotEditor } from "./editor/index.js?v=1.2.0";
import { bindSnapshotViewport, onPhone } from "./layout.js?v=1.2.0";
import { getOffscreenTransform, applySnapshotModalGeometry, saveFloatingPosition } from "./geometry.js?v=1.2.0";
import { listenOutside } from "./outside.js?v=1.2.0";
import { createSnapshotPanel } from "./panel.js?v=1.2.0";
import { createSnapshotTasks } from "./tasks.js?v=1.2.0";
import { createOperationLog } from "./operation-log.js?v=1.2.0";
const { openOpLogModal, disposeOperationLog } = createOperationLog();
export { openOpLogModal };
const changes = 'zero-history-changed.snapshot zero-content-updated.snapshot';
let current = null;
function onDataChange(view) {
    view.panel.invalidate();
    view.revision++;
    if (!view.open || !view.panel.presetName || !view.modal.isConnected || view.refreshFrame)
        return;
    view.refreshFrame = requestAnimationFrame(async () => {
        view.refreshFrame = 0;
        const request = view.revision;
        if (!view.open)
            return;
        PresetManager.invalidate();
        const fresh = await PresetManager.load();
        if (request !== view.revision || !view.open || !fresh || !view.modal.isConnected)
            return;
        view.panel.refresh(view.modal, fresh);
    });
}
export function markSnapshotDirty() {
    const view = current;
    if (!view)
        return;
    view.panel.invalidate();
    if (!view.open || view.syncFrame)
        return;
    view.syncFrame = requestAnimationFrame(() => {
        view.syncFrame = 0;
        if (view.open)
            view.panel.sync(view.modal);
    });
}
function bindHost(view) {
    const flush = () => PresetManager.flushNativeRender();
    const applied = ({ detail }) => {
        if (view.panel.presetName === detail?.presetName)
            view.panel.invalidate();
    };
    const changed = () => onDataChange(view);
    window.addEventListener('beforeunload', flush);
    window.addEventListener('zero-snapshot-applied', applied);
    $(window).on(changes, changed);
    return () => {
        window.removeEventListener('beforeunload', flush);
        window.removeEventListener('zero-snapshot-applied', applied);
        $(window).off(changes, changed);
    };
}
export function initSnapshotUI() {
    if (current?.overlay.isConnected && current.modal.isConnected) {
        return { overlay: current.overlay, modal: current.modal };
    }
    if (current)
        disposeSnapshotUI();
    document.getElementById('zero-overlay')?.remove();
    const overlay = document.createElement('div');
    overlay.id = 'zero-overlay';
    overlay.className = 'zero-overlay';
    const modal = document.createElement('div');
    modal.id = 'zero-modal';
    modal.className = 'zero-modal zero-modal-card';
    overlay.appendChild(modal);
    const tasks = createSnapshotTasks();
    const view = {
        overlay, modal, tasks, open: false, toggledAt: 0, restoredAt: 0,
        revision: 0, refreshFrame: 0, syncFrame: 0, openFrame: 0, hideTimer: 0, modeTimer: 0,
        releaseOutside: null, releaseViewport: null, ball: null
    };
    view.panel = createSnapshotPanel({
        isOpen: () => view.open, closeUI, minimizeSnapshotUI, tasks,
        reopen() {
            view.panel.invalidate();
            closeUI();
            view.modeTimer = setTimeout(() => {
                view.modeTimer = 0;
                view.toggledAt = 0;
                openUI();
            }, 40);
        }
    });
    overlay.onclick = e => {
        if (e.target === overlay && Date.now() - view.restoredAt >= 350)
            closeUI();
    };
    modal.onkeydown = event => {
        if (event.isComposing || event.defaultPrevented)
            return;
        if (event.key === 'Escape' && modal.querySelector('.zero-snap-list')?.editor?.back()) {
            event.preventDefault();
            event.stopPropagation();
        }
    };
    const state = UiStateManager.get();
    applySnapshotModalGeometry(modal, overlay, state);
    modal.style.transform = getOffscreenTransform(state);
    overlay.style.display = 'none';
    overlay.style.visibility = modal.style.visibility = 'hidden';
    document.body.appendChild(overlay);
    view.unbind = bindHost(view);
    current = view;
    return { overlay, modal };
}
function releaseWindow(view, persist) {
    const { modal, overlay } = view;
    view.open = false;
    view.revision++;
    view.releaseOutside?.();
    view.releaseViewport?.();
    view.releaseOutside = view.releaseViewport = null;
    clearTimeout(view.hideTimer);
    clearTimeout(view.modeTimer);
    cancelAnimationFrame(view.openFrame);
    cancelAnimationFrame(view.refreshFrame);
    cancelAnimationFrame(view.syncFrame);
    view.openFrame = view.refreshFrame = view.syncFrame = 0;
    if (overlay.querySelector('.zero-touch-open[aria-expanded="true"]')) {
        document.getElementById('zero-touch-options')?.dispatchEvent(new Event('cancel', { cancelable: true }));
    }
    overlay.querySelector('#zero-migration-modal')?.dismiss?.();
    view.panel.pause(modal, persist);
}
export function disposeSnapshotUI() {
    const view = current;
    disposeOperationLog();
    if (!view)
        return;
    current = null;
    view.unbind();
    view.tasks.dispose();
    const panel = view.modal.querySelector('.zero-snap-list');
    if (panel)
        closeSnapshotEditor(panel);
    releaseWindow(view, false);
    view.overlay.onclick = view.modal.onkeydown = null;
    view.overlay.remove();
    view.ball?.hide('snapshot');
}
export function minimizeSnapshotUI() {
    const view = current;
    if (!view)
        return;
    UiStateManager.save({ snapshotIsMinimized: true });
    closeUI();
    import("../shared/layout/floating-ball.js?v=1.2.0").then(({ FloatingBall }) => {
        if (view !== current || view.open)
            return;
        view.ball = FloatingBall;
        FloatingBall.show('snapshot', restoreSnapshotUI);
    }).catch(() => { });
}
export function restoreSnapshotUI() {
    if (current)
        current.toggledAt = 0;
    openUI();
}
export function toggleUI(forceState) {
    const isOpen = current?.open && current.overlay.classList.contains('open');
    if (typeof forceState === 'boolean' ? forceState : !isOpen)
        openUI();
    else
        closeUI();
}
async function populate(view, openedAt) {
    const isCurrent = () => view.open && view.toggledAt === openedAt && view.modal.isConnected;
    try {
        if (!PresetManager.getPromptManager())
            await getOpenai();
        if (!isCurrent())
            return;
        PresetManager.invalidate();
        let preset = PresetManager.loadSync();
        let listInfo = PresetManager.listNamesSync();
        if (!preset)
            [preset, listInfo] = await Promise.all([PresetManager.load(), PresetManager.listNames()]);
        if (!isCurrent())
            return;
        if (!preset) {
            toastr.error(__xT("K69cL5CzFzIx0KUk"));
            closeUI();
            return;
        }
        view.panel.restore(view.modal, preset, listInfo);
        detectPresetRenames().catch(e => console.warn('[Zero] detectPresetRenames background check:', e));
    }
    catch (e) {
        if (!isCurrent())
            return;
        console.error('[Zero] openUI RAF error:', e);
        toastr.error(__xT("zASblZfqu0MdzftG"));
        closeUI();
    }
}
export async function openUI() {
    const now = Date.now();
    if (current && now - current.toggledAt < 150)
        return;
    ThemeManager.applyTheme();
    const { overlay, modal } = initSnapshotUI();
    const view = current;
    view.toggledAt = view.restoredAt = now;
    clearTimeout(view.hideTimer);
    clearTimeout(view.modeTimer);
    view.panel.cancelSearch();
    if (UiStateManager.get().snapshotIsMinimized)
        UiStateManager.save({ snapshotIsMinimized: false });
    import("../shared/layout/floating-ball.js?v=1.2.0").then(({ FloatingBall }) => {
        if (view !== current || !view.open)
            return;
        FloatingBall.hide('snapshot');
        view.ball = null;
    }).catch(() => { });
    const layout = snapshotPhone() ? 'phone' : 'desktop';
    if (modal.dataset.snapshotLayout !== layout)
        view.panel.invalidate();
    modal.dataset.snapshotLayout = layout;
    modal.dataset.zeroSkin = ThemeManager.panelSkin(onPhone(modal));
    ThemeManager.applyGlass(modal);
    applySnapshotModalGeometry(modal, overlay, UiStateManager.get());
    view.releaseViewport?.();
    view.releaseViewport = bindSnapshotViewport(modal, overlay);
    view.open = true;
    overlay.style.display = 'flex';
    overlay.classList.add('open');
    modal.classList.add('open');
    overlay.style.visibility = modal.style.visibility = 'visible';
    modal.style.transform = 'translate3d(0, 0, 0) scale(1)';
    modal.style.opacity = overlay.style.opacity = '1';
    overlay.style.background = overlay.style.backgroundColor = 'transparent';
    overlay.style.pointerEvents = 'none';
    modal.style.pointerEvents = 'auto';
    view.releaseOutside?.();
    view.releaseOutside = listenOutside(modal, () => view.open && Date.now() - view.toggledAt >= 200, closeUI);
    cancelAnimationFrame(view.openFrame);
    view.openFrame = requestAnimationFrame(() => {
        view.openFrame = 0;
        populate(view, now);
    });
}
export function closeUI() {
    const view = current;
    if (!view)
        return;
    const now = Date.now();
    if (now - view.toggledAt < 150 && !view.open)
        return;
    view.toggledAt = now;
    const { overlay, modal } = view;
    closeSnapshotEditor(undefined, true);
    PresetManager.flushNativeRender();
    releaseWindow(view, true);
    const state = UiStateManager.get();
    if (!onPhone(modal) && window.innerWidth >= 800 && state.snapshotWindowMode === 'floating') {
        saveFloatingPosition(modal);
    }
    overlay.classList.remove('open');
    modal.classList.remove('open');
    overlay.style.pointerEvents = modal.style.pointerEvents = 'none';
    modal.style.transform = getOffscreenTransform(state);
    modal.style.opacity = overlay.style.opacity = '0';
    view.hideTimer = setTimeout(() => {
        if (view.open)
            return;
        overlay.style.visibility = modal.style.visibility = 'hidden';
        overlay.style.display = 'none';
    }, 240);
    try {
        HistoryManager.clear();
    }
    catch (e) {
        console.error('[Zero] Failed to clear history:', e);
    }
}
