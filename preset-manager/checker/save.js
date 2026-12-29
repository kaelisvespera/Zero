import { T as __xT } from "../../textTable.js?v=1.2.0";
import { HistoryManager } from "../../core/history/undo.js?v=1.2.0";
import { GroupManager } from "../../core/groups/manager.js?v=1.2.0";
import { applyActivePreset, commitPreset } from "../../core/presets/commit.js?v=1.2.0";
import { PresetManager } from "../../core/presets/manager.js?v=1.2.0";
import { getOpenai } from "../../platform/openai.js?v=1.2.0";
import { savePresetWithoutRegexToast } from "../../platform/preset-api.js?v=1.2.0";
import { prepareTarget } from "../../core/stitch/entries.js?v=1.2.0";
export function variableDraft(name) {
    const pm = SillyTavern.getContext().getPresetManager('openai');
    if (!pm)
        throw Error(__xT("1_3w8dEHriTBBjUPwDmqr64k"));
    const current = pm.getCompletionPresetByName(name);
    if (!Array.isArray(current?.prompts))
        throw Error(__xT("8pUoIkSrTe6W4YF85bsdBmQS"));
    const active = pm.getSelectedPresetName() === name;
    const manager = active ? PresetManager.getPromptManager() : null;
    const shared = active ? GroupManager._readSharedPreset(name, true)?.payload : null;
    const before = manager || shared ? prepareTarget(current, manager, shared).target : structuredClone(current);
    const preset = structuredClone(before);
    async function save({ success, itemName, log, close, refresh, callback }) {
        if (!preset.prompts.some((p, i) => p.content !== before.prompts[i].content)) {
            toastr.info(__xT("yTOG2YFZ1cctkBQY"));
            close?.();
            return;
        }
        const detail = { presetName: name };
        if (itemName !== undefined)
            detail.itemName = itemName;
        return commitPreset({
            pm, name, current, target: preset, save: savePresetWithoutRegexToast,
            record: () => HistoryManager.record({ name }, before),
            steps: [
                [__xT("IA3OwONIEIVx0KUk"), () => applyActivePreset(pm, name, preset, getOpenai, PresetManager.invalidate)],
                [__xT("AfQceCOiK8rXnU_Q"), log],
                [__xT("hhYhXVEQCgaSQyVh"), close],
                [__xT("ShRwdEOiK8rnft_w"), refresh],
                [__xT("5BL1wKvTOOrBn0SY"), () => window.dispatchEvent(new CustomEvent('zero-content-updated', { detail }))],
                [__xT("_6FwdVEQCgafQwk9"), callback],
                [__xT("TThevV5PmPZc8BIa"), failed => {
                        if (failed.length)
                            toastr.warning(__xT("tNc-OVde5y3hx-lwKBLRBs8i") + failed.join(__xT("hr3")) + __xT("RTj7_Qg-LwaZPVcgnVvRDf01OynZ9_nS-8tqGnVFFnK"));
                        else
                            toastr.success(success);
                    }],
            ],
        });
    }
    return { preset, save };
}
