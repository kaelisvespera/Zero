import { T as __xT } from "../textTable.js?v=1.1.14";
import { popupChoices } from "./migration-picker.js?v=1.1.14";
import { rememberPreset } from "./baseline.js?v=1.1.14";
import { WindowManager } from "./window.js?v=1.1.14";
import { overlayParent } from "./layers.js?v=1.1.14";
import { mountFindReplace } from "./find-replace.js?v=1.1.14";
import { getPresetRegexScripts, escapeHtml, syncBoundRegexOnPromptToggle, showVariableRenameModal, showCollectModal, showBindRegexModal } from "./utils.js?v=1.1.14";
import { Checker } from "./checker.js?v=1.1.14";
import { readView } from "./migration.js?v=1.1.14";
import { commitView } from "./pc-work.js?v=1.1.14";
import { GroupManager, StitchOrigins } from "../qr-snapshot/state.js?v=1.1.14";
function compactEditor(editor, preset, prompt, presetName) {
    const get = id => editor.querySelector('#' + id);
    const el = (tag, cls, label) => {
        const node = document.createElement(tag);
        if (cls)
            node.className = cls;
        if (label)
            node.textContent = label;
        return node;
    };
    const field = (label, input) => {
        const item = el('div', 'qe-field');
        const title = el('label', '', label);
        title.htmlFor = input.id;
        item.append(title, input);
        return item;
    };
    editor.classList.add('qe-compact');
    const header = get('zero-quick-editor-header'), name = get('edit-prompt-name'), group = get('edit-prompt-group');
    const close = el('button', '', __xT("Qn3"));
    close.type = 'button';
    close.id = 'close-quick-editor';
    close.setAttribute('aria-label', __xT("rRFqj0"));
    const body = el('div', 'qe-body'), dock = editor.querySelector('.zero-find-dock');
    const roles = get('edit-prompt-role'), position = get('edit-prompt-position'), depth = get('edit-prompt-depth');
    const params = get('editor-params-container'), toggle = get('toggle-editor-params');
    const state = editor.querySelector('.pc-edit-state');
    const phrases = get('quick-phrases-section'), vars = get('editor-vars-section');
    const actions = el('div', 'qe-tools'), grid = el('div', 'qe-grid');
    const save = get('save-quick-edit'), fav = get('fav-quick-edit'), binding = get('edit-prompt-bind-regex-btn');
    const textarea = get('quick-edit-content');
    const cancel = el('button', '', __xT("kFmLF0")), footer = el('footer', 'qe-footer');
    cancel.type = 'button';
    cancel.onclick = () => close.click();
    save.textContent = __xT("66cm9K");
    save.title = __xT("VHst3FTu5B5oTK");
    footer.append(cancel, fav, save);
    body.append(field(__xT("-uyl-0"), name));
    header.replaceChildren(el('h2', '', __xT("hS6r2eHyF9x")), close);
    const content = el('label', 'qe-content-label', __xT("BSM2h0"));
    content.htmlFor = textarea.id;
    textarea.rows = 6;
    dock.prepend(content);
    body.append(dock, grid, actions);
    for (const [control, labels] of [[roles, [__xT("8boWtz"), __xT("E3SKpz"), __xT("CuWrpz")]], [position, [__xT("83vU9K"), __xT("6AqU9K")]]]) {
        Array.from(control.options).forEach((o, i) => { o.textContent = labels[i] || o.textContent; });
    }
    const regex = el('select');
    regex.id = 'qe-binding';
    const scripts = getPresetRegexScripts(preset);
    const initial = Array.isArray(prompt.bound_regex_ids) ? prompt.bound_regex_ids.slice() : [];
    let selected = initial.slice();
    function paint() {
        regex.replaceChildren(new Option(__xT("Myyzjss1"), 'none'));
        scripts.forEach((s, i) => regex.add(new Option(s.scriptName || s.id || __xT("AnUllQJc9YjYv2"), String(i))));
        const index = scripts.findIndex(s => String(s.id || s.scriptName) === String(selected[0]));
        if (selected.length > 1 || selected.length && index < 0) {
            regex.add(new Option(selected.length > 1 ? __xT("IT8rZ1XUkZz") + selected.length + __xT("Wi0uhK") : __xT("nhejYItf_H6dznkY"), 'keep'));
            regex.value = 'keep';
        }
        else
            regex.value = selected.length ? String(index) : 'none';
        regex.add(new Option(__xT("7mnaVPAKjX7ntvd48s2"), 'multi'));
        binding.querySelector('span').textContent = __xT("nT7OQ8oRP3UbjMCtdxw8hK") + selected.length + ')';
    }
    function multi() {
        paint();
        return showBindRegexModal({ ...prompt, bound_regex_ids: selected }, presetName, ids => {
            selected = ids.slice();
            paint();
            regex.dispatchEvent(new Event('input', { bubbles: true }));
        }, { draft: true });
    }
    regex.onchange = () => {
        const value = regex.value;
        if (value === 'multi')
            return multi();
        if (value === 'keep')
            return;
        const script = scripts[Number(value)];
        selected = script ? [script.id || script.scriptName] : [];
        paint();
    };
    paint();
    const depthBox = get('edit-depth-container');
    depthBox.className = 'qe-field';
    depthBox.querySelector('label').textContent = __xT("JAjxlqHBbVW");
    depthBox.querySelector('label').htmlFor = depth.id;
    depth.min = '0';
    grid.append(field(__xT("A93_Iz"), roles), field(__xT("k_GT_ep5Jfj"), regex), field(__xT("JAjxlQIqN91"), position), depthBox);
    params.firstElementChild.prepend(field(__xT("w3RiUpgl1DW"), group));
    if (state) {
        const origin = state.querySelector('small');
        if (origin) {
            origin.className = 'qe-origin';
            origin.title = origin.textContent;
            body.append(origin);
        }
        actions.append(state);
    }
    for (const [trigger, text] of [[toggle, __xT("cAgT_zQ4Avz")], [get('toggle-phrases'), __xT("JaAqDYItFAr")], [get('toggle-editor-vars'), __xT("66FtTnPlMvj")]]) {
        trigger.textContent = text;
        trigger.setAttribute('role', 'button');
        trigger.tabIndex = 0;
        trigger.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            trigger.click();
        } };
        actions.append(trigger);
    }
    body.append(params, phrases, vars);
    editor.replaceChildren(header, body, footer);
    return { multi, bindings: () => selected.slice(), changed: () => JSON.stringify(initial) !== JSON.stringify(selected) };
}
export async function openQuickEditor(presetName, itemName, identifier, itemIndex) {
    rememberPreset(presetName);
    if (document.getElementById('zero-quick-editor'))
        return;
    const pm = SillyTavern.getContext().getPresetManager('openai');
    if (!pm) {
        toastr.error(__xT("1_3w8dEHriTBBjUPwDmqr64k"));
        return;
    }
    const preset = pm.getCompletionPresetByName(presetName);
    if (!preset || !Array.isArray(preset.prompts))
        return;
    let prompt = null;
    if (typeof itemIndex === 'number' && itemIndex >= 0 && itemIndex < preset.prompts.length) {
        const candidate = preset.prompts[itemIndex];
        if (candidate) {
            const candName = candidate.name || candidate.identifier;
            if (identifier && candidate.identifier === identifier) {
                prompt = candidate;
            }
            else if (!identifier && itemName && (candName === itemName || candidate.identifier === itemName)) {
                prompt = candidate;
            }
            else if (!identifier && !itemName) {
                prompt = candidate;
            }
        }
    }
    if (!prompt && identifier) {
        prompt = preset.prompts.find(p => p.identifier === identifier);
    }
    if (!prompt && itemName) {
        prompt = preset.prompts.find(p => p.identifier === itemName) ||
            preset.prompts.find(p => p.name === itemName) ||
            preset.prompts.find(p => (p.name || p.identifier) === itemName);
    }
    if (!prompt)
        return;
    let lastSelectionStart = (prompt.content || '').length;
    let lastSelectionEnd = (prompt.content || '').length;
    const isFavoritePreset = presetName.startsWith(__xT("pdc"));
    let favNoteHtml = '';
    if (isFavoritePreset) {
        favNoteHtml = `${__xT("cavPVofJD1JSv1ZOo5FJvbF9jEynkXomIUaAyJOzwY9301REn7mctv9aHkYKHTGpZwzKsYUlfIDH0R1MG4RpylJRwbphWdO1URtghDiWD1e_f8W1M8y99UdhTTOYU5G6G9A3DA4NEl6LKKFw9H_Ki6Pk-KwwiMcT0sehIQ0jN1uQncZQ0nCD82U285hJtwvhoXUyudQ_fv9Lj_Z_t4dfXL0T9dLlzuIz_RY98La--D7YVtYqEzuEQ-11bRYthTPeZmv5xy-b5ywc1IN4xuqsNqoqDBhdmFDfDpW43q0RGx_tCrZte0ArE3kYkLZyYzs0zdeM2lFtTyGpa8fnXh6NaUa0EMfYS5q7N0lfz0QU7yEtzTjg20BHloGYgU6RdNyTOo5NKN1M-qX902Hx-nGN-8XRGKmgd09nbxDx3prNDVrGmDsJPvoROTfx-FEG_NiDzueqyG49Z1JJMjRTn531SIFoQSTsLLlNobo2ogP4I60oTaczbz7fO0J1GRYZCMSfxCs56OZAsy3AlcPgVHMoGXvbaTaEwGxRpbg93vOoAlsovJyzXAgGXE2QCTvdWbq4yjH_IOMiFjdpcotYwTBfa0Hfxv9BgxHlrgtk3VDysJ1KE_JSsADXInLJcWdrvEItS8rIjWT5awQEv4-lABn4M9-XwEf1DQLB409t6RHP7pvGdfHIMjj7VhDaNXC0YMVtaC5v6y5OnIcSS5rozCrClj3AyLZMHpXROcqnvZRi4o17H2JsKew9RrMsxsf2ZrT54MpyLhsW0A9ftoVArxdfuzjfuEJd0iwMC_KzH7zzWUmNcqbzhWeuP1EKYiEKjetUxG_bgSj-JmoSd2H9PocfoM_vJcwT5pZl_iJW0Gk0oKMgnUQGI7fTH96KMPMeOdEoTyY1W8pm6WWnLx9eY1nUXk1EHOwsgcxz43A5twvB_R8R3v2YKUt6s84tT8AKTq2mSjbs4-aRu7DFrJtksYYUfTC3NKBYHuUY7bL5CBPeWGm7yuSrbbmeV7WJKZWSIaFs8b6alN1J6yXOTu4vTSvuxbPRBSwMSIHfHI1Cn48uC4fdSvZuEusxc2tJSwzfB1NssYHW4qtwhWvOGbDIhTKui10_5hYc2fIOv-WYZVHq62OrMFhtYwb9VG5vEZ-bbN83-wOwLKOmqs4m457-ywIOOKa5X_qWQECvZR2PWFjcScQDRUhjQks2Xv8YpudjPKzkAaAuFz7tfJipPMSV4mk2QK")}${escapeHtml(prompt.fav_note || '')}${__xT("xy9WOgYMvE7IPPFbJgU63s5YdEc8g6q8WzLzdpOk3teyaw6c2it5Zty_leF4EAbMFYLg5DlOgyLGtahgThah1KLrWR_EYzcLXfblNqU1dfUPVerAISgGJ9mcAFRzIswMly4qjgEO9E6KhvKSbAgFzF45")}`;
    }
    const readOnlyGroups = GroupManager.isReadOnly(presetName);
    const groups = GroupManager.get(presetName);
    const currentGroupId = groups.find(g => g.ids.includes(prompt.identifier))?.id || '';
    const groupsHtml = groups.map(g => `
        <option value="${escapeHtml(g.id)}" ${g.id === currentGroupId ? 'selected' : ''}>${escapeHtml(g.name)}</option>
    `).join('');
    const editHtml = `
        <div id="zero-quick-editor" class="zero-modal-card completion_prompt_manager_popup TH-script-editor-container regex_editor_template" style="position: fixed; background: var(--zero-bg-color, var(--SmartThemeBlurTintColor-Original, #1e1e28)); color: var(--zero-text-color, inherit); z-index: 20001; display: flex; flex-direction: column; padding: 20px;">
            <!-- Header with Title-style Name Input and Group Select Badge -->
            <div id="zero-quick-editor-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; color: var(--SmartThemeBodyColor); gap: 12px; cursor: default;">
                <div style="display: flex; align-items: center; gap: 12px; flex: 1; min-width: 0;">
                    <!-- Editable Name Title -->
                    <input type="text" id="edit-prompt-name" class="interactable" style="font-weight: bold; font-size: 16px; background: transparent; border: none; border-bottom: 1px dashed var(--SmartThemeBorderColor); color: var(--SmartThemeBodyColor); padding: 4px; outline: none; width: 55%; max-width: 280px; text-overflow: ellipsis;" value="${escapeHtml(prompt.name || '')}${__xT("4V13nE4R7aUPpjosZxq-GDIYM8faAnbtNx2wR1JxLOz1w-7RaGebrDUvhPKUU3qczQqIzzgiOyiAUuZYlKadTdWr_T8_f2Za8V0fs9JvMmUVbfQePx4bp3FIKs_MMiVkQ-V7zVwSoTC4prZs7q1mdhcwU4TinyOzIQ4p-rOSj4324UKdAHgx4TwEiN3qr-QSPcbC6YhNHsYcaSzqqEM3PXgh-u2aEHjckm-MAQ4H-Gsc2UGauz4KDiRi72vQj68i4aT9qD_k0zwFw4GvNdDBsIwQJ5tmlhJZkqPBja4O-lX44nQdmi-hffMNitVgVAmVybFJ95FkOYU-bQUP8w0sYMlJV4vVAnvW5SkveSo__TKNbKo-XiZts9_ENJXnQsRsWJfTSCZXf6HOqH1xZf0Lj8ZDY98BNQcH_5eDLvqzkuchTj331Earx470pFw6eHDi2G1HSjlCKWUf0WPAAaFVPa_11j5TNf0bh4tlNCmBbIJJTUAFizXPfyMJz96qRc3xzDmYX-KVpWZMRYsH5v_wuJ8P1-KqHPeTCtb5fjblG3ChmoLuQKxgBGcsnOrOLpfN4P7HRL05_wB5A5K0f1F7vCjEAt-SkXVo1SunNdVGpWtxvC8d7ergptMo0Ii3dXXbCcaNcwax-TOUVLRLQRraDhud9AOzKy49pbLOhe2VGWxoFSEh9C36fpgKqKN-umaoj14_7yxFoL6heOC6UrsUc73FOWmTt0r26vi1siIE99F8MupYGeXdj-nrZg-a0QL9wAOayaNXihzbjpfDnANy6GeI5S4NaHcodbBqM0YJtpajnr4PKGJa376A4Ri2iVDm8doM1mjolw1vZZCNpfUK6Dfl5qP1Mq9-kOPKS57-5JSaxRL9uFAv3fQdPWStPlRzHq6o_9ip286SFRfEWDn4awiAf5b_MvWkktof6xFmC7h5oCS4zwKT-r9XBY4FPwc5gBfdDiNR_sOgXY8BnFLPXt0IffybSKHxr8Jw-YP7lURYr9c-vTymyxP42yIcrxS2Z3UzqQo2hct_VaijmrnEn9ft0H1f33hOHTAgDzkVbAOapr55oIs6uaSc_HawddrEoTil5bg6j-CUZz-sJBXZnWo_WGmVT_kEVxAchLJvNoAZDuSVbkAHe56dxzLu1spi18Biftm_rjZH6BKDMAumiSOAVfHiPDcc6WDFdMb8hLgLpgM2gimT3Sgu44UoLXosRFqqrix5DAVWJs5WGGICveNUgenQqVGO8Mir1Hee2wrG9Wgz7NJLwC-o5t78Lzjk_qpAUv20vhiRJRVCb10zjew9LdSHkqI4H6YrbmcZJEchmey5HNgMFIeK1deHTijXq9BTSucRk4i3R4hjEXwLRpbXni716B1M5FIVbO8Kj2HP1d5zvwy9SfG3FFAQ10v3RD8GZLbi9NJh2_QMKQErBN0trvCF6zCEvds-Z2lTKSRk5mhpyJYpUZtM")}${readOnlyGroups ? __xT("JgUeZNcD7KttAVdCihkIAlTv-naQqHbVMKritd9piL4JFibu-n48twexOOopclaW") : ''}${__xT("bs8SD5RaZYnuMgXRXKAsCZnkO7sJ3KzlH_I6KvHsQVcXz6Y8oVj6bJj_VU6YuTBX1ZSlQm4FyPuV4ywBCbEfbn0xy7TOOu7SmALb87PIjd16hJjXv2EQPD0zRpivdu7ufMS_MOmswo-jzJYI7Md1YWzobZM8u3h-2zoDL0pZD1hDkLweR_JPYdEMqk0XXSoYwOFMG73Gzs-OKd3uvsGnLJbj3NrB85mwwLLADisgoE6IPSoSG33uh7LxIM0Wju1g8y1ZRp8mxSoYHhT3mZ2oHSvGBZtCOMRNZ12Ei_lbQIZRNgsk-F72JB3j2j1TbiEEmUbHMuk_F_2eKUvtBUDtKy_K2TbJHmL0AKKnCmQt-o4v7pzhmyLRIUjXyfuyt_Yn8zqyxvxao8a4vfJkJJvvcDqjhmnf8lysv-KcX30OqogNO7uhY8fk9wPXTQdkGjZoQF9kryPwUf2j7C6uLlXDFbu2M1atF2INAXAdiwiGgrfi-9HM6TZqz43VPuHfp2hMmc5HdUwOAwIIY4INC87lIYowMAS4bZWWS6IyYXOtTPnUNlPXvdoKPk8nczKwxKY5c3QavEFj35PJr9cvzstb6uuVJPC6R6frD__0oVRSdfoBNzasZHS-kZ4HesLxGZRMyX1XTCrM1OkhKMS1dNw9OAeYmJQKEdgxbgMWgqorHuXJa5QuKH3wk7926kO0_FFcgLPea6NnmX4YUzdCLtUgRA3aayJyXYspMbcRzdRDFSsrL4lRJjAcQsiajAiNTkzl16v00-xXyUh2Nm7k6TKV35DSNhRQCiX7Qc0DwhlC4UkbjjJ6f_z8C9OpGc-XxjGJNIFUaPvWPZH2jhlnfZcuBsjVud5A8Jr0JZblzAgZ-ohIkK8Fcuuqcuwv9mYO0PJMjUPnrWzBWPLrFk8q-LDUsC6GMTE3YjfeynvmREanFMjhaaYWzZHtE7N4X50dcnaAb9eQuBJMezBJgrCDUTjxNYnVdq2CBAAGL2piaFcWQfoQhStkb2MOoO-5Clo6AvG963s8KypV0ctUC1_85jdpHQMPSA_slqdYLKC2yvgcgsDzMERKRB3mgYzxAdYu3VMGK08TFiOX")}${groupsHtml}${__xT("3ITIyW2L2jG-dJcO_w5RArdkSCKFUu4_nk-PrVyeHleUpG6wMajWi-qluRwHGjgBugVhSMGau7CxOCRJZT0_cLW3NBASpjQbWrZMQHg0sjO7xXZ9b3WglCDkYO0IQxK4Lnj03Jt6CXMHsdk9fLV-GcM5GpAXXNByLvUenwYkZx_AzYS6btWshuZ-iDwYsNRxPNbUMoDLJeg24xwD2ki2m-rdYgofId2fEJA4VncnOIXSRJuF27HqMNbwd5w0YXDvq_xMgFekdnbAvZEh9wWw3naXyrNi6Ja7vfT_NLGpbxQdP3aBzoegp2KRtCf6NshQcDi4Wq90QASxfjru76iE4lavNQmr39Kn_9F2TxDLDA1d940aYVu5pUSjfzhsnqm029-oQxyLRensCmluEsr77DpflbbDbVVWSID7B7bN5NwUtT_lc8EpTzL4IOF8NzG5hC8lWTOdJvzQyLHhW5-JmbyGxfuT9X6A8rAyP1eOiukWD-HMqcywkSuZkCqRuYFFhu-JOp1PZcu2nbx1VQlg9XlOR2NJTLC47NLoh3u-yXMaRQAw2zKvpBH60XCUOE3UGmqjVvxNNmJFMLR_S0UWnCQthT19RyGW_62PlqaNGLrPNhTt05M7wkrmTUuf3-dFqYvZmgYWPnbaMRczv9AwwSMj4tsNCRqgoTL95UkwNYIk1L4gHJkhbwRnzYxICWOu91U4ZYeEhBdum8uJD3vP3Z7kI2q_gjR53vzFdVnowKeTRNn2CpyUJ2bCHt1uqsb8iZ1JHdhfFHV-hco7lPxiqfJRmkEDSwQ8qjwTO5ZadA_PWZeKdRgF1_Y3OFtzaqfu8TQ8yeqQmOskaITjdTjGHpLA2g6sK162rXNjJ-8GcKZ9RtvHHmJdkz8j_-LccQozb9w_neUc1IzyrFsbCzY1YgpmkrU1SuJdypTzeORJ4tIdnOqMEyrbvh3Wq8Q11V70R_SlXJo-oWralvwF9L20X0AxL98revAWYfDJLG2HClDTMu-86KuLcSGj74yLZC7MxQgbxeKJY4kEGeakCiMxkTnhJV_KYli62p8CkyxaPjGqIBbSFZkr7xWKaBhuLfgZ5LKVBIeZZvJjaBlnH-PCQu3H0rCS6aZEmzX5QAcnSL8dtxBbg2xbbZORRbgZrnTDFMYeddyvMd5IcEKOG5HQ53IbcWgFWbTHS-pM2f1jxeHu56C8jBKR_nq0bw3UsvfXdYn9jgU1_3OTxmrV6_VF3A-XaR3Oa1I4y7WDw2LWS80D0ZBS-WMsFuXMsFK6h_PyJzlOk8jqQnJVV_56EgDhzViPT-3b280Box8Kd1ZrQxV8cKTSmSjOSFHnM1lFV66MJYyOj02Rx-re5VcnfVOQmir5CxckGxiEETfKa_MjofRUwUF9__n1Mz6qkBlIYsVjkhOhlVOW5dwfzteFpq_oAoKdc7zv8QeuYe_RQpTQnQForTNmjphw03Ij3SMHlAYk62OH5tG2aRKXDzCks0jPecbwx0UvFCUT5HRPdYwb5LkN6kauwnH5fkqUss5PUUVj-rps7v4uStElv5lmgtICfITh9H7fpc2qHj_EGz6WTnAz-UU7JXwa_UVHZ4OrnKk0nErrda8Fyxb9BE3SawmxFeZn1gNh6YY03MGM0vTSFcXRaMMoROB6qQSub0HKlKfWAcrL5oMQbxXrmIt594mlk5sVb3t_A5jiuXintlyrPShgBea0brZnDpwtaC62CplX87ANw6EMOYOLKv_aYZph2TPyv_chn1yeyX6KYqHtykcN9MaHqw-1ry_xeTJGk36DcpzOG7P3mwXDRaGn8lLxM8wTiDCfuAhYxQE4ys-eUvf75BnWpMBlCW3RdZwm8pjV75jRJG_FD5XsU8SXpX4x9B_4diZqa11tIwHM1oH8g42lECoxYiqlf0_9GzW95ulXWso--n048xMG5F1zJeEbb69dRYX5_-rCM2ScJUZ6f3yRGaEaHvHZmoiq4m8DFWV_F8VuKFpHxHUHHxa1NOiSI--W5LhU6Dp9ObjlPKK31Ne9c0dMpm7IyaASAO83OZyZMXgnkl7e9HjM7jDdPpNkQBgdcDEoPvshEqNYtS-BKfcZqadbEjO1JovV7pZz6tVLEv8-iTXI37AZ_FAHeVy3CfFyeB0bg-BZd4V7HjweJabjFUn-dyUY3TLOFHCJyxTwsnZr6S_cQ4ZlSrk9FRtBtibc4dB8-QQlGz9mfIsGj9VmUSENFiBVoQu1jVAVATzcDjGFBiMXHquhv67MA4-LNhapGIjV0IPZ08qTHPFrd5p1WCrfJZ96ofqvuOZPVklpspUA0LbF_qincgwpYGlb5E9HmES-IJ5dbrefM0TZnBTX_57-xH6JnpcuSu660BnBSZEMMbZRhHAcLERos_e8h-Cb7IT_14WbCROu2Zs1UZTvGkVkMjB23Ta99s5uPuZWEWzqey1nFhqNtbxNLgrsRlCaUo_RWi4aIJ9smyvNYb2PGyFBiJFz1vfuJPWqnrW_xBU_6z0-OAjr1SNs0rDSlLxM2kR-qqLWwMXL0oFqpfur2toVvXGOMMnczaifKPrJhzb5BlGwL1uZsBITJuzv4l4LLUtmxl5Hj8ALPBUKZSfBZR2nahGmXjBkCAG6xMBv_16gy5v-Hx0W_WrXtT8PpjKbm0cXrrMeHtO14wsJYWgkL8r66zMfktVjYbP8U67JnqaHy_MTpCLKPcFL50z0Dd8vR9HAfqetwznpkS19toaQXKAHxyn_aMThNxSwnT2Ix_sw_mlSleM3YdOKqP0EhMuEOgDH_uzx80B8bXEAdm9-VjhiElG608sqMfbYGDCP_5G49UxU2NnbA7EIjN8NnFVMpuDs1ExYkH1DQKYNsp6OrxQT-dVk9xgFlYe7hXgl_-OcfJF1rhlNSXLycbFRGmeWuUhbu7WlZnfQtio_zfCX0ySQ5cMGDVlpFCPwS6CiddWCF1oPlSJ4DEW7QraM-hKboK2aEYIlmhgs43hy6Vf5Kdy8uwt3L5wg91LuhfiwJXP2kT7dY8DDaT-6-u_7DxqdH64YGFvA-ekNJx0U9FMjH7mnc5QbLOpzVUs4eLtI_NaJ2Ogl2fHl9dHUSapuS4XoIwekYKSn9vACuIWarO-kgA33vR0ROiUCdmJf-LwMoI8VY52_DMuEoochyNbo6MwFBttPHSihDs0T2qH5_E7TgSe_boy7Xf-QzGfty-D3MdJ-I74uq4SvBc-Gmt-YGNzNiTnGJqvtdwg_pMjsIGw-u0rF2KevOts5iQW-9rYjh9Tlr_eH5H-_fwycoJcdwTLzeviXTTVeivCIHXTMWGOLzecjWwdVuCV7FsSi-XEP4pLfkuDCyIgonL9uzjRYPkk1x3ISwd9HoGRMLvdoq2Dbv4FFggZFedL7dCc3szNZJYS3F4W4PYtX1c001Wo0emNJ46T0aVRLLOyr8qtUk0F03cy7h4J36MDSAEx_0CzF-CEmsK-1i8qeWyiYcUUnq3RICIbF_ST6fVVbw3vwood9Tby8S5Q7S9PGkyynvnf7hIl2m0ihhE9E_qojg6FpU87zRBMQBn7n6w9qPDZDl9x-qxX522qxNItu41J9IJN_QjsGG-O_x67EehZos17TYtLtdfqrzZFOci2hdTKShLtoH1PQnc8rq3_FIsgXsTD_mPNwEo4mssdR5qVlyGBran3ploXK8fbWOygwwJnyL8pmqR6rJKzTJlzT4mTEw8v_-vL2DIXlhZ04c062CQ7TnllDp4OUPBwn8Kx7f2JBBNG5JLEYlZVSEPiA4Zvf0zc-YbVN8Ci6uQ9O2LyYpb2lQwKwDxzI3SyzG0vzqlmgZg8LBweaeDHHbzulqyxV7sVFisgfxIpRyLc7Hoc8zKWUSQ2P6KR2fHEWKAN86gFJPzTnGNJiA6rZRH8uBSt6V70icHVKj_eXRL9Pjv3QKhZz7QyAbzgAvTJSNTeKsnVDjZOZTYlHYf02diLnHf3QdBHFl2A17iBSqYnxkCxKYjTnrJsju_iZmudhsbiCCojQ1rDH8G1pzAxEGhZ7ch74z0lXECy-cWfd8VJYhcBiiJawhN0OR8M7lW61ZZlYlk6BCOchxM0rtNFwbV0K31cgw3jh6DTn5aBhTkPmfUufL-rNVQbjI3U_nuAqnla7j1Ldq1VgAfD27jdhIucXR9iZmPmM4BHcX3N9wgrqCOqzqYd3f31ZDSwNPMh8yIS8uuNxAwmYqXFyZJtfD6FEeGU0hqhvSIxJTW8XoHBqOxl-7DCNjSyNUyW_8KhTFkjcWwdxviXXne_8sKkrJf6uYE9L5bln3lqfN-J-M1IQ8fZ-bs9TDe3wX6kbxPRufc6otMX5CZdaSXp-6bYWwiKR9GCiyH_J8rk7do9GBRUDC-MIJo4Pl39A-lEd-VXDrLOxJSX5xGNAKvVURwVpLCx_L53mpw2ks8bP7etAP2zppCbffNlHqIgn5pXBadDLlGOVwnAH9mG2IxWALKjezJIZWQymBApGCuWgJnYNqryb14sdFlQ2diOlL4mZrb8TmgXX16JtqEtvsHRVomyF2p7xaWf9kL57IQffZn_O0YkuaLDal435udZ6x2dsUMF8Tv0RPknyKpCgzUZag91_fSaCgmQAcnZfa-4VyespbeqQ61RVoLIZ2xu1gcM3s1o9fG1l_WpaaWr2KkWn7xByUwl3DG7ZY19U3yx0E3JLTk5bZRKouiqFgO7ByAsn3HIH5zqwXY8JK0HDuRPuTdWGo9wyLF4TKaGY9gi61c1emFRBy_EdxQYn35kjs9vc0xZFLwge15XsfHRm30b_4C8zYReT-4_sZMXlocD-PtsvFfPjoGiVtNzoJdQVk5UMWZwLjDlRb4Mt2wnULeMHGq3VassEHj8EzxqF__xyV0Que70DyMzmpISpImuUhHMHYrPk0jUcKl37sdArsrrhH3N-ip4gEsIGaCEkjb0CRHTNwiMS4z-1rF-0WxBTY0z8O5NDPzou6WtsW5QCzgtMP59nDEoNZ8OgH_o3r6ctlXGGQiNOtbZ8e9dfPKrCfko12-W5jwm4YkREZMMPoIw2NYBb6nwsE6huETtt5qBX2tqtESaAMEIcibztfYBKlOrVFkJXgh1K8HCb4LHwOpv4iJCXXoRN6ZpPxPkgKuk9esvWTrLQd0kI-wXh7HvCwjaTcdBZpbaSLKglY_O6qm4n4krW_29o0fyVFaasMqNYuI6rpQcrT0aavk2vHWIY_2hCZt6kU-3fV5de43IPqI0Uio4kt3gnYzDrfQWY1oHRO98HD6iiTWxiomvTZ3SByll8ssgEe0Xme7gdeqlqRaai4zT52xd4yjFn4LbDuih4HIPD6Z3KDUOmwo4Gq3mTZASQ-tOJ4_ygctmGdYxmhtI_ynGHwDLzdEtZnghskEoXZl0qVp8Y8i_sLoOKxQkJ_loh5z8HQ9T47_b7DUwc6BFeEGzPVik3m2avfzfLe__PYMNIHecjL4RyyXNqDAcY1MlWdbV8pv8plv0nPUljLN0b")}${prompt.role === 'system' ? 'selected' : ''}>System</option>
                            <option value="user" ${prompt.role === 'user' ? 'selected' : ''}>User</option>
                            <option value="assistant" ${prompt.role === 'assistant' ? 'selected' : ''}${__xT("wA5xnYXnSfAJyRxiiNXMyAIvy4qp2hHfD5fyhi1vhpVwmRClml8F_21aZjyF2c_oNARv3FzDU7tQKPKHo0mExjMA4j13JBKOPEpchdcjgrn9G_906zE5PSAatNz8k0O3CqadzvexfStwEgZnXVg-htlPMULlZDIfk3b-ZKpf_zRk68PojKgLlh3pWKbt3OMUfDek8sJW-RoidtCtrXxW2boafxaXmkyHuDvtbhBgnbyjmlB6X3z4FtLcQm2Tl5MPSz3quohlmgHfnTRYFN4oOJiy10uo4I7yFt_4ro3xiuAuSFNRHU1cYuG2xgqdXIIW735pBunab8cpivUg7tqHYRrcYDrUQuTa2N0cMZ_ltKK28HOS-iXYa64NcrwYgMEiaE4gnSOkHWKHI_OOA2MH69qKzZKOQfSfW4rzKcKZ01dxba11EvngZs45tHahh8oZB1YQdSx6pxeZkpIzTczpnE6dRZ9dLtXOThOcGTEJ-ylsbd6y8Ygh9sMF_QmmCa9HnA2_ZwfMnHFCIE98GDex4_0FX_7GUhPTYbq33q3kl_g0u1xSH0kQN2AxAE7WxbcWQ2tCujXTYI6S7AcHWgCNJP29MCYveu2kfvFfOtFAB2q0S9TrZJug38iulPMa4CQ5PQIToEsbIpZB1Zy6qm_Tjxxv39SKCn7oMtC7TxBdtI3EpTA3QEC5oq9WZ6LtzSlYK1ld34NTu594vJXIQ9M_Va8U_uWOY6G_oE0UzS5-yRDaQp6mETRbrmQMrHFCd_ChOR00XMMiW3scXJKnVDM0VAhPOHPkCWKE6-bFnzLs665AKKefZNCTgZc0JxoCD2nnUbxxR6VTjduXh9Zt10oTljVoSWJPHQbjsAGluNGyqZO5f-fkX_J3Lfl6QDFo2z9-zc-a8uQ8Q52u-oK6zmeBGpB9ec1is2TQzsYSCgwlJZuQ01tFxbmCs9xI2LefaMXTdOOgjuS_pC20n6AvcZnanrsCbpnQPDwTzfCEdJRzVTVAv-W7LJhkMrRsIwRb-b7QRqQEbGuf7J4Ybt7xsMbWfORAc4XcQahqHPe1sVuo_8v_W9w1en8E2pYD5Ugge2TeJVubk49EGADcY21zTSOyhc7CG6KgXiFE0XWHNW1e41mfAGoO5BPysbZPgiToplGzPGYqde94KJoztARZQC4H0QNHddngrGbXVNF4nR5cs_vdSbpPEvAVHyfPjJX6wNQ3geiRvEiaCmKoFwJLSbeqbvSErXuU3ADU3Z5Bc9t0FesVzI1F9pKGF6ASkvJbOsdiho36hc8eW9kyKNT0z4oVaDLMefB5YTSEnL4BL2CnauJpu9xm0iQ_TKnlilYj8ORmK_tCpFkC-rI3pP-Finy1AHmHRUuhSBtTtBS8uYhA1mVxgwwwpqeTqbbb3NHpsdm5QkmxbR_H70ZeXCG7Onp1WhcMQOTjR2QvguppmaNPUU2Gs-ANaaTgb0Tsw0wLiJPEzjrssXp93Rj16cg-e7A55QnubEv-dGX_Rji2PFtPwIxSJ_35NXKIcz5Q_OHNKa1ttF1vVvrX8LhVqzMAe5Yd2EDM4LPoIfnF2OtxWWtEmMnLWwiMZp20_HlR8q7FvhwsBo5tp5i5bNRJzMY8")}${prompt.injection_position === 0 ? 'selected' : ''}${__xT("t_clUKY9kZNVhD2Uc5-6saT9-gZLgihWbdd2ApEBZv1-S3-EMO-R0M2L8qGeFQqbon0l2Rfgk02htabdg0n_GoK67YPHA1U9LeeJPM9mZPRBFGP00hW2S2D6UNNghDMHx4qRJbUjt4mOconBkndUrWgbIGZVDisSLWoXjq3NLWWaX_g9k5WBleGa-Ur")}${prompt.injection_position === 1 ? 'selected' : ''}${__xT("6Kzv9TMZWMXXLRlxJzd2CO2PeWAlxlJS2Z5uMrUYwn-zBgF8u5wi0w7xV_kQ3N4jHdgx4EUx1XsWUL0VxBwAprtt60w14I8f96Eueu9UBnNt2BQfS9VBa1fOq22K5Hed7IFvsV9kE5BV5zSdOpGL750yM06yRAk5eBrmPCFZeIBhZSLDaeBdxrU-MgL7oJOGlHkGTiw1y1sOdlEoKVtzoP6gdlRPB3U-lXAyIKW_jQXaIs_Y3Eb8w6yNvcSIFoo_Deh5JFAvOjoLIhrUPdlrOVBcYf-FOAgqYDB-xpiYuV3NMwcEqVrDMJd6jYyBVr8nNORYBOpwu-p4P_lI7cUIEVzBCGTg0rsjHX0lnyObEgmZspjLFHldKPrHGAWqqtQVnhCNAOHmtm8988Ers03bi7X3fqqtMPvk8SKgfMjl9vvw8RnXkzfPM5K4-ptrHsibLvGUYdTMRhnk4N3HegfOnxshBlpyDX12VSaHR9Mjl2E0EWuxe2nsmFVIXzA8o982aJwkjIxjdAVbRkluJsgxmjxg_CQtjnsSx_mNlypObKcSPpsC")}${prompt.injection_position === 1 ? 'flex' : 'none'}${__xT("jhP0mrtRvpYC6CTPdKKeWFKcSwZV9tNSaMmlTPQjC7fqzEw9El8n1C0pKxe9e1unb1ztio4H2SRw6ViVOuZFyYeEiucI81p6L5TzQ__GtraRrl1rfrcbqt8dm8vyUpiWSHVvqyPNuybCFa-j_A98AblfPpltrYzRhkKMNdSaOnHb3k4wvecJnJ8aXPN86pzejT8vdfxj_8rmioVHOTlw_ZpflpU9WyXMMgjUWPtzJJwZe3w5A58S6A07tKJvfzn2sZJdbc1eOi_PXpA1ep8OUQevDmmcIxZpt3Zw78WAcAfaTyj7F3XnqweTqEz948xbGPQrCaQ1ZdP79_ajldgBKmB2ZQfUl_PLHkEaqeZxRrDiInrkyp8X7KcqHVT4-qrylkVFPVvhilF1wfByhSn8a1_jlZq7IeT5JHWCesZXl3t0EW6TfaEUWNgVJhx080l1g3eGTIcx0WSnRYNB4GT8nol_DvJZQ0kjBdPRiwX6_gRAXS-U__D6k2EdM-cQBex1LihGUOS6A1nzG2YV613Gmx8I-WiooHPfmlgf20ElkFbmF2_CTQpRXCasOzhCSOjxa4wVsmedEecAYISThQLpUrw-7zj38yoUWeh1ThNzMypPjCg1uRtvj5iQlUKXk7XvrPIZjfw3S0X5LHcCCIaw0DWVTZTLfDy_DosuK2lTUoR8fKn7aTZPpEbiNIYnGOCtaQtn2kXH0IUdXGGf3a26voUtZvW3Yz2LfBc216uNj0uVkLORf1AOXSzdqNbfmI_o2yXDxP4Yms88cW-mQFxuPN6WAv-dJovGHzaCyOBOro3GFiBvLW367P2Dsmkr5aAeUXhXFvHGHPmbUbcz2yCoFm9Fg_T0FnRormCqz0aZHb-nXOTtsycxNLtakkDKlKGrH9nXkAWn9hYTfuIE-Rs9ZCuxHOP2yIIoL4ezvdV-kpJS4LBPUuyyQIWdf6cG9xQg9m1WZshA-xQQsIuDiamw9Cakv0DXUjUPaXT342")}${prompt.injection_depth ?? 4}">
                    </div>
                    <!-- Injection Order -->
                    <div id="edit-order-container" style="width: 80px; display: ${prompt.injection_position === 1 ? 'flex' : 'none'}${__xT("jhP0mrtRvpYC6CTPdKKeWFKcSwZV9tNSaMmlTPQjC7fqzEw9El8n1C0pKxe9e1unb1ztio4H2SRw6ViVOuZFyYeEiucI81p6L5TzQ__GtraRrl1rfrcbqt8dm8vyUpiWSHVvqyPNuybCFa-j_A98AblfPpltrYzRhkKMNdSaOnHb3k4wvecJnJ8aXPN86pzejT8vdfxj_8rmioVHOTlw_ZpflpU9WyXMMgjUWPtzJJwZe3w5A58S6A07tKJvfzn2sZJdbc1eOi_PXpA1ep8OUQevDmmcIxZpt3Zw7ulOu3faTyj7F3XnqweTqEz948xbGPQrCaQ1ZdP79_ajldgBKmB2ZQfUl_PLHkEaqeZxRrDiInrkyp8X7KcqHVT4-qrylkVFPVvhilF1wfByhSn8a1_jlZq7IeT5JHWCesZXl3t0EW6TfaEUWNgVJhx080l1g3eGTIcx0WSnRYNB4GT8nol_DvJZQ0kjBdPRiwH6KXRKXbaUipD6k2EdM-cQBex1LihGUOS6A1nzG2YV613Gmx8I-WiooHPfmlgf20ElkFbmF2_CTQpRXCasOzhCSOjxa4wVsmedEecAYISThQLpUrw-7zj38yoUWeh1ThNzMypPjCg1uRtvj5iQlUKXk7XvrPIZjfw3S0X5LHcCCIaw0DWVTZTLfDy_DosuK2lTUoR8fKn7aTZPpEbiNIYnGOCtaQtn2kXH0IUdXGGf3a26voUtZvW3Yz2LfBc216uNj0uVkLORf1AOXSzdqNbfmI_o2yXDxP4Yms88cW-mQFxuPN6WAv-dJovGHzaCyOBOro3GFiBvLW367P2Dsmkr5aAeUXhXFvHGHPmbUbcz2yCoFm9Fg_T0FnRormCqz0aZHb-nXOTtsycxNLtakkDKlKGrH9nXkAWn9hYTfuIE-Rs9ZCuxHOP2yIIoL4ezvdV-kpJS4LBPUuyyQIWdf6cG9xQg9m1WZshA-xQQsIuDiamw9Cakv0DXUjUPaXT342")}${prompt.injection_order ?? 100}">
                    </div>
                    <!-- Forbid Overrides -->
                    <div style="display: flex; align-items: center; gap: 8px; margin-top: 18px; padding-bottom: 2px;">
                        <input type="checkbox" id="edit-prompt-forbid-overrides" class="interactable" ${prompt.forbid_overrides ? 'checked' : ''}${__xT("8Qb-9D0dGd_QUAX1D_o69ia6BILuP0g__D5Vwn3eRK-Y4P-665eXwJ-ph698-um5nBEQtvOd7r1v7YKkQDBTRPtHigNMAqsHkn163fkbOGj1fRzjgkAKA_BQFIfjEhNVhpPVQROkwM9EuJQ2d50gGiirBtHVhW8vDfrYy2Yaxy73XLFacgA92TukzJaCAHZCwuFGyLIi06PPHiloVCReYOwDi0qJKX80dx6RgFNtMpbYnzGlqYxsqau8YxMQNzyFjotritznZRmQxvJbkFQkiLI501FkTp4UHEKkVpGIxvBGUinO8MfnDHFV4U5Rj6t0abvzzU3r9KbCYGVLYxyL5SexiqJTuwEIYJP1_RGymPRXfZbQ4ivZAvum2pHV3nvF9J9ERsoZ2xNHfffpW2j5zc57xc3L74qMkk7E1yvcXHEgGbKG1HErHUGYhqSK8HsCpSbrX4bHpIdBJlR7tyBoW2_QNSQgybQ-svGmsIRvkYbEB6fpV2fm8C88cfSN7zlUQbTIGAPprd_sEjauqBFnUVOwk_Qux2v3Yt9kNSORXaKoA_77pDCWp8W36ah62dz1mYxrqk1rwLI8yZkiWSuDc_HwemSvoIRlsxKoZiNpGzPsGR_cIlzjO4u4nxWYv2bFwA2_Qly-E1FfPiHcu-m6YAPozQzravfOrQB9islz")}${favNoteHtml}${__xT("cTvhmexx2Kal8zRJ5lTvu8PLgRr_BmtU8E8mxzBJhXR-hCvePJcT4xAMlWKuRafF7stunt5Bqn-uqj6YdFPvWjN3pSL6y6wnLfMN1TFwHORq2LuYR6OD4NVeCxBh7Ugya0LMzYnFlLC71uZyFXH0zDB9va3hm3B5S58_amwYDEw9D_yClp0Sgoxi0a3hVTTDQba12MrZGBmOeU6AR2kA1VUAQF6VtsN0XxE96xohHmftY8L8M507Q7sqHNcZg-_6HlkIPBjU3prcy_xIXlJocVRS3RGP4Y3COQCGSrFXJRhtyD9EhmLlmGJIoqmfPsz0rWo_DGOS80Sjmkbt6vKg3MBz0Il_oaofxTYJUN6DHBgaXHHzP1hS6-213Z8uwkYVWenEwQws4q39IXdBfBKo7lenq6oV_2oELSlaHE1Z46AjVqIxOmALZ6upplCENXN7TJiQApsXaBcTWGjdd-42nUR0H-l6-F5_t01sH5fAN7GaeQ3m9yQnBm4emL0OkqHWZG8TcZwJPNe0ZBq5nRFI95J0CAl4_1_RvceFu4iMOn-DC3LrDdNH6qPBNGvBElp2-WseJxkCXFRFozZbVsbvO6XnMRmxTh8jg576ASTEDPXGUIOpTs2mFVBHKgHDo8IlVKWJXBpGZNR2corPKiSZWjPG4cI3IyrcDJV4VkL8qsrJa53hFUTYZgVHWMZuVFnSk30QDqV1ynTgZ2JD6Xe2JEnhRpn868hInvOkerNRQXFEs04ZAHaVnWI5Y6xJ4wCfz0JUWOQLZbuGNMPFK1oBtMkOQTM_SAWwX6BeKQLa9I04zta4T_9Eeppwigcgzu0oxLz6nqYoXkg2l2SKOX5zcINsmJ7IqBjXeMHDu_HjlVAbTyLCVHUrwhTZiZJjbE8ECah8zLM7nPJ_XoJh47aP_KjttIKq54f3yjRaHRv58Ia3d9oBZT4EnZoztf-V0c4pzGklECeuciUge7YESlix1AAjmOcBnm-fYJ6QuqcVbUt89YGfPtsevQnaKXAbcD5yQpxvgNJUW5ZFBGVE5_gA1XrYITXpmXpKGlO1tWy6oF0nGUsMGi9MHfjE_Zh-dic6MwFG1enIcS_qizTkj88WaxK-GNGYgYENU3OPZVknhniAxTw8yWThiRRmIT2aYxW_4ir8F-oafhw1OBymT27mRiDY5wqIP3DElpVsz2v3l1fApCv-c8XnQI0DbxhD19ybr1ycF_POmRLWoyOuU8B27YWs4E30QlLxRfv9s4Ngkiuwk8QbBGqrqfIKvCBYCpeaLbKGG_lauVoLEnUZTBLvLBviQegGvPz2qVIj4X_yECoDUxFI2v6oOfPTzmll9TfVnzzF_fk4KQANWCo_dmY4oC4nvHv9Z7b7zaZOV-gnI37-29ou1P4GG9f1yC2EHhq9xORz_H7rx1jNjKRed2WZvaR2kXk9S5Id3KKBkZsuBicMZi3j3kClSoeKwlW3EmWNCThlH2XpF7Lg3xqlj5K0KnalIqsWa-8TTF2sG9g3VH9FL4XelYAx2hzVeXIWOTjYnTyLdHKtaQIIAMUDbCHNFAT6kIKfT-5QuWfH-bFHWIeHAZElocGiKSj3D9I1u7Z8aip8yRkgW_D6Bp8nD4H5kkT3Q0_ZzjyMPd6GcQnZJWEWC0g9EjwYRdhieeBOhCn4hTJsRSgNQDDNkh913cALvevaI4nZ23r2VkRR1H1WMJ5KESQ2J7H6GzjtFgXYh2hTddnYFdgeF1C0Wyh7idXS0dLuGiZaS8z-6EVoX_s8IeLUS7gt3AVVEWbtXawj7XVo-WmiWRoRvStz10U6JuGf7u3CbjCXFPFLaBBhdgYZyb3NlCPgPWUJZCQiro34qcpfrIBe3b3J8paDP5SQob6zJjxXgZci7Ng9kCCzIo_8izxCHK6a8TYBeaozHiq2nNn19oR_1zI-_mGP_UM33g6SkoN27YV5ThaLFdiMAI6pg8a7RpkV3VV4vVuy-qMTt7OyVePdex58jA-lLDvctxq9uq9l1LKXFH9bdSb3NAhaDG7QsiYwCLqa7thCtUAcznzFyWmm3EZ28AsnpnxpiMzqV4DwU167qWNWqW-bOcvXVGHnWbipq0VZUMxdi4W5w6uBBqlj5lVALoqQW7DPmy4D1ebgQyzYBu6eO1jF6I2yyRJQxeJm0Ghs-jaVMZ7jtgImSVx")}${Array.isArray(prompt.bound_regex_ids) ? prompt.bound_regex_ids.length : 0})</span>
                        </button>
                    </div>
                </div>
            </div>

            <!-- Content Area (Main Focus) -->
            <div style="flex: 1; display: flex; flex-direction: column; gap: 10px; overflow: hidden;">
                <div class="zero-find-dock">
                    <textarea id="quick-edit-content" class="zero-quick-textarea task_name_edit" data-for="world_entry_content_zero" spellcheck="false" autocomplete="off" style="flex: 1; background: var(--SmartThemeChatTintColor, rgba(255,255,255,0.05)); border: 1px solid var(--SmartThemeBorderColor); color: var(--SmartThemeBodyColor); padding: 20px; border-radius: 12px; font-family: 'Consolas', 'Monaco', monospace; font-size: 15px; resize: none; outline: none; line-height: 1.6; box-shadow: none;">${escapeHtml(prompt.content)}${__xT("fNnnE44EB3vR1lDkq_1HX_-X48lE3oDSoMPP_nKHTULOPHXpDsmDSYjSG0jTohQDqdZQFL6SpCYbY4RHyKsU4M0bDiNNYMPyhPITkRfHZWzRizWHIROOp6Ri9gggEq8QlM8Umie4nKacqQTFyhHZ1azUO2lXV6ccTHAfNEvccipRsYn5upKkSQ1yl3OGrCJ0gxf34LNsZy6AvdwF-pGe7uVjAGfN4ci8xJVlFsSuF6Vyu8hInBdkSqXoEnctuSE90cguqi0UVAdpdLeYGAq7uVS94fy3v3J-TYTdPT05_FzH2pDsZAxotPnoZJdCKcmr4l1ZZsv4LigJvnnkT5wyKhk3ScEUHOfWSnpoQqvecXoX5qrJQgIUd71i0vLY81weICuN7KswHdRNkK6mgpUOafMHn3BH3Wp7B8CGB7gAZsJYPHeo2vBz6QiF7obI3H6yKhF4WYQLLN4XHbcBlkK5ZUNOUuRk04rshF4eZRGjZtzomFB5H2YnBMvVMAfbFzC9wRufYJqD9vnNQXI0pwYYzB9RL2N5oq8hyzfu1FvTb4DrplI87Q0pSl3PndWLgMLNQehrxtfMJQQAdaQ9OEw7P2mJ63h83SxWrEK95UkdAYLRFwXfMQIRxaC5kt50NQ5qAduYzvZyYotOYEC5CNx5TNGNqse6oVKSKz4k0jkTuQKQc6Gl95EmhaaV6rsuOU5MWTLqfCgzfCesNubW4Rj4PrY0HT9IyDGrQfqx22_YgBS_bZhZBRYAEy4dGil4mfFGocH5bjCd-Gwqolgssl19abHQf8D36qMCa1DtdXVvQupwyqw8qhAYIhryXJafiUM_P2m4ZvtNJlNwGf-rDxNb1XmFQOnD0jZP-W9tvIBzpBuze68Ny-mhckqbw8ZIdQcz9oLG1CVbk9kQdS4EFzJtpw6okJDxBkEPxsqWDpluResZnf7Ptz1Mxjw477rvHpvUNg5RbfrWQ7bgruI13v2Tgg-RBR9WWUdaAPsY05swaTILLCfFLJ0BHUAI17xt_ihCAfQxU7Ak6D3ENIRLDoaFWjrioz9L1HURcSYesDwrjWLZ7Q4QOcHtNxqqnC-8W7__7q79zfVRfolaVZke8kvTfwCS6neaZwV4sley0cpBEQECih3bifSb_frWiIjD4xohZJWNo5yANJM7UZ_F17fUwZw-AAPqTBoPPopUaHlS1UzDGygYEUqScjYkAgJ2U4B1aO6zpRT892ZfP5_pxQtjslt0BCngYPilblYfdsbqoRUfwGusjWDIMPqlkJ0SeEu4M_G8DKCKnwYoOcp_QJa3cB5d7g9k1HvJT0GosNEAO7vhVzsd21Fjro1endiHDjEBTpCcJC0e8jvLIcBEqf9so9PEjj7vu9GeHH2Y_7xCUl6JtLWsk1FvEgMgMjOYo_YliZXsnMCjgTFRG7TJVT0GSPViIvj_PlH7QfA9QCUQSXGSeT_bwLP6S9UmwEdGvNMfcz4jSl97pxxDs0JoD4s6mbqDg49_2AoLBh33AMJT0oG1J5OWtt6m2Yd5-ZUOKC5n2-xZgef8ikB3zuYBAqqqjF3fO3EOdx3EYc6ShswcQIhPEVXWMoGoKA91c7sB_zDaM8QtK5N-5O2bOtvGozNLmBqzcrkmab0P77eRbqUiWC9ecsw8iX5CZqVZ6TtOMmcsvJ0QvwKQdu0aa9dZeuaTLMbZlcrJKROVtZRMPtaROLB2NnIpaDiVEtPVHNbojOdE46efrhi6Q6xbMzwj8oL4VqB1RV5fEHCUVbEaQcd8QH9vWQhwyDP5OSRkCiCHV133vvI0xUV4GFEnayzqtwUVUCF-ICUPq2GUA83XrFYwtmBcqBKOMprP203j9b__be6iBWFoVXipv4rWRCNTaomBnf2bP5_cBf66rncACebKFve-T1hTbphrmRn2MdjWSS-L-kl5W7gviKiz_Wux6ga-hMPfsbbCumawRU1jt4k-vzGBqvhNZaJj0N4uXBx51sqaD9SVTNs0yF3g4eL0BDbzi3Bl2WkLWukv_p5ocGShTIGXSwanjHnFWiIZf7RMg0VWaMOJ1vYyif1vORVmkcDz4dRdoc_6igPU7uwVhZ-6a9NA43AAoROl-z-2B80eHsR5W2a81ypnGmflAWB9ZsedTXxSUpuCEUczJ9ckjseVFVeI3omo2JUxMH4d35cdB75wweFpaKbNRGKLYl0Q9o5xl_4XJvSxzMmUwQvOJrzR0Z8jXC4nicyr9FXqqUrpE9fX-gy21TW61uvv4oAMEWLgSbNi-uYk4WxGskQUXDt72I_unO4gNSwqFVuWMmEPiDPwi_vGrZZ7_2VOMlX3MXuDD_ZnAlXgnSzqw9ygMdynDVLIe2NYa-njjmv9IdPOQy7CLeSsQxydazudglQXreNbi7T13jh2WlRiCSv0XJk35SbZtT3th2JCWRNB6eZDIA4jfXKakKDERgDWgjGPu4kZStnQnlkq8OAXUWwNNEAcZCbwXwE5xBAyUfMB3xaUWQBRURU5jDJ_az5pr1iT6AVCsY_ektvPu73uhQQMQ3gwt10fGymZXEevjodoSfHh8RUriQ8Zwax7RuUqdmzQ0oYmpL2LLR1voMbPHVvpFr1yqyJFfIWx3EV_7zLLd6w5rt5ShSKR9D6Q_ej1Bt-6MUIUi11Hq9EophL-6pMAHVeBG22OUx4RN7x4caS_-3eOVkLxmU0sxbTWO_D8OZMNKMph6pE6t5ySzTVNLRtM1nQ4Pjyp3uYbVJi8Jzmcz--13eGKy-aIihaBLFn_5b2jO04Y0jEbefFl0hMIINcSjilzEfqn-RxuDXdZoiUxtR5Pz8MiPQX3UbQlLpThRidFN7jyaH1iqL6cx86EgIf2CCRaE8ibnZr6ztA_CfcdOwUV0OritHPHFGqOxDSgD3QTzNBqjMHaiRJyamRLadsU7ZlhKLrK1Qux9rfZe9jDaPR2T5Zi6sRFWKHrkzRqwxNX6rM_28n6Fi0e0KLWdswkKPmtsgUwf22avdqLkUqc_BSmywUpWNCd0opLRp9MCbjezIkoYk0oYPRmD7HRjmqbH8WPKObfgMRGAiERFe1k1oksmTABdZ_P30O_bj-7nD856Ju8Rg2wjC82fUemQTDjbr4VETGG3E6BB4zpPFK9uU3kCUmAMfV9oyTLwB0bQzyaa4AEjWBnhfHonuJcd9A0rrICitXT-9_xKXg2Om6pLOBGPLD16U9KXeUe1ugVtfPhq76Iq7NuzJyAuCkwrNpwbLfh-wRIdb6TqhondvKE0jtiyfCR0rGH3mJDJb-XMjqYY_4EPM1HdVuDcEgoEBK62FMQP667q8KXJifxHMA7a7oqSadOXqbc4Du_vEizcNaYS0SzT2OiqyV2LQh6726GZkjP6E_ngxLBt1rzYEqRf7f9joDPMCTb90uc4THdZrv_ss_cotzs3EUaUe_Wlzzd-V_QQq9jB8Lk5CCD6x9VdLmtAZakEc9ozznZPF1GsjDrG5CxaHS1Ne-xxqUT7VSleyYpOzHTtX-SThrOt4pm2hhocKEJ8uK3NwhI4fFu_bT_Ajo_mWE9sLgCC5UjYkpb27VTkgtRT-AAdiHqJNTRXUdCauvnKQ5RMwYUGNHkfIwCOI6eD6H1gB1JprPuYlJuuxylZoxl8LkXWQAmPPcrmEcZMEwFMnXnq3bb0ZVucXsvYIxAQjH8VAOMMI52AMe4jb_Jiw_JEHuPzcnscxwKThz0eIAYqM7eQzUIPYfHHJojtxASJFanLbu58S_TmxY9svSnRevcUzx6z-xis3JrLrnhruVO6vudaHBqEjR5szEylCFWgDqRzz8FiiZ6QUkAQX94T4ouos-AeQ4WyzesabtkWRP4kLXf71kMipoD9elM05gBQR75EtXcgrbqdu4U3x86Gl5ePCnsCnVfN8AnfGnNiF_mzP8G_waVHi6GpnrXTFrKajC22QQyfIJI-XSX7_i9qZP_LA4YDgyAmjARZPqTjK8g5lJkXdxIciVsYQb9K500IN9gCaOHfevLmLQqsaJRu93POnZga_BfIhuWlxesRl0uYRBrPOOJ2vvTg9Dgkgg8_vTIaUGjnwjcVgxLI8pezNos74I26hBS9p4Quy3nPHqTLVX5gzyCCak-nSpzHWCxrQ20XBGmsAwN8rFYUwwNPY0wG0JvyDA77WX3Y4pS_CmAWO3Obrc3dasmKIiaeUFxruEgVXTwo5BvqZFelMZNvvAl3OXdWvWKfKqxp9imNUg9citce3f5JLVxKWnn9tu6Hj5ZX77-yg_CG9dcyW6ayGulC_Sr5uwSsieSXTduVNh3hfDEQtXWYIYTBizeHTbrfaRUzbIX8a7UkcB74rA7UQvah7qbwxF09w5BHSXnFV2h1fs6BSiQzpjJzfP1Qr8xx98MAfix1kMFbObesemnxYkyySIi6DMXrw4lnkYCTogEWlTFgt12G-sRiT0EyGCpCDDduVVtqkFw03hcRonH26w_oMYcY7jgb0iHkEAJGlBgE0irfzXVsVD_kYTlTuGCK4Ha__3GKePFi8fsPl8-YjpCswydH8iX3d6pYcZ0d1CZ0LUjrwSIR8NJUVI83qAQ30KRbRc84nturG9tS5Xc0yghDlQY58ri3WWM_jXHuEiJ5y75G1GV4iFnWAD3cEXDQX9qX7LIXv6TTQqQfbTUpuusJ2_HBJw-pu0sRFDC4v6-WRxRaMK4mQZzpLMT344XJ2OM1pInT2IBNEC3cImfWF9K6L-c9VTQdw5iQTmbHwPcXgWsiHsUEeaiZsekp4LOakzJP7ek6f6mpc84kwWcAKgG5r4Wdq5-6A_o4A4ILzS7JM9g1hRaJd3IsmojMn64YmwyQ-j2lg0X_RLrn84weQW8Z-D6HAHa-LDqi12iaFFH1x6sjCLgeorN-D73MVXOA2SMGCnk5n5ukQjYpagXx_Qn6oOxzYPuGZAfFC9V3mfGb14cqn-VogPYk2St8udU_TSyXsHsHqq3fyEdjHzt8GJ0d_u0sum-leATrr-wOj6ysIeFyKdtw4ztOIKoEXgJ3DbBYQnBRU1ZD3LhvqiIEY18CF8hB_uplV1Mk0CpaRnf41KC1wuXLFINpmDLTH0sxaboW_tgtI-T1ItOj1GW8_SxMBMRElsC3lT219KPcU-emlKqwC3XUZW5_8MAMTwFvM4VCe_48pEjtCN-3092_86xfA9x7JLnD-tipThtnxwHDbbYxCGFAlhFqckYXncb_L-xSm_pa4nC_Mh9-2h8Kg_PvJI2Y1nwCSrJUzuzcPtC-X0ZV1XKPxVikoYAb0Xj4zFl9rNKHOfYLr86a5F5EiuYHA5LvdwmjXBlv1v2VUnk4SYPPvavZPpdu_KHz1ajGY-JDTJZqaPCB0GnhxapiRn-hsXLKiK_xptesB1s-x61EoSyK5fEknS4d_9XCMQNo1x7qRnVLFowGSYmtL36-A5_EkMn4_We8f9qnLsfzmutXgTHgr6_wx7XK0SgkXu1fSKJbGclYciiRYyY8_e-R00zE9GCfSukW7-AP4NHno1yuwZ_ykXNQLP5HLqUjFBj_tGmFiCab5kZMmJ2cpPBVQl0M4kWNXLY5ZEaRxIiJ41nOkrDx7xxPLvuy_6k4UVbokQx8w9yl00PxuWtwIP51sDSzrcr2G0DujXdkCdyAubc_1AuF41e7IzAqTSspBBZnOPdSyoyrxxQBLR7V8f6kPiXUoyb2NOIqSqcVgmIR_41rM815tlLox-iqpZvnp4Uvd7f-JUF--PAaBLpaJPe-73nr2ceaHB5oMcQ4LaFv7HEVraRv-QWlukItDA6i7euj-HxJZmFS7UY1E8JtcxQ6tDr4LrzYYxRqkh5QIFGlnj0fouCGrcuAO5otD4JbMx_82Q2KNOuNv1kDwXP9ggZdMPgwzxTNEkUBVXUzMicHqs2aYkyk4S3vC0FsvZBRC8IPLRMjFufLNjvI6507HMGIHDzZf8yt_J6w_WEDTSHDF1Y9SC8lBwIc1_T87Wm1D5B2QP09CnXb3ZlncWklFeRU5JbCTqdBwyX9Izn7KXcz_GRlcVeODRKd2sx3wykxQ4bx3vxLJSh9Z5mSFLy37a5tT4k37CLAYckFIKUKpiyteyeLzgbwI4S7I0DMOjZ7sLf-sOaBx_Ir2mvNXXdrrLa8w3j-gTRlp8HmVemTWXR_NIe2FzkFoq9jeEnOE8AS1hOHbKpJKo7xbD_FISnI8fnKV2tiLwJWlhCaP-cIjFElQHeLyqsEcLlEMDNb_63N9i10keKztM8m_NI3hR4JUIkutUQ2vOhonO3eJfM2Ct5Wy54r9pALLl_nmYpQgOei1yMpvcbdQkdUo0S_5Nyx2FZx2LmDYdCv6kSbwgsC5OxNuxK-z5Aekq9xo8oPiqcYRS-yZMxx_t5vJehRdtpKvv9PKKnXVfWhGb_HWcjpeqvN2AIa17oFxzjcnSpptAah11yXncIj3zhcBwJzoRrMBfv3P1MgkfFAfMlch-lxe3IJBAlb7kTZ6-2YsakP0UFYgPuBRD8zV-0_AyJouq4UyqKjxEaSqaSsAa00ALl3hwFXn5k2-iO5YqAtFVE7EzAzfAEYvVQu1gx7cYiDH6vZX566Fpq4NmCbwGZdrhHl73rc7qRnCxzdFj6O4W1EnPtWmlJbbXeuk58bI23yMZANeBDDZE_ntTGY5T3uYMKx3mIvIry5n4r5zn1kNlPL04d0yUvqNktdBzb2W99ikYNe9tRhaez0wiAyhqz9Zf4k3hwRoLdwz-MiC_W9dUnDLKFpew7Vnm0kWLhm9I3lNNLt8K7_-60a1sNiD-cflHwgQTbMw8zcbiE341Wd85C6Tp6sS957oGgxymjnre4zefk90_xAht53CWNqDi6DnRcNxQn0pX5dMcWVlnIS88liKq2ooDm2y6euohdyyKuzo0k3QQEpZGSfJsLBDs-07ay309US9Ll3KVrlvyv_WkLGnmgXXBRZprj2BM9-LkKhMZWXDqqNQeM9SzjG0DEUJpOWFnUlWVsJf2Lusz-Hw1jQLWMMYTgDs7OJ3ljqjYMFigRBmew0EE3ZgGWxxrVMmrGNnAp16kslp3f6e-FzE4HOjLbE6hfVVePvTDBpJoWThhG45UWDuGNKfdujTJjv9L6JqLhS6K4Q-MNdZtxtJ7VO3X-zAU823OpHo-LaEkmk0rQ6pvJ_w3e2K7l-aRdAUV3eRyWvjBEaemRGjYP1qctRWgP-osrBZUQf0878OlrFvXCLws7Y2bmipP734Z8wQrpvCbspWVQkuNGGHzqI6Qj8OtH3EH4hPOpsqgNz-U5QaenXIVn6KN5fjivIeJwz16sGo4F0l-MWHGZx0F6wRTw90rNDmrP2VhYIIX3FyI5G1Ccy0Rj_5K55gV1qTs6Huziw_pTltCieI8GChA9UgBTswefm3RdLmBvbMETZdjw4XtNNqUPfPn_CvO3ZL8ALyZ52VQSohgV-fba0-4QVWRxbeqWemErEnCI6UPOP6zqyoNKgAMi0gCbrjAyQhSoxf4-SnVc6ftdhj-EQiTTNqgHUBGNa6aIhtnGw3AwoIvKjjhwYNKY7BqWq9r64WPNUzWTjzW5C8OxcMV9E1TFBm7O1wBh9rKYtSGjrcbfsUZG-zrUWlc3vdxt1Iey9ajJYxAHobF0BVOt2lsIYVvTqWTeJv53EvuvB7I1fmfGjmfWilSqk_aSpUNopcd_cAM1A2BzGU3XSDPHYGRl8z0Ufblg0UEyaauRLvafbeSLnxAb1Ak49namsWLQfQVPx2hzDwjPMX7OY6doEe5Qov3F6gq1XoFhHI4_zgjtDPJhz9qO3D2EWW9S9wHlNFnARTQSi5-1GbmfzJKrPuh4klf3RBdCqVdcfjmVTO3cchq2s0WsvW633vJfXaTfbvSJzVjtrawqjCgIXTHh20wl1JukgiyCu5WnZU48XNUxOO1mauVJrccQG-tR250ZVcE4qvVh4qAdUapDd0DgjC4A0LTvH9PmoYbKh0N8hJ8EQA-V7XBNETu9iy2-H3GuZl9YtErixhmIaqwdu9IedYL5vmxVDCbWN6B5oo3oayKFEjCzB8WghNf7L4j92xxW_181DRHauMok9oOPQn0fnUfXncfqcBIaro_ZgSSqVCGuVPHWUQLxs1tFcKgFoJd_wZTWPscUsu3XdAEkQ00WGSkCH09mLEP-bgEXwpAh2pW_cm-ybD8E-elFMNNaGkXSFEnbZM3-mNRi1SkO64uikOeSMKYdLjzpH3KUXipKh5ZOAJpEawbYdZ-aH6gw4wXYchXdrp4VC6sQLplJHpuJcyKVa4cnY8zB0r9sdn4k0oay8rdKCCPuJ-uGnpKryF8qXE9pEwxlm49Q7G1VRlmCCcN6O5o1eH8fTK_Mx3kMTfzFQStuN7cQ-joL_unrfUsvAVTIcQ-_j_rMEmrSNOApvO_4NUh1IuZQ1amdGhGNH9en-apEmvpQ767fbRDB2Vso4N8q18SYhoa3bAk4jBn_LxfkiNbcrntBUEUxdnzoD9IVBtXr9HMdmdm4PnD39yUQQjtmkziLNVfFoZwP8duhxQgF86Sm-a6YMBx-B_9aQT9VAeM_7eRN6IrYl715f9sPVmsFem71eHsEpV77FK19IF0bms2yMfGsUWtZMk67TNkXcuKQYQy8n0DuibfwxGGxpXzCl__onP2sXycvvQ5NfV3VoSLH8KUpmeQc0a4KjwZ0anCzJfrJZ6cKfnof3OCalTZ1aiBzy1V3i4ObrnZ5-v_wRTnoeBN5ZxLdt8Ca0f9nGxlpUZwaslv1Zv7I3ThlNSSrUMRli2xifL9CEWrCOPkT_zDMv-Vc0x9ILM3hx3jzUJNA6vWyyhMOWZPtYkgn4dJ7xhEpua_0iOU6xkqbnkVljn0IKVvhK5NzipKtpK4DDAZZ1i7dc1xfKKiz8GwxANQx6ZiTd4C3Jy9m1lpGV-dh9e_u3qIe3tLkmaJi3Tcb-g3iGV7hAcYa9KIgAeTn9GGzXflENsZPpUrhN7DxqqUzp2vRJBA-IMw2Y0O0hN61F0Mlp56VlFXmzQlVSjfUBICWOrozDiG_BCL8HkEwuMjCjDq5Rd4aS0_xcUWCaC51tdiYHZgJLu56sjRNUOfTPrp60UfxN-dho6xBK4-KcJHr4i6KPfd3hjnb5DUzahR0MVUAB6M2Kg9hc3Y3T7NLVLFGcrl8jDxMMACZLd9OzcqrbWlMCUkkw79pG1lKmWIKSIBchytz8LakJpOJQ-Yp_CiLBJhPoRiR8xeoiU7hnqdqtCHnasRK2WXwJKkQF9RC0h3Rq8RBqmtEQL1ZvKZoyI3no-C-wiro3714POY71GizcF4wFA7XF55UPn-Y7mHkD6tzph6_59cdrNZLgmaTPSK6m9lI73mxWgcwsznFQ0MFSDwEL3ASVZnTT47V0vXNNsdqQkT9u1HkAtzRG75n-OpB_R1oVW2yLA5d2E3lIWl-u5_btrymz0Za_2P4MEe1nHlXCwZC8-Bmbc0H35CkGT7yU-MoMp3gbjZpz_EFvyASMpw2FeV_VYYbG_UKdcJz10gBKquoHP1GOVlJkBAXHEoxb4w-wh0Dy_pqkd2RVAuoAUK0DKddg4zcxVySpaGlyVGyTGMZpFuQKl3owtuAz6pU7BhjcCZTau0_YpILM3mj9Gwj2e0rNaCGYCUdUs-GEycxaaidz8L69hcYJHbhotxl4eC_OYQJk_dr8HZMIBv4akxksxZZa9jwvJWgiz68UhANy6QYMYjfLVf86niUZHFiWcPmBLgKGDsuvXfQX9k5Ja_BUZeXx_ZRhIiwaJDNdJ04VxRNu3XYW6IBB1bzcEyOJ3QmPdr5zwYraNI_MV43GHH6LBcTY2A7s1aWBmSJcDnOWkgYcPSMpLaSDYLI1qSGVNyGFJYUUgzfM0o0xJ2fqY5lFy3StOeeouMeWbqJf0xYGNO9tu_g3kaO_06xbYt_rHf7D7YWEwvZ55xfRF_dL19urF3bU9gwSHvp8MVghGA2auvpSPwE3OAXmzfV3LM7CD0HmtQ3MLDtAd75zC3Q1mRdVjOem2fSmYzfpnF5VLTRZFQD6qrbj_XVZp_p_-R8f_K7nALT_jOEFWfKux-rZchm_xSRxovDTp4_CppIyWEOlPQBB-mqpkWmGP1E90rmaE5_HvC2rWOUv8wX0VACfR-OtOrGbRqMIFRjKoeEKCHrEMJBElD5f4yNiYdcPD5hHZtnm5xXofxRphKNzD_AWDmyN2scQBQzJNuj4Ng9joIURLkfhNm0UDocM8EK30EOZlLQPHiPxZca8CfPfEuwkHri4BMjRi2S4Ef9E9KFNx2PnVQ7tLgq9L7QqK976PGzG6BEWBuXq5kMyqj2IcZAFujBKrBj8BHbDg4VHCbrgDGSbGf7jBxduvGVrJD05pFOnvydxSFC-fLYONvo9bGIdbPv0h2QK8AAgCpihDV3kD9KUzme_SQh9fSOi4Vc1hUT_Z1ZtUAk8SrmQDeSytaqyelEqmJ-8u5VWtK7uAXGSomAmyPPUcWUVWOar2M_xNNq1CBz-hjSGAXuOhShIUlv6eVWg4qHRUxLjj_Rf6-xwrRkAgBAIAg37iawZflciOlqHbr5z9WyF1a4rhwGQcM0gjopdCu6pz-jRQ9_g2PV2tUKRC9i23JStvpMnk7ugHe27uo7_V3EqB5wZUt3Q2NPlTfuOJuPOqpbKNhaG_UidY1dUE0_2jNAh7yQ1_S_qYCWsuc2KSkFzC9J6y230AaLkaHgvqHK97T5VzC2Hew8QY-M0vGnuJ6jHPnwHG1zURAlOOl9AfOvoKsTEUrZYtxHpZx5p7Ei5bilMODGv5VNX8mgGNrN1dxyRL1oVPxvmPJlCEK8-vfVzwGXsB8eQbJxecxvCngL9fudx78wnq_MY7zw8SEN-bQotXdzZpP2OK9cjkCa6OnHM8GxPrx4TVkCNcPwFsspg4a_I9XO4lJ8kGvYgEagzXzC_dpmPF-RcrmJsbM9FKRzHRyKz-lk-toV7uQBTXemRtTTxH5t-koOGfus7AO6Kz-ApkR_YVfkbqq9ClUP3GoMKTziw4x9uy2kcZ63X8USumPxofbBF4v_gJz_4oqjpIU60ZazzKKIr8mpkOpvykzkmPtaorH5tNxs55a67c-eLELIIE3Aj2H1UlVC5xv-331yWBbvng4bQaOH2JS4eAd_0z-n1t5XNp9xeWolXI0wBKFFENcEGlNK-CHgOZ_ZbFWVvxt5z2I8RvZgM34jCwQNWa7r3LV4XsKakLbtcGgY3yGXL2tpZX3KXxq_BHCapuOCr0UI5JJ2ytn7c2AhWZpBG9PIpCybPsYCDZpMAuKDPoM1-CNVPsRW9gMx2WgQTs8StEA_X58nWoQwSlGraXk29RR7hHWWdQ--uNsm9SJwLinDZGRfUyge38p5A8paeQCvXf41LDnsL3A7oZ0DvqjQGMME5z5JtDkpLykCAq7MXsLnd-ENZRt68SZtCxzGuhCg6hhKGlBCHvD2jRw70ORzmhfqdLiW6f8akxjVPCYhTM1syQuH1axV6nXPg9B20XJzDB0du8PX6jjI5GkdIWYr7Lle3591owgn6KKjvffdSU2gDkijXms5tIPfr7OM-v06t9ZUPvO1gGc1tO0kaZ36jPU_NinA6XVyga-jTjepEgMN6ejWFzoAoBLYh7sCMLppPv84iDNDEyG-I71FUP23oOSwMP3WkmrfIMCWDCZgAMhKTOYwje3evnUXmeGHVHy5FblkMUQx2QaN1QqCE5hBPP4xJKpLF2GF23pq7v2aZfEuD2f-Rz8W2EfGoLtgwBTh_ICQHc64LA41mHA9ZA7wkQEOQruq1ufdfzCZ_wqtRtzkt9eiiJEqwaV3FufaFSdlq_AmrYrLMxVt-TeNJASIsMcfqtzzZZSbieP3xsjOnPDYnA88Qi7WBJPKp9GgiN6LpuLlzZt00y4lLT-KUTTAyu1jRI4OiuwP--Ai6_IATg02eMTyQh9Z-CM6BGWa-OrGn69XM4miWzWDiIRWcLol4IW3IV6TPa0XeVd2bE_lElCk6vb7V0TGFjjPvkJjbOKcjAeSN5agWkOEuK4cdlgiRIqZoFcbYZGhoxFpxvJPBq8C7rbj6TKlsLKiEbBg38xQ6P1Yvjot_mdwyld9w9kVShqATTPyALkFs_nFC0_Kn-qKj70oQoex0_IBa_y3oGhZichIHAtsGnTrEwzmxCzMuNGGN4k0ETILk6t24H8q5pL-BBRB4XNdYYUqDPctkau0RNQuiIJAnHZsBqobFyF9uWZPob2XnvhfQxVbb_PO6EPcnZxfcXtgTDpK0V0Qw06UcDUZyrB5vHlMOdIxhEioCoTy3uoddBgkd7zgXlnuKvnTSEB5VOChctFmPNQVo0X_j_cbimmZlCaZZgpspo5C1oJpfnNaV0PNGXZFBPmwZ99q7RMeq_fVodo9bYFazRKiNVuHczpE2wQjbIWtyg-mbKg3kZvMHLzZv2X3y5lgxSaddPJg2m9YcBHdO3d0GeDHc3tIhR7zbetziLrxt0TDh9n8zAZd1_u2pGhOla7o8xpVB9_4aovZHAjt30b-KYF8RCWk_uYau5eZc3XiUFnpOS84N_Sf8ybuTlHWQRDI0V0XpSJtNkvcXUdAS_Rc3G5h6NhT0GtsQo875iervhGjgUxPi4jNe0ojj7iPkFf0kUVSfHFgj1sbf421cudwub7iM2i-uR6feI9YMnPyz8nHk6Vx-14GqNpPiSUTjXcrBw_FjJGTIWHjoR7EUnmzk6a3oy5LVp_56Se0RHsqeD5bUd8S8RdPBt6tAulB2uI_ydyYS1iw06CNWkNbluj3vzMKewhjumvvt2n1cfOHap5NjrslnIIAXC7UFBxOzqHzVDzmFl40QKqbaVY6BBL3Ldj2tCGAQlfogfMgh-kuRIEWmc2gi3wofCgd2NTKHmk_HQ9t_Tb8wL6uFXsL0tY2acSLsD-rJiunqfOdo9HG00YskHtY4ftvpf559At1aMiEFQp8ayZfwc32BrMET8UoddM1OLZFno2_5tg4tYEQkdMjRxYCZ13O-sruOeyE9X2eqkBxMuLldRaNFHELErmBbZmJ1DbbrBUNND2q7JJ5_Qycdv-wK-amV-uivvj0D0gLAUNmgcqMckB7jVwM4prmc0l1u0HM_bcazIBvK7e80LpaH8qsuMyt8VV7gvXSSgQtPYOoLMsCBiA24PygtEWpbdxpLoT8Krrio1fea1Z1tpdUh1dgoNO7GWFXfYzAOA3IM9dAwKdtRkwu_9Om649VUe4nFz6nOA6Syd_Ebhp8OJEFP-zkM-evR06IJbVr1PSplQ4VPGe5yfTQyXycT86vhDRjpyyqQbn7Fo--siQ2jHn5EOcxbPATIFYyfSxzjAtEWPwKt9mJFqJpwHVLQI7CD50NJdZxZsl8pidbS9kq12TqIWkoTaycqWvvLxyxtdiXKb4YDapTekvCf_aOPQgVYtFG_y3qkKKsKwU36Q2g31JIwfMOcXWMVthbuRKbsXID5dU14D8sZUKg-7nRyrHOPqlO5H0XHWK_z4-OWjlDsHLwSHMb_vJdDRaWotDULPzLZJAG5sWji9E4jljHsTxfXn1X-lWwJkjFGcjONOi-HFu0CKD4cUhhEh90mJqiQhaQi6QIbHU_mD95bjigImukpQNIKJCdgfREwsXujINpjv0soTaoyxOIrW2d-tU4Qifh7C1cY_BK3y9DD-l6LnHzbeJpxtsVthrjWoNVnxYonKuLZvPiF9rCdlkpGVpyvFVMTpSuBuDB3b2dgdoTbUFzC_i8EMkHrtFd06hrM4-NvciOY70Z8IfBo6-pDHAkwZAMTIzFhSVJ-Qf7wMGdQwsYZJ-3wGfH9tKtJZ_kFQc3lXcRlXque4FRT3ohk9Hw_1Aesw7uj6JlpMthTp5opvFA2QEieyvY9PHL2vE62-LZFKiDiHuHEN2gnjT822jPQ_5y4qfOJ2YSe7gtHA2kXEp-_SJFP4J_S1gO2UX8Q31dwVwscT5tOhN2JGNr22CCTxdLfuW1uZelF9Sp9odikbjlzg3-X68iO3U6QxNDbSxCfNZuXs6_SV2W3Ctpu3zH8J0WpsWRxrcKpiBIDKEwoayZqmEgLqSO401E5WhPyPyfXu0KKW8G6xvkphDmWTPH9sjuL3Pdq9oKSbZIVNkOXPmAA3IzXTjcKxB0gC_RDGaGTaNL5_FF9mXEiJUZGG6ZXuB1v99l0cb6hzVp0snfIEnzPG03He55n78IIkZxxULw-N6IshmXkGcexCkVHgmOv41xQGIj9lZhXForXAtBnCP7QuIOqn_8DlXPjfl1FaBn0vH59_SdOohUwW9z7mhNvX1cpCAq000tvFni64cOmuk_1s1t1D8k0rrGNl3jilFrIyobIMmWBEUeEoO4LS55qeYyIlN71TlFGU46c-hxYJggALWyPniN2NOshEJrWsKvZNwwiZ_7T1tFq3DPadwzn1HuwoI8ZIMdktrJ2zxrKsbtAKtW-f9vpAIo9aTai6neNa-i6ls4ynxua5lll_39vryzC1jgZf1LISXIeoYiuzouDbvgA1kVr88qMji-xFKdavzZgRwd5Y-3tTVIGhI105G83Cv_q_vkqxepC4Y15UQ4Xvm-MtHVki_AmBzkOf06NjSX4RnBh9bxdOoC-BVKOrkyaP0IWgy0auZQR6kRyr8SJo_ysiRSOWwS-4IyeOXZgLQWQI41xEAwMvl7O2VYBjWaNgv5v9RLGDBjejoC8XtymZnYriNFFBkmNhnJKFtDNbEKG1pV6ebsRDlAUBOKZDp3ckgJTFkgLgKJF_hLPe5y-rxG-FUE9yCI5DWXRU9fMk4IxxMflsul6RQlPFWklgPzwktL8B_zMqgZ87wdJtq9KhnL5Ga4696dQymsPbA7jw8PHL10H3VqFypEkZ66t-HZNHZ1WpDuzakx0NPCVZzOVoyRcwtM3kcJiBPhxiEKxqgivj7F2U6qBXwsUD8JklClPYS6rBzhdojdt84DCI51Xl9Hz5t51VqsiUyNeH5K-6JlGhiKTkQYhrORvePSh8-vYeRcCFALka47tRjjCUrJJdWi5S49fFJjWOGoBeUxIjvyN-H7PiX98NSYBn7HUShjaS3iS2kJHcvqD9V55edMbx49Au07QMn7CuWf-OJKOz6bp0I17rfOa09euW2Mb_60U7KBCWpSrt3nP0VtAMyrqxs0i-RVr8ZyYyEtxia4pL-8yVeMFxkBcTXJ6hVsTjSuxpoGIpQrRPlZPf7UbDYcQjEp2Ud6U8t8L4RnIqJ-XneMqYYSZ9HGxuPiHqi2SDDcPgBW2gKzs2clhD4QiP5c2Wt0hAMX8H1KtJmtcshPnOtabaK3GOeOHn1QeUjcRqUzjLTQFViRcycB93wgKhpXi16LDXNrGNJ3G1HNXovUfNE975f6IvF0pjoee8ya5F_h0cAj4jUSIIGLOMuwpeUl_ayXat6XzXbn5FDkFrTmshTUhNniIAk70ww69B325hnR6U3QsNj_vKirMmOX0rZ0NPyr8acUz0h6G6ahB6xkU7VYA_M1owuVJbM8mUlzprB5a4jaI4TpQLeKzYpi1eBdMJ3fHI5oLCWCvIBzoYjPIpcFm_HtbTqh2hMmXVaNvP8ec-Uv3X8ic0veIaAe9NdWyyUFCiICRvuLYE-P02MSb61kdC9r97HLZmM_ZsbVi1NinHI8vVeBDRxm7A4wOSsQ9x26jwAwqLAQNQkC9O7I3Bo-oqUyADoxUF-C6YUmEaC0-Zzhuv8iW5mVQiuT7dCh6ckWKWiNcdKvEO6Aqlo7yjkntgTaJ-SC-_L8-8Jtp4AqvJpCI913NA7NT2efPLOqE1M62XP8vtGI0tRED-vi2vYBOHf_tHBNe4FMS5IuC6bziitlKlyPZz5E0beBcLvbr8I8wQHzlTYA-c0AufMRBIVH5eK9MdW6dzHIr7ipoVf4sPLOwiimlNndORfMzfVsRgsrT8HF4aJBNx-FgQI_kl30GMPeTYQvYLl8-Xg1G_7zckOJQWqfCzdv2f2H9-McLk2iDf-bAIutQ1XI196P1esz_WiA9rZ00umSAxoIN4R-ImX9ryBS7bmKCel65I6PhIiQncS_RiXf_69_pHkkxUy618IGhb3mlyzirvJF_B7z--znllW_XIWK8B_zEND_mwmuTu_Oo-tcL_bGKFurjDWheWf-0Qq03JKcQyI9NjIlJDmQ1fyyQEdeiC2QCYs8cDwGQHFX1AzWzGHKHGUneacXasFTcP-ulX3f4oPmrEiA9z1DGns1M_PQI_WxK2eB9wIo5MTthVB86MTMohN8WGrHHyVfU4OEb0Skw1j-SAia-G3y16PZePspAXcTV6Tvgi6gKrOuNwrz3MAZ0h6jn-LOygzYMSdOLpUaSiTvrBIJ1cblUU8Cq1b-r5NQ1GCovZb64FLRtqrXsFvon87K46jzyVW8YBXk0b5QwMbyf_MJJ_GYukRqJUuzIEVJctDaIaOccIYQxiuYved8QRijdUgaDYWxBepC_EqXzZ5PeFU9qPSYAsxzTicCyVYbIDj1SQYvF7eUNHLBibOPUd6zZ7ecpvUL5rr-StJ7udGDX9vLX-DUTDhc3WSIu3FD8V7Y5aITlSBRNKR-1SnAmnHX_5BHaGvtU1GUTmQacA-2_EBu62RUrgNWUwNl0k0MmVlddIiPLNt37tvU1QkqtXvSswGuWV0jVwQk_MA7scH3znOfEGCyv2Dgxd6aCi8djtSE1WvFfNP_H2id1Jr1ItWokJ-Wi-DEBrnhk3m0DCplxn7sh_WSuGkJDg4PkQLGRURzFfCkKB1-Ya8z1RLAADvVZycIcGCRToF29J4c3LM6zb0xw91wOb78GdB7Pa7EtZUFc70_HTW25D0Q0x5kpa3jogN35CjlQHuYxCUw8SlN5YpvrvcfRNgwWeaNVvx6dhG4dTXUObvmNdgz172ftO8aYkXetYT7NAttqztjY0ZiwDMuMqwNyaBOqC4y2aLoLK_f2BO7sB5YR3mRvahTAxMrkkIRI2EK2j12_C0DtrwvwBGXKIIU4tLlYYcp8qiZCcCA5RzdCR4HwGwAZqD21ls3QgCS2HjLjAuk6tDoD4e-1uHgz--wX9PkA8uq_ugPTsrLz2MFu7k3BVqNke7Gu6UVRAmH-LwfHNYkgk-iH2ZeBk60XPWuIc3EJJg3vTr8DItMrzBZidbWRxa7vBD22hGvUBrWkrvYaOAgVGzXb219_RZJRv_Aa7_8viXm0WDjpuq1yc5vgA_L9DTVxehzho5v09ld9YM-OVOc0rBQ4QJJHddC6VS2FVQlSRDaz3kfyucCPDQA_tTmcfWhb6_dtTR1ZzRlO6-CzVo2mM8GDncKaFZB6-s-wcIMAnnp6w_8W-tksWRcivKPxdRSZiGd58HPkgaoBKO6ZrT5VQ2gg8WJq2PqXqkevTPmAwU9fTqd5Ax-abPEHGWeVBlAI2Bf_khQajNw66FUXdYZKqyg5wcMnimEic-cOv-JH2iTLxVzJeqzA6OzbCEnbwNaA797HClBotNWWKQSV0FJNSpTkE-3Nu00TnQ5asSSnfp3TXPK4j3-4arX2eRAg9GHhzy_xuUmnWu44Tmx4wj2KBan-FPRYMwx9GGGbNVsz4uCLP7GoKiirFWvUf4pjQ9Dj7yd73FtASQnxWGjgmXCL_NyYmuy_m2wUxG1USGcEkkgBsmJBpiTMNNUL_3YyxCj9Wz6F037xfZ-enbGO-JjWZJ9ChJ10gJkY3mvBZNn9HDLN8NVCNQaDphD839FquWm280qlmvsOyoHL8tZDADDpMxhLFP3epDCAGMru-Tjo42Pi2qH-L4qnHnk5Szaqja2VPRDQm0SsyuqsG7wmvewOx0J71nZEfnDmWxyf5S5_UI3rkD1Jb6kSxCy9MuWLsdnMaQdC5XusKlj5hjSIUvXoiBRStBZEakFc1EBBH5OGP5C5244yfeURNvKUHfM1bnJXoaMdeSSnkCLzE6MLidzKhv1D-G2ZwwzpY-ylZMFdLWLeEInGckolD-g2TGeavM-ObTmG2vY7OElhhPx18L-YGKKPlfP-wD36q_piet2zFZAGI3yJ6RlVQts2JgpWHn-VVglbKz53u7gR6AegHDYux9QQAJ3EzxKbgf0ZAoEIbsryuSfbb0Ej6ZO_kCKQkemMbKi8jncyX_1AsfFgLhuZmGaExEZ1CySlndZRimcEzYB34ia5JkRst3KqgLCX0SiZLpnI0Ij69D_IJ0pBno5Yjcp2YKPgJErwwJD_g3ndY8tnQUE_pvOPRky8cXF9CgYJ0PWwJiIGsYb_dO5qNTCWkr8cZsdPdIvXzeEGqFY235bFhVbeXC3hGZt0FzvDK7CL2iTPSt_gFOJmcf7gzo1OJeK9lox3HFC6RxvjVWiwuAePkkv1ezxlTEPMly9UYKj-ZYHSGjixAu8oJTPpiArrklokR_MjXxC3ZDvN5LzTED2BTjSnKtRGrG02RIk3yIqUqqa6ZlnGCC09_KUIA5KRHAtDDVgmGiUyHf8vThR_eWOFLMjR146ZuvF-4q_yRP97s3WQtWGZRRTg6jh98YSgjxR-EGhwfR6G9sMi04Gn1AxOUR7tTTSf9cImx4bKRNmwtxRLHdX3yrckcU5wBITlPbIo1OvgaROTvJ22MHOmObc6g-Fhnedwulh8U5H-kd-mXH9MBmZNCOc9oVVBm3ra6UcQf11DhtCWyIGHTGl1Vi-8lNNn63JEfIkWcucUSUwbGQlusOqctulIduNnBbih5yGBtmhlhLIsqOEXjWTM9XT9v5nNOC7JpDB1d0_7uozRpEuM80Cyz")}`;
    const snapshotOverlay = document.getElementById('zero-overlay');
    let snapshotWasVisible = false;
    if (snapshotOverlay && snapshotOverlay.style.display !== 'none') {
        snapshotWasVisible = true;
        snapshotOverlay.style.display = 'none';
    }
    const parent = overlayParent();
    const standalone = parent === document.body;
    const originalBodyOverflow = document.body.style.overflow;
    const originalHtmlOverflow = document.documentElement.style.overflow;
    if (standalone) {
        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';
    }
    const editor = $(editHtml)[0];
    const desktop = window.innerWidth >= 800 && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
    const compact = desktop;
    const sizeKey = 'zero_quick_editor_compact_pos';
    let form;
    if (desktop) {
        const origin = StitchOrigins.get(presetName)[prompt.identifier];
        const row = readView(pm, presetName).byId.get(String(prompt.identifier));
        if (row) {
            const option = document.createElement('label');
            option.className = 'pc-edit-state';
            option.innerHTML = __xT("ahorPhouUfDZsHtIqRHYwrgXFJdPLoncs5XNAKhHF5Z7R8qtlya7ql-WptTqqtOtQu_WFTWNDrGpsFc-GrsrTbZwb5-WbIt9ffa6lx5ReY1UK1Caes5Vs2qXM7-rGHrb8eH0U8fCLxTHcz");
            const input = option.querySelector('input');
            input.defaultChecked = input.checked = row.slot?.enabled ?? row.p.enabled ?? true;
            if (origin) {
                const tag = document.createElement('small');
                tag.textContent = __xT("k26QcplT") + [origin.from, origin.group].filter(Boolean).join(' / ');
                option.append(tag);
            }
            editor.querySelector('#editor-params-container>div').prepend(option);
        }
        form = compactEditor(editor, preset, prompt, presetName);
        let saved;
        try {
            saved = JSON.parse(localStorage.getItem(sizeKey));
        }
        catch { }
        if (!saved?.manual && saved?.w > 540)
            saved = null;
        const vw = window.innerWidth, vh = window.innerHeight;
        const w = Math.min(vw - 24, Math.max(480, Number(saved?.w) || 540));
        const h = Math.min(vh - 24, Math.max(380, Number(saved?.h) || Math.min(origin ? 660 : 624, Math.round(vh * .92))));
        const x = Number.isFinite(saved?.l) ? saved.l : Math.round((vw - w) / 2);
        const y = Number.isFinite(saved?.t) ? saved.t : Math.round((vh - h) / 2);
        Object.assign(editor.style, {
            width: w + 'px', height: h + 'px', margin: '0',
            left: Math.max(0, Math.min(x, vw - w)) + 'px', top: Math.max(0, Math.min(y, vh - h)) + 'px',
            boxSizing: 'border-box'
        });
    }
    WindowManager.makeOverlayDraggable(editor, editor.querySelector('#zero-quick-editor-header'), () => {
        editor.dataset.moved = '1';
    });
    let saving = false;
    const closeEditor = () => {
        if (saving)
            return;
        if (desktop && window.innerWidth >= 800 && editor.dataset.moved) {
            const r = editor.getBoundingClientRect();
            try {
                localStorage.setItem(sizeKey, JSON.stringify({ manual: true, l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }));
            }
            catch { }
        }
        editor.remove();
        if (standalone) {
            document.body.style.overflow = originalBodyOverflow;
            document.documentElement.style.overflow = originalHtmlOverflow;
        }
        if (snapshotOverlay && snapshotWasVisible)
            snapshotOverlay.style.display = 'flex';
    };
    if (desktop)
        popupChoices(editor);
    parent.append(editor);
    $('#close-quick-editor').on('click', closeEditor);
    const $textarea = $('#quick-edit-content');
    mountFindReplace(document.querySelector('#zero-quick-editor .zero-find-replace'), $textarea[0]);
    $textarea.on('focus keyup click mouseup select input', function () {
        lastSelectionStart = this.selectionStart;
        lastSelectionEnd = this.selectionEnd;
    });
    const groupField = editor.querySelector('#edit-prompt-group');
    function sizeGroup() {
        const name = groupField.selectedOptions[0]?.text || '';
        groupField.style.width = Math.min(180, name.length * 12 + 30) + 'px';
    }
    if (!compact) {
        groupField.onchange = sizeGroup;
        sizeGroup();
    }
    function disclosure(triggerId, bodyId, display, onOpen) {
        const trigger = editor.querySelector('#' + triggerId);
        const body = editor.querySelector('#' + bodyId);
        const icon = trigger.querySelector('.chevron,.fa-chevron-right');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-controls', bodyId);
        trigger.addEventListener('click', () => {
            const opening = body.style.display === 'none';
            body.style.display = opening ? display : 'none';
            trigger.setAttribute('aria-expanded', String(opening));
            if (icon)
                icon.style.transform = opening ? 'rotate(90deg)' : '';
            if (opening) {
                onOpen?.();
                if (compact)
                    body.scrollIntoView({ block: 'nearest', behavior: 'instant' });
            }
        });
    }
    disclosure('toggle-editor-params', 'editor-params-container', 'flex');
    $('#edit-prompt-position').on('change', function () {
        const val = $(this).val();
        if (val === '1') {
            $('#edit-depth-container, #edit-order-container').css('display', 'flex');
        }
        else {
            $('#edit-depth-container, #edit-order-container').css('display', 'none');
        }
    });
    const getSeedPhrases = () => {
        const enableGlobal = localStorage.getItem('zero_enable_global_vars') === 'true';
        const localPhrases = [
            { title: __xT("6-Z0-fpytqfrgdg7CqlNU3iAKg9ocdXwgOouEkre9rtuZA0z"), content: '{{setvar:::: }}', offset: 10 },
            { title: __xT("pOQtcSJR6zCjJUDwGik5ymE1ulLMnohciSD0AJP5d-QMXefe_Gx"), content: '{{setvar::::}}', offset: 10 },
            { title: __xT("lrOgmyzJSIcr4-2qEynYQwdy5SciXlN1RdMJouP5xPIDlv_ISZRXz29ECQr"), content: '{{addvar::::}}', offset: 10 },
            { title: __xT("AFW4WYdNICuQDXAHydkl6kd_Pr7CHSUSvwJM_Eq2"), content: '{{getvar::}}', offset: 10 }
        ];
        const globalPhrases = [
            { title: __xT("cXUOZNcDiKtbAVQCXbkuAiLvFMaAqHrVZzrAtdTp_LC_FGJw6ym9l8uJalMNMyJW"), content: '{{setglobalvar:::: }}', offset: 16 },
            { title: __xT("xPtYPTBPXJa8UJlZ597LgXBfNw4bJeATq6zcM9fLO9FxTvo8H-PS2F7aiK54PyZtEl2"), content: '{{setglobalvar::::}}', offset: 16 },
            { title: __xT("8IBw0Ph4xjY_O6bdhEL2tPkCBZlbW_69A9R6JgpH0X787ikclxnR4jmf6isHY5GIO2L_6gkc4UA"), content: '{{addglobalvar::::}}', offset: 16 },
            { title: __xT("BLKKDHjJgVDeU5cICU-3qoRJUSeHWl_4emnraXOnPPsowg4afETfgnQ_"), content: '{{getglobalvar::}}', offset: 16 }
        ];
        return enableGlobal ? [...localPhrases, ...globalPhrases] : localPhrases;
    };
    let isDeleteMode = false;
    let editingIndex = null;
    const renderPhrases = () => {
        let phrases = JSON.parse(localStorage.getItem('zero_quick_phrases_v3'));
        if (!phrases) {
            phrases = getSeedPhrases();
            localStorage.setItem('zero_quick_phrases_v3', JSON.stringify(phrases));
        }
        const $list = $('#phrases-list');
        $list.empty();
        const isEditPanelOpen = phraseEdit.style.display !== 'none';
        phrases.forEach((p, idx) => {
            const isEditing = editingIndex === idx;
            const tag = $(`
                <div class="phrase-tag interactable" style="padding: 4px 12px; background: ${isDeleteMode ? 'rgba(255,0,0,0.1)' : (isEditing ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.05)')}; border: 1px solid ${isDeleteMode ? 'rgba(255,0,0,0.3)' : (isEditing ? 'var(--SmartThemeQuoteColor)' : 'rgba(255,255,255,0.1)')}; border-radius: 14px; font-size: 11px; cursor: pointer; display: flex; align-items: center; gap: 6px;">
                    <span title="${escapeHtml(p.content)}">${escapeHtml(p.title)}</span>
                    ${isDeleteMode ? '<i class="fa-solid fa-circle-xmark" style="color: #ff5555; font-size: 10px;"></i>' : (isEditPanelOpen ? '<i class="fa-solid fa-pencil" style="opacity: 0.4; font-size: 9px;"></i>' : '')}
                </div>
            `);
            const handleTrigger = (e) => {
                if (isDeleteMode) {
                    phrases.splice(idx, 1);
                    localStorage.setItem('zero_quick_phrases_v3', JSON.stringify(phrases));
                    renderPhrases();
                }
                else if (isEditPanelOpen) {
                    editingIndex = idx;
                    $('#new-phrase-title').val(p.title);
                    $('#new-phrase-content').val(p.content);
                    $('#edit-panel-title').text(__xT("qRkACJItFAr"));
                    $('#add-phrase-btn').text(__xT("uNAS_YQqGq3"));
                    renderPhrases();
                }
                else {
                    if (e)
                        e.preventDefault();
                    insertAtCursor(p.content, p.offset);
                }
            };
            tag.on('mousedown touchstart', (e) => {
                if (!isDeleteMode && !isEditPanelOpen) {
                    handleTrigger(e);
                }
            });
            tag.on('click', (e) => {
                if (isDeleteMode || isEditPanelOpen) {
                    handleTrigger(e);
                }
            });
            $list.append(tag);
        });
        $('#btn-phrase-delete-mode')
            .css('color', isDeleteMode ? '#ff5555' : 'inherit')
            .css('opacity', isDeleteMode ? '1' : '0.6')
            .find('i').attr('class', `fa-solid fa-${isDeleteMode ? 'check' : 'trash-can'}`);
    };
    const insertAtCursor = (text, offset = null) => {
        const textarea = document.getElementById('quick-edit-content');
        if (!textarea)
            return;
        const start = lastSelectionStart;
        const end = lastSelectionEnd;
        const currentVal = textarea.value;
        const pos = (start !== null && start !== undefined) ? start : currentVal.length;
        const posEnd = (end !== null && end !== undefined) ? end : currentVal.length;
        textarea.value = currentVal.substring(0, pos) + text + currentVal.substring(posEnd);
        const newPos = (offset !== null) ? pos + offset : pos + text.length;
        lastSelectionStart = newPos;
        lastSelectionEnd = newPos;
        textarea.focus();
        if (textarea.setSelectionRange) {
            textarea.setSelectionRange(newPos, newPos);
        }
        else {
            textarea.selectionStart = textarea.selectionEnd = newPos;
        }
    };
    const phraseEdit = editor.querySelector('#phrase-edit-panel');
    let phrasesReady = false;
    disclosure('toggle-phrases', 'phrases-container', 'block', () => {
        if (!phrasesReady) {
            renderPhrases();
            phrasesReady = true;
        }
    });
    $('#btn-phrase-edit').on('click', () => {
        const isOpen = phraseEdit.style.display !== 'none';
        if (isOpen) {
            phraseEdit.style.display = 'none';
            editingIndex = null;
        }
        else {
            phraseEdit.style.display = 'flex';
            editingIndex = null;
            $('#new-phrase-title').val('');
            $('#new-phrase-content').val('');
            $('#edit-panel-title').text(__xT("PALe_DItFAr"));
            $('#add-phrase-btn').text(__xT("YhiH9K"));
        }
        isDeleteMode = false;
        renderPhrases();
    });
    $('#cancel-phrase-edit').on('click', () => {
        phraseEdit.style.display = 'none';
        editingIndex = null;
        renderPhrases();
    });
    $('#btn-phrase-delete-mode').on('click', () => {
        isDeleteMode = !isDeleteMode;
        if (isDeleteMode)
            phraseEdit.style.display = 'none';
        renderPhrases();
    });
    $('#add-phrase-btn').on('click', () => {
        const title = $('#new-phrase-title').val().trim();
        const content = $('#new-phrase-content').val().trim();
        if (!title || !content) {
            toastr.info(__xT("1NLGknJAujMPzws5YpSWXS4qUKmy-MCG"));
            return;
        }
        const phrases = JSON.parse(localStorage.getItem('zero_quick_phrases_v3') || '[]');
        if (editingIndex !== null) {
            phrases[editingIndex] = { title, content, offset: content.length };
        }
        else {
            phrases.push({ title, content, offset: content.length });
        }
        localStorage.setItem('zero_quick_phrases_v3', JSON.stringify(phrases));
        $('#new-phrase-title').val('');
        $('#new-phrase-content').val('');
        phraseEdit.style.display = 'none';
        renderPhrases();
    });
    const variableList = editor.querySelector('#editor-vars-list');
    const byName = new Intl.Collator();
    let variables = [];
    let lastDraft;
    function renderEditorVariables() {
        const draft = $textarea[0].value;
        if (draft === lastDraft)
            return;
        lastDraft = draft;
        const names = new Map();
        const pattern = /\{\{(get|set|add)(global)?var::([^{}:\s]+)(::)?/gi;
        for (const entry of preset.prompts) {
            const text = entry === prompt ? draft : (entry.content || '');
            let match;
            while ((match = pattern.exec(text))) {
                if (!match[4] && match[1].toLowerCase() !== 'get')
                    continue;
                const key = match[3];
                names.set(key, Boolean(match[2] || names.get(key)));
            }
        }
        const global = localStorage.getItem('zero_enable_global_vars') === 'true';
        variables = Array.from(names, ([name, isGlobal]) => ({ name, isGlobal, suffix: global && isGlobal ? 'globalvar' : 'var' }));
        variables.sort((a, b) => byName.compare(a.name, b.name));
        if (!variables.length) {
            variableList.textContent = __xT("gJk6gLXmYtx6vkfB2IZN1UEZT-P_BX04QHmpVIj2oCLiWAMKs6wC21cmN3WIWPwyUBbYmC-4QoS4avUY27-2taCOa9W");
            return;
        }
        const rows = variables.map(({ name, isGlobal, suffix }, i) => {
            const safe = escapeHtml(name);
            const action = (key, label) => '<button type="button" class="var-insert-btn interactable" data-macro="' + key +
                '" title="{{' + key + suffix + '::' + safe + (key === 'get' ? '' : '::') + '}}">+ ' + label + '</button>';
            return '<div class="zero-editor-var" data-index="' + i + '"><strong title="' + (isGlobal ? __xT("Y61H3x4NsSA") : __xT("vbgTTx4NsSA")) + '">' + safe +
                '</strong>' + action('get', __xT("q6W")) + action('set', __xT("7vK")) + action('add', __xT("ZEZ")) + __xT("ayih9Gt9c7bKmnq4QT78BAxPbHAjCDfrUwKVb8IX5fdr79tmaxatD7IfWSwUmmL-WI88_HQUZBeFqcqpctLGctK6ImTriQ77lGP8_bnf8EikW-R6fZCsACmuPKg34xyDV9ag3A7FTbgSjFFiiwJRvHLtqQn6eBoqALVSTJ9sEdLnvDgg-ffLidVcHQ13CbAJXzd0npHJ_aB8OXQjEAoq0jy7QsfQUyMsfNfyCbjKSBJrfSGq5hxwEFBOJPQ2w0Bh");
        });
        const chunks = [];
        for (let i = 0; i < rows.length; i += 24) {
            chunks.push('<div style="display:flex;flex-wrap:wrap;gap:6px;flex:0 0 100%;content-visibility:auto;contain-intrinsic-block-size:auto 200px">' + rows.slice(i, i + 24).join('') + '</div>');
        }
        variableList.innerHTML = chunks.join('');
    }
    variableList.onclick = e => {
        const button = e.target.closest('button');
        if (!button)
            return;
        const { name, suffix } = variables[Number(button.parentElement.dataset.index)];
        const key = button.dataset.macro;
        if (key) {
            const macro = '{{' + key + suffix + '::' + name + (key === 'get' ? '' : '::') + '}}';
            insertAtCursor(macro, key === 'get' ? macro.length : macro.length - 2);
        }
        else {
            e.stopPropagation();
            showVariableRenameModal(name, presetName, () => {
                lastDraft = undefined;
                if (editor.isConnected)
                    renderEditorVariables();
            });
        }
    };
    disclosure('toggle-editor-vars', 'editor-vars-container', 'block', renderEditorVariables);
    $('#fav-quick-edit').on('click', async () => {
        const currentItem = {
            ...prompt,
            ...(form?.changed() ? { bound_regex_ids: form.bindings() } : {}),
            name: $('#edit-prompt-name').val().trim(),
            role: $('#edit-prompt-role').val(),
            injection_position: Number($('#edit-prompt-position').val()),
            injection_depth: Number($('#edit-prompt-depth').val()),
            injection_order: Number($('#edit-prompt-order').val()),
            forbid_overrides: $('#edit-prompt-forbid-overrides').is(':checked'),
            content: $('#quick-edit-content').val()
        };
        await showCollectModal(currentItem, presetName);
    });
    $('#edit-prompt-bind-regex-btn').on('click', async () => {
        if (form)
            return form.multi();
        await showBindRegexModal(prompt, presetName, (checkedIds) => {
            prompt.bound_regex_ids = checkedIds;
            $('#edit-prompt-bind-regex-text').text(`${__xT("nT7OQ8oRP3UbjMCtdxw8hK")}${checkedIds.length})`);
        });
    });
    $('#save-quick-edit').on('click', async () => {
        const name = $('#edit-prompt-name').val().trim();
        const role = $('#edit-prompt-role').val();
        const selectedGroupId = $('#edit-prompt-group').val();
        const position = Number($('#edit-prompt-position').val());
        const depth = Number($('#edit-prompt-depth').val());
        const order = Number($('#edit-prompt-order').val());
        const forbidOverrides = $('#edit-prompt-forbid-overrides').is(':checked');
        const newContent = $('#quick-edit-content').val();
        if (!name) {
            toastr.error(__xT("eRakqNSv89lqQQf2Y1KZv0"));
            return;
        }
        if (saving)
            return;
        saving = true;
        const button = editor.querySelector('#save-quick-edit');
        button.disabled = true;
        try {
            const view = readView(pm, presetName);
            const draft = view.draft.target;
            const item = draft.prompts.find(p => p.identifier === prompt.identifier);
            if (!item)
                throw Error(__xT("0oBDvOmKz6AQ-e35tASj-pDQAvwRM0"));
            if (item.content !== prompt.content && item.content !== newContent && !confirm(__xT("Q_oS5BhfqrZ0hD2dRov96BwXybceQc8YgYL7bcNB7A3dQy9m")))
                return;
            const before = structuredClone(draft);
            Object.assign(item, { name, role, injection_position: position, injection_depth: depth,
                injection_order: order, forbid_overrides: forbidOverrides, content: newContent });
            if (form?.changed())
                item.bound_regex_ids = form.bindings();
            if (isFavoritePreset) {
                const note = $('#edit-prompt-fav-note').val().trim();
                if (note)
                    item.fav_note = note;
                else
                    delete item.fav_note;
            }
            const enabled = editor.querySelector('#edit-prompt-enabled');
            if (enabled && enabled.checked !== enabled.defaultChecked) {
                const slot = view.byId.get(String(item.identifier))?.slot;
                if (slot == null)
                    throw Error(__xT("v7P-YCRa7d-XtFdTDTc-_fRPbvLGLmxs_cK"));
                if (typeof slot === 'object')
                    slot.enabled = enabled.checked;
                if (typeof slot !== 'object' || Object.hasOwn(item, 'enabled'))
                    item.enabled = enabled.checked;
            }
            if (!readOnlyGroups && selectedGroupId != null && String(currentGroupId) !== selectedGroupId) {
                if (selectedGroupId && !view.groups.some(g => String(g.id) === selectedGroupId))
                    throw Error(__xT("kFjWqfdeL-TACelw1h1Q_XUG"));
                if (view.shared) {
                    const payload = draft.extensions.baibaiToolkit.presetPromptGroups;
                    payload.prompts ??= {};
                    const meta = { ...payload.prompts[item.identifier] };
                    if (selectedGroupId)
                        meta.groupId = selectedGroupId;
                    else
                        delete meta.groupId;
                    payload.prompts[item.identifier] = meta;
                }
                else
                    for (const group of view.groups) {
                        group.ids = group.ids.filter(id => id !== item.identifier);
                        if (String(group.id) === selectedGroupId)
                            group.ids.push(item.identifier);
                    }
            }
            await commitView(view, before, name);
            saving = false;
            closeEditor();
            if (form?.changed() || item.bound_regex_ids?.length)
                syncBoundRegexOnPromptToggle(null, presetName).catch(console.warn);
            if ($('#zero-tab-check').is(':visible:not(.zero-tab-inactive)')) {
                Checker.render('check-results-container', presetName);
            }
            else if ($('#zero-tab-stitch').is(':visible:not(.zero-tab-inactive)')) {
                const { renderStitchList } = await import("./stitch.js?v=1.1.14");
                await renderStitchList(true);
            }
            else if ($('#zero-tab-contrast').is(':visible:not(.zero-tab-inactive)')) {
                if ($('#comparison-overlay').is(':visible')) {
                }
                else {
                    const { performAutoMatch } = await import("./contrast.js?v=1.1.14");
                    await performAutoMatch(true);
                }
            }
            else if ($('#zero-tab-manage').is(':visible:not(.zero-tab-inactive)')) {
                const { renderManageTab } = await import("./manage.js?v=1.1.14");
                await renderManageTab();
            }
        }
        catch (e) {
            console.error('[Zero] Save failed:', e);
            toastr.error(__xT("VHst3t9QvkKsQ0") + escapeHtml(e.message));
        }
        finally {
            saving = false;
            button.disabled = false;
        }
    });
}
