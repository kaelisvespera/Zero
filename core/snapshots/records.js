import { saveSettings, getSettings } from "../storage/settings.js?v=1.2.0";
let snapshotRevision = 0;
function saveSnapshots() {
    snapshotRevision++;
    saveSettings();
}
function setApplied(settings, name, record) {
    if (!record) {
        if (settings.appliedSnapshots)
            delete settings.appliedSnapshots[name];
        return;
    }
    const byPreset = settings.appliedSnapshots ??= {};
    Object.defineProperty(byPreset, name, { value: record, configurable: true, enumerable: true, writable: true });
}
function appliedFor(settings, name) {
    const records = settings.appliedSnapshots;
    return records && Object.hasOwn(records, name) ? records[name] : null;
}
function listSnapshots(presetName) {
    const all = getSettings().snapshots || [];
    if (!presetName)
        return all;
    return all.filter(s => s.presetName === presetName);
}
export { setApplied, appliedFor, saveSnapshots, snapshotRevision, listSnapshots };
