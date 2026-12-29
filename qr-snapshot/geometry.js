import { touchDevice as snapshotPhone } from "../shared/pickers/touch.js?v=1.2.0";
import { onPhone } from "./layout.js?v=1.2.0";
import { UiStateManager } from "../core/storage/settings.js?v=1.2.0";
export function getOffscreenTransform(state) {
    const isDesktop = window.innerWidth >= 800 && !snapshotPhone();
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
export function applySnapshotModalGeometry(modalEl, overlayEl, state) {
    const modalStyle = state?.snapshotModalStyle || 'center';
    const scale = state?.snapshotModalScale || 80;
    const winMode = state?.snapshotWindowMode || 'fixed';
    const isDesktop = window.innerWidth >= 800 && !onPhone(modalEl);
    const useDefault = modalStyle === 'center' && (!isDesktop || winMode === 'fixed') && state?.snapshotModalScale == null;
    modalEl.classList.toggle('zero-default-size', useDefault);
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
            const phone = useDefault && onPhone(modalEl);
            modalEl.style.width = phone ? '100%' : '92%';
            modalEl.style.maxWidth = phone ? '100%' : '520px';
            modalEl.style.height = phone ? '100%' : `${scale}vh`;
            modalEl.style.maxHeight = phone ? '100%' : '90vh';
            modalEl.style.borderRadius = phone ? '0' : '14px';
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
export function saveFloatingPosition(modal) {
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
export function bindSnapshotWindow(modal, header) {
    if (onPhone(modal))
        return;
    import("../shared/layout/window.js?v=1.2.0").then(({ WindowManager }) => {
        if (!header.isConnected)
            return;
        const winMode = UiStateManager.get().snapshotWindowMode || 'fixed';
        if (window.innerWidth >= 800 && winMode === 'floating') {
            WindowManager.makeOverlayDraggable(modal, header, () => {
                if (header.isConnected)
                    saveFloatingPosition(modal);
            });
        }
        else if (window.innerWidth >= 800 && winMode === 'docked_right') {
            WindowManager.initDockResizer(modal, 'docked_right', (widthStr) => {
                if (!header.isConnected)
                    return;
                UiStateManager.save({ snapshotDockRightWidth: widthStr });
                try {
                    localStorage.setItem('zero_snapshot_dock_right_width', widthStr);
                }
                catch (e) { }
            });
        }
        else if (window.innerWidth >= 800 && winMode === 'docked_left') {
            WindowManager.initDockResizer(modal, 'docked_left', (widthStr) => {
                if (!header.isConnected)
                    return;
                UiStateManager.save({ snapshotDockLeftWidth: widthStr });
                try {
                    localStorage.setItem('zero_snapshot_dock_left_width', widthStr);
                }
                catch (e) { }
            });
        }
    }).catch(() => { });
}
