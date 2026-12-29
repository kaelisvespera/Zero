import { T as __xT } from "../../textTable.js?v=1.2.0";
const pending = new Set();
export async function commitPreset({ pm, name, current, target, save, record, steps = [] }) {
    if (!current)
        throw Error(__xT("08sn1mrDY2_4aJNCBhc"));
    if (pending.has(name))
        throw Error(__xT("euAGoJSObVMJdXgYRnQm2K"));
    pending.add(name);
    try {
        let saved = false;
        const failed = [];
        function report(stage, error) {
            failed.push(stage);
            console.error('[Zero] ' + stage, error);
        }
        const writer = {
            async savePreset(...args) {
                const result = await pm.savePreset(...args);
                if (result === false)
                    throw Error(__xT("3kAKAD4ZkYjCQDU9AXJxN2"));
                saved = true;
                return result;
            },
        };
        try {
            await save(writer, name, target, { skipUpdate: true });
        }
        catch (error) {
            if (!saved)
                throw error;
            report(__xT("Z32xKw5PmPMut_OV"), error);
        }
        if (!saved)
            throw Error(__xT("8pMqcpSrFGklP5X4lfsyLJvx"));
        for (const [stage, run] of [
            [__xT("AfQceUqFwXSCobdP"), record],
            [__xT("_6Fwd1fqu0UrnIPd"), () => Object.assign(current, target)],
            ...steps,
        ]) {
            if (!run)
                continue;
            try {
                const result = run(failed);
                if (typeof result?.then === 'function')
                    await result;
            }
            catch (error) {
                report(stage, error);
            }
        }
        return { saved, failed };
    }
    finally {
        pending.delete(name);
    }
}
export async function applyActivePreset(pm, name, target, getOpenai, invalidate) {
    if (pm.getSelectedPresetName() !== name)
        return;
    try {
        if (typeof pm.updateList === 'function') {
            await pm.updateList(name, target);
            await (await getOpenai())?.getPresetApplicationPromise?.();
        }
        else {
            await pm.loadPreset?.(name);
        }
    }
    finally {
        invalidate();
    }
}
export async function saveLocalGroups(manager, name, groups) {
    if (manager.isReadOnly(name) || await manager._save(name, groups) === false) {
        throw Error(__xT("ncj5Pelm3f4vB0"));
    }
}
