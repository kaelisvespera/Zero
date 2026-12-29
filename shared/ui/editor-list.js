import { T as __xT } from "../../textTable.js?v=1.2.0";
import { esc, head, empty, caption, search } from "./controls.js?v=1.2.0";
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
export { editorList, field, input, contains, saveButton };
