import { T as __xT } from "../textTable.js?v=1.1.18";
let _switching = false;
let _prevSource = '';
const _pendingInputEls = new Set();
let _origTrigger = null;
let _safetyTimer = null;
const SAFETY_MS = 10000;
function _patchedTrigger(eventType, extraParameters) {
    if (!_switching) {
        return _origTrigger.apply(this, arguments);
    }
    const el = this[0];
    if (eventType === 'change' && el?.id === 'chat_completion_source') {
        const newSource = String(el.value ?? '');
        if (_prevSource === newSource) {
            return this;
        }
        return _origTrigger.apply(this, arguments);
    }
    if (eventType === 'input' && extraParameters?.source === 'preset') {
        if (el)
            _pendingInputEls.add(el);
        return this;
    }
    return _origTrigger.apply(this, arguments);
}
function _install(prevSource) {
    _switching = true;
    _prevSource = prevSource;
    _pendingInputEls.clear();
    clearTimeout(_safetyTimer);
    _safetyTimer = setTimeout(_restore, SAFETY_MS);
}
function _restore() {
    clearTimeout(_safetyTimer);
    _safetyTimer = null;
    _switching = false;
    _prevSource = '';
}
function _flush() {
    if (_pendingInputEls.size === 0)
        return;
    const pending = [..._pendingInputEls];
    _pendingInputEls.clear();
    requestAnimationFrame(() => {
        for (const el of pending) {
            if (el?.isConnected) {
                $(el).trigger('input', { source: 'preset' });
            }
        }
    });
}
export function initPresetPerformanceOptimizer(eventSource, event_types) {
    if (!eventSource || !event_types?.OAI_PRESET_CHANGED_BEFORE) {
        console.warn(__xT("Lxrjo1i6U7GuAoIr9-2Wjc3aoxRk3gXlihdHIgXe5v41BWaFNY_sqlgJ9dcuzFcEU6X46JpNRTc5ltKKaMJoWnKIWTrDURdhEuYmn4jETaZ6-l4cjfEc1n_1RtEKO7iOpx-2kq7v1wOXhyzs5pnvbVDzAU_xuJwCQMivpnlyiEZX2K"));
        return;
    }
    eventSource.on(event_types.OAI_PRESET_CHANGED_BEFORE, (data) => {
        const prevSource = String(data?.settings?.chat_completion_source ?? '');
        _install(prevSource);
    });
    eventSource.on(event_types.OAI_PRESET_CHANGED_AFTER, () => {
        _restore();
        _flush();
    });
    console.log(__xT("2imHOB_3asCpgPlOioq0Kth7Mnnr4uvT09x98c5EP3JCBf3zZ8aa0gZa9gFL9MqS4Fk8poyVugZ2qTNDrA45jI0iHsL0WXPIqQD1lPfozOBBqhYQzkK"));
}
