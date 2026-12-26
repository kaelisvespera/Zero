import { T as __xT } from "../textTable.js?v=1.1.19";
export function rowBlocks(rows, height, phoneHeight = 0) {
    if (!document.getElementById('zero-preset-manager-panel')?.classList.contains('zero-pc'))
        height = phoneHeight;
    if (rows.length < 6 || !height) {
        return rows.join('');
    }
    const blocks = [];
    const size = rows.length <= 18 ? rows.length : 12;
    for (let i = 0; i < rows.length; i += size) {
        const part = rows.slice(i, i + size);
        blocks.push('<div class="zero-row-block" style="contain-intrinsic-block-size:auto ' +
            height * part.length + 'px">' + part.join('') + '</div>');
    }
    return blocks.join('');
}
export function stitchWindow(list, prompts, build, escape, target = false) {
    list.stopWindow?.();
    const panel = list.closest('.zero-pc');
    if (!panel || prompts.length < 96 || !window.IntersectionObserver)
        return { row: build };
    let eager = 24;
    const row = (prompt, index) => {
        if (eager-- > 0)
            return build(prompt, index);
        const cls = target ? 'stitch-peek-row' : 'stitch-row';
        const name = escape(prompt.name || prompt.identifier || __xT("NKAroly-"));
        const body = target ?
            '<span class="stitch-peek-expand-trigger pc-entry-name">' + name + '</span>' +
                '<i class="fa-solid fa-plus stitch-peek-insert-btn interactable" data-id="' + escape(prompt.identifier) + '"></i>' :
            '<label><input type="checkbox" class="stitch-item-cb interactable" data-index="' + index + '"></label>' +
                '<span class="stitch-row-expand-trigger pc-pick pc-entry-name">' + name + '</span>' +
                '<button class="stitch-menu-btn" data-index="' + index + '"></button>';
        return '<div class="' + cls + ' interactable' + (prompt.enabled === false ? ' pc-disabled' : '') + '" data-entry-id="' +
            escape(prompt.identifier) + '" data-index="' + index + '" data-pending-row style="display:flex"' + (target ? '' : ' draggable="true"') + '>' +
            body + '</div>';
    };
    function observe() {
        const root = target ? list.parentElement : list;
        const template = document.createElement('template');
        const tab = list.closest('#zero-tab-stitch');
        const drawer = target && list.closest('#stitch-target-peek-drawer');
        const blocks = [], pending = new Set();
        let cursor = 0, idle = 0, frame = 0, resume = 0, stopped = false, misses = 0, prepared = 0;
        function pause() {
            tab.zeroScrollUntil = performance.now() + 120;
        }
        root.addEventListener('scroll', pause, { passive: true });
        function prepare(node) {
            if (!pending.delete(node))
                return;
            observer.unobserve(node);
            if (list.contains(node))
                fill(node);
        }
        function schedule() {
            if (stopped || frame || idle || resume || !pending.size || cursor >= blocks.length || prepared >= 576 || !window.requestIdleCallback)
                return;
            const wait = tab.zeroScrollUntil - performance.now();
            if (wait > 0) {
                resume = setTimeout(() => { resume = 0; schedule(); }, Math.ceil(wait));
                return;
            }
            frame = requestAnimationFrame(() => {
                frame = 0;
                idle = requestIdleCallback(warm);
            });
        }
        function warm(deadline) {
            idle = 0;
            if (stopped || document.hidden || !list.isConnected || panel.style.display === 'none' ||
                tab?.classList.contains('zero-tab-inactive') || (drawer && !drawer.classList.contains('expanded')))
                return;
            if (performance.now() < tab.zeroScrollUntil)
                return schedule();
            if (deadline.timeRemaining() < 3) {
                if (++misses < 10)
                    schedule();
                return;
            }
            misses = 0;
            const start = performance.now();
            let count = 0;
            while (cursor < blocks.length && count < 24 && deadline.timeRemaining() > 1 && performance.now() - start < 3) {
                const node = blocks[cursor++];
                if (!pending.has(node) || !node.isConnected || node.parentElement.style.display === 'none')
                    continue;
                count += node.hasAttribute('data-pending-row') ? 1 : node.childElementCount;
                prepare(node);
            }
            prepared += count;
            schedule();
        }
        const observer = new IntersectionObserver(records => {
            if (stopped)
                return;
            for (const { target: node, isIntersecting } of records) {
                if (isIntersecting)
                    prepare(node);
            }
            if (cursor < blocks.length)
                schedule();
        }, { root, rootMargin: '520px 0px' });
        function fill(node) {
            const rows = node.hasAttribute('data-pending-row') ? [node] : node.querySelectorAll('[data-pending-row]');
            if (!rows.length)
                return;
            template.innerHTML = Array.from(rows, r => build(prompts[r.dataset.index], Number(r.dataset.index))).join('');
            const batch = node.classList.contains('zero-row-block') && node.childElementCount === rows.length &&
                !node.contains(document.activeElement) && !node.matches(':hover');
            if (batch)
                node.replaceChildren();
            const fragment = batch ? document.createDocumentFragment() : null;
            for (const r of rows) {
                const full = template.content.firstElementChild, content = full.nextElementSibling;
                const cb = r.querySelector('input');
                const refocus = cb && document.activeElement === cb;
                if (cb)
                    full.querySelector('input').replaceWith(cb);
                const action = target ? '.stitch-peek-insert-btn' : '.stitch-menu-btn';
                const original = r.querySelector(action), replacement = full.querySelector(action);
                for (const attr of replacement.attributes)
                    original.setAttribute(attr.name, attr.value);
                original.replaceChildren(...replacement.childNodes);
                replacement.replaceWith(original);
                r.style.cssText = full.style.cssText;
                r.replaceChildren(...full.childNodes);
                full.remove();
                if (batch)
                    fragment.append(r, content);
                else
                    r.after(content);
                delete r.dataset.pendingRow;
                if (refocus)
                    cb.focus({ preventScroll: true });
            }
            if (batch)
                node.append(fragment);
        }
        function materialize(e) {
            const r = e.target.closest('[data-pending-row]');
            if (r)
                fill(r);
        }
        function layout() {
            if (panel.classList.contains('zero-pc'))
                return;
            stop();
            fill(list);
        }
        function stop() {
            stopped = true;
            root.removeEventListener('scroll', pause);
            clearTimeout(resume);
            if (frame)
                cancelAnimationFrame(frame);
            if (idle)
                window.cancelIdleCallback?.(idle);
            observer.disconnect();
            panel.removeEventListener('zero-layout', layout);
            for (const event of events)
                list.removeEventListener(event, materialize, true);
            delete list.stopWindow;
            delete list.prepareGroup;
        }
        const events = ['pointerover', 'focusin'];
        for (const event of events)
            list.addEventListener(event, materialize, true);
        panel.addEventListener('zero-layout', layout);
        list.stopWindow = stop;
        list.prepareGroup = body => {
            if (!body.firstElementChild)
                return;
            const first = body.firstElementChild;
            if (first.classList.contains('zero-row-block')) {
                prepare(first);
                const at = blocks.indexOf(first);
                cursor = at < 0 ? 0 : Math.min(cursor, at + 1);
                schedule();
            }
            else
                fill(body);
        };
        for (const r of list.querySelectorAll('[data-pending-row]'))
            pending.add(r.closest('.zero-row-block') || r);
        for (const block of pending) {
            blocks.push(block);
            observer.observe(block);
        }
    }
    return { row, observe };
}
