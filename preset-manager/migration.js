import { T as __xT } from "../textTable.js?v=1.1.28";
import { PresetManager, GroupManager, StitchOrigins, HistoryManager } from "../qr-snapshot/state.js?v=1.1.28";
import { overlayParent } from "./layers.js?v=1.1.28";
import { touchLayout } from "./touch-picker.js?v=1.1.28";
import { createPickers } from "./migration-picker.js?v=1.1.28";
import { prepareTarget } from "./stitch-data.js?v=1.1.28";
import { rememberPreset, forgetPreset } from "./baseline.js?v=1.1.28";
import { viewOf, scanMigration, buildCopy } from "./migration-data.js?v=1.1.28";
import { escapeHtml, refreshNativePresetManager } from "./utils.js?v=1.1.28";
const h = x => escapeHtml(String(x ?? ''));
const namesOf = pm => {
    const { preset_names } = pm.getPresetList();
    return Array.isArray(preset_names) ? preset_names.slice() : Object.keys(preset_names);
};
export function readView(pm, name) {
    const saved = name && pm.getCompletionPresetByName(name);
    if (!saved)
        throw Error(__xT("-XLeRnDEo3ucZ0"));
    const manager = pm.getSelectedPresetName() === name ? PresetManager.getPromptManager() : null;
    const shared = GroupManager._readSharedPreset(name, true)?.payload;
    return { ...viewOf(name, prepareTarget(saved, manager, shared), structuredClone(GroupManager.get(name))), shared: !!shared };
}
const fingerprint = v => JSON.stringify([v.draft.target, v.groups, v.shared]);
async function publish(pm, source, target, plans) {
    const { preset, groups, records } = buildCopy(source, target, plans, target.shared);
    const origin = { ...StitchOrigins.get(target.name), ...records };
    const stem = Array.from(target.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')).slice(0, 40).join('');
    const taken = new Set(namesOf(pm).map(n => n.toLowerCase()));
    const label = (stem.trim() || __xT("Z_bLOz")) + ' - Zero';
    let name = label;
    for (let i = 2; taken.has(name.toLowerCase()); i++)
        name = label + ' ' + i;
    let stamp;
    const indexCopy = () => {
        const { presets, preset_names } = pm.getPresetList();
        const idx = presets.push(structuredClone(preset)) - 1;
        if (pm.isKeyedApi())
            preset_names.push(name);
        else
            preset_names[name] = idx;
        $(pm.select).append(new Option(name, pm.isKeyedApi() ? name : idx));
    };
    const toggle = async (add) => {
        if (add) {
            if (namesOf(pm).some(n => n.toLowerCase() === name.toLowerCase()))
                throw Error(__xT("gPYPHrxPrzvrE_kXIDh"));
            await pm.savePreset(name, structuredClone(preset), { skipUpdate: true });
            indexCopy();
            rememberPreset(name, preset);
            if (!target.shared)
                StitchOrigins.copyGroups(name, groups);
            StitchOrigins.write(name, structuredClone(origin));
            stamp = fingerprint(readView(pm, name));
        }
        else {
            if (!namesOf(pm).includes(name) || pm.getSelectedPresetName() === name ||
                stamp !== fingerprint(readView(pm, name)))
                throw Error(__xT("dv46oI42tr6BICOWQIOfP4nx9-E62mAAkxYE7tv0Y9vnR_oHKv0KWkcG"));
            if (!confirm(`${__xT("7F9poNfycJNeajot5UpvWK")}${name}${__xT("Y7r_JCur7nJJGCDO")}`))
                throw Error(__xT("tch1NVMpqDarY2"));
            try {
                if (!await pm.deletePreset(name))
                    throw Error(__xT("yT-b3RCz0Xv-oV_w"));
            }
            catch (err) {
                if (!namesOf(pm).includes(name))
                    indexCopy();
                throw err;
            }
            StitchOrigins.copyGroups(name, null);
            StitchOrigins.write(name, null);
            forgetPreset(name);
        }
        refreshNativePresetManager(pm);
        try {
            const main = await import("./main.js?v=1.1.28");
            main.invalidatePresetsCache();
            const view = document.getElementById('zero-preset-manager-panel')?.overview;
            if (view?.page?.tab === 'stitch')
                view.select('dest', add ? name : target.name);
            main.refreshActiveTab();
        }
        catch {
            toastr.warning(__xT("6IwD_oUm7viByyk_16R7wwoZucyltnxyH5Mvobpvrb0"));
        }
    };
    await toggle(true);
    HistoryManager.recordCopy(toggle);
    return name;
}
export function openMigration(preferred) {
    if (document.getElementById('zero-upgrade'))
        return;
    const pm = SillyTavern.getContext().getPresetManager('openai');
    const names = namesOf(pm);
    const modal = document.createElement('div');
    modal.id = 'zero-upgrade';
    modal.className = 'zero-pc-overlay';
    modal.innerHTML = __xT("hfYQ0-lX61ZUBTMV9yXDq2AuE8uyJU-lmzih8L3LIgBe8nbxPxE5it_9Dpg7afUT1dsxo5b_cQID0m4kt8_03XoKFIgJIHr-njq3eekdnY030QfBiqVboZPdD9q5Cfa-0xYlGembUaKJFQ6jBmkG1h3eaKob3mQQhlGngjaelzTB2oLomFW-yLOBAAyijKL1NbjAvT3rSgj6Mtttv0akqpkhk7A4jrRiamvRU_Ihh3EDgyk_dts4M3Uy5TiksSGDRGWyUNQ3tx5djXuQAeSYkcUkwgl8bbOElO4rYMNF3KGebDOt-XOOJN9VfLyeFvtaIuEoRWq_5rvm3aehr_if1tReeM0N6c2WxNi5gamjR0Hn7Zo-S16a_d3H4_cYuFgGTEN_ZeIDHaKVsMe6iW_8xNa1ZVEwbGWo3xIoj9Igkid32z28lyTd5D7xIkuHuNJjMFeO4luqlqS_OuaUp0CRFgTKC5zFzx3sIkZmhF17NFo46wAiPCaLCukaBQNsEQmtZzV4xiGYmzJBpuOkZAaDFmiKCFj6uR48AiyAZmxTsIWyr4P1GwCtQ0pTPY548OsdU6tH8iyJeGIZtrN80t9CoAawxYSYHCtAph7MZzMNxk1uqxYxA7pzonUbUCzy28aZ2NS6iAjSu7-2Mm5Rghxli_j8vgnEjFuMY980JqeQ6yjaf1eBNk9myPEhZ_YolWGOLxmEXAAG4kQlRh831AxeBqj84gzRf9Lpu42SBaOKGgkmQzbJtMsKx9tj-89HVpQO4ocdGMKK3QHI6jqKFPaP2pIwZrrc46mmkPNUZbGVhiIRARv2x5Odw4RZSdRk9xOHQ3UpX4--9LF_SnaKuozMf3WB27Eil7UecyNkLp0Zt2UYeFKJcbZe8QWlkzvlH0eSLIgBo73HVl0zksZm1bgot2x9YooHtOpdpZG1LwIv0usZiNdtzUpHuSEnlhRorCmMhKribJ-5WLLk3gcFuvQdon1fOMRjPyQMHtbHddV07leC5sDe109fEvTBM5f2jlqwewWiDBOF4IaNgxyNGE1gmWplE22SyusfxORtRJkCQNjH8Vn1Ndb7wFYaJqfp2hwER7-2iR0yV0cbDT0RtzuJVuMN4syA4qPwodjZYjCWf_oVJt8Ioku7uLDL_QyQJldxTjy9lX3azYfauQRfgZ2c-OcHyuXPuJkNO-qcl83wEzSTt8hUrtHZRt0F4VhN4KD7OTb7Ct5eU7w9VQvwy4B_LEckYGkxGCt0pPG1l3xXKH0NAr7a3gd7Fm7OU6Q0ddE6Hsq_HJsWRlY1dkZsezw2V5vwWvo8R6Qpf7Itm7xAnpD5JveXV1WFIKCyyxIsYsoHx7m81GI-Y069yvZpcNyxiOcXsBPFTXiEGFXx45p8BG9l3acnR1NATcDEWvl7CkfRgdkYufyvMyUHRSYppweBcmSmRC8R-rMZpMdUMmSUQpByTdUwl0-YrFqutDcQqeULmR1nRyRgCYh5vuHcRp_FVsL49wkUMTpKBNoqbqN8MA9Lc3PriE4Qlo76c1jtYB5P-OS9Go5f-tovJKjGCsi7e0CjrNFul-JwBkerV5KMt9L-2VRUYRch1Oz2CYWI4e4VjfhfCjCfiPxYVfXd3jXqKRsbTjOHgsmhNpQMX4wqG60XvcbG9bnUlCk4Ko2RpS_ESqABw6Jl6MsdDpCN5g0F3pTnsrGe1d0FhJbCv3U8xgnxIqqS3GEIwjJkLsOlozrI9BAPCj7w3OaKUZXF0UjxtdLFR4SIIFR0LEEZoR6nt2VfcbhWHDkcXBL51Qu4CWur5cDWhiWxMA-rlfgaLUtsN9jJd1weR-IPNaflC7P7DVPMCGTMcWiA8Q4DOPYisvKatyyC3OgVhy0Slz_B8srS5VG6SyRDeMmJVTWZpoCXZ2eQUlQccngC36oLX5eAuCc0ZpihbkyNMHTtPjm1r7qI9teKM5qdMYmp_Cgrdrdg3O2e4c_xtnO65tjyBDAvhkV9BhYnj7m_Gt5WLZGa0Lsmbvpg5lR9GoXknWvgVQMLh6iUpEp1-rxBnPv47GqyrPW04ECi-NZppTQLTNXZTDNbJEO9Dmpmi_i5vTDAfb5hJ4Ap8bSrIq4xUnO9fPXBeiwCSGHOCdZIpVj_QvqEGbwqPyDNBMgDHg_FzlEAyeOd0q4AnKLu9AyatnW-FEnC1Z_CqRpD2BxjRFlubKWqUDCRttn544QGwC6c7OpBZbaGJmWivTBJmiI28wJKBJNeMB7hWmu8KilAm2PoO2XGWHRTM1Q-RMyVQcvlSMETNMRPrp_Et471tBopSYBJFJiOPUR8Pn0a5PEb2myGk4WaQ-XeU5WlO0PHWze-1xPNGNfzOFF-DS0_wxvsXe-m58TpK09Wk7DydKWxNZtxCL84fn4Yle3ujMxshAB8aRiSC_VCMz1tGsU2mc-jE3RiADUDBzLjag3UfIJu-UyjctEnsMmtixa7KfvMudOYiOyoqG45U08jjSskX5kYzsfASg5tt4e1N8JA6SSnY26f7KJWtq2th2BSGtx8rDCum-uo7t-plRWX9i1OX2askCAdvFjb2XULwUXtUlpRXZs7tfSneBjpP2RXiygFXfqLp6Bs45Ae6ur5RzvyeFex4FLpzHACpzjIa-9bthOb_zXSs0M2_apmHjEnkbZlsI83EQ2PuiWLl8IDUKjUhHyT7rroow89bARSstiN15GGWS-1Y9wlwZOyBFa_Hr9HHBcP9MencaM9Plud6L_N2dC9sEeL-DfujVJ6cVYgpZ-TZTQ6efatPbnZ4NyqswrvzNDfQS9aEP26S357BJ8UXliXXIn8UtuWAZ4LSyw6WMAMFRcgvxxKo-g2biXnvV7Si-YbB1zj6z_gF0JF7P2Z0phU8A3_Kbrtmy9x1OYVfYUHu7uSKoAp3cMeCcDonYu9B3x3jrVB6HJZ2wAoFa3TXMS9DByezcxYPhEwZ5rhC9UPHzSzge3mFLFjfGDhTtoLKr9KQnu01-IzeW1aBXdJZnpn1wVlWZ4JGMmfPv94A9T7uBhoXKnJdJpUxVZr-YGzHf7_1jURBMzVFgvPsx44LTASZDhZL6fZ-eDYsVxjxxm73g-0TPfOZo1so2EaH1MG1DdnYYoXoYuZKYIFaUmA5iANZyNXi-n2Aibgk7efXCwX_NcPNy2gbVYHkVDr20KyhVKb6PrgqdwB8mvBhpqMovDVkcMA6sDBlONjj_XcN5Sk0a0XrsiPzLLzGJ2YxNMz8dUVMpgjOm7F8AhG0SIKav5YcrOWswIniBFBT7wN74uYw6ahr8DFCmGlrVhXoNaIUdJwirumdyHqMhTN1LHeTWosHEpmfin3Mz6Zn0mala0P2_BQb2Bb24NvqwMrETOaFPaXs1yExspLlGa1IBhiml-n3RAsX08k9Ms3zsfICH55D4nvRlfsdKwD9e0bZpTsA11TNEx28uXH95setktDxE7c6bVdvKmNkxd6yEZZLHZ_GvcHY6_s2zq6Gtw26ltKhuaAlrC--NEz7rAue86xey2eeLjlwn19GP6pSjUzPEEm2FIggfjZ3zuE1728xUljICM-fNmEkQxhFgK61FtyoobPw_nqKxPSfdLRmk9XVACn7zNQkFO4VcYDhuB28J8M8HUOrPilKNJgHVo9UJk5kBeUgktD-ePMkoJPoz2rSqFh03flroDo3n9MLRNxnd2WJnuebgyr9cWkjb_KWenkCm3xT1pMOBXWEv-Jkc6YAiBCGpIyE4UyZFayc2R_0CLC-Z5fJNssiWWvnqVhCT3IecCIrWneAWHZbwMCcxb_m7whm1HOGOSVUCaSCjslICkbHbDOgvhauDn_vEeDNYU__uW8YUHgpq5TnAY28Hqy8SirVlP1pCCjUuZRz1BzBG3x22UPpqR7NcDSMxwcbribKSGKs7HxzwWb_RlMP6cwHkunvVVGJZnu9hVm32ObCwYXriIelGChhk-JXYYrgR-aX2UVtKI7HQUbHEDpYjJBMiRa7QwQAHAZwZwPyV7vvkUPPm36GRglLEB2cC3zgicWh_33EnbYOy0743bZ9H_87uwBRoyIgUIPiXpdH1xxp6W2cU7JF4Fvuql_L-1fPovaTr34oUbmBHATHH5d1pgvky3EuvuX3dEDuySDnjFgRhrNFS1dH7Wa2O2wiivu4nzqO6ml3THFZioFYWAaqV6V-rfku24ySWkxUhaKo84jfNwx_uesoPk58XwKccmONIOwHi1HuzcPIIOlfFillQFK7ucXYlh3_LmkpzAzXXER81K5E0NtfJcdzeOUAHsdx7n51VdRbRojAjU6PO3aweahvkNdPgwz-Sgi8d-uVb-AlhdtQipvNsXq71Qa4-BXpQf1lezsrRnsMB8aU5T5fz14W489DB-WdErCzUGS7oSbS7z-1urMPLdV0OPjQ5VijGaC0KXthO8NlqXaqi3ZmOoDR5PFNjB2J1Pi6T90BkwN8k5p9vCUz3230UudITmmFMKWGqAj7-WTXqkyxFfoX5mUASpNQp6YXuPFBzSUn5u-P6pArV4jDwZPgw3nOeBiwO2-Ov_ZIewB5nxQ24mZA-pvN1H8gvcolNTuCW9bwTu4ydpOKsrZMFH4RnPJRv-OV_WyzhD2r3YXexMpuYfuHkNZ6pbgI-tMs6a8ZgADrCAqxhtgd0xv7UGDOwcq2URRRzoXcv6XfCY1TCCd28qC09MuiEEuxmzWzoJtEEoIENdt-N1X9NmwElZblQhOgbML-OID3H6xYOIgHAfTo3lAdS9MgWr4-OqT_PHDA8sXmGbjoVZdtkM7z4SOEl8SPJC__mEfGkLkNQzW7LRjWae-dC1-O4KWjuIVMtOy2DdLnvHsv6nASz70jxOEmCIkALje3-w6K-TzEDfhfblSQLyZFvwXRlu4xjB_b-9tQjZbVakF4_uuqVENmA2b8RfjzRz");
    const pickers = createPickers(modal);
    const find = s => modal.querySelector(s);
    const old = find('#zu-old'), base = find('#zu-base'), dest = find('#zu-new'), save = find('#zu-save'), queue = find('.z-queue'), detail = find('.z-details'), status = find('[role=status]'), add = find('#zu-add');
    for (const sel of [old, base, dest]) {
        sel.add(new Option(sel === base ? __xT("IHWi31L-ABBI22") : __xT("-DE3DHvPyhr"), ''));
        names.forEach(name => sel.add(new Option(name, name)));
    }
    old.value = preferred || $('#stitch-preset-target').val() || pm.getSelectedPresetName();
    const manual = new Set();
    let source, target, plans = [], current, editing = false, changed = false, busy = false, scanning = false, ticket = 0;
    const summary = find('#zu-baseline'), filters = find('#zu-filters'), pager = find('#zu-pager'), buttons = find('#zu-list');
    const categories = [__xT("vNFnf2"), __xT("vSDT_5V2vV2"), __xT("__dQK5V2vV2"), __xT("__dQKYQqGq3"), __xT("T6__N5O3dJB"), __xT("yNAiZB4NjVc"), __xT("ySV5f2"), __xT("HebmfPkr")];
    const category = p => p.status === __xT("ZFaR-z") ? __xT("T6__N5O3dJB") : p.kind;
    const matches = (p, k) => k === __xT("vNFnf2") || (k === __xT("HebmfPkr") ? !p.ready : k === __xT("yNAiZB4NjVc") ? [__xT("yNAiZB4NjVc"), __xT("HeSNn5s1")].includes(p.status) : category(p) === k);
    const size = 32;
    let page = 0, filter = __xT("vNFnf2"), visible = [], drawn = null;
    const bulk = find('.zu-bulk'), selected = new Set(), undo = find('#zu-undo'), search = find('#zu-search'), pair = find('#zu-pair'), review = find('#zu-review'), final = find('.zu-final'), shade = find('.zu-shade');
    const action = name => find('[data-bulk="' + name + '"]');
    const history = [], onPage = () => visible.slice(page * size, (page + 1) * size);
    let multi = false, lastPick = null, phone = touchLayout(), sheet = false, syncDetail;
    const renderCache = new WeakMap();
    const describe = p => !p.ready ? p.status === __xT("ZFaR-z") ? __xT("ZFaR-z") : __xT("HebmfPkr") : p.mode === 'replace' ? __xT("nSBkpK") : p.mode === 'skip' ? __xT("cYu28K") : __xT("zJcoV0");
    const snapshot = p => ({ mode: p.mode, ready: p.ready, groupId: p.groupId, anchor: p.anchor, approved: p.approved });
    function record(rows, change) {
        const diff = [];
        for (const p of rows) {
            const before = snapshot(p);
            change(p);
            if (Object.keys(before).some(k => p[k] !== before[k]))
                diff.push([p, before]);
        }
        if (!diff.length)
            return;
        history.push(diff);
        if (history.length > 64)
            history.shift();
        changed = true;
    }
    function selectionCount() {
        const here = onPage(), disabled = !selected.size;
        const setText = (el, text) => { if (el.textContent !== text)
            el.textContent = text; };
        setText(action('page'), (here.every(p => selected.has(p)) ? __xT("9cIy4inmsAA7sz") : __xT("-DVXCy5PkZz")) + here.length);
        setText(action('all'), (selected.size === visible.length ? __xT("9cIy4lMfgAb7sz") : __xT("u-Px-_lT")) + visible.length);
        if (action('skip').disabled !== disabled)
            action('skip').disabled = action('keep').disabled = disabled;
        setText(bulk.querySelector('span'), __xT("2idx-_lT") + selected.size);
    }
    function markRow(row, on) {
        if (multi)
            row.setAttribute('aria-pressed', String(on));
        else
            row.removeAttribute('aria-pressed');
        row.firstElementChild.setAttribute('aria-pressed', String(on));
    }
    function paintSelection() {
        modal.classList.toggle('zu-touch', phone);
        modal.classList.toggle('zu-multi', multi);
        modal.classList.toggle('zu-sheet', phone && sheet);
        shade.hidden = !phone || !sheet;
        bulk.hidden = !multi;
        bulk.inert = busy;
        action('toggle').textContent = multi ? __xT("OJE6lAXZnkz") : __xT("L3ttTfIgCx1");
        action('toggle').disabled = !visible.length && !multi;
        action('toggle').setAttribute('aria-pressed', String(multi));
        if (multi)
            selectionCount();
        for (const row of buttons.children) {
            const p = plans[row.dataset.plan];
            if (!p)
                continue;
            const on = selected.has(p);
            if ((multi ? String(on) : null) !== row.getAttribute('aria-pressed'))
                markRow(row, on);
            const key = [multi, phone, p.mode, p.ready].join();
            if (renderCache.get(row) === key)
                continue;
            renderCache.set(row, key);
            const state = row.lastElementChild, label = describe(p);
            const text = (phone && multi ? __xT("bRcvVz") : '') + label;
            if (state.textContent !== text)
                state.textContent = text;
            state.dataset.mode = p.ready ? p.mode : p.status === __xT("ZFaR-z") ? 'conflict' : 'review';
            state.title = phone && multi ? __xT("0a0MDvQlnkz") : !p.ready ? __xT("amMgMFTuWEuNZ0") : p.mode === 'skip' ? __xT("Uv_6KVsq3fA") : __xT("Uv_6KEFj1b1");
        }
    }
    function endSelection() {
        multi = false;
        lastPick = null;
        selected.clear();
    }
    function selectRow(plan, range, row) {
        const one = multi && !range && row;
        multi = true;
        const on = !selected.has(plan);
        if (range && lastPick) {
            const i = visible.indexOf(plan), j = visible.indexOf(lastPick);
            for (let k = Math.min(i, j); k <= Math.max(i, j); k++) {
                if (on)
                    selected.add(visible[k]);
                else
                    selected.delete(visible[k]);
            }
        }
        else if (on)
            selected.add(plan);
        else
            selected.delete(plan);
        lastPick = plan;
        if (one) {
            markRow(row, on);
            selectionCount();
        }
        else
            paintSelection();
    }
    function updatePlans(rows, mode, single = false) {
        if (!single && !selected.size)
            return;
        record(rows, p => {
            if (mode === 'skip') {
                if (p.ready && p.mode !== 'skip')
                    p.approved = p.mode;
                p.mode = 'skip';
                p.ready = true;
            }
            else if (p.mode === 'skip') {
                p.mode = p.approved || 'keep';
                p.ready = !!p.approved || p.status === __xT("2id2ziyB") && !p.collision;
            }
        });
        if (!single)
            endSelection();
        const focus = current;
        const redraw = filter === __xT("HebmfPkr");
        if (redraw)
            rebuild(true);
        const next = redraw && !visible.includes(focus) ? visible[page * size] : focus;
        if (!phone && next !== current)
            show(next);
        else {
            if (!phone && rows.includes(current))
                syncDetail?.();
            current = next;
            refresh();
        }
    }
    undo.onclick = () => {
        if (!history.length || busy || scanning || editing)
            return;
        for (const [p, prev] of history.pop())
            Object.assign(p, prev);
        endSelection();
        sheet = false;
        if (filter === __xT("HebmfPkr"))
            rebuild(true);
        show(visible.includes(current) ? current : visible[page * size]);
    };
    function batchOp(op) {
        if (!op || busy || editing || scanning)
            return;
        if (op === 'skip' || op === 'keep')
            return updatePlans([...selected], op);
        if (op === 'toggle' && multi) {
            endSelection();
            paintSelection();
            return;
        }
        multi = true;
        lastPick = null;
        const scope = op === 'page' ? onPage() : visible;
        if (op === 'all' || op === 'page') {
            if (scope.every(p => selected.has(p)))
                for (const p of scope)
                    selected.delete(p);
            else
                for (const p of scope)
                    selected.add(p);
        }
        else if (op === 'invert') {
            for (const p of scope)
                if (!selected.delete(p))
                    selected.add(p);
        }
        paintSelection();
    }
    bulk.onclick = e => batchOp(e.target.closest('[data-bulk]')?.dataset.bulk);
    action('toggle').onclick = () => batchOp('toggle');
    modal.addEventListener('keydown', e => {
        if (busy || scanning || e.isComposing)
            return;
        if (e.key === 'Escape' && !e.defaultPrevented) {
            e.preventDefault();
            e.stopPropagation();
            find('[data-back]').click();
            return;
        }
        if (!final.hidden || editing || e.target.closest('input,textarea,select,[contenteditable=true],.zu-menu'))
            return;
        if ((e.ctrlKey || e.metaKey) && !phone) {
            const key = e.key.toLowerCase();
            if (key === 'z') {
                e.preventDefault();
                e.stopPropagation();
                undo.click();
            }
            if (key === 'a' && visible.length) {
                e.preventDefault();
                e.stopPropagation();
                multi = true;
                onPage().forEach(p => selected.add(p));
                paintSelection();
            }
        }
    });
    function rebuild(keepPage = false) {
        endSelection();
        const term = search.value.trim().toLowerCase();
        visible = plans.filter(p => matches(p, filter) && (!term || p.search.includes(term)));
        page = keepPage ? Math.max(0, Math.min(page, Math.ceil(visible.length / size) - 1)) : 0;
        drawn = null;
    }
    function showFilters() {
        filters.replaceChildren();
        for (const key of categories) {
            const count = plans.filter(p => matches(p, key)).length;
            if (!count)
                continue;
            const btn = document.createElement('button');
            btn.dataset.kind = key;
            btn.textContent = key + ' ' + count;
            filters.append(btn);
        }
    }
    function choose(key) {
        filter = key;
        rebuild();
        show(visible[0]);
    }
    filters.onclick = e => {
        const key = e.target.closest('[data-kind]')?.dataset.kind;
        if (!key || editing || busy || scanning)
            return;
        choose(key);
    };
    search.oninput = () => choose(filter);
    review.onclick = () => {
        search.value = '';
        filter = __xT("HebmfPkr");
        rebuild();
        show(visible[0], true);
    };
    pager.onclick = e => {
        if (busy || editing || scanning)
            return;
        const step = Number(e.target.dataset.step);
        if (!step || !visible[(page + step) * size])
            return;
        page += step;
        show(visible[page * size]);
    };
    function refresh() {
        modal.classList.toggle('zu-picking', !target && !scanning);
        let pending = 0, n = 0;
        for (const p of plans)
            if (!p.ready)
                pending++;
            else if (p.mode !== 'skip')
                n++;
        status.textContent = scanning ? __xT("yUn4O2rgoOWmhHHh8s2") : `${__xT("r5bhGklT")}${n}${__xT("2Q55hRD7_2ADpwb8")}${plans.length - n - pending}${__xT("tBgubUdfO700-fNfnZ2")}${pending}`;
        save.disabled = busy || scanning || editing || !n || !!pending;
        save.hidden = !!pending;
        review.hidden = !pending;
        review.disabled = busy || editing;
        undo.disabled = busy || editing || scanning || !history.length;
        pair.hidden = !source;
        pair.textContent = find('.z-picks').hidden ? __xT("cA2MDdvPyhr") : __xT("1brq2kU_aqj");
        pair.disabled = busy || editing;
        if (phone && target) {
            const path = source.name + __xT("3FDGMklT") + target.name;
            if (find('.zu-path').textContent !== path)
                find('.zu-path').textContent = path;
        }
        find('.zu-path').hidden = !phone || !target || !find('.z-picks').hidden;
        const pendingChip = filters.querySelector(__xT("2O0PeA2szyCrdJWdsLSGelN1zLUjjSaEEp6zzJaWZbGObK"));
        if (!pendingChip && pending)
            showFilters();
        for (const btn of filters.children) {
            if (btn.dataset.kind === __xT("HebmfPkr")) {
                btn.hidden = !pending && filter !== __xT("HebmfPkr");
                btn.textContent = __xT("KlAiPMv8kZz") + pending;
            }
            btn.setAttribute('aria-current', String(btn.dataset.kind === filter));
        }
        if (drawn !== page) {
            drawn = page;
            buttons.innerHTML = onPage().map(p => `<div data-plan="${p.index}" data-kind="${category(p)}${__xT("qholpxpKJuXCcii3qF9Aiq6MPemrfUQmRuOvA6HIJ2XANSoUUbOL2Z8ZVlaan66C_gFJQtixJp5XKg6_IoHv-FLv8MfzrRmmNb2PatobpwOysPRJgr2xnta-qMWvQvEGKEbWOmQo5Hqd7711-eHfEj7fVln-Cv5G")}${h(p.row.name)}"></button>
                 <button class="zu-title"><b>${h(p.row.name)}</b><small>${h(p.row.group?.name || __xT("NKklG9u4"))}${__xT("3FDRl_lT")}${category(p)}${[__xT("yNAiZB4NjVc"), __xT("PArpMEOxnqZ"), __xT("HeSNn5s1")].includes(p.status) ? __xT("3FDRl_lT") + p.status : ''}</small></button>
                 <button class="zu-state"></button></div>`).join('') ||
                '<p class="zu-empty"></p>';
            if (!visible.length)
                find('.zu-empty').textContent = plans.length ? __xT("rk-pc3HkD-WIl1Hx2JqdBmQS") : scanning ? __xT("NMLolHm0OYK3Fz") : __xT("Vn0cOo9R_3w28Nc9rAhxj9Y9inj");
            buttons.scrollTop = 0;
            pager.hidden = visible.length <= size;
            pager.innerHTML = `<button data-step="-1" ${page ? '' : 'disabled'}${__xT("bgzGMouBGf9zJDmwGekwy9o1_adBDWtPMKJFAnV5KRu667kek-x")}${page + 1} / ${Math.ceil(visible.length / size)}${__xT("h13")}${visible.length}${__xT("3nsTL15g2wZDsH2BEYbZcqhk0fuYh-lDWypQ21uC_BdIn5x6RaXfZ0WHlGFN7tbW8i1t1QYi7fo-QwFNtdB")}${(page + 1) * size < visible.length ? '' : 'disabled'}${__xT("HboNSU7F3irMSw0hwokqvOBNq-BZFrdZCwr")}`;
        }
        for (const row of buttons.children)
            row.setAttribute('aria-current', String(!phone && plans[row.dataset.plan] === current));
        paintSelection();
        for (const el of [old, base, dest])
            el.disabled = busy || editing;
        add.disabled = busy || editing || scanning || !source || !target;
        filters.inert = queue.inert = busy || editing || scanning;
        pickers.sync();
    }
    pair.onclick = () => {
        const picks = find('.z-picks');
        picks.hidden = !picks.hidden;
        find('.zu-path').hidden = !picks.hidden;
        pair.textContent = picks.hidden ? __xT("cA2MDdvPyhr") : __xT("1brq2kU_aqj");
    };
    function show(plan, open = false) {
        if (plan)
            page = Math.floor(visible.indexOf(plan) / size);
        current = plan;
        sheet = phone && open && !!plan;
        editing = false;
        syncDetail = null;
        refresh();
        if (phone && !sheet) {
            detail.replaceChildren();
            return;
        }
        if (!plan) {
            detail.textContent = plans.length ? __xT("rgrccs6mFxCmpxclMpS0pGlvBJK") : __xT("PBjGr9onNrzdwTyxR0NUc6oGi29rSiasQHmpVIj2nxDtQCY9oNFmbekwL5VrWGEkMRGX5GDjmyL0n3QhEXYLcYq6a9W");
            return;
        }
        const { row, origin, prev, next, collision, problems } = plan;
        const a = String(row.p.content ?? ''), b = String(collision?.p.content ?? '');
        let left = 0, right = 0;
        if (collision && a !== b && a.length + b.length < 64000) {
            const cap = Math.min(a.length, b.length);
            while (left < cap && a[left] === b[left])
                left++;
            while (left + right < cap && a.at(-1 - right) === b.at(-1 - right))
                right++;
            if (left && /[\uD800-\uDBFF]/.test(a[left - 1]))
                left--;
            if (right && /[\uDC00-\uDFFF]/.test(a[a.length - right]))
                right--;
        }
        const preview = t => left || right ? h(t.slice(0, left)) + '<mark>' + h(t.slice(left, t.length - right)) + '</mark>' + h(t.slice(t.length - right)) : h(t);
        detail.innerHTML = `${__xT("6z1qbbiz4EhBXOijGseGvN3NxOTLJge91jtTPxjL9sjCwQH3GVMzqaURDeY4murt4mCJS6bzkcLXeFexmh7L05O6WjHTwkkMwi4pni28N1VosPTWKITwomX1cKtn6x8aqe_IbvKLYCqjUwD6dyr")}${h(row.name)}${__xT("3FDRl_lT")}${plan.kind}</h3>
            <p class="zu-reason">${h(plan.reason)}${plan.status === __xT("ZFaR-z") ? __xT("rbxfRCLi25PE4ratjVj-j7ulz3TuCbO82zD7t2") : plan.status === __xT("PArpMEOxnqZ") ? __xT("caUpcxmFjWmlpxhLHad0pGlvBJK") : ''}</p>
            <p>${origin?.from ? __xT("k2u9aklT") + h(origin.from) + __xT("h13") : ''}${__xT("aMNyUesxBdb7sz")}${h(row.group?.name || __xT("NKklG9u4"))}</p>
            <p>${h(prev?.name || __xT("Q3JOJ0"))}${__xT("BlpTm8FHO02NNAaXiZJvlBybfrgxjz")}${h(row.name)}${__xT("85o6iQy_Cs1aRdo5BkSOX2OqNimpL3mB")}${h(next?.name || __xT("Q3f4E2"))}</p>
            ${plan.status === __xT("yNAiZB4NjVc") || plan.status === __xT("HeSNn5s1") ? __xT("4H4cNI-cDmr0M30CC4FRP-shwl4DM8-NPGrmJvjv7ex8wV9T8yW54lIpn47WdohyXkzcV3jLyxwaV0") : ''}
            ${problems.map(b => `${__xT("TQdwhTe7O5Mko93s")}${h(b.rule?.scriptName || b.id)}${__xT("ar3")}${b.missing ? __xT("nfs4kNPvaRz2thTJtzlp-pDZLj7FWdNG") : __xT("bQ5pekCwwPbLCD_Bj6fT1QgjbvLGLaKy-rz")}${__xT("8qGNoGoxmPbcsz")}`).join('')}${__xT("tXb5dJIhk7zauwOzk2JRk03_LR3F6xkTf7prytVhKfUYNEbtubeKhQQ2UyXo9RuKUkfABMcKkzrpT9LHnO_7ekS-h3o4giIEvYpOMB7A2aY2H403UmzRMTOZX_NxwRgW_LuYH7kS")}${preview(a)}</pre></div>
            ${collision ? `${__xT("T3FXax7IeKgDNjRhP9QHqIYY8kQ5a0")}${plan.collisions.length}${__xT("vUKSheD7pWtVNxZ8")}${h(collision.name)}\n${preview(b)}</pre></div>` : ''}${__xT("Q2EOjC6ajBeS8_Q66ba3AuxUnutsspBloztqfNA6vA6Zff8Btn0P247lTlqF_ezDKxnjgKnDhb0FMm2eXtFz-LQ4BuA5N9Flvqn_h44LdI5HrS7L_qrQbc-dG3k194Mwk15NJdpC9eNnF9WSAFgBkGIG1znVcj9wTF9P6PUCh_QBjv6qetd1xnxmVAWJuQDYpE7CU1gkNrF1Pcq7ACJrSjECUpYLsgCMSIskxqvDJkViHCD9iDovCceTFHGCR4J0mnPRqhXTnAG8fTzCKZsuqK8IVZ2hUjCvjKvoLaVEAcBjBVdTwtAXRQ2gfo-hGS_BLtIpTDTEeR7x-UMfuUCW9EowvLDtPmJ_RIy-IjHcmW9fSq_JFfikJVHMUd3PKn8KSW65rXDo_Lc")}${collision ? __xT("6dEJDsjj3f4YeK") : __xT("QCAxl8V2MDj")}</option>
                ${plan.collisions.length === 1 ? __xT("md2kSksKQS4hIOEgoQvY3tzOFV99TfdpRHW-e6HNDHHpASF19ynQDaYoAe3z-5IWFlUaeFVI9wGzw9rv7ADw-dubuXOuuaUrDlzso3L8Z9_Z13ke2rqEzWGXJsP8xMW9gBA") : ''}${__xT("atAVYPYRo9SeSSjG9r1sNYR3RZIMtf_qAJ3Di8RErHE1nCbfSQpNP5Hq8x0_dwzqiWypyNkIrZv5Qg4iOedZvKedZcMMzf0w2AySnHwemg9J08kYHBHUVEXjNm2LQPJVV2bx5rI3nL4SS5X6IGOV9ToW9vt3yPlb3sCAjA8E67OIlxPRnN6PlV1ZRMfjuMvAhqBF2PJK288c5ha1sVjXgiNVKFN26-fyohlInktAxH5xGJZw3XIxf2VO38BSKiasEJnre5E03pzUUx8Mg8rUuIykMo8ZJqX5ecNmMm6XlCF94bzFxTCxtTYMfFfjcNe9nw_ShHsD4K-b6xv9GEblqWV8l3uLdywOOKvPZQkviV9q75c82UEvwKS01CEMrGuqfnYDVJBMoePmsGmytstACtb779mBBDoVXOYWiRPMiruTOBqMvWErqSJSQpET_okYMFB91PYHmqrK6qT1NlbTG5FpouQbjT1sM2KCec0CDbUJv5IPHJ5YBylURpxT57moQsz0n8W7tCLtbUMxONUugn-yng2fhzcEYpwrACh_0enrXlAwRMMYFOsXzRiOF1bAQ6_nltwPj5mCwlf6h4XfJxpfuOOi_WIBB5Fak7ST__qnGYfwnIo5bRiK1Uo8fU4FPv8jdnvPEEbY1W2xEPOzeNaiDyVVE5kTdKAPhVH81oc5MVwj711LbNQP199WpsFbKJ1l-M9mSPAm33dRzrIokj9f_U_G60x5VtrszVGSoA_4ZgBGL3P1C4TG0nu4yK-fVc_EN7y-")}${phone ? '' : __xT("QiyFjVy4")}</button></div>`;
        const mode = find('#zu-mode'), group = find('#zu-group'), anchor = find('#zu-anchor');
        mode.value = plan.mode;
        group.add(new Option(__xT("NKklG9u4"), ''));
        target.groups.forEach(g => group.add(new Option(g.name, String(g.id))));
        if (plan.groupId === null)
            group.selectedIndex = -1;
        else
            group.value = plan.groupId;
        let loadedGroup;
        function positions() {
            find('.z-place').hidden = mode.value !== 'keep';
            if (mode.value !== 'keep' || loadedGroup === group.value)
                return;
            loadedGroup = group.value;
            anchor.replaceChildren(new Option(__xT("0TtVZpVCz4b"), ''));
            for (const r of target.rows)
                if (String(r.group?.id ?? '') === group.value)
                    anchor.add(new Option(r.name + __xT("3FxCAa5-"), r.id));
            anchor.value = plan.anchor ?? '';
        }
        positions();
        const modes = Array.from(mode.options);
        function syncMode() {
            find('.zu-modes').innerHTML = modes.map(opt => `<button data-mode="${opt.value}" aria-pressed="${opt.value === mode.value}">${opt.value === 'replace' ? __xT("A5l9CwL5ZYHKR0") : h(opt.text)}</button>`).join('');
            find('.zu-tip').textContent = mode.value === 'replace' ? __xT("BlRhvB0Q0LzhWxcZ1nW0fOseSR2NTrCah-Ace7SX2W8_G-c0") : mode.value === 'skip' ? __xT("WnYoFEnLvAY7iZBphpvgpwn5BJK") : '';
        }
        find('.zu-modes').onclick = e => {
            const option = e.target.closest('button');
            if (!option || busy)
                return;
            mode.value = option.dataset.mode;
            mode.dispatchEvent(new Event('change'));
        };
        syncMode();
        syncDetail = () => { mode.value = plan.mode; positions(); syncMode(); };
        [group, anchor].forEach(pickers.attach);
        pickers.sync();
        group.onchange = mode.onchange = anchor.onchange = e => {
            record([plan], p => {
                p.mode = mode.value;
                p.groupId = group.selectedIndex < 0 ? null : group.value;
                if (e.target === group)
                    p.anchor = null;
                if (e.target === anchor)
                    p.anchor = anchor.value || null;
                p.ready = false;
                p.approved = null;
            });
            if (e.target !== anchor)
                positions();
            syncMode();
            refresh();
        };
        detail.scrollTop = 0;
        find('#zu-next').onclick = () => {
            if (busy || scanning || editing)
                return;
            if (mode.value === 'keep' && group.selectedIndex < 0) {
                find('.zu-tip').textContent = __xT("6KnF1SA71QxNOePKFDx");
                return;
            }
            record([plan], p => { p.ready = true; if (p.mode !== 'skip')
                p.approved = p.mode; });
            const i = visible.indexOf(plan);
            const pending = visible.find((p, j) => !p.ready && j > i) || visible.find(p => !p.ready);
            const next = pending || visible[i + 1] || plan;
            if (!phone && !pending && plans.some(p => !p.ready)) {
                review.click();
                return;
            }
            if (filter === __xT("HebmfPkr"))
                rebuild(true);
            show(visible.includes(next) ? next : visible[page * size]);
            if (!phone)
                buttons.querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest' });
        };
    }
    async function scan(preserve = false) {
        const serial = ++ticket;
        const active = () => serial === ticket && modal.isConnected;
        history.length = 0;
        search.value = '';
        sheet = false;
        filters.replaceChildren();
        changed = preserve;
        editing = false;
        plans = [];
        current = source = target = null;
        filter = __xT("vNFnf2");
        rebuild();
        summary.textContent = base.value ? __xT("N3GI5Cua9MVGoB4h") : __xT("86TRaO4AGAz0IkNR5vrqeCt1XLZPKi7lkV4FVYaWB1pY62");
        const first = old.value && rememberPreset(old.value);
        if (dest.value)
            rememberPreset(dest.value);
        scanning = true;
        refresh();
        detail.textContent = __xT("o0_qdUKsvMv3oBSJE5Aeiv3Y0foEht8bEBTcqnRz");
        try {
            if (!old.value || !dest.value || old.value === dest.value || base.value && [old.value, dest.value].includes(base.value))
                throw Error(__xT("BIb9Who1OWZAATicWeFhY6TDAX-e-ZHY6FOOtYzUv_mL6Y5MWVXlMJ6DNhDapFpgmGn73IoiMoBLyG8-5q5awz"));
            sessionStorage.setItem('zero_version_pair', JSON.stringify([old.value, dest.value]));
            const baseline = await first;
            if (!active())
                return;
            if (!base.value) {
                summary.textContent = baseline ?
                    __xT("yzLHrUcrqrZj9CuF0jck6I4_Dci3nJSMkhaaons2") + new Date(baseline.time).toLocaleString('zh-CN') + __xT("caUt_8UAUDu_a0-Qj9up8o2X4Kr") : __xT("D9pBwb480d51yLksSHELtKXCWc_IYHE2wdJXxu1nPhQJ4MCfWktf89bFOiTqb94_RMQP1wmQaFW");
            }
            const src = readView(pm, old.value), dst = readView(pm, dest.value);
            const result = await scanMigration(active, src, dst, base.value ? readView(pm, base.value) : null, StitchOrigins.get(src.name), manual, baseline);
            if (!active())
                return;
            source = src;
            target = dst;
            plans = result;
            plans.forEach((p, i) => {
                p.index = i;
                p.search = (p.row.name + ' ' + (p.row.group?.name || __xT("NKklG9u4"))).toLowerCase();
            });
            showFilters();
            find('.z-picks').hidden = phone && !!plans.length;
            scanning = false;
            rebuild();
            show(plans[0]);
        }
        catch (err) {
            if (!active())
                return;
            scanning = false;
            source = target = null;
            drawn = null;
            refresh();
            detail.textContent = err.message;
            find('.zu-intro').textContent = !old.value || !dest.value ? __xT("LwL_CSOiPm3k88JO2iLdnvUnKouTdTQAcg6-lqlLMJdZl-M4OGCGKOHyiJwWolIqQ3PHf_lGkenAiahN") : err.message;
            if (phone)
                buttons.textContent = err.message;
        }
    }
    for (const sel of [old, base, dest]) {
        sel.dataset.last = sel.value;
        sel.onchange = () => {
            if (changed && !confirm(__xT("_PI_5gNqHCHoB8z9Cxh3_iyX5emSF4qJfr5aA3prOir"))) {
                sel.value = sel.dataset.last;
                return;
            }
            sel.dataset.last = sel.value;
            manual.clear();
            scan();
        };
    }
    let hold, ignore = false;
    const cancelHold = () => { if (hold)
        clearTimeout(hold.timer); hold = null; };
    buttons.onpointerdown = e => {
        ignore = false;
        if (!phone || multi || e.button !== 0 || !e.isPrimary)
            return;
        const row = e.target.closest('[data-plan]');
        if (!row)
            return;
        const plan = plans[row.dataset.plan];
        cancelHold();
        hold = { x: e.clientX, y: e.clientY, timer: setTimeout(() => {
                hold = null;
                if (document.hidden || !row.isConnected || busy || editing || scanning || multi)
                    return;
                ignore = true;
                selectRow(plan, false);
            }, 460) };
    };
    buttons.onpointermove = e => { if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 9)
        cancelHold(); };
    buttons.onpointerup = buttons.onpointercancel = buttons.onlostpointercapture = cancelHold;
    buttons.oncontextmenu = e => { if (phone)
        e.preventDefault(); };
    buttons.onclick = e => {
        if (ignore && e.detail) {
            ignore = false;
            return;
        }
        const row = e.target.closest('[data-plan]');
        if (!row || editing || busy || scanning)
            return;
        const p = plans[Number(row.dataset.plan)];
        if (multi && phone || e.target.closest('.zu-check') || !phone && (e.shiftKey || e.ctrlKey || e.metaKey)) {
            selectRow(p, e.shiftKey && !phone, row);
            return;
        }
        if (e.target.closest('.zu-state') && p.ready) {
            if (p.mode !== 'skip' || p.approved || p.status === __xT("2id2ziyB") && !p.collision) {
                updatePlans([p], p.mode === 'skip' ? 'keep' : 'skip', true);
                return;
            }
            updatePlans([p], 'keep', true);
        }
        if (phone || p !== current)
            show(p, true);
    };
    shade.onclick = () => find('[data-back]').click();
    detail.addEventListener('click', e => { if (e.target.closest('[data-return]'))
        find('[data-back]').click(); });
    add.onclick = () => {
        endSelection();
        editing = true;
        sheet = phone;
        refresh();
        detail.innerHTML = `${__xT("7_MoVhA-ICd1agZEXYgVtp1o_hANsStIelNtbIpf448SsSBLM6udOw57OngD_qnPlUrkRh5amEqEAhco76B9bgsugiDAiQ9fGKf5VIvc8LKXvVztAiXF5YaS5ygZC3-9vX2DF1Edk5SUg-zs1psnSCv5h-owVTASfpXx_Wymd2YZEIZRo8zqpQzSQMvmHtb1Lhx5c82mv6FgEh1iwLWfneUM7e8cNySsQ-8DgMv6RvYqmrTbx8Sherw--d7EEAl2Pg0qbTMGLHBRXRwghcdMI9tQKMfDDxJG_k8gzWnS6TfZoPKYothcWSeVucHlycj3")}${source.rows.map((r, i) => `<label class="z-pick-row"><input type="checkbox" value="${i}" ${manual.has(r.id) ? 'checked' : ''}>
            ${h(r.group?.name || __xT("NKklG9u4"))} / ${h(r.name)}</label>`).join('')}`;
        find('#zu-picked').onclick = () => {
            if (changed && !confirm(__xT("_PI_5gNqHCHoB8z9Cxh3_iyX5emSF4qJfr5aA3prOir")))
                return;
            manual.clear();
            detail.querySelectorAll('input:checked').forEach(el => manual.add(source.rows[Number(el.value)].id));
            scan(true);
        };
    };
    find('[data-back]').onclick = () => {
        if (busy)
            return;
        if (pickers.dismiss())
            return;
        if (!final.hidden) {
            closeReview();
            save.focus({ preventScroll: true });
            return;
        }
        if (editing || sheet)
            return show(current);
        if (multi) {
            endSelection();
            paintSelection();
            return;
        }
        if (!changed || confirm(__xT("Jplmo3_4X2udd1fLQhyWBK6r")))
            modal.remove();
    };
    function closeReview() {
        final.hidden = true;
        for (const el of final.parentElement.children)
            el.inert = false;
    }
    save.onclick = () => {
        if (busy || scanning || save.disabled)
            return;
        const r = plans.filter(p => p.mode === 'replace').length, n = plans.filter(p => p.mode === 'keep').length;
        final.querySelector('p').textContent = __xT("f6fYg2") + target.name + __xT("WeBXAMk2HJDJd_skoHfuhK") + n + __xT("2Qd27bBdN5vs8wb8") + r + __xT("2Qd27bBd_2ADpwb8") + (plans.length - r - n) + __xT("23FcXUsH4kLg0jPCWBFAnULvR4dbAz");
        for (const el of final.parentElement.children)
            if (el !== final)
                el.inert = true;
        final.hidden = false;
        find('#zu-cancel').focus({ preventScroll: true });
    };
    find('#zu-cancel').onclick = () => find('[data-back]').click();
    final.onclick = e => { if (e.target === final)
        find('[data-back]').click(); };
    find('#zu-confirm').onclick = async () => {
        if (busy || scanning || save.disabled || final.hidden)
            return;
        closeReview();
        busy = true;
        refresh();
        detail.inert = true;
        try {
            for (const view of [source, target])
                if (fingerprint(readView(pm, view.name)) !== fingerprint(view))
                    throw Error(__xT("lji6Q-HZZ6KftRk07CB1agPGbl-uZVfLxkweECbNboeTmz"));
            const name = await publish(pm, source, target, plans);
            modal.remove();
            toastr.success(__xT("3bxuwpC0td90nY3s") + name + __xT("oHobr-eq3YhEp4MD7ys7aB-QZFg2-yF9"));
        }
        catch (err) {
            busy = false;
            detail.inert = false;
            refresh();
            status.textContent = err.message;
        }
    };
    [old, base, dest].forEach(pickers.attach);
    overlayParent().append(modal);
    function resize() {
        if (phone === touchLayout())
            return;
        phone = touchLayout();
        cancelHold();
        if (!phone)
            find('.z-picks').hidden = false;
        if (editing) {
            sheet = phone;
            paintSelection();
        }
        else if (!scanning)
            show(current);
        else
            paintSelection();
    }
    const bounds = new ResizeObserver(resize);
    bounds.observe(find('.z-work'));
    const cleanup = new MutationObserver(() => {
        if (modal.isConnected)
            return;
        cancelHold();
        bounds.disconnect();
        cleanup.disconnect();
    });
    cleanup.observe(modal.parentNode, { childList: true });
    scan();
}
