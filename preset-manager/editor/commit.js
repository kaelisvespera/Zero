import { T as __xT } from "../../textTable.js?v=1.2.0";
import { manager } from "../../platform/preset-manager.js?v=1.2.0";
import { commitPreset, saveLocalGroups, applyActivePreset } from "../../core/presets/commit.js?v=1.2.0";
import { savePresetWithoutRegexToast } from "../../platform/preset-api.js?v=1.2.0";
import { HistoryManager } from "../../core/history/undo.js?v=1.2.0";
import { GroupManager } from "../../core/groups/manager.js?v=1.2.0";
import { getOpenai } from "../../platform/openai.js?v=1.2.0";
import { PresetManager } from "../../core/presets/manager.js?v=1.2.0";
export async function commitView(view, before, itemName, afterSave = []) {
    const pm = manager(), { name, groups, shared, draft: { target } } = view;
    const scope = { name, inserted: [], groupChange: null };
    if (shared) {
        const prior = before.extensions?.baibaiToolkit?.presetPromptGroups;
        const next = target.extensions?.baibaiToolkit?.presetPromptGroups;
        const ids = new Set([...Object.keys(prior?.prompts || {}), ...Object.keys(next?.prompts || {})]);
        scope.inserted = [...ids].filter(id => JSON.stringify(prior?.prompts?.[id]) !== JSON.stringify(next?.prompts?.[id]));
        const oldGroups = JSON.stringify(prior?.groups), newGroups = JSON.stringify(next?.groups);
        if (oldGroups !== newGroups)
            scope.groupChange = [oldGroups, newGroups];
    }
    return commitPreset({
        pm, name, current: pm.getCompletionPresetByName(name), target, save: savePresetWithoutRegexToast,
        record: () => HistoryManager.record(scope, before),
        steps: [
            [__xT("M_XQyNvpSPLCoap0"), () => {
                    if (!shared && JSON.stringify(groups) !== JSON.stringify(GroupManager.get(name)))
                        return saveLocalGroups(GroupManager, name, groups);
                }],
            [__xT("IA3OwONIEIVx0KUk"), () => applyActivePreset(pm, name, target, getOpenai, PresetManager.invalidate)],
            [__xT("5BL1wKvTOOrBn0SY"), () => window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName: name, itemName } }))],
            ...afterSave,
            [__xT("TThevV5PmPZc8BIa"), failed => {
                    if (failed.length)
                        toastr.warning(__xT("SCgoa4de5y3hx-lwKBLRBs8i") + failed.join(__xT("hr3")) + __xT("RTj7_Qg-LwaZPVcgnVvRDf01OynZ9_nS-8tqGnVFFnK"));
                }],
        ],
    });
}
