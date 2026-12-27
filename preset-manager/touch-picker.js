import { T as __xT } from "../textTable.js?v=1.1.25";
export const touchLayout = () => innerWidth < 800 || touchDevice();
export const touchDevice = () => (navigator.maxTouchPoints > 0 && matchMedia('(pointer:coarse) and (hover:none)').matches) || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const titles = {
    'stitch-preset-source': __xT("vLV5bqAiYPS-sz"), 'stitch-preset-target': __xT("iRhU5rfqu0M1NMr8"),
    'contrast-preset-a': __xT("N3QsB1fqu0M1NM28"), 'contrast-preset-b': __xT("N3QsB1fqu0M1NMr8"),
    'check-preset-select': __xT("JvsxCdvPyhr"), 'regex-preset-source': __xT("0azz2o8pIUJ1NM28"),
    'regex-preset-target': __xT("0azz2qybB5i1NMr8"), 'regex-filter-select': __xT("Tp_hTip5Jfj"),
    'comp-item-selector-a': __xT("w3RiUaWkPcz"), 'comp-item-selector-b': __xT("w3RiUaWkP1z"),
    'edit-prompt-role': __xT("A93_Iz"), 'edit-prompt-position': __xT("JAjxlQIqN91"), 'edit-prompt-group': __xT("w3RiUpgl1DW"),
    'zero-setting-ui-tab-style': __xT("0T0jSNSd8w1"), 'zero-setting-ui-tab-pos': __xT("0T0jSXIqN91"), 'zero-setting-ui-tab-size': __xT("0T0jSKSU0wc"),
    'zero-setting-ui-snapshot-win-mode': __xT("JaACMcSmpwc"), 'zero-setting-ui-modal-style': __xT("ml6vPFSd8w1"), 'zero-setting-ui-modal-anim': __xT("ml6vPm4lGY3"),
    'zero-setting-ui-swipe-down-action': __xT("-ForxVIgCx1"), 'zero-setting-window-mode-select': __xT("0BORdxQDcLDHc94X"),
    'zu-old': __xT("5PU109KuCzDC0d4T_DB"), 'zu-base': __xT("ouHeJMddHJDndKo-TQwLJ2"), 'zu-new': __xT("j4Jxl78GjMwrnnk1"), 'zu-mode': __xT("06P9UUP28w1"),
    'zu-group': __xT("PArpMpgl1DW"), 'zu-anchor': __xT("kbhxlQIqN91"), 'move-position-select': __xT("npM_lOIqN91"), 'zero-setting-theme-select': __xT("sTJmJ2"),
    'zero-setting-theme-font-select': __xT("SRZhsK"), 'zero-setting-stitch-regex-badge-mode': __xT("wh_blpSdg3r")
};
let active;
function open(field, button) {
    if (field.matches(':disabled') || !field.isConnected)
        return;
    active?.();
    const viewport = window.visualViewport;
    const dialog = document.createElement('dialog');
    dialog.id = 'zero-touch-options';
    const theme = getComputedStyle(button);
    const owner = button.closest('[data-zero-skin],[data-pc-skin]');
    if (owner) {
        dialog.dataset.zeroSkin = owner.dataset.zeroSkin || owner.dataset.pcSkin;
        const alpha = theme.getPropertyValue('--zero-glass-alpha');
        if (alpha)
            dialog.style.setProperty('--zero-glass-alpha', alpha);
        dialog.toggleAttribute('data-solid', owner.hasAttribute('data-solid'));
    }
    for (const key of ['text-color', 'modal-bg', 'accent-color', 'border-color']) {
        const name = '--zero-' + key, value = theme.getPropertyValue(name);
        if (value)
            dialog.style.setProperty(name, value);
    }
    dialog.style.fontFamily = theme.fontFamily;
    dialog.style.fontSize = theme.fontSize;
    dialog.setAttribute('aria-labelledby', 'zero-touch-heading');
    dialog.innerHTML = __xT("fRKCmc-fMlxKS0mWR9BbmBswjGWzA4D8rWj-YwSd7nhCoCmb_CmB-ORR0N5puwEbW4UtwDZ-x9EboggQE1PW7JZVakQimtOSzv1NeP1iZfhRmDwUS4mMVakrJICvTE6DoPuuvXKR0w9A9YPv5i0wHMb7ztHqpDqLDsvVw2V34Sm_wU_xMbWug1-zjEKRb24gggLzfdAkbDeLoBCf-CnWwxA1-A-kPgTQU-WG6NccebY5H_G4qLP0YCkox0uRkz1-ucmdn4jVZzkTezlP37J-BebMSAUk63QnJsmkXHwd2gWXRdVu-k1uYv9JqdfQ5e9-n9q3OVox") + __xT("rQtXUZZJp9EX5COEi_Lq8EXEMBfaZWMY6QQbZ1CxwjKkSyupEBraKpO2vFo3Pv6bBG8_2DnAoDUI-qbCXVpN9rCbGfayVF9ypNQNN9fgtDVrZPdyJ0xMUYDxdgm4OgCGTEr1ACg_CcwpQakyLwuGjYg_yZWBckkN7mCk7tBjNewU2gxPdtVrfMyuWbX9EujXe885xF1S7VMlHHpT4WdNPK") +
        '<div role="listbox" aria-labelledby="zero-touch-heading"></div></section>';
    const list = dialog.querySelector('[role=listbox]'), search = dialog.querySelector('input');
    dialog.querySelector('strong').textContent = button.getAttribute('aria-label');
    const options = Array.from(field.options);
    search.hidden = options.length < 8;
    const rows = [];
    for (const [i, opt] of options.entries()) {
        const folder = opt.closest('optgroup');
        if (opt.hidden || folder?.hidden)
            continue;
        const text = opt.label || opt.value || __xT("cVz");
        rows.push({ i, opt, folder, text, searchText: search.hidden ? '' : (text + ' ' + (folder?.label || '')).toLowerCase() });
    }
    const batch = 64;
    let matches, start, end;
    function build(first, last) {
        const fragment = document.createDocumentFragment();
        for (let pos = first; pos < last; pos++) {
            const row = matches[pos], { i, opt, folder, text } = row;
            if (folder && folder !== matches[pos - 1]?.folder) {
                const label = document.createElement('small');
                label.textContent = folder.label;
                fragment.append(label);
            }
            if (!row.item) {
                const item = document.createElement('button');
                item.type = 'button';
                item.setAttribute('role', 'option');
                item.setAttribute('aria-selected', String(opt.selected));
                item.disabled = opt.disabled || !!folder?.disabled;
                item.dataset.index = String(i);
                item.textContent = text;
                row.item = item;
            }
            fragment.append(row.item);
        }
        return fragment;
    }
    function render() {
        const q = search.value.trim().toLowerCase();
        matches = q ? rows.filter(row => row.searchText.includes(q)) : rows;
        const index = q ? -1 : matches.findIndex(row => row.opt.selected);
        start = Math.max(0, Math.min(index - batch / 2, matches.length - batch));
        end = Math.min(start + batch, matches.length);
        list.replaceChildren(build(start, end));
        if (!matches.length)
            list.textContent = q ? __xT("Rm-eDtDJ0AgJxz") : __xT("5nxqDMGJgASJxz");
        list.scrollTop = index >= 0 ? Math.max(0, matches[index].item.offsetTop - list.clientHeight / 2) : 0;
    }
    list.onscroll = () => {
        if (start && list.scrollTop < 360) {
            const before = list.scrollHeight, first = Math.max(0, start - batch);
            list.prepend(build(first, start));
            start = first;
            list.scrollTop += list.scrollHeight - before;
        }
        if (end < matches.length && list.scrollHeight - list.clientHeight - list.scrollTop < 360) {
            const last = Math.min(end + batch, matches.length);
            list.append(build(end, last));
            end = last;
        }
    };
    function close() {
        if (active !== close)
            return;
        active = null;
        document.removeEventListener('visibilitychange', onVisibility);
        window.removeEventListener('pagehide', close);
        viewport?.removeEventListener('resize', fit);
        viewport?.removeEventListener('scroll', fit);
        button.setAttribute('aria-expanded', 'false');
        if (dialog.open)
            dialog.close?.();
        dialog.remove();
        if (button.isConnected)
            button.focus({ preventScroll: true });
    }
    function onVisibility() { if (document.hidden)
        close(); }
    active = close;
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', close);
    button.setAttribute('aria-expanded', 'true');
    dialog.oncancel = e => { e.preventDefault(); close(); };
    dialog.onclose = close;
    dialog.onkeydown = e => {
        e.stopPropagation();
        if (e.key === 'Escape') {
            e.preventDefault();
            close();
        }
    };
    search.oninput = e => { e.stopPropagation(); render(); };
    dialog.onclick = e => {
        e.stopPropagation();
        if (e.target === dialog || e.target.closest('[data-dismiss]'))
            return close();
        const item = e.target.closest('[role=option]');
        if (!item || item.disabled)
            return;
        const option = options[item.dataset.index];
        close();
        if (!field.isConnected || field.matches(':disabled') || option?.disabled || option?.closest('optgroup')?.disabled ||
            !field.contains(option) || field.selectedIndex === option.index)
            return;
        field.dispatchEvent(new Event('focus'));
        field.selectedIndex = option.index;
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.dispatchEvent(new Event('change', { bubbles: true }));
    };
    if (typeof dialog.showModal === 'function') {
        document.body.append(dialog);
        dialog.showModal();
    }
    else {
        (field.closest('.zero-modal-card,#zero-layer-root,#zero-modal') || document.body).append(dialog);
        dialog.setAttribute('open', '');
    }
    function fit() {
        if (!viewport)
            return;
        dialog.style.height = viewport.height + 'px';
        dialog.style.top = viewport.offsetTop + 'px';
    }
    viewport?.addEventListener('resize', fit);
    viewport?.addEventListener('scroll', fit);
    fit();
    render();
}
export function touchChoices(fields) {
    if (!touchLayout())
        return;
    for (const field of fields) {
        if (!field || field.multiple || field.closest('.zero-touch-slot'))
            continue;
        const slot = document.createElement('span');
        slot.className = 'zero-touch-slot';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'zero-touch-open';
        button.setAttribute('aria-haspopup', 'dialog');
        button.setAttribute('aria-expanded', 'false');
        button.setAttribute('aria-label', field.getAttribute('aria-label') || titles[field.id] ||
            field.parentElement?.firstChild?.nodeValue?.trim() || field.previousElementSibling?.textContent?.trim().slice(0, 30) || __xT("-DE3DpU_ik2"));
        button.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true"><path d="M3 6l5 5 5-5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        button.onclick = e => { e.preventDefault(); e.stopPropagation(); open(field, button); };
        if (field.style.flexGrow === '1' || field.classList.contains('zero-preset-select') || field.closest('.zm-pick'))
            slot.style.flex = '1 1 0%';
        else if (field.style.width)
            slot.style.width = field.style.width;
        if (field.style.maxWidth)
            slot.style.maxWidth = field.style.maxWidth;
        field.before(slot);
        slot.append(field, button);
        field.inert = true;
    }
}
export function syncTouchLayout(panel) {
    const desktop = panel.classList.contains('zero-pc');
    if (panel.touchDesktop === desktop)
        return;
    panel.touchDesktop = desktop;
    active?.();
    if (desktop) {
        for (const slot of panel.querySelectorAll('.zero-touch-slot')) {
            const field = slot.querySelector('select');
            if (field) {
                field.inert = false;
                slot.replaceWith(field);
            }
        }
    }
    else {
        touchChoices(panel.querySelectorAll('select:not(.lib-entry select,.pc-settings>select,.pc-skin select)'));
    }
}
