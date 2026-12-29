import { T as __xT } from "../../textTable.js?v=1.2.0";
import { h } from "../dom.js?v=1.2.0";
import { UiStateManager } from "../../core/storage/settings.js?v=1.2.0";
import { SnapshotGroupManager } from "../../core/snapshots/groups.js?v=1.2.0";
import { paintSnapCards } from "../cards/row.js?v=1.2.0";
import { anchorRow } from "../cards/scroll-anchor.js?v=1.2.0";
import { closeSnapshotEditor } from "../editor/index.js?v=1.2.0";
export function appendLocalGroups(panel, preset, snaps, query) {
    const sGroups = SnapshotGroupManager.get(preset.name);
    const assigned = new Map(), ungroupedSnaps = [];
    const grouped = sGroups.map(g => {
        const rows = [];
        for (const id of new Set(g.sids)) {
            if (!assigned.has(id))
                assigned.set(id, []);
            assigned.get(id).push(rows);
        }
        return rows;
    });
    let appliedGroups;
    for (const snap of snaps) {
        const buckets = assigned.get(snap.id);
        if (panel.appliedId && snap.id === panel.appliedId) {
            appliedGroups = new Set(buckets || [ungroupedSnaps]);
        }
        if (buckets)
            for (const bucket of buckets)
                bucket.push(snap);
        else
            ungroupedSnaps.push(snap);
    }
    function appendGroup(g, groupSnaps) {
        if (query && !groupSnaps.length)
            return;
        const collapsed = g.col;
        const groupEl = h('div', { class: 'zero-group zero-snapshot-group', 'data-sgid': g.id }, h('div', { class: 'zero-group-header zero-snap-group-header', role: 'button', tabindex: 0, 'aria-expanded': String(!collapsed), onclick: () => toggleSnapshotGroup(groupEl, preset, g.id) }, h('i', { class: 'fa-solid fa-chevron-down chevron' + (collapsed ? ' collapsed' : '') }), h('span', { class: 'zero-group-title', text: g.name }), appliedGroups?.has(groupSnaps) ? h('span', { class: 'zero-snap-dot', role: 'img', 'aria-label': __xT("kunlzRI0X26W4gke2JjTRaSy"), title: __xT("kunlzRI0X26W4gke2JjTRaSy") }) : null, h('span', { class: 'zero-group-count', text: groupSnaps.length + __xT("WitCsz") })), h('div', { class: 'zero-group-body' + (collapsed ? ' collapsed' : '') }, h('div', { class: 'zero-group-inner zero-snap-group-inner', style: 'padding: 8px 10px 4px;' })));
        if (collapsed)
            groupEl.pendingSnaps = groupSnaps;
        else {
            const inner = groupEl.querySelector('.zero-snap-group-inner');
            paintSnapCards(inner, groupSnaps, preset, panel);
        }
        panel.appendChild(groupEl);
    }
    sGroups.forEach((g, index) => appendGroup(g, grouped[index]));
    if (ungroupedSnaps.length && sGroups.length) {
        appendGroup({ id: '__ungrouped', name: __xT("NKklG9u4"), col: UiStateManager.get().ungroupedCol }, ungroupedSnaps);
    }
    else if (ungroupedSnaps.length) {
        const container = h('div', { class: 'zero-loose-snaps' });
        paintSnapCards(container, ungroupedSnaps, preset, panel);
        panel.appendChild(container);
    }
}
function toggleSnapshotGroup(groupEl, preset, sgid) {
    const presetName = preset.name;
    const header = groupEl.querySelector('.zero-group-header');
    const restore = anchorRow(header);
    const body = groupEl.querySelector('.zero-group-body');
    const chevron = header.querySelector('.chevron');
    const isExpanding = body.classList.contains('collapsed');
    const willCollapse = !isExpanding;
    if (willCollapse && groupEl.classList.contains('editing-snapshot'))
        closeSnapshotEditor();
    header.setAttribute('aria-expanded', String(isExpanding));
    body.classList.toggle('collapsed', willCollapse);
    chevron?.classList.toggle('collapsed', willCollapse);
    if (sgid !== '__ungrouped') {
        SnapshotGroupManager.setCollapse(presetName, sgid, willCollapse);
    }
    else {
        UiStateManager.save({ ungroupedCol: willCollapse });
    }
    if (isExpanding) {
        const panel = groupEl.closest('.zero-snap-list');
        if (panel) {
            const allGroups = panel.querySelectorAll('.zero-snapshot-group');
            allGroups.forEach(otherGroup => {
                if (otherGroup !== groupEl) {
                    const otherBody = otherGroup.querySelector('.zero-group-body');
                    const otherChevron = otherGroup.querySelector('.zero-group-header .chevron');
                    const otherSgid = otherGroup.dataset.sgid;
                    if (otherBody && !otherBody.classList.contains('collapsed')) {
                        if (otherGroup.classList.contains('editing-snapshot'))
                            closeSnapshotEditor();
                        otherBody.classList.add('collapsed');
                        otherGroup.querySelector('.zero-group-header')?.setAttribute('aria-expanded', 'false');
                        if (otherChevron)
                            otherChevron.classList.add('collapsed');
                        if (otherSgid === '__ungrouped') {
                            UiStateManager.save({ ungroupedCol: true });
                        }
                        else if (otherSgid) {
                            SnapshotGroupManager.setCollapse(presetName, otherSgid, true);
                        }
                    }
                }
            });
        }
        const inner = body.querySelector('.zero-group-inner');
        if (panel && inner && !inner.hasChildNodes()) {
            const groupSnaps = groupEl.pendingSnaps || [];
            delete groupEl.pendingSnaps;
            paintSnapCards(inner, groupSnaps, preset, panel);
        }
    }
    restore();
}
