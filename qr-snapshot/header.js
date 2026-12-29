import { T as __xT } from "../textTable.js?v=1.2.0";
import { popupChoices } from "../shared/pickers/choices.js?v=1.2.0";
import { PresetManager } from "../core/presets/manager.js?v=1.2.0";
import { UiStateManager } from "../core/storage/settings.js?v=1.2.0";
import { h, snapGlyph } from "./dom.js?v=1.2.0";
import { bindSnapshotWindow } from "./geometry.js?v=1.2.0";
import { desktopHeader, phoneHeader, onPhone } from "./layout.js?v=1.2.0";
export function buildHeader({ modal, panel, select, search, closeUI, reopen, tasks }) {
    const phone = onPhone(modal);
    const { searchBtn, searchWrap } = search;
    const header = h('div', { class: 'zero-header' });
    searchBtn.classList.add('zero-snapshot-search');
    bindSnapshotWindow(modal, header);
    const windowState = UiStateManager.get().windowState || {};
    const showWinModeBtn = windowState.showWinModeBtn !== false && UiStateManager.get().showWinModeBtn !== false;
    const headerButtons = [];
    let modeButton;
    if (!phone && showWinModeBtn) {
        const curWinMode = UiStateManager.get().snapshotWindowMode || 'fixed';
        const winModeIcons = {
            fixed: snapGlyph('M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5'),
            floating: snapGlyph('M7 7h14v14H7zM16 4V2H3v13h1'),
            docked_right: snapGlyph('M3 4h18v16H3zM15 4v16'),
            docked_left: snapGlyph('M3 4h18v16H3zM9 4v16')
        };
        const winModeTitles = {
            fixed: __xT("4C25dCwHBwKyNHeLcLsuv8gJAQ2PnsWlSmX3YEq1IDGca0cdVloGNHheeSUHuz"),
            floating: __xT("yvrRnx1J0wDDA5CCvx-_XP-O8pyVWDBwkCq4ehKrP4uwwTEwPva3AEX_"),
            docked_right: __xT("ARCmIYU76NzrzMyCDrYPBVK4b46EAY0pP0QMuKFmBoHRhhE47bq3QK"),
            docked_left: __xT("PwIlY6rJhI8585SkpanVbxkyvkIt4bk1bIuiCFZ2EsGH_ZMZMI8ZGatSnQr")
        };
        modeButton = h('button', {
            class: 'zero-snapshot-win-mode-btn interactable',
            title: winModeTitles[curWinMode] || winModeTitles.fixed,
            html: winModeIcons[curWinMode] || winModeIcons.fixed,
            onclick: () => {
                const modeOrder = ['fixed', 'floating', 'docked_right', 'docked_left'];
                const curIdx = modeOrder.indexOf(curWinMode);
                const nextMode = modeOrder[(curIdx + 1) % modeOrder.length];
                UiStateManager.save({ snapshotWindowMode: nextMode });
                reopen();
            }
        });
    }
    const split = h('button', { type: 'button', class: 'zero-split-toggle', title: __xT("0a0MDwfN8v2"), 'aria-pressed': 'false',
        html: snapGlyph('M3 4h18v16H3zM11 4v16'), onclick: () => {
            panel.split = !panel.split;
            modal.classList.toggle('zero-split', panel.split);
            split.setAttribute('aria-pressed', String(panel.split));
            split.title = panel.split ? __xT("0a0MD2dN8v2") : __xT("0a0MDwfN8v2");
            split.setAttribute('aria-label', split.title);
            if (panel.editor)
                panel.editor.place();
            else if (panel.split)
                panel.querySelector('.zero-snap-header')?.click();
        } });
    if (!phone && (UiStateManager.get().snapshotWindowMode || 'fixed') === 'fixed')
        headerButtons.push(split);
    headerButtons.push(h('button', {
        class: 'zero-save-btn',
        title: __xT("I1UwtLrDA5JxJDNCBhc"),
        html: snapGlyph('M4 3h13l4 4v14H3V3zM8 3v6h8V3M8 21v-8h8v8'),
        onclick: async (e) => {
            const btn = e.currentTarget;
            const icon = btn.innerHTML;
            if (btn.classList.contains('processing'))
                return;
            btn.classList.add('processing');
            const ok = await PresetManager.save();
            if (ok) {
                toastr.info(__xT("3Ozo_vmgv4Te0U7U4VTNzCLFO_Gxv0"));
                btn.innerHTML = snapGlyph('M4 12l5 5L20 6');
                btn.classList.add('zero-save-success');
                if (btn.isConnected)
                    tasks.delay(() => {
                        btn.innerHTML = icon;
                        btn.classList.remove('zero-save-success', 'processing');
                    }, 1500);
            }
            else {
                btn.classList.remove('processing');
                toastr.info(__xT("ytvJLHaMkk5WkFuq59KQOS2Ljp14X0"));
            }
        }
    }));
    for (const button of headerButtons) {
        button.type = 'button';
        button.setAttribute('aria-label', button.title);
    }
    const close = h('button', { type: 'button', class: 'zero-close-btn', title: __xT("dasKRJ_C3YA"), html: snapGlyph('M6 6l12 12M18 6 6 18'), onclick: closeUI });
    const back = h('button', { type: 'button', class: 'zero-snapshot-back', title: __xT("Pfi6gcfqu0PHjYHE"), html: snapGlyph('M20 12H4l7-7M4 12l7 7'), onclick: async () => {
            closeUI();
            window.dispatchEvent(new Event('zero-open-manager'));
        } }, __xT("kD8VWz"));
    const caption = h('div', { class: 'zero-snapshot-caption' }, back, h('strong', { text: __xT("KJDGgY_C3YA") }));
    if (phone)
        phoneHeader(header, select, searchBtn, headerButtons, close);
    else
        desktopHeader(header, select, searchBtn, headerButtons, modeButton, close);
    modal.append(caption, header, searchWrap);
    popupChoices(header, [select], phone);
    return header;
}
