import { T as __xT } from "../textTable.js?v=1.1.15";
import { PresetManager, GroupManager, StitchOrigins, HistoryManager } from "../qr-snapshot/state.js?v=1.1.15";
import { overlayParent } from "./layers.js?v=1.1.15";
import { createPickers } from "./migration-picker.js?v=1.1.15";
import { prepareTarget } from "./stitch-data.js?v=1.1.15";
import { rememberPreset, forgetPreset } from "./baseline.js?v=1.1.15";
import { viewOf, scanMigration, buildCopy } from "./migration-data.js?v=1.1.15";
import { escapeHtml, refreshNativePresetManager } from "./utils.js?v=1.1.15";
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
    const name = `${stem} - Zero ${new Date().toISOString().replace(/[-:TZ.]/g, '')}`;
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
            const main = await import("./main.js?v=1.1.15");
            await main.populatePresetSelects();
            if ($('#zero-tab-stitch').hasClass('zero-tab-inactive'))
                await main.refreshActiveTab();
            else
                $('#stitch-preset-target').val(add ? name : target.name).trigger('change');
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
    modal.innerHTML = __xT("-iEyk8pKMGKfR4a2LaJQAITyYdx7_9mfqJIJY5Fx5mZHUliSioo03Tu4u0C_OxXWoWyxjdjbdGgctPYJbdCvC2lH0L_gSVcsN2Iw73OTVarf6dKV8SQ91AJFnsdHr8GuU-KVv2n0xf8BY4tsNPGUA7j-gYPHNaTWhY7qeJ8jIixnGEvcgIT26bFLupGfZyQ438SXn2xIrfjlv2gmpRhTznsAoAEXh8XO6A86__gqw7ruCzo0Y8cGN-O10n5gi9icdPU5ab_k9dzc4TUsAxNRBlcbSIF4MtjMC4TEg0gFxv9MrslaRAHeYcKSxICozNI4ZlIDrg3rD1FTsWGrouhZ8KTp7aRWuEzBZgSusjiGlNlqL0_o6Mmq9V_fMCLt_F_u0gDTjYvtARnVyT-yQI7qKiLuyqu3kf_AUPM0819D5EJiT4tK3DjgyIvcQAsHhTVMBWCAbLGW_-W0bW0x8yAQYAX-sNcZsst5HIt0ucRsuvV7amWAWtpeXVbW_isGC2-JwCfgOtQ2hQYBEwJAgexsuaqHc9nZ6H8rP8A7h0yzgrrqsVlYaX1KysQikExDS9a7ZQgVM2xYrexXwh0CtU4gIyFVzKgtuIjeyl4vK1OAvrMoc3eux7cQgRSF8zMJiF_MfUQ_m7x72YIvoH_4pn7Z64Z7CAdhOfPUEp8ObTJkdDdFf_p3TDvkplzCr3CcWihPslv1ugmjYR3e8TnWViFHXWXut2Fkq8lc-ffFwTnGBNwmHMwmKjRUnnt5InUDYqPQ6YeI4fDnCXxIv4MmkOUXQ8aN-YZO9k2MshYgR1bti8IWY-gEm58cPbMo-5ezLmqkG3Khc9_44zNq1YpA6l8xKmhcoZQOd3ARuUVNZ2zE79EMMX6Lcr6WXHqSNUOfaa_zypcteCcRcZqENeFQ0-gXIGSiog48sKUuybSdmIg3ZCzeiiGcHBa3kye16dNa13SAwvEmeEzW3_z_2BSAQ10c_XOW5Y14evtJQLZLkPipqNYMl-U-7jtrfwHe0gSlLi4RKmqHeEgoV2ybW1DqF5yjLKBgezOzB8gh-z-HRs_ECR15o_guXnVGtmUC8JakTXwNXTZgcRudtNhYmbASMNA3ez4l_ad6M11YsI98dgwmjTiymaYuYTO-_g4Y28oNR7V6IztsfNyz24Hn0dKq-sotSXxQ6lfGEHrYE0vA8p0OZ32B0gKn3dFwT9VXHrTdLx9JM9_A_ULmRqqxYB6lp-g0RzjtfD4Ykg_5Hzm8dsfcB0dt8kqksohZIQy0xoPRdR2BxL-D6P6Mz2IdiJ6Sj4-C0KHaMdowjEOu7hWphD5s-mZXG7Fd9KOMuBmuhE8PMb0Sl8732uLSAbpvp0d_T8_LwMcTP2e2C2JR9-X2uF5wNdLwSM1Sadm0YKV-jyB-Fiyl-OepVUxOAUPsjaaAziY2_Q4pHmIgJyUA5hh5XwiLUIzzcP5j_1kbRq29ORpShLVFR4NO9cZNE98t98dVb4N8_Gdw3C8YAVdaAEj4O-pDLq0RCeFbBQSW18WFb3dF-7GjORO1ealjNHzq-TssAjXZEaPbEiXxi5KDp60bL4e_Vhw2Pf_U3E_FFPSws4Ni8hljVsMRC5N0M86N6KSBgGNeXUyPzvsg7WtJkEYeG5pC_hpH3bLSBxvQDbcaUCvqdB2HEfWh0IvwLqr4aVwqJPR8GDMFfJKpC_BGGcnHTjK58BDHmSqkGrncgtf3ckF-Wf1QH6AAblWfPCN51Z3jOjJ0NfCi6lAl7o0GFGfAayPjmzwOov2OCKG5sRLQFH15Z9U9gskEN1Jny4HW8F7bv2BxT7DOcTMNRFGOGy7s_DqKb5uRKinaN8MFs_gsNOdKiGAaEqrSONImkePG3b8mU8aumPpgKZveTe_wqsNYqjv9gEvteXFS5WP-lbv3SCzqSKCE87yOBYfSCN5JNk6-YTNN6sT_MMT1ubbfmeyJ4toB296q_WRSQuh7yhcQezUXPNZ9EiL7qbT4Yp4NTNcfOygVnvcJI3tuykSnL1noyOOvY8ox_IN5p7cqY9S0IsQLNozEfr2ZZK73WOzWE9AdwuI1X2hVpOqAXc45LtTIL8uZVWHYTvpZr-bDY2RTOcFzBU75rn_1lQZW6Tr5eSx1rYY2mqAJr-9GtY6U08HC7GiYXFOKNFChfSJ-GviXFjZxZPUq2rYgIt2DLncJS0W63vdlNoK06dlvfELnLFMexSRvNimGqaDe1ZJS1CJZjUSgzjTHi2sauIU-79lTM_vK3MK");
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
    const categories = [__xT("vNFnf2"), __xT("vSDT_5V2vV2"), __xT("__dQK5V2vV2"), __xT("__dQKYQqGq3"), __xT("T6__N5O3dJB"), __xT("ySV5f2")];
    const category = p => p.status === __xT("ZFaR-z") ? __xT("T6__N5O3dJB") : p.kind;
    const size = 32;
    let page = 0, filter = __xT("vNFnf2"), visible = [], drawn = null;
    function rebuild() {
        visible = plans.filter(p => filter === __xT("vNFnf2") || category(p) === filter);
        page = 0;
        drawn = null;
        filters.replaceChildren();
        for (const key of categories) {
            const count = key === __xT("vNFnf2") ? plans.length : plans.filter(p => category(p) === key).length;
            if (!count)
                continue;
            const btn = document.createElement('button');
            btn.dataset.kind = key;
            btn.setAttribute('aria-current', String(key === filter));
            btn.textContent = key + ' ' + count;
            filters.append(btn);
        }
    }
    filters.onclick = e => {
        const key = e.target.closest('[data-kind]')?.dataset.kind;
        if (!key || editing || busy || scanning)
            return;
        filter = key;
        rebuild();
        show(visible[0]);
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
        const pending = plans.filter(p => !p.ready).length, n = plans.filter(p => p.mode !== 'skip').length;
        status.textContent = scanning ? __xT("yUn4O2rgoOWmhHHh8s2") : `${__xT("rup6d2")}${plans.length}${__xT("ciok-bbshuwc8JOfCYOBi-Wi")}${pending}${__xT("2Q55hRD74z8Vofb8")}${n}${__xT("2Q55hRD7_2ADpwb8")}${plans.length - n}`;
        save.disabled = busy || scanning || editing || !n || !!pending;
        find('#zu-next').hidden = !current || editing || scanning;
        find('#zu-next').disabled = busy;
        if (drawn !== page) {
            drawn = page;
            buttons.innerHTML = visible.slice(page * size, (page + 1) * size).map(p => `<button data-plan="${p.index}"><small></small>${h(p.row.name)}</button>`).join('');
            queue.scrollTop = 0;
            pager.hidden = visible.length <= size;
            pager.innerHTML = `<button data-step="-1" ${page ? '' : 'disabled'}${__xT("bgzGMouBGf9zJDmwGekwy9o1_adBDWtPMKJFAnV5KRu667kek-x")}${page + 1} / ${Math.ceil(visible.length / size)}</span><button data-step="1" ${(page + 1) * size < visible.length ? '' : 'disabled'}${__xT("HboNSU7F3irMSw0hwokqvOBNq-BZFrdZCwr")}`;
        }
        for (const button of buttons.children) {
            const p = plans[button.dataset.plan], state = p.ready ? p.mode === 'skip' ? __xT("cYu28K") : __xT("0Ij") : __xT("HebmfPkr");
            const caption = state + __xT("3FDRl_lT") + category(p) + (p.status === __xT("yNAiZB4NjVc") || p.status === __xT("PArpMEOxnqZ") || p.status === __xT("HeSNn5s1") ? __xT("3FDRl_lT") + p.status : '');
            if (button.firstChild.textContent !== caption)
                button.firstChild.textContent = caption;
            button.setAttribute('aria-current', String(p === current));
            button.dataset.kind = category(p);
        }
        for (const el of [old, base, dest])
            el.disabled = busy || editing;
        add.disabled = busy || editing || scanning || !source || !target;
        filters.inert = queue.inert = busy || editing || scanning;
        pickers.sync();
    }
    function show(plan) {
        if (plan)
            page = Math.floor(visible.indexOf(plan) / size);
        current = plan;
        editing = false;
        refresh();
        if (!plan) {
            detail.textContent = __xT("PBjGr9onNrzdwTyxR0NUc6oGi29rSiasQHmpVIj2nxDtQCY9oNFmbekwL5VrWGEkMRGX5GDjmyL0n3QhEXYLcYq6a9W");
            return;
        }
        const { row, origin, prev, next, collision, problems } = plan;
        detail.innerHTML = `<h3>${h(row.name)}${__xT("3FDRl_lT")}${plan.kind}</h3>
            <p class="zu-reason">${h(plan.reason)}${plan.status === __xT("ZFaR-z") ? __xT("rbxfRCLi25PE4ratjVj-j7ulz3TuCbO82zD7t2") : plan.status === __xT("PArpMEOxnqZ") ? __xT("caUpcxmFjWmlpxhLHad0pGlvBJK") : ''}</p>
            <p>${origin?.from ? __xT("k2u9aklT") + h(origin.from) + __xT("h13") : ''}${__xT("aMNyUesxBdb7sz")}${h(row.group?.name || __xT("NKklG9u4"))}</p>
            <p>${h(prev?.name || __xT("Q3JOJ0"))}${__xT("BlpTm8FHO02NNAaXiZJvlBybfrgxjz")}${h(row.name)}${__xT("85o6iQy_Cs1aRdo5BkSOX2OqNimpL3mB")}${h(next?.name || __xT("Q3f4E2"))}</p>
            ${plan.status === __xT("yNAiZB4NjVc") || plan.status === __xT("HeSNn5s1") ? __xT("4H4cNI-cDmr0M30CC4FRP-shwl4DM8-NPGrmJvjv7ex8wV9T8yW54lIpn47WdohyXkzcV3jLyxwaV0") : ''}
            ${problems.map(b => `${__xT("TQdwhTe7O5Mko93s")}${h(b.rule?.scriptName || b.id)}${__xT("ar3")}${b.missing ? __xT("nfs4kNPvaRz2thTJtzlp-pDZLj7FWdNG") : __xT("bQ5pekCwwPbLCD_Bj6fT1QgjbvLGLaKy-rz")}${__xT("8qGNoGoxmPbcsz")}`).join('')}${__xT("tXb5dJIhk7zauwOzk2JRk03_LR3F6xkTf7prytVhKfUYNEbtubeKhQQ2UyXo9RuKUkfABMcKkzrpT9LHnO_7ekS-h3o4giIEvYpOMB7A2aY2H403UmzRMTOZX_NxwRgW_LuYH7kS")}${h(row.p.content)}</pre></div>
            ${collision ? `${__xT("T3FXax7IeKgDNjRhP9QHqIYY8kQ5a0")}${plan.collisions.length}${__xT("vUKSheD7pWtVNxZ8")}${h(collision.name)}\n${h(collision.p.content)}</pre></div>` : ''}${__xT("XtilIHfRikVvk2oh547OmoQd9l3JW1lqM33Q1R7wJfFboJKsQwPAybmiAqJcKjo2_Lo4E104tTxDhIuZTENNtYoeQfk69AURRhnEIClAdzgVOZusORuTI2CrJi9n62v7HNk3ipVJ4dxHRqjFrNp-rNX-nHLfkSP0nCMYheQPZG6kqCP_nflJrXLGLGueqsPS")}${collision ? __xT("6dEJDsjj3f4YeK") : __xT("QCAxl8V2MDj")}</option>
                ${plan.collisions.length === 1 ? __xT("md2kSksKQS4hIOEgoQvY3tzOFV99TfdpRHW-e6HNDHHpASF19ynQDaYoAe3z-5IWFlUaeFVI9wGzw9rv7ADw-dubuXOuuaUrDlzso3L8Z9_Z13ke2rqEzWGXJsP8xMW9gBA") : ''}${__xT("GrOlH4cVqkRRZRIYyYT9ah52fNvzYtqjoJCdOeYAevCZsL-3R99Ahxytj1pipLblfLym4seJJnve4FK2rCVMZ_vVLOHR36vwVsMzhMeyy99Ox6IkDTbQxtCdsl_coGtSDA7GxQDDrwx1oLJ_4nyCBB8KSPakEcjnI0GTU5frpI9e-fTZvRXv994b7PSProq6EOfKs81ggegUT6m7G4H_oX1V2JEac_pYzgPj0ClL8OJb5orE4rA6epHTGvAUk3s7d7z2qZRfGfULZH51Lyp5EZ_1JnPDnhw5NamJEEyTcEzsbpBeA48kWNNCvcmL2WF0kePL9739QAcxked6dkbGCeF6bFyytxqciE6aOWL6FGLdZXb-qY4s2DstoVdsxLOIcjltBDjUrpz0Fyn04HUJd96l66gCHZocDDHvqraI1flRRxUUsKPaJOMHDwKGZEpY3bxojNG5GlJ6612jY7zGlO7dLHh-6kbVJrx4bMhFMavkIj45qSH9dBTEHgCyPyuG-grB-Bb0GYolwNbge5jTlpsZPk1-9uhJI0jjfq5RuRYntwUuXrJKHvXK0PCZrcy7SEs2U_MNVAE4vqKnSDy2ScpUHPHm5KCysTLIo8DK9GA4Fz")}`;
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
        [mode, group, anchor].forEach(pickers.attach);
        pickers.sync();
        group.onchange = mode.onchange = anchor.onchange = e => {
            plan.mode = mode.value;
            plan.groupId = group.selectedIndex < 0 ? null : group.value;
            if (e.target === group)
                plan.anchor = null;
            if (e.target === anchor)
                plan.anchor = anchor.value || null;
            plan.ready = false;
            changed = true;
            if (e.target !== anchor)
                positions();
            refresh();
        };
        detail.scrollTop = 0;
        find('#zu-next').onclick = () => {
            if (busy || scanning || editing)
                return;
            if (mode.value === 'keep' && group.selectedIndex < 0) {
                status.textContent = __xT("6KnF1SA71QxNOePKFDx");
                return;
            }
            plan.ready = true;
            changed = true;
            const next = visible.find(p => !p.ready) || visible[visible.indexOf(plan) + 1] || plans.find(p => !p.ready) || plan;
            if (!visible.includes(next)) {
                filter = __xT("vNFnf2");
                rebuild();
            }
            show(next);
            queue.querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest' });
        };
    }
    async function scan(preserve = false) {
        const serial = ++ticket;
        const active = () => serial === ticket && modal.isConnected;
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
            plans.forEach((p, i) => p.index = i);
            scanning = false;
            rebuild();
            show(plans[0]);
        }
        catch (err) {
            if (!active())
                return;
            scanning = false;
            source = target = null;
            refresh();
            detail.textContent = err.message;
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
    queue.onclick = e => {
        const btn = e.target.closest('[data-plan]');
        if (btn && !editing && !busy)
            show(plans[Number(btn.dataset.plan)]);
    };
    add.onclick = () => {
        editing = true;
        refresh();
        detail.innerHTML = `${__xT("RVofguhHqOvmtd_fqPJr0nczPHBiS8QVBUEzWncJoO1NOxJ53btrZhQjfJ277Rtl_yDvf2Dsq6Wrk-5rL8hI50B9aU5_BuSeZjNmIvG_fwXvdloJYCkdfdyeT57_BAW2w0x1cRW0uetqH-QSwtBpvQOWQn7pUKl9CS43uaRe2Y8c7iAUFygTZAPsfI_PE4-wCXlxfIgYzLfTqudyW_HkwYGmukjcDNFUwyTSC74aeXUOxz")}${source.rows.map((r, i) => `<label class="z-pick-row"><input type="checkbox" value="${i}" ${manual.has(r.id) ? 'checked' : ''}>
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
        if (editing)
            return show(current);
        if (!changed || confirm(__xT("Jplmo3_4X2udd1fLQhyWBK6r")))
            modal.remove();
    };
    save.onclick = async () => {
        if (busy || scanning || save.disabled)
            return;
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
    scan();
}
