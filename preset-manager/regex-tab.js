import { T as __xT } from "../textTable.js?v=1.1.28";
import { caption, esc } from "./overview-ui.js?v=1.1.28";
import { showBindPromptToRegexModal } from "./utils.js?v=1.1.28";
import { getPresetRegexScripts, migrateBoundRegexes } from "./utils.js?v=1.1.28";
import { readView } from "./migration.js?v=1.1.28";
import { commitView } from "./pc-work.js?v=1.1.28";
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
}
export async function sendRules(from, to, ids) {
    if (!from || !to || from === to)
        return toastr.info(__xT("Vn0cOo9RH4-hm62lHa5_O_1A6z1"));
    const pm = SillyTavern.getContext().getPresetManager('openai');
    try {
        const src = pm.getCompletionPresetByName(from);
        const dest = structuredClone(pm.getCompletionPresetByName(to));
        const wanted = ids && new Set(ids);
        const selected = getPresetRegexScripts(src).filter(r => !wanted || wanted.has(String(r.id || r.scriptName)));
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
        return true;
    }
    catch (e) {
        toastr.error(esc(e.message));
    }
}
const key = r => String(r.id || r.scriptName);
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
    const batch = () => {
        const other = page.names.find(n => n !== name);
        const box = page.sheet(__xT("QCuuPGp5Jfj"), `${__xT("XX1tAN8xtV6rqxQh1qXmqDSb6qFo98Duf4nWuNMcc5or4j8-qg0voi6pV6fgmzwCQdGqPoC8TawxpLMN8JMkGH2D2eEhODTO-9RzGSwC2S-uniFxA5ZUFiWSsa47MPyJi8TDvraiYdOLIoR-Yp3Aue7eY1xHdGl66jEi2zGnPousGl3Eb6xq8P9KfI06uJMiYX9stHyKNHe3o6pav071MkndCacyM2")}${page.options}${__xT("vbqO1S6isbnDt3Lgx7Tqy3cEpX7NdHt3DsQL5CSee0VgDM15821c4Pm4Ndwm9Q4_G5mMY2AKLk8HSBVhGYtzaRk_L7YOWiYGRx1WKS8i_n1H0ZUtktF5okjMeKTdeL0g5WgLTqR5Rm4W0w4JyZom96y3UQJTXkIxvEf_fyRatQBpHZKTqz6ijFSbiax03glIpl_ICB-vwLAtHX8M4qKNviiasCBj7Sunli-Eri9-fUuJVaOAQiCKudB6dzPec-s24h6T258RrQOvteSmm5pFD9KQDwGx5Qe6k63rooMNrNxCKJI2JhuXdyydFM5FoAv5CAC_sAvuowma8KMemiJTULOI4dwZQwjx92DUEtNg7bB")}${page.options}${__xT("qHtHzbtpARb_nFEwFIAc85LY-X6iltMn1iEEaTE8JaRZfwXx76YgWonSJ7n1iQw4fywIkCyC8HENUJ5S6Qo4t_JLmoeQa6vP_oamlZgtmqWNwzLBJa-KkLExtQC4BqQ5PJHWmRwWWakR_SyOc2NO2SnoS3Vw1Lo0b0wAcWZ9df2xv0DzCiVKtXihU-_9JWwabAezmbj3v-IMEQb5CAbtMZRguCXM_DXTn-qqYOMbuXr1HeY0yYeunxBVQKVDJP3lZBUCBT9_pJ5ohjYQaS9I_HTsjzW5GyV_-YFs7YD2jhDzy77Jem7J-DQm-wBV1-yY1ByB17XdO79xxaPvhTqEOy_PvxLW4aVYRxxHWCtGQv77PvJZMeoOdYmqP-0Njl0KeP1ZnT5LlBNVuJ8NIDRjuqiE3IIg26-lnxHA2NpH_41iv_aIy50d8iNsPUcBrZ84cAJawXHW3B4bBHZttz6Se0z7lESkvSeni5o1GG_hiPglv60_MuWjf7Yw898BRR2-fX8jikbZNHXBe8rhczEB6VRGpJvbGmTAppvYD2IlcgR2VYwQ2pXDF_JwCVpCC-6vcoBmGwW5Q4hz6DfqFzVoMwpX-ikChG-shSek6u_AcsrhmYDPXvVh8YgE74tIcV91fLLUkqCNW-WwcsqqwgGC4oc_GnKJrDAuEiYZO_zezBXQbY0gkr5kbhnPbitS7U0wTjuZYDE6rzf_zIHXXL7Drm4-9DU-ffZCpN1AqganN8sgGr2-GWegd3tC6YYH-p1f-Lhxs0J-Ac4i3Mvm4ZGmkRLcPKR32kXEAhTbRGp5PPnjYtQwopIzU9UeSMlEn-yboitwIkk2GzCANr1aO_Ns_IZ8vif-IUSIgSiAkxdNUJpKDsSnsiCBgTCG2WeHknQBwCWORQ8tCHPl3LHoIpFL-CHAPyeg1Smzi2yXhD8cbYc")}`, __xT("85IPON6IFPmYGCmyIrdwChNEANjp0exHZsLzWINTocnojVgP_qCwny7tHzXQbu0cLClF6hxWHdaRpb9ZKQOXnKdPyifRjAZyifNKEyxuvDNWJnpPc4nF2VZsdyLBK1VCebacoVBH9V3EMcZePPo1nwd2HHFu5USEkjW"));
        const from = box.querySelector('[data-from]'), to = box.querySelector('[data-to]'), list = box.querySelector('[data-rules]'), q = box.querySelector('input[type=search]');
        from.value = name;
        to.value = other;
        function load() {
            const rules = getPresetRegexScripts(pm.getCompletionPresetByName(from.value));
            list.innerHTML = rules.map(r => `<label class="list-row"><input type="checkbox" data-rule="${esc(key(r))}" ${from.value === name && current() && key(r) === key(current().rule) ? 'checked' : ''}>${caption(r.scriptName, r.findRegex)}</label>`).join('') || __xT("iRxy8jddobc1cF5NH5km20");
            q.value = '';
        }
        load();
        from.onchange = load;
        box.querySelector('[data-swap]').onclick = () => { [from.value, to.value] = [to.value, from.value]; load(); box.querySelectorAll('select').forEach(f => f.dispatchEvent(new Event('change', { bubbles: true }))); };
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
            const ids = visible().filter(i => i.checked).map(i => i.dataset.rule);
            if (!ids.length)
                throw Error(__xT("_VQX29yzYQtmcvQZ"));
            if (await sendRules(from.value, to.value, ids)) {
                page.dismiss();
                page.refresh();
            }
        });
    };
    page.actions.push([__xT("PA563VvcJfj"), () => {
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
                s.key = rule.id;
                page.dismiss();
                page.refresh();
            });
        }], [__xT("QCuuPGp5Jfj"), batch, page.names.length < 2], [__xT("k_GT_eHyF9x"), () => change('bind')], [__xT("-RouPfvcJfj"), () => change(-1)], [__xT("-FouPfvcJfj"), () => change(1)], [__xT("V604RVvcJfj"), () => change('delete')], [__xT("1a-ICfvcJfj"), page.redraw]);
}
