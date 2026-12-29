const MODULE_NAME = 'zero';
function getSettings() {
    const ctx = SillyTavern.getContext();
    if (!ctx.extensionSettings[MODULE_NAME]) {
        ctx.extensionSettings[MODULE_NAME] = { groups: {}, snapshots: [], hidden: {}, linkages: {}, uiState: { activeTab: 'snapshots', ungroupedCol: false, scrollPositions: {}, enablePresetOpLog: true } };
    }
    const s = ctx.extensionSettings[MODULE_NAME];
    if (!s.hidden)
        s.hidden = {};
    if (!s.linkages)
        s.linkages = {};
    if (!s.uiState)
        s.uiState = { activeTab: 'snapshots', ungroupedCol: false, scrollPositions: {}, enablePresetOpLog: true };
    if (s.uiState.enablePresetOpLog === undefined)
        s.uiState.enablePresetOpLog = true;
    if (!s.uiState.scrollPositions)
        s.uiState.scrollPositions = {};
    return s;
}
function saveSettings() {
    SillyTavern.getContext().saveSettingsDebounced();
}
export const UiStateManager = {
    get() {
        return getSettings().uiState;
    },
    save(changes) {
        const s = getSettings();
        if (!s.uiState)
            s.uiState = { activeTab: 'snapshots', ungroupedCol: false, scrollPositions: {} };
        Object.assign(s.uiState, changes);
        saveSettings();
    },
    saveScrollPos(tabId, scrollTop) {
        const state = this.get();
        if (!state.scrollPositions)
            state.scrollPositions = {};
        state.scrollPositions[tabId] = scrollTop;
    },
    getScrollPos(tabId) {
        const state = this.get();
        return (state.scrollPositions && state.scrollPositions[tabId]) || 0;
    }
};
export { getSettings, saveSettings };
