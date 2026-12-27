import { T as __xT } from "../textTable.js?v=1.1.24";
import { scopeBar, searchBox } from "./catalog.js?v=1.1.24";
import { syncPresetFolderSelect } from "./preset-folders.js?v=1.1.24";
import { escapeHtml, getPresetRegexScripts, migrateBoundRegexes, showBindPromptToRegexModal } from "./utils.js?v=1.1.24";
import { anchorRow } from "../qr-snapshot/scroll-anchor.js?v=1.1.24";
import { rowBlocks } from "./row-blocks.js?v=1.1.24";
import { testRule } from "./regex-lab.js?v=1.1.24";
import { readView } from "./migration.js?v=1.1.24";
import { commitView } from "./pc-work.js?v=1.1.24";
function ruleFilters(list) {
    if (list.filters)
        return list.filters;
    const box = document.createElement('div');
    box.className = 'zc-rules';
    const scopes = scopeBar([['all', __xT("vNFnf2")], ['on', __xT("2idso_F7")], ['off', __xT("2irIG_F7")]], apply);
    const search = searchBox(__xT("FAwMZfvcJfj"), apply);
    search.id = 'zc-rule-search';
    const empty = document.createElement('small');
    empty.className = 'zc-empty';
    empty.textContent = __xT("7siWHLjCGUJC0LNJQfB");
    box.append(search, scopes, empty);
    list.before(box);
    const head = document.createElement('div');
    head.className = 'zc-mobile-title';
    head.innerHTML = __xT("wO445_VeZQJK-jlnp0kXA9AMh_JVXAn3gLF3tXrY4Ef4k_PRh5kRysXICCuBaUgQTs6xuNPZmlMSkvWTuY-ninPsgxdquClVduP5Tqc2kTCiwdXkjQh5_WyhFUfVitcJxJAQZyDN3OhpmFgZcCnI5_L4OcHwM7V2AYOaiqGWa7tCXZJuWgUPXhzGNgZ2ed1jzmhM4nCOiKRFDsM0zbjFtsCXa2xB2JAbUGZXXXG5XsfBIzOv");
    head.lastChild.onclick = () => document.getElementById('zr-new')?.click();
    const tab = document.getElementById('zero-tab-regex');
    const batch = document.createElement('button');
    batch.type = 'button';
    batch.id = 'zc-rule-batch';
    batch.setAttribute('aria-expanded', 'false');
    batch.textContent = __xT("xULeRQ6NikDf2K");
    batch.onclick = () => {
        const open = tab.classList.toggle('zc-batch');
        batch.setAttribute('aria-expanded', String(open));
        scopeLabel();
    };
    head.insertBefore(batch, head.lastChild);
    tab.prepend(head);
    let entries = [], blocks = [], previousMarkup = '';
    function paint(markup, keep, selected) {
        const reuse = keep && markup === previousMarkup && entries[0]?.el.isConnected;
        if (reuse) {
            list.querySelector('.pc-current')?.classList.remove('pc-current');
        }
        else {
            list.innerHTML = markup;
            if (selected?.size)
                for (const el of list.querySelectorAll('input'))
                    el.checked = selected.has(el.value);
        }
        previousMarkup = markup.length <= 1024 * 1024 ? markup : '';
    }
    function scopeLabel() {
        const filter = document.getElementById('regex-filter-select');
        const label = filter.selectedOptions[0]?.textContent || __xT("vNFnf2");
        const paired = document.getElementById('regex-preset-target').value;
        const text = filter.value === 'all' || !paired ? __xT("xULeRQ6NikDf2K") : label + __xT("Wi-4b0");
        batch.title = __xT("J26B01eqdo_sdjxonZ2") + (paired ? label : __xT("mHEnDWmFYPS-sz"));
        batch.textContent = tab.classList.contains('zc-batch') ? __xT("1brq2JdxKwA") : text;
        const caption = scopes.firstChild.firstChild;
        caption.nodeValue = paired && filter.value === 'all' ? __xT("tAYOKRD7Vj-aNMr8") : __xT("vNFnf2");
    }
    function apply() {
        const q = search.value.trim().toLowerCase();
        let on = 0, off = 0, n = 0;
        for (const row of entries) {
            const s = row.script;
            const match = !q || (row.index ??= [s.scriptName, s.findRegex, s.replaceString].join('\n').toLowerCase()).includes(q);
            const enabled = row.enabled;
            if (match) {
                if (enabled)
                    on++;
                else
                    off++;
            }
            const show = match && (scopes.value === 'all' || (scopes.value === 'on') === enabled);
            if (show)
                n++;
            const hidden = !show;
            if (row.el.hidden !== hidden)
                row.el.hidden = hidden;
        }
        if (q || scopes.value !== 'all') {
            for (const block of blocks) {
                const hidden = !block.querySelector('.zero-regex-row:not([hidden])');
                if (block.hidden !== hidden)
                    block.hidden = hidden;
            }
        }
        else
            for (const block of blocks)
                if (block.hidden)
                    block.hidden = false;
        empty.hidden = !entries.length || !!n;
        scopes.counts(on + off, on, off);
        list.dispatchEvent(new Event('zero-rule-filter'));
    }
    return list.filters = { box, paint, invalidate() { previousMarkup = ''; }, changed(i, enabled) {
            previousMarkup = '';
            entries[i].enabled = enabled;
            apply();
        }, load(items) {
            if (!items.length)
                previousMarkup = '';
            scopeLabel();
            const rows = items.length ? list.querySelectorAll('.zero-regex-row') : [];
            entries = items.map(({ script }, i) => ({ script, el: rows[i], enabled: script.disabled !== true }));
            blocks = items.length ? list.querySelectorAll('.zero-row-block') : [];
            apply();
        } };
}
let writing = false;
export async function writeRules(pm, name, update) {
    if (writing)
        throw Error(__xT("ujkyfAg4EvZCQDU9uPkFr0"));
    writing = true;
    try {
        const view = readView(pm, name);
        const previous = structuredClone(view.draft.target);
        update(view.draft.target);
        await commitView(view, previous);
    }
    finally {
        writing = false;
    }
}
async function saveRules(pm, name, draft) {
    await writeRules(pm, name, target => {
        target.extensions ??= {};
        target.extensions.regex_scripts = draft.extensions.regex_scripts;
        const original = new Map(pm.getCompletionPresetByName(name).prompts.map(p => [p.identifier, p.bound_regex_ids]));
        const edits = new Map(draft.prompts.filter(p => JSON.stringify(original.get(p.identifier)) !== JSON.stringify(p.bound_regex_ids)).map(p => [p.identifier, p.bound_regex_ids]));
        for (const p of target.prompts)
            if (edits.has(p.identifier))
                p.bound_regex_ids = edits.get(p.identifier);
    });
    await renderRegexList(true);
}
async function sendRules(from, to, ids) {
    if (!from || !to || from === to)
        return toastr.info(__xT("Vn0cOo9RH4-hm62lHa5_O_1A6z1"));
    const pm = SillyTavern.getContext().getPresetManager('openai');
    try {
        const src = pm.getCompletionPresetByName(from);
        const dest = structuredClone(pm.getCompletionPresetByName(to));
        const selected = getPresetRegexScripts(src).filter(r => !ids || ids.includes(String(r.id || r.scriptName)));
        if (!selected.length)
            return toastr.info(__xT("Pgo_8RDBFJ3OWDiNzkC_ODea5Hx"));
        const existing = getPresetRegexScripts(dest);
        const collisions = selected.filter(r => existing.some(b => (r.id && r.id === b.id) || (r.scriptName && r.scriptName === b.scriptName)));
        if (collisions.length && !confirm(`${__xT("a13")}${to}${__xT("MS4x8SlT")}${collisions.length}${__xT("sQ0xEt_vUaJDpwHVgWDPawmqQ4trZ6ckz6xq1sh_WoN-D2")}`))
            return;
        for (const r of collisions) {
            const previous = existing.filter(b => (r.id && r.id === b.id) || (r.scriptName && r.scriptName === b.scriptName));
            if (previous.length > 1)
                throw Error(__xT("iuho6xnZqO1Bz_R6uZyA4mRjdIHnIyKnCKzOgZQEGynkOX7HRjK1M0"));
            const oldId = String(previous[0].id || previous[0].scriptName);
            for (const p of dest.prompts || [])
                if (Array.isArray(p.bound_regex_ids))
                    p.bound_regex_ids = p.bound_regex_ids.map(id => String(id) === oldId ? r.id || r.scriptName : id);
        }
        const count = migrateBoundRegexes(src, dest, selected.map(r => r.id || r.scriptName));
        if (!count)
            return;
        await saveRules(pm, to, dest);
        toastr.success(`${__xT("IT812v_1kZz")}${count}${__xT("2QdWd7NVLI9ro93s")}${to}${__xT("ar3")}`);
    }
    catch (e) {
        toastr.error(e.message);
    }
}
let _currentRegexFilter = 'all';
export async function populateRegexSelects(presetList) {
    try {
        const $source = $('#regex-preset-source');
        const $target = $('#regex-preset-target');
        if (!$source.length || !$target.length)
            return;
        const normalNames = (presetList?.names || []).filter(n => !n.startsWith(__xT("pdc")));
        const favNames = (presetList?.names || []).filter(n => n.startsWith(__xT("pdc")));
        const currentSrc = $source.val();
        const currentTgt = $target.val();
        syncPresetFolderSelect($source[0], normalNames, currentSrc, { placeholder: __xT("Lh410v8AO-ateogLX6UnhN46fXoQ6d3YBSTHs2"), favorites: favNames });
        syncPresetFolderSelect($target[0], normalNames, currentTgt, { placeholder: __xT("XNVnWLONwtY1mxVMQCZyP8lI1bHywPBhg1Cn_mq2"), favorites: favNames });
        if (currentSrc && presetList.names.includes(currentSrc)) {
            $source.val(currentSrc);
        }
        else {
            $source.val('');
        }
        if (currentTgt && presetList.names.includes(currentTgt)) {
            $target.val(currentTgt);
        }
        else {
            $target.val('');
        }
    }
    catch (e) {
        console.error('[Zero] Failed to populate regex selects:', e);
    }
}
export async function renderRegexList(forceRefresh = false) {
    document.querySelector('#zero-tab-regex .regex-setup')?.syncPickers?.();
    const srcName = $('#regex-preset-source').val();
    const tgtName = $('#regex-preset-target').val();
    _currentRegexFilter = $('#regex-filter-select').val() || 'all';
    const $list = $('#regex-list');
    const filters = ruleFilters($list[0]);
    const pair = JSON.stringify([srcName, tgtName]);
    const keep = $list[0].dataset.pair === pair;
    const selected = keep ? new Set(Array.from($list[0].querySelectorAll('input:checked'), el => el.value)) : null;
    $list[0].dataset.pair = pair;
    const lab = document.getElementById('pc-regex-aside');
    const inline = () => !!lab && $list.closest('.zero-pc').width() >= 850;
    const last = lab?.querySelector('#pc-regex-work');
    if (lab) {
        last?.stop();
        lab.textContent = srcName ? __xT("VwYonCoahwEhuKo-Kz6m2z") : __xT("6KnWz7jYfXi8FYNCBhc");
    }
    if (!srcName) {
        $list.html(__xT("HsOg95iGguqV38aYdq0wFBrhr5jbXYt94tygYjk37C45Bsafcs35L9H2wYSlJMlfRz6_t0q-5Du7kMbFupacLm3C4HRewjFW36UqXvME7VOwwOZ_GUz7rx4gngsWL2LPakck0KOVa5OACat52rSCFHm4s6BHGtobyAgiJc17F4cLQEvtlQduUgAo_aQM3fDaiTmvDYEHzWO_QNnV37aIK5VJR_fAMAkkruXRCpva3n_1M_yCC60"));
        filters.load([]);
        return;
    }
    try {
        const pm = SillyTavern.getContext().getPresetManager('openai');
        if (!pm)
            return;
        const srcPresetObj = pm.getCompletionPresetByName(srcName);
        if (!srcPresetObj) {
            $list.html(__xT("HsOg95iGguqV38aYdq0wFBrhr5jbXYt94tygYjk37C45Bsafcs35L9H2wYSlJMlfRz6_t0q-5Du7kMbFupacLm3C4HRewjFW36UqXvME7VOwwOZ_GUz7rx4gngsWL2LPakck0KOVa5OACat52rSCFHm4s6BHGtobyAgiJc17F4cLQEvtlQduUgAo_aQM3fDaiTmvDYEHzWO_QNnV37aIKe8T9voPiAkkruXRCpva3n_1M_yCC60"));
            filters.load([]);
            return;
        }
        const listA = getPresetRegexScripts(srcPresetObj);
        const tgtPresetObj = tgtName ? pm.getCompletionPresetByName(tgtName) : null;
        const listB = tgtPresetObj ? getPresetRegexScripts(tgtPresetObj) : [];
        const mapA = new Map();
        listA.forEach(r => mapA.set(String(r.id || r.scriptName), r));
        const mapB = new Map();
        listB.forEach(r => mapB.set(String(r.id || r.scriptName), r));
        const aByName = new Map(listA.map(r => [r.scriptName, String(r.id || r.scriptName)]));
        for (const [key, rule] of [...mapB]) {
            const matched = aByName.get(rule.scriptName);
            if (rule.scriptName && !mapA.has(key) && matched && !mapB.has(matched)) {
                mapB.delete(key);
                mapB.set(matched, rule);
            }
        }
        const unionKeys = new Set([...mapA.keys(), ...mapB.keys()]);
        const promptsA = srcPresetObj.prompts || [];
        const promptsB = tgtPresetObj ? (tgtPresetObj.prompts || []) : [];
        const bindingMapA = new Map();
        promptsA.forEach(p => {
            if (Array.isArray(p.bound_regex_ids)) {
                p.bound_regex_ids.forEach(bid => {
                    if (!bindingMapA.has(bid))
                        bindingMapA.set(bid, []);
                    bindingMapA.get(bid).push(p.name || p.identifier || __xT("AnUllQJc9J9Ze2"));
                });
            }
        });
        const bindingMapB = new Map();
        promptsB.forEach(p => {
            if (Array.isArray(p.bound_regex_ids)) {
                p.bound_regex_ids.forEach(bid => {
                    if (!bindingMapB.has(bid))
                        bindingMapB.set(bid, []);
                    bindingMapB.get(bid).push(p.name || p.identifier || __xT("AnUllQJc9J9Ze2"));
                });
            }
        });
        const filteredList = [];
        unionKeys.forEach(key => {
            const inA = mapA.has(key);
            const inB = mapB.has(key);
            const script = mapA.get(key) || mapB.get(key);
            let include = false;
            if (!tgtName) {
                include = inA;
            }
            else if (_currentRegexFilter === 'onlyA') {
                include = inA && !inB;
            }
            else if (_currentRegexFilter === 'onlyB') {
                include = !inA && inB;
            }
            else if (_currentRegexFilter === 'both') {
                include = inA && inB;
            }
            else {
                include = true;
            }
            if (include) {
                filteredList.push({ script, key, inA, inB });
            }
        });
        if (filteredList.length === 0) {
            let msg = `${__xT("Hm9LpTTl")}${escapeHtml(srcName)}${__xT("V9g-HtrrjOg6Vy5GcC1")}`;
            if (tgtName) {
                if (_currentRegexFilter === 'onlyA')
                    msg = __xT("K720b1FI52gkNGoF59iRIMmFNhSqX0");
                else if (_currentRegexFilter === 'onlyB')
                    msg = __xT("K720b1FI5KgkNGoF59iRIMmFNhSqX0");
                else if (_currentRegexFilter === 'both')
                    msg = __xT("yzdoWwpNZq69jhZHvPAk6QzAXCnuhmdMLw7WpLn6");
            }
            $list.html(`<p style="text-align: center; opacity: 0.5; font-size: 12px; margin-top: 20px;">${msg}</p>`);
            filters.load([]);
            return;
        }
        const desktop = $list.closest('.zero-pc').length > 0;
        const rowsHtml = filteredList.map((item, idx) => {
            const { script, key, inA, inB } = item;
            const scriptId = script.id || script.scriptName;
            const scriptTitle = escapeHtml(script.scriptName || script.id || __xT("AnUllQJc9YjYv2"));
            const isDisabled = script.disabled === true;
            const boundA = bindingMapA.get(key) || [];
            const other = mapB.get(key), otherId = other?.id || other?.scriptName;
            const boundB = bindingMapB.get(otherId) || [];
            const side = inA ? 'A' : 'B';
            const toggle = '<button type="button" class="zc-toggle" data-enable data-side="' + side + '" aria-pressed="' + !isDisabled + __xT("egzwcbGRo0C_JM6wKik0yEN1KldyDWEPM2JBAjB13zfygM6Boix") + side + __xT("uwQ5MdrXSjr7sz") + scriptTitle + __xT("rA4O0LUANDCn6qhIrXbF7MYczbqyMlu-cPJ0s2") + side + __xT("-0vLq3dvW9SO88EzdWwxhK") + side + '<i></i></button>';
            function details() {
                let boundHtml = '';
                if (boundA.length > 0 || boundB.length > 0) {
                    let badgeA = boundA.length > 0 ? `${__xT("QIPuRueu1cfx-fplmeNnvByQHGpjCBBrW9Aumg5Pz8ZgcudSc92HKubGQ78s0VzdBkqhaOdyQeVZMh_8HPf2EAjxQ4K-rG2nQ5z3wfNmU7B_fNuyLCJZVo887GYgNN-4R6S5TRquUGGnfryKgMrCJm-Xk7cJjBZ6KazdP3zbTlh1uWP6FZKHyGgWa2LXwvUSpi_GQm_o2XwY-CV6seg-BlEzPN0wHzoS70ZacIwqbbLI4Aa2IxYf9g-_wzpVDWsuCySxYUo3BByLRKuAfpCdJNh1GvEGnJbGBza1CRqtOVDODWH_9gi11alOB63QgqBPfoL3oCDVYF7seSLldnZKtvYGFvqYMpwZlUDiPxnYCsgseV3wYjqr1zdEuPimepfc6cFSWO-FeDD8J6S90Fso83qjvjeclPKYVc161xgphoTaIBBOTwT1bWaPefr5OCQZNT_C6Wv0RDWOq9WYvxQ_EEAJWgue6Tl-l8fmqoGaF5HVXAoMkhMRoc54ipFAEnSVlYub94_wK-9WKuK03J7xYYLBt7fK-vXOVrq9uSB9qTSg8qTy1pw71-4nxvyrLnx0-gEqSPTwx8L-misRyHieLfafAGVHrB3i1fjKqIpXa5-vZ47yWp4WN2AJluEeH4gVAS0CQnPcPFk9Va05kaKk1y8oJwvM31BuQdu9J4LG45On_g3OWssFnHKaxZOT_4cxEilJeivRRnNmNZ1JjhP85ps66N6IfRwaRTGUrnVQLqf2rZFLivZdNM70")}${boundA.length}${__xT("ciGNuAbsfRwc8kgOEYJFOGWi")}${boundA.slice(0, 2).map(n => escapeHtml(n)).join(', ')}${boundA.length > 2 ? '...' : ''}
                        </span>
                    ` : '';
                    let badgeB = boundB.length > 0 ? `${__xT("AWF12TvSTsz4AsFDbn5tX-4i4MtrYhLmExO1r4qKbmSOdaH-qdIFQW7u0cbdUtY9Vb3b6UTldZmIDMMNo-OXsdWJGcXKQxCErZy6URPEnd9degYatmlFdSOX1NISac1THIE3FiKEc7WCT0S2oYwniXRMPgsixzYNPrVgIEjrweamimX6UX0zCcfP59xdyIpQgy--N0F96oy-bEGvbDCIWSCtXfuGcxCvp9iGve26ea01eAKnDel5r0dv7yBuAh9aQP-IDV9hf5STOPa9jfVwFpqVvqhMIEwnLLn3nxXT_wDnAY48ZtHGSR2Zy3osAVf00CEnLsIbTq96exSekDGJkSspun6bH9O6NbKhisWcemuACfSUwhig80TlIBEAQmjDMkJriYGC6eO9JpY7I-55UtdvUUCMaYZN9cKz62sHvNhjYyzdT-TKe44FG6J7z2OALwl0jKyEVc4bNejOAIICKXioKwvmEvLP6HdIty1CgoRTyTyTaaCM940jktastbnZ3CcBD8iI-o9E6BjfbwPeFxMFc_F5_SauxONRQtThhIih1Mn4SiNOMk8n-u9x8H0lyJhC9msbCpZv3FwEnEYCnezWTk3E4nlEhQ4EAyxQoxys0dVRwNn5lvjstISWyGctATV6H9ikDJVA16zOthIdWDfaUqah0X0tgnfykOzizDp_vAWJVE0egAsUce8wQnNuDvibzBAzEPC3jF4kNbwd47t0L3IsykTIggSTJrbq8AXDQnPb")}${boundB.length}${__xT("ciGNuAbsfNwc8kgOEYJFOGWi")}${boundB.slice(0, 2).map(n => escapeHtml(n)).join(', ')}${boundB.length > 2 ? '...' : ''}
                        </span>
                    ` : '';
                    boundHtml = `
                        <div style="margin-top: 4px; font-size: 11px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                            ${badgeA}
                            ${badgeB}
                        </div>
                    `;
                }
                else {
                    boundHtml = __xT("jhNVGYcUxciepoGgMV_4K-OwRV6Dr82AMq7BpSChhZ4riW0V-N0UOPMLgMtvwOYPcfSj9NvrmAHa-CLZ4qV_OOE00NbUv7S3c8TzFK756ddh2UjevTbMNWt9KomkPk3ZFZgMl6QtK8ACDkK8ZZDTmNUsrXLaiUqgJh0o7QWidqHpsI2BopsmQ4E12CyjaaMObRAqHMGrb6FoGHaNa17U0C9n-7Bt2SFCp7ks3OMk-ezlkyiazWlXnp2Z3jj65pCBywUUSk59bZxWFxB98zeD8PUw-0mIESxUimxMzloP7XBOVPZaPYpXfQ-aCJNsszCt6ziBE2bZzKJLnuOcXnaRuda9_wLx1gFVVDYNhHabU_-D-lUI3_oOXzbYS4x-RP8JkERILgy-LxPkOmaga9stiZmsQC8obyEuPcuIgLpQ7ByRNSrxcisn8J0uLO72MsMaOs7w_W_BwMKtCKKRVVhe4VP4vEsKjHTTEIjmU53zvWiuV8r5GOcPIMj65-aPV34Ameajp737XhjX5fZ_2YkaulH2hxBfr2W7wNfrvj2IOtkumYrIuShVDnL9WvzZL41jc4-G4LXtvl2");
                }
                let actionButtons = '';
                if (inA && inB) {
                    actionButtons += `<button class="zero-regex-bind-prompts-btn interactable" data-id="${escapeHtml(scriptId)}" data-preset="${escapeHtml(srcName)}${__xT("XePY-fwyOqfrgrf7DqN4U_-AvNoz8eLWGd0oxhAee1-DZQbz")}${escapeHtml(srcName)}${__xT("rT6R7P3syvnN6FGmlPvWG1oiRLmFrl6qymz5STJI-Lj0_vX6tf6U1wdpXVW2BOpwKxHUuUJiawe6EcO2K9rN7BNbpl2ZhFC-R8sf1I5631ZFo4WorRju9V9V93R-YVQY2gBKEWtFinVP6PajFSmdwij-CI-__AxQg-vF0K-Oyn64bVX5CO_Jo4HXvgjjahvGk1NKkvuirMbq9Th91MO3AAEBiLybD0RVl2SzMzndRRpaN7zHaIFkq5eKUdISxuQ5ZsFEy6Wp1ZwUdWtUrEvt05Ej6ZRA04rjnDqZtE4LzEL2qc5apMjQjofnXEcvczwPxqzG1hK8Mx2bjvu2WWY3ayTGaz4iyVT_5mJhwrnls3_9twmerr7uuIS3uFLQ5rlYBYIofJrcaaQQBr6Vp7yM9Tqs_TQUXOUu7T9sfGAoM7YXwDMKJy8XCxnK_fT3hRxHKlRc-NzHplVsuXop_DRg4ZxKBII9eS_7jhR0Be9murwhBUVYh-uSkyzdRFbg8XqK7xfRD_SYzVspFM7J_Nq8Q415WgPWidnXxGa7GdTpcmXTVblsMlt3oKA0MIrWrmQiCobIWS-Fvt1nXM2P43s_bmqNKXbve2h_uQ-r7-AQFHqOwerYZcAAuXhIyKnw7_HZo9WGbaQbUOrS_xxdi9Net2QX1gX-s5XSVucsK_UQEenjniXCRzQBbg7F6V_18op84qvGdQm3ZfOaitdsxeJKB9guAoX51fYf6j6j34TUBzJCc4sj9TZGGaZ-qGr")}`;
                    actionButtons += `<button class="zero-regex-bind-prompts-btn interactable" data-id="${escapeHtml(otherId)}" data-preset="${escapeHtml(tgtName)}${__xT("XePY-fwyOqfrgrf7DqN4U_-AvNoz8eLWGd0oxhAeec-DZQbz")}${escapeHtml(tgtName)}${__xT("29f5BFlibjFmM-eLPbmi9kUef9AbSZ9CpZOWbcob7derZnNOJbZj0Z6mae2CfaSBp2jIFy4jlrynXmEbcGnn-9DzPXXo_oJYXy38ZzFrFKOOKn13myLuFMomsj3_Pz09MBsUFqH6nCbNqQL7okzPtDO4jJ6QRt21O0-iF5ty741FsVmG6SocVNeu2DDd_c66iDNnq10tzOID3S34lSub2FO_2lmF68DXpRPs3faJVUMkE2Kac4kg9JcvnrW2ejH3mPcKhDxNzzWx23ZyBM_lR2Z4nv-e5VOo0aZ1oXI9fUGcup6zMdw2ar-xIP9o0GjNpm86od4UhkN4YTuCzPCUurTiKcT5R6mrxZ4-Dquz51v9KKEC0tYufZ3h7EqyHUbwhzv16spvuWwzSZGcdZz83aUS5NmcplNvK-VWXGtKZzG1rmk-mvThNJB9VyHijbiSlkq-55c2W3OzsltkHTeHTeveLUhyJLtz9nNjRetJEPK8q1B4Y2z4KMaVsKpwifq_C8kO0Dff6ccUOajGfBhANcjhPKO5l7vQCL2ag557j08O4WC8lYCw-PFZUy8OTWCvjIadRUkhMfEZbXlhVG-M5At9_mry3bIxoiNYX6iId-wNoFVHi1thfjsaHba-cV_qCFl5VKwYw5kmhFugQFc0XZyo9RIKXbW6THLPxnqf7SziDWqVVheItSQxu8QNwWNYrRJiEk-cK-wF3-X3CXYceJ1m-bXeX5psuO6pHFN6mtJYw0S48rj")}`;
                }
                else if (inA) {
                    actionButtons += `<button class="zero-regex-bind-prompts-btn interactable" data-id="${escapeHtml(scriptId)}" data-preset="${escapeHtml(srcName)}${__xT("GRgU8p_59pYZU2yg8vJd-Ncw6Cf0BRL7dMjAlMnSgx5t4Jqako5Uuclq1Q_BDU-2wrF-TM0p5EDLcbu4nbZh3ECvSXlmWqE4gAYWY63TVfbJf_vF_AUf4q5GZLmRgHYsrmZUj-csf-moEnBvKYl8CsnjzhvHHIeEW01p3WLGk4maBbUh4k4I4_7k-eQcMVoI5bMnXjiaUDcF2AFZeUJ7JqpRz6e48GoxqYFwHXVCGOJG3N--3kkv-6HgUVqJXCv_41Z9IdcbkYQ83MLm2D4ugbZjyiyXXzc06F8LHLI8WR5nAOlSqTY6egc_dHbk0Szwq15txt7NiT7JEFw5SRWn-XCOBa4ZKhux2WhK-0BX2dTmiQao778iBwxBs0qqfwnBVL9MYB3KtM3qLs5-eloFGO_ten3APH_hs6YYWFHIFNQQEpzGnldY-3zolxVS_yAxdIXhb8ILJuW4YRja0-ujFOHLrekk13z3GXbijI59cG7YUwvJt0g9Sv3IQLpCYREUstv1wE2HHmHQWxvvqb605MssciKerHBL5C6J20zHxa0xKlPOuI-2Q3nFmcZv-c7mi0uvYfxDd6NqHcd2k3kyqWy6KYKLFtqAbQk7eelXTAMupHEXbIki4eGd-ASNw-LRKe1xCA1NUstfenpTn-BpuaM2WTykax_qrhTtLB-W9Jpdm-GKRXL0Yq7d-b5NfZjvlyAizvpypNBmatnd68fEA5sV-4gJprYUfiHsRw1w0cGMmp1IF238Jj1dux_QPYm8wgaHd1DemWOTvWB18S478sZsQKWItp-jioagEd7svsv7Cg02yHSmDvNO76uP__Arb4T7l0")}`;
                    if (tgtName) {
                        actionButtons += `<button class="zero-regex-single-migrate-btn interactable" data-id="${escapeHtml(scriptId)}${__xT("Q10Eme3JRPc14tjq9y8bQBIyeKYHXIVuH8eBNv9LcDDeSeiucv-m4_nEnXr")}${escapeHtml(tgtName)})" style="background: rgba(255,255,255,0.06); border: none; border-radius: 4px; width: 28px; height: 28px; padding: 0; font-size: 12px; color: var(--SmartThemeBodyColor); cursor: pointer; display: flex; align-items: center; justify-content: center;"><i class="fa-solid fa-file-export"></i></button>`;
                    }
                }
                else if (inB) {
                    actionButtons += `<button class="zero-regex-bind-prompts-btn interactable" data-id="${escapeHtml(otherId)}" data-preset="${escapeHtml(tgtName)}${__xT("SUTMxNEyThjd7SkJNg94370pnON0OcVln33nsrlTVJ_Pr2VMAWViWuygS3vwF5Sc-khGmRQd03Avu-H3HZ1pT4NPYB81lqw-Gk6KW2auCMTT18Xp49Si-QgD7WqIT1CR8tCNf6V-lv4kRiCoh4GUoS6aRz_eq5R4ERSbn5MncPtomDBPBAl9MjX_aZ0uC-OTueQ4PbWNe8PEpqJtHpETYybP98WckuZab-fABZ4rf0hcynpojd0oUgD2aKFTwMd5shVMzHRbqkVERk36t584tZlBBCZcvR9I3bOQA3w_O0GpTB54bAoqDHw9daMETJG8KVTnO2OugTB24preOj6mSdlSuh6udWoY8lDc0n38CqSotzwfQyh6uNTlgmdKyyUo8igWOSCHL56yVnwCpcZfwcFLigiHd63pwoSqzW47FvTseyfCTviOnjQs_iY3U-mbHk25gqRY4ci9T3gqXzNfkGqNYpDUkksg8DJES0d3mbDcQ8jxfH26DBSGlHgoMbfGIE4g3HH5pS7mr12srGrDA5Wrv4_g7IL2LJgbIAaRiSFKzWqgcT5NihARoJ2YFL53wYuNtU4AjRZaSbCIm4eucFEWI7MJT-lohTlRjFFnjWYdpnbFlvdVW2DgXmLjL2nFbwMwMwuefysPPg81tz28X1k5gH4LDA4dYiS90MY5DVqGZXxw8sw6jHLyMJFOYIY7iTiil4Qo7vl-uSwuUTK6UqtqCWOysrkNXmgyEO-2Y-J7ciY608JUxEYkh0kG3ux9G91zkcyvG8JdglrAzwgdwVLZ0ZTywqTb83d9n6vyc4lQuhUf1SmkyJHHvekiDK")}`;
                    actionButtons += `<button class="zero-regex-single-import-btn interactable" data-id="${escapeHtml(scriptId)}${__xT("Q10Eme3JRPc14tjq9y8bQBIyeKYHXIVuH8eBNv9LcDDeSeiucv-14_nEnXr")}${escapeHtml(srcName)})" style="background: rgba(255,255,255,0.06); border: none; border-radius: 4px; width: 28px; height: 28px; padding: 0; font-size: 12px; color: var(--SmartThemeEmColor); cursor: pointer; display: flex; align-items: center; justify-content: center;"><i class="fa-solid fa-file-import"></i></button>`;
                }
                return { actionButtons, boundHtml };
            }
            item.details = details;
            if (desktop) {
                const status = inA && inB ? (['findRegex', 'replaceString', 'placement', 'promptOnly', 'markdownOnly'].some(k => JSON.stringify(script[k]) !== JSON.stringify(other[k])) ? __xT("IriTlQDmxWK0w0") : __xT("WuGCKv8_nqZ")) : inA ? __xT("mH9qokExYPb9T0") : __xT("mH9qokFxYPb9T0");
                const bound = inA ? boundA : boundB;
                return `<div class="zero-regex-row wb-rule" data-id="${escapeHtml(scriptId)}" data-index="${idx}">
                    <div class="zero-regex-row-header">
                        ${inA ? `${__xT("FBr9o1m6UtGZA6PrT-2sjIraGBRY3bPljArEIgHevv4TBVGFAY_BqipJ9Ic_zaWE8aXA6JwNaacFlFZKamJNWJZIvarGUTIhsRYFnZBETlP09iVcqwEM18w1boE7OilOextSkJUvBfONhyWsWS8RbV9z6U_8uqfCNM7bpuU0j-P_2K")}${scriptTitle}" value="${escapeHtml(scriptId)}" data-index="${idx}">` : '<span style="width:16px"></span>'}
                        <button type="button" class="z-test-rule" data-side="${inA ? 'A' : 'B'}${__xT("rA4O0LUANDCn6qhIrXbF7MYchfdcgI3Y8kT0s2")}${scriptTitle}"><b>${scriptTitle}</b><small>${status}${__xT("2Q55hRD7Pnfuzwb8")}${bound.length}${__xT("JAmn1pu5zSv5C7MBIkjLZAq7tX8sMRwRPHVH3ef4Yg_jUJGqFytxvPGAIkl9Uzk0iB6R-jx16pOm7L_QyuzoW_EZsVdiFq_wXHGm0hV_9XoVYgaK2GX_e2")}${toggle}
                        ${inA ? `${__xT("XX1hAlsxt4uWqxOh1vKsqDVbkvan9q6uMw8pulMcq5Gp4j7-cX0SolGpYaj2mkgCDPo4P6N82TwCpvaNMDUlGVZDe-9ROM-OyJT4GbVC-S-lniuxA8P6FiPoGggGMZCJK8TKvdYiYIOLIut-W_3quyuerr4rdoe67BE42zGnPo6FGirEpaCTdbowPWViuIMiYOEEtHFKideQoGkaWz7TMked8acsM2")}${escapeHtml(scriptId)}${__xT("f8oNinRhjsHvRdF55pSyXb4qI21fT66x")}` : `<button type="button" class="zero-regex-single-import-btn" data-id="${escapeHtml(scriptId)}${__xT("7RVZWyzIIMG_D7xHpHAq6zI_8ZKFwU0htcDc_su2")}`}${__xT("Z8RMFx2UWHLRX2PM6v7fckKsaGT39UrPyQP_T1p7tzRvOrnxCcILaCGlX4ArLa82i0lKOE5VpHawCdclf16QQwtLuy-twVRtTuDRM2JEqjLdPKF85_8GUXftSCb9toU9-pgYTW_GU8MgRn5zW4kdnVaRevkHerCE-j7KBhKLEwPByOKEvGpj02SXNPM64aCZiRqh-kruRZYXZGED_sm4kima2RcOAiEuWs2xlRYsU8VSvv3fw2voULcKQXFfMv649xWGoNaEIF-LZQDaxqEh5liTpjdwEk7kj7FA6ZgOSJeAFVb2uYwTu-TutHlzo6zjIgtTNzlW23fUl0JmpNNS8Ni0mWkPCpHMOYlBxbLUYKnmH6TymdjD-mbvnpNAxH1DoY_vffmzl2ellJhQWDAqRB8SLL0ZyP-hnmPWren5z4-wQ3iCcY1NBfFfAuukG6yzwkOehAnp5MGfyMnHVDtkvYtTgk3yybIU0XTuOF09tboALQL89-J1XtZpezbk6hJMdVzebWACkemqR-dX1D4nknkfiSwTONcr7adRcFr2sTYy9L3OWy3zGiJTO3HuHPsm8Rbrppv0Zy0BjKIahk3yOk8l")}`;
            }
            const desc = escapeHtml(String(script.description || script.findRegex || __xT("LSK_gUoq8w1")).slice(0, 94));
            const kind = inA && inB ? __xT("WXrFh2i7gxtdoJQw") : inA ? __xT("dygOliiT") : __xT("dygOliMT");
            return '<div class="zero-regex-row interactable" data-id="' + escapeHtml(scriptId) + '" data-index="' + idx + '">' +
                '<div class="zero-regex-row-header">' +
                (inA ? __xT("nX9fhMnhbQD7YL2QT9kY8rCx1MoETO86T6EyYuGJsJPqI67jxw9Gz87Go7dHBgHZYa0jmsuS1idzIM6XFwVaOx8Pwuc9zU8bgpNHkByXC2cOBj1PoqtZHnBgfC73DyEgdYZwl2g7hIRrCai1lMMp3VTiroL5TsSQqLeEXCC8pDQWT6WOOSxVPnQF2Mpr1mmk8Ttj2alWnG2XkEnF") + scriptTitle + '" data-index="' + idx + '" value="' + escapeHtml(scriptId) + '">' : '<span>.*</span>') +
                '<button class="wb-expand" type="button" aria-expanded="false"><b>' + scriptTitle +
                '</b><small>' + kind + __xT("3FDRl_lT") + desc + '</small></button>' + toggle + '</div>' +
                '<div class="zero-regex-row-body" style="display:none"></div></div>';
        });
        filters.paint(rowBlocks(rowsHtml, 78, 72), keep, selected);
        filters.load(filteredList);
        let openRow;
        $list.off('click.enableRule').on('click.enableRule', '[data-enable]', async function () {
            const work = lab?.querySelector('#pc-regex-work');
            if (work && !work.mayLeave())
                return;
            if (writing)
                return;
            const row = this.closest('.zero-regex-row');
            const key = row.dataset.id, name = this.dataset.side === 'A' ? srcName : tgtName;
            const enabled = this.getAttribute('aria-pressed') === 'true';
            this.disabled = true;
            try {
                await writeRules(pm, name, target => {
                    const matches = getPresetRegexScripts(target).filter(x => String(x.id || x.scriptName) === key);
                    if (matches.length !== 1 || (matches[0].disabled !== true) !== enabled ||
                        matches[0].scriptName !== filteredList[row.dataset.index].script.scriptName)
                        throw Error(__xT("6f_2addeYTlDVW_ngWDPadxdCEEVaxgON_0U6XZTne2ju2"));
                    matches[0].disabled = enabled;
                });
                if (!this.isConnected || $list[0].dataset.pair !== pair)
                    return;
                this.setAttribute('aria-pressed', String(!enabled));
                filters.changed(Number(row.dataset.index), !enabled);
                const labWork = lab?.querySelector('#pc-regex-work');
                if (desktop && labWork === work && work && row.classList.contains('pc-current')) {
                    work.stop();
                    work.remove();
                    row.querySelector('.z-test-rule').click();
                }
                if (desktop && !row.hidden && document.activeElement === document.body) {
                    this.disabled = false;
                    this.focus({ preventScroll: true });
                }
            }
            catch (e) {
                toastr.error(e.message);
            }
            finally {
                this.disabled = false;
            }
        });
        $list.off('click.row-header').on('click.row-header', '.zero-regex-row-header', function (e) {
            if ($(e.target).closest('.zero-regex-item-cb, button:not(.wb-expand)').length)
                return;
            const row = this.closest('.zero-regex-row');
            const restore = anchorRow(this);
            if (desktop && !e.target.closest('.wb-expand')) {
                row.querySelector('.z-test-rule')?.click();
                if (desktop)
                    return;
            }
            if (openRow) {
                openRow.querySelector('.wb-expand').setAttribute('aria-expanded', 'false');
                $(openRow).find('.zero-regex-row-body').hide();
                $(openRow).find('.zero-regex-chevron').css('transform', 'rotate(0deg)');
            }
            openRow = openRow === row ? null : row;
            if (openRow) {
                filters.invalidate();
                const body = openRow.querySelector('.zero-regex-row-body');
                if (!body.childElementCount) {
                    const { script, details, inA } = filteredList[Number(openRow.dataset.index)];
                    const { actionButtons, boundHtml } = details();
                    body.innerHTML = desktop ? '<div>' + escapeHtml(script.findRegex || '') + __xT("3FDGMklT") + escapeHtml(script.replaceString || __xT("UVbYfa0x")) +
                        '</div><div class="wb-rule-bind">' + actionButtons + '</div>' + boundHtml : '<div class="zc-ops"><button type="button" class="z-test-rule" data-side="' + (inA ? 'A' : 'B') + __xT("EboeF-k-vGbMSw0hwokqvOBNq-BZFrdZCwr") +
                        actionButtons + '</div>' + boundHtml + '<pre>' + escapeHtml(script.findRegex || __xT("UVbYfa0x")) + __xT("3FDGMklT") + escapeHtml(script.replaceString || __xT("UVbYfa0x")) + '</pre>';
                }
                openRow.querySelector('.wb-expand').setAttribute('aria-expanded', 'true');
                $(openRow).find('.zero-regex-row-body').show();
                $(openRow).find('.zero-regex-chevron').css('transform', 'rotate(90deg)');
            }
            restore();
        });
        $list.off('click.bind-prompts-btn').on('click.bind-prompts-btn', '.zero-regex-bind-prompts-btn', async function (e) {
            e.stopPropagation();
            const scriptId = String($(this).data('id'));
            const presetName = String($(this).data('preset') || srcName);
            const targetPresetObj = pm.getCompletionPresetByName(presetName);
            if (!targetPresetObj)
                return;
            const list = getPresetRegexScripts(targetPresetObj);
            const script = list.find(r => String(r.id || r.scriptName) === scriptId);
            if (script) {
                await showBindPromptToRegexModal(script, presetName, () => {
                    renderRegexList(true);
                });
            }
        });
        $list.off('click.testRule').on('click.testRule', '.z-test-rule', function () {
            const row = this.closest('.zero-regex-row');
            const work = lab?.querySelector('#pc-regex-work');
            const wide = inline();
            if (wide && work && row.classList.contains('pc-current'))
                return;
            if (work && !work.mayLeave())
                return;
            if (!wide)
                work?.remove();
            $list[0].querySelector('.pc-current')?.classList.remove('pc-current');
            row.classList.add('pc-current');
            const name = this.dataset.side === 'A' ? srcName : tgtName;
            const key = this.closest('.zero-regex-row').dataset.id;
            const find = preset => getPresetRegexScripts(preset).find(r => String(r.id || r.scriptName) === key);
            const source = pm.getCompletionPresetByName(name);
            const rule = structuredClone(find(source));
            if (!rule)
                return;
            testRule(rule, async (changes) => {
                const draft = structuredClone(pm.getCompletionPresetByName(name)), current = find(draft);
                if (!current || JSON.stringify(current) !== JSON.stringify(rule))
                    throw Error(__xT("0yDreOmKjpd-o-35tASj-pDQAvwRM0"));
                if (getPresetRegexScripts(draft).some(r => r !== current && r.scriptName === changes.scriptName))
                    throw Error(__xT("Vd-1OKmzN7urENS4I41"));
                if (!current.id && current.scriptName !== changes.scriptName)
                    for (const p of draft.prompts || []) {
                        if (Array.isArray(p.bound_regex_ids))
                            p.bound_regex_ids = p.bound_regex_ids.map(id => id === current.scriptName ? changes.scriptName : id);
                    }
                Object.assign(current, changes);
                await saveRules(pm, name, draft);
            }, wide ? lab : null, name, {
                bound: (source.prompts || []).filter(p => p.bound_regex_ids?.includes(key)).length,
                names: (source.prompts || []).filter(p => p.bound_regex_ids?.includes(key)).map(p => p.name || p.identifier),
                first: find(source) === getPresetRegexScripts(source)[0], last: find(source) === getPresetRegexScripts(source).at(-1),
                async act(op) {
                    const draft = structuredClone(pm.getCompletionPresetByName(name)), current = find(draft);
                    if (!current || JSON.stringify(current) !== JSON.stringify(rule))
                        throw Error(__xT("ZSLSQfdeL-SEC-lw1hm9SvVF"));
                    if (op === 'bind') {
                        await showBindPromptToRegexModal(current, name, () => renderRegexList(true));
                        return true;
                    }
                    const rules = getPresetRegexScripts(draft), i = rules.indexOf(current);
                    if (op === 'delete') {
                        if (!confirm(__xT("3-KptaTl") + rule.scriptName + __xT("oHGUAB2ZUabFtsr5Y-9WcJx1y66HOpzT")))
                            return false;
                        rules.splice(i, 1);
                        for (const p of draft.prompts || [])
                            if (Array.isArray(p.bound_regex_ids))
                                p.bound_regex_ids = p.bound_regex_ids.filter(x => String(x) !== key);
                    }
                    else {
                        const j = i + Number(op);
                        if (!rules[j])
                            return false;
                        [rules[i], rules[j]] = [rules[j], rules[i]];
                    }
                    await saveRules(pm, name, draft);
                    return true;
                }
            });
        });
        if (inline())
            $list[0].querySelector('.zero-regex-row:not([hidden]) .z-test-rule')?.click();
        $list.off('click.sendRule').on('click.sendRule', '.zero-regex-single-migrate-btn,.zero-regex-single-import-btn', function () {
            const reverse = this.classList.contains('zero-regex-single-import-btn');
            sendRules(reverse ? tgtName : srcName, reverse ? srcName : tgtName, [this.dataset.id]);
        });
    }
    catch (e) {
        console.error('[Zero] renderRegexList failed:', e);
        $list.html(__xT("7_MCV0K-fEdra2rENJ2ytpWokhAlsbFI2lNwbfVfff8dsSjLDauyOBt7SLgP_JJPX5rGRhoarEf_TJp3kaw9bguuT-DoikGfK2fFVjNcPnXqv1btieXe5YDSYt2IC7v4OjyPL5eMAj9_1lWs1_sMSDu5-iowVRhSDkXu_VUmr2YnEfZRu8QXpQ2SGnYdHFh1VA4ecn0mvlFgEh0iwLWKneRMkinjNewso-IJpsMNdLyoPwebJ5Sbedg-hH72EzM2DQODbeLGvdw5Xepg2ZdJIEuQonf6DDDGpz61eco8ftQYNVteuTKfDhiVk116yI03"));
        filters.load([]);
    }
}
export function initRegexTab() {
    if (!document.getElementById('zr-new'))
        $('#zero-regex-all').before(__xT("5_YmCL3coG4exXrgj1-LkejhqQqqvSvVsLwol_7VxyiANFxfvcRReTEt4PzmmEYT03Ws_R3SLzT6T-ff7jm9612pqac0fFxvTK6r8kFeEwibcc0ehoyazYpKw3rADLWFA7lfP5Gr37hH-hwOvsrSCPRlWV3DG3gjPu86fWESIFmnV8IjxkPdCcf7DSVCD2"));
    document.getElementById('zr-new').onclick = () => {
        const pm = SillyTavern.getContext().getPresetManager('openai'), name = $('#regex-preset-source').val();
        if (!name)
            return toastr.info(__xT("ujkeGRF5jvEyJls8AXJxN2"));
        const lab = document.getElementById('pc-regex-work');
        if (lab && !lab.mayLeave())
            return;
        testRule({ id: crypto.randomUUID(), scriptName: '', placement: [2], disabled: true, trimStrings: [], markdownOnly: true, promptOnly: false, runOnEdit: true, substituteRegex: 0, minDepth: null, maxDepth: null }, async (rule) => {
            const draft = structuredClone(pm.getCompletionPresetByName(name));
            draft.extensions ??= {};
            const rules = draft.extensions.regex_scripts ??= [];
            if (rules.some(r => r.scriptName === rule.scriptName))
                throw Error(__xT("Vd-1OKmzN7urENS4I41"));
            rules.push(rule);
            await saveRules(pm, name, draft);
        }, null, name);
    };
    $('#regex-preset-source').off('change').on('change', function () {
        renderRegexList();
    });
    $('#regex-preset-target').off('change').on('change', function () {
        renderRegexList();
    });
    $('#regex-swap-btn').off('click').on('click', function () {
        const $src = $('#regex-preset-source');
        const $tgt = $('#regex-preset-target');
        const valSrc = $src.val();
        const valTgt = $tgt.val();
        $src.val(valTgt);
        $tgt.val(valSrc);
        renderRegexList();
    });
    $('#regex-refresh-btn').off('click').on('click', function () {
        renderRegexList(true);
        toastr.success(__xT("uIlu0arrjOg6Vy4KP3z"));
    });
    $('#regex-filter-select').off('change').on('change', function () {
        _currentRegexFilter = $(this).val();
        renderRegexList();
    });
    $('#regex-select-all').off('click').on('click', function () {
        const $cbs = $('#regex-list .zero-regex-row:not([hidden]) .zero-regex-item-cb');
        const allChecked = $cbs.length === $cbs.filter(':checked').length;
        $cbs.prop('checked', !allChecked);
    });
    $('#regex-select-invert').off('click').on('click', function () {
        $('#regex-list .zero-regex-row:not([hidden]) .zero-regex-item-cb').each(function () {
            $(this).prop('checked', !$(this).is(':checked'));
        });
    });
    $('#regex-select-range').off('click').on('click', function () {
        const boxes = document.querySelectorAll('#regex-list .zero-regex-row:not([hidden]) .zero-regex-item-cb');
        let first = -1, last = -1;
        for (let i = 0; i < boxes.length; i++)
            if (boxes[i].checked) {
                if (first < 0)
                    first = i;
                last = i;
            }
        if (last <= first)
            return toastr.info(__xT("JT1enLVw7rXwqjFPZRk0ZZMMtoD8gTYQzjNNjdl8lB8bwHQFGY8UtB7v"));
        for (let i = first + 1; i < last; i++)
            boxes[i].checked = true;
    });
    $('#zero-regex-all,#regex-migrate-selected-btn').off('click').on('click', function () {
        const ids = this.id === 'zero-regex-all' ? null : $('#regex-list .zero-regex-row:not([hidden]) .zero-regex-item-cb:checked').map((_, el) => el.value).get();
        if (ids && !ids.length)
            return toastr.info(__xT("n1L_ygvvJiceziqHQE9Ah5w2nkkvyJmPUn0"));
        sendRules($('#regex-preset-source').val(), $('#regex-preset-target').val(), ids);
    });
}
