import { T as __xT } from "../textTable.js?v=1.1.29";
import { installLibraryActions, editGroup, form as nameForm } from "./library.js?v=1.1.29";
import { PresetNotes, PresetStars } from "../qr-snapshot/state.js?v=1.1.29";
import { readGroupPayload, presetOrderIds } from "../qr-snapshot/shared-groups.js?v=1.1.29";
import { getPresetFolders, movePresets, savePresetFolders, ALL_PRESETS, LOOSE_PRESETS } from "./preset-folders.js?v=1.1.29";
import { handleRename, handleBatchDelete } from "./manage.js?v=1.1.29";
import { readView } from "./migration.js?v=1.1.29";
import { writeRules, installRegexActions, compareRules } from "./regex-tab.js?v=1.1.29";
import { replaceWorker } from "./regex-lab.js?v=1.1.29";
import { getPresetRegexScripts } from "./utils.js?v=1.1.29";
import { buckets, caption, empty, entryHeading, esc, groupHeading, head, options, search, segments, selectSegment } from "./overview-ui.js?v=1.1.29";
const field = (label, html) => `<label class="form-row"><span class="field-label">${label}</span>${html}</label>`;
const input = (key, value) => `<input class="ctl-input" data-${key} value="${esc(value)}">`;
const saveButton = label => `<button class="z4-btn z4-btn-primary" data-submit>${label}</button>`;
const tag = (name, extra = '') => `<div class="pair-end"><span class="panel-meta num">${esc(name)}</span>${extra}</div>`;
const contains = (value, q) => String(value ?? '').toLowerCase().includes(q);
function editorList(page, config) {
    const { main, mobile, state: s, signal } = page;
    s.query ??= '';
    main.innerHTML = `<div class="control-bar">${config.tools}
        <input type="search" class="ctl-input search-input" value="${esc(s.query)}" placeholder="${config.search}" aria-label="${config.search}">${config.buttons || ''}</div>
        <div class="split-grid">
            <section class="group-panel">${head(config.title, tag(''))}<div class="list-rows"></div></section>
            ${mobile ? '' : '<section class="group-panel" data-editor></section>'}
        </div>`;
    const list = main.querySelector('.list-rows'), right = main.querySelector('[data-editor]');
    const searchField = main.querySelector('input[type=search]');
    let stop, mounted;
    const release = () => {
        stop?.();
        stop = null;
        mounted = null;
        page.dirty = false;
        if (right)
            right.oninput = right.onchange = null;
    };
    signal.addEventListener('abort', release, { once: true });
    function open(i, editing = false) {
        const item = config.rows[i];
        if (!item) {
            release();
            s.key = null;
            right.innerHTML = empty(__xT("6KnWz7jYwy9VspQS19W"));
            return;
        }
        if (!page.mayLeave())
            return;
        if (item === mounted && !editing && !page.dirty) {
            list.querySelector('[data-open="' + i + '"]')?.parentElement.classList.add('is-selected');
            return;
        }
        const def = config.edit(item, i);
        if (mobile && page.dialog())
            page.dismiss(false);
        const overReader = editing && !mobile && !!def.preview;
        if (!overReader)
            release();
        mounted = item;
        s.key = item.key;
        if (!mobile) {
            list.querySelector('.is-selected')?.classList.remove('is-selected');
            list.querySelector('[data-open="' + i + '"]')?.parentElement.classList.add('is-selected');
        }
        let form;
        if (def.preview && !editing) {
            const edit = __xT("RvSdJB4PGTaGeBW7Ba7BtIEr3wY6t2b5oNeNq0kr7lKb6PfUdc3ZxAK1QgAPpgI9e2ssoxyg1jUwF0sfIOWIheqfLO5UMf7DU6QuQB1UT1jqiYBp0vg-1pdI25I3aReWNjia3fl5G39baNXrfh5qGYKNVzzVrWpH5Ud_Y2");
            if (mobile) {
                form = page.sheet(item.name, def.preview, '', release);
                form.querySelector('[data-back]').insertAdjacentHTML('beforebegin', edit);
            }
            else {
                right.innerHTML = head(item.name, edit + __xT("FBr0oHi6MtGPAuOrhigHjccakBRB3SkljArEI2Pe5v4gBWLF3J_hqlwJvHc3zFZExTXc68INhTctltWKFMq4WnZIV6rxURkhvRYtnx3EpTPt9ldcjVEP18I1StEXOlGOex-FXirmIQMErRhs1_cPb1nz38_fuJdCAnitpnDyXqPJ2K")) + def.preview;
                right.querySelector('[data-hide-book]').onclick = () => {
                    release();
                    right.innerHTML = empty(__xT("vAzCo1VOWmJ7rHOOG9cviHd-"));
                    const row = list.querySelector('[data-open="' + i + '"]');
                    row?.parentElement.classList.remove('is-selected');
                    row?.focus({ preventScroll: true });
                };
                form = right;
            }
            const title = form.querySelector(mobile ? '.dialog-title' : '.panel-title');
            title.classList.add('mg-title');
            title.innerHTML = '<span>' + esc(item.name) + '</span><small>' + esc(def.count) + '</small>';
            stop = def.read(form);
            form.querySelector('[data-edit-now]').onclick = () => select(i, true);
            return;
        }
        let stopEditor;
        if (overReader)
            form = page.sheet(def.mobileTitle, def.body, saveButton(def.save), () => {
                stopEditor?.();
                page.dirty = false;
            });
        else if (mobile)
            form = page.sheet(def.mobileTitle, def.body, saveButton(def.save), release);
        else {
            right.innerHTML = head(def.title, tag(def.meta)) + def.body;
            right.insertAdjacentHTML('beforeend', `<div class="mg-save">${def.beforeSave || ''}${saveButton(def.save)}</div>`);
            form = right;
        }
        const find = key => form.querySelector('[data-' + key + ']');
        const value = key => find(key).type === 'checkbox' ? find(key).checked : find(key).value;
        const submit = find('submit');
        const sync = () => {
            page.dirty = def.dirty(value);
            submit.disabled = !page.dirty;
        };
        form.oninput = sync;
        form.onchange = sync;
        submit.onclick = () => page.save(async () => {
            submit.disabled = true;
            try {
                if (await def.commit(value) === false)
                    return;
                release();
                page.dismiss();
                page.refresh();
                toastr.success(def.success);
            }
            finally {
                if (submit.isConnected)
                    submit.disabled = !page.dirty;
            }
        });
        const dispose = def.mount?.(find, value);
        if (overReader)
            stopEditor = dispose;
        else
            stop = dispose;
        sync();
    }
    const select = (i, editing = false) => {
        try {
            open(i, editing);
        }
        catch (error) {
            if (right)
                right.innerHTML = empty(error.message);
            else
                toastr.warning(esc(error.message));
        }
    };
    const selection = config.batch ? new Set() : null;
    let batch = false, shown = [], toolbar, modeButton;
    function syncSelection() {
        const all = toolbar.querySelector('[data-all]');
        all.disabled = !shown.length;
        all.checked = !!shown.length && shown.length === selection.size;
        all.indeterminate = selection.size > 0 && !all.checked;
        toolbar.querySelector('output').textContent = __xT("2idx-_lT") + selection.size + __xT("Wi0090");
        for (const b of toolbar.querySelectorAll('button'))
            b.disabled = !selection.size;
    }
    if (selection) {
        const actions = list.parentElement.querySelector('.pair-end');
        actions.insertAdjacentHTML('beforeend', __xT("4NWC6Ov_yb97xQ32rERghNZg_XC62GB18t33qVVj4vMQMpuyXOCUE_XJCcwYFArRwcMtsS-VrIGyo42kulz4U8Dycez10tHOLGpm-kCxAjvkET3ijLH1cjbnCPw8clooFyxznQfQH8zHjvxte8K3Y6tZRzYeOXkOlJYU8-cYr7tY_tthF9LkpJd_clDpuBqB3mjqmrgxY-zakEfqLVWJVxV_zBr"));
        modeButton = actions.querySelector('[data-batch]');
        list.insertAdjacentHTML('beforebegin', __xT("zbhDishUiJWU7T3T8Spjb3WP4XsDSsuKKJ3aTyb9N3MvBdJuFBtoLFLIA2GUES4iQx66PIzBWndjPEAvRsRJbvpJ592enq7Y2i-SRBKlpgxKBVSglCfavRfjRnn7Gb4PR1VbKr2fh-tMzD9bqlNfnX0GaPfh7fsCcn_iBvFZfUVPmI1Et72_49_hu3fPLgrUITyPAB1srCYcxiIfd0qXqzU4ehXA3VNDV0kuE77eOaHWTR1NT4bXcg2SHacdWuqiCTTCUeZzaqSifphdRyixhcqQa4l_B1B1JTc9keZiQhAIgwlnICLRY_7nXmC1XcNADfHenMpNpUejRv2QST-Isy3vyn3AWu_hDpJ7Xr5fhTKJgU3H5IsFjkDjE-XL7hQTll3T0H84yzpwubyJM2IA0mCYb4Ej84fCVG1hAcEO-ytpoBOqqqHaNQbQjCXIlqm36gs2_TVEV8CBPAbd_y4x3GVdtQAPlMzwaeZcWn2buxoS71Wpg5rEM9RnhP6wIhpTBuJXCjHuKRwm5qKM"));
        toolbar = list.previousElementSibling;
        modeButton.onclick = () => {
            if (!page.mayLeave())
                return;
            batch = !batch;
            selection.clear();
            toolbar.hidden = !batch;
            modeButton.textContent = batch ? __xT("iNPapz") : __xT("L3ttTkU_aqj");
            modeButton.setAttribute('aria-pressed', String(batch));
            draw();
        };
        toolbar.onchange = e => {
            selection.clear();
            if (e.target.checked)
                for (const i of shown)
                    selection.add(i);
            for (const field of list.querySelectorAll('[data-choose]'))
                field.checked = e.target.checked;
            syncSelection();
        };
        list.onchange = e => {
            if (!e.target.matches('[data-choose]'))
                return;
            const i = Number(e.target.dataset.choose);
            if (e.target.checked)
                selection.add(i);
            else
                selection.delete(i);
            syncSelection();
        };
        toolbar.onclick = e => {
            const button = e.target.closest('button');
            if (!button || !selection.size || !page.mayLeave())
                return;
            config.batch(Array.from(selection, i => config.rows[i].name), button.hasAttribute('data-move'));
        };
    }
    let painted, selectionMode;
    function draw() {
        const visible = [];
        const q = s.query.toLowerCase().trim();
        for (const [i, row] of config.rows.entries())
            if (config.match(row, q))
                visible.push(i);
        if (selectionMode === batch && painted?.length === visible.length && visible.every((i, n) => painted[n] === i))
            return;
        painted = visible;
        selectionMode = batch;
        const html = visible.map(i => {
            const row = config.rows[i];
            const pick = batch ? '<label class="z8-pick"><input type="checkbox" data-choose="' + i + __xT("sgO4eA2sQoCbdnjdLnSuelv1QnMKjgnE30EcUQGe57qcbK") + esc(row.name) + '" ' + (selection.has(i) ? 'checked' : '') + '></label>' : '';
            return `<div class="list-row">${pick}<button class="row-main" data-open="${i}">${caption(row.name, row.sub)}</button>${config.end(row, i)}</div>`;
        }).join('');
        if (batch) {
            shown = visible;
            const ids = new Set(visible);
            for (const i of selection)
                if (!ids.has(i))
                    selection.delete(i);
            syncSelection();
        }
        list.classList.toggle('z4-list-big', visible.length > 60);
        list.classList.toggle('z8-selecting', batch);
        list.innerHTML = html || empty(config.empty);
        main.querySelector('.panel-meta').textContent = visible.length + config.unit;
        if (!page.dirty) {
            const index = visible.find(i => config.rows[i].key === s.key) ?? visible[0];
            if (mobile) {
                s.key = config.rows[index]?.key;
                if (!batch)
                    list.querySelector('[data-open="' + index + '"]')?.parentElement.classList.add('is-selected');
            }
            else
                select(index);
        }
    }
    list.onclick = e => {
        const btn = e.target.closest('button');
        if (!btn)
            return;
        if (btn.dataset.open !== undefined) {
            const index = +btn.dataset.open;
            if (batch) {
                btn.parentElement.querySelector('[data-choose]').click();
                return;
            }
            if (mobile) {
                list.querySelector('.is-selected')?.classList.remove('is-selected');
                btn.parentElement.classList.add('is-selected');
            }
            if (mobile || !btn.parentElement.classList.contains('is-selected'))
                select(index);
        }
        else
            config.toggle(+btn.dataset.toggle, btn, draw);
    };
    search(searchField, q => { s.query = q; draw(); }, signal);
    draw();
    if (s.locate) {
        const target = s.locate;
        delete s.locate;
        const index = config.rows.findIndex(x => x.key === target.key);
        const button = list.querySelector('[data-open="' + index + '"]');
        if (!button) {
            toastr.info(__xT("i-LtdXmKjp5Xne35tASj-pDQvhRGX0"));
            return draw;
        }
        page.located = true;
        button.scrollIntoView({ block: 'nearest' });
        if (mobile)
            select(index);
        const pane = mobile ? page.dialog() : right;
        if (target.entry != null)
            pane?.revealEntry?.(String(target.entry));
        if (!mobile)
            button.focus({ preventScroll: true });
    }
    return draw;
}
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
export function regexPage(page) {
    const { pm, pick, picker } = page;
    const name = pick('regex'), s = page.state;
    if (s.comparing && page.names.length > 1)
        return compareRules(page, name);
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
function groupList(groups, count) {
    const title = count ? __xT("FBrFo1e6M7ofAuQrh-21jcKa6jTS3g4lZAdmIbgeLq40BV-F79_-qiPJVPIPzFWEZaXc6qwNR6ISlaxKaLqqWnXv4Ka-WrJHdRv1n43E2lZL97_cnVEP18H1hyEUO76O-B-FkqNv9V0Phe1sYS8bbVYzAs3uuqICzMitpneyoqPJ2K") + count + '</span></div>' : '';
    return `<section class="mg-overview">${title}
        <div class="group-list">${groups.map((g, i) => `<details class="mg-group" data-group-index="${i}">
            ${groupHeading(g.name, g.rows.length + __xT("Wi0uhK"))}
        </details>`).join('') || empty(__xT("XbyPCGHyF9x"))}</div></section>`;
}
function mountReading(container, groups, name, editing = false) {
    const rows = container.querySelector('.group-list');
    let frame = 0;
    const measure = () => {
        frame = 0;
        const buttons = rows.querySelectorAll('.mg-group[open] [data-full][aria-expanded="false"]');
        const clipped = Array.from(buttons, btn => {
            const p = btn.previousElementSibling;
            return p.dataset.short === 'true' || p.scrollHeight > p.clientHeight + 1;
        });
        buttons.forEach((btn, i) => { btn.hidden = !clipped[i]; });
    };
    const schedule = () => { if (editing && !frame)
        frame = requestAnimationFrame(measure); };
    let width;
    const observer = editing && typeof ResizeObserver === 'function' ? new ResizeObserver(([entry]) => {
        if (width !== entry.contentRect.width) {
            width = entry.contentRect.width;
            if (rows.querySelector('.mg-group[open]'))
                schedule();
        }
    }) : null;
    observer?.observe(rows);
    function add(part, until = 0) {
        const list = part.querySelector('.mg-items') || part.appendChild(document.createElement('div'));
        list.className = 'mg-items';
        const entries = groups[part.dataset.groupIndex].rows;
        const start = list.childElementCount, end = Math.min(Math.max(start + 24, until), entries.length);
        if (editing && !start && groups[part.dataset.groupIndex].id != null) {
            const rename = document.createElement('button');
            rename.textContent = __xT("Dxwbgb5uO8rtJap0");
            rename.type = 'button';
            rename.dataset.renameGroup = '';
            part.insertBefore(rename, list);
        }
        const fragment = document.createDocumentFragment();
        for (let i = start; i < end; i++) {
            const row = entries[i], body = String(row.p.content ?? '');
            const block = document.createElement('article');
            block.className = 'mg-item entry-copy';
            block.dataset.entry = row.id;
            block.innerHTML = entryHeading(row);
            const text = document.createElement('p');
            text.textContent = (editing ? body.slice(0, 320) : body) || __xT("cRsKZT--oY09Q0");
            block.append(text);
            if (editing && body) {
                text.dataset.short = String(body.length > 320);
                const button = document.createElement('button');
                button.type = 'button';
                button.dataset.full = String(i);
                button.hidden = body.length <= 320;
                button.setAttribute('aria-expanded', 'false');
                button.textContent = __xT("blfH3e43rv3");
                block.append(button);
            }
            if (editing) {
                const header = block.firstElementChild;
                header.className = 'mg-edit-head';
                header.insertAdjacentHTML('beforeend', `<span class="mg-actions">
                    <button type="button" data-edit-entry="${i}${__xT("EU0O9vlGgNqb3nlYHC02FdZh15jpXYN9jyeaYJBY57SeOuvmP5_sLVcMk-xjJDmfSz63tO8-L96ukDZF7SFFL9KCfITvwIRWolUKXvMENVOTw0j_k5z7rZQgZXmFLSmPh_IN03_Vg80PCt75p1bMFVT4VaBYG-5baAg6JIW7-wIpQsut3QrUUgAoi6Qz3cJai6mWD5vHABO4QiTVlyFUKTDzVrJj65ePCs1BCFsa6L3vMXNCP60")}${i}${__xT("z2HjbSGzxChpXOYji8ynvNZNDXTYJ2M9LBtWP_dNnDz80H0ylVUDqmeMrFylmoBtfmDUSubzzZLqeFMx9Ail0vS6dj1twzIME-4YnZtQw4gpvVk0lITRo9414z-D6PUaUi3cb5bLWCqQUrL6dyr")}`);
            }
            fragment.append(block);
        }
        list.append(fragment);
        schedule();
        let more = part.querySelector('[data-next]');
        if (end === entries.length) {
            more?.remove();
            return;
        }
        if (!more) {
            more = document.createElement('button');
            more.type = 'button';
            more.dataset.next = '';
            part.append(more);
        }
        more.textContent = __xT("mePCqSlT") + Math.min(24, entries.length - end) + __xT("Wi0uhK");
    }
    const reveal = e => {
        if (!e.target.matches('details.mg-group[open]'))
            return;
        if (e.target.children.length === 1)
            add(e.target);
        else
            schedule();
    };
    const read = e => {
        const button = e.target.closest('button');
        const part = button?.closest('.mg-group');
        if (!part)
            return;
        const group = groups[part.dataset.groupIndex];
        if (button.hasAttribute('data-rename-group'))
            return nameForm(__xT("Dxwbgb5uO8rtJap0"), __xT("-uyl-0"), group.name, value => editGroup(name, 'rename', String(group.id), value));
        if (button.hasAttribute('data-move-entry')) {
            const row = group.rows[button.dataset.moveEntry];
            import("./stitch.js?v=1.1.29").then(m => m.showMoveModal([row.p], name));
            return;
        }
        if (button.hasAttribute('data-edit-entry')) {
            const row = group.rows[button.dataset.editEntry];
            import("./editor.js?v=1.1.29").then(m => m.openQuickEditor(name, row.name, row.id, row.index));
            return;
        }
        if (button.hasAttribute('data-next')) {
            add(part);
            return;
        }
        if (!button.hasAttribute('data-full'))
            return;
        const row = groups[part.dataset.groupIndex].rows[button.dataset.full];
        const open = button.getAttribute('aria-expanded') !== 'true';
        button.setAttribute('aria-expanded', String(open));
        button.textContent = open ? __xT("HpbK80") : __xT("blfH3e43rv3");
        const text = String(row.p.content);
        const p = button.previousElementSibling;
        p.classList.toggle('full', open);
        p.textContent = open ? text : text.slice(0, 320);
        if (!open) {
            schedule();
            button.closest('.mg-item').scrollIntoView({ block: 'nearest' });
        }
    };
    rows.addEventListener('toggle', reveal, true);
    rows.addEventListener('click', read);
    container.revealEntry = id => {
        const group = groups.findIndex(g => g.rows.some(r => String(r.id) === id));
        if (group < 0)
            return;
        const part = rows.children[group];
        const index = groups[group].rows.findIndex(r => String(r.id) === id);
        part.open = true;
        add(part, index + 1);
        const item = part.querySelector('.mg-items').children[index];
        item.classList.add('z8-located');
        item.scrollIntoView({ block: 'nearest' });
    };
    return () => {
        cancelAnimationFrame(frame);
        observer?.disconnect();
        delete container.revealEntry;
        rows.removeEventListener('toggle', reveal, true);
        rows.removeEventListener('click', read);
    };
}
const star = (r, i) => `<button type="button" data-toggle="${i}" class="star-btn${r.fav ? ' is-fav' : ''}" aria-pressed="${r.fav}${__xT("5bJka9iy-cjO9htvqLj-Im6GF9nhLnfhmJ_WDFOPk3A")}${esc(r.name)}">
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3.1 6.4 7 1-5.1 4.9 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5.1-4.9 7-1z"/></svg></button>`;
export function managePage(page) {
    const { pm, names, state: s, main } = page;
    const folders = getPresetFolders(), members = new Map(folders.members);
    const cats = [...folders.folders.map(f => [f.id, f.name]), [LOOSE_PRESETS, __xT("NKklG9u4")]];
    const labels = new Map(cats), stars = PresetStars.read(), notes = PresetNotes.read();
    const local = SillyTavern.getContext().extensionSettings.zero?.groups;
    s.fav ??= 'all';
    if (!labels.has(s.cat))
        s.cat = ALL_PRESETS;
    const rows = names.map(name => {
        const cat = members.get(name) ?? LOOSE_PRESETS;
        const data = pm.getCompletionPresetByName(name);
        const groups = readGroupPayload(data)?.groups ?? local?.[name] ?? [];
        const count = presetOrderIds(data)?.length ?? data?.prompts?.length ?? 0;
        const sub = [name === page.active ? __xT("SaA0ltkq6D3") : '', labels.get(cat), count + __xT("Wi0uhK"), groups.length + __xT("Witetz")].filter(Boolean).join(__xT("3FDRl_lT"));
        return { name, key: name, cat, note: notes.get(name) || '', fav: stars.has(name), sub };
    });
    const draw = editorList(page, {
        rows, title: __xT("Hm9Lp5CV"), search: __xT("G_iUqsFRFUkgDcSLAvDJTM4m"), empty: __xT("rk-pc3HkD-WIl1Hx2Jfjlqox"), unit: __xT("Wi0090"),
        tools: segments('fav', [['all', __xT("vNFnf2")], ['fav', __xT("2idT8Jwy")]], s.fav) + `${__xT("e6FDU4HYQq3b1rhRdAYMcNtDbgFoZGapag62LZSLNEaSbA9UMOfpAozHAl5h5JP1W2l96qgrpKyDwxJpUkHf5aItgMb4F4my8V51jqFOrzZzOdu0-p3mB88uyzVCPiH7nvTeIwX9IbqKMFLzjcrQANDxwJUMgNFfRXHrKE7mbmsHVcgnByLkont2HIK2pYNkSVK90D4A7y87RMqGkAVRTgnMBADnYbbHrb2S6nEEANkxOaIQ4HltHTgIcZGskcb0QEfHrByaNMoed4wAhAkwS0CBS5pmMOvtBmOBnJsIYacJQANlHS2j59MIEkUIq_StcSZLUKw84kSqjBWqaMlHhjcUx5Nh-F9vv3byIr0M")}${options([[ALL_PRESETS, __xT("vNFnf2")], ...cats], s.cat)}</select></label>`,
        match: (r, q) => (s.fav === 'all' || r.fav) && (s.cat === ALL_PRESETS || s.cat === r.cat) && (!q || contains(r.name, q) || contains(r.note, q)),
        end: star,
        batch(names, move) {
            if (!move) {
                page.save(async () => { await handleBatchDelete(names); page.refresh(); });
                return;
            }
            const body = '<ul class="z8-names">' + names.map(name => '<li>' + esc(name) + '</li>').join('') + '</ul>' +
                field(__xT("qSgE4_gl1DW"), '<select class="ctl-select" data-dest>' + options(cats, cats[0][0]) + '</select>');
            const pop = page.sheet(__xT("yQmVGplT") + names.length + __xT("VoWv_IvPyhr"), body, saveButton(__xT("vSD4gv_1T4j")));
            pop.querySelector('[data-submit]').onclick = () => page.save(async () => {
                const dest = pop.querySelector('[data-dest]').value;
                const latest = getPresetFolders();
                if (dest !== LOOSE_PRESETS && !latest.folders.some(f => f.id === dest))
                    throw Error(__xT("Qn9FsZhDgzFrEUSXECW"));
                if (names.some(n => !pm.getCompletionPresetByName(n)))
                    throw Error(__xT("fP_J_gmKjp5Xne35tASj-pDQ7kynK2"));
                savePresetFolders(movePresets(latest, names, dest));
                page.dismiss();
                page.refresh();
            });
        },
        toggle(i, btn, redraw) {
            const row = rows[i];
            const values = PresetStars.read();
            if (values.has(row.name))
                values.delete(row.name);
            else
                values.add(row.name);
            PresetStars.write(values);
            row.fav = values.has(row.name);
            btn.setAttribute('aria-pressed', String(row.fav));
            btn.classList.toggle('is-fav', row.fav);
            if (s.fav === 'fav')
                redraw();
        },
        edit(row) {
            const groups = buckets(readView(pm, row.name), true);
            const count = groups.length + __xT("uwz5Pesx8db7sz") + groups.reduce((n, g) => n + g.rows.length, 0) + __xT("Wi0uhK");
            const body = `<div class="panel-body form-stack mg-editor">
                <div class="form-grid-2">${field(__xT("KJDGgSIXODb"), input('name', row.name))}
                ${field(__xT("gA0e3_gl1DW"), `${__xT("gzLccQcVqo0r7np9KaO6JHmMnDoMdGzSNKKs1DpOjTvheKqMX9bWL6fQDMNnNDQNppTdDA5CfOO_6gAvu3Pu3Glyu9KgpdfZYZZPZLwiCiolLzDDpmuw-z7Spj64aBu2soKAeNgojLyZx_-7")}${options(cats, row.cat)}</select>`)}</div>
                ${field(__xT("cq_-CpSZaC0"), `<textarea class="ctl-textarea" data-note rows="2">${esc(row.note)}</textarea>`)}
                ${groupList(groups, count)}</div>`;
            return { body, title: __xT("hS6r2dvPyhr"), mobileTitle: row.name, meta: row.name === page.active ? __xT("SaA0ltkq6D3") : '',
                count, preview: '<div class="panel-body mg-reader">' + groupList(groups) + '</div>',
                read: container => mountReading(container, groups, row.name),
                save: __xT("uNAS_YQqGq3"), success: __xT("tchaXhMGxVxJTK"), mount: find => mountReading(find('note').closest('.mg-editor'), groups, row.name, true),
                dirty: v => v('name') !== row.name || v('cat') !== row.cat || v('note') !== row.note,
                async commit(v) {
                    let name = v('name').trim();
                    if (!name)
                        throw Error(__xT("6KIy6vWxO8L2n-ON9DA"));
                    const cat = v('cat'), note = v('note');
                    if (!pm.getCompletionPresetByName(row.name))
                        throw Error(__xT("fP_J_gmKz6AQ-e35tASj-pDQAvwRM0"));
                    if (cat !== LOOSE_PRESETS && !getPresetFolders().folders.some(f => f.id === cat))
                        throw Error(__xT("wO1OBOmKjp5Xne35tASj-pDQAvwRM0"));
                    if (name !== row.name) {
                        name = await handleRename(row.name, name);
                        if (!name)
                            return false;
                    }
                    if (cat !== row.cat)
                        savePresetFolders(movePresets(getPresetFolders(), [name], cat));
                    if (note !== row.note) {
                        const updated = PresetNotes.read();
                        if (note)
                            updated.set(name, note);
                        else
                            updated.delete(name);
                        PresetNotes.write(updated);
                    }
                    s.key = name;
                }
            };
        }
    });
    main.querySelector('.segmented').onclick = e => {
        const btn = e.target.closest('[data-fav]');
        if (btn && s.fav !== btn.dataset.fav && page.mayLeave()) {
            s.fav = btn.dataset.fav;
            selectSegment(btn);
            draw();
        }
    };
    installLibraryActions(page, rows);
    const category = main.querySelector('[data-category]');
    category.onchange = () => { if (!page.mayLeave()) {
        category.value = s.cat;
        return;
    } s.cat = category.value; draw(); };
}
