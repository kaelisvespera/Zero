import { T as __xT } from "../textTable.js?v=1.1.22";
const id = k => document.getElementById(k);
const slot = k => `<span data-slot="${k}"></span>`;
const action = (k, label, title = label) => `<button type="button" title="${title}" data-w="${k}">${label}</button>`;
const icon = (key) => `<svg viewBox="0 0 24 24" class="wb-icon" aria-hidden="true"><path d="${{
    swap: 'M3 8h17l-5-5M21 16H4l5 5', find: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
    link: 'M12 22s7-7 7-13a7 7 0 1 0-14 0c0 6 7 13 7 13ZM14 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    summary: 'M20 12v8H4V4h11M9 10l4 4 8-9', diff: 'M9 3H3v18h6M15 3h6v18h-6M12 2v20',
    reset: 'M4 10a8 8 0 1 1 2 8M4 4v6h6', edit: 'M15 5l4 4M4 15 17 2q1-1 3 1 2 2 1 3L8 19l-6 2z'
}[key]}"/></svg>`;
export { icon };
const pair = (a, b) => `${__xT("CpfNZ1GULcbBXw8EC_yPaBCnhTRNLsHDtKzCYlw9b7hXiUaS-dvCJFv_wt9U5SsUDbp8QaoEPX_FFlngHrtJSz")}${slot(a)}${a === 'contrast-preset-a-open' ? action('exchange', icon('swap'), __xT("_RzMDdvPyhr")) : slot('regex-swap-btn')}${__xT("T3FlaP8I5KgSCIUT8qvVlrRbj1gxjz")}${slot(b)}</div>`;
const space = '<span class="wb-space"></span>';
export function initWorkbench(panel) {
    const homes = new Map(), shells = [];
    const diff = id('zero-tab-contrast'), check = id('zero-tab-check'), regex = id('zero-tab-regex');
    function add(host, where, css, html) {
        const el = document.createElement('div');
        el.className = 'wb-bar ' + css;
        el.innerHTML = html;
        shells.push([host, where, el]);
        return el;
    }
    const head = add(diff, 'prepend', 'wb-diff-head', pair('contrast-preset-a-open', 'contrast-preset-b-open') + space +
        ['contrast-auto-match', 'manage-manual-matches', 'contrast-summary-btn'].map(slot).join('') + __xT("85IPON6IFPmYGCmyIrdwCpqEQujb0yzHnULMWfNTQ18oj1kPNCC-nRytHzXxbGKc1ClT6hAWwPawpbTZ3Q0_nKkPg-jFjQWyowlXEexuvDlgJ8SPDfng2VcsYoLwK1VCdwSKztWV_RzEMcZePPo1nwd2HHFu5USEkjW"));
    const search = add(diff, 'prepend', 'wb-search', `<label>${icon('find')}${slot('contrast-search-input')}${slot('contrast-search-clear')}${__xT("mkHhWsmkelSz-ynxO5veqPPom2hcL67lRadV470JDoZaggyy1U4Cb9lKd4IdttaEeyevaT9gG3FZJO-Q5zCko0xzDyBhpUjXCeCCXNjBEY0WJD_CRM6M8xdAtEp5q2oG2RM_IJ2POaVd5HR2kcr7a-nIxCwNSDLPe3XF6pUIiRo3ESdY_j2MVqlCSO6ZUKBdAm3A7nopybNFRXz8NVe37mjTbowWHEr4nClI0FFkwz0EBMy38WUWbsHleD-rPDxmiCY90V4iiLFYtg-DL9dolFNS_I8uaNwoy7TQIAAyE8a7zQB0Iv7kuvOVzSpL7rT5VWmjepWDTR5U1ByU3YIFFltT_T-E6SGjCQFb4hCXWxUT2z_3cvwVnYGDZyLmGXOw1gYxgT2m-5SKe9bWDI-s5vQRNtC9xxVhd1jwEh-hHYgRydUXDR6S7iw366_qAk720aU0M4pdPwHQPUoUMwBifcIXyg6v2A2DN8jeZYnM6e8-phtYtRjHwZzeE7mB64U8CbBbba-f26f3rnQ9NpSkNy0lljNmxN0lD353l05YKFA7_MoikVc-kTDsynyxQWeDU9alCqWQCUTB9Xlt3M7yTBHVC6XAR2M5tfDMf05i8T1SINwsCurZXw0OyJPbPviIy56kBX3_nX30s3QXyd0LrOrAlML_wvioKGk0k20N1miqfLAWVl5fpruJ2rht9EW87iNDXcVT_qzHs11qhSO1BA9aqRJrLIZ87JSUJ9YTxUtr5N0S8xvevfZesqucV3nAB-PMOD-BBf8Z9I8DnaQBwBokR3eHoX4z9-gW3pluvOZgaZEJ2Fhaz7dwpKsq_Drdr730-LwqKHGcbQCnIsSd6QwM1LHX4j1sH34Em0")}`);
    const foot = add(diff, 'append', 'zd-footer wb-foot', `${__xT("85IPON6IFPmYGCmyIrdwCpqEQujb0yzHnULMWfNTQ18oj1kPNCC-nRytHzXMbGbcVqlp6O1WsPFTpSJZGQOKDumI5Fp4Z5pZ1LqcERhuvYNVJ8gPCfnv2V0sVy50KWICjrfNZY4My23WMIKe8IoEnBf2WdFk5UdEkjW")}${space}
        ${slot('contrast-standalone-regex')}${slot('sync-regex-field')}${__xT("t84RtKbir_D3G_gDndFwGjlUJeBSlM3PrDyDgVzYeqtv4WNZN61Cbnu2rJj9ngHDYmLCgbw6P0imPv_Z-J-32X6TaVzQ-Qt99fqWzR8spt2sWHFZL1K0lFP_9EjtJpYgVw30L1QqoPTAfhW8pHB6pVJhvkJR4MTCfTPbVM6__p2cJGbUr8evjYqHZSSc9RMCj_NLRbnYjx072Prbh9bFunU2_YTOwnEnWrsaerPeOxzQ30ANWyO5YGWH4egCnNKhnowtT2")}${icon('diff')}${__xT("COhFr-ngpH8-DLhIsOSw7CacZXoh6wBYW_T5s2")}${slot('contrast-start')}`);
    const audit = add(check, 'prepend', 'wb-check-head', `${__xT("JioU_SZsw0qfl03Nq175Oozi")}${slot('check-preset-select-open')}${space}
        <div class="wb-modes"></div>${slot('pc-replace')}${slot('check-refresh-btn')}`);
    id('contrast-auto-migrate-regex-toggle').parentElement.id = 'sync-regex-field';
    const newRule = document.createElement('button');
    newRule.type = 'button';
    newRule.id = 'zr-new';
    newRule.className = 'z-desktop z-btn';
    newRule.textContent = __xT("vsKVhLCalHjxhqQZ");
    id('zero-regex-all').before(newRule);
    add(regex, 'prepend', 'wb-r-head', pair('regex-preset-source-open', 'regex-preset-target-open') + space + slot('regex-refresh-btn') + slot('zr-new'));
    const cols = regex.querySelector('.pc-regex-columns');
    const left = document.createElement('div');
    left.className = 'wb-r-left';
    const strip = add(left, 'prepend', 'wb-r-strip', `${[__xT("vNFnf2"), __xT("mH9qokExYPb9T0"), __xT("mH9qokFxYPb9T0"), __xT("nqO5hK")].map((s, i) => action('filter' + i, s)).join('')}`);
    const counts = add(left, 'append', 'wb-r-count', slot('regex-select-all') + slot('regex-select-invert') + slot('regex-select-range') + space + '<small></small>');
    const rfoot = add(regex, 'append', 'wb-foot wb-r-foot', `${__xT("KE9pCAOlYvgXognyUKP2fzoVSs-gXaJZlW0DYcz_xuOTrc1-BC9In6h9wyHyYLRcMN6P8sXi")}${space}${action('save', __xT("uNAS_wvcJfj")) + slot('regex-migrate-selected-btn') + slot('zero-regex-all')}`);
    const filter = id('regex-filter-select');
    const count = () => {
        if (!panel.classList.contains('zero-pc'))
            return;
        const n = panel.querySelectorAll('#regex-list .zero-regex-row:not([hidden]) .zero-regex-item-cb:checked').length;
        const label = counts.querySelector('small'), text = __xT("2idx-_lT") + n + __xT("Wi0uhK");
        if (label.textContent !== text)
            label.textContent = text;
        for (const [i, b] of strip.querySelectorAll('[data-w]').entries())
            b.classList.toggle('wb-on', i === filter.selectedIndex);
        rfoot.querySelector('[data-w=save]').disabled = !id('pc-regex-work');
    };
    regex.addEventListener('change', e => {
        if (e.target.matches('.zero-regex-item-cb,#regex-filter-select'))
            count();
    });
    regex.addEventListener('click', e => {
        if (e.target.closest('#regex-select-all,#regex-select-invert,#regex-select-range'))
            count();
    });
    id('regex-list').addEventListener('zero-rule-filter', count);
    new MutationObserver(count).observe(id('regex-list'), { childList: true });
    new MutationObserver(count).observe(id('pc-regex-aside'), { childList: true });
    rfoot.querySelector('[data-w=save]').onclick = () => id('pc-regex-work')?.querySelector('#z-rule-save')?.click();
    strip.onclick = e => {
        const key = e.target.dataset.w;
        if (!key)
            return;
        if (!filter)
            return;
        const prev = filter.selectedIndex;
        filter.selectedIndex = Number(key.slice(-1));
        const lab = id('pc-regex-work');
        if (lab && !lab.mayLeave()) {
            filter.selectedIndex = prev;
            return;
        }
        $(filter).trigger('change');
        filter.closest('.regex-setup')?.syncPickers?.();
        count();
    };
    head.querySelector('[data-w=exchange]').onclick = () => {
        const a = id('contrast-preset-a'), b = id('contrast-preset-b');
        [a.value, b.value] = [b.value, a.value];
        localStorage.setItem('zero_last_a', a.value);
        $(b).trigger('change');
    };
    const only = search.querySelector('#wb-only');
    only.checked = localStorage.getItem('zero_contrast_diff_only') !== 'false';
    only.onchange = () => {
        localStorage.setItem('zero_contrast_diff_only', String(only.checked));
        if (only.checked && localStorage.zero_pc_contrast_filter === 'same')
            localStorage.zero_pc_contrast_filter = 'all';
        diff.applyFilter?.(localStorage.zero_pc_contrast_filter);
    };
    search.querySelector('select').onchange = () => diff.applyFilter?.(localStorage.zero_pc_contrast_filter);
    const input = id('contrast-search-input');
    id('contrast-search-clear').addEventListener('click', e => {
        if (!homes.size)
            return;
        e.preventDefault();
        e.stopPropagation();
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.focus({ preventScroll: true });
    });
    head.querySelector('[data-update]').onclick = () => toastr.info(__xT("1NL26NjkHBpgpfl27ruB-UTkkxPU-0ff"));
    foot.querySelector('[data-follow]').onclick = () => {
        const a = id('stitch-preset-source').value, b = id('stitch-preset-target').value;
        if (!a || !b || a === b)
            return toastr.info(__xT("n1L_y5pB-ZA6FfSEtF1-msw2Kb_9ey6AEgz"));
        id('contrast-preset-a').value = a;
        localStorage.zero_last_a = a;
        $('#contrast-preset-b').val(b).trigger('change');
    };
    foot.querySelector('[data-version]').onclick = () => id('zero-upgrade-btn').click();
    input.addEventListener('input', e => {
        if (!homes.size)
            return;
        e.stopPropagation();
        id('contrast-search-clear').style.display = input.value ? '' : 'none';
        diff.applyFilter?.(localStorage.zero_pc_contrast_filter);
    });
    const labels = { 'contrast-auto-match': ['reset', __xT("Jvm_lFPNUkA")], 'manage-manual-matches': ['link', __xT("eh-_lFPNUkA")], 'contrast-summary-btn': ['summary', __xT("66pYlR_SVYW")],
        'contrast-start': ['', __xT("O6uF_qPUWCr")], 'pc-replace': ['find', __xT("j3bGDEke_Ec")], 'check-refresh-btn': ['reset', __xT("oDmICfVdhqZ")],
        'regex-select-all': ['', __xT("vNp5f2")], 'regex-select-invert': ['', __xT("GuH5f2")], 'regex-select-range': ['', __xT("69I5f2")], 'regex-migrate-selected-btn': ['', __xT("QCuuPQVTnkz")] };
    const previous = new Map();
    const placeholder = input.placeholder;
    function sync() {
        const pc = panel.classList.contains('zero-pc');
        if (pc === !!homes.size)
            return;
        if (pc) {
            cols.prepend(left);
            left.append(id('regex-list'));
            const box = id('regex-list').filters?.box;
            if (box)
                left.insertBefore(box, id('regex-list'));
            for (const [host, where, el] of shells) {
                host[where](el);
                for (const mark of el.querySelectorAll('[data-slot]')) {
                    const node = id(mark.dataset.slot);
                    if (!node)
                        continue;
                    const position = document.createComment('Zero control');
                    node.before(position);
                    homes.set(node, [position, mark]);
                    mark.replaceWith(node);
                }
            }
            diff.prepend(head);
            const current = id('check-results-container').querySelector('.zero-check-tabs');
            if (current)
                audit.querySelector('.wb-modes').append(current);
            input.placeholder = __xT("L619Y9sf0LFHnSPW");
            for (const [key, [glyph, label]] of Object.entries(labels)) {
                const node = id(key);
                previous.set(node, Array.from(node.childNodes));
                node.innerHTML = (glyph ? icon(glyph) : '') + label;
            }
            count();
        }
        else {
            const current = audit.querySelector('.zero-check-tabs');
            if (current)
                id('check-sub-xml')?.before(current);
            input.placeholder = placeholder;
            for (const [node, children] of previous)
                node.replaceChildren(...children);
            previous.clear();
            for (const [node, [position, mark]] of homes) {
                node.replaceWith(mark);
                position.replaceWith(node);
            }
            homes.clear();
            for (const [, , el] of shells)
                el.remove();
            const box = id('regex-list').filters?.box;
            if (box)
                left.before(box);
            left.replaceWith(id('regex-list'));
            diff.applyFilter = null;
            diff.compareQueue = null;
            id('contrast-list').onchange = id('contrast-list').onclick = null;
        }
    }
    panel.addEventListener('zero-layout', sync);
    sync();
}
