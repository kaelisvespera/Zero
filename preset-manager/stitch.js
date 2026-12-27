import { T as __xT } from "../textTable.js?v=1.1.28";
import { popupChoices } from "./migration-picker.js?v=1.1.28";
import { getPresetPrompts, escapeHtml, savePresetWithoutRegexToast, syncBoundRegexOnPromptToggle, migrateBoundRegexes } from "./utils.js?v=1.1.28";
import { overlayParent } from "./layers.js?v=1.1.28";
import { prepareTarget, insertPrompts, stitchOutsideGroups, inheritStitchGroups } from "./stitch-data.js?v=1.1.28";
import { getOpenai, StitchOrigins, HistoryManager, UiStateManager, GroupManager, OpLogManager, PresetManager } from "../qr-snapshot/state.js?v=1.1.28";
let savingStitch = false;
let _lastStitchAutoGroupState = null;
$(window).off('zero-history-changed.stitch').on('zero-history-changed.stitch', () => {
    _lastStitchAutoGroupState = null;
});
export async function undoLastStitchGroup() {
    if (!_lastStitchAutoGroupState || !_lastStitchAutoGroupState.targetPresetName) {
        toastr.info(__xT("gj4jqxiu5W5D-GLxhtxUAeKxTlum-sUq"));
        return;
    }
    HistoryManager.record();
    const { targetPresetName, items } = _lastStitchAutoGroupState;
    if (!Array.isArray(items) || items.length === 0)
        return;
    const clonedIds = items.map(it => it.clonedIdentifier);
    GroupManager.unassign(targetPresetName, clonedIds);
    const restoreGroupMap = new Map();
    items.forEach(item => {
        if (item.originalSourceGroupName) {
            if (!restoreGroupMap.has(item.originalSourceGroupName)) {
                restoreGroupMap.set(item.originalSourceGroupName, []);
            }
            restoreGroupMap.get(item.originalSourceGroupName).push(item.clonedIdentifier);
        }
    });
    for (const [origGroupName, ids] of restoreGroupMap.entries()) {
        const tgtGroups = GroupManager.get(targetPresetName);
        let origGroup = tgtGroups.find(g => g.name === origGroupName);
        if (!origGroup) {
            origGroup = GroupManager.create(targetPresetName, origGroupName);
        }
        if (origGroup)
            GroupManager.assign(targetPresetName, origGroup.id, ids);
    }
    _lastStitchAutoGroupState = null;
    toastr.success(`${__xT("3OQX5inDAxTIoesGs9tfBiWYawdujz")}${items.length}${__xT("ciGNuzg4yX-BieHA0JwtiaQr")}`);
    window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName: targetPresetName } }));
}
export async function performStitch(itemsA, targetName, position, enabledStates, itemSources) {
    const items = Array.isArray(itemsA) ? itemsA : [itemsA];
    if (savingStitch || !items.length || items.some(item => !item))
        return false;
    savingStitch = true;
    let committed = false;
    try {
        const pm = SillyTavern.getContext().getPresetManager('openai');
        const saved = targetName && pm.getCompletionPresetByName(targetName);
        if (!saved)
            throw new Error(__xT("08sn1mrDY2_4aJNCBhc"));
        const sources = itemSources ?? Array(items.length).fill(null);
        if (sources.length !== items.length)
            throw Error(__xT("Pgo_8YMg6bnKmQKsk_bZmPL7_23"));
        const uniqueSources = new Set(sources);
        const sourceName = [...uniqueSources].join(__xT("hr3"));
        const manager = pm.getSelectedPresetName() === targetName ? PresetManager.getPromptManager() : null;
        const shared = GroupManager._readSharedPreset(targetName, true)?.payload;
        const groups = GroupManager.get(targetName);
        const draft = prepareTarget(saved, manager, shared);
        const before = manager ? structuredClone(draft.target) : null;
        const { ids, group } = insertPrompts(draft, items, position, groups, Boolean(shared), enabledStates);
        const metadata = new Map();
        const selections = new Map();
        const inherit = !group && stitchOutsideGroups(position);
        for (const source of uniqueSources) {
            const map = new Map();
            if (source)
                for (const g of GroupManager.get(source))
                    for (const id of g.ids)
                        map.set(String(id), g);
            metadata.set(source, { map, bindings: new Set() });
        }
        const assignments = items.map((item, i) => {
            const { map, bindings } = metadata.get(sources[i]);
            if (Array.isArray(item.bound_regex_ids))
                for (const id of item.bound_regex_ids)
                    bindings.add(id);
            const id = String(item.identifier);
            const sourceGroup = map.get(id);
            if (inherit && sources[i] && sources[i] !== targetName && sourceGroup?.name) {
                if (!selections.has(sourceGroup))
                    selections.set(sourceGroup, { selected: new Set(), copies: [] });
                const selection = selections.get(sourceGroup);
                selection.selected.add(id);
                selection.copies.push(ids[i]);
            }
            return { clonedIdentifier: ids[i], originalSourceGroupName: sourceGroup?.name, from: sources[i] };
        });
        let local, groupChange;
        if (group && !shared) {
            local = structuredClone(groups);
            local.find(g => g.id === group.id).ids.push(...ids);
        }
        else if (selections.size) {
            const payload = shared ? draft.target.extensions.baibaiToolkit.presetPromptGroups : null;
            const next = shared ? null : structuredClone(groups);
            const keepPartial = !shared && position?.groupId !== '' && !GroupManager.sharedEditor(targetName);
            if (inheritStitchGroups(selections, { local: next, payload, keepPartial, position })) {
                if (!shared)
                    local = next;
                else if (payload.groups.length !== shared.groups.length) {
                    groupChange = [JSON.stringify(shared.groups), JSON.stringify(payload.groups)];
                }
            }
        }
        if (UiStateManager.get().autoMigrateBoundRegex !== false) {
            for (const [source, { bindings }] of metadata)
                if (source && source !== targetName && bindings.size)
                    migrateBoundRegexes(pm.getCompletionPresetByName(source), draft.target, [...bindings]);
        }
        await savePresetWithoutRegexToast(pm, targetName, draft.target, { skipUpdate: true });
        HistoryManager.record({ name: targetName, inserted: ids, groupChange }, before);
        Object.assign(saved, draft.target);
        committed = true;
        const records = { ...StitchOrigins.get(targetName) };
        for (const [i, id] of ids.entries()) {
            records[id] = { from: sources[i] || targetName, source: items[i].identifier,
                group: assignments[i].originalSourceGroupName || '', at: Date.now() };
        }
        StitchOrigins.write(targetName, records);
        if (pm.getSelectedPresetName() === targetName) {
            if (typeof pm.updateList === 'function') {
                pm.updateList(targetName, draft.target);
                const openai = await getOpenai();
                await openai?.getPresetApplicationPromise?.();
            }
            else if (typeof pm.loadPreset === 'function') {
                await pm.loadPreset(targetName);
            }
            PresetManager.invalidate();
        }
        if (local && !GroupManager._save(targetName, local))
            throw new Error(__xT("ncj5Pelm3f4vB0"));
        await syncBoundRegexOnPromptToggle(new Map(ids.map((id, i) => [id, enabledStates?.[i] ?? false])), targetName);
        window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName: targetName } }));
        OpLogManager.add(targetName, 'stitch', __xT("aAILW2"), items.length === 1 ? (items[0].name || items[0].identifier) : `${__xT("DgS4o_lT")}${items.length}${__xT("VoVlK-HyF9x")}`, `${__xT("GafYg2")}${sourceName || __xT("rTms_dvPyhr")}${__xT("V9er9rcPrmjEa9NCBhc")}`);
        _lastStitchAutoGroupState = group && !shared ? { targetPresetName: targetName, items: assignments } : null;
        if (_lastStitchAutoGroupState) {
            $('body').off('click', '#undo-stitch-group-link').on('click', '#undo-stitch-group-link', function (e) {
                e.preventDefault();
                e.stopPropagation();
                undoLastStitchGroup();
            });
            toastr.success(`${__xT("ITI2ZS4XkZz")}${items.length}${__xT("23aMbW-vklVww15cTVG2GsGFgD4vAz")}${escapeHtml(group.name)}${__xT("tpqNx4b1IefCT8C19-NB58UivtooO8vUTGj52jQRQ9iq5Fult1cFs20fv3zfF2b02gK3j7NVWtr6TprO1rCOgiHoGYyzXJLGiaV5hCddFo6SSDEfc6DaI-FYxUbjoDj3rVc4Tk3RMrWLgFrFmQcLo3orakWiqnvjusf_7XbBtb6UMSxy9W0")}`, '', { timeOut: 10000, escapeHtml: false });
        }
        else if (UiStateManager.get().toastOnPresetStitch === true) {
            toastr.success(group ? `${__xT("uIlr9rcPrmfxVL_1AM2")}${group.name}${__xT("ar3")}` : `${__xT("mFyhGlSQ0V2htFdWq0kvWK")}${targetName}${__xT("ar3")}`);
        }
        return true;
    }
    catch (err) {
        console.error('[Zero] Perform stitch failed:', err);
        if (committed) {
            toastr.warning(__xT("8Y67JgoX3duH7yEPypb8PrqUWN9DFGh964NkHV200e5bTy9PHr7NL6Pe_qMVQG-Io-6HPuQFVn_Qr0"));
            return true;
        }
        toastr.error(__xT("fsmylo9QvkKsQ0") + escapeHtml(err.message));
        return false;
    }
    finally {
        savingStitch = false;
    }
}
export async function performMove(itemsA, presetName, position) {
    const items = Array.isArray(itemsA) ? itemsA : [itemsA];
    if (items.length === 0)
        return;
    try {
        const pm = SillyTavern.getContext().getPresetManager('openai');
        const view = (await import("./migration.js?v=1.1.28")).readView(pm, presetName);
        const before = structuredClone(view.draft.target), orderArray = view.draft.order;
        const idsToMove = new Set(items.map(p => p.identifier));
        const extracted = [];
        for (let i = orderArray.length - 1; i >= 0; i--) {
            const item = orderArray[i];
            const id = (item && typeof item === 'object') ? item.identifier : item;
            if (idsToMove.has(id)) {
                extracted.unshift(item);
                orderArray.splice(i, 1);
            }
        }
        if (extracted.length !== items.length)
            throw new Error(__xT("VB_HjAnoex-qOfJ2rGrRk6jB3f1usEu5"));
        if (position === 'top') {
            orderArray.unshift(...extracted);
        }
        else if (position === 'bottom') {
            orderArray.push(...extracted);
        }
        else {
            const idx = orderArray.findIndex(o => {
                const id = (o && typeof o === 'object') ? o.identifier : o;
                return id === position;
            });
            if (idx !== -1) {
                orderArray.splice(idx + 1, 0, ...extracted);
            }
            else {
                throw Error(__xT("AMk40mDIsK8rEUSXoVr"));
            }
        }
        await (await import("./pc-work.js?v=1.1.28")).commitView(view, before);
        return true;
    }
    catch (err) {
        console.error('[Zero] Perform move failed:', err);
        toastr.error(__xT("npM_lFHZAAh"));
    }
}
export async function performBatchDelete(items, presetName) {
    try {
        const manager = SillyTavern.getContext().getPresetManager('openai');
        const view = (await import("./migration.js?v=1.1.28")).readView(manager, presetName);
        const preset = view.draft.target, before = structuredClone(preset);
        const idsToRemove = new Set(items.map(p => p.identifier));
        if (Array.isArray(preset.prompts)) {
            preset.prompts = preset.prompts.filter(p => !idsToRemove.has(p.identifier));
        }
        else if (preset.prompts && typeof preset.prompts === 'object') {
            idsToRemove.forEach(id => {
                if (preset.prompts[id])
                    delete preset.prompts[id];
            });
        }
        if (preset.prompt_order) {
            if (Array.isArray(preset.prompt_order)) {
                preset.prompt_order.forEach(entry => {
                    if (entry && Array.isArray(entry.order)) {
                        entry.order = entry.order.filter(item => {
                            const id = (item && typeof item === 'object') ? item.identifier : item;
                            return !idsToRemove.has(id);
                        });
                    }
                });
                preset.prompt_order = preset.prompt_order.filter(item => {
                    const id = (item && typeof item === 'object') ? item.identifier : item;
                    if (item && item.character_id)
                        return true;
                    return !idsToRemove.has(id);
                });
            }
            else if (typeof preset.prompt_order === 'object') {
                Object.keys(preset.prompt_order).forEach(key => {
                    if (Array.isArray(preset.prompt_order[key])) {
                        preset.prompt_order[key] = preset.prompt_order[key].filter(item => {
                            const id = (item && typeof item === 'object') ? item.identifier : item;
                            return !idsToRemove.has(id);
                        });
                    }
                });
            }
        }
        for (const id of idsToRemove) {
            if (view.shared && preset.extensions.baibaiToolkit.presetPromptGroups.prompts)
                delete preset.extensions.baibaiToolkit.presetPromptGroups.prompts[id];
        }
        if (!view.shared)
            for (const g of view.groups)
                g.ids = g.ids.filter(id => !idsToRemove.has(id));
        await (await import("./pc-work.js?v=1.1.28")).commitView(view, before);
        const origins = { ...StitchOrigins.get(presetName) };
        for (const id of idsToRemove)
            delete origins[id];
        StitchOrigins.write(presetName, origins);
        await syncBoundRegexOnPromptToggle(null, presetName);
    }
    catch (err) {
        console.error('[Zero] Batch delete failed:', err);
        toastr.error(__xT("2ASHX6UJ2z6RN4b8") + err.message);
    }
}
export async function performSingleClone(item, presetName) {
    try {
        const manager = SillyTavern.getContext().getPresetManager('openai');
        const view = (await import("./migration.js?v=1.1.28")).readView(manager, presetName);
        const preset = view.draft.target, before = structuredClone(preset);
        const originalId = item.identifier;
        const newId = 'system_prompt_' + Date.now() + Math.floor(Math.random() * 1000);
        const clone = JSON.parse(JSON.stringify(item));
        clone.identifier = newId;
        clone.name = (clone.name || clone.identifier) + __xT("uwGoo6GqBDWDsz");
        clone.enabled = false;
        if (Array.isArray(preset.prompts)) {
            preset.prompts.push(clone);
        }
        else if (preset.prompts && typeof preset.prompts === 'object') {
            preset.prompts[newId] = clone;
        }
        if (preset.prompt_order) {
            const updateOrder = (order) => {
                const idx = order.findIndex(p => {
                    const id = (p && typeof p === 'object') ? p.identifier : p;
                    return id === originalId;
                });
                if (idx !== -1) {
                    const newItem = (order[0] && typeof order[0] === 'object') ? { identifier: newId, enabled: false } : newId;
                    order.splice(idx + 1, 0, newItem);
                }
            };
            if (Array.isArray(preset.prompt_order)) {
                preset.prompt_order.forEach(entry => {
                    if (entry && Array.isArray(entry.order))
                        updateOrder(entry.order);
                });
                const isFlatOrder = preset.prompt_order.some(p => (typeof p === 'string' || (p && p.identifier)));
                if (isFlatOrder)
                    updateOrder(preset.prompt_order);
            }
            else if (typeof preset.prompt_order === 'object') {
                Object.keys(preset.prompt_order).forEach(key => {
                    if (Array.isArray(preset.prompt_order[key]))
                        updateOrder(preset.prompt_order[key]);
                });
            }
        }
        const group = view.byId.get(String(originalId))?.group;
        if (group) {
            if (view.shared) {
                const payload = preset.extensions.baibaiToolkit.presetPromptGroups;
                payload.prompts ??= {};
                payload.prompts[newId] = { ...payload.prompts[originalId] };
            }
            else
                group.ids.splice(group.ids.indexOf(originalId) + 1, 0, newId);
        }
        await (await import("./pc-work.js?v=1.1.28")).commitView(view, before, clone.name);
        const origins = StitchOrigins.get(presetName);
        if (origins[originalId])
            StitchOrigins.write(presetName, { ...origins, [newId]: structuredClone(origins[originalId]) });
        OpLogManager.add(presetName, 'clone', __xT("tlPJl-HyF9x"), clone.name, __xT("H_rZCYQ-8Mz") + (item.name || item.identifier) + __xT("MS4ZQA8p"));
        await syncBoundRegexOnPromptToggle(null, presetName);
        return clone;
    }
    catch (err) {
        console.error('[Zero] Single clone failed:', err);
        toastr.error(__xT("Y3jL26UJ2z6RN4b8") + err.message);
        throw err;
    }
}
export async function showMoveModal(items, presetName) {
    try {
        const prompts = await getPresetPrompts(presetName);
        const itemIds = new Set(items.map(i => i.identifier));
        const validPrompts = prompts.filter(p => !itemIds.has(p.identifier));
        const targetOptions = `
            ${__xT("oLZcVsQHHw7mGiohAuEPp9bgnhPXnEZlijiqmrT5Cdn3bDK1d9lYX42w8tFvuz") + [...GroupManager.get(presetName), { id: '', name: __xT("NKklG9u4") }].map(g => '<option value="zero-group:' + escapeHtml(String(g.id)) + '">' + escapeHtml(g.name) + __xT("rbDR0v8AHceKUmhIsOSb7CecZXow6wBYW_T5s2")).join('') + '</optgroup>'}${__xT("oPra-Smh2uPAWM8Do0pwifTLkZbQVcuffjgbdBmnMCiHJfawy3PFWn1ovZKfvn_yvle03nAMPBSypkYrdegW5ri1KoUU5W91gk3lNBqYtIQMmZ5RJenVCmKBBbAgr4wyArDHl2EqNgVrOAcWNUNFBJWD6L0_SMdp5LmbvD9PJJh0gAGduXfCQuk8EmNDqvStBOpyT5XndtBFFS1YRhkCQonmUdl1CL2Z5ZzziSCjbFV8UCTwp2eBi82VB6jL7Guer_eBNsd9rWbt8wsrMro3elFfDvzAhjzRC7zFN48X_L5WW04kmEU6Zugau6XvuuH6Y0ydq1RymL8Y67xOvpj")}${validPrompts.map(p => `<option value="${escapeHtml(p.identifier)}${__xT("ufG3oGMnYPbKsz")}${escapeHtml(p.name || p.identifier)}${__xT("EboHFEsFqLZMSw0hv7knvOBNIeBZFrdZCwr")}`).join('')}
        `;
        const isBatch = items.length > 1;
        const title = __xT("npM_l-HyF9x");
        const desc = isBatch
            ? `${__xT("ArMqoo8x9Hbcsz")}${escapeHtml(presetName)}${__xT("_uVIWYVNDv6_DUfrAqyIiRekxxYuh92hR1Dz_su2")}${items.length}${__xT("h0BAl0xsHZ-T7rN5H8Fjw0")}` : `${__xT("ArMqoo8x9Hbcsz")}${escapeHtml(presetName)}${__xT("85o6izR_jUHSReYmI7oskQfq4K1kT66x")}${escapeHtml(items[0].name || items[0].identifier)}</b>`;
        const modalHtml = `
            <div id="move-modal" class="zero-overlay" style="position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: transparent; pointer-events: none; z-index: 20000; display: flex; align-items: center; justify-content: center; padding: 20px;">
                <div class="zero-modal-card" style="pointer-events: auto; background: var(--zero-bg-color, var(--SmartThemeBlurTintColor-Original, #1e1e28)); color: var(--zero-text-color, inherit); padding: 24px; border-radius: 16px; width: 100%; max-width: 360px; border: 1px solid var(--zero-border-color, var(--SmartThemeBorderColor)); display: flex; flex-direction: column;">
                    <div style="font-weight: bold; margin-bottom: 4px; font-size: 16px; color: var(--zero-text-color, inherit);">${title}</div>
                    <div style="font-size: 11px; color: var(--zero-muted-color, #999); margin-bottom: 16px;">${desc}${__xT("z7HUfwXAgrhZ2EnmXeywC5avg4NAGY5UQsd0uZNFq_F0Yl3xo3mMpxMmXnS_TbnZHbmzofuThuF6-0fNgcYWO_edgDQwkGJLJnjql9m42Ldkl_vImrv4YCqiD9DCDVZeTPqgOfgKluX6Njd92T3nO_Dx2pJzrPiivz1d_JaTTNKWfgc7EKN4JBa917Y24-HFhth6nUnHao-e8Kaf1Hj1pWuUiN122P9GN9h04efWU0JIjQ5DUaQsbDDcJTFkmSQFvjmbcMulFb_3qBADRKYgv4bghUZ5rtNeMTK0egauD_Xuf9hIFpbL2McZcYoZe84GJbuLayCac4kl4brAno6rEyof2Ez3ax72oymCQkf1T5nMLmqI_DfmsV4PdhLXXln9x3eYrnFhvh1bU05KGD8abfuIEE17m1lQGLLmeQZGi7M84bGgn5CYcKu136G5L4KbmWHxSDWk__NhCkJj2qVYg7uqyGyZuVMuB70aNMlIHfNAbhuDvRO0GDVrLYsDh3THrm3Wv2HSCpArwMIPCIRWH0fBBNEmhIJdMcyxtpd76Um1SweZwkhHK6EsFsB0Nbm_If7K1vT1OcPIucoR6zecOEwvXxKPxzPF4D0fNAQdRto86dxKaJNNtHucGGoJ5cV9bBZ9Ot1mYmRTEXA4neuShfE6JQkLNdvyhUpRX5e_fuxkfN6vAQa4g6UXxOxFpcZ151qcgZmTz4n2CQaNSOwEr4-2_ZXJngVM5Plrc1bt17B269wABGB5iyGJMp0ycyl5cfO-p7ifglJPrN4rcsWW9pReYs9CQY2Y-IyxxRP5mDGas_A5zBglr-KBscCsXxLKexGEpY9NWpm4qntt1jw8E45V-slElvK4u8dlwpHTTzoFrmhMKY-WD_R7qBqJmYrsHsMXk6KVkF9x4mqNjD_gHuPN7sp34pakRJug84GYwhqdrOCivCFulEa5HCGypFa5EPmsU9dvfKDHJsAfDT_YAJKVjQa9BRCbxMxhmYx5K8W9fRcciRwthpqxGld0mt5_uubE6eb1spv8TpzQnfF2Qlrg4EXMghXYPvOgE43qQcfGS0czNaOkI78PdWanh75S9pf8j21EXRLSm0gxfi-tkilQ5hkirkcxZGu_HTQT-LRjyObTvDzcBMDHDjztvJ42ZRc6K0NAWr5dbp_OsJgM9PlESi6kNFgCPZzPk0tu1D-SwHzUxr4c7cCg9ufmn1e4CIq3g8dbtp6aTDWr8BvC9ovG1w0c1zW_YjcXb6NHjmW5g8P8rF7q3NKAnt33NP9iLXGWgExM65S7kMLoCp-jB6JPAEHu0LTMlmQ3hs_bQmotlQRWOToCcZgWj7gwZr6qdGZcwXq6_hNW4hNmQfYawL9UP7BTjA8gzhMcTPyNNbqHQeO7Y4-0QsxPP_wba_TWOrC_Kf_4vnkuac0Il5XBZrLPWR4ZtCXoPJgnCfZ8-A2lQL4lfXurDicfhWWPWjRmxiQRoKDAtC7VLUE-srDACrE5PvW")}${targetOptions}${__xT("NtpzyHASK5uGJMuXsId0MnCSoMFGszpRyf1YVEj15UjU-78OnmV5-aBtFvq3d_t4Ph0AO_8k3XCUCQGYnyVCpiaki-KDEUz1f07Xky7p0iIUh7xqNOF1uQNOK0GiVPawVY30-s6HWnv60BJyTLPvU0Q5v3B2zrAV8UKoK8A1IbgOTbvNqz-zPV43FTRevNIBCCfivIoMQgIrvNR2Ecn1nBt1iV1A8xFzJbRBbutxHSYAq8qopK4pgfpesc8dYNBeaVa2u-3k458WqdW8V4_SIOUZrSfNB0at83T43yB-MCfp1iKv6TDv4PcjEDHX_ASf47XaPSD8x-mJjiZtPckKAzIkqttMMEcvK-erjVWeVLaqGumjKf2099G9jJBXiPm81RzXS7DYyqeIRqaXxGQqPLMwPVc07cD4yZCMr5rH2UCyrRMPqc9k2DthuZNn0elYJsKkvyOZuy7K_TQ6jOAc9Zi9r2cFDiX7xBHh8WR1lQABW0nceLOM3fDFisYiNxL40qWJ7mqHQsbUqiQiep11w3hTV-AokT5vLockph690O9gDSDBMkJp8KHt022VVRJKuTJLRZ0N7RBYAuYb2IJh6baZo61-01XmRSDa2SOMQ6_7A0ykWn28Nm88bHVcYqZDwrYeF9kBoUuqzdlP6ltQeyyGeaaRTFBi3BwVaOjyeFUMn6Af-SDSCx3B22luEUBWZifHzkz5X3OOuuG16Xg6Rwu_6RYdNAv6dw5Kxz63DrSHmaexdPj89H2EZoWmDqbngQTwWzEFopY8M1ESZb8KO3tr5Yuj2Ee4GEbp_5OAZ7avJJ07M9Ut0mvpLHWt5CTFF86wEMnG4nexZboTW39YEsCnb2uou2cyOhUit2Xwr4b9rSRZ8Ut1vOgaWwPveHrqiFhkT0HmzW-wmiKmUShNxafSfQLseyGufK_r8fO9klMV3_PmTB6YruE0uS6-2WrtWnJnWU5Ape-M4_bRCAiFLnUjOlmER4UavH5owjdlgXD7tTu7PmL9lpr1p-Pn_PdrZ-hDN0_yoBUYZFycL4h1Y0mIoFbJHpY3OOsDWPZmY3zQI4x1iCrnNK5EKGLzhzC_6AfT6kC0_ph04yh9HrO6rbiVPI_99962W9ZEJVgS33NNftbwWDdSfk0J9UVDazXC_1_9B8Jz9BC3n0_BZ3ePgFhBtWNSWfBJA-iAr5oyefKv2bMdQfZyAB85HU0HBy31l6O6h965680gBHLXJ4tHivr3mJKjKeGd3G38By293LUbNy3vrfcN07e5XTh7zVd-PvFt4RzXiw_ijjdYB0hxYGd-L9Q1X4tC9dMe2b-OeCZkacmc4NaQOp_NcLjXlC8qpEKp9uMOSEa-e1yGh1MPHcUA9vZyljuADtoxmtg6X1DUfXDG-x7GwrN64TDHJLk51mVJgtRP5tKG4jDMZMdsPSV_4kYWz82y1Au8OUps_dJCOltch97K5P2Fr9NRidxulmhAtEODfmqUOhCD4yW8JNMOE7DnhUWOSNZvqZPt3PlUh72Z78ZcwBNR70JdoIXmlrrQhPUhwaw0_4tt3Jc36Z8YuIV_jm_KCgALzUEixpVXAcxEJjmKGIBSV_zr_mjq9XLQbNq5aXjtINLyLvM_UqUTAp8kJAK-eTI0jlupI2ghwNa7PEsTahDBAAXMORGFFoT2pfGHKEnv1AnzrAMSIz1nsgHqG2vwtv0dxVASvthE7LQX6oDODnkSWKDLuo-Vd9c5YEQDOuZUzLtKiJkW71hQwY25Y5INhy09W0_1PtAXRO4Qqe5yzIHemf14j3m3ZWes1S8n5HV3cyxN5kWOPMggmO4uaV1jrR7sFZumFfiaivL_f49H4-EiVqpy8yUEkQmRF0")}`;
        $(overlayParent()).append(modalHtml);
        popupChoices(document.querySelector('#move-modal .zero-modal-card'));
        $('#close-move-modal').on('click', () => $('#move-modal').remove());
        $('#confirm-move').on('click', async () => {
            const position = $('#move-position-select').val();
            if (position?.startsWith('zero-group:')) {
                try {
                    const { editGroup } = await import("./library.js?v=1.1.28");
                    await editGroup(presetName, 'move', position.slice(11), null, [...itemIds]);
                }
                catch (err) {
                    toastr.error(err.message);
                    return;
                }
            }
            else if (!await performMove(items, presetName, position))
                return;
            $('#move-modal').remove();
        });
    }
    catch (err) {
        console.error('[Zero] Failed to show move modal:', err);
        toastr.error(__xT("GFmscpwx1D31chUtzLok22"));
    }
}
