import { T as __xT } from "../textTable.js?v=1.1.28";
import { glyph } from "./catalog.js?v=1.1.28";
import { touchLayout } from "./touch-picker.js?v=1.1.28";
import { popupChoices } from "./migration-picker.js?v=1.1.28";
import { rememberPreset } from "./baseline.js?v=1.1.28";
import { WindowManager } from "./window.js?v=1.1.28";
import { overlayParent } from "./layers.js?v=1.1.28";
import { mountFindReplace } from "./find-replace.js?v=1.1.28";
import { getPresetRegexScripts, escapeHtml, syncBoundRegexOnPromptToggle, showVariableRenameModal, showCollectModal, showBindRegexModal } from "./utils.js?v=1.1.28";
import { readView } from "./migration.js?v=1.1.28";
import { commitView } from "./pc-work.js?v=1.1.28";
import { GroupManager, StitchOrigins } from "../qr-snapshot/state.js?v=1.1.28";
const toolChevron = glyph('m9 6 6 6-6 6');
const phraseIcon = glyph('M14 2 4 14h7l-1 8 10-12h-7z');
const variableIcon = glyph('m3 6 1.5 1.5 3-3M11 6h10M3 12l1.5 1.5 3-3M11 12h10M3 18l1.5 1.5 3-3M11 18h10');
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
            <div id="zero-quick-editor-header">
                <input type="text" id="edit-prompt-name" class="interactable" value="${escapeHtml(prompt.name || '')}${__xT("qidvmeV3JJYhxkz5qibP0DmFzY_BSYpEHpKxQfO9x67nrp0_MLpV_ogOa7seaJQvAuwSevHBt22xQpRvVQ8d9BKK2bwmSYXjkoDNccY8MlQO8Zm1FYL79f9pbvnhWdkOuH7XWQrNsM2FQoNatYgY73Wl-oYZycZrDWiqhnYQGlyOGI5R9Y5zdbJ7Yj4_qDz_dgQiHzOYVA57chMe477Hdxrz4y_MNMb-e0sVexLQ61af7kcWtdtWgwM8qIBxJjpwmBpLX64WJZdv0COp-1Bolr_YTnH7maI4lsr_YlGgPip4mscP9Jl8ryMnVdjPL5l11rtXCtEMwXeRHd9y")}${readOnlyGroups ? __xT("JgUeZNcD7KttAVdCihkIAlTv-naQqHbVMKritd9piL4JFibu-n48twexOOopclaW") : ''}${__xT("X7itIV4RQ_W1kgEhbV7OmoQd9l3JW1lqM33Q1R7wJfFboJKsQwPxy2ni3Cq7Kjv27LGiEEkzB0JcdM9GpCNAtYRe64k69QRR-3nWIMJAsRHoStMz2u6HIb7rcG9362U7mFAxipVJ3I4tRnjFVNhEr7d-ZPLfk2k0MqUThR_PIi6xqC__PVN8r_9G9GugqmSS")}${groupsHtml}${__xT("G1tLXgsiVIDoD_1YVd8xGgWhJWMiCNkcA-baRN78HT6WFySK-2OXJLzAr9pt0pBw_gH7b2gvYezJrcl7-z_JisqrPIJY6uwWNRNn-YJZPSXnvvaOBz2x4QZhqI05SGd97H0LWEzu1ArGO_d8HmKdXThpK71AgroSr2J-1qe_SPi17hZDpwmo_kKC0VW14WD_84AOss9itpIOmRAqzCYGw6O7V4XdwJkkvi9DU1R4WXznOL6slkvIfcpQ9zJzDZgyKsRKpyW7MNdLE8Ta_oW3CI9SUapQSG-WuFFzb3GevI2LyejPE3dQ2y2F6L5d83E9rdxiZ8051ydhHZKpI4MfCSoxuh_9_PshZMdmzHFqUycCEfb_LDT6U3xfEgizs6qKFujz5ubDgCEztep0L3opv-_SLqAnBro9tr3phwvdKcecFnXyc86Inh71bF5MaOwHlUtw1VfWoqjgPSvEyyjpj5tIHTZxIi9KpJfFjfWyMEDO94ZdoeKxY0D_b7TzTZSEoM7CT7CijzcrmhDVG8XMOLOaJSNq3KUXMp1aJHwfckhHDb34A-TSPD9u2D1fYELDUyvaeob3rrI5c-4CXYJDDF4HVq8aULW81vGd_qKpTPN3xXecv4Ln6pIlsa-esjbvBJ8yZC23LuDZV7tF5ndrWtCWtaw4JkYPBM_qJKVFoBLJQBU5l85lz1p4W14SttyXzE8vHBIhPm95MuHa68ah4rANmWH46OTqfr3rnGO3LF4kiUkA20q1neBapRvJTmMHfXI7KmK5-41iyoYeZ6rjRTTNRSYbBQ-UKirUmnBnVBrcmXUbDoSgycN7EhUWTNP8E4nTDCtMYYkawl5Mu-TO3M4RgU4J1NLR2OHmRroz4iidp9xjsre2JRbcH5iuJhOO-guY3zgZ-YupPI7_HUkwRjJsSKsCNzALCd8oRqAT_z129n7lJuQ6y6TG_BVlzvG2B8J-Nfl_vHJmUMp9GX7VHMMSMH79h4YlUWwTN-bdxv7k1x_--YMA18UXq9gNOqNODp7T76L5x23t815wxGWFlnoFLjcvtZVzuN3541f_25sYm9QSFGbOpKFKvc1hMOKujOUEukjYujE2uGsmo-elURtkSKudZ3R8gcziw8O6XrDjV_IsUBUaVRHnJs-G4xjJXboPC0SnTqlaXNCve3N7CLAi3VPgbAK9M2lBp7OlJ-xgLfwJK-tX7nkzHn-VvX7LKt2zDmkr6rfkKrRxK7He11X03Tw0xBn71rb4WtCcHmaBAROQKUUiX_0Sn0zTqVKRRhCc63d_K-KMOxmnB-Vjm6LqWYpC1JvV6GPWwPjy5dx8Ovf_7ffumQcpW-S0XFPGsWomm4cH2aobIf_OZEr4DcButyirK7JOBYV4FCF2n8NpiqC4Y3NNTNQkhLVE9hy4qb2vI2RibiVH2jSWi4G-Qxy03m3kitu-9WJFxEhQSYLMqTRKfDpS_ZWzojwq8utzu8gY8LyUXsoxc3LZYujUxxOS4DUdiUtssCKECaKnBuI3c6kvg5-GGAGuabIDJznyavGv5_VEcGU89JajW69LjxwUez-6NQ8UtNckog5NAshn6gOdPt7EHktG5r_I5BLQX_bgdctSi2kPrfGD71C4tqI7Rg1-zAkpsGhigjbsFDcUw_X3jirO_dys7JDNi9fw21pcxxV0elVJZQbI-k7MhAW1i3o2o-yLbNNX257JvcfaGf13Kd2J79IJRFo2Tf2rKKt1CKepEvEWd6-MkA6sbDb1lkzNq1zzXPsRoieqyoee7yBJyeOCEm-SoPy7337BtBXF_9Wy2w82W69nmdANMVcULKYTwVfNgJ83AWXQndTD-DbT03rCQ6emKPpHcR31XYRA1qkX22XSRkIupQjjZXNIF1i_vc9iWWknIx5VSrBIGxFABV9t6O1ZWGrq694CdNPv0IUYI1BmlG6HOEp8Dh0s6SZas0QUAphs4vLySnPAHUMzM9KQMP2iIMcOm7klyPSSNz2vwnKQvPMJjXO21SQgGjJttM0TBdGDJ5nLNzX93ebEFjYeAbjojasx80aliyOQh3Hj_WQJrD6SjvtM-g4-q55Ig-CY0Yyj7rVllbEIk7T6lZJ50Oit2hrTkfr7mUmWbiLsPUo4z5gfMoLMMDzIBNHbnTNuT3WiYBuXbq-gjKnbZHJ3W7X7ualsNaZZOLuLbblhnmh5vVPy3dkb-UfRkOzKciPRrnQsnK5xpOaJD7DdLYNWVCiB9gR4svSqNTWJwKvuVH-avaHmAipog3mVxblXhzXE5WlCMkKuR_7FyfZmZHjWplgH0jA7Mi5YvwOXoJgEySpCjSZ0T1SeUm5KxqY1iZI62cIObhAjlg-eqVWjvsXOUyff-u92y7fG0Y11_V0vt6MuR7foXP3k4cpCh-RquP7qgtWGXzl6S22Iym6HaUTX7EFAkAliixsAkjXUQrBN-8DzJpy-LJaEynboqjPY-FMWq0s9efsfFdns4NFapJrG-4oLBDPbyyy8KdWTYSp-fwAl9OGVOlV4rQQoX6XCR3D149TQJGbCioADxr3pCSWCwVG2QPK5lCYlm25L3bRKpCFJzjZLlZm3iMxlTS712F5ooCKKuFgg2gILwWWqx0lY3ZD2gGSKGD9WDzNNHVGhBhehR5wqB33ReJdS0q2npXH9NLf4eB1l8OAdA2tN0P4akEVvD3KbXRvOyU9_qg7ALySqmJ-w3eIgxMUlR27zBcfS3aMG9qOKhjM72MN9uaB9sP-SQRLz9TpzhlC4NWyYLvyH0tnDMT9EJpyWqzVFSXLIOPrUEzrexFKvbSsvRQiS8Lk4L5fuJ8AqO0zLeVvYgO0VN5Tz3bn0wEVsjCEZKx_UkdLa_qOj0nS-d3cCadG1uyS5acav2T3XAUrfogNWEWrI4pJFScqBBaBLvZW3GeQWCiv4CJ2QtY0fktbPtl7vXhFG-CEyb2Hub9CauylupAm1yN3kNVAmuHf4oBGoNtV4p5iDH7Zq_A-QszgyWY5a4XAm96INy6xn2W4KOS4CeCGdCWyvtORYTRcXPMXM1r8mTAhGblLzQeO670-ZyRzv-VAUuAcB-K9LBk7TECDTYq_lU63-KENE00RVF5fih1t8Xlr-MnZSHAF3-0RmJbnSVtjyvCQKLmMzPDkRhxZY-cHj19Gdj8ept2Gyz8fP5RUcS1t_CCS_pQeHP-7nsF2fIHE-YjQEflCePMfd5YI4c0jBGdrCffteVmW_PBZrnsXQmiA-fHymtR-B7pjKOIs0qC5cvCkhNR2OPl0u3uo8uDN8jDrV3gLwkiLOrc788NSQwKC8yALqKbxcBbIQWIJpVQ4F5cqxKg6xJ6hqPpV2uK_ywJLp4aIXuAJrj_yKkmvaFm7qh6px_aKYB9Ct2bvpd0_4KAUu8DoMEtQchNqgnHnPYBqzG3JvmJWYl6lQf3DfYWVyzLTO8ieTJZJ6K9A_SElYss49mBGdUsoitrwYIMG8dXxGGOn9Wj2ts1grj872rlzWSTUSo1mHEZnn9KGrcpfj82Z2FVxbJAig3QkaWFlSFKq424ZNryJyOxLJlc4-mI0SW3GQh4OCwXRyiU9yg1F0DHqZMC0xFIE46-QDOEyicwD5QlmZBZ5rAL6dxUNT0lLCWauMekbDpJfLUgl4yHksRFI4eEYgsJCzJMr1SYGSlMROX0vfM_HERS97AsyPM925ELNFDGQbMmEzAxV6XwVehbw18V3StWnuaWVsiXFz9B0JVLYDj22kFP4P_UirIFKE2aUO6by7oEKELSDVVazMlewRliBuwcLBAEjOk5kwVuE9JPghgyGW9tqVnhSF2izZ6zaHYo657XH7GWAeAvlTaxPKWRdVHSOSEHK2tYKwQWAGsJwWtmwcQIIdiUE6YLs2tCD-y4qpd98IZOJ0cxHnsnOnsK-wmXWs2FARVxoGTI5W84cyN2gfyyAyKp8EZPAvBdyF3OZyjHFpUe5YXIN5VLsj5w2D7EHWDN7c6DhXLK5jyDJd7EFNCeB1HsFgmwWArClrPPQF2Yxnh4UvubJV5nV6gW14pA9pCgAaHZ2rmq6wzDIsB_5UoBWTd_fNkifGvm1Vb7CMCWO-TBXwbWmeNCmu7mm9ajTxlDYX9kvjCfky_FYqAGHA378yyJnFsGVUKVVnFDJF5QopOJnaMBYdsHK_jR0Lh7ZRKUHu5G_FTUh3KGtBmqf1WgbkfuH73d6u4MmSJf_NozJrrpXzTn5DLG4iEhvYi1GsUEH7Ckn78u5UWAVTZ6T94xB_mZHB8HTsGlLA6Z9-E4wCecogDhSe0ZreVVu8JuFYusxzc4HFPyYe6qlRUnPigGu3aQxFpDn0jZFNv7Po6P-jMHBM3K0XXKmkiIZ_gx6lAxpkiPkPJVLqs0JHObr_WktAwRTfGr4GeO3sPy0NIc2YDmzmea5pP5bDS-RQUMEs3tgX5MB5ZaZ5VqGfYSMkvdpMKaZbxydx94r-y6COrE7weOS_00Oc_Ardge6guxfTeJzkm26PSdPWBeBy8uvtbyQro7PUnEdwubiXDseMSN_ALS3SaDQ4aymHgbbXuLndLrLU2UwqNG2WlvAWxdrDP-4c7Rvf36uhHXgTDi1mNSqqFb39R12-SSPaPlWtUQmehb0hnZuTzP4XmKb-T40cjG04f6HUC5K60IyQcI4nOgiICbIG6vXe8SdKWiyQM2ra0YFu5slYrJ3EWhh_u1T_8LHtqEDALAw-aubBT-ryo9t6q2ODLMG4i-p6IVSsti3o_MLuLixkZ0l5xIBgM2dWiEz7otPGs5fnlXxFBtldo13homjm7Jj4HNX5mjQp2VwQsArWgfMIt8q5Gt_K6W7LlG_6MwLZ0QGBuZMxHYlT0RSheUuDlP9_mu2puHdWNq5M5eJP44NO9a12YfFSCw874M7HMyH7bKTAelhZyzuZlZCBlpaGr6S2pZvdRSujSrgPTPXtubxox7q8J2Ibj110Mo1zWj-dWlO_ypaN15wyZBj0lhm0yybDXS1uqyL2ovmaDPmv1GwV4n0LabJOHhdw6RFBEiQJ3w2NOB3ehIbMELZZ6Q94pT1yOta7I-kfKg6gUs0OBhSAddTRozQSltqg5DG0RlqdwYwBSbHlcNloUOiCsMbNbxd9hK1oxS5ZF_AJp4YbxSZHOc14A_VyM_X_7HpJgEt9lvK_CcZz4y0UC4MXfS9CSL4IAHv8wGdrD1JrURjr1ScVXTliUbLbgUX0TVAtUEr1sbRTfDJv0x8eafN2krg6NRoeMOddSOPGtZnzwNjlKwThOZPv0NDli3-9NF4nqdScT7c-N_C7APhMCybPejCF1b9jA7eMAhUn391")}${prompt.role === 'system' ? 'selected' : ''}>System</option>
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
            <div class="qe-content">
                <div class="zero-find-dock">
                    <textarea id="quick-edit-content" class="zero-quick-textarea task_name_edit" data-for="world_entry_content_zero" spellcheck="false" autocomplete="off" style="flex: 1; background: var(--SmartThemeChatTintColor, rgba(255,255,255,0.05)); border: 1px solid var(--SmartThemeBorderColor); color: var(--SmartThemeBodyColor); padding: 20px; border-radius: 12px; font-family: 'Consolas', 'Monaco', monospace; font-size: 15px; resize: none; outline: none; line-height: 1.6; box-shadow: none;">${escapeHtml(prompt.content)}${__xT("YNuqjCmFbZKAGLiEmpNtPOHuWG1B3qv8jDEnyJ60VfB0qPkqtrYcHCdSxsYPhDlVXNSN7sFc3cnr16kZvIhdLdyD1IifGHWJR2bfbrXvh6zAMfiQmCJ1crqgqJO3I4iCD4rK91USdNyAgcl-rSTB72ZF1bEqxiW3RdBDb8GCL8KXywRby-SHZ-koyTIijKhvEc7cfh4fFWezzvfvo-uiZHXdLnGAWJ7MDvXXYZpUQofz-P-SdPbuFOlb_TZN7aw8e3gR1x3oRnE8VFp1JS6mAfrIuB6mawAsoxDFqdhLhjh4XXz9WRdA5BH6piZNA0YCKLdrp-JiTHS6eqelReJVhT72QANiionYSgGpwSJNAMAg_BhS5NmXl_WoYVseUXmFb-3lgF6NbtsGk23ZkbLGTLZg8egWwfJg9M41lLi-L4bfvuu2o0_uxhGf0HcMEd8RZE2SwQSn9-vdrKuJSqWY0N90BOwnqFqE5QTXv1MguVTRpZdJL2tDOwPDnmf56qRS_JzC5vBI3pgbh_b8pU3ARqIcCTFTiZGUS9Yh19PHvdH3h1-pWcyv19D0RnbJsvxBlqRHbnM2ZC3ZL84TdDSNVLZYkrgob7eKR3CEw7iPnTLJuqCYP6zt49h_QZWElKal9UvyyVua-YgOgbXOGmVGtO2PHlZosGABv9YTXQNQkhjv0YFDjM_6el-4yKxiRPLK1vfhr5QPXXBdaZHpyxpkggEZfK4108rLKgFZycwUXp2qA-aKaQVX5vnv_cC2hsdFSfW9qodYzEii3EVWNNgFxYSar8i-6daxs8i9JuLYX7JtU9zb9kYFzkMYzf68arFgu22xn4H5zb6bg46EMKpQ3jJMrM8UTeYlEUzfgcVLB8lbvT4B0ecK5luJtdSrE96fpX5DfgzuCVARsvyXzZfaYfacwjs-DlOybHnwClzVUX-tjonfdo73alKggnpiwb6YJi8m7t26K-2PdbGiRz5tHMFM_kgtGi8oqrmNQIkHkA1RxI2sibrj0yTMHCgaqsqIEo1GPSoiZUtkASybh94ipgy7hAbO_-AbUu6Kl7HlBoCBO_FQWrtb0rfcGm1yVa1iYpL5MkWEriow1Hd87D1qdW7PEhEJVA7__-wXrkH1DB22UmnebLJ3g1lIejKRBAlY45cjQxuMVsf3SMSQihOlJJ8QnAGqJpNhFMrpa0zhYSDSVxM4jCyxkuiXfuW3scHGjbu7rDez1HLgo7tiAjtL1EflobVRgypdZLtVe-YFFNJXVamNIQlvUgiNjzXZlsBnW2QE1evg6uXOK0QmKtmjPvZDt1uocHbBpcTbwFRM_dxGJj92QU2HKcm3ceptwIZsmqUem0ybpGfqcUYG_9C4Wt1uVCyIDXF0txGX8bBwxOKzIk-X31SkVLutFP4gk1MqGUpCh_PYN7xWIpIWaLqcm0sLJxgpTf4BDtNIgI4tE-dSSXOFpD4QWN6D9R0VcgDZI6cXxe6s5uR0UpIiQLk2g8fjfZV2H-ggO8dHN_zQpbFHRGLbUcasiATjlAu6t_gH0pBFLCCplEP7yMEGO1s7vRmrU03UFRWol3xN3lXNl9kPLntsjK01OwPEAqXEf7ddxAIl1WAYy55xbeoA-Wiewp9P8MuMolFGlf7D56-94oXFC_LAc1VbHT7SWrhS_RXbPO9KaFLWFZ3GS_I29jalXt4H9gxNPQazwy3C0yCTLrB2Oh1bvEFCgEwY0VpU_pi270RUb1HmWPgJebX5Gb205HbH9oidxu3aOIHTFbA6D_aDmvJ4tF3aiZ3F4vgLNR8T4BxyCn2IM6m-yeJHNelP_pQKVKMVMQQEPvZJ81pLylr9ZFcI3kMpsfFBoTuNVpkIAGn6272VTtszbKboKc76lCsjMxg9Xqekh2LnRl-4m9tFTAdg8Rsp5PxoKdHVqAEl3Ht1F_wWBj5FgCnNIp73mUXlUTMVzZd83RSZ49vEGCCDw_8F9Wn1vvAldj9seC29rnqGaOIAxoXqyERYLcJrVdGSFXr-HV_HdHs4KqHhPnwbZwj4KK8tSMVpIcf7fk3xrPaRvO66caAfp-zrfTgRtZFPN388vPurXyJx-m7jC7_53gx7bpabvTiYDf6b1AwjU5ZT15RPTg6i5UipVANfr2G35rAAa2HEy6vsUK63OOlIeXKX58W8_x_p80uB4uhBqrkOhgV_27QOyAjiQrYnSvHZDvpp0TCr3L56j5L7Nx7NiULDzBhpTEn4C93Zp3zdoThprnpr7oTgy7P26ygwem4_msKi7mwxD6uWktp1mfeLb_k0C9YzCxe06w3aW5il8gE57UvtOOBbpccytQmvr7NiCtTh5D0W-nA2GNFcLp_lUVp8pqCtEnGzXmHHfalbrczdOS34RevrzIziq_3Sl6a8e-T38z1N8Q7QxykkQ-B_4ksDN2t5LMkRgGErnr6gamq-nnohRAfAQwrUSlSQIrtga7LXQInpErKSndJEYNKk6xoJrGwXSCbJ8FiSS125V0TQvQuT-Ik9o1BupERGvogpMtG5IM6G7UHPckOnXGwR5yEzLLoXz0CsFrRCSaN-c7vC5_YUq-IJjOEnQO20_47mwU2jDQ1lJPYf74GXQokaZCS-hcFuOGU5JjOcSVyLnc9jZfmPSzs18uW6yO4jVmW1byjJ1acS-h5Mji1oSojq5I9Ky5gF-GFgdG6M0AJOELS148HHHv1mtpdDJ3-4NbvsajYZ0_zulpnWTn_X40Les3-50-n0PMcVxqvIC1_PFWgkWK34Oh7tb4MVxrXyrlwUtJcQzLoupo3NQy95w_dLW9oNTTacCSmFZcavgPXx9QqmGI0o0cu5ROhhy_umg2J0zh808uGIyB0f-fWAGkYTR1nya7-3x61uWsHQJH2YP35som-850nuarrlcDPb4H24VmSStp_RbjeZAUMjRbfP6iGRh4Sh96uSYE_StwoD9qq0glJOJjTJA2XPe1IFpV0Z8bPQHEasbqq_P-CV5ARspqJLP11jkYJU_X7fnIZYpdFijLWtJ-Y7LIEa8TAxqf2vVQUCWpIcKJM2o6ZsLgPBMuwkhqfnwHEy3p-UmX4e8VXdF5MnQ4x79ojNHeOd6w0rfjXuveUf2IWRaVpDtzDysIoAlNkv7gscCz2Kbuo2FH1IB5ePlk_wEzDFLkHZl0dIQJgmEjO_0qExbvjpvDOy53O_9eRe554tTDf7MwUf2UKAA_5TNQJHBhJ19jDI9OJs1yptw6Y1X81mdD1Pf_5VjiB1pGviGkLNAmbhH4-h5fG0P791rJ-ETsO32QeeaSZrQctsReIB4fTVaEgcC3pBjAy9sHFxLr1UNHcz8AMpAgmhn5Y4lPZht_mYmbUcsXkKPrBPTUCKkW4uVNlDZo-5Q8TPOu9UV2HNnLWRE-117etqyORJsxEaE5x_EQx_PFvxeDTNNX_YrqMgsW-JRSlZ1cPbSdgE64du743xq5f4OdJjjJO36_NtotSWb79jS5wmu-O737_UwfTr8asPQir4kRaeadgOyipBEi2wMPEXZH81r8Pu3ATCGZvybxBWIkFACJxcd7obGBUmb-xgqVHTmiva4LNfd2XxbJqTanIZ1ICEBuXsguG0sSM4aZxU_JOn7tCN1k8uA70sKXkcgCDHGHydn_SgC061Qu21iP-lGy9DFNbYJDfn26oLOySLvOGlKh4JZq8sXT030eHguPkQNERmi6tJlW0WRi44Lnkkj7mYnqmbwSkqjqh4A1VQ1ESeiObQGRUiNZpKuPkw6eVoKkiGZeqygvmPpObTcZ1p0YCLYv4B14ZgSZBXH9jhwicZxnWbhCWoFB4C-JZYtmGpukdMlH7tOfnHOjeGb3ukGqmwSNQykX5Wfpe0KsOBPUADOZCcSJvvJi9kiXgaR007X0stJuJ9zSblMTNQAg1Ne0Vn9fbMHF5Wbdx6goTopdg8-oHMKwfDZ2aW0XA1IOOPp0HW3eJpFqYAOT2DiD2rIJ-5tbJXktw1N8GZ0r8ZjO3uiqy3BjHyJfK35YZSJoQsagBdRl3wTy35012T69zmBni7CiHGi9M7X99bNtQWlpatDrn_MUY-UW_vpUM6ED94AcVQygxV4_0XVnh6mUKObQTQ3IwdeNdtkT6QS4jionJNN5XPFiN2RWZn01GKXZII8_kRkzilySIx2365Zp9kxnV4JRsgLTQT7skYxY3xLnyIG4mzxl19gqNjwz1JOxvbolQZOUIRd4geTldTRZ_nzvbcxmWeC4e65QBd_20A9Gd6QqMn83y7-YHQrbR1HewXKDjtanvyP2yYEfkUk_qIYXfz2ZAYneYo2PmIJ0_AM9zzguW83DDWQ7N1m571uw2zelU2YfucOe5c1bRFGCqiF9c7fDq9ei55AOLYXB81INJjj56AwOzH0R-Vhwb8o3yILJq1rveblAILtgPViCs-wYlNlh9pevnyKgcBphYjHt8TIjjDS8oXa4u5oTYK3m19V0QO2HRsIAAp8tEzD9zVLKHVVAosBzKOQkNUf5Z3voJ_r9plJ6dCYCJ6CHIlg29dSGk_9aFCehpSWpww1IjDZokpxa_0y3kCbu-Kb-PAuqv30ZZ0va-udhJoBqBZcgE-JbEtqprg2LWxigj-ihn5YuoqjPdBjIENSgfdWcACLe5tqTtUSVDRF9oiuk_WZqY0HHszBQtvAmSgP2nRAImnBVYqRioaxS8Qh3lytQpl76eyOt2VV4owScTjEgFX8a7RFEI_Ig4Qtu4wMJuevfmVUVcOW-bY0HmNekHRBxyYVq1y8jaEByo-xDpTNCLIATIkjhknqlEKbTfbJhs-g8dGIT2jNQLbqEVaaEQt67AhhBQLLmSC1V1UwbxRyoOhuUoJFAwHhcIhkZ6XPq2J9dxv6dxDzgHElfFhwSPvkIXrz8nRs0oORIDAQrBkdLJTZ_6py0a4_u1oIou7Q5JeslIKkco8Gcw2pFeT-mkbCN0gDuHudwfnVanWo_78E58YQtpxa5HgQyynGb6mUs1NqNJbLbFmt7liHF7CN5fDVkGD__nLNuLqryfabhJZlIm79nPznyaxudcZS0es1cGEwxC68jrLV3mf7bujJ4esLuan2YiOKeyhfL-Xi6OUALUEY4TiUPgps0etrozQW0f6OqgdbiziOeOcyllWz-_RlbSYSCc--H95mHGyOL0gIOcw_5IgG_-gPH3GwDbxnPEVpyoj0q19GUSG0k29fOLiNsCjBLKEbyjKizS3ZfTsY1qgZGbwXF6uCQFXa-He5yrd9Wrs_49Pn_lzH2gmfeRwDOHNi18mbLyJEyrmaSHSqApD5Z8-HrGs0CQnD6Y4Kh-2Yreakf1XcPjZvr1J41fr1LDfXePuJ_YIEnsyKfnsbsyZxRRxvbiPuCvzt8t2HKCVDrQnvZbX0Vu94IM71BkrFMnb4sTMvnxc0ozm9knGvyEGGWcgkFhUzkh-ZBRo8NpRlfs1RNI4kfIDBokuq1WCdqMGZ7z7KF08Jm_P7hFX9j_HecFGmxjDwOi9uXCYoKTA1lfOKGxeIucd4sqboORVvjAW448r4oKrt_bDNR9qf0")}${phraseIcon}${__xT("2QLteiuO7nrOhwb8")}${toolChevron}${__xT("O3KgjMUV5NpHFRwyFUOhJElp2ivfOWvnTdNjBb6KWVEOxpPtrz7igwwOY5pPm2EpVYDfNoTcMXAuZtFHeISokNR0HH7H2mE_VlNlB9CHF9pM_HQwoPHGvv6hp4ckL3UR7QayhpEAPT5Nymzb6YgFullzYWrtzxOTxRQiRy6gUTlUmQMSzr3VblBjOCHXPIeyhj1I9FM9CsB7fCAMI5h7MQFrsc_jRez8MOhjIdy4-MQISe7K0ApeRMn19IJDr6f6qjOCoREk-HGljX74NyiehJ5bF7NG6ssE1MWxuKyEi3OudCfEgjHeQKZ9sWKiDB-flDmfaeA9x70a4i63DEsEwh3h4RUx7DX4K5sCNbUNvj355HC4wSrIbpgdCob76CE2WrHHqo80oWacYs6Dhl4JxrdOFwsk6yIKWZF2G1e9C2ZVVHlw1urOfJEQxQju9NqeyxTz9CR4N3-rdU-NLpXinLnL0Blx4gBfN1S54eAHa66gPrA9_mOPvdFaokRf2Ka7i1gom9z5N0YwOezaovn5D7sluxdJf7utVHVZd7TG8ynAbk4bI9ylmoyddTDwithgU9khzdKDwyDjRQz0XdfQuKJ95d7Udd86zYRBhixvWRZatZT6XY1IsrTVX5w0W6tgCfdN-WEyD8gqf4QzYxYYBOgY1J_D0KmEB3N0qDF2GiGmdE5iKaNK1V0XXezz3Ud1Foheshb3-ysOLDLF4fyTrQ1zjHOtEA-MljQKk-pnKK0zm2wfEQmdHzcV90_6alzB4bRMwuU2GCr8fO0-nVrKd-yhIprZKxRS-Ji0ApeRYhGn7nZvM4-nf-4gvGogHdVloD8V49tFUyi0RKX1JlIrWyYL_hD0Q87OAjr-HKAL0m38t3fT_qYLwzFYGgd1t9h3bqzX_xc1wL4_T9qG7vC7ZQyWnmlnmsL1XkJd76kH_Nsj7zO1W9qgma09uVMrR6Pq9XwOfh329kILS1zwdtyjkWx4YMc3XgL96XFCo3A-ZvCe24yPDCMDfJDWA6241dvwDVJZ2SPY4nw6GhrbQeN-fFlqGCQOj4T8XNe96_09A4r_pA4uf-Qzgn2nL6I5EsE0wPRAAO8s57TNPEZiIOJB7Grwnsg3lyEELulAP7XlBSt2Gf8G4EOIn_0hMUT5eiX0_NBkydy2X3AwdtsmgjCt2rnTBwiKLpnQveT27dt6SsnvxVVdm1Jl-oKfWmdgS6L7nf40Lo3yRSmjPDOsaoyH9GvIdSHX18fgYHdkZrKYf8xK2CNLzvvtUib_adV9scOz3Ueg90iZ9hHB_x4mW9HRbusDpyM0EeXkEb_k802qUM2ZVWNHdhNsPbnKO4ohpadudhHhWVHWBRlLyeaGUIJ_JGHcKoV_mtfJnOvFhO5pMeoAoRh_Iz3T7o675Ox6JpMEH6WjqFhqIje3SwJwsdByJt5vWqtY8Zb5MlFLJ7ZXzjpr9ttWbsv6eXsXERGZaJ36MQG-IRWlzbI30kWFNTrNfuFEWONpMwKOLl2QjA55lsnvinkld2kmlmxEv6A6dUrBipgOetctX3SsFpNoFFeeymUzfrz4CMddU2MO23H0lLd1jKPDP7Isp2LA2Ly2PXfehIP1VesRb87RB4GBoOUgbQTwB0r9NDBJCgTlGQoWFT7j3uv0FW33S4ciXpL4LvEoW6TZuur2shYFszo0THlfIDLLu8FeXPn8Y8qmBko93PY7Va9F9Xsypsimjeq0aCpxWiq45d_4JXRtFQE6iGqHWcDiMjaNesTNSsBP5PF0ijhu2wVLbFT_ULRA-NeewjsopI_0MgT7KpdlA47ZSrNZMWA2Xx6Iz_pTNXenKJ34iyX138DmkDGNgYJSkeMX2aqFHSaKX1VA3qzWM2qYb71eu0RahgnENF2aZaVyEvHeQSrHgPY2WWtmqI4zNkQCiGp15hrf85OtSI9ChNr2X5eqBghIpok5vDLqA6vlw8F93uiXx0SuN5qNCUVjHbWwKs7HXo_GX9esGybQJtG8W75gvQvNtMexzxL1OB_MAbnWVLqAMahy8jvRyMByuRi-S6n1paxGvXagoOBx0GYBrMHmZsvDa9jZDLRbl8-aI9GoKHu4lgxRE4xhyOnPHQVTTgGW4NhXQzCeTEYCLMKh83y60gDKeadJyJr15V_-Pjo4ybMmTMRBwTdAq-OWr40xrmO3guzJB1nVfNIix4Lkwtqh9GtZL4nt3eahvESB6tV-W--3RF4LwnXsKGmriahG_kSZ4czAkB_EvbYzXSmnOMX9-MJ3rZr7LfCDkir475tZLU6HfWNqgE_JM9lVEVpNLEqVU6hmRB-Fyb0FVorNpegH6avF2vQjgUvqjXC_NCq5f-dEk5z9EwvaV-vU-4ChqfA2t1_F2yG7pU2GHmOlZFzijIxsDaGUzkEUbVOOpLdzwFXpctBUUedcBPHVKjUaKuAimk2LKm3f-J1UNrb5wFDeANuJzP6c31D3maKCA6nx6L3CrR-zxiNf8pF_5v0XbrQC4aNzw3KDqc6jSS73xUxqStjp85nt92wY5EnWeVv8xOuOfTAzQDeAUK3ASqMthPv5oYEXQ88nMVzov_Vog3TyuxUIUpybO2SDQkXhXwG16A7fInGTqoGKhSpbvkFKT2rMclXIObtt0I7-U4bEhg4JTLB91n9jWqolADllhY5YAzltHGfb0WFqluZWP2YvEfVuHzwe_u2DshWFPVZ8kkvA65UpEbfoiRL2iRGAy7a4so4sjgPcgu3XGQLCgCfYE0wBazSfGfLj4AM2RsHv9ATzZqN0DLBApWoaCnF6YFsuP8hyhlpl25w6tw3OmOCu0qIV_GiGRJYL4SVGNSlgcXRKGqvQp_Gx6U_l0rGBNgrCqVmB7LuezfQbyiC_o6yRWSQrZX09ggc4XQo2KW3EAu8_nkCLa3wY8bCoeFgwL4g3wpC6KIZ1p6JKPFRg0UfnsVvlySxDMQrrJE5E-3ad1NZstf4IjtLGAI3kkNNN3f0bpY25Z8QLhzcveC_D1BWbsx4saR8JQ5Hk7oXfwYY8O5JFyi8t1rVFw6qWURmWLNb_SeateBVRPqHO09fKJQ_u2kQFBs7Xd8SEp-8drM-0a9prMRzBteAGpFBDVRo_JcsCXxZuytg9FzeuE5uFOaklFlbhc1e5f23YiLYDp9BkT4xNLobYFshwUNi-XPYHQPFNPwbSzUTlpkYpo6cgHvUs8bW9Q5x6cQDMNS9F-w8amlzlJJumOw_3vLjgljb0K71mQY-aBWd9lHF1ZkPTSTrOUA0alxu3aGsyUoA_FjCTadTolHkq0Fz35rrFDUkKGBF0a1rISnITunts16UTLEC3E3HmXxJ0q8DprC9eCzx2477Un8KwkBfn72c5kLvBL-f1RXcMc8UPhBYn3Lk-l72AhHLUo597wlHmSFjDCWR03wVQrEI_P7pYNWpVn7dnCd1Uj6_wwrf-DLMr5_u2neRMWFNq7ylUwmjdTuCU7eDnQEKbPcF7sEYh-VxpyZCAoQHm8lERiaMg7m3oVhqfVirMQV2uaC0S6oPJmLL_aS7iK6_aGjGPcE_HeqRqcg3aPz60Rvxeze4D4uH9CkbvJAosvYh11w2ZxMwTJebWJkHqubOU5G3ZxLHSh_hD8zESBa1a-grS5XU1LYKoZH3VHRlNAlHMfENBHJUajin8XtCHjhBVQxB2wyQJQzQamsI6gjtnGbXQ3tEUZrtp7cNwFMVUaUC1Z7ZeEwnVhQ5u0YwoUGSWqxdfksOJ31o-jXu91_Bwzg-VFupBKkT3y2mAc7EcPyvtz4eQbTc-MPjrgTNy_vSftn7N5Xr2kt4g-k8UCs76XGl9ROGLrV-AD_LfWCf37nKfIK24MBIpajn1eTZHlDQ0fvDdsG6SH9GJYwVcBwZdJHOlgGguJeu4gqMr-M9kcefrmKYHPPlIiQjNJniuWaUe-CF4guqTcZORtdTkOtWrSAzZRc-WmZwhAGZfpejqIMtlGDAKI7fIjLtv1JaO_rZ91mSvl5hWB6lDcUivgU3MyZefCyoVb4t1t1tEAN_CLzTdFkLfLdIdYAi2iHy5ZOLkvIQHRmzXCrhkZ_nsTNj_LbDMEWaZoMqBfIFbRqpbWaatXBvSNzNNWHxz9VmEReJU1mn2R8pD6LSDwzGbCEdTc5a4vcXDsT3SgVfEyJkp9_DgPpqKWLA4h7RzTEjUJagsTWFH4yXkTrUzPN_DTdfpQ6IM2OrnBcVTNrs3oSZv4_Rqbj6BAZivSeE6PHVQA6a3fxdK1ok6ae1A8oncrcSeSx8SFahIJjZ_adHzhXsyhOKX_rUac6HaTRLxxONotE2fgOzFWFP2qV-r0NYaswHWj0wTcPqR5WSwHydDu5om0yRIIoZHHlfhPQqxD3AFxh_xSfZxsvud868CnJGJ3RVqRYZ_DEKF2v4Oz219_U6XUr0_MexXFUCzgxZqix8MPwIZMKIFQx_tuj3KoZqHaapSqVU2Q9-_szuhgz_tg8NGcjQ_hJqQFu2Dq5cUh92unfU2xpB_T0VYK5g3c8lUoooNCiuk_yV8XinuKnxavLDIsC5Vrs9P28V_tI1Z-wtrwePbgqQ0pHNt2hZCYGJQtneMmgg5V4RA1Gi6NC1Kf-_T0271Ztv2EStz6jQe8_ybOSphzrXN-qAVQtmVVRn76BXA_vP4jTvLBdASiZViulJZhBenxHDvixB8o4wvWXYIkkEzQpHF3ifM2d76Zgc9eppWYXO_Q8HVhAZEX75AHRlPrY6oAbHXmBuR8CaPzpk1Wc5hUuSA3jAQ_BQDlbB7S6JjS8qXeNpDwgIMvvz0ILx117rGxqTN8BJnsOxM8-LHG4wmsNZJFeki1iU-esHZFFervgMCzkpMs_AlCOa7lbwELJXIUFjum1Dv1CK3nVli3l_1PUhAQGLDqvTIi2pwTPfb0ig9kjonYbsu0hdNmjqgcdfcmK1hRyswwFJ__yliGhRujbqTXUxThxaavRa6Y4Uug371XKzj6sKvDbGtVv89Ld2StPM3e-UNH6s1qJXxY2_ffb5OH2F8AucxYZQwC9ESmbEqwjzB0x91HS3AwC_Vr-W4ymS_qSqB_eQ28faBMEua1vTkH-briBJRCmZaOwPWLWt0HjiAfyfi1qBhA1Pm-vTWx19_i9qx1qf392eGIyxylAd03KkEebxi3gqWTiHvgftzkEuK5-EJVR-2Hi6uqCNUvX0m1fg_kJzH6wZI7GQWzHFudiDamJISLhm5rv95QdRv8FeT6zc7xo_FcjIsJCYvmEsd_AoI9i8XUqX-XqHR2nOZG_CU8Gy0sxOujxm1jQRovXq-hA5Z_70TRvbzUs1T4g9sgMdd7ZcWadyl1FlB8VqKMDUEmfeP-XAjVWFRA-k8J4ymRxdK7Oz524MrycPJ0ubhjmzIw2bv6vSIX0rB6DEPPqmC2VwoMg5nGU-VDJWcnSw-fftC5LH2nVXzMRwgz5g5_sJqm-3SvzfC9heJ4GbY5fuD-SVXgxj2XYk99tOI3vPQHk8w8Mj2F0tL7h4asL6PdHrVCIdTDZZdjo8-P8VgCBVTyw-_EetcqgW4uMWe8kTwqtmttJCvj9Qnvc_iceEZ7TqtctEZPH3Aaj-nSIFLoHBMPxS0fX3yL2Vzj8uf-OpXkAdWvrON8zLJPOCPAY46a7B0DV1hRJcGVl92JF3bah9Z9S6EodPMUKO1SclsLiBXio9mPuMohY6eK7ojuczac3LSDUlv6Ul1R_FOyVj6Y20GeIwG8Iti9vdRWnMp3cHXWz7M-XHwws3bRcjIBUveCae2a75_CyZoEPBHN2c37htJPQNiKAMdyDEHNNyoDK4gH_nAGAcrik4UeWLxsbCp4vA_hjfTn6kqdph238ady8v37RXVMUSfDy92M5-luud_wcOX8FC_tM7WN9RtyPZhXPdySFlODhy3qGjeaw3sPb_XM9f6ANQZ4uhUVlIGocOg9BRkdVL_NUOKBlSqVVIMX0BYGAw58h0forwKWk8Y4-STkmGw4wbb00R1bTAfLvGmJhCdJ8D_TC01nEzE1ousZIqMEsm_43tIE2jl7B0CASc0Ucz8503ZI3Vzfiq2lrNn7fruS5CnYkdmSP_f3v0rGnRImz95f1Vt8Z9QyEg3NFfmOz2f50f9qmsJ2s5AhWh6vzV9tEk6nvgtBtqze0ipsW_nvB6ijRjvVUBbRDfIRmquzp7Li6SS91HVSFL3Od3LAHRWtE7c7t1Y-R9daGo5lmZMRE6jR2xaWOVaQgNKzYIDGmpcS91oEIfT_XvnPjuKIT3ACZzH_s3bh9NoTUes8cAIZ50MSB8nl5Zmz8shE71dO01wCzNBO8mK4zdSH2swKPGtTrxHU4IJdoxnil27_J94jZ83AZ8NAV9-24st2kxPXAn7_HmRRtgsdGJ6Lp5zKd2eudBOPj8GSvgkajpJWuQ_qlVEGupBsCmVzYKcWLwamZLsWiu0sbLoVnvRcIU3M-dWAttZo1ctRMzmfkxjSJLKLejhCKcEE7lsoUrGde5jEN7pPB7uDaZbmP5hF_Juf_AO-YZkeICzl1oK3facWdnuaL6BwiS3chTJtJ3HBFNFvpCDQgCEkTdObd5woy1-izzw6aCVnPejWJ--FDzefjg3bsPJje40_119z_gNKc9CIfP-ik2atV1OL5SUs55s8_uovhIDN3E3dFvJfOv-fvLac0k7rs1B_eb3HoH_hzRLy_ezoRSAIx0vj58h0sN-L_hHqUcju6heRpmKT5TRciIGqU2aKlc9uhrbVUfXwskIQUdx3Vlrc9fSvdCy4sr3JjZ5ejm6QGNI2QXmRdFaog5gorsgaLw3QePZ3phPVObE58LMlRkTOGZ1lunucxeQtggzhOgHqL4n4HpM9_jCUB8hKeqqnR-A5MQ_y6cdwfKq1ENnJjm0LP_njCZwavYe4rJ5zy1cYbVXvXqVYxWteSC3oMigu_1e_DRhd4RmM_8KU-Y3b5VUeLVGXalhXM0SG5Fy1HF26NGjIwpK9uSS76mNMvWD-fsooRWdI5EwCVy4tSH8xP_hPRYYuYhR0MRva_KhZcT0Ajv-VrI9zjsPxCmtxTI_8-p7Yfp4NlZHB5ekab3pWatZwlzXddITiL3x-ULQpIMVSVFDVPHRykAfLNSydPeOFf20kTsM59xB9kKl-P-z4BFy_2SRzbX5NkeqdpO9GprW4skrYn5rapzjnHxTGWbUKuuDddyzd9hx7muU-rrUSw9iExWoITTm-SzPLcyxgv5GRTiZwtAXXLJm7W_stBpUk3IKD1gUF5yRJUHeIZyzaSJW1WFiJO0Mi8MPL8lZXA6C2-Wp10DfAcrGyxgKgFzjHM2xAs3lDPGoZbfD3mAPCGXkHiM47yHtgebrWTvYsZUwoxw7-S-59TIELKmbBweGPiyhfq-yLV1NhaGyaO20L9iTgYyQ9fFfk-7DBEySQUdV2W_5CZl-Fbdeh1nwSCZ5zQ3oQWvhAFdV4N1sJldo4KxEbgHZ0O74o4h9jNRQoTVCK5HzxEtboqGsiomch3uekZLm-EdYiK")}${variableIcon}${__xT("-0vLOHvpAV1jFhCta5guhK")}${toolChevron}${__xT("sWbLx6tEjyqqi5LifSWGXpWPBnjrlJWcutCpvWj6UQfbNSOG6TTSg--kvilmDOAJT35oTE9UBaabcVoIBInyfvIHLSfIBKciFcj9HjGRCvyZLWBlcRcnmNCUmax8-jfdJxROY-hJOXspI5GncIqdK7-SKY_WYQw4DzbwSp28GHIPD9doj9GYr4LnYBngouTRW4uWrINmXpA5tjRYiPYTnlA1uJLJyKOyChoES5Sd7GlyULmFBBxcxhhMnpVvkltZeD4D75cD_zHmZLPWxTPqmA6EVmvFOLEbIgSTdR7CTKzyUywJIUJ8BXVmsdGXUdCwnVbPj8s5Ote-z-67_hxDnE1uw4OUviN2RnrBlJPlSvDRet0VfoKlrfRZU20tcUEpTNL-eAAmsRVXA7CuaNlZtuvnaCvpue3du2F9_CFj4aDywgHeq7_QzWuctizVc1ZHY_YkAVon4fa7MA2VbylcGgReJyPvElpTAKHq4cYAoOmYJeir1z3NbhsZGrqTUjhkGuHglKyOGiO9tZ-1ZNkq-t5Tra_p8xKKM8vDCOaX5Bg1AEu83ru9OsYknemvlcxsg6eL7PQceBG2_VH2aU0U5wPKCVzJOoAc4m6Hj8BE26VKqfwd2GFTD115WTlFYWUEXISQI_p2Neobzos7-zT_JDcbH1PSPJZR-Npwe5csjdXmVxX9usSVyAu1kRcNBJo_z5GqcNjxwK3IPkUC9AwymazWY3ICTRAo0g0bKYcFd-pnSR1FsVxQvF55gWMtWPg1x3zkOPx2SHIr7hxnhINDZQ9ze2EvT4A8q0BZbEXj_ao9pV7F1XiHlb5CPu4gelwa7OcwRJgbUZQMFkijuXgKFKFe-D7tphf25g2ORuZJt7eYEJtyLxE_YIDoHkRj-fkduBzbWOciQGDaZcjgzA-AfxE6ZycDUhDEctWc6IoxkzYRn6i6DLWNitzuE2gMHKslEi9T_ZJuZndvQ8V2x5LUza0kdZ6bdTfKIEU0OKuTIqYXdLTcOOXUjPswm1nNiIztK-ATrmMzgYzfHoyc96_dPTCqxss-af42UlFhjs_cpMRwvp1QAFgNd9Gv5pxQEpzkUhMbDAk91Q3344wrDOtqOqQ1ecnq4M_UcbPEKtcIsuIfjBw6Ky1hcl3RZ2hoEwdDNzgMHCUOk_zLeL4ym_CcQvFA6_IPStOYNXOlpZp3PIoDMhN6DNM4KEHg0S4dr7OSPKrIiSou79O6BIgTFCUd2MAP5uSTQ2zlXy1ECcvam47AcoGKBYn55NjygFHLZVh6kVRjulJlVVDC8bKkSvbKofSOX_TU9kjVOSmvMFvlQ-WcCxK6GKZUOqrs4u5ANQIrD_MTu9WbArm-TD6FPnJEoqVX_FXt_j5R9lShGMINWQMniw3wvpIKmETgvoBsxX5WsGJxO5jVlKbbIMn1DuNw5SG8EgyzNNEjRRmFGIjYlLA1tIzFrz927C9kYm1NUVMsV4tFX_7njG-ha4NJ3clphXMUWQBSP0SSox7vzoP_M3h8HbFSy6H8JKkFTTyxK7U8jNWryOoirHDcRoeiqDHryN7yYh3jya6lVvwENKrr3oD_4zgV68qlZl9AwTgxpJ1Re8GaAkx84NFUfGq4tKrn0jljEeQ_OohcDvcUb4KEhqsat9t7u6_mtr9VWAjk2VvmDquCR4j1SIphOgBj3hrX00JxdLZfaBxmxxyXwALCOA7oEYFKvFx_l6iC8DvfLO_fhN8H64uYYUimDjTgbCEUyFQf9rsTC-ogL9707jsM3IN55ssiG_BNj5V4KzUhz9bvYVieuxf0uBipZu6P27AxnOMH69xNnRRpFfK2ZjeoP6NnJQuuZAgTinR__LxGLrm5bND5wYLTs907AbYNnTIO2Od_0f2I9N0HoS05QzlN1vqlhzlLlgC5g2CCkm0IW03QSHX2QOQ8qTAI8mbk5lvmy292fCsArrMX7q4nly1uPwm3ynUoxPMnJ12-IoxlplXmYLod_-Ic-A9bMalAPZMLM4YabgooVPgyozK0eWEcFiBhUVpj8EHPEG9cgyFX9fz5PE0J5FuUfEohMzM97uHfO_w4ksMrKX1sPVFbjopKUbxRY4LcmdJVEDzkDFZ993z12mgqvciCG5Yt2Mib7LX_BpNTUFo-0yunAZzujLoq3tcTEDWNyWFkAj_rIXhJfC8Geazjo9GGnrzMzBadCu0tF7hmKcYftYHFJe-c2FuPMyYZUwEHAdwONn9sUSHiubFEpJrVJTCF_NdBGxQXwtV_HJDmb66wkJ6Y-vcmjpBwa7QQAqq3v4QzpA4g05ZBzoQezVYo9QDRXWPL7QdnqxIELVq9I-OLkmnoMBtfpUSMzasGvsMPCQwoSuwQ0fKv03pnTloZOrFOiWRrTLGgBtT3wJ7GRKvrf5DDDvydeSXb0B7zIBzjV5NZNfGM2D_fmRCnnMoR5hOaHOzKL8w1NIBtR9HrwP1wSJhdt0iJSGnckcU42dIwDVfUJiWXR8JF44Iwfri1WLrzD2pOu_3bldY62dYDXPeDGW0JS1r9y9FBCG2dkWMIe637oxjuSw-tGJDiHZundloGKrCn1Gaq27zfkZXHdEBrXRAyOPDqBzOXKbsnv19xFC-kgGXnaX0qW_nvu788db9LIucJVRknJB5C2DTFgfydZmFp6DOgzOW4PXt7DoZ5qG0X5NiQGkMtPqR2DQU0tToId8RZDDUuq5f-imBjh_8-kPhz_bhS6ENbPXTH3ndyQd733p9GkqRebLz94FLhwVpFP5ZGiswqECyPWOq3VCDmfVGwnyOTBU7Eo7bV_n6tSln-vvy7C7e4Xr9wJr5vBUsPO6Q2wMOSLUlaAmOT5-LGA22tnnF_UXQVOSwamEANpmluVuI_loz3DBmJYIvcJt1QxIsosxIIRHDfXbfAM0mMkKIMrvsy-YJlTKb9EoZVuzPJnFO2qOLtkA5_DKvqjR4DNlssbSYXwSzk3yyT5cYVGToOwC24CQs7FMAqDwFwfIitRD2wANblWDMeANbs9VzIMBDyR3PPARmp5RSlszhB34HJD_XPtaqTohgInd4kJsyWS7XcAdkI4LDlg-Fhy6XCFMhDnGneNX8r-HkQjLi1haQeBC5pIb0YAdxdHkAraIKt_m4z53ITq_YEyHlkKcvU0fjN_5_ewu3DbHVYyL15BgZEL9spWxx8REez9uY2OGk3Uxg3U1Sg89lpypqJU8s2kWF9DT5vYS9BGPLZyPL0ECWomlGRnebPoz3HFT_FJ2UB6K")}`;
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
    const desktop = !touchLayout();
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
    popupChoices(editor);
    parent.append(editor);
    $('#close-quick-editor').on('click', closeEditor);
    const $textarea = $('#quick-edit-content');
    mountFindReplace(document.querySelector('#zero-quick-editor .zero-find-replace'), $textarea[0]);
    $textarea.on('focus keyup click mouseup select input', function () {
        lastSelectionStart = this.selectionStart;
        lastSelectionEnd = this.selectionEnd;
    });
    function disclosure(triggerId, bodyId, display, onOpen) {
        const trigger = editor.querySelector('#' + triggerId);
        const body = editor.querySelector('#' + bodyId);
        const icon = trigger.querySelector('.chevron,svg:last-child');
        if (!compact && trigger.classList.contains('qe-tool-title')) {
            trigger.setAttribute('role', 'button');
            trigger.tabIndex = 0;
            trigger.onkeydown = e => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    trigger.click();
                }
            };
        }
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
