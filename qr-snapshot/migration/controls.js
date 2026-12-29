import { T as __xT } from "../../textTable.js?v=1.2.0";
import { h } from "../dom.js?v=1.2.0";
import { UiStateManager } from "../../core/storage/settings.js?v=1.2.0";
import { syncPresetFolderSelect } from "../../core/presets/folders.js?v=1.2.0";
export function buildControls(settingsSection, filteredSourcePresets, onThresholdChange) {
    const formContainer = h('div', { style: 'padding: 8px 10px;' });
    settingsSection.body.appendChild(formContainer);
    const sourceSelect = h('select', { class: 'zero-preset-select', style: 'width:100%;' });
    syncPresetFolderSelect(sourceSelect, filteredSourcePresets, null);
    const sourceRow = h('div', { class: 'zero-migration-form-row' }, h('label', { text: __xT("B3TdxHvPyhr") }), sourceSelect);
    formContainer.appendChild(sourceRow);
    const snapSelect = h('select', { class: 'zero-preset-select', style: 'width:100%;' });
    const snapRow = h('div', { class: 'zero-migration-form-row' }, h('label', { text: __xT("-DE3D9_C3YA") }), snapSelect);
    formContainer.appendChild(snapRow);
    const nameInput = h('input', { class: 'zero-input', type: 'text', placeholder: __xT("yL3Q_aew2jao2K"), 'aria-label': __xT("yL3Q_aew2jao2K"), style: 'font-size:inherit !important;' });
    const nameRow = h('div', { class: 'zero-migration-form-row' }, h('label', { text: __xT("uNAS_SIXODb") }), nameInput);
    formContainer.appendChild(nameRow);
    let selectedThreshold = parseFloat(localStorage.getItem('zero_migration_similarity_threshold') || '0.8');
    const compareEnabled = UiStateManager.get().migrateContentCompare !== false;
    if (compareEnabled) {
        const thresholdSelect = h('select', { class: 'zero-preset-select', style: 'width:100%;' });
        const thresholdOptions = [
            { value: '1.0', text: __xT("jGGc_SbsKRwc8J_IDflcy5v7") },
            { value: '0.9', text: __xT("p2BDlhAsE10MhARsDMOCT2") },
            { value: '0.8', text: __xT("RQrwhRn7gx0bJW_Q") },
            { value: '0.7', text: __xT("SOrwhRn7gx0bJW_Q") },
            { value: '0.0', text: __xT("hhYhX18G6IMSoL7M") }
        ];
        thresholdOptions.forEach(opt => {
            const optionEl = h('option', { value: opt.value, text: opt.text });
            optionEl.selected = (parseFloat(opt.value) === selectedThreshold);
            thresholdSelect.appendChild(optionEl);
        });
        thresholdSelect.addEventListener('change', () => {
            selectedThreshold = parseFloat(thresholdSelect.value);
            localStorage.setItem('zero_migration_similarity_threshold', thresholdSelect.value);
            onThresholdChange();
        });
        const thresholdRow = h('div', { class: 'zero-migration-form-row' }, h('label', { text: __xT("f3v2ylsQEQa3-W_U") }), thresholdSelect);
        formContainer.appendChild(thresholdRow);
    }
    const savedCopyPref = localStorage.getItem('zero_migration_save_copy');
    const isCopyChecked = savedCopyPref === null ? true : savedCopyPref === 'true';
    const copyCheckbox = h('input', { type: 'checkbox' });
    copyCheckbox.checked = isCopyChecked;
    const copySwitch = h('label', { class: 'zero-switch' }, copyCheckbox, h('span', { class: 'zero-slider' }));
    const copyRow = h('div', { class: 'zero-migration-form-row', style: 'margin-bottom: 8px;' }, h('label', { text: __xT("M_XQyCFI0LF-oV_w"), style: 'width: 110px;' }), h('div', { style: 'display:flex; align-items:center; gap:6px; flex:1;' }, copySwitch, h('span', { text: __xT("rQNF2fy08SYR4oDbFYh6DfoIXnaHcm0l-s6UuDkTLD3"), style: 'font-size: 11px; color: var(--SmartThemeEmColor);' })));
    formContainer.appendChild(copyRow);
    const savedKeepParamsPref = localStorage.getItem('zero_migration_keep_historical_params');
    const isKeepParamsChecked = savedKeepParamsPref === null ? true : savedKeepParamsPref === 'true';
    const keepParamsCheckbox = h('input', { type: 'checkbox' });
    keepParamsCheckbox.checked = isKeepParamsChecked;
    const keepParamsSwitch = h('label', { class: 'zero-switch' }, keepParamsCheckbox, h('span', { class: 'zero-slider' }));
    keepParamsCheckbox.addEventListener('change', () => {
        localStorage.setItem('zero_migration_keep_historical_params', keepParamsCheckbox.checked.toString());
    });
    const decouple = UiStateManager.get().decoupleJailbreak === true;
    const paramsRow = h('div', { class: 'zero-migration-form-row', style: `margin-bottom: 8px; display: ${decouple ? 'none' : 'flex'};` }, h('label', { text: __xT("cb_tq5fd84mRju7a_HbNdz"), style: 'width: 110px;' }), h('div', { style: 'display:flex; align-items:center; gap:6px; flex:1;' }, keepParamsSwitch, h('span', { text: __xT("4QRzey86xWhQRrDpxjccCuCRoieAWOBoWImX8fgYvvA"), style: 'font-size: 11px; color: var(--SmartThemeEmColor);' })));
    formContainer.appendChild(paramsRow);
    return { sourceSelect, snapSelect, nameInput, nameRow, copyRow, copyCheckbox,
        keepParamsCheckbox, paramsRow, get threshold() { return selectedThreshold; } };
}
