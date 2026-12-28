import { T as __xT } from "../textTable.js?v=1.1.29";
import { findMatches, applyMatches } from "./regex-lab.js?v=1.1.29";
import { Checker } from "./checker.js?v=1.1.29";
import { readView } from "./migration.js?v=1.1.29";
import { commitView } from "./pc-work.js?v=1.1.29";
import { performBatchDelete } from "./stitch.js?v=1.1.29";
import { esc } from "./overview-ui.js?v=1.1.29";
import { getPresetRegexScripts, showBatchVariableEditModal, showBatchEntryVariableEditModal, showStepByStepReplaceModal } from "./utils.js?v=1.1.29";
const title = p => p.name || p.identifier;
const trim = s => s.replace(/[ \t]+$/gm, '');
const key = r => String(r.id || r.scriptName);
const submit = label => `<button class="z4-btn z4-btn-primary" data-submit>${label}</button>`;
const checks = (items, label) => items.map((v, i) => `<label class="list-row"><input type="checkbox" data-id="${i}">${esc(label(v))}</label>`).join('');
const picked = (box, items) => Array.from(box.querySelectorAll('input[data-id]:checked'), e => items[e.dataset.id]);
export function entryChecks(data, raw, prompts) {
    const rules = new Set(getPresetRegexScripts(raw).map(key)), seen = new Map();
    for (const entry of prompts) {
        const text = String(entry.content || ''), name = title(entry);
        const add = (sub, issue = true) => data.push({ entry, name, sub, issue });
        if (text.trim()) {
            if (seen.has(text))
                add(__xT("-afYg2") + seen.get(text) + __xT("V9y7sb0r-o2FVZShA40"));
            else
                seen.set(text, name);
        }
        if (entry.bound_regex_ids?.some(id => !rules.has(String(id))))
            add(__xT("7NL3z_gTJ0mBiSwH64xP5BXj"));
        if (trim(text) !== text)
            add(__xT("QwmgkRwgkuiZ9zGXAyTK7TCcTvRzlyIacKr9tBJp6LxRyVSWM65FlJNJalMf6XI0"), false);
        const macros = [...text.matchAll(/\{\{\s*([\p{L}_][\p{L}\p{N}_.-]*)\s*\}\}/gu)].map(m => m[1]).filter(x => !['user', 'char', 'persona', 'time', 'date', 'idle_duration', 'lastMessage', 'model', 'random', 'roll', 'newline', 'trim', 'input', 'lastUserMessage', 'lastCharMessage'].includes(x));
        if (macros.length)
            add(__xT("IpTb-5kg1EKsAZm2jBwuhK") + [...new Set(macros)].join(__xT("hr3")), localStorage.zero_check_treat_uninit_as_problem === 'true');
    }
}
export function inspectIssue(page, name, prompts, vars, x) {
    if (x.variable) {
        const box = page.sheet(__xT("mACA_B4NsSA"), '<div data-variable></div>', submit(__xT("iSK2d0C0YQ-fQwk9")));
        const checker = Object.create(Checker);
        checker._lastPrompts = prompts;
        checker.refreshResultsInPlace = () => { page.dismiss(); page.refresh(); };
        box.querySelector('[data-variable]').append(checker.buildVariableRow(x.variable, name, vars)[0]);
        box.querySelector('[data-submit]').onclick = () => {
            const refs = Array.from(box.querySelectorAll('.occ-item-checkbox:checked'), el => ({ entryName: el.dataset.entry, varName: el.dataset.var, macroType: el.dataset.macroType }));
            if (!refs.length)
                return toastr.info(__xT("ujkeGwwr0S0Mu7QO2I_8wz"));
            page.dismiss(false);
            showBatchEntryVariableEditModal(refs, name, page.refresh);
        };
        return;
    }
    const p = x.entry, raw = String(p.content ?? '');
    const rules = new Set(getPresetRegexScripts(page.pm.getCompletionPresetByName(name)).map(key));
    const broken = p.bound_regex_ids?.some(id => !rules.has(String(id)));
    const box = page.sheet(__xT("zL2i3-sx8db7sz") + title(p), `<div class="form-stack"><p>${esc(x.sub)}${__xT("5_vtCLzcKexPx_KgDZ-LkRxhZXJCvgsVVmwZl3qVZyijNFxfwrREeeRtfIQ1m9iT-hWE_R3SLzT6TaQfXWsV6H1pqlIOfF1v00up8Qveswi9cIKebyy-zLwKm3r4DLrFlyN8PLLrz7h0-h_OL8r9C4vl1fl6CIcNh5Y9PPESfNsnVnZLsykEztBajSVCD2")}${esc(raw)}</textarea>
        <div class="z8-actions">
        ${x.xml?.closing?.length ? __xT("gzLPczcVco0H7nk9NlO6JHmMnDoMdGzSNKKs1DpO8aYhe38MoJbmL6SQjmlqNDPN0SR9DzvCCOOA6gKvkhZx3G-y_9Kapd4ZwrPiZ54iiIv4MHnai8ycwkYUejulawU29oXPelHoJnyux_-7") : ''}
        ${trim(raw) !== raw ? __xT("9TSbzyqkUuL2EFCQEYAjMTiWdmcH6vMeJy7wtx0UrHP5kD-VbxIXhE3S58ElEk1xh5_kbsYTGsMkRBnKns8hD1qKpJaGGcvKINIybNFnD3giIYi-8xH-6DwNmHvSOFrv") : ''}
        ${broken ? __xT("MoEhO2LMwC7fPPqbPXMi3sFYdCcCguq8V2LPd0wkzTmFdNPGFNFEkBKKGFi9rZf-T95d5MiOaoLMtpZgFhFp1_mrBF_aYkxLowS_N8E1swM4Vy3AqSynwYHC7-os323g-TpNjguOBEuXh5xSp32Ezag5") : ''}${__xT("0a8Pqeqogku6G_KDR5U2stwROJqajSwNtKECwLz1aIxW14rzPu6v4fDrjAamwIWyMaBy1kno_cQxkQgOW_JyugHBOI72z8aXlcFMIHAhmIb97hXBdjr8vz6Cf1RbWjSyFgJoeDugl02EPOiP4DMUBsE6Tu4gHqZ7VulTK8iOpBA")}${p.marker || p.system_prompt ? '' : __xT("9TSbzyqkUuL2EFCQEYAjMTiWdmcH6vMeJy7wtx0UrHP5kD-VbxIXhE3S58ElEk1xh5_kbsYTGsMGRwiK8s8FDWvKdI84Rv4qUwfVeJsXD3giIYi-8xH-6DwNmHvSOFrv")}
        </div></div>`, submit(__xT("uNAS_YQqGq3")), () => { page.dirty = false; });
    const find = s => box.querySelector(s), input = find('textarea');
    const sync = () => { page.dirty = raw !== input.value || !!find('[data-unbind]')?.checked; find('[data-submit]').disabled = !page.dirty; };
    box.oninput = sync;
    sync();
    box.onclick = async (e) => {
        const btn = e.target.closest('button');
        if (!btn || page.busy)
            return;
        if (btn.hasAttribute('data-close-tags')) {
            input.value += '\n' + x.xml.closing.map(t => '</' + t + '>').join('\n');
            btn.disabled = true;
            sync();
            input.focus();
            return;
        }
        if (btn.hasAttribute('data-trim')) {
            input.value = trim(input.value);
            sync();
            return;
        }
        if (btn.hasAttribute('data-full') && page.mayLeave()) {
            page.dismiss(false);
            Checker.openEditor(name, p.name, p.identifier);
            return;
        }
        const remove = btn.hasAttribute('data-remove');
        if (!remove && !btn.hasAttribute('data-submit'))
            return;
        await page.save(async () => {
            const view = readView(page.pm, name), target = view.byId.get(String(p.identifier))?.p;
            if (!target || String(target.content ?? '') !== raw)
                throw Error(__xT("0oBDvOmKjpd-o-35tASj-pDQvhRGX0"));
            if (remove) {
                if (!confirm(__xT("GafYg2") + name + __xT("tXVPl-vi8Mz") + title(p) + __xT("WeYgGQfLNCHjknvmLMHVJ2")))
                    return;
                await performBatchDelete([p], name);
            }
            else {
                const before = structuredClone(view.draft.target);
                target.content = input.value;
                if (find('[data-unbind]')?.checked) {
                    const ids = new Set(getPresetRegexScripts(view.draft.target).map(key));
                    target.bound_regex_ids = target.bound_regex_ids.filter(id => ids.has(String(id)));
                }
                await commitView(view, before, p.name);
            }
            page.dirty = false;
            page.dismiss();
            page.refresh();
        });
    };
}
function replaceText(page, name, prompts) {
    const box = page.sheet(__xT("j3bGDEke_Ec"), `${__xT("EpRHmIdt8eTAoWmIogHHbbVVabZtghfNmeoyIQUxmvvtjKMbImeF8Wo-Tw2idQHP_v-Qq9U9CU6pC30GLw2Cs60moi9Vxl31tjaolS35zgHMbjZ5hLuwwGHBa-8V5n93ZRVt43HvhGcJ2bZYL0UXS9gVB8tjbzCFoSUxhIalRzwgwAuPKGIc_OjW-uC16mRqLLURCwJ_nZka89WODThMVclm25bvz6cC5r2asch6YteMhgmJzvOY0Ql87jEZtUjixW5cHoBNq7qqoIF78Chy4LC5YdBU8qDPYvbv5xszIUMImCJFCg964QoK6Xfuh_Sf4hN8ZmYD6pXN6cQbZFslHtE_OwTSA8-RabHZiBUX9hKIOJRarycg4wDCPZzoJJ38tERKxIrO54qccXjkhhRcytF8juMVgMC6VtObP_ACqcva45q6LQHDBg0gE2TXA_vRz6DP-qamsGByv8FUj_SaSWQk0b4fVo7BJT20E_fUsSPERa9jyiSAYtvruTFYnoB08xlCaC6Bi8erWui4hoa_B99L7AUjoXe1YgbTl6EAe-j-o1inHGVUfuGAT1fwJ1IhzO9zS4jly7St-eUUgrDSrCJg6ysA-TtJG5qdgTMQEFjlQk5fdqcZrp61pcZzlBJMRZe76JEJMSheBqmf8VgYMp5LUCNovfy1OKKSXZ523zy0yOuIClsRAA40gjD29o1gRpFZBrQrPNFjAnBWLMnE6oXuY-W1962hdcZoEHl5WuPaTZKBJiUWGBQifYsq4_4mVszR2IqRg3ejqhJ227UEgNGb7Qe33tCP88LNxmQ8QX35nE--IiVrVfBMa593LRjRRjKPRGZdFKjBJp2nLhQPfG9cajVWEuUD_qdixPWHM43b_BaUNETWw0EOkozs5jjYAooOolUK2Rpj6Tde5bc_4-qR8PxgBg2_GbKi13jfI3KoYCHQSenPvuNe-qoTMdpW3-K6dZAI0MeHheabfkTapvBUEHm74uqv8nn_yqKx3iw0mIWZH2q_EfUjXoZunKRXmxIO3KaIGduP-vUx5GkxbuafbYTnredq8WpfglS2IJy2Y_s8Gj7ATAuGJykb6dEy57PxFELBgWS8NagmasyFT3nTbfnwJ5_jF3tTRE-UJcMHiQ8W17Jp05ed3y8SURABI-0nAHKnbTko_wxGCjFpkwscRU_9LaDbt_z2dfM37X7zEWDACeQ5K0")}${checks(prompts, title)}</div></div>`, __xT("I-SZ2SVwlR9dGXSdWx3NI3d73EhIhAtru4jiepUISkM8KXlfU9lo8W3AZx5cHfozdb1DRptLBwkT3-OZtrhRC-AGFO7obKMgxatzMuqSxiaftIV1Ob49mWTLQ60") + submit(__xT("Y6s_TCke_Ec")));
    const find = s => box.querySelector(s), rows = Array.from(box.querySelectorAll('[data-id]'));
    const toggle = () => { for (const el of rows)
        if (!el.parentElement.hidden)
            el.checked = find('[data-all]').checked; };
    toggle();
    find('[data-all]').onchange = toggle;
    find('[type=search]').oninput = e => {
        const q = e.target.value.trim().toLowerCase();
        for (const el of rows) {
            const p = prompts[el.dataset.id];
            el.parentElement.hidden = !!q && ![title(p), p.content].some(t => String(t ?? '').toLowerCase().includes(q));
        }
    };
    const run = step => page.save(async () => {
        const searchVal = find('[data-find]').value, replaceVal = find('[data-value]').value;
        if (!searchVal)
            throw Error(__xT("6KIy6vWxwXK2pYXiwfc"));
        const pattern = find('[data-regex]').checked ? searchVal : Checker.escapeRegExp(searchVal);
        const flags = find('[data-case]').checked ? 'g' : 'gi';
        const view = readView(page.pm, name), before = structuredClone(view.draft.target), entries = [];
        for (const el of rows) {
            if (el.parentElement.hidden || !el.checked)
                continue;
            const p = view.byId.get(String(prompts[el.dataset.id].identifier))?.p;
            if (!p?.content)
                continue;
            entries.push(p);
        }
        const results = await findMatches({ texts: entries.map(p => p.content), pattern, flags, replacement: replaceVal }, find('[data-regex]').checked, page.signal);
        if (page.signal.aborted || !box.isConnected)
            return;
        const matches = results.map(({ index, at: i, text, value: replacementText }) => {
            const p = entries[index];
            return { entryName: title(p), promptObj: p, matchIndex: i, matchText: text, replacementText,
                snippetBefore: p.content.slice(Math.max(0, i - 30), i), snippetAfter: p.content.slice(i + text.length, i + text.length + 30),
                apply: !step };
        });
        if (!matches.length)
            return toastr.info(__xT("Rm-eDtDJ0AgJxz"));
        const commit = async ({ replacedCount }) => {
            if (!replacedCount)
                return;
            if (JSON.stringify(readView(page.pm, name).draft.target) !== JSON.stringify(before))
                throw Error(__xT("fP_J_5ivjpLIoe35tASj-pDQ2CoGX0"));
            applyMatches(matches);
            await commitView(view, before);
            page.refresh();
            Checker.addLog(__xT("8h2MDdS2uCZ"), __xT("ezz-nSlT") + replacedCount + __xT("WiOe90"));
        };
        if (step) {
            page.dismiss();
            return showStepByStepReplaceModal({ matches, searchVal, replaceVal, presetName: name, callback: counts => commit(counts).catch(err => toastr.error(esc(err.message))) });
        }
        if (!confirm(__xT("_8g82sGs99Bstz") + name + __xT("MS41AplT") + matches.length + __xT("uwG537DJ0A2dQ0")))
            return;
        await commit({ replacedCount: matches.length });
        page.dismiss();
        page.refresh();
    });
    find('[data-step]').onclick = () => run(true);
    find('[data-submit]').onclick = () => run(false);
}
export function installCheckTools(page, name, prompts, vars) {
    page.actions.push([__xT("j3bGDEke_Ec"), () => replaceText(page, name, prompts)], [__xT("FlTNKEyPT8bAoTCM"), () => {
            const box = page.sheet(__xT("-DE3DW4NsSA"), checks(vars, v => v.name), submit(__xT("qRkACQVTnkz")));
            box.querySelector('[data-submit]').onclick = () => {
                const names = picked(box, vars).map(v => v.name);
                if (!names.length)
                    return toastr.info(__xT("_VQX29yzYQ0AoTCM"));
                page.dismiss(false);
                showBatchVariableEditModal(names, name, page.refresh);
            };
        }, !vars.length], [__xT("e0o40QcCesfGVLwDoVr"), () => page.save(() => Checker.batchAutoInjectVars(name)), !vars.some(v => !v.hasInit)], [__xT("wl_HXzwCe55RjW_R"), () => page.save(async () => {
            if (!confirm(__xT("XYKF_pR72QjnipqSSc-prW1ta-wXDryBe-RAZUBwFOKDuwmPjdUa4I6fzSYFmv6IxNEDuyGAudA")))
                return;
            const view = readView(page.pm, name), before = structuredClone(view.draft.target);
            for (const row of view.rows)
                if (row.p.content)
                    row.p.content = trim(row.p.content);
            await commitView(view, before);
        }), !prompts.some(p => p.content && trim(p.content) !== p.content)], [__xT("7wY1dx5FsZIrh5OX"), () => {
            const box = page.sheet(__xT("7wY1dx5FsZIrh5OX"), '<div id="var-log-entries-list"></div>', submit(__xT("03z6PsE8xf1")));
            Checker.renderLogs();
            box.querySelector('[data-submit]').onclick = () => { if (confirm(__xT("kkEuJj8m22Fglu_4dAs4R06r")))
                Checker.clearLogs(); };
        }]);
}
