import { T as __xT } from "../../textTable.js?v=1.2.0";
import { StitchOrigins } from "../../core/presets/metadata.js?v=1.2.0";
import { OpLogManager } from "../../core/history/operations.js?v=1.2.0";
import { bindingStep } from "./bindings.js?v=1.2.0";
export async function performMove(itemsA, presetName, position) {
    const items = Array.isArray(itemsA) ? itemsA : [itemsA];
    if (items.length === 0)
        return;
    try {
        const pm = SillyTavern.getContext().getPresetManager('openai');
        const view = (await import("../../core/presets/read.js?v=1.2.0")).readView(pm, presetName);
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
        await (await import("../editor/commit.js?v=1.2.0")).commitView(view, before);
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
        const view = (await import("../../core/presets/read.js?v=1.2.0")).readView(manager, presetName);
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
        await (await import("../editor/commit.js?v=1.2.0")).commitView(view, before, undefined, [
            [__xT("wl3MwyUp7mvVnyS2"), () => {
                    const origins = { ...StitchOrigins.get(presetName) };
                    for (const id of idsToRemove)
                        delete origins[id];
                    StitchOrigins.write(presetName, origins);
                }],
            bindingStep(presetName),
        ]);
    }
    catch (err) {
        console.error('[Zero] Batch delete failed:', err);
        throw new Error(__xT("urq8Ty9QvkKsQ0") + (err?.message || __xT("yT-b3w5PmPPx0KUk")), { cause: err });
    }
}
export async function performSingleClone(item, presetName) {
    try {
        const manager = SillyTavern.getContext().getPresetManager('openai');
        const view = (await import("../../core/presets/read.js?v=1.2.0")).readView(manager, presetName);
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
        await (await import("../editor/commit.js?v=1.2.0")).commitView(view, before, clone.name, [
            [__xT("Y3jL2oUp7mvVnyS2"), () => {
                    const origins = StitchOrigins.get(presetName);
                    if (origins[originalId])
                        StitchOrigins.write(presetName, { ...origins, [newId]: structuredClone(origins[originalId]) });
                }],
            [__xT("83w12W5FsZIrh5OX"), () => OpLogManager.add(presetName, 'clone', __xT("tlPJl-HyF9x"), clone.name, __xT("H_rZCYQ-8Mz") + (item.name || item.identifier) + __xT("MS4ZQA8p"))],
            bindingStep(presetName),
        ]);
        return clone;
    }
    catch (err) {
        console.error('[Zero] Single clone failed:', err);
        throw new Error(__xT("I1TZNy9QvkKsQ0") + (err?.message || __xT("yT-b3w5PmPPx0KUk")), { cause: err });
    }
}
