import { T as __xT } from "../../textTable.js?v=1.2.0";
import { escapeHtml as esc } from "./text.js?v=1.2.0";
import { popupChoices } from "../pickers/choices.js?v=1.2.0";
import { overlayParent } from "../layout/layers.js?v=1.2.0";
export { esc };
export const chevron = '<svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path d="m7 4 6 6-6 6"/></svg>';
export const groupHeading = (name, total) => `<summary class="mg-group-summary"><svg class="mg-chevron" viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4l6 6-6 6"/></svg>
    <span class="mg-group-name">${esc(name)}</span><span class="mg-group-count">${esc(total)}</span></summary>`;
export const entryHeading = row => {
    const enabled = row.slot?.enabled ?? row.p.enabled ?? true;
    return `<header><b>${esc(row.name)}</b><small class="${enabled ? '' : 'off'}">${enabled ? __xT("0NIjW2") : __xT("rRFqj0")}</small></header>`;
};
export const empty = text => `<div class="empty-state">${esc(text)}</div>`;
export const caption = (name, sub = '') => `<span class="row-main"><span class="row-title">${esc(name)}</span>${sub ? `<span class="row-sub">${esc(sub)}</span>` : ''}</span>`;
export const head = (name, extra = '') => `<div class="panel-head"><h2 class="panel-title">${esc(name)}</h2>${extra}</div>`;
export const options = (data, selected) => data.map(([k, label]) => `<option value="${esc(k)}"${k === selected ? ' selected' : ''}>${esc(label)}</option>`).join('');
export const segments = (key, items, value) => `<div class="segmented">${items.map(([k, t]) => `<button type="button" class="seg-btn${value === k ? ' is-active' : ''}" data-${key}="${k}" aria-pressed="${value === k}">${esc(t)}</button>`).join('')}</div>`;
export function selectSegment(button) {
    for (const el of button.parentElement.children) {
        el.classList.toggle('is-active', el === button);
        el.setAttribute('aria-pressed', String(el === button));
    }
}
export function search(input, fn, signal) {
    let frame = 0;
    const cancel = () => cancelAnimationFrame(frame);
    input.oninput = () => { cancel(); frame = requestAnimationFrame(() => fn(input.value.trim().toLowerCase())); };
    signal.addEventListener('abort', cancel, { once: true });
}
export function buckets(view, includeEmpty = false) {
    const byGroup = new Map(view.groups.map(g => [g, { id: g.id, name: g.name, rows: [] }]));
    const loose = { name: __xT("NKklG9u4"), rows: [] };
    for (const row of view.rows)
        (byGroup.get(row.group) ?? loose).rows.push(row);
    return [...byGroup.values(), loose].filter(g => g.rows.length || (includeEmpty && g !== loose));
}
export function installSheet(page) {
    const { signal, mobile, root } = page;
    let overlay, owner, dispose;
    function close(restore = true) {
        if (!overlay)
            return;
        const from = owner;
        overlay.querySelector('.dialog-card').dismissPicker?.();
        overlay.remove();
        overlay = null;
        dispose?.();
        dispose = null;
        if (restore)
            queueMicrotask(() => { if (!signal.aborted && from?.isConnected)
                from.focus({ preventScroll: true }); });
    }
    signal.addEventListener('abort', () => close(false), { once: true });
    page.dismiss = close;
    page.dialog = () => overlay;
    page.sheet = (title, body, actions = '', onClose) => {
        close(false);
        owner = document.activeElement;
        dispose = onClose;
        overlay = document.createElement('div');
        overlay.id = 'zero-overview-sheet';
        overlay.className = 'z4-ui';
        overlay.dataset.mode = root.dataset.mode;
        overlay.style.setProperty('--z4-size', root.style.getPropertyValue('--z4-size'));
        overlay.innerHTML = `<section class="zero-modal-card dialog-card" role="dialog" aria-modal="true" aria-labelledby="z4-caption">
            <div class="sheet-handle"></div>
            <div class="dialog-head"><h2 class="dialog-title" id="z4-caption">${esc(title)}${__xT("n_Mcek42RaP0c_n2Xs4JDccUEjTd7Imcqu_JSFJtE-GDD_HQScQ9XbXKn-lye9m8A8DxDXqgUZ1L7y9DSag-I8pxNfRymcGxH4P1B1lH9BcBMLmNDnwWSntBNCBzJGxt0hBamdhLOeo9UEJgPWoZMxYGoX2Szl89uywP2hj-bTLohS1jrCKkkOvqnTUGWMIfpKLs0ojQYuvCNQFH9Vu2KEiZaP3RNLm07SVFSdDkgbfb6B5ChpJ9At6hF1xKH7mNW4DNUQO-YpkuoMO-sY357BBgc28Uv0")}${body}</div><div class="dialog-foot">${actions}</div>
        </section>`;
        overlayParent().append(overlay);
        const back = overlay.querySelector('[data-back]');
        back.onclick = () => { if (page.mayLeave()) {
            close();
            page.resume();
        } };
        overlay.onkeydown = e => {
            if (e.key !== 'Tab' || e.target.closest('#zero-touch-options'))
                return;
            const fields = overlay.querySelectorAll('button:enabled:not([hidden]),input:enabled,textarea,select:not([inert],.zero-choice-model),summary');
            const last = fields[fields.length - 1];
            if (e.shiftKey && e.target === back) {
                e.preventDefault();
                last.focus();
            }
            else if (!e.shiftKey && e.target === last) {
                e.preventDefault();
                back.focus();
            }
        };
        const card = overlay.querySelector('.dialog-card');
        const choices = popupChoices(card, card.querySelectorAll('select'), mobile);
        if (choices)
            queueMicrotask(() => { if (card.isConnected)
                choices.sync(); });
        if (!mobile)
            back.focus({ preventScroll: true });
        return overlay;
    };
}
export function installActions(page) {
    const { panel, signal } = page;
    page.actions = [];
    page.tools = () => {
        if (page.dialog() || page.busy)
            return;
        if (page.dirty)
            return toastr.info(__xT("_rCHeGGoBpI-85sodEmNzCLFYWPMXK"));
        const button = (selector, label) => [label, () => panel.querySelector(selector)?.click(),
            !!panel.querySelector(selector)?.disabled];
        const groups = [
            page.actions,
            [button('#zero-history-undo', __xT("4_gTj0")), button('#zero-history-redo', __xT("GqhHV2")),
                [panel.dataset.skin === 'night' ? __xT("0a0MDgdBXhj") : __xT("0a0MDvHBXhj"), () => panel.toggleTone()],
                button('#zero-window-mode-btn', __xT("YUBfNO6NdWlqB0")), button('#zero-window-reset-btn', __xT("tlZ0KrSmpwc")),
                button('#zero-window-minimize-btn', __xT("Z0kUzN8h"))]
        ];
        const actions = [];
        const html = groups.filter(g => g.length).map(g => '<div class="z8-actions">' + g.map(([label, run, disabled]) => `<button class="z4-btn" data-action="${actions.push(run) - 1}" ${(typeof disabled === 'function' ? disabled() : disabled) ? 'disabled' : ''}>${esc(label)}</button>`).join('') + '</div>').join('');
        const box = page.sheet(page.title + __xT("Gk29sK"), html);
        box.onclick = async (e) => {
            const btn = e.target.closest('[data-action]');
            if (!btn || signal.aborted)
                return;
            page.dismiss(false);
            try {
                await actions[btn.dataset.action]();
            }
            catch (error) {
                if (!signal.aborted)
                    toastr.error(esc(error.message));
            }
            finally {
                page.resume();
            }
        };
    };
}
