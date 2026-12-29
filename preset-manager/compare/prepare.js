import { T as __xT } from "../../textTable.js?v=1.2.0";
import { GroupManager } from "../../core/groups/manager.js?v=1.2.0";
import { manager } from "../../platform/preset-manager.js?v=1.2.0";
import { presetOrderIds } from "../../core/groups/shared.js?v=1.2.0";
export function prepareDiff(items, a, b, hasDiff) {
    const map = n => new Map(GroupManager.get(n).flatMap(g => g.ids.map(id => [String(id), g.name])));
    const A = map(a), B = map(b);
    const meta = name => {
        const preset = name && manager().getCompletionPresetByName(name);
        const enabled = new Map((preset ? presetOrderIds(preset) || [] : []).map(o => [o?.identifier ?? o, o?.enabled]));
        const rules = new Map((preset?.extensions?.regex_scripts || []).map(r => [String(r.id || r.scriptName), r.scriptName]));
        return { enabled, binding: p => JSON.stringify((p.bound_regex_ids || []).map(k => rules.get(String(k)) ?? __xT("Ke148klT") + k).sort()) };
    };
    const ma = meta(a), mb = meta(b);
    for (const x of items) {
        x.left = A.get(String(x.idA)) || __xT("NKklG9u4");
        x.right = B.get(String(x.idB)) || __xT("NKklG9u4");
        x.changes = [];
        if (!x.a || !x.b) {
            x.kind = x.type;
            continue;
        }
        if (x.a.name !== x.b.name)
            x.changes.push(__xT("skSvW2"));
        if (x.left !== x.right)
            x.changes.push(__xT("8bNetz"));
        x.moved = !!x.changes.length;
        if (x.a.content !== x.b.content)
            x.changes.push(__xT("BSM2h0"));
        if (ma.binding(x.a) !== mb.binding(x.b))
            x.changes.push(__xT("k_GT_ep5Jfj"));
        if ((ma.enabled.get(x.idA) ?? x.a.enabled ?? true) !== (mb.enabled.get(x.idB) ?? x.b.enabled ?? true))
            x.changes.push(__xT("Eaw_U8gaIqz"));
        if (hasDiff({ ...x.a, name: x.b.name, content: x.b.content }, x.b))
            x.changes.push(__xT("TFQzp2"));
        x.kind = x.changes.length ? 'changed' : 'same';
    }
}
