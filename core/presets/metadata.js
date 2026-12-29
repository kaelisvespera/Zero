import { getSettings, saveSettings } from "../storage/settings.js?v=1.2.0";
export const PresetNotes = {
    read() {
        const rows = getSettings().presetNotes;
        return new Map(Array.isArray(rows) ? rows : []);
    },
    write(notes) {
        getSettings().presetNotes = [...notes];
        saveSettings();
    }
};
export const PresetStars = {
    read() {
        const list = getSettings().presetStars;
        return new Set(Array.isArray(list) ? list : []);
    },
    write(names) {
        getSettings().presetStars = [...names];
        saveSettings();
    },
    remove(names) {
        const stars = this.read();
        const size = stars.size;
        for (const name of names)
            stars.delete(name);
        if (size !== stars.size)
            this.write(stars);
    }
};
export const StitchOrigins = {
    get(name) {
        const data = getSettings().stitchOrigins;
        return data && Object.hasOwn(data, name) ? data[name] : {};
    },
    write(name, records) {
        const data = getSettings().stitchOrigins ??= {};
        if (records)
            Object.defineProperty(data, name, { value: records, configurable: true, enumerable: true, writable: true });
        else
            delete data[name];
        saveSettings();
    },
    copyGroups(name, groups) {
        const map = getSettings().groups ??= {};
        if (groups)
            map[name] = structuredClone(groups);
        else
            delete map[name];
        saveSettings();
    },
    rename(from, to) {
        const rows = this.get(from);
        if (Object.keys(rows).length) {
            this.write(to, rows);
            this.write(from, null);
        }
    }
};
