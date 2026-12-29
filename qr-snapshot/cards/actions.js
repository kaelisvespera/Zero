import { T as __xT } from "../../textTable.js?v=1.2.0";
import { h, esc } from "../dom.js?v=1.2.0";
import { PresetManager } from "../../core/presets/manager.js?v=1.2.0";
import { SnapshotManager } from "../../core/snapshots/manager.js?v=1.2.0";
import { UiStateManager } from "../../core/storage/settings.js?v=1.2.0";
import { showConfirm, showPrompt } from "../dialogs.js?v=1.2.0";
import { pendingEdits, toggleSnapshotEditor } from "../editor/index.js?v=1.2.0";
import { showSnapshotGroupAssignMenu } from "../groups/manage.js?v=1.2.0";
import { updateSnapMeta } from "./row.js?v=1.2.0";
export function handleSnapshotClick(event, { panel, preset, modal, isOpen, tasks, rendered, rebuild, refresh, migrate }) {
    if (event.target.closest('.zero-snap-editor'))
        return;
    const card = event.target.closest('.zero-snap');
    if (!card?.snapshot || !card.isConnected)
        return;
    const snap = card.snapshot, isOther = snap.presetName !== preset.name;
    const expand = () => toggleSnapshotEditor(card, panel, h, esc, () => {
        rendered();
        updateSnapMeta(card.querySelector('.zero-snap-header'), snap, isOther);
    });
    if (isOpen() && event.target.closest('.zero-snap-header'))
        return expand();
    const button = event.target.closest('button[data-snap-action]');
    if (!button || !isOpen())
        return;
    const action = button.dataset.snapAction;
    if (['apply', 'overwrite', 'import'].includes(action) && pendingEdits(snap)) {
        if (panel.editor?.card !== card)
            expand();
        return toastr.warning(__xT("JVZOaMXOJThREmXZgVLtzBiLifQBD7UgETy5fFByL2s_Hz"));
    }
    if (action === 'apply') {
        if (isOther) {
            showConfirm(modal, __xT("nc-dNTa9Lxrstz") + snap.presetName + __xT("6bZfv96CXx-FOE-NQR6E9J-dBJK"), () => {
                tasks.delay(() => {
                    const contentEl = modal.querySelector('.zero-content');
                    if (contentEl)
                        contentEl.innerHTML = __xT("dr7aLkQPnaVZWS2txdZEMHHhS1mSSbRYuTdX_1UKTKEFE_XwixzDAKtxIyzU7KNJWbMkC1FN1CvwxNl42o93Wpjo_dfeC_xUO60lsJRQZdb8BqcTMfFphzheoJoPMtfkryZ0V-fmjdtCgssAt_tk0q3CCebXPfj0KLZucnAs4woiFX1j4VwjQEifUrZNKWhuUg9JU2bZlAhqht07c78F3zpascvwt6G_g925U3cuhArv2HsxHeA63bKTWs0N0c426j_n9VAdtqICHXEe5eJyKsCqU3JCTQPWjoZP3toMxVPzMrCmcLMbQ3eOpVg5UjoWT0HTA19DEf72ptWZRE42X-64XewUrL2BBB0EdhzzNzBPmluaIb__G7A4JPagjHOndRmUWOeARU4eQiQ_uCEpT-EymDWVOU3lVCUR_SZhz-UnBRTI2QkqoVbCGV7UuK");
                    tasks.frame(() => {
                        tasks.delay(async () => {
                            try {
                                if (!await PresetManager.switchPreset(snap.presetName))
                                    throw new Error('Preset switch not confirmed');
                                if (tasks.disposed)
                                    return;
                                const nextPreset = await PresetManager.load();
                                if (tasks.disposed)
                                    return;
                                if (nextPreset?.name !== snap.presetName)
                                    throw new Error('Snapshot target mismatch');
                                await SnapshotManager.apply(snap, nextPreset);
                                if (UiStateManager.get().toastOnSnapshotSwitch === true) {
                                    toastr.success(`${__xT("3bCIeuETid89qJ3s")}${snap.name}${__xT("ar3")}`);
                                }
                                const newList = await PresetManager.listNames();
                                if (tasks.disposed)
                                    return;
                                UiStateManager.save({ snapshotViewMode: 'local' });
                                rebuild(modal, nextPreset, newList);
                            }
                            catch (e) {
                                if (tasks.disposed)
                                    return;
                                toastr.error(__xT("zDJqJmmJIVwh0VBe0vx1jCx3Zlvc0tyw"));
                                console.error(e);
                                const current = await PresetManager.load();
                                if (current && modal.isConnected)
                                    rebuild(modal, current, PresetManager.listNamesSync());
                            }
                        }, 10);
                    });
                }, 400);
            }, true, { title: __xT("nZqjCFTuuxZCeK"), object: snap.name });
        }
        else {
            showConfirm(modal, __xT("xRdoYWWdqPiktMxfoy4KJWvyt6d9QLN8ygLn5UpaGfsJkic0"), async () => {
                try {
                    await SnapshotManager.apply(snap, preset);
                    if (UiStateManager.get().toastOnSnapshotSwitch === true) {
                        toastr.success(`${__xT("3bCIeuETid89qJ3s")}${snap.name}${__xT("ar3")}`);
                    }
                    const p = await PresetManager.load();
                    if (isOpen() && card.isConnected && p?.name === preset.name && !modal.querySelector('.zero-confirm'))
                        refresh(p);
                }
                catch (e) {
                    toastr.error(__xT("36Q_UuHZAAh"));
                    console.error(e);
                }
            }, true, { title: __xT("36Q_UJ_C3YA"), object: snap.name });
        }
    }
    else if (action === 'group') {
        showSnapshotGroupAssignMenu(modal, preset, snap, refresh);
    }
    else if (action === 'import') {
        migrate(snap);
    }
    else if (action === 'rename') {
        showPrompt(modal, __xT("00IZoxNU"), snap.name, (n) => {
            SnapshotManager.rename(snap.id, n);
            refresh();
        });
    }
    else if (action === 'overwrite' && !isOther) {
        showConfirm(modal, __xT("iArLnhIA4_V3yhTXYeZwiyv9IqSvUIpZ9Rh3viwEbDyRpfBfS0hZAWnKUox7f_aj"), async () => {
            try {
                const latest = PresetManager.loadSync({ updateCache: false });
                if (!latest || latest.name !== snap.presetName)
                    return toastr.warning(__xT("9nDZC7WJ_m8lGRLo6kvZDfBA6VrnHOtru3F_QNmk"));
                await SnapshotManager.overwrite(snap.id, latest);
                if (UiStateManager.get().toastOnSnapshotOverwrite === true) {
                    toastr.success(`${__xT("RGbFJ6Tl")}${snap.name}${__xT("tXEn3IycW9x")}`);
                }
                if (isOpen() && card.isConnected)
                    refresh();
            }
            catch (e) {
                toastr.error(__xT("KvUYUFHZAAh"));
                console.error(e);
            }
        }, true, { title: __xT("A5_CUETvopGbe2"), object: snap.name, label: __xT("qSgE4D_C3YA"), danger: true });
    }
    else if (action === 'delete') {
        showConfirm(modal, snap.library ? __xT("OQXYLr7vKGlEu3VE7TwJ-5v8WDkh2p27_vr") : __xT("FEmO8U1IBNXf44m1vrmntZ1ArSzz93aB"), () => {
            SnapshotManager.delete(snap.id);
            refresh();
        }, false, { title: __xT("V604R9_C3YA"), object: snap.name, danger: true });
    }
}
