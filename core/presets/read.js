import { T as __xT } from "../../textTable.js?v=1.2.0";
import { PresetManager } from "./manager.js?v=1.2.0";
import { GroupManager } from "../groups/manager.js?v=1.2.0";
import { viewOf } from "../migration/plan.js?v=1.2.0";
import { prepareTarget } from "../stitch/entries.js?v=1.2.0";
export function readView(pm, name) {
    const saved = name && pm.getCompletionPresetByName(name);
    if (!saved)
        throw Error(__xT("-XLeRnDEo3ucZ0"));
    const manager = pm.getSelectedPresetName() === name ? PresetManager.getPromptManager() : null;
    const shared = GroupManager._readSharedPreset(name, true)?.payload;
    return { ...viewOf(name, prepareTarget(saved, manager, shared), structuredClone(GroupManager.get(name))), shared: !!shared };
}
