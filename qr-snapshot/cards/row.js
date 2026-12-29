import { T as __xT } from "../../textTable.js?v=1.2.0";
import { h, formatDate } from "../dom.js?v=1.2.0";
import { pendingEdits } from "../editor/index.js?v=1.2.0";
let localRow, otherRow;
function snapshotShell(other) {
    const cached = other ? otherRow : localRow;
    if (cached)
        return cached;
    const action = (key, label, title = label) => h('button', {
        type: 'button', title, 'data-snap-action': key, text: label
    });
    const row = h('div', { class: 'zero-snap' }, h('div', { class: 'zero-edit-dock' }, h('button', { type: 'button', class: 'zero-snap-header', 'aria-expanded': 'false' }, h('span', { class: 'zero-snap-line' }, h('span', { class: 'zero-snap-name' })), h('span', { class: 'zero-snap-meta' }))), h('div', { class: 'zero-snap-actions' }, action('apply', __xT("_Nfn00")), other ? action('import', __xT("zJcoV0"), __xT("9tO2QZTqAkhSth3Jv6QZW_1A6z1")) : action('group', __xT("OFEetz")), action('rename', __xT("LLZroly-")), other ? null : action('overwrite', __xT("X9NO0z"), __xT("A5_CUETvopGbe2")), action('delete', __xT("WNWGjz"))));
    if (other)
        otherRow = row;
    else
        localRow = row;
    return row;
}
export function updateSnapMeta(header, snap, isOther) {
    const meta = (isOther ? snap.presetName + __xT("3FDRl_lT") : '') + formatDate(snap.ts) + (snap.library ? __xT("tBgubUdf-o2vhi4DWjx") : '');
    header.lastElementChild.textContent = meta;
    header.lastElementChild.title = meta;
}
function buildSnapCard(snap, preset, panel) {
    const isOther = snap.presetName !== preset.name;
    const card = snapshotShell(isOther).cloneNode(true);
    const snapHeader = card.firstElementChild.firstElementChild;
    const line = snapHeader.firstElementChild;
    line.firstElementChild.textContent = snap.name;
    line.firstElementChild.title = snap.name;
    updateSnapMeta(snapHeader, snap, isOther);
    if (pendingEdits(snap))
        card.classList.add('has-edits');
    if (panel.appliedId && snap.id === panel.appliedId) {
        card.classList.add('is-last-applied');
        line.append(h('span', { class: 'zero-snap-applied', text: __xT("-RQZ4rwD6D3"), title: __xT("7aMiGOTckX_DfJ7q_U5OtmHld1l6kz0uFzzsHb837-t00HsPJDhIe2") }));
    }
    card.snapshot = snap;
    return card;
}
export function paintSnapCards(container, snaps, preset, panel) {
    const cards = [];
    let target = container;
    for (let i = 0; i < snaps.length; i++) {
        if (snaps.length >= 24 && i % 6 === 0) {
            target = h('div', { class: 'zero-snap-block' });
            target.style.setProperty('--cards', String(Math.min(6, snaps.length - i)));
            container.append(target);
        }
        const card = buildSnapCard(snaps[i], preset, panel);
        cards.push(card);
        target.append(card);
    }
    return cards;
}
