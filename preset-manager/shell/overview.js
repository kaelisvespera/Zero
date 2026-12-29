import { T as __xT } from "../../textTable.js?v=1.2.0";
import { syncPresetFolderSelect } from "../../core/presets/folders.js?v=1.2.0";
import { rememberPreset } from "../../core/presets/baseline.js?v=1.2.0";
import { ThemeManager } from "../../shared/ui/theme-manager.js?v=1.2.0";
import { popupChoices } from "../../shared/pickers/choices.js?v=1.2.0";
import { empty, esc, head, installSheet, installActions } from "../../shared/ui/controls.js?v=1.2.0";
import { stitchPage } from "../stitch/page.js?v=1.2.0";
const pages = {
    stitch: stitchPage,
    contrast: async (page) => { const mod = await import("../compare/page.js?v=1.2.0"); if (!page.signal.aborted)
        return mod.comparePage(page); },
    check: async (page) => { const mod = await import("../checker/page.js?v=1.2.0"); if (!page.signal.aborted)
        return mod.checkPage(page); },
    regex: async (page) => { const mod = await import("../regex/page.js?v=1.2.0"); if (!page.signal.aborted)
        return mod.regexPage(page); },
    manage: async (page) => { const mod = await import("../manage/page.js?v=1.2.0"); if (!page.signal.aborted)
        return mod.managePage(page); },
    settings: settingsPage
};
const routes = {
    stitch: __xT("aAILW2"), contrast: __xT("8uZzO0"), check: __xT("q9FohK"), regex: __xT("BSPsVz"), manage: __xT("xAPg02"), settings: __xT("M9ZftK")
};
const fields = {
    src: ['stitch-preset-source', 'stitch_a'], dest: ['stitch-preset-target', 'stitch_b'],
    left: ['contrast-preset-a', 'a'], right: ['contrast-preset-b', 'b'],
    check: ['check-preset-select', 'check_preset'], regex: ['regex-preset-source'], regexTarget: ['regex-preset-target']
};
const el = id => document.getElementById(id);
function settingsPage(page) {
    const { root, panel, signal, api } = page;
    api.renderSettingsTab();
    const settings = el('zero-tab-settings');
    root.hidden = true;
    settings.addEventListener('click', event => {
        const summary = event.target.closest('.zero-update-notes>summary');
        if (!summary)
            return;
        const body = summary.parentElement.querySelector('.zero-update-notes-body');
        if (!body)
            return;
        event.preventDefault();
        page.sheet(__xT("EubpdDqhkUbBhYPB"), body.outerHTML);
    }, { signal });
    panel.syncQuickSize?.();
}
export function createOverview(panel, api) {
    const host = panel.querySelector('.zero-panel-body');
    const root = document.createElement('div');
    root.id = 'zero-overview';
    root.className = 'z4-ui';
    host.append(root);
    root.hidden = true;
    let running = false, current, session, frame = 0, deferred = false;
    const state = {};
    const mode = () => !panel.classList.contains('zero-pc') || panel.clientWidth < 760 ? 'mobile' : 'pc';
    const active = () => panel.querySelector('.zero-tab-link.active')?.dataset.tab;
    const abort = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        current?.main.dismissPicker?.();
        current?.controller.abort();
        current = null;
        deferred = false;
        root.replaceChildren();
    };
    const refresh = () => {
        if (!running || frame)
            return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            if (!running)
                return;
            if (current?.dirty || current?.busy || current?.dialog?.()) {
                deferred = true;
                return;
            }
            show(active());
        });
    };
    const changed = e => {
        if (!current || current.tab === 'settings')
            return;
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
    const choices = new Map();
    function select(key, name, persist = true) {
        const last = fields[key][1];
        if (persist && last)
            localStorage.setItem('zero_last_' + last, name);
        if (name) {
            choices.set(key, name);
            rememberPreset(name);
        }
    }
    function go(tab, target = {}) {
        if (!running || !Object.hasOwn(pages, tab) || !mayLeave())
            return;
        const next = state[tab] ??= {};
        if (target.field)
            select(target.field, target.name);
        if (tab === 'regex' && target.field) {
            next.comparing = !!target.compare;
            if (target.compare)
                select('regexTarget', target.compare);
            if (target.key != null)
                next.enabled = 'all';
        }
        if (target.key != null)
            Object.assign(next, {
                query: '', fav: 'all', cat: null, key: target.key, locate: target
            });
        current?.dismiss(false);
        if (active() === tab)
            show(tab);
        else
            panel.querySelector('.zero-tab-link[data-tab="' + tab + '"]').click();
    }
    async function show(tab) {
        if (!Object.hasOwn(pages, tab) || !running)
            return;
        if (current?.tab === tab && (current.dirty || current.busy || current.dialog?.())) {
            deferred = true;
            return;
        }
        const position = current?.tab === tab ? current.main.scrollTop : 0;
        abort();
        el('zero-tab-settings').style.display = tab === 'settings' ? 'flex' : 'none';
        root.hidden = false;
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
            go, title: routes[tab],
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
        installActions(page);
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
                    const last = fields[key][1];
                    const chosen = choices.get(key) ?? (last && localStorage.getItem('zero_last_' + last));
                    return names.includes(chosen) ? chosen : peer ? names.find(n => n !== peer) || '' : names.includes(page.active) ? page.active : names[0];
                };
                const selectModel = document.createElement('select');
                const namesOnly = [], favorites = [];
                for (const name of names)
                    (name.startsWith(__xT("pdc")) ? favorites : namesOnly).push(name);
                syncPresetFolderSelect(selectModel, namesOnly, null, { favorites });
                const options = selectModel.innerHTML;
                page.options = options;
                page.picker = (key, title, name) => `<select class="ctl-select" id="${fields[key][0]}" data-key="${key}" aria-label="${title}" title="${esc(name)}">${options}</select>`;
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
            if (!page.located && position)
                main.scrollTop = position;
        }
        catch (error) {
            if (signal.aborted)
                return;
            console.warn(__xT("bhG6FW6W_vIcS5WhVy6M-YdEmF28_PGAI20"), tab, error);
            main.innerHTML = `<section class="group-panel">${head(routes[tab])}${empty(error.message)}</section>`;
        }
    }
    const view = {
        show, refresh, mayLeave, select, go,
        get page() { return current; },
        open() {
            if (running)
                return;
            running = true;
            session = new AbortController();
            const { signal } = session;
            for (const name of ['zero-content-updated', 'zero-preset-saved', 'zero-presets-list-changed',
                'zero-preset-folders-changed', 'zero-snapshot-applied', 'zero-local-groups-changed']) {
                window.addEventListener(name, changed, { signal });
            }
            document.addEventListener('st-myriad-umbrella:preset-groups-changed', changed, { signal });
            const resize = new ResizeObserver(([entry]) => {
                if (entry.contentRect.width && current && mode() !== root.dataset.mode)
                    refresh();
            });
            resize.observe(panel);
            signal.addEventListener('abort', () => resize.disconnect(), { once: true });
        },
        close() {
            running = false;
            session?.abort();
            abort();
            root.hidden = true;
            choices.clear();
            el('zero-tab-settings').style.display = 'none';
            for (const tab of Object.keys(state))
                delete state[tab];
        }
    };
    return view;
}
