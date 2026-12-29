import { T as __xT } from "../textTable.js?v=1.2.0";
const noticeState = Symbol.for('zero.presetSaveNotices');
export function beginPresetSave() {
    const state = setupToastrFilter();
    if (!state)
        return;
    state.pending++;
    return () => {
        state.pending--;
        state.until = Date.now() + 100;
    };
}
function setupToastrFilter() {
    const toast = window.toastr;
    if (typeof toast?.info !== 'function')
        return;
    if (toast[noticeState])
        return toast[noticeState];
    const state = toast[noticeState] = { pending: 0, until: 0 };
    const origInfo = toast.info;
    const origSuccess = window.toastr.success;
    const origWarning = window.toastr.warning;
    window.toastr.info = function (message, title, options) {
        if (typeof title === 'string' && (title.includes('regex') || title.includes(__xT("BSPsVz"))) &&
            (state.pending || Date.now() < state.until))
            return;
        if (typeof message === 'string' && (message.includes(__xT("ESbzo1sFVfeLnF5NH5km20")) || message.includes(__xT("XPsfx0DqbvOETK")))) {
            return;
        }
        if (window._muteAllToasts)
            return;
        return origInfo.apply(this, arguments);
    };
    if (toast._zeroFiltered)
        return state;
    toast._zeroFiltered = true;
    window.toastr.success = function (message, title, options) {
        if (window._muteAllToasts)
            return;
        return origSuccess.apply(this, arguments);
    };
    window.toastr.warning = function (message, title, options) {
        if (window._muteAllToasts)
            return;
        return origWarning.apply(this, arguments);
    };
    return state;
}
function setupVeridisCompatibility() {
    if (window._zeroVeridisCompatInstalled)
        return;
    window._zeroVeridisCompatInstalled = true;
    const zeroSelector = '#zero-quick-editor, #zero-preset-manager-panel, #zero-modal, #zero-preset-manager-modal, #zero-entry-context-menu-modal, #zero-inject-var-modal, #zero-op-log-modal, #links-manager-modal, .zero-quick-textarea';
    ['input', 'keydown', 'keyup', 'keypress'].forEach(eventType => {
        document.body.addEventListener(eventType, (e) => {
            const target = e.target;
            if (!target)
                return;
            const isTextInput = target.tagName === 'TEXTAREA' ||
                (target.tagName === 'INPUT' && target.type !== 'checkbox' && target.type !== 'radio');
            if (isTextInput && target.closest(zeroSelector)) {
                e.stopPropagation();
            }
        }, false);
    });
}
export function installCompatibility() {
    setupToastrFilter();
    setupVeridisCompatibility();
}
