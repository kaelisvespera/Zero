import { T as __xT } from "../../textTable.js?v=1.2.0";
import { h } from "../dom.js?v=1.2.0";
export function buildCollapsibleSection(sectionId, titleText, defaultOpen = false, onExpand = null) {
    const storageKey = `zero_migration_section_${sectionId}`;
    const savedOpen = localStorage.getItem(storageKey);
    const isOpen = savedOpen === null ? defaultOpen : savedOpen === 'true';
    const chevron = h('span', { class: 'chevron' + (isOpen ? '' : ' collapsed'), 'aria-hidden': 'true', text: __xT("EP3") });
    const header = h('button', { type: 'button', class: 'zero-group-header', 'aria-expanded': String(isOpen) }, chevron, h('span', { class: 'zero-group-title', text: titleText }));
    const body = h('div', { class: 'zero-group-body' + (isOpen ? '' : ' collapsed') });
    const container = h('div', { class: 'zero-group', style: 'margin-bottom: 8px;' }, header, body);
    container.setAttribute('data-section-id', sectionId);
    let hasRendered = false;
    const triggerExpand = () => {
        if (!hasRendered && typeof onExpand === 'function') {
            hasRendered = true;
            onExpand(body);
        }
    };
    container.renderLazy = triggerExpand;
    header.addEventListener('click', () => {
        const isCollapsed = body.classList.toggle('collapsed');
        chevron.classList.toggle('collapsed', isCollapsed);
        header.setAttribute('aria-expanded', String(!isCollapsed));
        localStorage.setItem(storageKey, (!isCollapsed).toString());
        if (!isCollapsed) {
            triggerExpand();
        }
    });
    if (isOpen) {
        triggerExpand();
    }
    return { container, body, header, chevron };
}
export function installSearch(scrollContainer, menuBox, signal) {
    let searchTimeout;
    signal.addEventListener('abort', () => clearTimeout(searchTimeout), { once: true });
    let searchBtn = null;
    const searchInput = h('input', {
        class: 'zero-input',
        type: 'text',
        placeholder: __xT("G_iUq0g4yXOgDcSLqriyOGzi"),
        style: 'display: none; height: 22px; padding: 2px 8px; font-size: 11px; border-radius: 4px; box-sizing: border-box; width: 150px; border: 1px solid rgba(255,255,255,0.08); background: rgba(0,0,0,0.2);'
    });
    const closeSearchBtn = h('button', {
        class: 'zero-btn sm',
        style: 'display: none; padding: 2px 6px; height: 22px; margin-left: 4px; border-radius: 4px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); align-items: center; justify-content: center;',
        onclick: (e) => {
            e.stopPropagation();
            searchInput.value = '';
            searchInput.dispatchEvent(new Event('input'));
            searchInput.style.display = 'none';
            closeSearchBtn.style.display = 'none';
            if (searchBtn)
                searchBtn.style.display = 'inline-flex';
        }
    }, h('i', { class: 'fa-solid fa-xmark', style: 'font-size: 10px;' }));
    searchBtn = h('button', {
        class: 'zero-btn sm',
        style: 'padding: 2px 8px; height: 22px; display: inline-flex; align-items: center; justify-content: center; gap: 4px; font-size: 11px; border-radius: 4px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);',
        onclick: (e) => {
            e.stopPropagation();
            searchBtn.style.display = 'none';
            searchInput.style.display = 'inline-block';
            closeSearchBtn.style.display = 'inline-flex';
            searchInput.focus();
        }
    }, h('i', { class: 'fa-solid fa-magnifying-glass', style: 'font-size: 10px;' }), h('span', { text: __xT("FAwMZGHyF9x") }));
    const searchContainer = h('div', {
        style: 'display: flex; justify-content: flex-end; align-items: center; margin: 4px 10px 8px; height: 24px;'
    }, searchBtn, searchInput, closeSearchBtn);
    scrollContainer.appendChild(searchContainer);
    searchInput.addEventListener('input', () => {
        if (searchTimeout)
            clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            const q = searchInput.value.toLowerCase().trim();
            const sections = ['matched', 'new', 'missing'];
            if (q) {
                sections.forEach(secId => {
                    const secEl = menuBox.querySelector(`.zero-group[data-section-id="${secId}"]`);
                    if (secEl && typeof secEl.renderLazy === 'function') {
                        secEl.renderLazy();
                    }
                });
            }
            sections.forEach(secId => {
                const secEl = menuBox.querySelector(`.zero-group[data-section-id="${secId}"]`);
                if (!secEl)
                    return;
                const cards = secEl.querySelectorAll('.zero-migration-item');
                let visibleCount = 0;
                cards.forEach(card => {
                    const nameEl = card.querySelector('.zero-migration-item-name');
                    const nameText = nameEl ? nameEl.textContent.toLowerCase() : '';
                    if (nameText.includes(q)) {
                        card.style.display = '';
                        visibleCount++;
                    }
                    else {
                        card.style.display = 'none';
                    }
                });
                const headerTextEl = secEl.querySelector('.zero-group-title');
                if (headerTextEl) {
                    const totalCount = cards.length;
                    let baseTitle = '';
                    if (secId === 'matched')
                        baseTitle = __xT("yUnf-mjCGUJC0SQS19W");
                    else if (secId === 'new')
                        baseTitle = __xT("KRsOQ8FRFU6ZlCP82JqdBmQS");
                    else if (secId === 'missing')
                        baseTitle = __xT("hnMztc36UX4iWkQS19W");
                    if (q) {
                        headerTextEl.textContent = `${baseTitle}${__xT("uwGooo6sdEz7sz")}${visibleCount}/${totalCount})`;
                    }
                    else {
                        headerTextEl.textContent = `${baseTitle} (${totalCount})`;
                    }
                }
                if (q && visibleCount > 0) {
                    const body = secEl.querySelector('.zero-group-body');
                    const chevron = secEl.querySelector('.zero-group-header .chevron');
                    if (body && body.classList.contains('collapsed')) {
                        body.classList.remove('collapsed');
                        if (chevron)
                            chevron.classList.remove('collapsed');
                        secEl.querySelector('.zero-group-header')?.setAttribute('aria-expanded', 'true');
                    }
                }
            });
        }, 1000);
    });
    return searchInput;
}
