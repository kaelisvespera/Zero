import { T as __xT } from "../textTable.js?v=1.1.19";
import { groupIssues } from "./result-groups.js?v=1.1.19";
import { GroupManager } from "../qr-snapshot/state.js?v=1.1.19";
import { escapeHtml, getPresetRegexScripts } from "./utils.js?v=1.1.19";
import { commitView } from "./pc-work.js?v=1.1.19";
import { readView } from "./migration.js?v=1.1.19";
const h = x => escapeHtml(String(x ?? ''));
const trim = s => s.replace(/[ \t]+$/gm, '');
const labels = { remove: __xT("V604R-w5_qZ"), unbind: __xT("KVfHX6UJ9UbIftI_"), xml: __xT("O4Ifi4Nrs5LDcZPp"), space: __xT("wl_HXzwCe55RjW_R"), regroup: __xT("npZxlkgl1DW"), review: __xT("mACA_B4NsSA") };
export function showCheckIssue(list, results, name, checker) {
    const area = document.getElementById('check-sub-xml');
    area.querySelector('.pc-issue')?.remove();
    area.querySelector('.wb-check-foot')?.remove();
    document.querySelector('.zero-check-sub-tab[data-sub=xml]').textContent = __xT("qYLSS_dYxfc");
    const groups = GroupManager.get(name), owner = new Map();
    for (const g of groups)
        for (const id of g.ids)
            owner.set(String(id), g.name);
    const rules = new Set(getPresetRegexScripts(name).map(r => String(r.id || r.scriptName)));
    const seen = new Map(), urgent = [], tips = [], variables = new Map();
    for (const v of results.variables)
        for (const refs of Object.values(v.occurrences))
            for (const { entry } of refs) {
                if (!variables.has(entry))
                    variables.set(entry, new Set());
                variables.get(entry).add(v.name);
            }
    const xml = new Map(results.xml.map(v => [v.entry, v]));
    for (const entry of results.prompts) {
        const id = entry.identifier, s = entry.content || '';
        const add = (items, title, note, fix) => items.push({ entry, name: entry.name || id, identifier: id, title, note, fix });
        if (!s.trim() && !entry.marker && !entry.system_prompt)
            add(urgent, __xT("oX0tILqo"), __xT("1NLIOnJAMjiomETcHe6L6i0UU_hGobaB"), 'remove');
        if (s.trim() && seen.has(s))
            add(urgent, __xT("whlECf838fb"), __xT("-afYg2") + seen.get(s) + __xT("CKZBwFb6jMS0ppxbQMuBgBSnK6De8e7UYQopeFVozpaFqic0"), entry.marker || entry.system_prompt ? '' : 'remove');
        if (s.trim())
            seen.set(s, entry.name || id);
        if (Array.isArray(entry.bound_regex_ids) && entry.bound_regex_ids.some(x => !rules.has(String(x))))
            add(urgent, __xT("wh_blFHZMC3"), __xT("0EViIK1Gxxpjpjm1odznkJx1y66HOhaB"), 'unbind');
        const v = xml.get(entry);
        if (v)
            urgent.push({ ...v, title: v.closing?.length ? __xT("nMy3Z-lmxA0EYz") : __xT("sQd3h2Y7gx-DcZPp"), fix: v.closing?.length ? 'xml' : '' });
        const macros = [...s.matchAll(/\{\{\s*([\p{L}_][\p{L}\p{N}_.-]*)\s*\}\}/gu)].map(m => m[1]).filter(x => !['user', 'char', 'persona', 'time', 'date', 'idle_duration', 'lastMessage', 'model', 'newline', 'trim'].includes(x));
        if (variables.has(entry) || macros.length) {
            const names = [...new Set([...(variables.get(entry) || []), ...macros])];
            add(variables.has(entry) || localStorage.zero_check_treat_uninit_as_problem === 'true' ? urgent : tips, __xT("WrcSR4Y6dD6JB0"), __xT("_rDIdXiNjp5vti7kcxtnA8avOvpbAz") + names.join(__xT("hr3")), variables.has(entry) ? 'review' : '');
        }
        if (!owner.has(String(id)))
            add(tips, __xT("NKklG9u4"), __xT("g-F6YzA43Zfk6dknVtW-MwBrq4ltpwkiB4XRqPFK"), 'regroup');
        if (trim(s) !== s)
            add(tips, __xT("yq4NCyXmoC2"), __xT("9_UxfFPSgi4eHhR7YZ919PSScLA2N1SwClz-MsSLe9hY-KrMSNcB2-oaEkwoigCESb2"), 'space');
    }
    const issues = urgent.concat(tips);
    const bundle = (title, items, start) => `<h4>${title}${__xT("3FDRl_lT")}${items.length}</h4>${items.map((v, i) => `<div class="check-issue-row" tabindex="0" role="button" data-issue="${start + i}">
        <div><b>${h(v.name)}${__xT("3uEZyEEtTjvLYxX2HL_NTEBLNwrw5XuhWqDCOT3B29tNFNtOO0xKEUfIxO5nznTQ2Ht7aIitAtvJHxduw0Jttg5ZklkrnHkJdsM4CO82pDCg0GV_2PyF2Ncza8wAXu4QSg1DENR-5S5W4XTARrbI6udMSCyNarNCmdsmJ_ABLlYCN_wvBAaWAjp3mF0r9HIVeUI3QKEkN5Ufz6akX8_PwJ8FsoTdA4woCbD6mXpVjZz_qM01Y_PjCDginVmAp0")}${v.title}${__xT("3FDRl_lT")}${h(owner.get(String(v.identifier)) || __xT("NKklG9u4"))}</small></div>`).join('')}`;
    list.innerHTML = bundle(__xT("Zmk_Q68i"), urgent, 0) + bundle(__xT("nTGigR4d-fr"), tips, urgent.length);
    if (!issues.length) {
        list.textContent = __xT("IT8H4DdykZz") + results.prompts.length + __xT("-0wq8ueQWCrNu_siUOms7K");
        return;
    }
    const side = document.createElement('aside');
    side.className = 'pc-issue';
    side.innerHTML = `${__xT("h8ugQLpUpV5KZO_s64eIYfocWq15HJLpXW1y_rGkIAAVHO3vxdfEZpLIgMMDChN-lACWEGCromwYDvyNWCUoD7nenOyRCtJT3nkbqSrT72UgmPTzogDlg-XD7jQaNKX6pMA8thufTBQ0iQ8aTgg8njpipKUdpOMO9XvefEmsJOOIjsH_7a7zrTEwPfs_eyuOi_P5gqcPno0B1qjifDyrx0ywSRkHVdiyPzbN3vd9VGrybxmeGBkFQD9zg-q-vdEExZ0eX8fD7GikbIjSwsyFN-AsHlMo0-AjleTv5LMrXHNo31SGSupOL6oL-BlyxRJG2W-iej3xJWOmHMb6d8BMy5qOxHHp7g5rVAsm6i2CtTdlLtrc3-fE3hIc6kT-ZonFJ9DrGiuZzPObR_D2C5C69fy2eB-iPg26EEUyGF9uwNndkUKfA9JCY2syQ7djCcHBbwFvI4QsEtNdH0ejPZEwaiiS8X-lzckxITmYs1Z0o9u8nd3o8F-WJbk6QMuAiO2INfrJtms5gbL3oYAFDKS9daAWJI0hfM_6WCFVPXZ8FORCghq6xjRc0LdYhCKePpCF-en0tQu5NkWDaED6HTecNoXCaeif4A1gWM_7XT-JxGHWQXZn2M9h2986MRdZ0lys-xeLw17HYV3E2__NiKLSJagA_r-6rUHpvYdHOJeTh-Mv5UbajCrPQIRt7zhjX2pFmGzJ8syOOrWYc5a8Y04k6f5Wc5uyyP6QfRFrszcEd_sV6kUi8ymPfQJLI9QIhBCsF8j4rFcHXWbVS9orxoDRvXPpAudA38rLbZlSmRj0T5y4KKkbqPFQ12d9mdAvRoIWaJyLOpW4gwRnzgm_xel1FGNNLLErB_w7AQTcZ2YBgGUAsg4IB7llr2yNFyLfmI8ui8Ye9WxlU_TFhPO9y-9FikF5OIwrbur9FXJUjVpYIQhgKe_CQFpiQW0bw7qe0NdsUHdo-mUU21cu6zkRyemOixX8erAefnTAJj63n_czFPXDbFI1uFma3SND-scLCCViIE8_VUb4IHW0XPL_YGzXP1EfuJOEF94mfcqmGvsnFmCbhi-6KnkiESrjAeXGLBwdqHZGXkojZm6Lbb15sFOUysFFaLMTmJu5NmHzGEomt_waba5BRHSzbClF8F86-gt99fRczwI1lPT47LTm")}${results.prompts.length}${__xT("2QdWd3BdPIHrqwb8")}${issues.length}${__xT("VRqZJh5w-EwuTqo1sGlW5q7iryozOJoU--fg2j4RQ9il5avlOrIssbjfBbzCFg30gQX4j7vVH7dGTpZO9ZDHgipolDyKXqnG_aVvhDddey6hSDyfclCRIhYknaHzN6RARXd3shVZjExRgaAFwXIWoKvr1p9xiAYUj9odIFrBbbuxMbAy9W0")}`;
    const footer = side.lastElementChild;
    footer.className = 'wb-bar wb-foot wb-check-foot';
    area.append(side, footer);
    const find = s => side.querySelector(s), editor = find('textarea'), save = find('[data-save]'), fix = find('[data-fix]'), select = find('select');
    for (const g of groups)
        select.add(new Option(g.name, g.id));
    const rows = list.querySelectorAll('.check-issue-row');
    let current, row, original, busy = false;
    const choose = i => {
        if (busy || !issues[i] || row === rows[i])
            return;
        if (current && !side.mayLeave())
            return;
        row?.classList.remove('pc-current');
        current = issues[i];
        original = current.entry.content || '';
        row = rows[i];
        row.classList.add('pc-current');
        find('small').textContent = name + ' / ' + (owner.get(String(current.identifier)) || __xT("NKklG9u4"));
        find('h2').textContent = current.name;
        const warning = find('.pc-warning');
        const title = document.createElement('b');
        title.textContent = current.title + __xT("h13");
        warning.replaceChildren(title, current.note || '');
        if (current.errors)
            warning.innerHTML = [...new Set(current.errors)].join('<br>');
        select.hidden = current.fix !== 'regroup' || !groups.length;
        fix.hidden = !current.fix;
        fix.textContent = labels[current.fix] || '';
        if (current.fix === 'regroup' && !groups.length)
            fix.textContent = __xT("PA563pgl1DW");
        editor.value = original;
        save.disabled = true;
        side.scrollTop = 0;
    };
    side.mayLeave = () => {
        if (busy)
            return false;
        if (save.disabled)
            return true;
        if (!confirm(__xT("HyNUgcEMsUO9-iPoJqGC-zpHFksPS40V7FK")))
            return false;
        editor.value = original;
        save.disabled = true;
        return true;
    };
    editor.oninput = () => { save.disabled = busy || editor.value === original; };
    const full = () => { if (side.mayLeave())
        checker.openEditor(name, current.name, current.identifier); };
    list.onkeydown = e => { if (e.target.matches('[data-issue]') && ['Enter', ' '].includes(e.key)) {
        e.preventDefault();
        e.target.click();
    } };
    list.onclick = e => {
        const el = e.target.closest('[data-issue]');
        if (!el)
            return;
        choose(Number(el.dataset.issue));
        if (row === el && e.target.closest('button'))
            full();
    };
    find('[data-full]').onclick = full;
    async function apply(action) {
        if (busy || action !== 'save' && !side.mayLeave())
            return;
        if (action === 'review')
            return document.querySelector('.zero-check-sub-tab[data-sub=vars]').click();
        if (action === 'xml') {
            editor.value = original + '\n' + current.closing.map(t => '</' + t + '>').join('\n');
            editor.oninput();
            editor.focus();
            editor.setSelectionRange(original.length, editor.value.length);
            return;
        }
        const pm = SillyTavern.getContext().getPresetManager('openai');
        try {
            const v = readView(pm, name), draft = v.draft.target, id = current.identifier, p = v.byId.get(String(id))?.p;
            if (!p || (p.content || '') !== original || name !== $('#check-preset-select').val())
                throw Error(__xT("iI2e3uuwTMeXtFdTh6j-_fRPbvLGLF3hrM0"));
            const before = structuredClone(draft);
            if (action === 'remove') {
                if (p.marker || p.system_prompt)
                    throw Error(__xT("CSdkjz_4fDYqQQf2dP2oX0"));
                if (!confirm(__xT("GafYg2") + name + __xT("tXVPl-vi8Mz") + current.name + __xT("6bMnQ96_bDGlpUZE96hA9nnwLlr")))
                    return;
                draft.prompts = draft.prompts.filter(x => x !== p);
                const keep = x => (x?.identifier ?? x) !== id;
                if (draft.prompt_order?.some?.(x => Array.isArray(x?.order))) {
                    for (const bucket of draft.prompt_order)
                        if (Array.isArray(bucket.order))
                            bucket.order = bucket.order.filter(keep);
                }
                else
                    v.draft.order.splice(0, v.draft.order.length, ...v.draft.order.filter(keep));
                if (v.shared)
                    delete draft.extensions.baibaiToolkit.presetPromptGroups.prompts?.[id];
                else
                    for (const g of v.groups)
                        g.ids = g.ids.filter(keep);
            }
            else if (action === 'regroup') {
                let gid = select.value;
                if (!gid) {
                    const title = prompt(__xT("0TtVZpIXODb"))?.trim();
                    if (!title)
                        return;
                    gid = crypto.randomUUID();
                    if (v.shared)
                        draft.extensions.baibaiToolkit.presetPromptGroups.groups.push({ id: gid, name: title, order: v.groups.length });
                    v.groups.push({ id: gid, name: title, ids: [], col: false });
                }
                if (!v.groups.some(g => String(g.id) === gid))
                    throw Error(__xT("wO1OBOmKjpLIoe35tASj-pDQ2CoGX0"));
                if (v.shared) {
                    const payload = draft.extensions.baibaiToolkit.presetPromptGroups;
                    payload.prompts ??= {};
                    payload.prompts[id] = { ...payload.prompts[id], groupId: gid };
                }
                else
                    for (const g of v.groups) {
                        g.ids = g.ids.filter(x => x !== id);
                        if (String(g.id) === gid)
                            g.ids.push(id);
                    }
            }
            else if (action === 'trim') {
                if (!confirm(__xT("ypP2DHu2r3L3mnaLB6MAgy7ptCks32coZUE0H-Cgqf7tt5b6NOdQ3PLjrIQWZvzktOgjkZ1qFsxd-5kSvnCz6y433urS_xnT")))
                    return;
                for (const r of v.rows)
                    if (r.p.content)
                        r.p.content = trim(r.p.content);
            }
            else if (action === 'space')
                p.content = trim(original);
            else if (action === 'unbind') {
                const valid = new Set(getPresetRegexScripts(draft).map(r => String(r.id || r.scriptName)));
                p.bound_regex_ids = p.bound_regex_ids.filter(id => valid.has(String(id)));
            }
            else
                p.content = editor.value;
            busy = true;
            editor.readOnly = true;
            await commitView(v, before);
            save.disabled = true;
            busy = false;
            await checker.render(checker.containerId, name);
            toastr.success(__xT("6_MFAGOSL4jqFpsk_UqGd2"));
        }
        catch (e) {
            toastr.error(e.message);
        }
        finally {
            busy = false;
            editor.readOnly = false;
        }
    }
    save.onclick = () => apply('save');
    fix.onclick = () => apply(current.fix);
    footer.querySelector('[data-trim]').disabled = !tips.some(i => i.fix === 'space');
    footer.querySelector('[data-trim]').onclick = () => apply('trim');
    choose(0);
    groupIssues(list, issues, name, urgent.length);
}
export function installCheckControls(panel) {
    const bar = document.getElementById('check-refresh-btn');
    bar.insertAdjacentHTML('beforebegin', __xT("vuuDE2IJfMmE00WgIyruBmrahGNmrukDA6pE4piKiev0-P3QbY9ghHDoH8KtQPurosvehIvcA94YrTgqhUei9MMMghoEdOXdOz99wIlRZSvzlDaPCHs6Vw-IZVg29eGP6taNg3buP0anXR2EcQczG-wnn21nngtOoVriP9i0mU3VKt3trcSrhxhbBjNB7Tv7l3DTrYGt"));
    document.getElementById('pc-replace').onclick = () => {
        if (!$('#check-preset-select').val())
            return toastr.info(__xT("_VQX2hHoi8Vx0KUk"));
        $('.zero-check-sub-tab[data-sub=all-entries]').click();
        if (!$('#check-replace-search-input').is(':visible'))
            $('#check-toggle-entry-replace-panel').click();
        $('#check-replace-search-input').focus();
    };
    panel.addEventListener('click', e => {
        if (e.target.closest('#check-refresh-btn,.check-edit-btn,#pc-replace,.zero-check-sub-tab,.zero-tab-link:not(.active),#zero-history-undo,#zero-history-redo')) {
            const side = panel.querySelector('.pc-issue');
            if (side && !side.mayLeave()) {
                e.preventDefault();
                e.stopImmediatePropagation();
            }
        }
    }, true);
    const select = document.getElementById('check-preset-select');
    select.addEventListener('change', e => {
        const side = panel.querySelector('.pc-issue');
        if (side && !side.mayLeave()) {
            select.value = localStorage.getItem('zero_last_check_preset') || '';
            e.stopImmediatePropagation();
        }
    }, true);
}
