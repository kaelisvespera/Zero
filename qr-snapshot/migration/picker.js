import { T as __xT } from "../../textTable.js?v=1.2.0";
import { h } from "../dom.js?v=1.2.0";
export function createMappingPicker(signal) {
    let active, timeout;
    function close() {
        clearTimeout(timeout);
        if (!active)
            return;
        active.style.display = 'none';
        active.querySelector('.zero-list-container').replaceChildren();
        active = null;
    }
    document.addEventListener('click', e => {
        if (active && !active.contains(e.target))
            close();
    }, { signal });
    signal.addEventListener('abort', close, { once: true });
    function createSearchableSelect(options, currentValue, onChange) {
        const container = h('div', { style: 'position: relative; flex: 1; min-width: 0;' });
        let dropdown = null;
        let listContainer = null;
        const selectedOpt = options.find(o => o.value === currentValue);
        const buttonText = selectedOpt ? selectedOpt.text : __xT("nGGX_bbsb8kSvIQhfcigOGci");
        const btn = h('button', {
            class: 'zero-preset-select zero-btn sm',
            style: 'width: 100%; text-align: left; justify-content: space-between; display: flex; align-items: center; padding: 2px 6px; height: 24px; font-size: 11px; background: rgba(0,0,0,0.2); border: 1px solid rgba(255,255,255,0.08); border-radius: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;',
            onclick: (e) => {
                e.stopPropagation();
                if (!dropdown)
                    return;
                const reopen = active !== dropdown;
                close();
                if (!reopen)
                    return;
                active = dropdown;
                dropdown.style.display = 'block';
                searchInput.value = '';
                filterOptions('');
            }
        }, h('span', { text: buttonText, style: 'overflow: hidden; text-overflow: ellipsis; white-space: nowrap;' }), h('i', { class: 'fa-solid fa-chevron-down', style: 'font-size: 9px; margin-left: 4px; opacity: 0.7;' }));
        const searchInput = h('input', {
            class: 'zero-input',
            type: 'text',
            placeholder: __xT("2Ys4QEEO20KIlHP2qriyOGzi"),
            style: 'width: 100%; height: 20px; font-size: 10px; padding: 2px 6px; margin-bottom: 4px; box-sizing: border-box; background: rgba(0,0,0,0.4); border: 1px solid rgba(255,255,255,0.1); border-radius: 4px; color: #fff !important;'
        });
        listContainer = h('div', {
            class: 'zero-list-container',
            style: 'max-height: 160px; overflow-y: auto; display: block;'
        });
        dropdown = h('div', {
            class: 'zero-search-select-dropdown',
            style: 'display: none; position: absolute; left: 0; right: 0; top: 100%; z-index: 100; margin-top: 2px; padding: 4px; background: rgb(from var(--SmartThemeChatTintColor, rgba(40,40,55,1)) r g b / 1) !important; border: 1px solid rgba(255,255,255,0.15); border-radius: 6px; box-shadow: 0 4px 12px rgba(0,0,0,0.5);'
        }, searchInput, listContainer);
        function filterOptions(q) {
            listContainer.innerHTML = '';
            const query = q.toLowerCase().trim();
            options.forEach(opt => {
                if (query && !opt.text.toLowerCase().includes(query))
                    return;
                const isSelected = opt.value === currentValue;
                const optEl = h('div', {
                    style: `display: block; padding: 6px 10px; font-size: 11px; cursor: pointer; border-radius: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-bottom: 2px; ${isSelected ? 'background: var(--SmartThemeQuoteColor, #7b8cde) !important; color: #fff !important;' : 'color: var(--SmartThemeBodyColor, inherit) !important;'}`
                }, opt.text);
                optEl.addEventListener('mouseenter', () => {
                    if (!isSelected)
                        optEl.style.background = 'rgba(255,255,255,0.06)';
                });
                optEl.addEventListener('mouseleave', () => {
                    if (!isSelected)
                        optEl.style.background = '';
                });
                optEl.addEventListener('click', (e) => {
                    e.stopPropagation();
                    close();
                    currentValue = opt.value;
                    btn.firstElementChild.textContent = opt.text;
                    onChange(opt.value);
                });
                listContainer.appendChild(optEl);
            });
            if (listContainer.children.length === 0) {
                listContainer.appendChild(h('div', {
                    style: 'padding: 6px; text-align: center; color: var(--SmartThemeEmColor); font-size: 10px; font-style: italic;',
                    text: __xT("fAdAlg83ik2")
                }));
            }
        }
        searchInput.addEventListener('input', () => {
            clearTimeout(timeout);
            timeout = setTimeout(() => {
                if (active === dropdown && searchInput.isConnected)
                    filterOptions(searchInput.value);
            }, 1000);
        });
        container.appendChild(btn);
        container.appendChild(dropdown);
        return container;
    }
    return { createSearchableSelect, close };
}
