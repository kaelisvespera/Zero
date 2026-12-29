import { T as __xT } from "../../textTable.js?v=1.2.0";
const seen = new Map(), removing = new Map();
let database, profile;
function scope() {
    if (profile)
        return profile;
    const ctx = SillyTavern.getContext();
    const zero = ctx.extensionSettings.zero ??= {};
    if (!zero.baselineProfile) {
        zero.baselineProfile = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
        ctx.saveSettingsDebounced();
    }
    return profile = zero.baselineProfile;
}
function open() {
    if (!database)
        database = new Promise((resolve, reject) => {
            const req = indexedDB.open('zero-preset-baselines', 1);
            req.onupgradeneeded = () => req.result.createObjectStore('first');
            req.onerror = req.onblocked = () => reject(Error(__xT("0FhX8fVwG4p3k8q5UdS8wz")));
            req.onsuccess = () => {
                const db = req.result;
                db.onversionchange = () => { db.close(); database = null; };
                resolve(db);
            };
        }).catch(err => { database = null; throw err; });
    return database;
}
async function record(name, value, replace = false) {
    const db = await open(), key = [scope(), name];
    return new Promise((resolve, reject) => {
        const tx = db.transaction('first', value === undefined ? 'readonly' : 'readwrite');
        const store = tx.objectStore('first'), req = store.get(key);
        let result;
        req.onsuccess = () => {
            result = req.result;
            if (value === null)
                store.delete(key);
            else if (value && (replace || !result)) {
                store.put(value, key);
                result = value;
            }
        };
        tx.oncomplete = () => resolve(result);
        tx.onabort = () => reject(tx.error || Error(__xT("Nb-M2HsG0IadzftG")));
    });
}
const idle = () => new Promise(done => globalThis.requestIdleCallback ?
    requestIdleCallback(() => done(), { timeout: 180 }) : setTimeout(done, 0));
export function signature(name, body) {
    const text = String(body ?? ''), title = String(name ?? '');
    let a = 2166136261, b = 5381;
    for (const s of [title, text]) {
        for (let i = 0; i < s.length; i++) {
            const n = s.charCodeAt(i);
            a = Math.imul(a ^ n, 16777619);
            b = Math.imul(b, 33) ^ n;
        }
    }
    return title.length + '.' + text.length + '.' + (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36);
}
async function saveFirst(name, fields, time) {
    const removed = removing.get(name);
    await idle();
    if (removed)
        await removed;
    const first = await record(name);
    if (first)
        return first;
    const rows = [];
    let start = performance.now();
    for (const [id, title, body] of fields) {
        rows.push([id, signature(title, body)]);
        if (performance.now() - start > 4) {
            await idle();
            start = performance.now();
        }
    }
    return record(name, { time, rows });
}
export function rememberPreset(name, preset) {
    try {
        const pm = preset ? null : SillyTavern.getContext().getPresetManager?.('openai');
        name ??= pm?.getSelectedPresetName?.();
        if (!name || name.startsWith(__xT("pdc")))
            return;
        if (seen.has(name))
            return seen.get(name);
        const prompts = (preset ?? pm?.getCompletionPresetByName(name))?.prompts;
        if (!Array.isArray(prompts))
            return;
        const fields = prompts.filter(p => p?.identifier != null).map(p => [String(p.identifier), p.name, p.content]);
        const pending = saveFirst(name, fields, Date.now()).catch(() => {
            if (seen.get(name) === pending)
                seen.delete(name);
            return null;
        });
        seen.set(name, pending);
        return pending;
    }
    catch {
        return null;
    }
}
export function forgetPreset(name) {
    const prior = seen.get(name);
    seen.delete(name);
    if (!prior && removing.has(name))
        return removing.get(name);
    const pending = Promise.resolve(prior).then(() => record(name, null)).catch(() => null);
    removing.set(name, pending);
    pending.then(() => { if (removing.get(name) === pending)
        removing.delete(name); });
    return pending;
}
export function renameBaseline(from, to) {
    if (!from || !to || from === to)
        return;
    const old = seen.get(from) ?? record(from);
    const next = seen.get(to);
    seen.delete(from);
    const pending = Promise.all([old, next]).then(async ([value, current]) => {
        if (!value)
            return current;
        await record(to, value, true);
        await record(from, null);
        return value;
    }).catch(() => null);
    seen.set(to, pending);
    pending.then(value => { if (!value && seen.get(to) === pending)
        seen.delete(to); });
    return pending;
}
export function watchBaselines(events, types) {
    if (!events?.on || !types)
        return;
    const renaming = new Map();
    const on = (keys, fn) => {
        for (const type of new Set(keys.map(k => types[k]).filter(Boolean)))
            events.on(type, e => {
                if (e?.apiId === 'openai')
                    fn(e);
            });
    };
    on(['PRESET_RENAMED_BEFORE'], ({ oldName }) => renaming.set(oldName, Date.now()));
    on(['PRESET_RENAMED', 'PRESET_RENAMED_AFTER'], ({ oldName, newName }) => {
        renaming.delete(oldName);
        renameBaseline(oldName, newName);
    });
    on(['PRESET_DELETED', 'PRESET_DELETED_AFTER'], ({ name }) => {
        if (name && Date.now() - (renaming.get(name) || 0) > 60000)
            forgetPreset(name);
    });
    for (const type of [types.OAI_PRESET_CHANGED_AFTER, types.PRESET_CHANGED].filter(Boolean)) {
        events.on(type, () => { rememberPreset(); });
    }
}
