import { T as __xT } from "../textTable.js?v=1.2.0";
import { h, snapGlyph } from "./dom.js?v=1.2.0";
import { UiStateManager } from "../core/storage/settings.js?v=1.2.0";
export function createSnapshotSearch(onChange) {
    let query = '', timer;
    const cancel = () => clearTimeout(timer);
    const enableAnim = UiStateManager.get().searchBarAnimation !== false;
    const searchWrap = h('div', { class: 'zero-search-wrap' + (enableAnim ? '' : ' no-animation') });
    const searchRow1 = h('div', { class: 'zero-search-row1' });
    const searchBtn = h('button', {
        class: 'zero-search-btn',
        title: __xT("a_gkt0"),
        html: snapGlyph('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zm-2 5 6 6'),
        onclick: (e) => {
            e.preventDefault();
            e.stopPropagation();
            const isExpanded = searchWrap.classList.contains('expanded');
            if (isExpanded) {
                collapseSearch();
            }
            else {
                expandSearch();
            }
        }
    });
    const searchInput = h('input', {
        type: 'text',
        class: 'zero-search-input',
        placeholder: __xT("7bLpOBfgzQdENYF85bmQb8Vv"),
        value: query,
        style: 'font-size: inherit !important;'
    });
    const searchClear = h('button', {
        class: 'zero-search-clear',
        title: __xT("ATapxAfgk9h"), text: __xT("kFmLF0"),
        onclick: (e) => {
            e.preventDefault();
            e.stopPropagation();
            collapseSearch();
            searchBtn.focus({ preventScroll: true });
        }
    });
    searchInput.setAttribute('aria-label', __xT("7bLpOBfgzQdENYF85bmQb8Vv"));
    searchRow1.append(h('label', { class: 'zero-search-field', html: snapGlyph('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zm-2 5 6 6') }));
    searchRow1.firstChild.append(searchInput);
    searchRow1.appendChild(searchClear);
    searchWrap.appendChild(searchRow1);
    searchWrap.classList.add('hide-options');
    function expandSearch() {
        searchWrap.classList.add('expanded');
        searchBtn.setAttribute('aria-pressed', 'true');
        searchInput.focus({ preventScroll: true });
    }
    function collapseSearch() {
        searchWrap.classList.remove('expanded');
        searchBtn.setAttribute('aria-pressed', 'false');
        searchInput.value = '';
        triggerSearch('');
    }
    function triggerSearch(val) {
        cancel();
        if (!searchWrap.isConnected || val === query)
            return;
        query = val;
        onChange();
    }
    const queueSearch = () => {
        cancel();
        timer = setTimeout(() => triggerSearch(searchInput.value), 140);
    };
    searchInput.addEventListener('input', e => { if (!e.isComposing)
        queueSearch(); });
    searchInput.addEventListener('compositionstart', cancel);
    searchInput.addEventListener('compositionend', queueSearch);
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !e.isComposing) {
            e.stopPropagation();
            collapseSearch();
        }
    });
    return { searchWrap, searchBtn, cancel, get query() { return query; } };
}
