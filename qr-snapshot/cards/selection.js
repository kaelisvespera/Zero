import { T as __xT } from "../../textTable.js?v=1.2.0";
import { h } from "../dom.js?v=1.2.0";
import { showConfirm } from "../dialogs.js?v=1.2.0";
import { SnapshotManager } from "../../core/snapshots/manager.js?v=1.2.0";
import { PresetManager } from "../../core/presets/manager.js?v=1.2.0";
import { closeSnapshotEditor } from "../editor/index.js?v=1.2.0";
import { onPhone, desktopSelection, phoneSelection } from "../layout.js?v=1.2.0";
export function installSnapshotSelection({ header, container, cards, snaps, panel, preset, modal, filtered, refresh }) {
    const actions = header.querySelector('.zero-snapshot-toolbar-main .zero-snapshot-toolbar-actions');
    const selected = new Set();
    let active = false, last = -1;
    const control = (text, onclick) => h('button', { type: 'button', class: 'zero-snapshot-toolbar-control', text, onclick });
    const start = actions.querySelector('.zero-snap-batch');
    start.addEventListener('click', () => setMode(true));
    const count = h('span', { role: 'status' });
    const all = control('', () => {
        const on = selected.size !== snaps.length;
        cards.forEach((_, i) => mark(i, on));
        last = -1;
        update();
    });
    const remove = control(__xT("V604ROVTnkz"), () => {
        if (!selected.size || modal.querySelector('.zero-confirm'))
            return;
        const picked = [...selected].map(i => snaps[i]);
        const full = picked.filter(s => s.library).length;
        const preview = picked.slice(0, 4).map(s => s.presetName + ' / ' + s.name).join('\n');
        const more = picked.length > 4 ? __xT("-yEDlSPykZz") + (picked.length - 4) + __xT("Wi0UJ2") : '';
        const warning = full ? __xT("vgdL2F5ZBImaG4b8") + full + __xT("cizQu8_SA0mBBjUPzVhOyg0e") : '';
        showConfirm(modal, __xT("-pgntXfL6xfGhSkYAMOuhK") + picked.length + __xT("uwGzXLi6Ev2dQ0") + warning + '\n' + preview + more + __xT("RACcePYOdoVkShp4gh4uupO35VdACQVhEoe7t2"), () => {
            if (!bar.isConnected || !active || !panel.classList.contains('active'))
                return;
            try {
                SnapshotManager.deleteOthers(preset.name, picked);
                toastr.success(__xT("ITIPl-vikZz") + picked.length + __xT("23aMb0D7T6SwwhvzvJejGzTaVCORdK"));
            }
            catch (err) {
                toastr.warning(err.message);
            }
            const fresh = PresetManager.cached();
            if (!fresh || fresh.name === preset.name)
                refresh();
        });
    });
    remove.classList.add('zero-snap-delete-selected');
    const cancel = control(__xT("kFmLF0"), () => setMode(false));
    const bar = h('div', { class: 'zero-snap-selection', role: 'group', 'aria-label': __xT("5bjKKRCz0XBaQdVm") }, all, count, cancel, remove);
    bar.hidden = true;
    const phone = onPhone(modal);
    if (!phone)
        desktopSelection(header, bar);
    const hint = h('span', { class: 'zero-selection-hint', text: __xT("aTPhTlHL8w1") });
    header.querySelector('.zero-snapshot-toolbar-main').append(hint);
    function update() {
        count.textContent = __xT("2idx-_lT") + selected.size;
        all.textContent = selected.size === snaps.length ? __xT("ATapxG43nkz") : filtered ? __xT("Y6HhTxp9vCZ") : __xT("vNp5f2");
        remove.disabled = !selected.size;
    }
    function mark(i, on) {
        if (on === selected.has(i))
            return;
        if (on)
            selected.add(i);
        else
            selected.delete(i);
        cards[i].setAttribute('aria-checked', String(on));
    }
    function setMode(on) {
        if (on)
            closeSnapshotEditor(panel, true);
        active = on;
        last = -1;
        selected.clear();
        if (phone) {
            if (on)
                phoneSelection(modal, bar);
            else
                bar.remove();
        }
        actions.hidden = on;
        bar.hidden = !on;
        container.classList.toggle('selecting', on);
        header.classList.toggle('selecting', on);
        cards.forEach((card, i) => {
            card.querySelector('.zero-snap-header').tabIndex = on ? -1 : 0;
            if (on) {
                card.dataset.pickIndex = i;
                card.setAttribute('role', 'checkbox');
                card.setAttribute('aria-checked', 'false');
                card.tabIndex = 0;
            }
            else {
                for (const attr of ['role', 'aria-checked', 'tabindex', 'data-pick-index'])
                    card.removeAttribute(attr);
            }
        });
        update();
        (on ? all : start).focus({ preventScroll: true });
    }
    function select(event) {
        if (!active)
            return;
        const card = event.target.closest('[data-pick-index]');
        if (!card)
            return;
        event.preventDefault();
        event.stopPropagation();
        const i = Number(card.dataset.pickIndex), on = !selected.has(i);
        const from = !phone && event.shiftKey && last >= 0 ? last : i;
        for (let k = Math.min(i, from); k <= Math.max(i, from); k++)
            mark(k, on);
        last = i;
        update();
    }
    container.addEventListener('click', select, true);
    function keydown(e) {
        if (!active)
            return;
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            setMode(false);
        }
        else if (!phone && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
            e.preventDefault();
            e.stopPropagation();
            if (selected.size !== snaps.length)
                all.click();
        }
        else if (e.key === ' ' || e.key === 'Enter')
            select(e);
    }
    container.addEventListener('keydown', keydown);
    bar.addEventListener('keydown', keydown);
}
