import { T as __xT } from "../../textTable.js?v=1.2.0";
import { groupHeading, empty, entryHeading } from "../../shared/ui/controls.js?v=1.2.0";
import { form as nameForm, editGroup } from "./library.js?v=1.2.0";
function groupList(groups, count) {
    const title = count ? __xT("FBrFo1e6M7ofAuQrh-21jcKa6jTS3g4lZAdmIbgeLq40BV-F79_-qiPJVPIPzFWEZaXc6qwNR6ISlaxKaLqqWnXv4Ka-WrJHdRv1n43E2lZL97_cnVEP18H1hyEUO76O-B-FkqNv9V0Phe1sYS8bbVYzAs3uuqICzMitpneyoqPJ2K") + count + '</span></div>' : '';
    return `<section class="mg-overview">${title}
        <div class="group-list">${groups.map((g, i) => `<details class="mg-group" data-group-index="${i}">
            ${groupHeading(g.name, g.rows.length + __xT("Wi0uhK"))}
        </details>`).join('') || empty(__xT("XbyPCGHyF9x"))}</div></section>`;
}
function mountReading(container, groups, name, editing = false) {
    const rows = container.querySelector('.group-list');
    let frame = 0;
    const measure = () => {
        frame = 0;
        const buttons = rows.querySelectorAll('.mg-group[open] [data-full][aria-expanded="false"]');
        const clipped = Array.from(buttons, btn => {
            const p = btn.previousElementSibling;
            return p.dataset.short === 'true' || p.scrollHeight > p.clientHeight + 1;
        });
        buttons.forEach((btn, i) => { btn.hidden = !clipped[i]; });
    };
    const schedule = () => { if (editing && !frame)
        frame = requestAnimationFrame(measure); };
    let width;
    const observer = editing && typeof ResizeObserver === 'function' ? new ResizeObserver(([entry]) => {
        if (width !== entry.contentRect.width) {
            width = entry.contentRect.width;
            if (rows.querySelector('.mg-group[open]'))
                schedule();
        }
    }) : null;
    observer?.observe(rows);
    function add(part, until = 0) {
        const list = part.querySelector('.mg-items') || part.appendChild(document.createElement('div'));
        list.className = 'mg-items';
        const entries = groups[part.dataset.groupIndex].rows;
        const start = list.childElementCount, end = Math.min(Math.max(start + 24, until), entries.length);
        if (editing && !start && groups[part.dataset.groupIndex].id != null) {
            const rename = document.createElement('button');
            rename.textContent = __xT("Dxwbgb5uO8rtJap0");
            rename.type = 'button';
            rename.dataset.renameGroup = '';
            part.insertBefore(rename, list);
        }
        const fragment = document.createDocumentFragment();
        for (let i = start; i < end; i++) {
            const row = entries[i], body = String(row.p.content ?? '');
            const block = document.createElement('article');
            block.className = 'mg-item entry-copy';
            block.dataset.entry = row.id;
            block.innerHTML = entryHeading(row);
            const text = document.createElement('p');
            text.textContent = (editing ? body.slice(0, 320) : body) || __xT("cRsKZT--oY09Q0");
            block.append(text);
            if (editing && body) {
                text.dataset.short = String(body.length > 320);
                const button = document.createElement('button');
                button.type = 'button';
                button.dataset.full = String(i);
                button.hidden = body.length <= 320;
                button.setAttribute('aria-expanded', 'false');
                button.textContent = __xT("blfH3e43rv3");
                block.append(button);
            }
            if (editing) {
                const header = block.firstElementChild;
                header.className = 'mg-edit-head';
                header.insertAdjacentHTML('beforeend', `<span class="mg-actions">
                    <button type="button" data-edit-entry="${i}${__xT("EU0O9vlGgNqb3nlYHC02FdZh15jpXYN9jyeaYJBY57SeOuvmP5_sLVcMk-xjJDmfSz63tO8-L96ukDZF7SFFL9KCfITvwIRWolUKXvMENVOTw0j_k5z7rZQgZXmFLSmPh_IN03_Vg80PCt75p1bMFVT4VaBYG-5baAg6JIW7-wIpQsut3QrUUgAoi6Qz3cJai6mWD5vHABO4QiTVlyFUKTDzVrJj65ePCs1BCFsa6L3vMXNCP60")}${i}${__xT("z2HjbSGzxChpXOYji8ynvNZNDXTYJ2M9LBtWP_dNnDz80H0ylVUDqmeMrFylmoBtfmDUSubzzZLqeFMx9Ail0vS6dj1twzIME-4YnZtQw4gpvVk0lITRo9414z-D6PUaUi3cb5bLWCqQUrL6dyr")}`);
            }
            fragment.append(block);
        }
        list.append(fragment);
        schedule();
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
        if (!e.target.matches('details.mg-group[open]'))
            return;
        if (e.target.children.length === 1)
            add(e.target);
        else
            schedule();
    };
    const read = e => {
        const button = e.target.closest('button');
        const part = button?.closest('.mg-group');
        if (!part)
            return;
        const group = groups[part.dataset.groupIndex];
        if (button.hasAttribute('data-rename-group'))
            return nameForm(__xT("Dxwbgb5uO8rtJap0"), __xT("-uyl-0"), group.name, value => editGroup(name, 'rename', String(group.id), value));
        if (button.hasAttribute('data-move-entry')) {
            const row = group.rows[button.dataset.moveEntry];
            import("../stitch/move.js?v=1.2.0").then(m => m.showMoveModal([row.p], name));
            return;
        }
        if (button.hasAttribute('data-edit-entry')) {
            const row = group.rows[button.dataset.editEntry];
            import("../editor/quick.js?v=1.2.0").then(m => m.openQuickEditor(name, row.name, row.id, row.index));
            return;
        }
        if (button.hasAttribute('data-next')) {
            add(part);
            return;
        }
        if (!button.hasAttribute('data-full'))
            return;
        const row = groups[part.dataset.groupIndex].rows[button.dataset.full];
        const open = button.getAttribute('aria-expanded') !== 'true';
        button.setAttribute('aria-expanded', String(open));
        button.textContent = open ? __xT("HpbK80") : __xT("blfH3e43rv3");
        const text = String(row.p.content);
        const p = button.previousElementSibling;
        p.classList.toggle('full', open);
        p.textContent = open ? text : text.slice(0, 320);
        if (!open) {
            schedule();
            button.closest('.mg-item').scrollIntoView({ block: 'nearest' });
        }
    };
    rows.addEventListener('toggle', reveal, true);
    rows.addEventListener('click', read);
    container.revealEntry = id => {
        const group = groups.findIndex(g => g.rows.some(r => String(r.id) === id));
        if (group < 0)
            return;
        const part = rows.children[group];
        const index = groups[group].rows.findIndex(r => String(r.id) === id);
        part.open = true;
        add(part, index + 1);
        const item = part.querySelector('.mg-items').children[index];
        item.classList.add('z8-located');
        item.scrollIntoView({ block: 'nearest' });
    };
    return () => {
        cancelAnimationFrame(frame);
        observer?.disconnect();
        delete container.revealEntry;
        rows.removeEventListener('toggle', reveal, true);
        rows.removeEventListener('click', read);
    };
}
export { groupList, mountReading };
