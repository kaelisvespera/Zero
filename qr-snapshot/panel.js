import { T as __xT } from "../textTable.js?v=1.2.0";
import { popupChoices } from "../shared/pickers/choices.js?v=1.2.0";
import { syncPresetFolderSelect } from "../core/presets/folders.js?v=1.2.0";
import { PresetManager } from "../core/presets/manager.js?v=1.2.0";
import { SnapshotManager } from "../core/snapshots/manager.js?v=1.2.0";
import { UiStateManager } from "../core/storage/settings.js?v=1.2.0";
import { closeSnapshotEditor } from "./editor/index.js?v=1.2.0";
import { createSnapshotList } from "./cards/list.js?v=1.2.0";
import { h } from "./dom.js?v=1.2.0";
import { onPhone } from "./layout.js?v=1.2.0";
import { buildHeader } from "./header.js?v=1.2.0";
import { createSnapshotSearch } from "./search.js?v=1.2.0";
import { setupSwipeGestures } from "./gestures.js?v=1.2.0";
const scope = () => UiStateManager.get().snapshotViewMode === 'other' ? 'other' : 'local';
function syncModalDynamicState(modalEl, listInfo) {
    if (!modalEl)
        return;
    const freshList = listInfo || PresetManager.listNamesSync();
    const filteredNames = (freshList.names || []).filter(n => !n.startsWith(__xT("pdc")));
    const select = modalEl.querySelector('.zero-preset-select');
    if (!select)
        return;
    const activeNativeName = freshList.active || (() => {
        const nativeSelect = document.getElementById('settings_preset_openai');
        return (nativeSelect && nativeSelect.selectedIndex >= 0) ? nativeSelect.options[nativeSelect.selectedIndex].textContent.trim() : null;
    })();
    syncPresetFolderSelect(select, filteredNames, activeNativeName);
    popupChoices(modalEl.querySelector('.zero-header'), [select], onPhone(modalEl));
}
function saveScroll(content) {
    if (content && UiStateManager.getScrollPos('snapshots') !== content.scrollTop) {
        UiStateManager.saveScrollPos('snapshots', content.scrollTop);
        SillyTavern.getContext().saveSettingsDebounced();
    }
}
function presetSelector(modal, preset, listInfo, rebuild) {
    const select = h('select', { class: 'zero-preset-select' });
    const filteredNames = (listInfo.names || []).filter(n => !n.startsWith(__xT("pdc")));
    syncPresetFolderSelect(select, filteredNames, preset.name);
    select.addEventListener('change', async () => {
        const name = select.value;
        select.disabled = true;
        const contentEl = modal.querySelector('.zero-content');
        if (contentEl) {
            contentEl.style.opacity = '0.5';
            contentEl.style.pointerEvents = 'none';
        }
        try {
            if (!await PresetManager.switchPreset(name))
                throw new Error('Preset switch not confirmed');
            PresetManager.invalidate();
            const newPreset = await PresetManager.load();
            const freshList = PresetManager.listNamesSync();
            if (newPreset?.name !== name)
                throw new Error('Unexpected active preset');
            if (select.isConnected)
                rebuild(modal, newPreset, freshList);
        }
        catch (err) {
            console.error('[Zero] preset switch failed:', err);
            select.value = PresetManager.listNamesSync().active || preset.name;
            globalThis.toastr?.error?.(__xT("yT-b3buzOsHx0KUk"));
            if (contentEl) {
                contentEl.style.opacity = '1';
                contentEl.style.pointerEvents = '';
            }
            select.disabled = false;
        }
    });
    return select;
}
function buildContent(modal, panel, header, isOpen, closeUI) {
    const content = h('div', { class: 'zero-content' }, panel);
    let blankPress;
    content.onpointerdown = e => {
        blankPress = null;
        if (e.target !== content || e.button !== 0 || !e.isPrimary || e.defaultPrevented)
            return;
        if (header.dismissPicker?.() || e.clientY < panel.getBoundingClientRect().bottom)
            return;
        blankPress = { x: e.clientX, y: e.clientY, time: e.timeStamp, scroll: content.scrollTop };
    };
    content.onpointercancel = () => { blankPress = null; };
    content.onclick = e => {
        const start = blankPress;
        blankPress = null;
        if (!start || !isOpen() || e.target !== content || e.defaultPrevented || e.button !== 0)
            return;
        if (e.timeStamp - start.time > 500 || content.scrollTop !== start.scroll ||
            Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8 || e.clientY < panel.getBoundingClientRect().bottom)
            return;
        closeUI();
    };
    panel.side = h('aside', { class: 'zero-snap-side', hidden: '', 'aria-label': __xT("JaACMAgEwA1") });
    panel.tools = h('div', { class: 'zero-snap-tools-row' });
    modal.append(h('div', { class: 'zero-panel active', 'data-tab': 'snapshots' }, panel.tools, h('div', { class: 'zero-snapshot-body' }, content, panel.side)));
    panel.onkeydown = e => {
        if (e.defaultPrevented || !e.target.matches('.zero-snap-group-header') || (e.key !== 'Enter' && e.key !== ' '))
            return;
        e.preventDefault();
        e.target.click();
    };
    return content;
}
export function createSnapshotPanel({ isOpen, closeUI, minimizeSnapshotUI, reopen, tasks }) {
    let dirty = true, lastName = null, renderedRevision = -1;
    let search, scrollTimer, scrollFrame;
    const gestures = { closeUI, minimizeSnapshotUI, tasks };
    const renderSnapshots = createSnapshotList({
        isOpen, tasks, getQuery: () => search?.query || '',
        rendered: () => { renderedRevision = SnapshotManager.revision; },
        rebuild, syncModalDynamicState
    });
    function cancelPending() {
        search?.cancel();
        clearTimeout(scrollTimer);
        if (scrollFrame)
            cancelAnimationFrame(scrollFrame);
        scrollFrame = 0;
    }
    function rebuild(modal, preset, listInfo) {
        if (!modal.isConnected || tasks.disposed)
            return;
        cancelPending();
        closeSnapshotEditor();
        modal.querySelector('.zero-header')?.dismissPicker?.();
        modal.replaceChildren();
        modal.classList.remove('zero-focusing', 'zero-split');
        const select = presetSelector(modal, preset, listInfo, rebuild);
        const panel = h('div', { class: 'zero-snap-list active' });
        const render = () => renderSnapshots(panel, preset, modal, scope());
        search = createSnapshotSearch(render);
        const header = buildHeader({ modal, panel, select, search, closeUI, reopen, tasks });
        const content = buildContent(modal, panel, header, isOpen, closeUI);
        render();
        content.onscroll = () => {
            clearTimeout(scrollTimer);
            if (!isOpen())
                return;
            scrollTimer = setTimeout(() => {
                if (isOpen() && content.isConnected)
                    saveScroll(content);
            }, 400);
        };
        const top = (!lastName || lastName === preset.name) && UiStateManager.getScrollPos('snapshots');
        if (top)
            scrollFrame = requestAnimationFrame(() => {
                scrollFrame = 0;
                if (isOpen() && content.isConnected && !panel.editor)
                    content.scrollTop = top;
            });
        if (isOpen())
            setupSwipeGestures(modal, modal.parentElement, content, gestures);
        lastName = preset.name;
        dirty = false;
    }
    function restore(modal, preset, listInfo) {
        if (dirty || lastName !== preset.name || renderedRevision !== SnapshotManager.revision) {
            rebuild(modal, preset, listInfo);
            return;
        }
        syncModalDynamicState(modal, listInfo);
        setupSwipeGestures(modal, modal.parentElement, modal.querySelector('.zero-content'), gestures);
    }
    function refresh(modal, fresh) {
        if (modal.querySelector('.zero-confirm,.zero-other-snaps.selecting'))
            return;
        const content = modal.querySelector('.zero-content');
        const panel = content?.querySelector('.zero-snap-list');
        if (panel?.editor && fresh.name === lastName && renderedRevision === SnapshotManager.revision)
            return;
        if (!panel || fresh.name !== lastName)
            return rebuild(modal, fresh, PresetManager.listNamesSync());
        const top = content.scrollTop;
        renderSnapshots(panel, fresh, modal, scope());
        content.scrollTop = top;
        dirty = false;
    }
    function pause(modal, persist = true) {
        cancelPending();
        modal.clearSwipe?.();
        modal.querySelector('.zero-header')?.dismissPicker?.();
        const panel = modal.querySelector('.zero-snap-list');
        if (panel?.split) {
            panel.split = false;
            modal.classList.remove('zero-split');
            const toggle = modal.querySelector('.zero-split-toggle');
            toggle.setAttribute('aria-pressed', 'false');
            toggle.title = __xT("0a0MDwfN8v2");
            toggle.setAttribute('aria-label', toggle.title);
        }
        if (persist)
            saveScroll(modal.querySelector('.zero-content'));
        if (search?.query || modal.querySelector('.zero-search-wrap.expanded,.zero-other-snaps.selecting,.zero-confirm,.zero-snap-undo,.zero-preset-select:disabled'))
            dirty = true;
    }
    return {
        restore, refresh, pause,
        invalidate() { dirty = true; },
        cancelSearch() { search?.cancel(); },
        sync: syncModalDynamicState,
        get presetName() { return lastName; }
    };
}
