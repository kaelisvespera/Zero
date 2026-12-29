import { T as __xT } from "../../textTable.js?v=1.2.0";
import { key, indexRules, comparisonRows, bindings } from "../../core/regex/rules.js?v=1.2.0";
import { caption, empty, esc, head, search, segments, selectSegment } from "../../shared/ui/controls.js?v=1.2.0";
import { getPresetRegexScripts } from "../../core/regex/scripts.js?v=1.2.0";
import { showBindPromptToRegexModal } from "./bindings.js?v=1.2.0";
import { sendRules, transferSheet } from "./transfer.js?v=1.2.0";
import { writeRules } from "./write.js?v=1.2.0";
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
