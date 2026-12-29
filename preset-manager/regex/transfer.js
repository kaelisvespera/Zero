import { T as __xT } from "../../textTable.js?v=1.2.0";
import { key, planTransfer } from "../../core/regex/rules.js?v=1.2.0";
import { caption, esc } from "../../shared/ui/controls.js?v=1.2.0";
import { getPresetRegexScripts } from "../../core/regex/scripts.js?v=1.2.0";
import { writeRules } from "./write.js?v=1.2.0";
const rulesFor = (pm, name) => getPresetRegexScripts(pm.getCompletionPresetByName(name));
export async function sendRules(pm, from, to, selected, expected) {
    if (!from || !to || from === to)
        throw Error(__xT("Vn0cOo9RH4-hm62lHa5_O_1A6z1"));
    if (!selected.length)
        throw Error(__xT("_VQX29yzYQtmcvQZ"));
    const plan = planTransfer(rulesFor(pm, from), rulesFor(pm, to), selected, expected);
    if (plan.overwriteCount && !confirm(`${__xT("a13")}${to}${__xT("MS4x8SlT")}${plan.overwriteCount}${__xT("sQ0xEt_vUaJDpwHVgWDPawmqQ4trZ6ckz6xq1sh_WoN-D2")}`))
        return;
    await writeRules(pm, to, plan.apply);
    toastr.success(`${__xT("IT812v_1kZz")}${selected.length}${__xT("2QdWd7NVLI9ro93s")}${esc(to)}${__xT("ar3")}`);
    return true;
}
export function transferSheet(page, source, target, preselect) {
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
