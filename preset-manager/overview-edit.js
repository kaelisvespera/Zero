import { T as __xT } from "../textTable.js?v=1.1.25";
import { PresetNotes, PresetStars } from "../qr-snapshot/state.js?v=1.1.25";
import { readGroupPayload, presetOrderIds } from "../qr-snapshot/shared-groups.js?v=1.1.25";
import { getPresetFolders, movePresets, savePresetFolders, ALL_PRESETS, LOOSE_PRESETS } from "./preset-folders.js?v=1.1.25";
import { handleRename, handleBatchDelete } from "./manage.js?v=1.1.25";
import { readView } from "./migration.js?v=1.1.25";
import { writeRules } from "./regex-tab.js?v=1.1.25";
import { replaceWorker } from "./regex-lab.js?v=1.1.25";
import { getPresetRegexScripts } from "./utils.js?v=1.1.25";
import { buckets, caption, empty, esc, head, more, options, search, segments, selectSegment } from "./overview-ui.js?v=1.1.25";
const field = (label, html) => `<label class="form-row"><span class="field-label">${label}</span>${html}</label>`;
const input = (key, value) => `<input class="ctl-input" data-${key} value="${esc(value)}">`;
const saveButton = label => `<button class="z4-btn z4-btn-primary" data-submit>${label}</button>`;
const tag = (name, extra = '') => `<div class="pair-end"><span class="panel-meta num">${esc(name)}</span>${extra}</div>`;
const contains = (value, q) => String(value ?? '').toLowerCase().includes(q);
function editorList(page, config) {
    const { main, mobile, state: s, signal } = page;
    s.query ??= '';
    main.innerHTML = `<div class="control-bar">${config.tools}
        <input type="search" class="ctl-input search-input" value="${esc(s.query)}" placeholder="${config.search}" aria-label="${config.search}"></div>
        <div class="split-grid">
            <section class="group-panel">${head(config.title, tag('', more(config.actions)))}<div class="list-rows"></div></section>
            ${mobile ? '' : '<section class="group-panel" data-editor></section>'}
        </div>`;
    const list = main.querySelector('.list-rows'), right = main.querySelector('[data-editor]');
    const searchField = main.querySelector('input[type=search]');
    let stop, mounted;
    const release = () => { stop?.(); stop = null; mounted = null; page.dirty = false; };
    signal.addEventListener('abort', release, { once: true });
    function open(i, editing = false) {
        const item = config.rows[i];
        if (!item) {
            release();
            right.innerHTML = empty(__xT("6KnWz7jYwy9VspQS19W"));
            return;
        }
        if (!page.mayLeave())
            return;
        if (item === mounted && !editing) {
            list.querySelector('[data-open="' + i + '"]')?.parentElement.classList.add('is-selected');
            return;
        }
        const def = config.edit(item, i);
        if (mobile && page.dialog())
            page.dismiss(false);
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
                right.innerHTML = head(item.name, edit) + def.preview;
                form = right;
            }
            stop = def.read(form);
            form.querySelector('[data-edit-now]').onclick = () => select(i, true);
            return;
        }
        if (mobile)
            form = page.sheet(def.mobileTitle, def.body, saveButton(def.save), release);
        else {
            right.innerHTML = head(def.title, tag(def.meta)) + def.body;
            right.querySelector('.panel-body').insertAdjacentHTML('beforeend', `<div class="mg-save">${saveButton(def.save)}</div>`);
            form = right;
        }
        const find = key => form.querySelector('[data-' + key + ']');
        const value = key => find(key).value;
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
        stop = def.mount?.(find, value);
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
        actions.insertAdjacentHTML('afterbegin', __xT("XX1hAlsxt4uWqxOh1vKsqDVbkvan9q6uMw8pulMcq5Gp4j7-cX0SolGpYaj2mkgCDPo4P6N82TwCpvaNJJMjGV3D-i9ROM-O-DRZGSfC2S-KniRx3sPoFiwo6O2IMZ8JoUTNvdYiwIOEIo7-Lk3CueoeY1xHdua6NB9I2kDnMy6tGNBEgTxG84TKUP0qUSwogjV-vxNKzIeloo_a5K7EMkndC6cyM2"));
        modeButton = actions.querySelector('[data-batch]');
        list.insertAdjacentHTML('beforebegin', __xT("zbhDishUiJWU7T3T8Spjb3WP4XsDSsuKKJ3aTyb9N3MvBdJuFBtoLFLIA2GUES4iQx66PIzBWndjPEAvRsRJbvpJ592enq7Y2i-SRBKlpgxKBVSglCfavRfjRnn7Gb4PR1VbKr2fh-tMzD9bqlNfnX0GaPfh7fsCcn_iBvFZfUVPmI1Et72_49_hu3fPLgrUITyPAB1srCYcxiIfd0qXqzU4ehXA3VNDV0kuE77eOaHWTR1NT4bXcg2SHacdWuqiCTTCUeZzaqSifphdRyixhcqQa4l_B1B1JTc9keZiQhAIgwlnICLRY_7nXmC1XcNADfHenMpNpUejRv2QST-Isy3vyn3AWu_hDpJ7Xr5fhTKJgU3H5IsFjkDjE-XL7hQTll3T0H84yzpwubyJM2IA0mCYb4Ej84fCVG1hAcEO-ytpoBOqqqHaNQbQjCXIlqm36gs2_TVEV8CBPAbd_y4x3GVdtQAPlMzwaeZcWn2buxoS71Wpg5rEM9RnhP6wIhpTBuJXCjHuKRwm5qKM"));
        toolbar = list.previousElementSibling;
        modeButton.onclick = () => {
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
    function draw() {
        const visible = [];
        const q = s.query.toLowerCase().trim();
        const html = config.rows.map((row, i) => {
            if (!config.match(row, q))
                return '';
            visible.push(i);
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
        list.innerHTML = html || empty(config.empty);
        main.querySelector('.panel-meta').textContent = visible.length + config.unit;
        if (!page.dirty) {
            const index = visible.find(i => config.rows[i].key === s.key) ?? visible[0];
            if (mobile)
                list.querySelector('[data-open="' + index + '"]')?.parentElement.classList.add('is-selected');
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
    const name = pick('regex');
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
    editorList(page, {
        tools: `${__xT("oLxpRPUTqoR_D7e5OWpYY9F_NT0W6ihDOgCwi2CX_-bBctgpZldbStNVUxLo4DfxdEvoF3vQ6hhxMQ4Ry3N7-fbAWfBbHhGB3XZmgC4auMHIKW_MZgKKujXDPFhhfFtd5QkiTg9020xV3jL1X-Qbok5x5hnDpNjR0RYSipXn")}${picker('regex', __xT("0azz2zC0sHQx0KUk"), name)}</label>`,
        title: __xT("wh_blhSll32"), actions: __xT("lFmXzN38obc1csu5Xni1y2"), search: __xT("G_iUqEFaMeggDoHhDAOt7Okc"), empty: __xT("KogjQbcZDpT_mf310TOZjYea5Hx"), unit: __xT("Wi0uhK"), rows,
        match: (r, q) => !q || contains(r.name, q) || contains(r.sub, q) || contains(r.rule.replaceString, q),
        end: switchHTML,
        toggle: (i, btn) => page.save(async () => {
            const row = rows[i];
            await write(row, { disabled: !row.rule.disabled });
            btn.classList.toggle('is-on', !row.rule.disabled);
            btn.setAttribute('aria-checked', String(!row.rule.disabled));
        }),
        edit(row) {
            const raw = row.sub || '';
            const parts = raw.match(/^\/([\s\S]*)\/([a-z]*)$/i);
            const flags = parts?.[2] ?? '', pattern = parts?.[1] ?? raw, replacement = row.rule.replaceString ?? '';
            const body = `<div class="panel-body form-stack">
                <div class="form-grid-2">${field(__xT("zqPblpIXODb"), input('name', row.name))}${field(__xT("wy3y2vGoF0gIN6mX31JblBubcrgnjz"), input('flags', flags))}</div>
                <input type="hidden" data-wrapped value="${parts ? '1' : ''}">
                ${field(__xT("z18TRlZKcpxHw0"), input('pattern', pattern))}
                ${field(__xT("ezz-nbsw"), `<textarea class="ctl-textarea mono" rows="2" data-replacement>${esc(replacement)}</textarea>`)}
                ${field(__xT("eh8BgRSdLB1"), '<textarea class="ctl-textarea mono" rows="3" maxlength="4000" data-sample></textarea>')}${__xT("OzaBGRaf7KfIql0NhTcmkiZ7fbsrIX_Ur9mAmEKyq5yBDX6sleO7zOHoL-s0UyQtkbleJ_QO7yBSNm5NNgzjK0I6hfnvxfBzSjnu8S0xdEBcMxxvuWZl40nFNOGiqGxexocd8jscULQxuYeb-ZD10IOxGnMlEFX4gsAy2HvDa3kaO65gv2OZYSSueCn7y7P6dA-y_exCKo3t7E1ijh9GnZ_Yx7AKq5pB3JFoxdJ1-IvWB4lHMm8TyTPzbdyKS82WJ9IUb6GDxxDtPwJv_YysO6r4gbHLs0Z0-oh3uDJaQ9vTSpaEwAim400JPkhmKxwipuR0tH94GiCX2m5MF8xyxA5ukJDRLJPaoSY9q8fTXV2zne5UYKN_-EJtp2HcUDzsEHrF6ApfEQsVSpv41p0js2J2E76N7WL4ins207UDADiKQCv6hDcvpT2ZwwawQvaWOuOS3-B8m2eXfh2cg7R79KMDfraw0WgLhhj5LKxw")}`;
            return { body, title: __xT("J8H9gO6NOYiTZ0"), mobileTitle: __xT("J8H9gO6NOYiTZ0"), meta: row.rule.disabled ? __xT("2irIG_F7") : __xT("2idso_F7"),
                save: __xT("uNAS_wvcJfj"), success: __xT("tchaXhMG7_zYv2"), mount: regexPreview,
                dirty: v => v('name') !== row.name || v('pattern') !== pattern || v('flags') !== flags || v('replacement') !== replacement,
                async commit(v) {
                    const scriptName = v('name').trim();
                    if (!scriptName || !v('pattern'))
                        throw Error(__xT("_rCUgliZHSt_jDNkQw6j-WWrmhPwM0"));
                    if (v('pattern') !== pattern || v('flags') !== flags)
                        new RegExp(v('pattern'), v('flags'));
                    await write(row, { scriptName, findRegex: patternOf(v), replaceString: v('replacement') });
                    page.state.key = row.rule.id || scriptName;
                }
            };
        }
    });
}
function groupList(groups) {
    return `${__xT("zbQl8TZULEKMS94Qrih-w2q2JSB2FnCzbTu55LoYk3u0CiUDerc5j_RcO_NX-upyQVccj4Fw4eV5J46Ss6YBAOOdZ4dmRLx-fSEIZbCiF5XMKzWckJach9KqIAkD03x4iMcL8oa0GeUhj6mE2X2Wj-KrD8gksV2vjMSBu6JBIO3xgvbdbgK-cIS23a8HDfQxlepOjHcoThfUTWoxycsN7zWqvGSu0WrkUISlIbQVJWFo-WRZOXyY-fGtwjRg6c8WodUy4_guXEf_YXsPn_W")}${groups.length}${__xT("uwz5Pesx8db7sz")}${groups.reduce((n, g) => n + g.rows.length, 0)}${__xT("1TST4N5kjFLTEaRQVDkuMyTWVmI-6YGeIoiyt4zU0HPEkD6VhWckhsrS55ElEQrxes__bsJT_8UXRwJK858WDWsKBd8CRvKxUKXvE-9TfA2cILL-jjH56DpNVIYwOFrv")}${groups.map((g, i) => `<details class="mg-group" data-group-index="${i}">
            <summary class="mg-group-summary"><svg class="mg-chevron" viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4l6 6-6 6"/></svg>
            <span class="mg-group-name">${esc(g.name)}</span><span class="mg-group-count">${g.rows.length}${__xT("nLDwEVSH2nn61IPQ7MUz-tG_B1QCZAbJtE6vsggGpg7X6cggSsMtSbtF12QAfsuhhw4Rk3thEnH5Ina66jhZGbA0YPd4DX8TwOrmeK")}`).join('') || empty(__xT("XbyPCGHyF9x"))}</div></section>`;
}
function mountReading(container, groups) {
    const rows = container.querySelector('.group-list');
    function add(part) {
        const list = part.querySelector('.mg-items') || part.appendChild(document.createElement('div'));
        list.className = 'mg-items';
        const entries = groups[part.dataset.groupIndex].rows;
        const start = list.childElementCount, end = Math.min(start + 24, entries.length);
        const fragment = document.createDocumentFragment();
        for (let i = start; i < end; i++) {
            const row = entries[i], enabled = row.slot?.enabled ?? row.p.enabled ?? true;
            const block = document.createElement('article');
            const body = String(row.p.content ?? '');
            block.className = 'mg-item';
            block.innerHTML = '<header><b></b><small></small></header><p></p>';
            block.querySelector('b').textContent = row.name;
            const label = block.querySelector('small');
            label.textContent = enabled ? __xT("0NIjW2") : __xT("rRFqj0");
            label.classList.toggle('is-on', enabled);
            block.querySelector('p').textContent = body.length > 110 ? body.slice(0, 110) + __xT("HP3") : body || __xT("XbyPCGp5rv3");
            if (body.length > 110) {
                const button = document.createElement('button');
                button.type = 'button';
                button.dataset.full = String(i);
                button.setAttribute('aria-expanded', 'false');
                button.textContent = __xT("blfH3e43rv3");
                block.append(button);
            }
            fragment.append(block);
        }
        list.append(fragment);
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
        if (e.target.matches('details.mg-group[open]') && e.target.children.length === 1)
            add(e.target);
    };
    const read = e => {
        const button = e.target.closest('button');
        const part = button?.closest('.mg-group');
        if (!part)
            return;
        if (button.hasAttribute('data-next')) {
            add(part);
            return;
        }
        if (!button.hasAttribute('data-full'))
            return;
        const row = groups[part.dataset.groupIndex].rows[button.dataset.full];
        const open = button.getAttribute('aria-expanded') !== 'true';
        button.setAttribute('aria-expanded', String(open));
        button.textContent = open ? __xT("1brq2G43rv3") : __xT("blfH3e43rv3");
        const text = String(row.p.content);
        button.previousElementSibling.textContent = open ? text : text.slice(0, 110) + __xT("HP3");
        if (!open)
            button.scrollIntoView({ block: 'nearest' });
    };
    rows.addEventListener('toggle', reveal, true);
    rows.addEventListener('click', read);
    if (groups.length === 1)
        rows.firstElementChild.open = true;
    return () => {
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
        rows, title: __xT("Hm9Lp5CV"), actions: __xT("Uo_TgUljjL6TEJjALhn08wfI8RdHSj38czh"), search: __xT("G_iUqsFRFUkgDcSLAvDJTM4m"), empty: __xT("rk-pc3HkD-WIl1Hx2Jfjlqox"), unit: __xT("WitCsz"),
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
            const groups = buckets(readView(pm, row.name));
            const body = `<div class="panel-body form-stack mg-editor">
                <div class="form-grid-2">${field(__xT("KJDGgSIXODb"), input('name', row.name))}
                ${field(__xT("gA0e3_gl1DW"), `${__xT("gzLccQcVqo0r7np9KaO6JHmMnDoMdGzSNKKs1DpOjTvheKqMX9bWL6fQDMNnNDQNppTdDA5CfOO_6gAvu3Pu3Glyu9KgpdfZYZZPZLwiCiolLzDDpmuw-z7Spj64aBu2soKAeNgojLyZx_-7")}${options(cats, row.cat)}</select>`)}</div>
                ${field(__xT("cq_-CpSZaC0"), `<textarea class="ctl-textarea" data-note rows="2">${esc(row.note)}</textarea>`)}
                ${groupList(groups)}</div>`;
            return { body, title: __xT("hS6r2dvPyhr"), mobileTitle: row.name, meta: row.name === page.active ? __xT("SaA0ltkq6D3") : '',
                preview: '<div class="panel-body mg-reader">' + groupList(groups) + '</div>',
                read: container => mountReading(container, groups),
                save: __xT("uNAS_YQqGq3"), success: __xT("tchaXhMGxVxJTK"), mount: find => mountReading(find('note').closest('.mg-editor'), groups),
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
    const category = main.querySelector('[data-category]');
    category.onchange = () => { if (!page.mayLeave()) {
        category.value = s.cat;
        return;
    } s.cat = category.value; draw(); };
}
