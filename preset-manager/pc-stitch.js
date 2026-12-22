import { T as __xT } from "../textTable.js?v=1.1.15";
import { GroupManager, UiStateManager } from "../qr-snapshot/state.js?v=1.1.15";
const id = k => document.getElementById(k);
export function setupStitch(panel) {
    const tab = id('zero-tab-stitch'), a = id('stitch-list'), b = id('stitch-peek-list');
    id('stitch-mode-toggle').title = __xT("EkgfnIwo79Usq840d8Qwe2");
    const controls = id('stitch-controls'), execute = id('stitch-batch-execute');
    const pc = () => panel.classList.contains('zero-pc');
    const button = (key, txt, title = txt) => `<button type="button" class="z-desktop z-btn" id="${key}" title="${title}">${txt}</button>`;
    controls.insertAdjacentHTML('afterbegin', '<b class="z-desktop" id="pc-selected"></b>');
    execute.insertAdjacentHTML('beforebegin', button('pc-clear', __xT("OkjP-z")) + '<small class="z-desktop" id="pc-dest"></small>');
    id('stitch-preset-source-open').after(Object.assign(document.createElement('small'), { id: 'pc-total-a', className: 'z-desktop' }));
    id('stitch-preset-target-open').after(Object.assign(document.createElement('small'), { id: 'pc-total-b', className: 'z-desktop' }));
    new ResizeObserver(() => tab.style.setProperty('--pc-st-foot', controls.offsetHeight + 'px')).observe(controls);
    const drawer = id('stitch-target-peek-drawer');
    let pin, pinnedRow;
    const set = (node, key, value) => { if (node[key] !== value)
        node[key] = value; };
    function sync(event) {
        const n = a.querySelectorAll('.stitch-item-cb:checked').length;
        const only = id('zero-only-selected');
        const caption = __xT("dyyez6Oa") + (n ? ' ' + n : '');
        if (only.textContent !== caption)
            only.textContent = caption;
        if (!n && a.classList.contains('z-selected-only')) {
            a.classList.remove('z-selected-only');
            only.setAttribute('aria-pressed', 'false');
        }
        if (!pc()) {
            pin = null;
            execute.disabled = false;
            execute.title = __xT("L3ttTAIEn4K");
            return;
        }
        if (pin?.target !== id('stitch-preset-target').value)
            pin = null;
        const hidden = a.querySelector('.pc-kept')?.querySelectorAll(':checked').length || 0;
        const dest = id('pc-dest'), selected = id('pc-selected');
        set(selected, 'textContent', __xT("2idx-_lT") + n + __xT("Wi0uhK") + (hidden ? __xT("2Q55hRD7IXBiafb8") + hidden : ''));
        set(selected, 'title', hidden ? __xT("Et7U3h92DnTsisw4t6hwIAgCtw_ACzdVgrRwx2") : '');
        controls.classList.toggle('pc-picked', !!n);
        set(dest, 'textContent', pin?.label || __xT("6KnWz7jYY2_4a6OIZ9Z"));
        set(dest, 'title', dest.textContent);
        const expanded = drawer.classList.contains('expanded');
        set(execute.dataset, 'caption', pin ? __xT("BK3hGklT") + n + __xT("Wi0uhK") : __xT("-DE3DF8QeJz"));
        set(execute, 'disabled', !n || (!pin && expanded));
        set(execute, 'title', pin ? __xT("88530nrD7UnA9aOIZ9Z") : expanded ? __xT("4ZaBrTe_arG1Pz_-KBzPq9RYEFxQUakPYpTDQK") : __xT("H3Z4eCybB5iJoHuu"));
        let next;
        if (pin) {
            const el = pin.pos === 'top' ? b.querySelector('.stitch-peek-insert-top') :
                pin.pos.after ? b.querySelector('[data-entry-id="' + CSS.escape(pin.pos.after) + '"]') :
                    pin.pos.startLoose ? b.querySelector('[data-ungrouped=true] .stitch-peek-group-header') :
                        b.querySelector('.stitch-peek-group-header[data-gid="' + CSS.escape(pin.pos.startGroup) + '"]');
            next = el;
        }
        if (pinnedRow !== next) {
            pinnedRow?.classList.remove('pc-pinned');
            pinnedRow = next;
            next?.classList.add('pc-pinned');
        }
        const source = event?.type === 'zero-selection-change' ? event : event?.originalEvent;
        const changed = source?.target?.closest('.stitch-group');
        for (const box of (changed || a).querySelectorAll('.stitch-group-select-all')) {
            const group = box.closest('.stitch-group');
            const all = group.querySelectorAll('.stitch-item-cb').length;
            const count = group.querySelectorAll('.stitch-item-cb:checked').length;
            set(box, 'checked', !!all && count === all);
            set(box, 'indeterminate', !!count && count < all);
        }
    }
    let desktop = pc();
    panel.addEventListener('zero-layout', () => {
        if (desktop !== pc()) {
            desktop = pc();
            sync();
        }
    });
    tab.addEventListener('zero-selection-change', sync);
    $(a).on('change.zeroSelection', sync);
    const observer = new MutationObserver(sync);
    observer.observe(drawer, { attributes: true, attributeFilter: ['class'] });
    observer.observe(a, { childList: true });
    observer.observe(b, { childList: true });
    id('pc-clear').onclick = () => {
        for (const cb of a.querySelectorAll('input:checked'))
            cb.checked = false;
        a.dispatchEvent(new Event('zero-selection-change', { bubbles: true }));
    };
    execute.addEventListener('click', e => {
        if (!pc() || !pin)
            return;
        e.stopPropagation();
        if (pin.target === id('stitch-preset-target').value)
            b.insertSelected?.(pin.pos);
    });
    for (const [i, pane] of [a, b].entries()) {
        const pre = i ? 'stitch-peek' : 'stitch';
        const search = id(pre + '-search-container');
        const box = search.firstElementChild;
        const only = id(i ? 'zero-only-stitched' : 'zero-only-selected');
        const mark = document.createComment('return');
        only.before(mark);
        const mount = () => {
            if (pc() && panel.clientWidth >= 850) {
                if (only.parentElement !== box)
                    box.append(only);
            }
            else if (only.parentElement !== mark.parentElement)
                mark.after(only);
        };
        new ResizeObserver(mount).observe(panel);
        panel.addEventListener('zero-layout', mount);
        mount();
        box.insertAdjacentHTML('beforeend', button(pre + '-fold', __xT("kdK"), __xT("Xu-1olHZm0ycCpk69kiqSdwd")));
        const fold = id(pre + '-fold');
        fold.onclick = e => {
            e.stopPropagation();
            const name = i ? id('stitch-preset-target').value : window.zero_stitch_sourceName;
            const bodies = [...pane.querySelectorAll('.' + pre + '-group-body')];
            const close = !bodies.some(x => x.style.display === 'none');
            const groups = new Set();
            for (const body of bodies) {
                body.style.display = close ? 'none' : 'flex';
                body.previousElementSibling.querySelector('.' + pre + '-group-chevron').style.transform = close ? 'rotate(-90deg)' : '';
                if (body.parentElement.dataset.ungrouped === 'true')
                    UiStateManager.save({ ungroupedCol: close });
                else
                    groups.add(body.parentElement.dataset.gid);
            }
            if (GroupManager.hasShared(name))
                for (const gid of groups)
                    GroupManager.setCollapse(name, gid, close);
            else if (groups.size)
                GroupManager._save(name, GroupManager.get(name).map(g => groups.has(String(g.id)) ? { ...g, col: close } : g));
        };
    }
    tab.pin = (target, pos, label) => {
        pin = pos ? { target, pos, label } : null;
        sync();
    };
    tab.keep = (name, full, shown) => {
        const keep = new Set();
        if (pc() && name === window.zero_stitch_sourceName) {
            for (const cb of a.querySelectorAll('.stitch-item-cb:checked'))
                keep.add(window.zero_stitch_promptsA[cb.dataset.index]?.identifier);
        }
        if (name !== window.zero_stitch_sourceName) {
            pin = null;
            a.classList.remove('z-selected-only');
            id('zero-only-selected').setAttribute('aria-pressed', 'false');
        }
        const visible = new Set(shown.map(p => p.identifier));
        const rest = full.filter(p => keep.has(p.identifier) && !visible.has(p.identifier));
        id('pc-total-a').textContent = __xT("n8YQ0sdfzTIsdjxonZ2") + full.length + __xT("Wi0uhK");
        return () => {
            if (!pc())
                return;
            for (const cb of a.querySelectorAll('.stitch-item-cb'))
                cb.checked = keep.has(shown[cb.dataset.index].identifier);
            if (rest.length) {
                window.zero_stitch_promptsA = shown.concat(rest);
                a.insertAdjacentHTML('beforeend', '<div hidden class="pc-kept">' + rest.map((_, i) => '<input type="checkbox" class="stitch-item-cb" checked data-index="' + (shown.length + i) + '">').join('') + '</div>');
            }
        };
    };
}
