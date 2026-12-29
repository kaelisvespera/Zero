import { T as __xT } from "../../textTable.js?v=1.2.0";
import { key } from "../../core/regex/rules.js?v=1.2.0";
import { getPresetRegexScripts } from "../../core/regex/scripts.js?v=1.2.0";
import { showBindPromptToRegexModal } from "./bindings.js?v=1.2.0";
import { transferSheet } from "./transfer.js?v=1.2.0";
import { writeRules } from "./write.js?v=1.2.0";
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
    const batch = () => {
        const row = current();
        return transferSheet(page, name, other, row && key(row.rule));
    };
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
