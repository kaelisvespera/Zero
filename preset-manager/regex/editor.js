import { T as __xT } from "../../textTable.js?v=1.2.0";
import { esc, segments, selectSegment } from "../../shared/ui/controls.js?v=1.2.0";
import { getPresetRegexScripts } from "../../core/regex/scripts.js?v=1.2.0";
import { replaceWorker } from "../../core/regex/worker.js?v=1.2.0";
import { installRegexActions } from "./actions.js?v=1.2.0";
import { writeRules } from "./write.js?v=1.2.0";
function regexPreview(find, value) {
    let task, deadline, worker;
    const cancel = () => {
        clearTimeout(task);
        clearTimeout(deadline);
        worker?.terminate();
        worker = null;
    };
    const output = find('result');
    function result(text, bad = false) {
        cancel();
        output.textContent = text;
        output.classList.toggle('st-del', bad);
    }
    function run() {
        cancel();
        if (!value('sample'))
            return result(__xT("crqKeIYSZAPYGJpfHhdE8ji6bYDEX0"));
        task = setTimeout(() => {
            const url = URL.createObjectURL(new Blob(['(' + replaceWorker.toString() + ')()'], { type: 'text/javascript' }));
            try {
                const job = worker = new Worker(url);
                job.onmessage = ({ data }) => {
                    if (job !== worker)
                        return;
                    if (typeof data === 'string')
                        result(data, true);
                    else
                        result(data.text || __xT("v8iqYIvpT1qRj9GO"));
                };
                job.onerror = () => { if (job === worker)
                    result(__xT("_DmS6riRTJUSmFYo6d4C-SAgKkaeQjPX"), true); };
                job.postMessage({ pattern: patternOf(value), replacement: value('replacement'), sample: value('sample') });
                deadline = setTimeout(() => result(__xT("n9nSaUWxExwf43a-b2ShJXWdUuieQjPX"), true), 850);
            }
            catch {
                result(__xT("_DmS6riRTJUSmFYo6d4C-SAgKkaeQjPX"), true);
            }
            finally {
                URL.revokeObjectURL(url);
            }
        }, 230);
    }
    for (const k of ['sample', 'flags', 'pattern', 'replacement'])
        find(k).oninput = run;
    return cancel;
}
const patternOf = value => value('flags') || value('wrapped') ? '/' + value('pattern') + '/' + value('flags') : value('pattern');
const switchHTML = (row, i) => `<button class="z4-switch${row.rule.disabled ? '' : ' is-on'}" data-toggle="${i}"
    role="switch" aria-checked="${!row.rule.disabled}${__xT("5bJka9iy-cjO9htvqLj-Im6GF9nhLnfhmJ_WDa_r1YA")}${esc(row.name)}"></button>`;
export function editRules(page, name, { editorList, field, input, contains }) {
    const { pm, pick, picker, state: s } = page;
    s.enabled ??= 'all';
    const disabled = page.names.length < 2 ? 'disabled' : '';
    const rows = getPresetRegexScripts(pm.getCompletionPresetByName(name)).map(rule => ({
        key: rule.id || rule.scriptName, name: rule.scriptName, sub: rule.findRegex, rule: structuredClone(rule)
    }));
    async function write(row, patch) {
        await writeRules(pm, name, target => {
            const rules = getPresetRegexScripts(target);
            const matches = rules.filter(r => (r.id || r.scriptName) === row.key);
            const current = matches[0];
            if (matches.length !== 1 || JSON.stringify(current) !== JSON.stringify(row.rule))
                throw Error(__xT("lcL1e7Um4wk8LGLjzfv4Lkp7d8vPKFTmGoivo2SCFwr"));
            if (patch.scriptName && patch.scriptName !== current.scriptName) {
                if (rules.some(r => r !== current && r.scriptName === patch.scriptName))
                    throw Error(__xT("Vd-1OKmzN7urENS4I41"));
                if (!current.id)
                    for (const p of target.prompts || []) {
                        if (Array.isArray(p.bound_regex_ids))
                            p.bound_regex_ids = p.bound_regex_ids.map(k => k === current.scriptName ? patch.scriptName : k);
                    }
            }
            Object.assign(current, patch);
        });
        Object.assign(row.rule, patch);
    }
    const actions = installRegexActions(page, name, rows);
    const draw = editorList(page, {
        tools: `${__xT("oLxpRPUTqoR_D7e5OWpYY9F_NT0W6ihDOgCwi2CX_-bBctgpZldbStNVUxLo4DfxdEvoF3vQ6hhxMQ4Ry3N7-fbAWfBbHhGB3XZmgC4auMHIKW_MZgKKujXDPFhhfFtd5QkiTg9020xV3jL1X-Qbok5x5hnDpNjR0RYSipXn")}${picker('regex', __xT("0azz2zC0sHQx0KUk"), name)}</label>`,
        buttons: `<div class="z8-rule-tools"><button class="z4-btn z4-btn-primary" data-compare-rules ${disabled}${__xT("RqSrXUBn2t4eVPh7WTivtIsrlVYGt2c5NReqqFSr66X06x4Us1_7xAx1QgkUpSH9-0mdoP5g1xMwF0ofPOV3hesfwXLKMINDI6QGQwhURcfNiY3paC2e1OHIS8cIaReWkx723cm5UeAQ3eSrf35QGv0NWzzyrVQHBsdJY2")}${disabled}${__xT("bovB2rlqCZUSUwHg3S_ksxbkMi_M8HEWfpMv28vJCVX_14XADYBrCkdFkBoPjbhIBRhhpE6hMHQxwk3DXbu4uxApgvtQj59LJz4qJXm-7QGSv7ugIymhUp8iXkhyzvVOROxJgkUV1nKdbT116my-cLfxA1hlW8HMIbI0dHKa8xmyZVCqLC0A_4xjnWhvwE-FYNnzMVfJmamP8eUDyRdgM_yIqMXVU6qo")}`,
        title: __xT("wh_blhSll32"), search: page.mobile ? __xT("FAwMZGp5Jfj") : __xT("G_iUqEFaMeggDoHhDAOt7Okc"), empty: __xT("KogjQbcZDpT_mf310TOZjYea5Hx"), unit: __xT("Wi0uhK"), rows,
        match: (r, q) => (s.enabled === 'all' || (s.enabled === 'off') === !!r.rule.disabled) &&
            (!q || contains(r.name, q) || contains(r.sub, q) || contains(r.rule.replaceString, q)),
        end: switchHTML,
        toggle: (i, btn, draw) => page.save(async () => {
            if (page.dirty)
                throw Error(__xT("_rCHeGGoBpI-85sodEmNzCLFYWPMXK"));
            const row = rows[i];
            await write(row, { disabled: !row.rule.disabled });
            btn.classList.toggle('is-on', !row.rule.disabled);
            btn.setAttribute('aria-checked', String(!row.rule.disabled));
            if (s.enabled !== 'all')
                draw();
            else if (s.key === row.key && !page.mobile)
                page.main.querySelector('[data-editor] .panel-meta').textContent = row.rule.disabled ? __xT("2irIG_F7") : __xT("2idso_F7");
        }),
        edit(row) {
            const raw = row.sub || '';
            const parts = raw.match(/^\/([\s\S]*)\/([a-z]*)$/i);
            const flags = parts?.[2] ?? '', pattern = parts?.[1] ?? raw, replacement = row.rule.replaceString ?? '';
            const flagsUI = [['user', __xT("9kdqD1Fq3fA"), row.rule.placement?.includes(1)], ['bot', __xT("V3iFNrFq-VA"), row.rule.placement?.includes(2)], ['markdown', __xT("dygL8hsU"), row.rule.markdownOnly], ['prompt', __xT("zNodDRX1sAr"), row.rule.promptOnly]];
            const body = `<div class="panel-body form-stack">
                <div class="form-grid-2">${field(__xT("zqPblpIXODb"), input('name', row.name))}${field(__xT("wy3y2vGoF0gIN6mX31JblBubcrgnjz"), input('flags', flags))}</div>
                <input type="hidden" data-wrapped value="${parts ? '1' : ''}">
                ${field(__xT("z18TRlZKcpxHw0"), input('pattern', pattern))}
                ${field(__xT("ezz-nbsw"), `<textarea class="ctl-textarea mono" rows="2" data-replacement>${esc(replacement)}</textarea>`)}
                ${field(__xT("eh8BgRSdLB1"), '<textarea class="ctl-textarea mono" rows="3" maxlength="4000" data-sample></textarea>')}${__xT("75uHmUJFz9bfIGed5g7MHJzvP7m3gADVQYRAyTysWAaDcy8VE8PZpTpF_ISPfZ0OGi-_75h8oQtilbi-e3n_oEc88ASF0t6FS9G04L0CXBvb-6HhZ511RUSwhLZEJKeC8JsQULZ0icjw1QZ6T8f2kaAEE2umLYuBZh2Z9X2qIDOSEq-p4nCUmHa0h8W7zmdoQP-4ob17tSPe_3k3-fH8a0fIp5Y7NqXnrcRiiUnAt7QYHwdYu2HV2XsHwCaGdM4oCD1d8aRKv5q7HBsBFkSSMAtWbaofEs_j5gQkzz975a-Uz5IILiqp1X4ZhRLWZeFWXf9C6IkrDNdmO18PnHHp3cUQdpX9js7UBLpd5-2mYyNNYnqCgoXZMC8fgdbHQC0FaznQFI_j2t72WZllV4MVB4hiHe7r9KLSdfYrhL19ils29j62Fxc2avf8VphecyelxymK5T1JmAssM1vRYl84G0H983ebzguVvrgv2CK4MiTtoblU_Co8fJJwChc8mqNx3vq-BhAzAeJRJXkAwuJJq0aA7_4zH-YPvpVmYBtGN7_5jf-7OGm2tZ7uKNYfbSxxb5_JSlRviy5mMPT9uyr-dFiW6LfKXGBge2qwSYL4eQKynCbH1XSnrSrtloZ1K1IypdhjgIR2cVxXCgiJHa8d-Db6zIZxPSpzs_5QN0")}${flagsUI.map(([key, label, on]) => `<label><input type="checkbox" data-${key} ${on ? 'checked' : ''}> ${label}</label>`).join('')}</div></details>
            </div>`;
            return { body, title: __xT("J8H9gO6NOYiTZ0"), mobileTitle: __xT("J8H9gO6NOYiTZ0"), meta: row.rule.disabled ? __xT("2irIG_F7") : __xT("2idso_F7"),
                beforeSave: __xT("6z1qbbiz4EhBXOijGseGvN3NxOTLJge91jtTPxjL9sfDwQH3AfMqqauRMevfmo3tjMDqSubzkc5jeFLx5h7-05p65xHOwk4M5ixVnxRQEV2gvWH0YCPZ3nZDvTY66Pyaf-_Nb5WLVCqnUrL6dyr"),
                save: __xT("uNAS_wvcJfj"), success: __xT("tchaXhMG7_zYv2"), mount: regexPreview,
                dirty: v => v('name') !== row.name || v('pattern') !== pattern || v('flags') !== flags || v('replacement') !== replacement || flagsUI.some(([key, , on]) => v(key) !== !!on),
                async commit(v) {
                    const scriptName = v('name').trim();
                    if (!scriptName || !v('pattern'))
                        throw Error(__xT("_rCUgliZHSt_jDNkQw6j-WWrmhPwM0"));
                    if (v('pattern') !== pattern || v('flags') !== flags)
                        new RegExp(v('pattern'), v('flags'));
                    const patch = { scriptName, findRegex: patternOf(v), replaceString: v('replacement') };
                    if (flagsUI.some(([key, , on]) => v(key) !== !!on)) {
                        const placement = new Set(row.rule.placement || []);
                        for (const [key, id] of [['user', 1], ['bot', 2]])
                            placement[v(key) ? 'add' : 'delete'](id);
                        Object.assign(patch, { placement: [...placement], markdownOnly: v('markdown'), promptOnly: v('prompt') });
                    }
                    await write(row, patch);
                    page.state.key = row.rule.id || scriptName;
                }
            };
        }
    });
    const { main } = page;
    const header = main.querySelector('.panel-head');
    header.insertAdjacentHTML('afterend', `<div class="z8-rule-filters">${segments('enabled', [['all', __xT("vNFnf2")], ['on', __xT("2idso_F7")], ['off', __xT("2irIG_F7")]], s.enabled)}</div>`);
    const guarded = fn => () => {
        if (page.dirty || page.busy)
            return toastr.info(__xT("_rCHeGGoBpI-85sodEmNzCLFYWPMXK"));
        fn();
    };
    main.querySelector('.z8-rule-filters').onclick = e => {
        const btn = e.target.closest('[data-enabled]');
        if (!btn || btn.dataset.enabled === s.enabled || page.busy)
            return;
        if (page.dirty)
            return toastr.info(__xT("_rCHeGGoBpI-85sodEmNzCLFYWPMXK"));
        s.enabled = btn.dataset.enabled;
        selectSegment(btn);
        draw();
    };
    main.querySelector('[data-compare-rules]').onclick = () => {
        if (!page.mayLeave())
            return;
        if (pick('regexTarget', name) === name)
            page.select('regexTarget', page.names.find(n => n !== name));
        s.comparing = true;
        page.redraw();
    };
    main.querySelector('[data-import]').onclick = guarded(actions.receive);
    main.querySelector('[data-create-rule]').onclick = guarded(actions.create);
    if (!page.mobile) {
        const bind = guarded(actions.bind);
        main.querySelector('[data-editor]').addEventListener('click', e => {
            if (e.target.closest('[data-bind-current]'))
                bind();
        });
    }
}
