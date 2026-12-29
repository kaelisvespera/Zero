import { T as __xT } from "../../textTable.js?v=1.2.0";
import { HistoryManager } from "../../core/history/undo.js?v=1.2.0";
import { GroupManager } from "../../core/groups/manager.js?v=1.2.0";
import { PresetManager } from "../../core/presets/manager.js?v=1.2.0";
import { UiStateManager } from "../../core/storage/settings.js?v=1.2.0";
import { StitchOrigins } from "../../core/presets/metadata.js?v=1.2.0";
import { getOpenai } from "../../platform/openai.js?v=1.2.0";
import { OpLogManager } from "../../core/history/operations.js?v=1.2.0";
import { prepareTarget, insertPrompts, stitchOutsideGroups, inheritStitchGroups } from "../../core/stitch/entries.js?v=1.2.0";
import { migrateBoundRegexes } from "../../core/regex/scripts.js?v=1.2.0";
import { savePresetWithoutRegexToast } from "../../platform/preset-api.js?v=1.2.0";
import { escapeHtml } from "../../shared/ui/text.js?v=1.2.0";
import { commitPreset, applyActivePreset, saveLocalGroups } from "../../core/presets/commit.js?v=1.2.0";
import { bindingStep } from "./bindings.js?v=1.2.0";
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
        const writeOrigins = () => {
            const records = { ...StitchOrigins.get(targetName) };
            for (const [i, id] of ids.entries()) {
                records[id] = { from: sources[i] || targetName, source: items[i].identifier,
                    group: assignments[i].originalSourceGroupName || '', at: Date.now() };
            }
            StitchOrigins.write(targetName, records);
        };
        const result = await commitPreset({
            pm, name: targetName, current: saved, target: draft.target, save: savePresetWithoutRegexToast,
            record: () => HistoryManager.record({ name: targetName, inserted: ids, groupChange }, before),
            steps: [
                [__xT("AfQce7Up7mvVnyS2"), writeOrigins],
                [__xT("IA3OwONIEIVx0KUk"), () => applyActivePreset(pm, targetName, draft.target, getOpenai, PresetManager.invalidate)],
                [__xT("M_XQyNvpSPLCoap0"), local && (() => saveLocalGroups(GroupManager, targetName, local))],
                bindingStep(targetName, new Map(ids.map((id, i) => [id, enabledStates?.[i] ?? false]))),
                [__xT("5BL1wKvTOOrBn0SY"), () => window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName: targetName } }))],
                [__xT("83w12W5FsZIrh5OX"), () => OpLogManager.add(targetName, 'stitch', __xT("aAILW2"), items.length === 1 ? (items[0].name || items[0].identifier) : `${__xT("DgS4o_lT")}${items.length}${__xT("VoVlK-HyF9x")}`, `${__xT("GafYg2")}${sourceName || __xT("rTms_dvPyhr")}${__xT("V9er9rcPrmjEa9NCBhc")}`)],
                [__xT("TThevV5PmPZc8BIa"), failed => {
                        if (failed.length)
                            toastr.warning(__xT("ZkZ7jfde5y3hx-lwKBLRBs8i") + failed.join(__xT("hr3")) + __xT("RTj7_Qg-LwaZPVcgnVvRDf01OynZ9_nS-8O6AkfrFnK"));
                    }],
            ],
        });
        committed = true;
        if (result.failed.length) {
            _lastStitchAutoGroupState = null;
            return true;
        }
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
            toastr.warning(__xT("A4203Kl1ZI20Bqil-M4x_FEk0LM-vBFmtRJSWfie8Y5Cd3sNsy5VEHuF7_3ZAk66jE1nBUwo41RMUDMoE8B"));
            return true;
        }
        toastr.error(__xT("fsmylo9QvkKsQ0") + escapeHtml(err.message));
        return false;
    }
    finally {
        savingStitch = false;
    }
}
