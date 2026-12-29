import { UiStateManager } from "../../core/storage/settings.js?v=1.2.0";
import { WindowManager } from "../../shared/layout/window.js?v=1.2.0";
export function setupPanelSwipeGestures(panelEl, closePanel) {
    if (!panelEl)
        return;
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
    const switchTabRelative = (offset) => {
        const tabLinks = Array.from(panelEl.querySelectorAll('.zero-tab-link')).filter(el => el.offsetParent !== null);
        const activeLink = panelEl.querySelector('.zero-tab-link.active');
        const curIdx = tabLinks.indexOf(activeLink);
        if (curIdx === -1)
            return;
        const nextIdx = curIdx + offset;
        if (nextIdx >= 0 && nextIdx < tabLinks.length) {
            tabLinks[nextIdx].click();
            if (navigator.vibrate) {
                try {
                    navigator.vibrate(12);
                }
                catch (e) { }
            }
        }
        else {
            if (navigator.vibrate) {
                try {
                    navigator.vibrate(5);
                }
                catch (e) { }
            }
        }
    };
    let startX = 0, startY = 0, startTime = 0;
    let isTracking = false;
    let isDragging = false;
    let isSwipingTabs = false;
    let gestureDirection = null;
    let canPullDown = false;
    let activeScrollParent = null;
    const onTouchStart = (e) => {
        const state = UiStateManager.get();
        if (state.enableSwipeGestures === false)
            return;
        if (e.touches.length !== 1)
            return;
        const target = e.target;
        if (target.closest && target.closest('input, textarea, select, button, .zero-icon-btn, .zero-switch, .zero-slider, .zero-range, .zero-color-picker, [draggable="true"], .zero-group-mgr-drag, .z8-divider, .dragging')) {
            return;
        }
        const winSettings = WindowManager.getSettings();
        if (window.innerWidth >= 800 && winSettings.mode === 'floating') {
            return;
        }
        const t = e.touches[0];
        startX = t.clientX;
        startY = t.clientY;
        startTime = Date.now();
        isTracking = true;
        isDragging = false;
        isSwipingTabs = false;
        gestureDirection = null;
        const swipeAction = state.swipeDownAction || 'close';
        activeScrollParent = findScrollParent(target, panelEl);
        const isOnNav = !!(target.closest && target.closest('.zero-tabs-nav'));
        const isAtTop = !activeScrollParent || activeScrollParent.scrollTop <= 2;
        canPullDown = (swipeAction !== 'none') && (isOnNav || isAtTop);
    };
    const onTouchMove = (e) => {
        if (!isTracking || e.touches.length !== 1)
            return;
        const t = e.touches[0];
        const dx = t.clientX - startX;
        const dy = t.clientY - startY;
        const absX = Math.abs(dx);
        const absY = Math.abs(dy);
        if (!gestureDirection) {
            if (absX < 8 && absY < 8)
                return;
            if (absY > absX) {
                const swipeAction = UiStateManager.get().swipeDownAction || 'close';
                if (swipeAction === 'none') {
                    isTracking = false;
                    return;
                }
                if (activeScrollParent && activeScrollParent.scrollTop > 2) {
                    canPullDown = false;
                }
                if (dy > 0 && canPullDown) {
                    gestureDirection = 'vertical';
                    isDragging = true;
                }
                else {
                    isTracking = false;
                    return;
                }
            }
            else if (absX > absY * 1.3) {
                gestureDirection = 'horizontal';
                isSwipingTabs = true;
            }
            else {
                isTracking = false;
                return;
            }
        }
        if (isDragging) {
            if (e.cancelable)
                e.preventDefault();
            const rawY = Math.max(0, dy);
            const dampedY = rawY <= 80 ? rawY : 80 + Math.pow(rawY - 80, 0.85) * 1.5;
            panelEl.style.transition = 'none';
            panelEl.style.transform = `translate3d(0, ${dampedY}px, 0)`;
            panelEl.style.opacity = Math.max(0.35, 1 - (dampedY / 450)).toString();
        }
        else if (isSwipingTabs) {
            if (e.cancelable)
                e.preventDefault();
        }
    };
    const onTouchEnd = (e) => {
        if (!isTracking)
            return;
        isTracking = false;
        const elapsed = Math.max(1, Date.now() - startTime);
        if (isDragging) {
            const t = e.changedTouches ? e.changedTouches[0] : null;
            const dy = t ? t.clientY - startY : 0;
            const velocity = dy / elapsed;
            const shouldClose = dy > 100 || (dy > 45 && velocity > 0.45);
            panelEl.style.transition = 'transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease';
            if (shouldClose) {
                panelEl.style.transform = `translate3d(0, 100vh, 0)`;
                panelEl.style.opacity = '0';
                setTimeout(() => {
                    panelEl.style.transition = '';
                    panelEl.style.transform = '';
                    panelEl.style.opacity = '';
                    const swipeAction = UiStateManager.get().swipeDownAction || 'close';
                    if (swipeAction === 'minimize') {
                        WindowManager.minimize();
                    }
                    else {
                        closePanel();
                    }
                }, 220);
            }
            else {
                panelEl.style.transform = 'translate3d(0, 0, 0)';
                panelEl.style.opacity = '1';
                setTimeout(() => {
                    panelEl.style.transition = '';
                    panelEl.style.transform = '';
                    panelEl.style.opacity = '';
                }, 240);
            }
            isDragging = false;
        }
        else if (isSwipingTabs) {
            const t = e.changedTouches ? e.changedTouches[0] : null;
            const dx = t ? t.clientX - startX : 0;
            const dy = t ? t.clientY - startY : 0;
            const absX = Math.abs(dx);
            const absY = Math.abs(dy);
            if (absX > 45 && absX > absY * 1.4 && elapsed < 600) {
                switchTabRelative(dx < -45 ? 1 : -1);
            }
            isSwipingTabs = false;
        }
    };
    if (panelEl._zeroPanelTouchStart) {
        panelEl.removeEventListener('touchstart', panelEl._zeroPanelTouchStart);
        panelEl.removeEventListener('touchmove', panelEl._zeroPanelTouchMove);
        panelEl.removeEventListener('touchend', panelEl._zeroPanelTouchEnd);
        panelEl.removeEventListener('touchcancel', panelEl._zeroPanelTouchEnd);
    }
    panelEl._zeroPanelTouchStart = onTouchStart;
    panelEl._zeroPanelTouchMove = onTouchMove;
    panelEl._zeroPanelTouchEnd = onTouchEnd;
    panelEl.addEventListener('touchstart', onTouchStart, { passive: true });
    panelEl.addEventListener('touchmove', onTouchMove, { passive: false });
    panelEl.addEventListener('touchend', onTouchEnd, { passive: true });
    panelEl.addEventListener('touchcancel', onTouchEnd, { passive: true });
}
