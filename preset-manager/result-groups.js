import { T as __xT } from "../textTable.js?v=1.1.16";
import { GroupManager, PresetManager } from "../qr-snapshot/state.js?v=1.1.16";
import { presetOrderIds } from "../qr-snapshot/shared-groups.js?v=1.1.16";
import { anchorRow } from "../qr-snapshot/scroll-anchor.js?v=1.1.16";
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
            name: prefix + (group?.name || __xT("NKklG9u4")), index: byGroup.size, rank
        });
    return id => byGroup.get(owners.get(String(id)) || null);
}
export function resultGroups(host, key, sections, identify, names, title = __xT("GWcrpI3UuDFQV8Yt-2xzfzKLJBjusEu5")) {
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
    let enabled = false;
    function refresh() {
        if (!enabled)
            return;
        for (const { header, count, rows } of buckets) {
            const n = rows.reduce((total, row) => total + Number(!row.hidden), 0);
            header.hidden = !n;
            count.textContent = String(n);
        }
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
                const rows = part.items.sort((a, b) => a.position - b.position).map(x => x.row);
                const header = document.createElement('button'), label = document.createElement('span'), count = document.createElement('small');
                header.type = 'button';
                header.className = 'zr-group-head interactable';
                header.setAttribute('aria-expanded', 'true');
                label.textContent = part.group.name;
                header.title = part.group.name;
                header.append(label, count);
                header.onclick = () => {
                    const restore = anchorRow(header);
                    const close = header.getAttribute('aria-expanded') === 'true';
                    header.setAttribute('aria-expanded', String(!close));
                    for (const row of rows)
                        row.toggleAttribute('data-z-folded', close);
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
                    part.header.setAttribute('aria-expanded', 'true');
                    frag.append(part.header, ...part.rows);
                }
            else {
                for (const part of s.parts)
                    part.header.remove();
                for (const row of s.rows)
                    row.removeAttribute('data-z-folded');
                frag.append(...s.rows);
            }
            s.marker.after(frag);
        }
        refresh();
        if (enabled)
            memory.add(key);
        else
            memory.delete(key);
    };
    if (memory.has(key))
        button.onclick();
    return refresh;
}
const memory = new Set();
export function groupComparison(host, lists, items, a, b) {
    const sections = lists.map(list => ({ rows: Array.from(list.querySelectorAll('.contrast-row')) })).filter(s => s.rows.length);
    return resultGroups(host, 'contrast', sections, row => {
        const item = items[Number(row.dataset.index)];
        return item.a ? [item.idA, 0] : [item.idB, 1];
    }, [a, b], __xT("fElk6P-Swwo3184QonMBTPvYb-s0ngBJmquTsT0bcFqoUp1lBjixSyEF12QyPKlq1qDUPW-TODkY3Kv3gdH0TyI78JFzo60bjAhGLK"));
}
export function groupIssues(list, issues, name, split = issues.length) {
    const rows = Array.from(list.querySelectorAll('.check-issue-row'));
    rows.forEach((row, i) => row.dataset.issue = String(i));
    const sections = [rows.slice(0, split), rows.slice(split)].filter(rows => rows.length).map(rows => ({ rows }));
    resultGroups(list, 'issues', sections, row => {
        const issue = issues[Number(row.dataset.issue)];
        return [issue.identifier ?? issue.entry?.identifier];
    }, [name]);
}
