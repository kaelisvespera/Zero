import { getSettings, saveSettings } from "../storage/settings.js?v=1.2.0";
import { HistoryManager } from "../history/undo.js?v=1.2.0";
import { listSnapshots } from "./records.js?v=1.2.0";
export const SnapshotGroupManager = {
    get(presetName) {
        const s = getSettings();
        if (!s.snapshotGroups)
            s.snapshotGroups = {};
        return s.snapshotGroups[presetName] || [];
    },
    _save(presetName, groups) {
        const s = getSettings();
        if (!s.snapshotGroups)
            s.snapshotGroups = {};
        s.snapshotGroups[presetName] = groups;
        saveSettings();
    },
    create(presetName, name) {
        HistoryManager.record();
        const groups = this.get(presetName);
        const g = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, sids: [], col: false };
        groups.push(g);
        this._save(presetName, groups);
        return g;
    },
    remove(presetName, gid) {
        HistoryManager.record();
        this._save(presetName, this.get(presetName).filter(g => g.id !== gid));
    },
    rename(presetName, gid, n) {
        HistoryManager.record();
        const groups = this.get(presetName);
        const g = groups.find(x => x.id === gid);
        if (g) {
            g.name = n;
            this._save(presetName, groups);
        }
    },
    assign(presetName, gid, snapshotIds) {
        HistoryManager.record();
        const groups = this.get(presetName);
        for (const g of groups) {
            g.sids = g.sids.filter(id => !snapshotIds.includes(id));
        }
        const tgt = groups.find(x => x.id === gid);
        if (tgt) {
            tgt.sids.push(...snapshotIds);
        }
        this._save(presetName, groups);
    },
    unassign(presetName, snapshotId) {
        HistoryManager.record();
        const groups = this.get(presetName);
        for (const g of groups) {
            g.sids = g.sids.filter(id => id !== snapshotId);
        }
        this._save(presetName, groups);
    },
    setCollapse(presetName, gid, collapsed) {
        const groups = this.get(presetName);
        const g = groups.find(x => x.id === gid);
        if (g && g.col !== collapsed) {
            g.col = collapsed;
            this._save(presetName, groups);
        }
    },
    reorder(presetName, orderedIds) {
        HistoryManager.record();
        const groups = this.get(presetName);
        const map = new Map(groups.map(g => [g.id, g]));
        const reordered = orderedIds.map(id => map.get(id)).filter(Boolean);
        groups.forEach(g => { if (!orderedIds.includes(g.id))
            reordered.push(g); });
        this._save(presetName, reordered);
    },
    renameSettings(oldName, newName) {
        const s = getSettings();
        if (!s.snapshotGroups)
            return;
        if (s.snapshotGroups[oldName]) {
            s.snapshotGroups[newName] = s.snapshotGroups[oldName];
            delete s.snapshotGroups[oldName];
        }
        saveSettings();
    },
    migrate(sourcePresetName, targetPresetName, snapshotIdMap) {
        HistoryManager.record();
        const sourceGroups = this.get(sourcePresetName);
        const targetGroups = this.get(targetPresetName);
        const finalMap = new Map(snapshotIdMap || []);
        if (finalMap.size === 0) {
            const sourceSnaps = listSnapshots(sourcePresetName) || [];
            const targetSnaps = listSnapshots(targetPresetName) || [];
            sourceSnaps.forEach(srcS => {
                const matchedTgt = targetSnaps.find(tgtS => tgtS.name === srcS.name);
                if (matchedTgt) {
                    finalMap.set(srcS.id, matchedTgt.id);
                }
            });
        }
        sourceGroups.forEach(srcG => {
            let tgtG = targetGroups.find(g => g.name === srcG.name);
            if (!tgtG) {
                tgtG = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: srcG.name, sids: [], col: srcG.col || false };
                targetGroups.push(tgtG);
            }
            srcG.sids.forEach(srcSid => {
                const tgtSid = finalMap.get(srcSid);
                if (tgtSid && !tgtG.sids.includes(tgtSid)) {
                    tgtG.sids.push(tgtSid);
                }
            });
        });
        this._save(targetPresetName, targetGroups);
    }
};
