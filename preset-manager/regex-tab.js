import { T as __xT } from "../textTable.js?v=1.1.29";
import { caption, empty, esc, head, search, segments, selectSegment } from "./overview-ui.js?v=1.1.29";
import { getPresetRegexScripts, showBindPromptToRegexModal } from "./utils.js?v=1.1.29";
import { readView } from "./migration.js?v=1.1.29";
import { commitView } from "./pc-work.js?v=1.1.29";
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
const key = r => String(r.id || r.scriptName);
const rulesFor = (pm, name) => getPresetRegexScripts(pm.getCompletionPresetByName(name));
function indexRules(rules) {
    const ids = new Map(), names = new Map();
    const add = (map, k, r) => { if (k)
        map.set(String(k), map.has(String(k)) ? null : r); };
    for (const r of rules) {
        add(ids, r.id, r);
        add(names, r.scriptName, r);
    }
    return r => {
        const byId = r.id ? ids.get(String(r.id)) : undefined;
        const byName = r.scriptName ? names.get(String(r.scriptName)) : undefined;
        if (byId === null || byName === null || (byId && byName && byId !== byName))
            return null;
        return byId || byName;
    };
}
async function sendRules(pm, from, to, selected, expected) {
    if (!from || !to || from === to)
        throw Error(__xT("Vn0cOo9RH4-hm62lHa5_O_1A6z1"));
    if (!selected.length)
        throw Error(__xT("_VQX29yzYQtmcvQZ"));
    const source = indexRules(rulesFor(pm, from)), existing = rulesFor(pm, to), target = indexRules(existing);
    const updates = new Map(), append = [], bindings = new Map();
    for (const rule of selected) {
        const old = target(rule);
        if (!source(rule) || old === null || updates.has(old))
            throw Error(__xT("BJV7TL2PNLA8VqcusP0NqnssP86dES8wegFETqtt0V2ms7g7"));
        if (JSON.stringify(source(rule)) !== JSON.stringify(rule) || (expected && JSON.stringify(old) !== JSON.stringify(expected.rule)))
            throw Error(__xT("0RRO6wTjO9OitDIX8PjgkjjL_p5vG4wi"));
        if (!old) {
            append.push(rule);
            continue;
        }
        updates.set(old, rule);
        if (key(old) !== key(rule))
            bindings.set(key(old), rule.id || rule.scriptName);
    }
    if (updates.size && !confirm(`${__xT("a13")}${to}${__xT("MS4x8SlT")}${updates.size}${__xT("sQ0xEt_vUaJDpwHVgWDPawmqQ4trZ6ckz6xq1sh_WoN-D2")}`))
        return;
    const merged = existing.map(r => updates.get(r) || r).concat(append);
    await writeRules(pm, to, draft => {
        draft.extensions ??= {};
        draft.extensions.regex_scripts = structuredClone(merged);
        if (bindings.size)
            for (const p of draft.prompts || [])
                if (Array.isArray(p.bound_regex_ids))
                    p.bound_regex_ids = p.bound_regex_ids.map(id => bindings.get(String(id)) ?? id);
    });
    toastr.success(`${__xT("IT812v_1kZz")}${selected.length}${__xT("2QdWd7NVLI9ro93s")}${esc(to)}${__xT("ar3")}`);
    return true;
}
function transferSheet(page, source, target, preselect) {
    const { pm } = page;
    const box = page.sheet(__xT("QCuuPGp5Jfj"), `${__xT("KgImOByBNzfZ7EUD0sKYa61PW_VhkQMnNpJnCuBz8Ywti1XU6Dywtbab6jHBqAhX3AIol-mtOEO-GNXBbnM-uNI3TrYh10iVj8HhY3ch8OIh6YDokqv_QFWerCym6DC7Z_7Lekd_pHwIj5qirgOSVrFHpj8Y2AtOjzkS2HIkgRBrTHClNq8FIObpFKL8aXO5dAlavIKu64eCZugCfCpZduNaANyHEFvbGsoRnNO3QomL0I_W20T8cj8ysC3ZuPlIPREmcm6Iq2vrFGv0Y0F1wFEHd_gKjneZGYnsMJhtDIQELCHnpB9YmtVhGvSo93--2o50xEVVi-cdi-kiKmwb6rO3bzGnE7MjPzw_s2SoEN1NEhwtwx4ANkUr4kuYFz")}${page.options}${__xT("TO97TQgoJJvucC2dS0Gqu-g6yxYvhOxNKzw5Cu6BGmUHqF0PVHWGgn_zwg0AT1Y0iR6e90UVYNRZhUSvRJUeo-vKpXALb58YKtp5it3n6SiJNxn54V0Zy5wnSu7n3feoDCagRFnk4pRwoXch6IJSwfQnAgDcQRgHt9bfGlDefrKrYmFdUuNr3Jf7ms-4PEmIgTPXoRUpJFx0sRdWyU90fZb26VCj1xIugaL7svXM0HeRVd91KdhBZw8kA_ajdJ-HfZsBhMvoroP6ih34d3ijzuxGkynsqLLhpp7uK0iiv7KNEfbNxAEEMUZeogBMeVRH07h6RrbQd8aWyST400NnRCfGDJJcyFwuSxwlVulYf8slhD4eBywHpefxe3D2w4PTONVsfTB9GVS0U2eqKp8FnwxM0xUXpGz5kCnhjm--VHH4nP2mdLD9tgp9vSNq8JCMuZJRSHY6rbeVlYL40jGTfOU9YziunlIl5WEGuA4AJrbHEEO9UgE7Blk8J4KwMnac")}${page.options}${__xT("f9pTfhJUuVKhUv5dfXdjZvP-pt8mjARrAAj35guwFj2pWwEoqbJN25_TqBIfMelemDq4ClTeXllL76TgcSJX4MAoxb39RTlsjsNoEuRDeIjsbhm_jazUlhvAiVkv0wLcY5WbkhXWEvLUVBDznU_rT2xGYtHu637kj6IFhQ5Nbx66BkM_ipS-TvQz_Tjna-gn57R73iKBMWyMkwA7H3VqOYtCT1pEWOU7EnEIKR9dojaDfKrMubDT99naEv_E9N4Mpd-0_fzzy_oZHDH57bZjnTA_mscImYcAppweZg2AgeDkEzC0OZMvC7JFC9Ji13ztbtmagof0VCAdzJlXzq32UHCzcev3HXjFf2h2bYuawn47dzUv86Bv8DQJVIv3AERY7tN3WRzDYhgdNMsBlYWd3fEfKWRftjIqEBAYX2e0q_RF4NcbXsgk5QtW_WsYPqxZgFUjP20-CryKpJaTRV3oS7MWJSNUMrFhLaAnNotTpJxCymhUTMmGNIrucPN1SXa_vdkljgQR2WJcUekrF42ARZcPexGPWu58MqI2JREofLruh3PtcZr9rtiMkg6UNiNuP_947qXJnh__O0kexP5tGqShMwV9HIglkX7vew7KVnAyhQh4pEf2f9KwHjsD8RHXtDoznDruxTFyZeau0YNpEwOzTWgZ71cfVKfVy4T1aqG-wtnuDb5UInFGhhGunGhpNwwsK_kVDWgiesbEawU7nhRYyh2EKJWvXpavJ1iJzOplPy1M9wCv0yFfTjpk731Ggyjq-iWh6toe8YP7C35y4nvslhtF6NOWsf-4zCcYOF8BpObilyv2yI-wMgROU-0ASN-JhpRwZR4o_AAOwXHUUttVyJbR30BvSkFJNyESiu7XWLexjVvkKjKp5nMrBZ0Z1H00walcl1kxv7fFQIMuwvnJJriTn-deD9x")}`, __xT("85IPON6IFPmYGCmyIrdwChNEANjp0exHZsLzWINTocnojVgP_qCwny7tHzXQbu0cLClF6hxWHdaRpb9ZKQOXnKdPyifRjAZyifNKEyxuvDNWJnpPc4nF2VZsdyLBK1VCebacoVBH9V3EMcZePPo1nwd2HHFu5USEkjW"));
    const from = box.querySelector('[data-from]'), to = box.querySelector('[data-to]'), list = box.querySelector('[data-rules]'), q = box.querySelector('input[type=search]');
    from.value = source;
    to.value = target;
    let rules;
    function load() {
        rules = structuredClone(rulesFor(pm, from.value));
        list.innerHTML = rules.map((r, i) => `<label class="list-row"><input type="checkbox" data-rule="${i}" ${from.value === source && key(r) === preselect ? 'checked' : ''}>${caption(r.scriptName, r.findRegex)}</label>`).join('') || __xT("iRxy8jddobc1cF5NH5km20");
        q.value = '';
    }
    const sync = () => { box.querySelector('[data-send]').disabled = !from.value || !to.value || from.value === to.value; };
    load();
    sync();
    from.onchange = () => { load(); sync(); };
    to.onchange = sync;
    box.querySelector('[data-swap]').onclick = () => {
        [from.value, to.value] = [to.value, from.value];
        for (const field of [from, to])
            field.dispatchEvent(new Event('change', { bubbles: true }));
    };
    q.oninput = () => { const query = q.value.trim().toLowerCase(); for (const row of list.children)
        row.hidden = !row.textContent.toLowerCase().includes(query); };
    const visible = () => Array.from(list.querySelectorAll('label:not([hidden]) input'));
    for (const b of box.querySelectorAll('[data-pick]'))
        b.onclick = () => {
            const fields = visible(), start = fields.findIndex(i => i.checked), last = fields.findLastIndex(i => i.checked);
            if (b.dataset.pick === 'range' && start === last)
                return toastr.info(__xT("ujkeGwwr0S-eQcN5ULGMBK"));
            for (const [i, el] of fields.entries())
                el.checked = b.dataset.pick === 'all' || (b.dataset.pick === 'invert' ? !el.checked : i >= start && i <= last);
        };
    box.querySelector('[data-send]').onclick = () => page.save(async () => {
        const selected = visible().filter(i => i.checked).map(i => rules[i.dataset.rule]);
        if (await sendRules(pm, from.value, to.value, selected)) {
            page.dismiss();
            page.refresh();
        }
    });
}
export function installRegexActions(page, name, rows) {
    const { pm, state: s } = page;
    const current = () => rows.find(row => row.key === s.key);
    const change = op => page.save(async () => {
        const row = current();
        if (!row)
            throw Error(__xT("_VQX2hHoi8WxhqQZ"));
        const id = key(row.rule);
        if (op === 'bind')
            return showBindPromptToRegexModal(row.rule, name, page.refresh);
        if (op === 'delete' && !confirm(__xT("3-KptaTl") + row.name + __xT("oHGUAB2ZUabFtsr5Y-9WcJx1y66HOpzT")))
            return;
        await writeRules(pm, name, draft => {
            const rules = getPresetRegexScripts(draft), matches = rules.filter(r => key(r) === id);
            if (matches.length !== 1 || JSON.stringify(matches[0]) !== JSON.stringify(row.rule))
                throw Error(__xT("pDTSQuQ4L-TACelw1hm9SvVF"));
            const i = rules.indexOf(matches[0]);
            if (op === 'delete') {
                rules.splice(i, 1);
                for (const p of draft.prompts || [])
                    if (Array.isArray(p.bound_regex_ids))
                        p.bound_regex_ids = p.bound_regex_ids.filter(k => String(k) !== id);
            }
            else {
                const j = i + op;
                if (!rules[j])
                    throw Error(__xT("3bxOg_uz-KXSpL_9"));
                [rules[i], rules[j]] = [rules[j], rules[i]];
            }
        });
        page.refresh();
    });
    const other = page.names.find(n => n !== name);
    const batch = () => transferSheet(page, name, other, current() && key(current().rule));
    const create = () => {
        const box = page.sheet(__xT("PA563VvcJfj"), __xT("mk1mWsYkRTbo-ylxO5Y1qCVoYKhXL6ClalrF4lWJj7ZEgSUyH54Ub9YK5VcrtFMEwoyYay-gXAaPJO6QHzDAohKzqtwWpM1XCGCEj7O_a8MLXLfCpMuj87LI9mHQMBMEauUXIq3Pp6Va5HF23ZdiaF6InqwqSDePOAKH6p5I_uGxE2QYlj2PVqGCgOu_UKBdAM_U7nTbkdNz0BgSAVy77sbTeowwHm04DvNc0-sksK0aBUF3jWMLbWwl09-rPUzmGqva01IiomFFtg9D1DrGltySGPnjai_oVTp3iXAysUFA3tUgqyO7SZ0R3khW7wL5sjmIepWDpF571BvUA9I-FNETQatd6SDjjXav40yXVWUT2zk3jvwen5DDZo5SGXWozlskgTBmhUSQe9bWZP-h5YORotCVxPphEcjOEhihs9gdyw5XfRu87l437l3nAAR20lMmMZHdnV1uPCRUcfBXfckX2axD9gxDA5j2ZLaMS_NWdQTSRufaw4bemymr6xq8Z3B5banf26fQrnp9_SSGNeBlljNmxNAlPb5clh8YkNkf_xmqymH5kyLs2LyfQH9DcYaZCqAQjsRp9XMt3n7yTwIVxlXuRgG5bVCWfhEiP6HOIlXsPuriXr2O-DZ2PYiI256QB_z_nO_ysXpXpd00rhZA6MLqwvaoGGA_k2ANBn7MfYcWE6LPpBoJ0cpg9E08_-N6XIpTlqzpsHrqy_0rBQ-aPFJTLI08_Jb_JmJTq8tF5N3SnjvtvjBeYvuNV_LAB-ZQOMlBB48D9cEDMTzewBCkSheOo__zWegh3pmuHOPgaPNJgupszlwwR0mfzUwxYt3g-T04qCPz-l6K4sS16AwMLnHl4jcs9h4Em0"), __xT("I3GJpMfKUuK8clL34N9Ai8JM8esdfDImtFOaA6pIPzXKNSFU8A0924uZwaaWnG6CGOFuQ-9xx_LMK2a_ftH0-alv4MjKrR-mG32KatUbaVO-sP5J0cg3nFe-nmVRQgYcULJXiB3KVdJ27721p-1zEIqf2sIhoJNG"));
        box.querySelector('[data-new]').onclick = () => page.save(async () => {
            const scriptName = box.querySelector('[data-title]').value.trim(), findRegex = box.querySelector('[data-pattern]').value;
            if (!scriptName || !findRegex)
                throw Error(__xT("_rCUgliZHSt_jDNkQw6j-WWrmhPwM0"));
            const parts = findRegex.match(/^\/([\s\S]*)\/([a-z]*)$/i);
            new RegExp(parts?.[1] ?? findRegex, parts?.[2] ?? '');
            const rule = { id: crypto.randomUUID(), scriptName, findRegex, replaceString: box.querySelector('[data-replacement]').value,
                disabled: !box.querySelector('[data-enabled]').checked, placement: [2], trimStrings: [], markdownOnly: true, promptOnly: false, runOnEdit: true, substituteRegex: 0, minDepth: null, maxDepth: null };
            await writeRules(pm, name, draft => {
                draft.extensions ??= {};
                const rules = draft.extensions.regex_scripts ??= [];
                if (rules.some(r => r.scriptName === scriptName))
                    throw Error(__xT("Vd-1OKmzN7urENS4I41"));
                rules.push(rule);
            });
            s.query = '';
            s.enabled = 'all';
            s.key = rule.id;
            page.dismiss();
            page.refresh();
        });
    };
    const bind = () => change('bind');
    page.actions.push([__xT("PA563VvcJfj"), create], [__xT("QCuuPGp5Jfj"), batch, !other], [__xT("k_GT_eHyF9x"), bind], [__xT("-RouPfvcJfj"), () => change(-1)], [__xT("-FouPfvcJfj"), () => change(1)], [__xT("V604RVvcJfj"), () => change('delete')], [__xT("1a-ICfvcJfj"), page.redraw]);
    return { create, bind, receive: () => transferSheet(page, other, name) };
}
function comparisonRows(left, right) {
    const lookup = indexRules(right), reverse = indexRules(left), used = new Set(), rows = [];
    const props = ['scriptName', 'findRegex', 'replaceString', 'placement', 'disabled', 'markdownOnly', 'promptOnly', 'trimStrings', 'runOnEdit', 'substituteRegex', 'minDepth', 'maxDepth'];
    const add = (a, b, conflict) => {
        const changes = a && b ? props.filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k])) : [];
        const type = a && b ? 'both' : a ? 'onlyA' : 'onlyB';
        const status = conflict ? __xT("0hC9g5O3dJB") : a && b ? changes.length ? __xT("U2umz6UW") : __xT("83wYW2") : a ? __xT("dygOliiT") : __xT("dygOliMT");
        rows.push({ a, b, type, status, changes, conflict });
    };
    for (const a of left) {
        const b = lookup(a);
        const conflict = b === null || reverse(a) !== a || !!b && reverse(b) !== a;
        if (b && !conflict)
            used.add(b);
        add(a, conflict ? undefined : b, conflict);
    }
    for (const b of right)
        if (!used.has(b))
            add(undefined, b, reverse(b) !== undefined || lookup(b) !== b);
    return rows;
}
function bindings(preset) {
    const map = new Map();
    for (const p of preset.prompts || [])
        for (const id of Array.isArray(p.bound_regex_ids) ? p.bound_regex_ids : []) {
            const k = String(id);
            if (!map.has(k))
                map.set(k, []);
            map.get(k).push(p.name || p.identifier);
        }
    return map;
}
function scopeOf(rule) {
    const names = { 1: __xT("9kdqD1Fq3fA"), 2: __xT("V3iFNrFq-VA"), 3: __xT("JaAqDyIXhxW"), 5: __xT("472PqQ8w"), 6: __xT("C_Hg02") };
    return [...(rule.placement || []).map(id => names[id] || __xT("nybmjSlT") + id),
        rule.markdownOnly && __xT("dygL8hsU"), rule.promptOnly && __xT("zNodDRX1sAr"), rule.runOnEdit && __xT("J8H9gsTHl_4sZz")].filter(Boolean).join(__xT("3FDRl_lT")) || __xT("NKkNn5s1");
}
export function compareRules(page, a) {
    const { pm, main, picker, mobile, state: s } = page;
    const b = page.pick('regexTarget', a);
    const field = (side, id, n) => `<label class="field-inline"><span class="field-label">${side}</span>${picker(id, __xT("NML-Nwrzcpj7sz") + side, n)}</label>`;
    const names = { a, b }, pair = JSON.stringify([a, b]);
    if (s.rulePair !== pair)
        Object.assign(s, { rulePair: pair, ruleFilter: 'all', ruleQuery: '', ruleKey: null });
    const valid = b && a !== b;
    main.classList.add('z8-regex-compare');
    main.innerHTML = `<div class="control-bar">
        ${field('A', 'regex', a)}${field('B', 'regexTarget', b)}${__xT("zz7ILP8rXCwqiZZyZLz4ByTSR1IIoX-PqSvNUq1LUoW6cnd8gSJn9f826ftlp2J3u4mf9pq-toJHGzR1GqhAyQnE0p-R88u8mF0NlP8I0Ah97GQWGQjhzj3EsPZgZFIzALUE3CKFUdqYdnbiA00JNwWweHC4qZ_X_GRtfT4e_1mLJd-9lMNyZ0La1x4G9vTc9WaxUXKvDBPA86TdTgWaRmmGqnMuSeLzd3zq85wKK6xm17mJqSU9T36py3GaPnfDSjXj8lSlaMVzKqtCZIjJeDlFtnyrkcCtCj-ZhAl7MGzynNuBEG0SWt0pioePzZ6Uh86ySGxLNjr")}${valid ? '' : 'disabled'}${__xT("A32ZvMFUPK9vlKjjLk8JzEhE2c8p2lXE2HUvSwHpmfgTEYLoRXFZk9nS-Qn0JAqJpIQXMPiSHO5wz6uAU65UUW0J6Ur-j4LJc22guR2tXX8JJ4bZjhVS7wHGV6Zc9w5R5vynkYY8FJ9K4IM51uIzNbwInZMQYCZB5Z6T0W31MT1Y2DzgvM3ar5AZTL36hxxwzBlH1i1PX8aibfp1X9BMeYMzI5mim5s6B-ipbh6RtqZ-XKg6-_QFdEjwFDP_nNqY9C7FxFGiCNAvpcjostBNJ68LAyPpV9vI-ntCzikw_6np1IX4RTvdfBed6rluMjsobqFFKd_aCdPCj8HA_YEjPRtUqy8qvI6yvYYS71QzA0rgVH49lvNAnrD7rakMWWCriVEiLpMSnwf9oAvuNPU_gRrWKq58XDMyqbUy2PdNAQ4uYIFX_gahHLQPjWdCz5Mu5to-5HPUbbhbEy9O4Nd5i228ynTaVeiz3ncwRGhUGbzIyAASFMZ")}${segments('filter', [['all', __xT("vNFnf2")], ['onlyA', __xT("dygOliiT")], ['onlyB', __xT("dygOliMT")], ['both', __xT("rup5hK")]], s.ruleFilter)}${__xT("8n_LL92JO9DgMELz6wXNGye7zXEyefajjzDeWnpMkbWJ28rgM9mMnyVixcW66FWEID_2S6mV5Iar1BvO3uFVWZfiALQ2I2jHUp2nO9QsahyVUvOvj2k17-YIoMU1n6W495IA5gT2S3a51Z01hx6ZH5cAjihoh-Gy0ZfSEcqvcfq-5kvywqbLMrPOMVuQRlzYhEFGhJ_Rn3i8ESNK3bWvas-t-grecQHuWbnYhSdkTQrWITyNxcMbTY30PsROt2qrkw0Kxc12_VxualNT_P1LkWq0r_yh30P5Jof7gOKwTWshEmab-bo-BRVZIYVGxXYgmViRGjkjgZzKwo0kqrU7wcP4VyuicNss0AhAirIg-QG4Fubcm57uPkxAFAN79htn7heplXU2QJGOPNwL_tmygiiumMWWylti6LCCSWcoPABgwlSnYJBFsSkWxn1H7OeuBZ-Y7hUU7cI3mU90")}${esc(s.ruleQuery)}"></div>
        <div class="list-rows"></div></section>
        <section class="group-panel" data-detail ${mobile ? 'hidden' : ''}></section></div>`;
    const list = main.querySelector('.list-rows'), pane = main.querySelector('[data-detail]');
    main.querySelector('[data-single]').onclick = () => { if (page.mayLeave()) {
        s.comparing = false;
        page.redraw();
    } };
    main.querySelector('[data-swap]').onclick = () => {
        if (!page.mayLeave() || !valid)
            return;
        page.select('regex', b);
        page.select('regexTarget', a);
        page.redraw();
    };
    if (!valid) {
        list.innerHTML = empty(__xT("Vn0cOo9RH4-hm62lHa5_O_1A6z1"));
        pane.hidden = true;
        return;
    }
    const receive = () => transferSheet(page, b, a);
    main.querySelector('[data-import]').onclick = receive;
    page.actions.push([__xT("QCAxl6WkPcz"), receive], [__xT("QCAxl6WkP1z"), () => transferSheet(page, a, b)], [__xT("1a-ICfvcJfj"), page.redraw]);
    const left = pm.getCompletionPresetByName(a), right = pm.getCompletionPresetByName(b);
    const bound = { a: bindings(left), b: bindings(right) };
    const rows = comparisonRows(structuredClone(getPresetRegexScripts(left)), structuredClone(getPresetRegexScripts(right)));
    const rowKey = row => row.identity ??= JSON.stringify([!!row.a, key(row.a || row.b)]);
    let selected, scroll = 0;
    function side(which) {
        const rule = selected[which], label = which.toUpperCase(), other = which === 'a' ? 'B' : 'A';
        const title = label + __xT("3FDRl_lT") + names[which];
        const start = `<section class="z8-side"><div class="panel-meta" title="${esc(title)}">${esc(title)}</div>`;
        if (!rule)
            return start + empty(__xT("yFuLOHvpCvG8JKwY3KIm20")) + '</section>';
        const links = bound[which].get(key(rule)) || [];
        const line = (label, text, changed) => `<div class="form-row"><span class="field-label${changed ? ' st-warn' : ''}">${label}${changed ? __xT("2Q55hRD7Y8rtQJdX") : ''}</span><div class="preview-block mono">${esc(text)}</div></div>`;
        const differs = k => selected.changes.includes(k);
        const more = [['trimStrings', __xT("qRAllHd3efr")], ['substituteRegex', __xT("mGF58OUA")], ['minDepth', __xT("OASt3CHBbVW")], ['maxDepth', __xT("OASC_qHBbVW")]];
        return start + `<div class="z8-rule-view form-stack">
            <div class="z8-rule-title"><b>${esc(rule.scriptName || rule.id)}</b>
            <button class="z4-switch${rule.disabled ? '' : ' is-on'}${__xT("3LmsfWNg0wZAs1hBdYSKc8zkyVu2h-iDH7pP2WtCujrcnLz6baXZZhjH6iFA7-1W8i151QYi7fod3wMetdB")}${label}${__xT("eQGI5-yhN0DZJM6w6ekpyEN1GTdbDWvPf2qwA845_Fuo6lfeo-x")}${!rule.disabled}" data-enable="${which}" ${selected.conflict ? 'disabled' : ''}></button></div>
            ${line(__xT("z18TRlZKcpxHw0"), rule.findRegex || __xT("UVbYfa0x"), differs('findRegex'))}
            ${line(__xT("ezz-nbsw"), rule.replaceString || __xT("UVbYfa0x"), differs('replaceString'))}
            ${line(__xT("FprpCkFu04x"), scopeOf(rule), ['placement', 'markdownOnly', 'promptOnly', 'runOnEdit'].some(differs))}
            ${more.filter(([k]) => differs(k)).map(([k, t]) => line(t, JSON.stringify(rule[k] ?? null), true)).join('')}
            <div class="panel-meta">${links.length ? __xT("IT8rZ1XUkZz") + links.length + __xT("uwoibGsx8db7sz") + esc(links.join(__xT("hr3"))) : __xT("AnZ9PBlG9J9Ze2")}</div>
            </div><div class="z8-rule-ops">
            ${selected.conflict ? __xT("_rCHe8T3mltBti7jcw4pfmGu_9UXZ0") : `<button class="z4-more" data-test-rule="${which}${__xT("Ea8Gq2iHIPEwK-HFDFt1st_RRYq2jSdNtKEQwLA1eIx71P2z8uuY4clrZhaywI0yflBF1k9okrzckAwOB_qau2HBhP79z8JX3ZFCI12h1Pbb70SBQPQx-NFS2bCpWcdypOJkeCogoKgpPO9P8YU2BEs6bNxeH8W7vRNeKnTOpjA")}${which}${__xT("UFVu699Y4Ql6QVXNWCR5hlAgNXCG2or1C7_xq1fjuCU_M0NyoQDKE_4JCcBBFzZRVZUgs2mVYPG1oxzkN6QzUnGyqiz10tpOm-pa-kCxkWvlER3ixLHTccbnfHwAc77op747nzkQBUzHjYKty5KMYoqZR0YhOXOOGJvP8tZYv7-S_ashFY5upnk_qXKlysxWp4QzmBfxWGz0kEIqwVWQVPp_6Br")}${which}${__xT("2ha_a4RIb22XNklXNrqWlr7beW4ujz")}${label}${__xT("VoE12ed3kZz")}${other}${__xT("ufG3oIWlEj27sz")}${other}</button>`}</div></section>`;
    }
    function close() {
        pane.hidden = true;
        list.parentElement.hidden = false;
        main.scrollTop = scroll;
        list.querySelector('.is-selected')?.focus({ preventScroll: true });
    }
    function show(i) {
        selected = rows[i];
        if (!selected) {
            pane.innerHTML = empty(__xT("zo615rLF1p0sj-QQlv_-AuJ7jvImZ2"));
            return;
        }
        s.ruleKey = rowKey(selected);
        list.querySelector('.is-selected')?.classList.remove('is-selected');
        list.querySelector('[data-rule-row="' + i + '"]').classList.add('is-selected');
        pane.innerHTML = head(__xT("yUnB0-j7SQgsdjxonZ2") + selected.status, mobile ? __xT("I-SZ2SVwlR9dGXSdWx3NI3d73EhIhAtru4jiepUISkM8KXlfU9lo8W3AZx5cHfozdb1DRptLBwkW3tkZachyC-AG60dFyl9JYaszMuqSxiaftIV1Ob49mWTLQ60") : '') +
            `<div class="panel-body z8-pair">${side('a')}${side('b')}</div>`;
        pane.hidden = false;
        if (mobile) {
            scroll = main.scrollTop;
            list.parentElement.hidden = true;
            main.scrollTop = 0;
        }
    }
    function draw() {
        if (mobile && !pane.hidden)
            close();
        const visible = [], query = s.ruleQuery.toLowerCase().trim();
        for (const [i, row] of rows.entries()) {
            if (s.ruleFilter !== 'all' && s.ruleFilter !== row.type)
                continue;
            if (query && !(row.search ??= [row.a, row.b].flatMap(r => [r?.scriptName, r?.findRegex, r?.replaceString]).join('\n').toLowerCase()).includes(query))
                continue;
            visible.push(i);
        }
        main.querySelector('.panel-meta').textContent = visible.length + __xT("Wi0uhK");
        list.classList.toggle('z4-list-big', visible.length > 60);
        list.innerHTML = visible.map(i => {
            const row = rows[i], r = row.a || row.b;
            return `<button class="list-row" data-rule-row="${i}">${caption(r.scriptName, r.findRegex)}
                <span class="row-aside${row.conflict || row.changes.length ? ' st-warn' : ''}">${row.status}</span></button>`;
        }).join('') || empty(__xT("zo615rLF1p0sj-QQlv_-AuJ7jvImZ2"));
        if (!mobile)
            show(visible.find(i => rowKey(rows[i]) === s.ruleKey) ?? visible[0]);
    }
    search(main.querySelector('input[type=search]'), q => { s.ruleQuery = q; draw(); }, page.signal);
    main.querySelector('.segmented').onclick = e => {
        const btn = e.target.closest('[data-filter]');
        if (btn) {
            s.ruleFilter = btn.dataset.filter;
            selectSegment(btn);
            draw();
        }
    };
    list.onclick = e => {
        const btn = e.target.closest('[data-rule-row]');
        if (btn && !page.busy)
            show(+btn.dataset.ruleRow);
    };
    pane.onclick = e => {
        const btn = e.target.closest('button');
        if (!btn || page.busy)
            return;
        if (btn.hasAttribute('data-list'))
            return close();
        const { moveRule, enable, bind, testRule } = btn.dataset;
        const which = moveRule || enable || bind || testRule, other = which === 'a' ? 'b' : 'a';
        const name = names[which], rule = selected[which];
        if (!rule || selected.conflict)
            return;
        if (testRule)
            return page.go('regex', { field: 'regex', name, key: rule.id || rule.scriptName });
        if (bind)
            return showBindPromptToRegexModal(rule, name, page.refresh);
        page.save(async () => {
            if (enable) {
                await writeRules(pm, name, draft => {
                    const current = indexRules(getPresetRegexScripts(draft))(rule);
                    if (!current || JSON.stringify(current) !== JSON.stringify(rule))
                        throw Error(__xT("pDTSQfdeL-SEC-lw1hm9SvVF"));
                    current.disabled = !rule.disabled;
                });
            }
            else if (!await sendRules(pm, name, names[other], [rule], { rule: selected[other] }))
                return;
            page.refresh();
        });
    };
    draw();
}
