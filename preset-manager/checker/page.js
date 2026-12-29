import { T as __xT } from "../../textTable.js?v=1.2.0";
import { inspectStructure } from "./integrity.js?v=1.2.0";
import { Checker } from "./index.js?v=1.2.0";
import { getPresetRegexScripts } from "../../core/regex/scripts.js?v=1.2.0";
import { getPresetPrompts } from "../../platform/preset-api.js?v=1.2.0";
import { entryChecks, inspectIssue, installCheckTools } from "./tools.js?v=1.2.0";
import { head, empty, segments, esc, selectSegment } from "../../shared/ui/controls.js?v=1.2.0";
import { renderGroups, groupTools } from "../../shared/ui/group-list.js?v=1.2.0";
import { GroupManager } from "../../core/groups/manager.js?v=1.2.0";
function diagnostics(raw, local, prompts) {
    const locations = [], checks = inspectStructure(raw, local, locations);
    const data = [];
    if (!checks)
        data.push({ name: __xT("GFmscVsp64sRJKuN9OJwe0"), issue: true, sub: __xT("6KcOs7W5O8L2n0pvAwZ") });
    for (const [name, problems] of checks || []) {
        if (!problems.length)
            data.push({ name, sub: __xT("AnZ9NEmYeWxqw2") });
        problems.forEach((sub, i) => {
            const loc = name === __xT("NMddD4nGsD0_Rz") ? locations[i] : null;
            data.push({ name, sub, issue: true, entry: loc && raw.prompts[loc.index] });
        });
    }
    const { xml, allVars } = Checker.performCheck(prompts);
    if (!xml.length)
        data.push({ name: __xT("sQd3h2Y7gx-DcZPp"), sub: __xT("ytBbeSashNsj-iukqCoZtErpXvzxN0") });
    for (const row of xml)
        data.push({ name: row.name, sub: row.errors.join(__xT("3FDRl_lT")), issue: true, entry: row.entry, xml: row });
    if (!allVars.length)
        data.push({ name: __xT("66FtTAdC6D3"), sub: __xT("AnZ9NEmYeWxqw2") });
    for (const v of allVars) {
        const first = Object.values(v.occurrences).find(x => x.length)?.[0];
        data.push({ name: __xT("WrcSRisx8db7sz") + v.name, issue: v.isProblem, entry: first?.entry, variable: v,
            sub: `${__xT("FltF_AgNkZz")}${v.initCount}${__xT("2QrW53BdnIFVofb8")}${v.setCount}${__xT("2QrW53BdyLk1oVb8")}${v.addCount}${__xT("2QrW53Bdl2Zqowb8")}${v.getCount}${__xT("WiOuaK")}` });
    }
    for (const rule of getPresetRegexScripts(raw)) {
        const rawPattern = String(rule.findRegex ?? '');
        const parts = rawPattern.match(/^\/([\s\S]*)\/([a-z]*)$/i);
        let bad = !rawPattern;
        try {
            new RegExp(parts?.[1] ?? rawPattern, parts?.[2] ?? '');
        }
        catch {
            bad = true;
        }
        data.push({ name: bad ? __xT("0azz2qd4Z8Gk-kCk") : rule.disabled ? __xT("ZQ0ZQ2cItjGCEmrlwa1VORa5BsK") : __xT("euAtGCoahw9RjRIEeOvgl2"),
            target: 'regex', key: rule.id || rule.scriptName, issue: bad || rule.disabled,
            sub: __xT("NML-Nesx8db7sz") + rule.scriptName + __xT("3FDRl_lT") + (bad ? __xT("GJmpKsAHiZMIEY2dFoEBgBSnI3tCnTyibODUMOVAjj8xu-c0") : rule.disabled ? __xT("CZsTNelmBBhCeK") : __xT("UDgoFN4gyGbn30kjAYrPiO0e")) });
    }
    entryChecks(data, raw, prompts);
    return { data, allVars };
}
export async function checkPage(page) {
    const { main, picker, pick, pm, signal, redraw, state: s } = page;
    const name = pick('check');
    main.innerHTML = `<div class="control-bar">${picker('check', __xT("JvsxCdvPyhr"), name)}</div>
        <section class="group-panel">${head(__xT("fj8TNCOiK8L4IsOP"), '<span class="panel-meta num"></span>')}
        <div class="list-rows">${empty(__xT("NMLolHm0CJW3Fz"))}</div></section>`;
    const prompts = await getPresetPrompts(name);
    if (signal.aborted)
        return;
    const { data, allVars } = diagnostics(pm.getCompletionPresetByName(name), SillyTavern.getContext().extensionSettings.zero?.groups?.[name], prompts);
    const issues = data.filter(x => x.issue).length;
    s.filter ??= issues ? 'issues' : 'all';
    main.querySelector('.control-bar').insertAdjacentHTML('beforeend', segments('scope', [
        ['issues', __xT("mHWATxZzYPbCsz") + issues + ')'], ['all', __xT("tAYOKBCEK8L1N4A8") + data.length + ')']
    ], s.filter) + `${__xT("MoEYOgYMwv7oP4EbqQUG3sNYvqc4gov8rz5IdOHkklmedNVGtNapkBjKAFimrxk-eYL95DDOho57t0cgabFW1KLr5u_5YzWLkVSoN8v1s4MZVRbAZpg8Jslc0XQf7xaj_3xVDM949Ek6hvKSxXLRZu45")}${issues}${__xT("f5GXp89qu94G9B85W_SSXbfq8z1fT66x")}`);
    const list = main.querySelector('.list-rows');
    function draw() {
        const visible = data.flatMap((x, i) => s.filter === 'issues' && !x.issue ? [] : [i]);
        main.querySelector('.panel-head .num').textContent = visible.length + __xT("Wi0uhK");
        list.classList.toggle('z4-list-big', visible.length > 60);
        const item = i => {
            const x = data[i], target = x.target || 'manage';
            return `<div class="list-row">
                <div class="row-main"><div class="row-title"><span class="${x.issue ? 'st-warn' : 'st-ok'}">${x.issue ? __xT("HebyGfFJ") : __xT("FEt28K")}${__xT("JaZv_J7ABPqmrgd4O71OrFtZ2BK")}${esc(x.name)}</div>
                    <div class="row-sub">${esc(name)}${__xT("3FDRl_lT")}${esc(x.sub)}</div></div>
                <div class="row-aside">${x.variable || x.xml || x.entry ? `<button class="z4-more" data-fix="${i}${__xT("EboeF0vaX12MSw0hwokqvOBNq-BZFrdZCwr")}` : ''}
                    <button class="z4-btn" data-target="${target}" data-locate="${i}${__xT("8I-5PwIuDnquUnaZdD7pgK0fiV4TJybTPaQoMEPLRDhw-XbMOuIe2auaYkwfJ70tvT2")}`;
        };
        renderGroups(list, visible, item, i => data[i].target === 'regex' ? __xT("BSPsVz") : groupById.get(String(data[i].entry?.identifier)) || __xT("NKklG9u4"), s);
    }
    const groupById = new Map(GroupManager.get(name).flatMap(g => g.ids.map(id => [String(id), g.name])));
    main.onclick = e => {
        const btn = e.target.closest('button');
        if (!btn)
            return;
        if (btn.dataset.scope) {
            s.filter = btn.dataset.scope;
            selectSegment(btn);
            draw();
        }
        if (btn.hasAttribute('data-fix'))
            return inspectIssue(page, name, prompts, allVars, data[btn.dataset.fix]);
        if (btn.hasAttribute('data-locate')) {
            const x = data[btn.dataset.locate];
            if (x.target === 'regex')
                page.go('regex', { field: 'regex', name, key: x.key });
            else
                page.go('manage', { key: name, entry: x.entry?.identifier });
        }
    };
    page.actions.push([__xT("oDmICfVdhqZ"), redraw], ...groupTools(s, draw, list));
    installCheckTools(page, name, prompts, allVars);
    draw();
}
