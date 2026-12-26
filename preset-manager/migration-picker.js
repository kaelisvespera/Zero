import { T as __xT } from "../textTable.js?v=1.1.21";
import { touchLayout, touchChoices } from "./touch-picker.js?v=1.1.21";
export function createPickers(modal, inline = false, options = {}) {
    if (!inline && !options.card && touchLayout()) {
        return { attach(field) { touchChoices([field]); }, sync() { }, dismiss() { return false; } };
    }
    const card = options.card || (inline ? modal : modal.querySelector('.z-work'));
    const local = options.local === true;
    const fields = new WeakMap();
    const buttons = inline && !local ? new Set() : null;
    const menu = document.createElement('div');
    menu.className = 'zu-menu';
    menu.id = options.menuId || (inline ? 'zr-menu' : 'zu-menu');
    menu.hidden = true;
    menu.innerHTML = __xT("QdAlY-y8UR6pKTMBVStNC_0tIbCIesgBL7dS5ekwxODYfUsSE1zi52LoCJ_tMA1MQXu6VpROIoUeulC7T4JwWHjZxFsbg9l1_J_TdPkwUhCL4EZXi-5nLEK11IEullAUlrwvbtWEhu3UkjwtOLdKkBVDkf1-8_gz5XCJIGZGz7m_3FGLwx1Wvi5wBgpkYX0KvCsaY5L5pvPHCA_xNdfJE4i_0mwTddwXZWkpc5dm");
    if (local) {
        menu.classList.add('zero-choice-menu');
        if (typeof menu.showPopover === 'function')
            menu.popover = 'manual';
    }
    else
        card.append(menu);
    const search = menu.firstElementChild, list = menu.lastElementChild;
    search.id = menu.id + '-search';
    let trigger, model, marked, openedAt;
    function close(restore = true) {
        if (!trigger)
            return;
        const button = trigger;
        button.setAttribute('aria-expanded', 'false');
        trigger = model = marked = null;
        if (local) {
            if (menu.popover && menu.matches(':popover-open'))
                menu.hidePopover();
            menu.remove();
        }
        menu.hidden = true;
        list.replaceChildren();
        if (restore)
            button.focus({ preventScroll: true });
    }
    function syncButton(button) {
        const field = fields.get(button);
        if (!field)
            return;
        const text = field.selectedOptions[0]?.text || __xT("g8px-4tk");
        const value = inline && !local && !field.value ? text.replace(/^--\s*|\s*--$/g, '') : text;
        if (button.firstElementChild.textContent !== value)
            button.firstElementChild.textContent = value;
        const hint = field.disabled && field.title ? field.title : text;
        if (button.title !== hint)
            button.title = hint;
        if (button.disabled !== field.disabled)
            button.disabled = field.disabled;
    }
    function sync() {
        if (options.enabled && !options.enabled())
            return;
        for (const button of buttons || card.querySelectorAll(local ? '.zero-choice' : '.zu-picker'))
            syncButton(button);
    }
    const observer = inline ? new MutationObserver(sync) : null;
    function attach(field) {
        const button = document.createElement('button');
        button.type = 'button';
        button.id = inline ? (field.id || 'zero-choice-' + (++choiceNumber)) + '-open' : field.id;
        button.className = 'zu-picker';
        button.setAttribute('aria-haspopup', 'listbox');
        button.setAttribute('aria-expanded', 'false');
        button.setAttribute('aria-controls', menu.id);
        button.innerHTML = '<span></span>';
        fields.set(button, field);
        if (inline || options.card) {
            button.classList.add('zr-open');
            button.insertAdjacentHTML('beforeend', '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>');
        }
        if (inline) {
            if (local) {
                button.classList.add('zero-choice');
                field.classList.add('zero-choice-model');
                if (field.getAttribute('aria-label'))
                    button.setAttribute('aria-label', field.getAttribute('aria-label'));
                if (field.classList.contains('zero-preset-select'))
                    button.classList.add('zero-snapshot-choice');
            }
            else {
                button.classList.add('z-desktop');
                buttons.add(button);
            }
            field.after(button);
            if (local)
                syncButton(button);
            $(field).on('change.zeroPickup', sync);
            observer.observe(field, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'selected'] });
            const regex = field.closest('.regex-setup');
            if (regex)
                regex.syncPickers = sync;
        }
        else
            field.replaceWith(button);
        button.onclick = () => {
            if (trigger === button)
                return close();
            close(false);
            if (inline)
                field.dispatchEvent(new Event('focus'));
            if (local)
                card.append(menu);
            trigger = button;
            model = field;
            button.setAttribute('aria-expanded', 'true');
            search.value = '';
            search.hidden = field.length < 8;
            menu.hidden = false;
            if (local && menu.popover && menu.isConnected)
                menu.showPopover();
            const rect = openedAt = button.getBoundingClientRect();
            const below = innerHeight - rect.bottom;
            const up = below < 300 && rect.top > below;
            const width = Math.min(innerWidth - 24, Math.max(rect.width, 280));
            Object.assign(menu.style, {
                width: width + 'px', left: Math.max(12, Math.min(rect.left, innerWidth - width - 12)) + 'px',
                maxHeight: Math.min(360, (up ? rect.top : below) - 14) + 'px',
                top: up ? 'auto' : rect.bottom + 4 + 'px', bottom: up ? innerHeight - rect.top + 4 + 'px' : 'auto'
            });
            filter();
            if (!search.hidden)
                search.focus({ preventScroll: true });
            else
                marked?.focus({ preventScroll: true });
        };
    }
    function mark(button) {
        marked?.classList.remove('zu-mark');
        marked = button;
        if (!button)
            return;
        button.classList.add('zu-mark');
        list.scrollTop = Math.max(0, button.offsetTop - list.clientHeight / 2);
    }
    function filter() {
        const query = search.value.trim().toLowerCase();
        const fragment = document.createDocumentFragment();
        let current, lastGroup, index = -1;
        for (const option of model.options) {
            index++;
            const group = option.closest('optgroup');
            if (!option.text.toLowerCase().includes(query) && !group?.label.toLowerCase().includes(query))
                continue;
            if (group && group !== lastGroup) {
                const title = document.createElement('div');
                title.className = 'zu-folder';
                title.textContent = group.label;
                fragment.append(title);
                lastGroup = group;
            }
            const row = document.createElement('button');
            row.type = 'button';
            row.setAttribute('role', 'option');
            row.setAttribute('aria-selected', String(option.selected));
            row.disabled = option.disabled || !!group?.disabled;
            row.dataset.index = index;
            row.textContent = option.text;
            if (option.selected && !row.disabled)
                current = row;
            fragment.append(row);
        }
        list.replaceChildren(fragment);
        mark(current || list.querySelector('button:enabled'));
        if (!marked)
            list.textContent = __xT("Rm-eDtDJ0AgJxz");
    }
    list.onclick = e => {
        const row = e.target.closest('[data-index]');
        if (!row || !model)
            return;
        const field = model, index = Number(row.dataset.index);
        close();
        if (field.selectedIndex === index)
            return;
        field.selectedIndex = index;
        field.dispatchEvent(new Event('change', { bubbles: true }));
        sync();
    };
    search.oninput = e => {
        if (local)
            e.stopPropagation();
        filter();
    };
    if (local) {
        menu.addEventListener('focusout', e => {
            if (!trigger || menu.contains(e.relatedTarget) || trigger.contains(e.relatedTarget))
                return;
            if (card.closest('#zero-layer-root .zero-modal-card'))
                return;
            if (e.relatedTarget)
                close(false);
        });
    }
    card.addEventListener('keydown', e => {
        if (!trigger || e.isComposing)
            return;
        if (e.key === 'Tab')
            return close(false);
        if (!['Escape', 'Enter', 'ArrowUp', 'ArrowDown'].includes(e.key))
            return;
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'Escape')
            return close();
        if (e.key === 'Enter')
            return marked?.click();
        const direction = e.key === 'ArrowUp' ? 'previousElementSibling' : 'nextElementSibling';
        let next = marked?.[direction];
        while (next && !next.matches('button:enabled'))
            next = next[direction];
        if (next) {
            mark(next);
            if (search.hidden)
                next.focus({ preventScroll: true });
        }
    }, true);
    card.addEventListener('click', e => {
        if (trigger && !menu.contains(e.target) && !trigger.contains(e.target))
            close(false);
    }, true);
    card.addEventListener('scroll', e => {
        if (!trigger || !e.target.contains(trigger))
            return;
        const rect = trigger.getBoundingClientRect();
        if (rect.top !== openedAt.top || rect.left !== openedAt.left)
            close(false);
    }, true);
    return { attach, sync, dismiss() { if (!trigger)
            return false; close(); return true; } };
}
let choiceNumber = 0;
const localMenus = new WeakMap();
export function popupChoices(card, fields = card?.querySelectorAll('select'), touch = touchLayout()) {
    if (!card || !fields?.length)
        return;
    if (touch)
        return touchChoices(fields);
    let actions = localMenus.get(card);
    if (!actions) {
        actions = createPickers(card, true, { local: true, menuId: 'zero-choices-' + (++choiceNumber) });
        localMenus.set(card, actions);
        card.dismissPicker = actions.dismiss;
    }
    for (const field of fields) {
        if (field && !field.multiple && !field.classList.contains('zero-choice-model'))
            actions.attach(field);
    }
    actions.sync();
    return actions;
}
