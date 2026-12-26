import { T as __xT } from "../textTable.js?v=1.1.20";
import { syncPresetFolderSelect } from "./preset-folders.js?v=1.1.20";
import { escapeHtml, getPresetRegexScripts, migrateBoundRegexes, showBindPromptToRegexModal } from "./utils.js?v=1.1.20";
import { anchorRow } from "../qr-snapshot/scroll-anchor.js?v=1.1.20";
import { rowBlocks } from "./row-blocks.js?v=1.1.20";
import { testRule } from "./regex-lab.js?v=1.1.20";
import { readView } from "./migration.js?v=1.1.20";
import { commitView } from "./pc-work.js?v=1.1.20";
let writing = false;
async function saveRules(pm, name, draft) {
    if (writing)
        throw Error(__xT("ujkyfAg4EvZCQDU9uPkFr0"));
    writing = true;
    try {
        const existing = pm.getCompletionPresetByName(name);
        const before = structuredClone(existing);
        const view = readView(pm, name);
        const previous = structuredClone(view.draft.target);
        view.draft.target.extensions ??= {};
        view.draft.target.extensions.regex_scripts = draft.extensions.regex_scripts;
        const original = new Map(before.prompts.map(p => [p.identifier, p.bound_regex_ids]));
        const edits = new Map(draft.prompts.filter(p => JSON.stringify(original.get(p.identifier)) !== JSON.stringify(p.bound_regex_ids)).map(p => [p.identifier, p.bound_regex_ids]));
        for (const p of view.draft.target.prompts)
            if (edits.has(p.identifier))
                p.bound_regex_ids = edits.get(p.identifier);
        await commitView(view, previous);
        await renderRegexList(true);
    }
    finally {
        writing = false;
    }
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
    const lab = document.getElementById('pc-regex-aside');
    const inline = () => !!lab && $list.closest('.zero-pc').width() >= 850;
    const last = lab?.querySelector('#pc-regex-work');
    if (lab) {
        last?.stop();
        lab.textContent = srcName ? __xT("VwYonCoahwEhuKo-Kz6m2z") : __xT("6KnWz7jYfXi8FYNCBhc");
    }
    if (!srcName) {
        $list.html(__xT("HsOg95iGguqV38aYdq0wFBrhr5jbXYt94tygYjk37C45Bsafcs35L9H2wYSlJMlfRz6_t0q-5Du7kMbFupacLm3C4HRewjFW36UqXvME7VOwwOZ_GUz7rx4gngsWL2LPakck0KOVa5OACat52rSCFHm4s6BHGtobyAgiJc17F4cLQEvtlQduUgAo_aQM3fDaiTmvDYEHzWO_QNnV37aIK5VJR_fAMAkkruXRCpva3n_1M_yCC60"));
        return;
    }
    try {
        const pm = SillyTavern.getContext().getPresetManager('openai');
        if (!pm)
            return;
        const srcPresetObj = pm.getCompletionPresetByName(srcName);
        if (!srcPresetObj) {
            $list.html(__xT("HsOg95iGguqV38aYdq0wFBrhr5jbXYt94tygYjk37C45Bsafcs35L9H2wYSlJMlfRz6_t0q-5Du7kMbFupacLm3C4HRewjFW36UqXvME7VOwwOZ_GUz7rx4gngsWL2LPakck0KOVa5OACat52rSCFHm4s6BHGtobyAgiJc17F4cLQEvtlQduUgAo_aQM3fDaiTmvDYEHzWO_QNnV37aIKe8T9voPiAkkruXRCpva3n_1M_yCC60"));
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
        $list.empty();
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
            return;
        }
        const desktop = $list.closest('.zero-pc').length > 0;
        const rowsHtml = filteredList.map((item, idx) => {
            const { script, key, inA, inB } = item;
            const scriptId = script.id || script.scriptName;
            const scriptTitle = escapeHtml(script.scriptName || script.id || __xT("AnUllQJc9YjYv2"));
            const findRegex = escapeHtml(script.findRegex || '');
            const replaceStr = escapeHtml(script.replaceString || '');
            const isDisabled = script.disabled === true;
            const boundA = bindingMapA.get(key) || [];
            const other = mapB.get(key), otherId = other?.id || other?.scriptName;
            const boundB = bindingMapB.get(otherId) || [];
            let categoryBadge = '';
            if (tgtName) {
                if (inA && !inB)
                    categoryBadge = __xT("AmbGbQpZtDWSeao4WTR_LJ7PEGbXCMP8K3cjIeWt9gyHXjDSXHN9Y-J2YEYeLQLePZk0ZAM3u1_cl6OaG-gHP3guMwljScW25s9FbnBYzoiola63ZfQ1-9nAWDx7oqvpnwBazA_i8E-lWmRI4QrdUP7CNZmP8KFLNfxuz-XKKjf_SPUAI-EQHi7IAXDAe2MJPnT72BcDuzgnikJksSmSwR_jaBSjloVBpivfJO3aHSnGAhNA1_v0QaHKOk2f-8xWhZeGYzAlbWOj5m7E4UgaOouChv6i_pPXTEwd7RGVaAB38Z2ofBhprQ38WfIMwEcuFOeQEyATGWOy846omXsNBH5KJ3LLCVKr2kd7F6JqOUIKUgza75P4Xh7EFqw-I4q1AhUm6BpAG4IKAclhbDz");
                else if (!inA && inB)
                    categoryBadge = __xT("Q29djDlaqBeH83V64hFzAG1UZu-9shZlo2-cf7W6VbujffEBRmOj2xvlblJE_ezDAW83gXJDF3OsMs3eQyF_-5S4WRAONsyl9qnuhxXLVI5YrbNL_vrFbcedubA09Pmwc1LUJddC9-NJFW2SGN2Nk6VGV2necI6w0REn6xUCb_zwjYGqytdax8AmdbVZuQDYaqi3UWpkoraSPft7lEqhSjqCZSvwsSsMtdm_xntDPkVQHML9ADGyCf-TbIoARxi0dnZLq0pTJ3oofT2CXcsIqKyI9r2-Uj7vkpnht91MnV3ZB1dTdyk8Rz3g4o-gGSfBHyIHTCiEOF7n-CifKsDd99vwvMC1P9L_0HydIIPcrBEqSnPJCIYyJErW4I_4K8NK2B6mr_Yo_Lc");
                else if (inA && inB)
                    categoryBadge = '<span style="font-size: 10px; color: var(--SmartThemeBodyColor); background: rgba(255,255,255,0.08); padding: 2px 6px; border-radius: 4px;">' + (['findRegex', 'replaceString', 'placement', 'disabled', 'promptOnly', 'markdownOnly'].some(k => JSON.stringify(script[k]) !== JSON.stringify(other[k])) ? __xT("6dVIXODmxWK0w0") : __xT("WuGCKv8_nqZ")) + '</span>';
            }
            let boundHtml = '';
            if (boundA.length > 0 || boundB.length > 0) {
                let badgeA = boundA.length > 0 ? `${__xT("XyXGIfuclxLLPHJSUCmI5zEo7nQdVlISRQpc21dGbOzh-KAEjxyQId3OpmGAybe7xBacxPXplEPPzA_k_WYzsBPdihuYca9zE85LQNvnE9fY_NjvbuoAjrN5amMS0JuNoKB6RQNPxE8Pd7i3-QuaWmpq9VinyedoLAPpa9q0HjX1NDfQR8CXRJ5EmSUGjsJDQideCG9V98iiafsqAs-R5swwAftqzoiVwNqD_L8vhxIgxcFOjmhxKnlGhLV6cuG21OKipr1BbZalTSeQ04m6C9OiTxQokKyLddLUx8TaLnBh-yA-uxiZe_Hyp3ZHpqokhL8AdFa5M5NtzGRrc6QXZmz4ANi2huvRmDGWe4gXXQRNpwXMlSyTAUTQ1aq7OkxwkxA0qj31n7azuYIPQbIH9lZqL8l5Sm9wfoJP1aa9Ie-SgqFx1Tvm-WUllJTz2wV6MHE9sZMbZ1IFHBQF0TMk78DeoMcDVt2Ho4z1AXrhEkZL1eMvTjUUwFoMZ38rqDZzLNeLmH7B1rXQdxOZTIJN3kALZyCgZzSKNIaY3P8lijmLDyWZrxY9NOeLzO_h8s2uZ7OOQviRNhkiZc1WJuttsxF-ItWL8UpoF3MnaBiOjJ0aZA5qemIqJZL_KGAhq3XGdKwCwK9rMV9XjaXVP9nq3mCiBOSLibJ_hDFKNLadX967JEs-WUmBMxMbWhcFM0ag_aRMPIUGiFerKxQDZ2ArHGSEaG6mGIVHQl3")}${boundA.length}${__xT("ciGNuAbsfRwc8kgOEYJFOGWi")}${boundA.slice(0, 2).map(n => escapeHtml(n)).join(', ')}${boundA.length > 2 ? '...' : ''}
                    </span>
                ` : '';
                let badgeB = boundB.length > 0 ? `${__xT("lK8TVOUPhBePEq3ckX_jxAsALDfTP2dmYRo6Qq-z3ZCLxc_uu_xwRb9dajb0Lq14recbzG3msIZXFGg6LODVmNXcy3I2uVFWvhbsDMr_1-jkhc_wpgtwh0mhTIJ9sTnjxmIhK1Zu_1SeOZx9fMRREcmQMOUMdZPnX-uq7Dl1DdJ1ZfuUFxVBiv8hTGB4AtacO5px186wSPkA5TT74pcn6xlex86eUM_G20AXN4QHeRM8aoSw4FuW5U1elhv0tN7Hck9xNbCOm0JFKEZhqsCASVEPuSUxNQIEC6gJdHQNW8s_6_ARjOtiUxxNFj56EOjOmBX2pAi9EZXPrljtzuIOLC8jdlK-3mD3ccgPQvvtlxIqlW98pm3BrkTzFoueIG3oP1u0jTuJRwdHmeOSyTWhqt6jelDN3lQ_Zk_4UdhWMmOwC-Ah0KBcPxtobkaDU2ylOA6vd0ELU1dbt1w_QgJKiOv4nOl7GvDp4U-I7sKI6bK84Q7s59krB_eyREwiym21kYq2yV2luVgyNhUmUHPzIN6wezNlXHf0NJBGPppWrq05M4D7PNtkFSefH8LeF7V_JaS2tpAUiSMTZN1WsVF8d4Yt3N3p_Nf8NKeigkIIYBUmQQkhVFKJJ7m-4DeRSABMD93AQqTP0OJBtL8V-yHKTJjH1e9cnhQMUNdEzR2WrEhssnEmpOmr9UW7UFvoJ_j3pXGKf5VeA8Drf9p1s8EGUApMop3")}${boundB.length}${__xT("ciGNuAbsfNwc8kgOEYJFOGWi")}${boundB.slice(0, 2).map(n => escapeHtml(n)).join(', ')}${boundB.length > 2 ? '...' : ''}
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
                boundHtml = __xT("egVtBxp_plXfMrYBBeNC5x1lG3VuKrfDZeSo2JiVhb_WpAXqfVMvLrHdfwwgeP2G7mENfq8XB4N9zvGFUrv6JGIIPf2FK8P4WSrmlj4emyxymyHDZlNnS2LpPkMA2-uqMXpaOn0tjM0bYVg71rKBInD--pjA6UJ8sawBi4sjrUj4ypqYEKGgmtqhm_C6w1Mttms97otRhuivK_qXTQJYgxIl0-E04HZa1DK_u0KVUeMRat7HYLpeJh8QbCbKBvIkxef-EHPbrI6yw82txbdgfVUCDQvcXuXivTyMChCKnBjLmjDYhulRVctJIb5vFVxEo5KxdPDcJ1n6YrPWMyxYopJDRF-zMElWYmkqWSb_3IoMD8nZl-NqCBo9ZPtV-IotwbPCiAu1Ey2PPJtwGOpAlxGV2BbsJnYw6rliEeO33GO847PYmxKAfFBZqamVJC6WdsPbLgNcxB9S-2xNKFUBpxHM8s97jwsbMDS0xXkYQ6JCz4vipdcxR4xwXxAYyeID_MiNBu0VbkdVE26ixAXf7SKu9pqGQ4W3");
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
            if (desktop) {
                const status = inA && inB ? (['findRegex', 'replaceString', 'placement', 'promptOnly', 'markdownOnly'].some(k => JSON.stringify(script[k]) !== JSON.stringify(other[k])) ? __xT("IriTlQDmxWK0w0") : __xT("WuGCKv8_nqZ")) : inA ? __xT("mH9qokExYPb9T0") : __xT("mH9qokFxYPb9T0");
                const bound = inA ? boundA : boundB;
                return `<div class="zero-regex-row wb-rule" data-id="${escapeHtml(scriptId)}" data-index="${idx}">
                    <div class="zero-regex-row-header">
                        ${inA ? `${__xT("FBr9o1m6UtGZA6PrT-2sjIraGBRY3bPljArEIgHevv4TBVGFAY_BqipJ9Ic_zaWE8aXA6JwNaacFlFZKamJNWJZIvarGUTIhsRYFnZBETlP09iVcqwEM18w1boE7OilOextSkJUvBfONhyWsWS8RbV9z6U_8uqfCNM7bpuU0j-P_2K")}${scriptTitle}" value="${escapeHtml(scriptId)}" data-index="${idx}">` : '<span style="width:16px"></span>'}
                        <button type="button" class="z-test-rule" data-side="${inA ? 'A' : 'B'}${__xT("rA4O0LUANDCn6qhIrXbF7MYchfdcgI3Y8kT0s2")}${scriptTitle}"><b>${scriptTitle}</b><small>${status}${__xT("2Q55hRD7Pnfuzwb8")}${bound.length}${__xT("JAmn1pu5zSv5C7MBIkjLZAq7tX8sMRwRPHVH3ef4Yg_jUJGqFytxvPGAIkl9Uzk0iB6R-jx16pOm7L_QyuzoW_EZsVdiFq_wXHGm0hV_9XoVYgaK2GX_e2")}${inA ? `<button type="button" data-enable aria-pressed="${!isDisabled}${__xT("sgO4ekhs6tCVdn1dHnbleiR1xCllK_o5XTrxog2iZbo7bK")}${isDisabled ? __xT("TNOn00") : __xT("9Rgn00")}</button>` : ''}
                        ${inA ? `${__xT("XX1hAlsxt4uWqxOh1vKsqDVbkvan9q6uMw8pulMcq5Gp4j7-cX0SolGpYaj2mkgCDPo4P6N82TwCpvaNMDUlGVZDe-9ROM-OyJT4GbVC-S-lniuxA8P6FiPoGggGMZCJK8TKvdYiYIOLIut-W_3quyuerr4rdoe67BE42zGnPo6FGirEpaCTdbowPWViuIMiYOEEtHFKideQoGkaWz7TMked8acsM2")}${escapeHtml(scriptId)}${__xT("f8oNinRhjsHvRdF55pSyXb4qI21fT66x")}` : `<button type="button" class="zero-regex-single-import-btn" data-id="${escapeHtml(scriptId)}${__xT("7RVZWyzIIMG_D7xHpHAq6zI_8ZKFwU0htcDc_su2")}`}${__xT("32UbTf6ToLHxjiIuT_TVTBwqUzYPwkcVGOAX_Q3-35ZUd8pnZb_7IGquAsyJ0poccu-ahNvoKqf3G4u1c2pJ2QDKcySvUSye0YBzeTlKErln8ZT3S2UJimQ3OzJZqu4jYU1OJQT0KqcZk1tgtgBhi-vlq8Ac4Dr9VOocgEn1ZVYGMDU-BBHFy1S5SO5I6DFYngtnagdmzmnsqpDVgrbnseM3rrJ8FdadK99QzEZAYjFgwFM2hm5LH4uiu8eK3DdN4PIP3-4hPwTPpJv_jfjaZXSRvni_4kaxscOGt1iTVK_CYkVzOecXM4N6UmmcaEQiWKSdyZjUmC5Po-DqB_ivYI0gt0CIY9ZL_cCPKrSkY22GrfUWQEZzb672NYTWsC1c22zK0UwKltHNpQ3JPZLZj6uzx5_R46Fxjk09Hc2OFlKN7JL8T_3JAycySGY0ehohXHJKjZ8xMEAycGAnsQzDB7eEyuS5mhl13LAq0y5kYInexORh7sjX5x0Ta73PvNnykzW1G8rrownoHX9SB6fbYZ3KR-135M0BLiwce4fLZrXaj1VwVaLDbICZNMF7KsaYmzouedwbonTmA9QcL7citjBJA-x")}${findRegex}${__xT("3FDGMklT")}${replaceStr || __xT("UVbYfa0x")}</div>
                        <div class="wb-rule-bind">${actionButtons}</div>${boundHtml}
                    </div>
                </div>`;
            }
            return `
                <div class="zero-regex-row interactable" data-id="${escapeHtml(scriptId)}" data-index="${idx}" style="
                    display: flex;
                    flex-direction: column;
                    padding: 10px 12px;
                    background: var(--SmartThemeChatTintColor, rgba(255,255,255,0.03));
                    border-radius: 8px;
                    border: none !important;
                    margin-bottom: 6px;
                    ${isDisabled ? 'opacity: 0.6;' : ''}
                ">
                    <!-- Header (Two-Line Layout for narrow screens) -->
                    <div class="zero-regex-row-header" style="display: flex; flex-direction: column; gap: 6px; width: 100%; cursor: pointer; user-select: none;">
                        <!-- Line 1: Checkbox & Title & Chevron -->
                        <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%;">
                            <div style="display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0;">
                                <input type="checkbox" class="zero-regex-item-cb interactable" data-index="${idx}" value="${escapeHtml(scriptId)}" style="cursor: pointer; flex-shrink: 0;" />
                                <span style="font-weight: bold; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; color: var(--SmartThemeBodyColor);">${scriptTitle}</span>
                            </div>
                            <i class="fa-solid fa-chevron-right zero-regex-chevron" style="font-size: 12px; color: var(--SmartThemeBodyColor); opacity: 0.6; transition: transform 0.15s; flex-shrink: 0;"></i>
                        </div>

                        <!-- Line 2: Badges & Bindings (Left) & Action Buttons (Right) -->
                        <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%;">
                            <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap; min-width: 0; flex: 1;">
                                ${categoryBadge}
                                ${isDisabled ? __xT("rlYYJJbbkJZ0HMJ30qT04A-YSga9gWV0g_dc9Rq3le7Hv1DfNicnWVPgomOIjKtFsjbgLMlm5Ge2th2QUyxv6D-vBGtEIjtjcgnD9exUocXQbPA89ej22Mtm-K41mLrMh6kBqu69j7rcyz28A8qzngfI4GlHF0AoRQOxETaUg45M430KmzOvmCQPg3h0w0iypB6cCu8gNOS67CndHEAlr4W7mlNbCPeqVqTkMOlubbc7rLw1zKUYjJfmqnVyruHFGDvAKhSvly6CgemCs7IpcvhqgSU7hAwG69TqEW18EK4y8R6f0uEhwtRIOIiUDm7fOcDySmlxA0JUiAFiENv3HINM0uJTtzAX6XMShYY65VmK57bM9S1QS5cwRZDKQZnUyoq0qIeDLmjfc0jDrUJVpvitcdUufVWgWByM1cD0S3-adlFH") : ''}
                                ${boundHtml}
                            </div>
                            <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
                                <button class="z-test-rule z-desktop z-btn" data-side="${inA ? 'A' : 'B'}${__xT("qibz2L9ywL7SG_Sd9x_GI_O77EhGhkur_fjbepNI-SMCKXef8DNN81rAZW5cHI7zHhHnROFLYVAh3FgZe1pFCt1GEW7jahR4VmUZMuFSj-FZtjw1bbxhm1MLuT0")}${actionButtons}
                            </div>
                        </div>
                    </div>

                    <!-- Body (Collapsed, Pattern & Replace ONLY) -->
                    <div class="zero-regex-row-body" style="display: none; flex-direction: column; gap: 6px; margin-top: 8px; padding-top: 8px; border-top: 1px dashed rgba(255,255,255,0.08); width: 100%; max-height: 250px !important; overflow-y: auto !important; box-sizing: border-box !important;">
                        <div style="font-size: 11px; font-family: monospace; opacity: 0.8; word-break: break-all; background: rgba(0,0,0,0.2); padding: 6px 10px; border-radius: 6px; color: var(--SmartThemeBodyColor);">
                            <span style="opacity: 0.6; color: var(--SmartThemeEmColor);">Pattern:</span> ${findRegex || __xT("NFxYfp-T")}
                        </div>
                        ${replaceStr ? `
                            <div style="font-size: 11px; font-family: monospace; opacity: 0.8; word-break: break-all; background: rgba(0,0,0,0.15); padding: 6px 10px; border-radius: 6px; color: var(--SmartThemeBodyColor);">
                                <span style="opacity: 0.6; color: var(--SmartThemeEmColor);">Replace:</span> ${replaceStr}
                            </div>
                        ` : ''}
                    </div>
                </div>
            `;
        });
        $list.html(rowBlocks(rowsHtml, 78));
        let openRow;
        $list.off('click.enableRule').on('click.enableRule', '[data-enable]', async function () {
            const work = lab?.querySelector('#pc-regex-work');
            if (work && !work.mayLeave())
                return;
            const key = this.closest('.wb-rule').dataset.id;
            const draft = structuredClone(pm.getCompletionPresetByName(srcName));
            const r = getPresetRegexScripts(draft).find(x => String(x.id || x.scriptName) === key);
            if (!r)
                return;
            r.disabled = !r.disabled;
            try {
                await saveRules(pm, srcName, draft);
            }
            catch (e) {
                toastr.error(e.message);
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
                $(openRow).find('.zero-regex-row-body').hide();
                $(openRow).find('.zero-regex-chevron').css('transform', 'rotate(0deg)');
            }
            openRow = openRow === row ? null : row;
            if (openRow) {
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
            $list[0].querySelector('.z-test-rule')?.click();
        $list.off('click.sendRule').on('click.sendRule', '.zero-regex-single-migrate-btn,.zero-regex-single-import-btn', function () {
            const reverse = this.classList.contains('zero-regex-single-import-btn');
            sendRules(reverse ? tgtName : srcName, reverse ? srcName : tgtName, [this.dataset.id]);
        });
    }
    catch (e) {
        console.error('[Zero] renderRegexList failed:', e);
        $list.html(__xT("7_MCV0K-fEdra2rENJ2ytpWokhAlsbFI2lNwbfVfff8dsSjLDauyOBt7SLgP_JJPX5rGRhoarEf_TJp3kaw9bguuT-DoikGfK2fFVjNcPnXqv1btieXe5YDSYt2IC7v4OjyPL5eMAj9_1lWs1_sMSDu5-iowVRhSDkXu_VUmr2YnEfZRu8QXpQ2SGnYdHFh1VA4ecn0mvlFgEh0iwLWKneRMkinjNewso-IJpsMNdLyoPwebJ5Sbedg-hH72EzM2DQODbeLGvdw5Xepg2ZdJIEuQonf6DDDGpz61eco8ftQYNVteuTKfDhiVk116yI03"));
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
        const $cbs = $('#regex-list .zero-regex-item-cb');
        const allChecked = $cbs.length === $cbs.filter(':checked').length;
        $cbs.prop('checked', !allChecked);
    });
    $('#regex-select-invert').off('click').on('click', function () {
        $('#regex-list .zero-regex-item-cb').each(function () {
            $(this).prop('checked', !$(this).is(':checked'));
        });
    });
    $('#regex-select-range').off('click').on('click', function () {
        const $checked = $('#regex-list .zero-regex-item-cb:checked');
        if ($checked.length < 2) {
            toastr.info(__xT("JT1enLVw7rXwqjFPZRk0ZZMMtoD8gTYQzjNNjdl8lB8bwHQFGY8UtB7v"));
            return;
        }
        const boxes = Array.from(document.querySelectorAll('#regex-list .zero-regex-item-cb'));
        const indexes = $checked.map(function () { return boxes.indexOf(this); }).get();
        const start = Math.min(...indexes);
        const end = Math.max(...indexes);
        for (let i = start; i <= end; i++) {
            $('#regex-list .zero-regex-item-cb').eq(i).prop('checked', true);
        }
    });
    $('#zero-regex-all,#regex-migrate-selected-btn').off('click').on('click', function () {
        const ids = this.id === 'zero-regex-all' ? null : $('#regex-list .zero-regex-item-cb:checked').map((_, el) => el.value).get();
        if (ids && !ids.length)
            return toastr.info(__xT("n1L_ygvvJiceziqHQE9Ah5w2nkkvyJmPUn0"));
        sendRules($('#regex-preset-source').val(), $('#regex-preset-target').val(), ids);
    });
}
