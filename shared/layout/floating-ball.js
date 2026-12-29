import { T as __xT } from "../../textTable.js?v=1.2.0";
import { UiStateManager } from "../../core/storage/settings.js?v=1.2.0";
const BALL_ID = 'zero-floating-ball';
const POS_KEY = 'zero_floating_ball_pos';
class FloatingBallManager {
    constructor() {
        this.ballEl = null;
        this.menuEl = null;
        this.iconEl = null;
        this.badgeEl = null;
        this.activeTargets = new Map();
        this.isMenuOpen = false;
        this.lastActiveTarget = 'snapshot';
        this.isTracking = false;
        this.hasDragged = false;
        this.startX = 0;
        this.startY = 0;
        this.initialLeft = 0;
        this.initialTop = 0;
        this.startTime = 0;
        this.dockSide = 'right';
        this.currentTop = 0;
    }
    show(targetId, restoreCallback) {
        this.activeTargets.set(targetId, restoreCallback);
        this.lastActiveTarget = targetId;
        this.ensureDom();
        this.updateState();
        this.updateAutoHideState();
        this.ballEl.style.display = 'flex';
        if (this.ballEl.showPopover && !this.ballEl.matches(':popover-open')) {
            this.ballEl.popover = 'manual';
            this.ballEl.showPopover();
        }
        this.snapToEdge(false);
    }
    hide(targetId) {
        this.activeTargets.delete(targetId);
        if (this.activeTargets.size === 0) {
            if (this.ballEl) {
                if (this.ballEl.popover && this.ballEl.matches(':popover-open'))
                    this.ballEl.hidePopover();
                this.ballEl.style.display = 'none';
                this.closeMenu();
            }
        }
        else {
            const remainingTarget = Array.from(this.activeTargets.keys())[0];
            this.lastActiveTarget = remainingTarget;
            this.updateState();
            this.updateAutoHideState();
        }
    }
    has(targetId) {
        return this.activeTargets.has(targetId);
    }
    dispose() {
        this.events?.abort();
        this.ballEl?.remove();
        this.ballEl = this.menuEl = this.iconEl = this.badgeEl = null;
        this.isTracking = this.isMenuOpen = false;
        this.activeTargets.clear();
    }
    ensureDom() {
        if (this.ballEl && document.getElementById(BALL_ID))
            return;
        this.events?.abort();
        this.events = new AbortController();
        const { signal } = this.events;
        document.getElementById('zero-snapshot-minimized-badge')?.remove();
        document.getElementById('zero-minimized-badge')?.remove();
        const ball = document.createElement('div');
        ball.id = BALL_ID;
        ball.className = 'zero-floating-ball interactable';
        ball.innerHTML = __xT("uxoYS1M9m6Jmwar3m4qkdyQtpYn8Jc2tL6uUgI5Oi0Zcji1Uyy40TqHebUhUJCJZaPWIxQWADn3a-mqItEp63zrHXGqk40jwbXUdjp-V4_nVmOy8IR_EvZhha4YwlX_oGHSJqkRpo0MalkZp-uy_nFW6-cKyUN4iQe87RhHuvSXCw2WrTLb4IEa9Iukvc8ylU4rrgURX4TtMTNYhuBDhAd1MzLgWxKEGGCezOnGODeaxt-kTfTMVZb6Q8Nm3_ApOxLACN6YCUdacFuRTdbZRj3GSALsgNJIu7H9ZxpwySpzzeQhIGY__NWHrK1c-u9R4ALavtxoj1SxIZdPYDoHqcMraOCMQeSE356eayY3_UxEvQLENQ8w-_5Ci0zPeIN-xYzmxV-S-dCxQknRaoK25V4wK55I6SjtG-1e3N3RBZq4Wt6wvcPEZuFownfASL8I_MStgw5nrZx3-d_uK1fXgzffHz9S4tQohxVVzhNqx0a1zb3wq0WRoOy25_SxstXgfZrtRQ_nMw3zDXjrMgEh67--YUl9Z0cX_dMOu0Rj7_1hR9d7esC5RlQEtQNRp90RYTu9uO7bbki4DqFZYlx1N4NdnOFWh90c9QiPSM3P_pa8DtNHz_0NfzjTcBAegRO5rvHE--3vkpwxz50gFNg7RwaHBy5szC5p6VPGbqQleiYRwMSR2JHadE3hYU4l9HPeHdQCWbkcLdtsqLwAA6ot65qp_CYyzq-ph1P41r4vW6EbAo_DFblB7onLS_nZkgC4FnK1g6E3JzoLLz682d9zP-_ckYAD-u8ZeP3qp-lA6eAqRPVxyhc06vWnS6GuungO9-XtI1qDhcLXgvzmXMDZ4-yjdk6f6KT4cy7waSFn-Q-0V9cpgAItP-3gjNuG-M1PtI066GwQkC_FPuOvq4QSXCGWXmV5i4hf7n2EwYG6rkq4eIMAdvHqJ2F-7P3lvGLDHdRjwwn9VDO1ULkGGGOWrDizndVjj0lpzNNCb-Y5TXTR3KU7upVcaSq_7DCpr-_rRRSULODWAsMm9LSGB-c9ztbX8L2_O1CyHzuoNT1NOY__aYDpvw75T770AqN2R7GDoRLrYjyDNNEalidgfbDCXGFAZVAQVTVeuexSqJjLaceKkK4UjDdHRgD-h6KZ3Uvypi4FJk-7QFHhmVnlwjKr4q0eL3OKAMoaIUZ51W9Epj2IjRsuuoKmnTWjmW3hwFeq7AMzE_zPBpRvS4US-TOn3_hhnN4Adua_QWhw0dC8kK0MJpQdHAsXvkUWy3ReGTXVKER3OQfharxplWui0uA2IwIWFj8Fg6PaqYmVJuhyMPM2AScsSYrYpVaF976vAiHwzwa9LfZEMIOUEMEZkYIghdNl5ITJhhEQQSsNJcY0ZVYjdpn6J-ilXSm2tEMR0wNeqYEKZU826PJkYcjE_6kpYoYmxMsTr6JVsP6x17xvut2BPw3dUV6X0RNSrynrmunAoBUBEDKYgYwR9hTkJZnsXi8jQDR5pq_5iNs6R1B03T9QqM1wkZMyzxAdBbzZVeWTQq-TOORztpPywActfAxPq4uwBBDm5ozEFgyPZX9x_JbO8v1bLnudsN6HfJ8Svq7n8cYiaZlVQdfctHVHm1FQneJ-bfLMZPp9agCM0NJy_6CeFTT6xWrR7x8JaMdBVQ4rE1wZ3jrwvl0JYpoeWHUwg2cSoV3CdATdlcy6vCSRS5f-b168_i6ymS8zOjVgX5gsxDf74SPcuJh17xvf29KHCHWNwykULQZ-rVjHkyr05jOjNey8Xx9xoc9-5lFw89bQTEfO8S1qjjxxskF25Fvfn2X42dQKUxghgjjzGPD_huNlZnFNPhyHJHS3b");
        document.body.appendChild(ball);
        this.ballEl = ball;
        this.iconEl = ball.querySelector('.zero-ball-icon');
        this.menuEl = ball.querySelector('.zero-ball-menu');
        this.badgeEl = ball.querySelector('.zero-ball-badge');
        this.initPosition();
        this.bindEvents(signal);
    }
    initPosition() {
        const saved = this.loadPosition();
        const vh = window.innerHeight;
        const bh = 42;
        this.dockSide = saved?.side || 'right';
        let top = saved?.top ?? Math.round(vh * 0.65);
        top = Math.max(20, Math.min(top, vh - bh - 20));
        this.currentTop = top;
        this.ballEl.style.top = `${top}px`;
        if (this.dockSide === 'right') {
            this.ballEl.style.left = 'auto';
            this.ballEl.style.right = '0px';
            this.ballEl.classList.remove('docked-left');
            this.ballEl.classList.add('docked-right');
        }
        else {
            this.ballEl.style.left = '0px';
            this.ballEl.style.right = 'auto';
            this.ballEl.classList.remove('docked-right');
            this.ballEl.classList.add('docked-left');
        }
        this.updateAutoHideState();
    }
    loadPosition() {
        try {
            const raw = localStorage.getItem(POS_KEY);
            if (!raw)
                return null;
            const parsed = JSON.parse(raw);
            const side = parsed.side || (typeof parsed.x === 'number' && parsed.x < window.innerWidth / 2 ? 'left' : 'right');
            const top = typeof parsed.top === 'number' ? parsed.top : (typeof parsed.y === 'number' ? parsed.y : null);
            return { side, top };
        }
        catch (e) {
            return null;
        }
    }
    savePosition(side, top) {
        try {
            localStorage.setItem(POS_KEY, JSON.stringify({ side, top: Math.round(top) }));
        }
        catch (e) { }
    }
    updateState() {
        if (!this.ballEl)
            return;
        const count = this.activeTargets.size;
        if (count >= 2) {
            if (this.badgeEl)
                this.badgeEl.style.display = 'flex';
            if (this.iconEl)
                this.iconEl.className = 'fa-solid fa-layer-group zero-ball-icon';
            this.ballEl.setAttribute('title', __xT("HgQrcSnRk2DZJitfzS0Mms71oa5s6OTckS9qiFxOXKjETgB0zGx"));
        }
        else if (this.activeTargets.has('preset')) {
            if (this.badgeEl)
                this.badgeEl.style.display = 'none';
            if (this.iconEl)
                this.iconEl.className = 'fa-solid fa-list-ul zero-ball-icon';
            this.ballEl.setAttribute('title', __xT("fP_J_b-FmlOkNQ6XgYfsG1JOhpSnjz"));
        }
        else {
            if (this.badgeEl)
                this.badgeEl.style.display = 'none';
            if (this.iconEl)
                this.iconEl.className = 'fa-solid fa-camera zero-ball-icon';
            this.ballEl.setAttribute('title', __xT("7gq7Yj1CguHkNQ6XgYfsG1JOhpSnjz"));
        }
    }
    updateAutoHideState() {
        if (!this.ballEl)
            return;
        const state = UiStateManager.get();
        if (state.enableBallAutoHide === false) {
            this.ballEl.classList.add('no-autohide');
        }
        else {
            this.ballEl.classList.remove('no-autohide');
        }
    }
    bindEvents(signal) {
        const ball = this.ballEl;
        const onStart = (e) => {
            if (e.target.closest('.zero-ball-menu-item'))
                return;
            if (e.type === 'mousedown' && e.button !== 0)
                return;
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            this.startX = clientX;
            this.startY = clientY;
            this.startTime = Date.now();
            this.hasDragged = false;
            this.isTracking = true;
            const rect = ball.getBoundingClientRect();
            this.initialLeft = rect.left;
            this.initialTop = rect.top;
            document.addEventListener('mousemove', onMove, { signal, passive: false });
            document.addEventListener('mouseup', onEnd, { signal, capture: true });
            document.addEventListener('touchmove', onMove, { signal, passive: false });
            document.addEventListener('touchend', onEnd, { signal, capture: true });
            document.addEventListener('touchcancel', onEnd, { signal, capture: true });
        };
        const onMove = (e) => {
            if (!this.isTracking)
                return;
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            const deltaX = clientX - this.startX;
            const deltaY = clientY - this.startY;
            if (!this.hasDragged && Math.hypot(deltaX, deltaY) > 6) {
                this.hasDragged = true;
                this.closeMenu();
                ball.classList.remove('docked-left', 'docked-right');
                ball.classList.add('is-dragging');
            }
            if (this.hasDragged) {
                if (e.cancelable)
                    e.preventDefault();
                const vw = window.innerWidth;
                const vh = window.innerHeight;
                const bw = ball.offsetWidth || 42;
                const bh = ball.offsetHeight || 42;
                const newLeft = Math.max(0, Math.min(vw - bw, this.initialLeft + deltaX));
                const newTop = Math.max(20, Math.min(vh - bh - 20, this.initialTop + deltaY));
                ball.style.left = `${newLeft}px`;
                ball.style.right = 'auto';
                ball.style.top = `${newTop}px`;
            }
        };
        const onEnd = (e) => {
            if (!this.isTracking)
                return;
            this.isTracking = false;
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onEnd, { capture: true });
            document.removeEventListener('touchmove', onMove);
            document.removeEventListener('touchend', onEnd, { capture: true });
            document.removeEventListener('touchcancel', onEnd, { capture: true });
            const duration = Date.now() - this.startTime;
            ball.classList.remove('is-dragging');
            if (!this.hasDragged || duration < 220) {
                if (e.cancelable)
                    e.preventDefault();
                e.stopPropagation();
                this.handleClick(e);
                return;
            }
            this.snapToEdge(true);
        };
        ball.addEventListener('mousedown', onStart);
        ball.addEventListener('touchstart', onStart, { passive: true });
        this.menuEl.addEventListener('click', (e) => {
            const item = e.target.closest('.zero-ball-menu-item');
            if (item) {
                e.stopPropagation();
                const action = item.dataset.action;
                this.triggerAction(action);
            }
        });
        document.addEventListener('pointerdown', (e) => {
            if (this.isMenuOpen && !ball.contains(e.target)) {
                this.closeMenu();
            }
        }, { signal });
        window.addEventListener('resize', () => {
            if (this.ballEl && this.ballEl.style.display !== 'none') {
                this.snapToEdge(false);
            }
        }, { signal });
    }
    snapToEdge(animate = true) {
        const ball = this.ballEl;
        if (!ball)
            return;
        const rect = ball.getBoundingClientRect();
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const bw = ball.offsetWidth || 42;
        const bh = ball.offsetHeight || 42;
        const centerX = rect.left + bw / 2;
        const snapToRight = centerX >= vw / 2;
        this.dockSide = snapToRight ? 'right' : 'left';
        const finalTop = Math.max(20, Math.min(vh - bh - 20, rect.top));
        this.currentTop = finalTop;
        this.savePosition(this.dockSide, finalTop);
        if (animate) {
            const targetLeft = snapToRight ? vw - bw : 0;
            ball.style.transition = 'left 0.22s cubic-bezier(0.2, 0.9, 0.3, 1), top 0.22s cubic-bezier(0.2, 0.9, 0.3, 1), transform 0.22s ease, opacity 0.22s ease';
            ball.style.left = `${targetLeft}px`;
            ball.style.right = 'auto';
            ball.style.top = `${finalTop}px`;
            setTimeout(() => {
                if (!ball)
                    return;
                ball.style.transition = '';
                if (this.dockSide === 'right') {
                    ball.style.left = 'auto';
                    ball.style.right = '0px';
                    ball.classList.remove('docked-left');
                    ball.classList.add('docked-right');
                }
                else {
                    ball.style.left = '0px';
                    ball.style.right = 'auto';
                    ball.classList.remove('docked-right');
                    ball.classList.add('docked-left');
                }
                this.updateAutoHideState();
            }, 220);
        }
        else {
            ball.style.transition = 'none';
            ball.style.top = `${finalTop}px`;
            if (this.dockSide === 'right') {
                ball.style.left = 'auto';
                ball.style.right = '0px';
                ball.classList.remove('docked-left');
                ball.classList.add('docked-right');
            }
            else {
                ball.style.left = '0px';
                ball.style.right = 'auto';
                ball.classList.remove('docked-right');
                ball.classList.add('docked-left');
            }
            this.updateAutoHideState();
        }
    }
    handleClick(e) {
        if (e && e.target && e.target.closest('.zero-ball-menu-item'))
            return;
        const count = this.activeTargets.size;
        if (count >= 2) {
            if (this.isMenuOpen) {
                this.closeMenu();
            }
            else {
                this.openMenu();
            }
        }
        else {
            const targetId = this.lastActiveTarget || (this.activeTargets.has('preset') ? 'preset' : 'snapshot');
            this.triggerAction(targetId);
        }
    }
    triggerAction(targetId) {
        this.closeMenu();
        const callback = this.activeTargets.get(targetId);
        if (typeof callback !== 'function')
            return;
        callback();
        this.hide(targetId);
    }
    openMenu() {
        if (!this.menuEl)
            return;
        this.isMenuOpen = true;
        this.menuEl.style.display = 'flex';
        this.ballEl.classList.add('menu-open');
    }
    closeMenu() {
        if (!this.menuEl)
            return;
        this.isMenuOpen = false;
        this.menuEl.style.display = 'none';
        if (this.ballEl)
            this.ballEl.classList.remove('menu-open');
    }
}
export const FloatingBall = new FloatingBallManager();
