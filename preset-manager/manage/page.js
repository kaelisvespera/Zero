import { T as __xT } from "../../textTable.js?v=1.2.0";
import { esc, segments, options, buckets, selectSegment } from "../../shared/ui/controls.js?v=1.2.0";
import { getPresetFolders, LOOSE_PRESETS, ALL_PRESETS, savePresetFolders, movePresets } from "../../core/presets/folders.js?v=1.2.0";
import { PresetStars, PresetNotes } from "../../core/presets/metadata.js?v=1.2.0";
import { readGroupPayload, presetOrderIds } from "../../core/groups/shared.js?v=1.2.0";
import { editorList, contains, field, saveButton, input } from "../../shared/ui/editor-list.js?v=1.2.0";
import { handleBatchDelete, handleRename } from "./actions.js?v=1.2.0";
import { readView } from "../../core/presets/read.js?v=1.2.0";
import { groupList, mountReading } from "./reading.js?v=1.2.0";
import { installLibraryActions } from "./library.js?v=1.2.0";
const star = (r, i) => `<button type="button" data-toggle="${i}" class="star-btn${r.fav ? ' is-fav' : ''}" aria-pressed="${r.fav}${__xT("5bJka9iy-cjO9htvqLj-Im6GF9nhLnfhmJ_WDFOPk3A")}${esc(r.name)}">
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3.1 6.4 7 1-5.1 4.9 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5.1-4.9 7-1z"/></svg></button>`;
export function managePage(page) {
    const { pm, names, state: s, main } = page;
    const folders = getPresetFolders(), members = new Map(folders.members);
    const cats = [...folders.folders.map(f => [f.id, f.name]), [LOOSE_PRESETS, __xT("NKklG9u4")]];
    const labels = new Map(cats), stars = PresetStars.read(), notes = PresetNotes.read();
    const local = SillyTavern.getContext().extensionSettings.zero?.groups;
    s.fav ??= 'all';
    if (!labels.has(s.cat))
        s.cat = ALL_PRESETS;
    const rows = names.map(name => {
        const cat = members.get(name) ?? LOOSE_PRESETS;
        const data = pm.getCompletionPresetByName(name);
        const groups = readGroupPayload(data)?.groups ?? local?.[name] ?? [];
        const count = presetOrderIds(data)?.length ?? data?.prompts?.length ?? 0;
        const sub = [name === page.active ? __xT("SaA0ltkq6D3") : '', labels.get(cat), count + __xT("Wi0uhK"), groups.length + __xT("Witetz")].filter(Boolean).join(__xT("3FDRl_lT"));
        return { name, key: name, cat, note: notes.get(name) || '', fav: stars.has(name), sub };
    });
    const draw = editorList(page, {
        rows, title: __xT("Hm9Lp5CV"), search: __xT("G_iUqsFRFUkgDcSLAvDJTM4m"), empty: __xT("rk-pc3HkD-WIl1Hx2Jfjlqox"), unit: __xT("Wi0090"),
        tools: segments('fav', [['all', __xT("vNFnf2")], ['fav', __xT("2idT8Jwy")]], s.fav) + `${__xT("e6FDU4HYQq3b1rhRdAYMcNtDbgFoZGapag62LZSLNEaSbA9UMOfpAozHAl5h5JP1W2l96qgrpKyDwxJpUkHf5aItgMb4F4my8V51jqFOrzZzOdu0-p3mB88uyzVCPiH7nvTeIwX9IbqKMFLzjcrQANDxwJUMgNFfRXHrKE7mbmsHVcgnByLkont2HIK2pYNkSVK90D4A7y87RMqGkAVRTgnMBADnYbbHrb2S6nEEANkxOaIQ4HltHTgIcZGskcb0QEfHrByaNMoed4wAhAkwS0CBS5pmMOvtBmOBnJsIYacJQANlHS2j59MIEkUIq_StcSZLUKw84kSqjBWqaMlHhjcUx5Nh-F9vv3byIr0M")}${options([[ALL_PRESETS, __xT("vNFnf2")], ...cats], s.cat)}</select></label>`,
        match: (r, q) => (s.fav === 'all' || r.fav) && (s.cat === ALL_PRESETS || s.cat === r.cat) && (!q || contains(r.name, q) || contains(r.note, q)),
        end: star,
        batch(names, move) {
            if (!move) {
                page.save(async () => { await handleBatchDelete(names); page.refresh(); });
                return;
            }
            const body = '<ul class="z8-names">' + names.map(name => '<li>' + esc(name) + '</li>').join('') + '</ul>' +
                field(__xT("qSgE4_gl1DW"), '<select class="ctl-select" data-dest>' + options(cats, cats[0][0]) + '</select>');
            const pop = page.sheet(__xT("yQmVGplT") + names.length + __xT("VoWv_IvPyhr"), body, saveButton(__xT("vSD4gv_1T4j")));
            pop.querySelector('[data-submit]').onclick = () => page.save(async () => {
                const dest = pop.querySelector('[data-dest]').value;
                const latest = getPresetFolders();
                if (dest !== LOOSE_PRESETS && !latest.folders.some(f => f.id === dest))
                    throw Error(__xT("Qn9FsZhDgzFrEUSXECW"));
                if (names.some(n => !pm.getCompletionPresetByName(n)))
                    throw Error(__xT("fP_J_gmKjp5Xne35tASj-pDQ7kynK2"));
                savePresetFolders(movePresets(latest, names, dest));
                page.dismiss();
                page.refresh();
            });
        },
        toggle(i, btn, redraw) {
            const row = rows[i];
            const values = PresetStars.read();
            if (values.has(row.name))
                values.delete(row.name);
            else
                values.add(row.name);
            PresetStars.write(values);
            row.fav = values.has(row.name);
            btn.setAttribute('aria-pressed', String(row.fav));
            btn.classList.toggle('is-fav', row.fav);
            if (s.fav === 'fav')
                redraw();
        },
        edit(row) {
            const groups = buckets(readView(pm, row.name), true);
            const count = groups.length + __xT("uwz5Pesx8db7sz") + groups.reduce((n, g) => n + g.rows.length, 0) + __xT("Wi0uhK");
            const body = `<div class="panel-body form-stack mg-editor">
                <div class="form-grid-2">${field(__xT("KJDGgSIXODb"), input('name', row.name))}
                ${field(__xT("gA0e3_gl1DW"), `${__xT("gzLccQcVqo0r7np9KaO6JHmMnDoMdGzSNKKs1DpOjTvheKqMX9bWL6fQDMNnNDQNppTdDA5CfOO_6gAvu3Pu3Glyu9KgpdfZYZZPZLwiCiolLzDDpmuw-z7Spj64aBu2soKAeNgojLyZx_-7")}${options(cats, row.cat)}</select>`)}</div>
                ${field(__xT("cq_-CpSZaC0"), `<textarea class="ctl-textarea" data-note rows="2">${esc(row.note)}</textarea>`)}
                ${groupList(groups, count)}</div>`;
            return { body, title: __xT("hS6r2dvPyhr"), mobileTitle: row.name, meta: row.name === page.active ? __xT("SaA0ltkq6D3") : '',
                count, preview: '<div class="panel-body mg-reader">' + groupList(groups) + '</div>',
                read: container => mountReading(container, groups, row.name),
                save: __xT("uNAS_YQqGq3"), success: __xT("tchaXhMGxVxJTK"), mount: find => mountReading(find('note').closest('.mg-editor'), groups, row.name, true),
                dirty: v => v('name') !== row.name || v('cat') !== row.cat || v('note') !== row.note,
                async commit(v) {
                    let name = v('name').trim();
                    if (!name)
                        throw Error(__xT("6KIy6vWxO8L2n-ON9DA"));
                    const cat = v('cat'), note = v('note');
                    if (!pm.getCompletionPresetByName(row.name))
                        throw Error(__xT("fP_J_gmKz6AQ-e35tASj-pDQAvwRM0"));
                    if (cat !== LOOSE_PRESETS && !getPresetFolders().folders.some(f => f.id === cat))
                        throw Error(__xT("wO1OBOmKjp5Xne35tASj-pDQAvwRM0"));
                    if (name !== row.name) {
                        name = await handleRename(row.name, name);
                        if (!name)
                            return false;
                    }
                    if (cat !== row.cat)
                        savePresetFolders(movePresets(getPresetFolders(), [name], cat));
                    if (note !== row.note) {
                        const updated = PresetNotes.read();
                        if (note)
                            updated.set(name, note);
                        else
                            updated.delete(name);
                        PresetNotes.write(updated);
                    }
                    s.key = name;
                }
            };
        }
    });
    main.querySelector('.segmented').onclick = e => {
        const btn = e.target.closest('[data-fav]');
        if (btn && s.fav !== btn.dataset.fav && page.mayLeave()) {
            s.fav = btn.dataset.fav;
            selectSegment(btn);
            draw();
        }
    };
    installLibraryActions(page, rows);
    const category = main.querySelector('[data-category]');
    category.onchange = () => { if (!page.mayLeave()) {
        category.value = s.cat;
        return;
    } s.cat = category.value; draw(); };
}
