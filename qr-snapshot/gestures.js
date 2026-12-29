import { onPhone } from "./layout.js?v=1.2.0";
import { UiStateManager } from "../core/storage/settings.js?v=1.2.0";
export function setupSwipeGestures(modalEl, overlayEl, contentEl, { closeUI, minimizeSnapshotUI, tasks }) {
    if (!modalEl)
        return;
    modalEl.querySelector('.zero-swipe-handle')?.remove();
    modalEl.clearSwipe?.();
    const state = UiStateManager.get();
    if (!onPhone(modalEl) || state.enableSwipeGestures === false) {
        return;
    }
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
        if (target.closest && target.closest('.zero-confirm,.zero-snap-side,input, textarea, select, .zero-switch, .zero-slider, .zero-input, .zero-icon-btn, .zero-btn, .zero-range, .zero-group-mgr-drag, .dragging, .zero-snap-actions button, .zero-snap-editor, .zero-snap-selection, .zero-snapshot-toolbar button, .zero-confirm, .zero-preview-box')) {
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
                tasks.delay(() => {
                    modalEl.style.transition = '';
                    if (overlayEl)
                        overlayEl.style.transition = '';
                }, 240);
            }
            else {
                modalEl.style.transform = 'translate3d(0, 0, 0)';
                if (overlayEl)
                    overlayEl.style.opacity = '1';
                tasks.delay(() => {
                    modalEl.style.transition = '';
                    if (overlayEl)
                        overlayEl.style.transition = '';
                }, 240);
            }
            isDraggingDismiss = false;
        }
    };
    modalEl.clearSwipe = () => {
        modalEl.removeEventListener('touchstart', onTouchStart);
        modalEl.removeEventListener('touchmove', onTouchMove);
        modalEl.removeEventListener('touchend', onTouchEnd);
        modalEl.removeEventListener('touchcancel', onTouchEnd);
        modalEl.clearSwipe = null;
    };
    modalEl.addEventListener('touchstart', onTouchStart, { passive: true });
    modalEl.addEventListener('touchmove', onTouchMove, { passive: false });
    modalEl.addEventListener('touchend', onTouchEnd, { passive: true });
    modalEl.addEventListener('touchcancel', onTouchEnd, { passive: true });
}
