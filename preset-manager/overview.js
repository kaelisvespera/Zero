import { T as __xT } from "../textTable.js?v=1.1.24";
import { ThemeManager } from "./theme.js?v=1.1.24";
import { popupChoices } from "./migration-picker.js?v=1.1.24";
import { caption, empty, esc, head, installSheet, more, segments, selectSegment, chevron } from "./overview-ui.js?v=1.1.24";
import { stitchPage } from "./overview-join.js?v=1.1.24";
const pages = {
    stitch: stitchPage,
    contrast: async (page) => { const mod = await import("./overview-inspect.js?v=1.1.24"); if (!page.signal.aborted)
        return mod.comparePage(page); },
    check: async (page) => { const mod = await import("./overview-inspect.js?v=1.1.24"); if (!page.signal.aborted)
        return mod.checkPage(page); },
    regex: async (page) => { const mod = await import("./overview-edit.js?v=1.1.24"); if (!page.signal.aborted)
        return mod.regexPage(page); },
    manage: async (page) => { const mod = await import("./overview-edit.js?v=1.1.24"); if (!page.signal.aborted)
        return mod.managePage(page); },
    settings: settingsPage
};
const routes = {
    stitch: __xT("G22IzcUhDEWx-6-fAbhMmKTmOH3"), contrast: __xT("EyOyfZUhEjuijarl2baUjgDWmrr"), check: __xT("QxL88uK8oEKyJUu5U13k52"),
    regex: __xT("0yDresFH7FFMQeegmbpsfsevbJD1U0"), manage: __xT("Ci5DYsijjL6TEJjA8TwCsRQxfSy17F2WoIK"), settings: __xT("3xkkjuK8_fWEt5u5FdBDyz")
};
const fields = {
    src: ['stitch-preset-source', 'stitch_a'], dest: ['stitch-preset-target', 'stitch_b'],
    left: ['contrast-preset-a', 'a'], right: ['contrast-preset-b', 'b'],
    check: ['check-preset-select', 'check_preset'], regex: ['regex-preset-source']
};
const el = id => document.getElementById(id);
function settingsPage({ panel, main, signal, api, root }) {
    api.renderSettingsTab();
    const font = +el('zero-setting-theme-fontsize').value;
    const version = panel.querySelector('.zero-update-notes-badge')?.textContent;
    const link = (id, title, sub) => `<button class="list-row" data-jump="${id}">${caption(title, sub)}${chevron}</button>`;
    main.innerHTML = `<div class="split-grid">
        <section class="group-panel">${head(__xT("JcbB2X6Nr91j2K"))}
        <div class="list-rows">
            <div class="list-row">${caption(__xT("mFGSSlHL8w1"), __xT("uqz_IoOikUgENrg9PbDCTPtC"))}<div class="row-aside">${segments('tone', [['paper', __xT("gkA_Iz")], ['night', __xT("ckA_Iz")]], panel.dataset.skin)}</div></div>
            <div class="list-row">${caption(__xT("ykrMR2SU0wc"), __xT("BVPdd1ua1dM9zJ47"))}<div class="row-aside">${segments('size', [['12', __xT("VbuFV0")], ['14', __xT("OS7gV0")], ['16', __xT("h9VSf2")]], String(font))}</div></div>
        </div></section>
        <section class="group-panel">${head(__xT("RPSmasdfuTc9dAcoZr2"))}<div class="list-rows">
            ${link('zero-main-snapshot', __xT("KJDGgY_C3YA"), __xT("c-pld5JearG9K9fZp7TcF8sbopEAyk_ViKv2T0"))}
            ${link('zero-upgrade-btn', __xT("ekOXCwsq-Yb"), __xT("-gOELvtqBG5P6iPomh7lsCs4wAIGyQ3V68b"))}
            <button class="list-row" data-advanced>${caption(__xT("wZjlyQ6N0BSnBK"), __xT("MvU55sH7XLpmHacP3METsBv7U7W66g8ryaXkr0470jjX1PXT"))}${chevron}</button>
            ${link('notes', __xT("EubpdDqhkUbBhYPB"), version)}
        </div></section>
    </div>`;
    const sync = () => {
        const theme = main.querySelector('[data-tone="' + panel.dataset.skin + '"]');
        if (theme)
            selectSegment(theme);
    };
    el('zero-theme-shortcut').addEventListener('click', sync, { signal });
    main.onclick = e => {
        const btn = e.target.closest('button');
        if (!btn)
            return;
        const { tone, size, jump } = btn.dataset;
        if (tone) {
            panel.applyTone(tone);
            sync();
        }
        if (size) {
            $('#zero-setting-theme-fontsize').val(size).trigger('input');
            root.style.setProperty('--z4-size', size + 'px');
            selectSegment(btn);
        }
        if (jump === 'notes') {
            const notes = panel.querySelector('.zero-update-notes-body');
            if (notes)
                panel.overview.page.sheet(__xT("EubpdDqhkUbBhYPB"), notes.outerHTML);
        }
        else if (jump)
            el(jump)?.click();
    };
}
export function createOverview(panel, api) {
    const host = panel.querySelector('.zero-panel-body');
    const back = document.createElement('button');
    const root = document.createElement('div');
    back.id = 'z4-return';
    back.type = 'button';
    root.id = 'zero-overview';
    root.className = 'z4-ui';
    host.append(back, root);
    back.hidden = root.hidden = true;
    let running = false, current, session, frame = 0, deferred = false;
    const state = {};
    const mode = () => !panel.classList.contains('zero-pc') || panel.clientWidth < 760 ? 'mobile' : 'pc';
    const active = () => panel.querySelector('.zero-tab-link.active')?.dataset.tab;
    const abort = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        current?.controller.abort();
        current = null;
        deferred = false;
        root.replaceChildren();
    };
    const refresh = () => {
        if (!view.primary || !running || frame)
            return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            if (!running || !view.primary)
                return;
            if (current?.dirty || current?.busy || current?.dialog?.()) {
                deferred = true;
                return;
            }
            show(active());
        });
    };
    const changed = e => {
        if (e.detail?.collapseOnly)
            return;
        if (e.detail?.presetName && ['stitch', 'contrast', 'regex', 'check'].includes(current?.tab)) {
            const targets = current.main.querySelectorAll('[data-key]');
            if (targets.length && ![...targets].some(t => t.value === e.detail.presetName))
                return;
        }
        refresh();
    };
    const mayLeave = () => {
        if (current?.busy) {
            toastr.info(__xT("euAGoJSObVMJdXgYRnQm2K"));
            return false;
        }
        if (!current?.dirty)
            return true;
        if (!confirm(__xT("Jplmo3I45y3hx9p2EBLpBK6r")))
            return false;
        current.dirty = false;
        return true;
    };
    function select(key, name, persist = true) {
        const [id, last] = fields[key];
        const field = el(id);
        if (field && field.value !== name)
            field.value = name;
        if (persist && last)
            localStorage.setItem('zero_last_' + last, name);
    }
    async function show(tab) {
        if (!Object.hasOwn(pages, tab) || !running || !view.primary)
            return;
        if (current?.tab === tab && (current.dirty || current.busy || current.dialog?.())) {
            deferred = true;
            return;
        }
        const position = current?.tab === tab ? current.main.scrollTop : 0;
        abort();
        host.classList.add('z4-active');
        root.hidden = false;
        back.hidden = true;
        root.dataset.mode = mode();
        const size = parseInt(ThemeManager.getSettings().fontSize, 10) || 14;
        root.style.setProperty('--z4-size', size + 'px');
        const main = document.createElement('div'), bar = document.createElement('div');
        main.className = 'workspace';
        main.dataset.tab = tab === 'contrast' ? 'diff' : tab;
        bar.className = 'mobile-stitch-bar';
        root.append(main, bar);
        const controller = new AbortController(), signal = controller.signal;
        const page = current = { root, main, bar, tab, api, panel, controller, signal, select, mayLeave, refresh,
            state: state[tab] ??= {}, mobile: root.dataset.mode === 'mobile', resume() { if (deferred)
                refresh(); },
            redraw: () => !signal.aborted && show(tab),
            save: async (fn) => {
                if (signal.aborted || page.busy)
                    return;
                page.busy = true;
                try {
                    await fn();
                }
                catch (error) {
                    toastr.error(esc(error.message || __xT("uNAS_RHZAAh")));
                }
                finally {
                    page.busy = false;
                    page.resume();
                }
            }
        };
        installSheet(page);
        try {
            if (tab !== 'settings') {
                const { names, active } = await api.getPresetsList();
                if (signal.aborted)
                    return;
                page.names = names;
                page.pm = SillyTavern.getContext().getPresetManager('openai');
                if (!page.pm || !names.length)
                    throw Error(__xT("Lk_RGZ_70vrBuZU_AXJxN2"));
                page.active = page.pm.getSelectedPresetName?.() || active;
                page.pick = (key, peer) => {
                    const chosen = el(fields[key][0])?.value;
                    return names.includes(chosen) ? chosen : peer ? names.find(n => n !== peer) || '' : names.includes(page.active) ? page.active : names[0];
                };
                page.picker = (key, title, name) => {
                    const field = el(fields[key][0]);
                    return `<select class="ctl-select" data-key="${key}" aria-label="${title}" title="${esc(name)}">${field.innerHTML}</select>`;
                };
                main.addEventListener('change', e => {
                    const field = e.target;
                    if (!field.dataset.key)
                        return;
                    if (!mayLeave() || !field.value) {
                        field.value = field.title;
                        return;
                    }
                    select(field.dataset.key, field.value);
                    show(tab);
                }, { signal });
            }
            await pages[tab](page);
            if (signal.aborted)
                return;
            for (const field of main.querySelectorAll('select[data-key]')) {
                field.value = field.title;
                select(field.dataset.key, field.value, false);
            }
            popupChoices(main, main.querySelectorAll('select:not(.mg-editor select)'));
            if (position)
                main.scrollTop = position;
        }
        catch (error) {
            if (signal.aborted)
                return;
            console.warn(__xT("bhG6FW6W_vIcS5WhVy6M-YdEmF28_PGAI20"), tab, error);
            main.innerHTML = `<section class="group-panel">${head(routes[tab].split(__xT("h13"))[0], more(routes[tab]))}${empty(error.message)}</section>`;
        }
    }
    const view = {
        primary: true, show, refresh, mayLeave,
        reflect(tab) { if (!view.primary)
            back.textContent = __xT("z9GqoGsxN_DrY2") + routes[tab]; },
        get page() { return current; },
        open() {
            if (running)
                return;
            running = true;
            view.primary = true;
            host.classList.add('z4-active');
            session = new AbortController();
            const { signal } = session;
            for (const name of ['zero-content-updated', 'zero-preset-saved', 'zero-presets-list-changed',
                'zero-preset-folders-changed', 'zero-snapshot-applied', 'zero-local-groups-changed']) {
                window.addEventListener(name, changed, { signal });
            }
            document.addEventListener('st-myriad-umbrella:preset-groups-changed', changed, { signal });
            const resize = new ResizeObserver(([entry]) => {
                if (entry.contentRect.width && view.primary && current && mode() !== root.dataset.mode)
                    refresh();
            });
            resize.observe(panel);
            signal.addEventListener('abort', () => resize.disconnect(), { once: true });
        },
        close() {
            running = false;
            session?.abort();
            abort();
            root.hidden = back.hidden = true;
            for (const tab of Object.keys(state))
                delete state[tab];
        }
    };
    root.addEventListener('click', e => {
        if (!e.target.closest('[data-advanced]') || !mayLeave())
            return;
        const tab = active();
        view.primary = false;
        abort();
        root.hidden = true;
        host.classList.remove('z4-active');
        back.hidden = false;
        back.textContent = __xT("z9GqoGsxN_DrY2") + routes[tab];
        panel.syncPresetPickers?.();
        api.advanced(tab);
        back.focus({ preventScroll: true });
    });
    back.onclick = () => {
        for (const form of panel.querySelectorAll('.pc-issue,#pc-regex-work'))
            if (form.mayLeave && !form.mayLeave())
                return;
        view.primary = true;
        show(active()).then(() => { if (mode() === 'pc')
            root.querySelector('[data-advanced]')?.focus({ preventScroll: true }); });
    };
    return view;
}
