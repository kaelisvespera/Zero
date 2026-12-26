import { T as __xT, R as __xR } from "../textTable.js?v=1.1.19";
import { signature } from "./baseline.js?v=1.1.19";
import { readGroupPayload } from "../qr-snapshot/shared-groups.js?v=1.1.19";
const idOf = x => String(typeof x === 'object' ? x?.identifier : x);
const gid = g => String(g?.id ?? '');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const entries = (m, k) => Object.hasOwn(m, k) ? m[k] : undefined;
const isOrigin = (id, origins) => !!entries(origins, id) || id.startsWith('system_prompt_zero_');
export function viewOf(name, draft, groups) {
    const { target, order } = draft;
    if (!Array.isArray(order))
        throw Error(__xT("1OJK8zAnsBQCqrL7RbemOCAAJPB"));
    const defs = new Map();
    for (const p of target.prompts) {
        if (p?.identifier == null)
            continue;
        if (defs.has(idOf(p)))
            throw Error(__xT("9nDZCMAxNZxWmuwbyYDJCTZv5VP8NRsm9VMNcdT3"));
        defs.set(idOf(p), p);
    }
    const owner = new Map(), rows = [], byId = new Map();
    for (const g of groups)
        for (const id of g.ids)
            if (!owner.has(String(id)))
                owner.set(String(id), g);
    for (const slot of order) {
        const id = idOf(slot), p = defs.get(id);
        if (!p)
            continue;
        if (byId.has(id))
            throw Error(__xT("qjya5_dsHSeXxVR8BCzXhdJGpo2JbQ3Nop8sPxrCmmGYXoWAOhz"));
        const row = { id, p, name: String(p.name || id), slot, group: owner.get(id), index: rows.length };
        rows.push(row);
        byId.set(id, row);
    }
    return { name, draft, groups, rows, byId };
}
function unique(rows, pred) {
    const matches = rows.filter(pred);
    return matches.length === 1 ? matches[0] : null;
}
const rulesOf = preset => Array.isArray(preset.extensions?.regex_scripts) ? preset.extensions.regex_scripts : [];
const ruleKey = r => String(r.id || r.scriptName);
const bindings = p => Array.isArray(p.bound_regex_ids) ? p.bound_regex_ids.map(String) : [];
function sameRule(a, b) {
    const { id: i, ...x } = a, { id: j, ...y } = b;
    return same(x, y);
}
function bindingPlan(row, src, dest) {
    return bindings(row.p).map(id => {
        const rule = rulesOf(src).find(r => ruleKey(r) === id);
        if (!rule)
            return { id, missing: true };
        const list = rulesOf(dest);
        const existing = list.find(r => sameRule(rule, r));
        return { id, rule, existing, collision: !existing && list.some(r => ruleKey(r) === ruleKey(rule) || r.scriptName === rule.scriptName) };
    });
}
const textOf = r => String(r.p.content ?? '');
function add(map, key, row) {
    if (!key)
        return;
    if (!map.has(key))
        map.set(key, []);
    map.get(key).push(row);
}
function* makeIndex(view) {
    const idx = { byId: view.byId, names: new Map(), text: new Map(), groups: new Map(), prior: new Map(), following: new Map() };
    for (const row of view.rows) {
        add(idx.names, row.name, row);
        if (textOf(row).trim())
            add(idx.text, textOf(row), row);
        const key = gid(row.group);
        if (!idx.groups.has(key))
            idx.groups.set(key, new Map());
        const group = idx.groups.get(key);
        idx.prior.set(row, group.last);
        if (group.last)
            idx.following.set(group.last.id, row.id);
        else
            group.first = row.id;
        group.last = row;
        group.set(row, group.size);
        yield;
    }
    return idx;
}
const single = list => list?.length === 1 ? list[0] : null;
const match = (r, idx) => r && (idx.byId.get(r.id) || single(idx.names.get(r.name)) || single(idx.text.get(textOf(r))));
const sameFields = (r, t) => r.name === t.name && textOf(r) === textOf(t);
const clean = s => s.toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '');
function grams(s) {
    const result = new Set();
    for (let i = 1; i < s.length; i++)
        result.add(s.slice(i - 1, i + 1));
    return result;
}
function sample(row) {
    const s = textOf(row), mid = Math.floor(s.length / 2);
    return grams(clean(s.length <= 300 ? s : s.slice(0, 100) + s.slice(mid - 50, mid + 50) + s.slice(-100)));
}
function dice(a, b) {
    if (!a.size || !b.size)
        return 0;
    let hits = 0;
    for (const word of a)
        if (b.has(word))
            hits++;
    return 2 * hits / (a.size + b.size);
}
function* fuzzyIndex(rows) {
    const terms = new Map(), features = new Map();
    for (const row of rows) {
        const body = sample(row), title = grams(clean(row.name));
        features.set(row, { body, title });
        for (const set of [body, title])
            for (const t of set) {
                const key = (set === body ? 'b' : 't') + t;
                if (!terms.has(key))
                    terms.set(key, []);
                const bucket = terms.get(key);
                if (bucket.length < 13)
                    bucket.push(row);
            }
        yield;
    }
    return { terms, features };
}
function suggest(r, index, idx, source) {
    const body = sample(r), title = grams(clean(r.name)), votes = new Map();
    for (const set of [body, title])
        for (const t of set) {
            const bucket = index.terms.get((set === body ? 'b' : 't') + t);
            if (bucket && bucket.length <= 12)
                for (const row of bucket)
                    votes.set(row, (votes.get(row) || 0) + 1);
        }
    const before = match(source.rows[r.index - 1], idx), after = match(source.rows[r.index + 1], idx);
    const near = row => row.index === before?.index + 1 || row.index === after?.index - 1;
    const scored = [];
    for (const [t] of [...votes].sort((a, b) => b[1] - a[1]).slice(0, 10)) {
        const ref = index.features.get(t);
        const bodyScore = body.size >= 8 ? dice(body, ref.body) : 0;
        const titleScore = title.size >= 3 ? dice(title, ref.title) : 0;
        const group = r.group && t.group && (gid(r.group) === gid(t.group) || r.group.name === t.group.name);
        const score = Math.max(bodyScore * .87 + titleScore * .13, titleScore * .64 + bodyScore * .36)
            + (group ? .05 : 0) + (near(t) ? .06 : 0);
        if (score >= .68)
            scored.push({ t, score });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.filter(s => scored[0].score - s.score < .06).map(s => s.t);
}
function* analyze(source, target, base, origins = {}, manual = new Set(), baseline = null) {
    const idx = yield* makeIndex(target);
    const original = base && (yield* makeIndex(base));
    const first = baseline && new Map(baseline.rows);
    const picks = [], anchors = new Map(), matches = new Map(), unresolved = [];
    for (const row of source.rows) {
        yield;
        const { id, name } = row, known = isOrigin(id, origins), force = manual.has(id);
        const exact = idx.byId.get(id), names = idx.names.get(name) || [], texts = idx.text.get(textOf(row)) || [];
        const ref = match(row, idx);
        if (ref)
            matches.set(row, ref);
        if (!known && !force) {
            if (original && match(row, original))
                continue;
            if (!original && ref && sameFields(row, ref))
                continue;
        }
        const hits = known || force || original ?
            [...new Set([...(exact ? [exact] : []), ...names, ...texts])] : exact ? [exact] : names.length ? names : texts;
        let kind, reason;
        if (known) {
            kind = __xT("vSDT_5V2vV2");
            reason = entries(origins, id) ? __xT("GWUjiGu_U51aRdo59STlt_ZDExKt0haB") : __xT("Lg-r5nlyVcjH9psvCnfmIWsFvPA_tL1iJ1IcAqpYFnK");
        }
        else if (force) {
            kind = __xT("ySV5f2");
            reason = __xT("W7w8IRmNZxo9W9iNzkxuWDc3BJK");
        }
        else if (original) {
            kind = __xT("__dQK5V2vV2");
            reason = __xT("Jtl_vl5YuHb8FfSi5Acns4PItFK7L3rv_vr");
        }
        else {
            const added = first && !first.has(id);
            const edited = first?.has(id) && first.get(id) !== signature(row.p.name, row.p.content);
            reason = added ? __xT("b6RffHrU7YQJ-blmMyv7cjjLiaoK-haB") : edited ? __xT("OXXdBLqCX1yb19pE3J2U0IEPoR_sSqbj_vr") : first ? __xT("W37HOb__UhU7kUs5xKdbWK") : '';
            if (hits.length > 1) {
                kind = __xT("T6__N5O3dJB");
                reason += __xT("1_tEkBipf-Tp6Jou-OwADtQ6nUZyQCb7MqaP6sqPC7MQhTtOrjEmIK");
            }
            else if (hits.length) {
                kind = __xT("__dQKYQqGq3");
                reason += (exact ? __xT("hSuqlv4-84K") : names.length ? __xT("tlvIPq4-84K") : __xT("whlECq4-84K")) + __xT("p8cnaMH0jlpWaVwq7CB1agPGyCXjBSoZcbuYs8h_WoN5BK");
            }
            else if (edited) {
                kind = __xT("__dQKYQqGq3");
                reason += __xT("BOfIfRDBFJ3vOIzEzT7k9CjABJK");
            }
            else {
                kind = __xT("__dQK5V2vV2");
                reason += __xT("g6MCcFYaPXJt6ouazryOtsdl_rqsWR2oJQhWsgUe-OkkET85Oq8mIK");
            }
        }
        const pick = { row, kind, reason, hits, known, force };
        picks.push(pick);
        if (!known && !force && !original && !hits.length)
            unresolved.push(pick);
    }
    if (unresolved.length) {
        const fuzzy = yield* fuzzyIndex(target.rows.filter(t => !source.byId.has(t.id)));
        for (const p of unresolved) {
            yield;
            const similar = suggest(p.row, fuzzy, idx, source);
            if (!similar.length)
                continue;
            p.hits = similar;
            p.kind = similar.length === 1 ? __xT("__dQKYQqGq3") : __xT("T6__N5O3dJB");
            p.reason = p.reason.replace(__xR("pebdztGgRCG-mzr9tahmrmuZgBK", ""), '');
            p.reason += similar.length === 1 ? __xT("SCS7eAgrmxUW6SgBEA2Uxpb3LQOnxIdqUMlHHEYSqPEU_CWGdUcWIcvgktr") : __xT("0b_i0dkj7RRrhapDQvxra99MdayVaxgOfN0uqehgm7N5BK");
            if (similar.length === 1)
                matches.set(p.row, similar[0]);
        }
    }
    const omit = new Set(picks.filter(p => p.known || p.force || p.kind !== __xT("__dQKYQqGq3")).map(p => p.row));
    const groups = new Map();
    for (const r of source.rows) {
        const key = gid(r.group);
        if (!groups.has(key))
            groups.set(key, []);
        const peers = groups.get(key);
        anchors.set(r, { peers, at: peers.length });
        if (!omit.has(r))
            peers.push(r);
    }
    const plans = [];
    for (const pick of picks) {
        yield;
        const { row, kind, reason, hits: collisions, force, known } = pick;
        const origin = entries(origins, row.id);
        const { peers, at } = anchors.get(row);
        const prev = peers[at - 1], next = peers[at + (omit.has(row) ? 0 : 1)];
        const left = matches.get(prev), right = matches.get(next);
        const dest = row.group ? target.groups.find(g => gid(g) === gid(row.group))
            || unique(target.groups, g => g.name === row.group.name) || left?.group || right?.group : null;
        const groupId = row.group && !dest ? null : gid(dest);
        const items = idx.groups.get(groupId);
        const li = items?.get(left) ?? -1, ri = items?.get(right) ?? -1;
        const anchor = li >= 0 ? left.id : ri > 0 ? idx.prior.get(right)?.id ?? null : null;
        const saved = origin?.placement;
        const after = anchor === null ? items?.first : idx.following.get(anchor);
        const sameSlot = !saved || (saved.groupId === groupId && saved.anchor === anchor && saved.next === (after ?? null));
        const inPlace = sameSlot && (!row.group || (dest && gid(dest) === gid(row.group) && dest.name === row.group.name &&
            source.groups.indexOf(row.group) === target.groups.indexOf(dest))) &&
            (prev || next) && (!prev || left?.id === prev.id && left.name === prev.name && li >= 0) &&
            (!next || right?.id === next.id && right.name === next.name && ri >= 0) &&
            li + 1 === (next ? ri : items?.size) && at - 1 === li;
        const collision = collisions[0];
        const rules = bindingPlan(row, source.draft.target, target.draft.target);
        const problems = rules.filter(x => x.missing || x.collision);
        const { identifier, bound_regex_ids, ...content } = row.p;
        const { identifier: other, bound_regex_ids: otherBindings, ...otherContent } = collision?.p || {};
        const duplicate = collisions.length === 1 && same(content, otherContent) && gid(collision.group) === groupId &&
            (row.slot?.enabled ?? true) === (collision.slot?.enabled ?? true) && !problems.length &&
            same(rules.map(x => x.existing && ruleKey(x.existing)), bindings(collision.p));
        const suspected = !known && !force;
        const status = duplicate ? __xT("PArpMEOxnqZ") : collisions.length > 1 || problems.length || collision && !suspected ? __xT("ZFaR-z") :
            groupId === null ? __xT("HeSNn5s1") : inPlace ? __xT("2id2ziyB") : __xT("yNAiZB4NjVc");
        const skip = duplicate || suspected;
        const note = saved ? (sameSlot ? __xT("5AJLbM7fMhhHLRGSCxaDKNypzyn0FazoGndenQUwFnK") : __xT("kLPwvDANKO5HlcDoUi0rvPHGV-uuYEP00nfPBaFHKxGEDYe8LWmNxnWQPpqNqz")) : '';
        plans.push({ row, origin, kind, reason: reason + note, status, prev, next, collision, collisions, rules, problems, groupId, anchor,
            mode: skip ? 'skip' : 'keep', ready: skip || status === __xT("2id2ziyB") });
    }
    const rank = [__xT("ZFaR-z"), __xT("HeSNn5s1"), __xT("yNAiZB4NjVc"), __xT("2id2ziyB"), __xT("PArpMEOxnqZ")];
    return plans.sort((a, b) => Number(a.ready) - Number(b.ready) || Number(a.mode === 'skip') - Number(b.mode === 'skip') ||
        rank.indexOf(a.status) - rank.indexOf(b.status));
}
export function planMigration(...args) {
    const job = analyze(...args);
    let step;
    do
        step = job.next();
    while (!step.done);
    return step.value;
}
export async function scanMigration(active, ...args) {
    const job = analyze(...args);
    while (active()) {
        const start = performance.now();
        do {
            const step = job.next();
            if (step.done)
                return step.value;
        } while (performance.now() - start < 5);
        if (globalThis.scheduler?.yield)
            await scheduler.yield();
        else
            await new Promise(done => setTimeout(done, 0));
    }
}
function copyRules(plan, preset) {
    const ids = [];
    for (const binding of plan.rules) {
        if (binding.missing)
            continue;
        preset.extensions ??= {};
        const list = preset.extensions.regex_scripts ??= [];
        let rule = list.find(r => sameRule(r, binding.rule));
        if (!rule) {
            rule = structuredClone(binding.rule);
            if (list.some(r => ruleKey(r) === ruleKey(rule) || r.scriptName === rule.scriptName)) {
                rule.id = crypto.randomUUID();
                const title = rule.scriptName || __xT("BSPsVz");
                let i = 1;
                do
                    rule.scriptName = title + __xT("2Q55hRD74z8Vofb8") + i++;
                while (list.some(r => r.scriptName === rule.scriptName));
            }
            list.push(rule);
        }
        ids.push(ruleKey(rule));
    }
    return ids;
}
export function buildCopy(source, target, plans, shared) {
    if (plans.some(p => !p.ready))
        throw Error(__xT("jbKy8AV4wDXe0N5Nvz9MBK"));
    const { target: preset, order } = structuredClone(target.draft);
    const groups = structuredClone(target.groups), payload = shared && readGroupPayload(preset);
    const tail = new Map(), replaced = new Set(), records = {}, ruleMap = new Map();
    const first = new Map(), following = new Map(), last = new Map();
    for (const r of target.rows) {
        const g = gid(r.group);
        if (last.has(g))
            following.set(last.get(g), r.id);
        else
            first.set(g, r.id);
        last.set(g, r.id);
    }
    const selected = plans.filter(p => p.mode !== 'skip').sort((a, b) => a.row.index - b.row.index);
    if (!selected.length)
        throw Error(__xT("08mWz7jY2MtS-DXiwfc"));
    for (const plan of selected) {
        const { row, collision, mode, anchor, groupId } = plan;
        const replace = mode === 'replace';
        if (replace && (plan.collisions.length !== 1 || replaced.has(collision.id)))
            throw Error(__xT("4GwyYJhOLdM1oTpb9WyliUzLKG5pJSNSkE8YO-Do"));
        if (replace && preset.prompt_order && Object.values(preset.prompt_order).some(bucket => {
            const list = Array.isArray(bucket) ? bucket : bucket?.order;
            return list && list !== order && list.some(r => idOf(r) === collision.id);
        }))
            throw Error(__xT("3w0o26WJaPw-giiSv7zElY5exz2_7rYBFKsNREOsZVFlHYJ_NvgFiv3rEvQiS0"));
        const id = replace ? collision.id : 'system_prompt_zero_' + crypto.randomUUID();
        const p = { ...structuredClone(row.p), identifier: id };
        if (plan.rules.length) {
            const pending = plan.rules.filter(b => !ruleMap.has(b.id) && !b.missing);
            const copied = copyRules({ rules: pending }, preset);
            pending.forEach((b, i) => ruleMap.set(b.id, copied[i]));
            p.bound_regex_ids = plan.rules.map(b => ruleMap.get(b.id)).filter(Boolean);
        }
        const slot = typeof order[0] === 'string' ? id : { ...(typeof row.slot === 'object' ? structuredClone(row.slot) : {}), identifier: id, enabled: row.slot?.enabled ?? row.p.enabled ?? true };
        if (replace) {
            replaced.add(id);
            preset.prompts[preset.prompts.findIndex(x => idOf(x) === id)] = p;
            order[order.findIndex(x => idOf(x) === id)] = slot;
        }
        else {
            const group = groups.find(g => gid(g) === groupId);
            if (groupId !== '' && !group)
                throw Error(__xT("iRhU5BqrvcqAzwk4"));
            if (anchor !== null && (!target.byId.has(anchor) || gid(target.byId.get(anchor).group) !== groupId))
                throw Error(__xT("hBE7JFw0-4WGI8q5SZ773z"));
            const key = JSON.stringify([groupId, anchor]), after = tail.get(key) ?? anchor;
            let index;
            if (after !== null) {
                index = order.findIndex(x => idOf(x) === after) + 1;
                if (!index)
                    throw Error(__xT("Qn9FsCB5Y2NrEKQD_Ch"));
            }
            else {
                const first = target.rows.find(x => gid(x.group) === groupId);
                index = first ? order.findIndex(x => idOf(x) === first.id) : order.length;
            }
            order.splice(index, 0, slot);
            preset.prompts.push(p);
            tail.set(key, id);
            if (group) {
                group.ids.push(id);
                if (payload) {
                    payload.prompts ??= {};
                    payload.prompts[id] = { groupId: payload.groups.find(g => String(g.id) === groupId)?.id ?? groupId };
                }
            }
        }
        records[id] = { ...(plan.origin || { from: source.name, source: row.id, group: row.group?.name || '' }), via: source.name };
        if (replace)
            delete records[id].placement;
        else
            records[id].placement = { groupId, anchor, next: (anchor === null ? first.get(groupId) : following.get(anchor)) ?? null };
    }
    return { preset, groups, records };
}
