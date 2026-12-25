import { T as __xT } from "../textTable.js?v=1.1.18";
import { GroupManager, PresetManager } from "../qr-snapshot/state.js?v=1.1.18";
import { presetOrderIds } from "../qr-snapshot/shared-groups.js?v=1.1.18";
import { anchorRow } from "../qr-snapshot/scroll-anchor.js?v=1.1.18";
function catalog(name, prefix) {
    const pm = SillyTavern.getContext().getPresetManager('openai');
    const manager = pm.getSelectedPresetName() === name ? PresetManager.getPromptManager() : null;
    const current = manager?.getPromptOrderForCharacter?.(manager.activeCharacter);
    const order = current?.length ? current : presetOrderIds(pm.getCompletionPresetByName(name)) || [];
    const groups = GroupManager.get(name);
    const owners = new Map(), rank = new Map(), first = new Set();
    for (const g of groups)
        for (const id of g.ids)
            if (!owners.has(String(id)))
                owners.set(String(id), g);
    for (const item of order) {
        const id = String(item?.identifier ?? item);
        rank.set(id, rank.size);
        if (owners.has(id))
            first.add(owners.get(id));
    }
    const byGroup = new Map();
    const sorted = GroupManager.hasShared(name) ? new Set([...first, ...groups]) : groups;
    for (const group of [...sorted, null])
        byGroup.set(group, {
            id: group?.id ?? null, name: prefix + (group?.name || __xT("NKklG9u4")), index: byGroup.size, rank
        });
    return id => byGroup.get(owners.get(String(id)) || null);
}
const memory = new Map();
export function resultGroups(host, key, sections, identify, names, title = __xT("GWcrpI3UuDFQV8Yt-2xzfzKLJBjusEu5")) {
    const scope = JSON.stringify(names);
    const previous = memory.get(key);
    const overrides = previous?.scope === scope ? previous.overrides : new Map();
    if (previous && previous.scope !== scope)
        memory.set(key, { scope, overrides });
    if (!sections.some(s => s.rows.length))
        return () => { };
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'zr-group-switch interactable';
    button.title = title;
    button.textContent = __xT("U2_lG9u4");
    button.dataset.view = key;
    button.setAttribute('aria-pressed', 'false');
    host.prepend(button);
    const buckets = [];
    const contrast = key === 'contrast';
    const defaultOpen = !contrast;
    const foldAll = contrast ? document.createElement('button') : null;
    if (foldAll) {
        foldAll.className = 'zr-group-switch zr-fold-all interactable';
        foldAll.type = 'button';
        foldAll.hidden = true;
        button.after(foldAll);
        foldAll.onclick = () => {
            const expand = foldAll.dataset.expand === 'true';
            for (const part of buckets)
                if (inScope(part))
                    setOpen(part, expand);
            syncFold();
        };
    }
    function inScope(p) {
        return !p.header.hidden && p.section.style.display !== 'none';
    }
    function syncFold() {
        if (!foldAll)
            return;
        const shown = buckets.filter(inScope);
        foldAll.hidden = !enabled || !shown.length;
        const expand = shown.some(p => p.body.hidden);
        foldAll.dataset.expand = String(expand);
        foldAll.textContent = expand ? __xT("Y6s_TKd4I41") : __xT("Y6s_TZ4Tp4c");
    }
    function setOpen(part, open) {
        if (open === defaultOpen)
            overrides.delete(part.id);
        else
            overrides.set(part.id, open);
        part.header.setAttribute('aria-expanded', String(open));
        if (contrast)
            part.body.hidden = !open;
        else
            for (const row of part.rows)
                row.toggleAttribute('data-z-folded', !open);
    }
    let enabled = false;
    function refresh() {
        if (!enabled)
            return;
        for (const { header, count, rows, wrapper } of buckets) {
            const n = rows.reduce((total, row) => total + Number(!row.hidden), 0);
            header.hidden = !n;
            if (wrapper)
                wrapper.hidden = !n;
            count.textContent = String(n);
        }
        syncFold();
    }
    function build() {
        const get = names.map((name, i) => catalog(name, names.length === 1 ? '' : i ? __xT("gyVPGUbkkZz") : __xT("g7VPGUbkkZz")));
        for (const section of sections) {
            const grouped = new Map();
            section.marker = document.createComment('original result order');
            section.rows[0].before(section.marker);
            for (const row of section.rows) {
                const [id, side = 0] = identify(row);
                const group = get[side](id);
                if (!grouped.has(group))
                    grouped.set(group, { group, side, items: [] });
                grouped.get(group).items.push({ row, position: group.rank.get(String(id)) ?? Infinity });
            }
            section.parts = [...grouped.values()].sort((a, b) => a.side - b.side || a.group.index - b.group.index);
            for (const part of section.parts) {
                part.id = JSON.stringify([section.id, part.side, part.group.id]);
                const rows = part.items.sort((a, b) => a.position - b.position).map(x => x.row);
                const header = document.createElement('button'), label = document.createElement('span'), count = document.createElement('small');
                header.type = 'button';
                header.className = 'zr-group-head interactable';
                if (contrast) {
                    part.section = section.marker.parentElement;
                    part.wrapper = document.createElement('div');
                    part.wrapper.className = 'zr-section';
                    part.body = document.createElement('div');
                    part.body.className = 'zr-body';
                    part.wrapper.append(header, part.body);
                }
                label.textContent = part.group.name;
                header.title = part.group.name;
                header.append(label, count);
                header.onclick = () => {
                    const restore = anchorRow(header);
                    const close = header.getAttribute('aria-expanded') === 'true';
                    setOpen(part, !close);
                    syncFold();
                    restore();
                };
                Object.assign(part, { rows, header, count });
                buckets.push(part);
            }
        }
    }
    button.onclick = () => {
        if (!buckets.length)
            build();
        enabled = !enabled;
        button.setAttribute('aria-pressed', String(enabled));
        for (const s of sections) {
            const frag = document.createDocumentFragment();
            if (enabled)
                for (const part of s.parts) {
                    setOpen(part, overrides.get(part.id) ?? defaultOpen);
                    if (contrast) {
                        part.body.append(...part.rows);
                        frag.append(part.wrapper);
                    }
                    else {
                        frag.append(part.header, ...part.rows);
                    }
                }
            else {
                for (const part of s.parts)
                    (part.wrapper || part.header).remove();
                for (const row of s.rows)
                    row.removeAttribute('data-z-folded');
                frag.append(...s.rows);
            }
            s.marker.after(frag);
        }
        refresh();
        if (!enabled && foldAll)
            foldAll.hidden = true;
        if (enabled)
            memory.set(key, { scope, overrides });
        else {
            overrides.clear();
            memory.delete(key);
        }
    };
    if (memory.has(key))
        button.onclick();
    return refresh;
}
export function groupComparison(host, lists, items, a, b) {
    const sections = lists.map(list => ({ id: list.id, rows: Array.from(list.querySelectorAll('.contrast-row')) })).filter(s => s.rows.length);
    return resultGroups(host, 'contrast', sections, row => {
        const item = items[Number(row.dataset.index)];
        return item.a ? [item.idA, 0] : [item.idB, 1];
    }, [a, b], __xT("fElk6P-Swwo3184QonMBTPvYb-s0ngBJmquTsT0bcFqoUp1lBjixSyEF12QyPKlq1qDUPW-TODkY3Kv3gdH0TyI78JFzo60bjAhGLK"));
}
export function groupIssues(list, issues, name, split = issues.length) {
    const rows = Array.from(list.querySelectorAll('.check-issue-row'));
    rows.forEach((row, i) => row.dataset.issue = String(i));
    const sections = [rows.slice(0, split), rows.slice(split)].map((rows, id) => ({ id, rows })).filter(s => s.rows.length);
    resultGroups(list, 'issues', sections, row => {
        const issue = issues[Number(row.dataset.issue)];
        return [issue.identifier ?? issue.entry?.identifier];
    }, [name]);
}
