import { T as __xT } from "../../textTable.js?v=1.2.0";
import { getSettings, saveSettings } from "../storage/settings.js?v=1.2.0";
import { presetCache } from "../presets/cache.js?v=1.2.0";
export const OpLogManager = {
    get(presetName) {
        const s = getSettings();
        if (!s.opLogs)
            s.opLogs = {};
        if (!presetName)
            return [];
        return s.opLogs[presetName] || [];
    },
    add(presetName, type, typeText, itemName, detail, itemsDetail = null) {
        if (!presetName) {
            presetName = presetCache.current?.name || 'Default';
        }
        const s = getSettings();
        if (!s.opLogs)
            s.opLogs = {};
        if (!s.opLogs[presetName])
            s.opLogs[presetName] = [];
        const list = s.opLogs[presetName];
        const entry = {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            ts: Date.now(),
            type: type || 'toggle',
            typeText: typeText || __xT("Gk29sK"),
            itemName: itemName || '',
            detail: detail || '',
            itemsDetail: itemsDetail || null
        };
        list.unshift(entry);
        if (list.length > 20) {
            list.length = 20;
        }
        saveSettings();
        return entry;
    },
    clear(presetName) {
        const s = getSettings();
        if (!s.opLogs)
            s.opLogs = {};
        s.opLogs[presetName] = [];
        saveSettings();
    },
    renameSettings(oldName, newName) {
        const s = getSettings();
        if (s.opLogs && s.opLogs[oldName]) {
            s.opLogs[newName] = s.opLogs[oldName];
            delete s.opLogs[oldName];
            saveSettings();
        }
    }
};
