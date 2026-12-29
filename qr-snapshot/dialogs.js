import { T as __xT } from "../textTable.js?v=1.2.0";
import { SnapshotGroupManager } from "../core/snapshots/groups.js?v=1.2.0";
import { UiStateManager } from "../core/storage/settings.js?v=1.2.0";
import { h, snapGlyph } from "./dom.js?v=1.2.0";
export function sheet(host, { title, label = title, body, ok = __xT("YhiGnK"), accept, cancel = __xT("kFmLF0"), kind = '', danger = false, onClose }) {
    const origin = document.activeElement;
    const frame = h('div', { class: 'zero-confirm zero-sheet ' + kind, role: 'dialog', 'aria-modal': 'true', 'aria-label': label });
    function dismiss() {
        if (!frame.isConnected)
            return;
        frame.remove();
        onClose?.();
        if (origin?.isConnected)
            origin.focus({ preventScroll: true });
    }
    const cancelBtn = h('button', { type: 'button', class: 'zero-btn', text: cancel, onclick: dismiss });
    const submit = h('button', { type: 'button', class: 'zero-btn primary' + (danger ? ' is-danger' : ''), text: ok, onclick: () => {
            if (!frame.isConnected)
                return;
            if (accept?.() !== false)
                dismiss();
        } });
    const head = h('div', { class: 'zero-sheet-head' }, h('strong', { text: title }), h('button', { type: 'button', 'aria-label': __xT("rRFqj0"), html: snapGlyph('M6 6l12 12M18 6 6 18'), onclick: dismiss }));
    const box = h('div', { class: 'zero-confirm-box' }, head, h('div', { class: 'zero-sheet-content' }, body), h('div', { class: 'zero-confirm-btns' }, cancelBtn, submit));
    frame.append(box);
    frame.onpointerdown = e => e.stopPropagation();
    frame.onclick = e => { e.stopPropagation(); if (e.target === frame)
        dismiss(); };
    frame.onkeydown = e => {
        if (e.isComposing || e.defaultPrevented)
            return;
        if (e.key === 'Tab') {
            const buttons = [...box.querySelectorAll('button,input,select,[tabindex="0"]')].filter(n => !n.disabled && n.offsetHeight);
            if (e.shiftKey ? e.target === buttons[0] : e.target === buttons.at(-1)) {
                e.preventDefault();
                buttons[e.shiftKey ? buttons.length - 1 : 0]?.focus();
            }
        }
        else if (e.key === 'Escape' || (e.key === 'Enter' && e.target.matches('input'))) {
            e.preventDefault();
            e.stopPropagation();
            if (!e.repeat)
                (e.key === 'Escape' ? cancelBtn : submit).click();
        }
    };
    host.append(frame);
    const input = box.querySelector('input');
    if (input && !frame.closest('[data-snapshot-layout=phone]')) {
        input.focus({ preventScroll: true });
        input.select();
    }
    else
        head.querySelector('button').focus({ preventScroll: true });
    return { frame, box, dismiss };
}
export function subject(label, value) {
    return h('div', { class: 'zero-sheet-subject' }, h('small', { text: label }), h('strong', { text: value }));
}
export function groupSelect(preset, selected = '', automatic = false) {
    const select = h('select', { class: 'zero-input zero-group-target', 'aria-label': __xT("JaACMkgl1DW") });
    if (automatic)
        select.append(h('option', { value: '@source', text: __xT("6aZOwt8pIUJCoap0") }));
    select.append(h('option', { value: '', text: __xT("NKklG9u4") }));
    for (const group of SnapshotGroupManager.get(preset)) {
        const option = h('option', { value: group.id, text: group.name });
        option.groupKey = group.id;
        select.append(option);
    }
    select.value = selected;
    return select;
}
export function groupKey(select) {
    return select?.selectedOptions[0]?.groupKey ?? null;
}
export const field = (label, control) => h('label', { class: 'zero-sheet-field' }, h('span', { text: label }), control);
export function showConfirm(modal, msg, onYes, requiresSetting = false, options = {}) {
    if (requiresSetting && UiStateManager.get().confirmOnSnapshot !== true) {
        onYes();
        return;
    }
    const body = h('div', { class: 'zero-confirm-msg' });
    if (options.object)
        body.append(subject(options.label || __xT("qRczO0"), options.object));
    body.append(h('p', { text: msg }));
    sheet(modal, { title: options.title || __xT("vSD4gwIgCx1"), body, danger: options.danger || msg.startsWith(__xT("WNWGjz")), accept: onYes });
}
export function showPrompt(modal, msg, defaultVal, onOk, presetName) {
    const input = h('input', { class: 'zero-input', type: 'text', value: defaultVal || '', 'aria-label': msg, autocomplete: 'off' });
    const control = presetName ? groupSelect(presetName) : null;
    const body = h('div', { class: 'zero-sheet-stack' }, field(msg, input), control ? field(__xT("JaACMkgl1DW"), control) : null);
    sheet(modal, { title: presetName ? __xT("PA5639_C3YA") : msg === __xT("00IZoxNU") ? __xT("H0ullQJc4B4_yK") : msg, label: msg, body,
        kind: 'zero-name-dialog', accept() {
            const name = input.value.trim();
            if (!name) {
                input.placeholder = __xT("-XdVgaYf2jao2K");
                input.focus();
                return false;
            }
            onOk(name, groupKey(control));
        } });
}
