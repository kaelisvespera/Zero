let drag, hitFrame;
function clearDrag() {
    cancelAnimationFrame(hitFrame);
    hitFrame = null;
    drag?.line?.removeAttribute('data-zero-drop');
    drag = null;
}
export function enableDrag(list, target, generation, insert) {
    clearDrag();
    function begin(e) {
        const row = e.target.closest('.stitch-row');
        if (!row || !list.closest('.zero-pc') || !target.closest('.expanded'))
            return false;
        const cb = row.querySelector('.stitch-item-cb');
        const indices = cb.checked ? Array.from(list.querySelectorAll('.stitch-item-cb:checked'), c => Number(c.dataset.index)) : [Number(cb.dataset.index)];
        drag = { indices, generation: generation() };
        return true;
    }
    list.ondragstart = e => {
        if (drag?.pointer != null || !begin(e))
            return e.preventDefault();
        e.dataTransfer.setData('application/x-zero-entry', 'selection');
        e.dataTransfer.effectAllowed = 'copy';
    };
    list.ondragend = clearDrag;
    function point(e, hit = e.target) {
        if (!drag || drag.generation !== generation())
            return null;
        const line = hit?.closest('.stitch-peek-row,.stitch-peek-group-header,.stitch-peek-insert-top');
        if (!line || !target.contains(line)) {
            drag.line?.removeAttribute('data-zero-drop');
            drag.line = null;
            return null;
        }
        const section = line.closest('.stitch-peek-group');
        const groupId = section?.dataset.ungrouped === 'true' ? '' : section?.dataset.gid;
        const box = line.getBoundingClientRect();
        const before = line.dataset.entryId && e.clientY < box.top + box.height / 2;
        const edge = before ? 'before' : 'after';
        const pos = line.dataset.entryId ? { [edge]: line.dataset.entryId, groupId }
            : !section ? 'top' : groupId ? { startGroup: groupId } : { startLoose: true, groupId: '' };
        if (drag.line !== line || drag.edge !== edge) {
            drag.line?.removeAttribute('data-zero-drop');
            line.dataset.zeroDrop = edge;
            Object.assign(drag, { line, edge });
        }
        return pos;
    }
    function update() {
        hitFrame = null;
        if (!drag?.last)
            return;
        const { clientX, clientY } = drag.last;
        const pane = target.parentElement;
        const box = pane.getBoundingClientRect();
        const step = clientY < box.top + 32 ? -12 : clientY > box.bottom - 32 ? 12 : 0;
        const top = pane.scrollTop;
        const canScroll = step < 0 ? top > 0 : step > 0 && top + pane.clientHeight < pane.scrollHeight - 1;
        if (!point(drag.last, document.elementFromPoint(clientX, clientY)))
            return;
        if (canScroll) {
            pane.scrollTop = top + step;
            hitFrame = requestAnimationFrame(update);
        }
    }
    function queue(e) {
        drag.last = e;
        if (hitFrame == null)
            hitFrame = requestAnimationFrame(update);
    }
    list.onpointerdown = e => {
        if (e.button !== 0 || !e.target.closest('.z-grip') || !begin(e))
            return;
        e.preventDefault();
        list.setPointerCapture(e.pointerId);
        drag.pointer = e.pointerId;
    };
    list.onpointermove = e => {
        if (drag?.pointer !== e.pointerId)
            return;
        queue(e);
    };
    list.onpointerup = e => {
        if (drag?.pointer !== e.pointerId)
            return;
        const pos = point(e, document.elementFromPoint(e.clientX, e.clientY));
        if (pos)
            insert(pos, drag.indices);
        clearDrag();
    };
    list.onpointercancel = list.onlostpointercapture = e => { if (drag?.pointer === e.pointerId)
        clearDrag(); };
    target.ondragover = e => {
        if (!drag || drag.pointer != null)
            return;
        e.preventDefault();
        if (e.dataTransfer)
            e.dataTransfer.dropEffect = 'copy';
        queue(e);
    };
    target.ondragleave = e => {
        if (drag && !target.contains(e.relatedTarget)) {
            cancelAnimationFrame(hitFrame);
            hitFrame = null;
            drag.line?.removeAttribute('data-zero-drop');
            drag.line = null;
        }
    };
    target.ondrop = e => {
        if (!drag)
            return;
        e.preventDefault();
        const pos = point(e);
        if (pos)
            insert(pos, drag.indices);
        clearDrag();
    };
}
