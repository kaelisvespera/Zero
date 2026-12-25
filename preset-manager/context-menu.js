import { T as __xT } from "../textTable.js?v=1.1.18";
export function openContextMenu(event, items, owner) {
    const host = owner.closest('#zero-layer-root');
    if (!host || !owner.closest('.zero-pc') || !items.length)
        return;
    event.preventDefault();
    event.stopPropagation();
    document.getElementById('zero-stitch-actions')?.remove();
    const menu = document.createElement('div');
    menu.id = 'zero-stitch-actions';
    menu.className = 'zero-context stitch-action-dropdown';
    menu.setAttribute('role', 'menu');
    for (const { label, icon, run, action, index, danger } of items) {
        const item = document.createElement('div');
        item.tabIndex = -1;
        item.setAttribute('role', 'menuitem');
        if (danger)
            item.classList.add('zero-danger');
        if (action) {
            item.classList.add('stitch-' + action + '-btn');
            item.dataset.index = index;
        }
        const glyph = document.createElement('i');
        glyph.className = 'fa-solid fa-' + icon;
        item.append(glyph, document.createTextNode(label));
        if (run)
            item.onclick = e => {
                e.stopPropagation();
                menu.remove();
                if (owner.isConnected)
                    run();
            };
        menu.append(item);
    }
    menu.oncontextmenu = e => e.preventDefault();
    menu.onkeydown = e => {
        const node = document.activeElement;
        if (e.key === 'Escape')
            menu.remove();
        else if (e.key === 'ArrowDown')
            (node.nextElementSibling || menu.firstChild).focus();
        else if (e.key === 'ArrowUp')
            (node.previousElementSibling || menu.lastChild).focus();
        else if (e.key === 'Enter' || e.key === ' ')
            node.click();
        else if (e.key === 'Tab') {
            menu.remove();
            return;
        }
        else
            return;
        e.stopPropagation();
        e.preventDefault();
    };
    const rect = event.clientX || event.clientY ? null : owner.getBoundingClientRect();
    const x = rect ? rect.left + 12 : event.clientX;
    const y = rect ? rect.top + 12 : event.clientY;
    const scroller = owner.closest('#stitch-list,#stitch-peek-body,#manage-preset-list,#regex-list,#contrast-list,#check-sub-xml');
    menu.scroller = scroller;
    menu.openTop = scroller?.scrollTop;
    const left = Math.max(6, x), top = Math.max(6, y);
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
    menu.style.translate = 'min(0px, calc(100vw - ' + (left + 6) + 'px - 100%)) min(0px, calc(100dvh - ' + (top + 6) + 'px - 100%))';
    host.append(menu);
    menu.firstChild.focus({ preventScroll: true });
    if (menu.scrollHeight <= menu.clientHeight)
        menu.classList.add('zero-fits');
}
export function initContextMenus(panel) {
    const dismiss = () => document.querySelector('#zero-stitch-actions.zero-context')?.remove();
    panel.addEventListener('scroll', e => {
        const menu = document.querySelector('#zero-stitch-actions.zero-context');
        if (menu?.scroller === e.target && menu.openTop !== e.target.scrollTop)
            menu.remove();
    }, true);
    window.addEventListener('resize', dismiss);
    panel.addEventListener('contextmenu', event => {
        if (!panel.classList.contains('zero-pc'))
            return;
        dismiss();
        if (event.target.closest('textarea,input:not([type=checkbox]),select,[contenteditable=true]'))
            return;
        const row = event.target.closest('.stitch-peek-row,.stitch-group-header,.stitch-peek-group-header,.contrast-row,.check-issue-row,.zero-regex-row');
        if (!row)
            return;
        const items = [];
        function add(label, icon, el) {
            if (el && !el.disabled)
                items.push({ label, icon, run: () => el.click() });
        }
        if (row.matches('.stitch-peek-row')) {
            add(__xT("hS6r2eHyF9x"), 'pen', row.querySelector('span.stitch-peek-expand-trigger'));
            add(__xT("LHiO-dhYPgxw8_fwRvh"), 'align-left', row.querySelector('i.stitch-peek-expand-trigger'));
            add(__xT("8NMauIQDdKbfClShG_7dBmQS"), 'plus', row.querySelector('.stitch-peek-insert-btn'));
            add(__xT("k_GT_ep5Jfj"), 'link', row.querySelector('.stitch-peek-bound-regex-badge'));
        }
        else if (row.matches('.stitch-group-header,.stitch-peek-group-header')) {
            add(row.nextElementSibling.style.display === 'none' ? __xT("blfH3Sgl1DW") : __xT("1brq2kgl1DW"), 'folder', row);
            const check = row.querySelector('.stitch-group-select-all');
            add(check?.checked ? __xT("PbyXLtEGYQ-0nTp0") : __xT("Y6HhTlfy1DW"), 'check-double', check);
            add(__xT("kbpIlVw9Bpb"), 'plus', row.querySelector('.z-start-group'));
        }
        else if (row.matches('.contrast-row')) {
            add(__xT("Xl07wDsf0LhEhTO5"), 'columns', row);
            for (const button of row.querySelectorAll('.pc-edit-side'))
                add(__xT("4XTzhSlT") + button.dataset.side, 'pen', button);
        }
        else if (row.matches('.check-issue-row')) {
            add(__xT("j3SFUYoKY_2"), 'list', row);
            add(__xT("hS6r2eHyF9x"), 'pen', row.querySelector('.check-edit-btn'));
        }
        else {
            add(__xT("AClOS-p5Jfj"), 'flask', row.querySelector('.z-test-rule'));
            for (const button of row.querySelectorAll('.zero-regex-bind-prompts-btn'))
                add(__xT("8m4YtvB5Y2_sdjxonZ2") + button.dataset.preset, 'link', button);
            add(__xT("sO1XZU04YPS0sz"), 'arrow-right', row.querySelector('.zero-regex-single-migrate-btn'));
            add(__xT("sO1XZU04YPS-sz"), 'arrow-left', row.querySelector('.zero-regex-single-import-btn'));
        }
        openContextMenu(event, items, row);
    }, true);
}
