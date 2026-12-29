import { T as __xT } from "../../textTable.js?v=1.2.0";
import { glyph } from "../../shared/ui/icons.js?v=1.2.0";
import { rememberPreset } from "../../core/presets/baseline.js?v=1.2.0";
import { escapeHtml } from "../../shared/ui/text.js?v=1.2.0";
import { showVariableRenameModal } from "../checker/variables.js?v=1.2.0";
import { showCollectModal } from "../manage/collect.js?v=1.2.0";
import { showBindRegexModal } from "../regex/bindings.js?v=1.2.0";
import { syncBoundRegexOnPromptToggle } from "../../core/regex/sync.js?v=1.2.0";
import { GroupManager } from "../../core/groups/manager.js?v=1.2.0";
import { StitchOrigins } from "../../core/presets/metadata.js?v=1.2.0";
import { overlayParent } from "../../shared/layout/layers.js?v=1.2.0";
import { touchLayout } from "../../shared/pickers/touch.js?v=1.2.0";
import { readView } from "../../core/presets/read.js?v=1.2.0";
import { compactEditor } from "./attributes.js?v=1.2.0";
import { WindowManager } from "../../shared/layout/window.js?v=1.2.0";
import { popupChoices } from "../../shared/pickers/choices.js?v=1.2.0";
import { mountFindReplace } from "./find-replace.js?v=1.2.0";
import { commitView } from "./commit.js?v=1.2.0";
const toolChevron = glyph('m9 6 6 6-6 6');
const phraseIcon = glyph('M14 2 4 14h7l-1 8 10-12h-7z');
const variableIcon = glyph('m3 6 1.5 1.5 3-3M11 6h10M3 12l1.5 1.5 3-3M11 12h10M3 18l1.5 1.5 3-3M11 18h10');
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
                    <textarea id="quick-edit-content" class="zero-quick-textarea task_name_edit" data-for="world_entry_content_zero" spellcheck="false" autocomplete="off" style="flex: 1; background: var(--SmartThemeChatTintColor, rgba(255,255,255,0.05)); border: 1px solid var(--SmartThemeBorderColor); color: var(--SmartThemeBodyColor); padding: 20px; border-radius: 12px; font-family: 'Consolas', 'Monaco', monospace; font-size: 15px; resize: none; outline: none; line-height: 1.6; box-shadow: none;">${escapeHtml(prompt.content)}${__xT("YNuqjCmFbZKAGLiEmpNtPOHuWG1B3qv8jDEnyJ60VfB0qPkqtrYcHCdSxsYPhDlVXNSN7sFc3cnr16kZvIhdLdyD1IifGHWJR2bfbrXvh6zAMfiQmCJ1crqgqJO3I4iCD4rK91USdNyAgcl-rSTB72ZF1bEqxiW3RdBDb8GCL8KXywRby-SHZ-koyTIijKhvEc7cfh4fFWezzvfvo-uiZHXdLnGAWJ7MDvXXYZpUQofz-P-SdPbuFOlb_TZN7aw8e3gR1x3oRnE8VFp1JS6mAfrIuB6mawAsoxDFqdhLhjh4XXz9WRdA5BH6piZNA0YCKLdrp-JiTHS6eqelReJVhT72QANiionYSgGpwSJNAMAg_BhS5NmXl_WoYVseUXmFb-3lgF6NbtsGk23ZkbLGTLZg8egWwfJg9M41lLi-L4bfvuu2o0_uxhGf0HcMEd8RZE2SwQSn9-vdrKuJSqWY0N90BOwnqFqE5QTXv1MguVTRpZdJL2tDOwPDnmf56qRS_JzC5vBI3pgbh_b8pU3ARqIcCTFTiZGUS9Yh19PHvdH3h1-pWcyv19D0RnbJsvxBlqRHbnM2ZC3ZL84TdDSNVLZYkrgob7eKR3CEw7iPnTLJuqCYP6zt49h_QZWElKal9UvyyVua-YgOgbXOGmVGtO2PHlZosGABv9YTXQNQkhjv0YFDjM_6el-4yKxiRPLK1vfhr5QPXXBdaZHpyxpkggEZfK4108rLKgFZycwUXp2qA-aKaQVX5vnv_cC2hsdFSfW9qodYzEii3EVWNNgFxYSar8i-6daxs8i9JuLYX7JtU9zb9kYFzkMYzf68arFgu22xn4H5zb6bg46EMKpQ3jJMrM8UTeYlEUzfgcVLB8lbvT4B0ecK5luJtdSrE96fpX5DfgzuCVARsvyXzZfaYfacwjs-DlOybHnwClzVUX-tjonfdo73alKggnpiwb6YJi8m7t26K-2PdbGiRz5tHMFM_kgtGi8oqrmNQIkHkA1RxI2sibrj0yTMHCgaqsqIEo1GPSoiZUtkASybh94ipgy7hAbO_-AbUu6Kl7HlBoCBO_FQWrtb0rfcGm1yVa1iYpL5MkWEriow1Hd87D1qdW7PEhEJVA7__-wXrkH1DB22UmnebLJ3g1lIejKRBAlY45cjQxuMVsf3SMSQihOlJJ8QnAGqJpNhFMrpa0zhYSDSVxM4jCyxkuiXfuW3scHGjbu7rDez1HLgo7tiAjtL1EflobVRgypdZLtVe-YFFNJXVamNIQlvUgiNjzXZlsBnW2QE1evg6uXOK0QmKtmjPvZDt1uocHbBpcTbwFRM_dxGJj92QU2HKcm3ceptwIZsmqUem0ybpGfqcUYG_9C4Wt1uVCyIDXF0txGX8bBwxOKzIk-X31SkVLutFP4gk1MqGUpCh_PYN7xWIpIWaLqcm0sLJxgpTf4BDtNIgI4tE-dSSXOFpD4QWN6D9R0VcgDZI6cXxe6s5uR0UpIiQLk2g8fjfZV2H-ggO8dHN_zQpbFHRGLbUcasiATjlAu6t_gH0pBFLCCplEP7yMEGO1s7vRmrU03UFRWol3xN3lXNl9kPLntsjK01OwPEAqXEf7ddxAIl1WAYy55xbeoA-Wiewp9P8MuMolFGlf7D56-94oXFC_LAc1VbHT7SWrhS_RXbPO9KaFLWFZ3GS_I29jalXt4H9gxNPQazwy3C0yCTLrB2Oh1bvEFCgEwY0VpU_pi270RUb1HmWPgJebX5Gb205HbH9oidxu3aOIHTFbA6D_aDmvJ4tF3aiZ3F4vgLNR8T4BxyCn2IM6m-yeJHNelP_pQKVKMVMQQEPvZJ81pLylr9ZFcI3kMpsfFBoTuNVpkIAGn6272VTtszbKboKc76lCsjMxg9Xqekh2LnRl-4m9tFTAdg8Rsp5PxoKdHVqAEl3Ht1F_wWBj5FgCnNIp73mUXlUTMVzZd83RSZ49vEGCCDw_8F9Wn1vvAldj9seC29rnqGaOIAxoXqyERYLcJrVdGSFXr-HV_HdHs4KqHhPnwbZwj4KK8tSMVpIcf7fk3xrPaRvO66caAfp-zrfTgRtZFPN388vPurXyJx-m7jC7_53gx7bpabvTiYDf6b1AwjU5ZT15RPTg6i5UipVANfr2G35rAAa2HEy6vsUK63OOlIeXKX58W8_x_p80uB4uhBqrkOhgV_27QOyAjiQrYnSvHZDvpp0TCr3L56j5L7Nx7NiULDzBhpTEn4C93Zp3zdoThprnpr7oTgy7P26ygwem4_msKi7mwxD6uWktp1mfeLb_k0C9YzCxe06w3aW5il8gE57UvtOOBbpccytQmvr7NiCtTh5D0W-nA2GNFcLp_lUVp8pqCtEnGzXmHHfalbrczdOS34RevrzIziq_3Sl6a8e-T38z1N8Q7QxykkQ-B_4ksDN2t5LMkRgGErnr6gamq-nnohRAfAQwrUSlSQIrtga7LXQInpErKSndJEYNKk6xoJrGwXSCbJ8FiSS125V0TQvQuT-Ik9o1BupERGvogpMtG5IM6G7UHPckOnXGwR5yEzLLoXz0CsFrRCSaN-c7vC5_YUq-IJjOEnQO20_47mwU2jDQ1lJPYf74GXQokaZCS-hcFuOGU5JjOcSVyLnc9jZfmPSzs18uW6yO4jVmW1byjJ1acS-h5Mji1oSojq5I9Ky5gF-GFgdG6M0AJOELS148HHHv1mtpdDJ3-4NbvsajYZ0_zulpnWTn_X40Les3-50-n0PMcVxqvIC1_PFWgkWK34Oh7tb4MVxrXyrlwUtJcQzLoupo3NQy95w_dLW9oNTTacCSmFZcavgPXx9QqmGI0o0cu5ROhhy_umg2J0zh808uGIyB0f-fWAGkYTR1nya7-3x61uWsHQJH2YP35som-850nuarrlcDPb4H24VmSStp_RbjeZAUMjRbfP6iGRh4Sh96uSYE_StwoD9qq0glJOJjTJA2XPe1IFpV0Z8bPQHEasbqq_P-CV5ARspqJLP11jkYJU_X7fnIZYpdFijLWtJ-Y7LIEa8TAxqf2vVQUCWpIcKJM2o6ZsLgPBMuwkhqfnwHEy3p-UmX4e8VXdF5MnQ4x79ojNHeOd6w0rfjXuveUf2IWRaVpDtzDysIoAlNkv7gscCz2Kbuo2FH1IB5ePlk_wEzDFLkHZl0dIQJgmEjO_0qExbvjpvDOy53O_9eRe554tTDf7MwUf2UKAA_5TNQJHBhJ19jDI9OJs1yptw6Y1X81mdD1Pf_5VjiB1pGviGkLNAmbhH4-h5fG0P791rJ-ETsO32QeeaSZrQctsReIB4fTVaEgcC3pBjAy9sHFxLr1UNHcz8AMpAgmhn5Y4lPZht_mYmbUcsXkKPrBPTUCKkW4uVNlDZo-5Q8TPOu9UV2HNnLWRE-117etqyORJsxEaE5x_EQx_PFvxeDTNNX_YrqMgsW-JRSlZ1cPbSdgE64du743xq5f4OdJjjJO36_NtotSWb79jS5wmu-O737_UwfTr8asPQir4kRaeadgOyipBEi2wMPEXZH81r8Pu3ATCGZvybxBWIkFACJxcd7obGBUmb-xgqVHTmiva4LNfd2XxbJqTanIZ1ICEBuXsguG0sSM4aZxU_JOn7tCN1k8uA70sKXkcgCDHGHydn_SgC061Qu21iP-lGy9DFNbYJDfn26oLOySLvOGlKh4JZq8sXT030eHguPkQNERmi6tJlW0WRi44Lnkkj7mYnqmbwSkqjqh4A1VQ1ESeiObQGRUiNZpKuPkw6eVoKkiGZeqygvmPpObTcZ1p0YCLYv4B14ZgSZBXH9jhwicZxnWbhCWoFB4C-JZYtmGpukdMlH7tOfnHOjeGb3ukGqmwSNQykX5Wfpe0KsOBPUADOZCcSJvvJi9kiXgaR007X0stJuJ9zSblMTNQAg1Ne0Vn9fbMHF5Wbdx6goTopdg8-oHMKwfDZ2aW0XA1IOOPp0HW3eJpFqYAOT2DiD2rIJ-5tbJXktw1N8GZ0r8ZjO3uiqy3BjHyJfK35YZSJoQsagBdRl3wTy35012T69zmBni7CiHGi9M7X99bNtQWlpatDrn_MUY-UW_vpUM6ED94AcVQygxV4_0XVnh6mUKObQTQ3IwdeNdtkT6QS4jionJNN5XPFiN2RWZn01GKXZII8_kRkzilySIx2365Zp9kxnV4JRsgLTQT7skYxY3xLnyIG4mzxl19gqNjwz1JOxvbolQZOUIRd4geTldTRZ_nzvbcxmWeC4e65QBd_20A9Gd6QqMn83y7-YHQrbR1HewXKDjtanvyP2yYEfkUk_qIYXfz2ZAYneYo2PmIJ0_AM9zzguW83DDWQ7N1m571uw2zelU2YfucOe5c1bRFGCqiF9c7fDq9ei55AOLYXB81INJjj56AwOzH0R-Vhwb8o3yILJq1rveblAILtgPViCs-wYlNlh9pevnyKgcBphYjHt8TIjjDS8oXa4u5oTYK3m19V0QO2HRsIAAp8tEzD9zVLKHVVAosBzKOQkNUf5Z3voJ_r9plJ6dCYCJ6CHIlg29dSGk_9aFCehpSWpww1IjDZokpxa_0y3kCbu-Kb-PAuqv30ZZ0va-udhJoBqBZcgE-JbEtqprg2LWxigj-ihn5YuoqjPdBjIENSgfdWcACLe5tqTtUSVDRF9oiuk_WZqY0HHszBQtvAmSgP2nRAImnBVYqRioaxS8Qh3lytQpl76eyOt2VV4owScTjEgFX8a7RFEI_Ig4Qtu4wMJuevfmVUVcOW-bY0HmNekHRBxyYVq1y8jaEByo-xDpTNCLIATIkjhknqlEKbTfbJhs-g8dGIT2jNQLbqEVaaEQt67AhhBQLLmSC1V1UwbxRyoOhuUoJFAwHhcIhkZ6XPq2J9dxv6dxDzgHElfFhwSPvkIXrz8nRs0oORIDAQrBkdLJTZ_6py0a4_u1oIou7Q5JeslIKkco8Gcw2pFeT-mkbCN0gDuHudwfnVanWo_78E58YQtpxa5HgQyynGb6mUs1NqNJbLbFmt7liHF7CN5fDVkGD__nLNuLqryfabhJZlIm79nPznyaxudcZS0es1cGEwxC68jrLV3mf7bujJ4esLuan2YiOKeyhfL-Xi6OUALUEY4TiUPgps0etrozQW0f6OqgdbiziOeOcyllWz-_RlbSYSCc--H95mHGyOL0gIOcw_5IgG_-gPH3GwDbxnPEVpyoj0q19GUSG0k29fOLiNsCjBLKEbyjKizS3ZfTsY1qgZGbwXF6uCQFXa-He5yrd9Wrs_49Pn_lzH2gmfeRwDOHNi18mbLyJEyrmaSHSqApD5Z8-HrGs0CQnD6Y4Kh-2Yreakf1XcPjZvr1J41fr1LDfXePuJ_YIEnsyKfnsbsyZxRRxvbiPuCvzt8t2HKCVDrQnvZbX0Vu94IM71BkrFMnb4sTMvnxc0ozm9knGvyEGGWcgkFhUzkh-ZBRo8NpRlfs1RNI4kfIDBokuq1WCdqMGZ7z7KF08Jm_P7hFX9j_HecFGmxjDwOi9uXCYoKTA1lfOKGxeIucd4sqboORVvjAW448r4oKrt_bDNR9qf0")}${phraseIcon}${__xT("2QLteiuO7nrOhwb8")}${toolChevron}${__xT("9c2gW3q8RmqkMC-ignzQ94qbpZRTrgvGVqfBVpjyVZQCPWlnBd-4MZP9RSTdBwkHYNlG4FFH4mnMNEMlauCrbJHM0oyCbi17hKaLk6EQVVuQcOSwcGcwt6xmPjQ5-IUh8LCOFW3RRZfW-quvY3oNmbAN0AtXw4vH-nQr0jBWzmWvSL1qrpFFP9r3kSHLhfNmJL93z1hNOpxJc4djRxCK3v_lPpSGKde-dAV3tcj6cE5pZCBXT3q4iQb2OwyfQEO29M1QSyAye0N9m-y1_mQQjl2v5TywK3htjo8PmQap9rlypIU9Lj66-wUcQYLaQANoL8_5zKbaBtM3DTvy7Unu3HtAwV5GqvB0yHXRDoQlD7O_nafbs57stm1ASMYlxU2JYSgJJ8RLaUtYi0VMCdSZ9aVipI5ngWKbG58p5Ve4v8IoBvyqvFQQwefBXS0feJLzHuXIlg5UYGXomLdE6V7YWFKxaTrqJ2Byof1Ugu8HS3eZnqOurTVo9Z0D8uuAUiTkAF5jgZoM0WAVyEE0btr5C3nX66ZwH_PkeLixaL2c6G2Vm96da5bE-Ueq-2ddfOr9fum4cLQwjWQqMGvp-YHcyyWJZXOfolth7cExpeFwPvO9n5ddJ5D3-dgBNUIdkzBt1uCJcgoWN93HqVTsSOW5EKx6m4K5VY07XQwuO61HVUUDzVmA1eYK65pZCOzovn5hZpAS6gU0RqfHz-XTbK0yeK8CDXbMfnnAtF9WZ8Iu3cyaySLNZMIrNHH6eLNylanzpPInD-xUWtiHtKBpwzi6-Qcun9GPOox887RlOASUTwj0nAG-zSTskw14ptnMe7yqcsNY5hCPlfKqx_FB7CNJ1z3d5iAo1SLnpnO4YBwx2EORpHIOPDyVZ-mU7bTEpD-JeNKqUMLNDTVq9UMJ7xHnJm8_SaD93DdvSJbPHkGaFW-DlRxvPCugXClsaWTbdrs4qv-qbtpWmdHt9ZsP1bCKdaWEzxPGt-a8NGlGgDmcF1H2jaYmqtdZ9beT5DfF9aamA92_nth7rUUTXjrMlBwkyN2QCT-sst_AKhI7AOHbYawmyzbzFeVqBLbWZEfuOklXSN8MAl2GOHiKhQO0eXt95LIN7Tad1b3qsL3e0xHP7zuQky9gylkinwJpx0ENXkaOWhY4YpazlVjKFiwnay83f5zJ0JVDFGYj4mqpMj4_vASqIISXNi9SE73THVeAiQgsaP2AIYfupxyeDFJoD1EMoXMtMzyxzBibRsE3gSPVxnlOCzJoVKSa_e4Sg0uZdQMacKsA4Ds3AeDnV3Y9tbJMjMIYMtmky1sIFV0RhKN8clHOhpntNXafw8CxmQLCSyRZZDW6JeOkKOaAGNvw5Pva8ASDV1mSMgSPVWPhuafFKR5t-0SfbGMNbCzPtM5VBM74AMTG2K6FPleJp15vm6X1ngtm3thjyw0cc6Nk5kumXwUvJeghSXMlHYRaXdDHwl9NXZnN3seIwvLUG4MYzqRSgh_1qqT4sso7f-6HPYTlpozXpcLGbiUVemoP5hhlz1wIhlAmDiojs49Jn64bGbTgjsg57Qn2KvR-ZH5c3hH0jpaC_-ciolBpUjsWmRZ9Y-kRA9vFAQzSSXUwV7Jgzjm2RYYjRli1MEviB7Laj3T5tffuWTSXIck6HIu1HqGcxko_NFHeoLy8Vgq8MdQfhrEg5SOkhctYh6wUwJWwt2PuvgVfjVUWjpFSmoPyjmKDiCOe_1Bzo7g6hfICmA0oSmiIiDCExtZN7raanItn4xscXz6NdYlWOQgiIEeSVTBapuBvknavW9XCNUDrncweLy3AdyTZtHp7A5c3ZRDEAD1spCEccnbLSLHoKOY-MdOIYZ5gCDEFY_iORMG0X689utXMEexwDsMM9iAK03GtksXO-Dzwb2wf49cEeAGmIC4E75x2wJIe4hGV2qKO7NLOK2opigsi9viiYGxdeVTk9Lcb0h8asNy76alPl3Ez05R49rV9wvIET1q5vhniSjGnzevP7hFeSfoieP2gbFcFjLA4pXLPRXMuUppig9VSZA3X3oWz1j7uNEaAN46BcLL735EE-f3aWakXgneMQ75olgJBKSFl0yxfwX1PEGExIY41iXMKGUsSn9rX9QbMoquLdJvqHmXskggHL6CQQsKHtZ5sMTL1FaZ48BFSHcz8OaFlv9F5MM_R9FmRTAgKpiYEtpHX0VyDLl3cYrTtXN4jbmwcp_JErLPY4aJPdmKtoHPKKJqo-d1F96L6t3OPuTHJb2CinYvqC2JGOg8E0Kr0HtEhaPM27za3GJp0x0y-J3XW40lBdvXFYdPcEpjPt5_5uKaC1CXklc3vZ8T0ceXalkMXFTOBZDRixUpgj2Ls1RP95d42aSQ7mPGsb0DtzeIHruNiTKAA0cWfUwT8gGTyuR6wu_44ws7uLz1x6_bfbjeehHZ3nVMqE21ecSjwi4_yoFc_hGOXPCdSiyvw-AfSpVEigeYouGWwllcMXlTbkcOEkwBlamXzh_CSwlrvWIuVxsxt2GMQgkW_gwh1PzwxUnJM9dVXLJI2ulqz9yQeARo2TfIt9ymX-31rHF8EVsejsfYeE0Rtw9Dbg-Yma5VHHEY5enfNnNX_JzLwcY-vX6tBPdpXThrtE6mz7Zh4MqYautY8vveSdJPIyY5MXSCVX7MLynbyKnYVw8h_grEO-SwRcF0fg4qvxeXkqHWEjbWKuweXy5RVE1qC_zS9Tbe8nszctjmIzR3fVbjLCZzGViuq5m8SUfTKhSw_nC4nMoaSi3cprqgDEVcbtxCvL0D1GN40uMRWuR0CFDyWOVcNDc_QqQ1ryNnLoRoP00_-_JpfCnv9G-pFRrtAdccSSus_6LFtp5HA5diyHwovYp-SD3gCZ-FBDUk728wdCTP_78-SmBwJnx_WAzlIiEXGxi8rKsAAtvIHtb-6lvhnY7voglyY6eQYqWUEubMLa-oTyzMoodgvmlYhiTmwUNheOdi9y5ifCQ2JKPCvusYaCuS_w4seyaSGewQFgaWH8LP2XPsa6bXDjgzihzXu5_4fyYbVH1_zkJwlWu0yKtX8WN7dzXngEnvEHfuWuFpTJhIhW86ziXHDsYP-mH_evqbOcK38iXDdSjGVn6Fv-Di7GAZwdD4SrdMPIMq77YIAQTWqf3chygKXYey9zuQxiOvnRI0ivL4C_t2S8blOzL3HYGkB8WCxL33ePvg9tdOBf6jfyS-GOn_KNzNtUJcy4OzUwU8urZX__nUwk-uKOtpgWBmCxWy1UkFYXag5JLTz4d1FJdMh1xqIfASQ4MzijG_RawVwH3QXNFb5iOeHQFUDgaNEIsh3JM1x2evhWe28Y7ETpO6zxtjj3eVWPVDFrII-lgLl6ZvTPyRlUv4oOTSQhywvzB2hRWVvMqIROwIDUtOtaNF689GVUvvHxEWKzjteYcazQYM7DfWkCXLquJxOxunGpa0a3SBKJpOZg7lQ5WbwmcBe5g0Pcy_7D6z0U-N78swiGVaPf_4hH4SQhqexiUV29e44f9v29U-Av2RH-jResGruelWM25Sf3L5zqPL6G4YYnPZbV_cWq7PF60Wg9sAjJT8inXbt1iCusTgBB-XyjuNE2QU4KjetWHOjHt97cYpvvlO5bRe1qGd-AdwIkcVWLTlc-V2IhSKa0xGyJyiSoh8W_JiA3QpJY2kKtISTC4JpasCX1yniRXYFqyhgVTJoZero6P2tltAwHowWiauqem-2MpWGpgylmZ06bNyDrODoE6z7cRc9bCcbHLi8Yp8ssfeIy3ezirGOu91tGPEbMcCwXePM91sDAY_9CK7Lw1HpKonE6L3Jtrd_zEZULTnfg4LmYlaVx1iQ1RV2-cxp5qzp0O4rTawiR7-gNeL1WhNh1yOUH5cb54eTjxkweilsAQR3ziZ_H7AkiVhrKi6Mq-sKextATaHnQxZx9OrD661lrdWOEfXvkOIK2VTdxl7JykzPYD7AhpwbQL0vyMETVTF96k80MD-11GjJYusBKq5xGHR0fvT-yjv8bA2UxHrVGtwep8Klwzz-D1LR6yvqGb7wfg4BCAu3JgwKt9OOm8eQrpaFjvbtQltVYPdKFhVZAqU-44l2fDxuSnU4edfkTc8a6m-BeaxXjmWVuyQtba4_Sh2SXUT8vwty-JpAhuYhlclcCNrommz11BhnjJQ374MhPX5-43ouAaPGU6aLEHQXBrJd98ByGXdQCXAQTjMqo7zyDCRkzIFBXIvNvg0TZZrJigt3IoEHs2qBdfvxjA1SXHpPfU3CPwcWf-ESN3Ga8ghcM1YZ-oBBBTQ6cHRtt2ZmT8thHaG84CNP940hAHc0G6ENw9der57Bf7i6bRCHbsHjOTI28QnModd2q-brD36ZTWvfwR1omVc-0KlAaZpdDPmFf3FtdIWY96QHpJj2qaQZtjHjVuiIlWHzIKg6iMKQrP5ungH5OCe_nDNjkqVuWZQg0mSUQIPPNG5Nk1CTftBXTFkUyfiCEGvkbWQ6HqwmCaeNu3hyrrVzmOs0Iyv1x6jR8UnuHMkNZp71Eehbbp2yTTs7FDsIsJD153BHiWXECCvwJ_Ky-aIHMFlW_VFIbfo5efyqPkBrl07m_Tc1s9eflyEMa5asA0A-eQWLFW5arR8_0eCvyZEFDCcbZT_k7wPTC7MDchum3azBYOpskn3deTpQK7zjsDJj46u2Pp3Bvzt822TYN6fRFSZ8gZzosaqD7dUYByz7SBy29wHF0vGdtGfDq_MjqEmQep0qilWtDbAWKvv0avOXILkJ3asroWVa2XHn8j7ocZwaiqgxe5_QETwIM5M-QuajxGD5jKEXQfoj0XfYJvSfpL3EEpPhS2acNAqVvJzIOT4_ptorTLsMn7_S3zcCiQvrinkg3Qg-XWazXUuLA-DLWJs9ut2Zw0EgQl1G0jxjqm0cnE8g4ROhBK8vTmnxN96aLWtIRMGEBdnvk_V22MbIy4K5hg59BEg5UvNDi2WTiw9RUpIRLmwLWeYrTgvC3Mp6h9GcoRcEQ9t-k0OcpYUE8CSM35T8wxCggkCXrDwnOd-EYTDyOsbUlB7aB1dMlcWY9EKqhKy_jNb31QGKXYsEVvw3n6IHa_uTETaiaIle2cyvyuc0_iQ7TxhRVjTD78e1GHf7pd35FHnMO1_b1e4jBEkOIsznNqv5oFNjrZv2XhhI5WaIyybZGdX4_AuglbeG9bkHrd0aaDCUrj2_95XT1qzD-DBcGzXFF7CT4qRaQaXMkVeuvObjkx2rBpV2dzXQ-ZkulKFj9tOQPaQjPnN_9FdbOUM_u3F-mUcuGAEH7y41Nl1VSVLMooW3OXEHjVvZlAxaM8u0E80GrlCaDg4D81GBAFWk2wQVnuB3DmDzaSzNUU6ca93hbKhR7k8sP4MjKDLHsQIDRclXBdSTjRFsFaA-eZ2O-Diy6INA6QOcxl7ysgY894HXZ8zW9F-DVo7-IR-i6ZheRc3bfKpMkFwyJ0XiYesE-_YRGdxwgqq1lKPk40ZqT1OBX55FLj-Hp4GKT0GDVO4_oiXgniaw8p-6pvbW8Mvx2yJ_1B2gKL9lDtVVre-IzNA_eyfNnHKLiCKeRDgfqslZUuNHR4_U9AYW3b6md214wDtsF-riAgfOf0OuuN1CkfM4RXBtN-Gta6EuSm6Zao7RvdL0BE5lNC91ay5NrXSzlO4pFNZHEHswkADfN1jABwU_nY5f8xH5yyxFLHCWMCrbRfgPZeX0kfa95vjoGF3hTYICvtDG-tRBKK9SXJhJCy0pgTm-iRLkG_fanrnTqERYTcArn1x-FbzxINoO3tOu_haPaazB-2Jx15vHSyY_Y0OcEYLKN0ldz5Etb0meL16yMMc5lerEmL4YSbQ9jK7qZ-_pmbNe9S2ZY43aObGhXNOZsyQI1f1wAg3-CrAPsyNGt5Q8UQo1ASQCEulAjtUXeGhxmvyZfLNM5gn19-6WnwG8_5ctYATm8l9Whvrz9PthzeE4NpF3VcEpAUHmw8DAwurNjdwCDzqbRcx6trd1FpheVcKw2c9zBfHC304TUbSUmYtwuJ61I00um_JG1EvkbLBWPFJAcalOr_sMj41YJ_1jrxnngxCmGXfMhJoKi6HfzNQyd2GMcCHzeIsofrkSQZoYhaHfYJDt_zU5X9FvCdirA_1dSGtYCiUJrnsGLIgQNUEnKhOXHrLuNMg_O-ysDmyrh3MXNrsgFfav830K0TW4QcUNusRxr3UauUCxAt0SGvuMr_t4DCQXrD0SxVw49ng2lgCBu8oBZEq1l7CuG-mdzqdekJa3qLU8tfjAn8MyhjTPD9w0yLbinjqO1lvs07p1ArpsFBuQecbmV1NNp3tuckuQ9QdxAzqmRS9BizicGpGoYtZfZqv-RJjwgXRVNt5nLqEfiM4NxtLeM1o8xro5_d3I3_0n4ZkSQqMwIZfeVaoW3URcvWe192D4llSVTqSM4sklUgtCa3n1o5pFTorO8ogYfzlmDvVN2ueRMCCv9Vsqm5s3IRFJpQCADXpvHpsJAxOC-SVMlyrGJh3PbMM30dd8JVwxmjUswHzrgM-uIa4YTsWrJaR0BnTHShZr0VEy4ttVZk4kDlwEDsD_3_nuGk1URsBwoLlGZL3OKArv0pzXcALIN2QXBPqLvpJTAgQiiU_Jemml8EQqxVMMIgT216XsUp2vUA9O8Lac-SVk7bJtm6lU80i7hTGzMWUZICI-BqDS887RnqNsOXJuy0XpiCMrxOFzv4gWZp-cQhbnPyyDREln87UFpVZGYpe2RqLPdoHvJ09tk60RQXONAuYPHRa1YpOAYOWHcx46hrHWLfBHR-plskxsNYm6sEjGXd6l7yB9_kXMjtnJti8I8u_nFv9kYpeY3x_VSGTGnTiurVG4JB301cyQRGqgJkPqK1fFwbAZqDDveJuN7sWbIj0GAGfZkdMIIHkv2VEzLkdmivDPu9FnQSNrS-88-UV88OcMagYN3vYqnpYpzQEF9eoeTBvHZtc6KyQIuX6RanQO7tq7P1XbOyG7QGOXJ-eH_pg3B-pgt2HxJ3FQxl5W-aFZaOQ-AZkNXtp9f6xbZaJZuHT4Yl9V8mQhWw7hNn72mQ2C7Dzajio4EB7hYp7bZac00wzLCWy1KAJS3rKXwsrA9ovdgOWTHEMJu0aPaXzk5KUcdBsc_XTJhF9VQ4rJA17W1HK-irxfAu1mv0dFwHFez-ktOhSw9_6tyFBMB9tOZyRYqObp2QRtvRKKvCDepqDCF1An63dURcmW0wKk147VUJ5inkW5Hf4tKpJvZGqMBSXga2D_u6YaQyBP-aq35XRYjBT__5rLGHhUiLwIjXe-rBwuOZFUdDnp4YV1fMHu4kilGVt3PLcW4OMQRHPhQ4oPzqgkUAencPNEEVqmzYeWG2IaLK")}${variableIcon}${__xT("-0vLOHvpAV1jFhCta5guhK")}${toolChevron}${__xT("sWbLx6tEjyqqi5LifSWGXpWPBnjrlJWcutCpvWj6UQfbNSOG6TTSg--kvilmDOAJT35oTE9UBaabcVoIBInyfvIHLSfIBKciFcj9HjGRCvyZLWBlcRcnmNCUmax8-jfdJxROY-hJOXspI5GncIqdK7-SKY_WYQw4DzbwSp28GHIPD9doj9GYr4LnYBngouTRW4uWrINmXpA5tjRYiPYTnlA1uJLJyKOyChoES5Sd7GlyULmFBBxcxhhMnpVvkltZeD4D75cD_zHmZLPWxTPqmA6EVmvFOLEbIgSTdR7CTKzyUywJIUJ8BXVmsdGXUdCwnVbPj8s5Ote-z-67_hxDnE1uw4OUviN2RnrBlJPlSvDRet0VfoKlrfRZU20tcUEpTNL-eAAmsRVXA7CuaNlZtuvnaCvpue3du2F9_CFj4aDywgHeq7_QzWuctizVc1ZHY_YkAVon4fa7MA2VbylcGgReJyPvElpTAKHq4cYAoOmYJeir1z3NbhsZGrqTUjhkGuHglKyOGiO9tZ-1ZNkq-t5Tra_p8xKKM8vDCOaX5Bg1AEu83ru9OsYknemvlcxsg6eL7PQceBG2_VH2aU0U5wPKCVzJOoAc4m6Hj8BE26VKqfwd2GFTD115WTlFYWUEXISQI_p2Neobzos7-zT_JDcbH1PSPJZR-Npwe5csjdXmVxX9usSVyAu1kRcNBJo_z5GqcNjxwK3IPkUC9AwymazWY3ICTRAo0g0bKYcFd-pnSR1FsVxQvF55gWMtWPg1x3zkOPx2SHIr7hxnhINDZQ9ze2EvT4A8q0BZbEXj_ao9pV7F1XiHlb5CPu4gelwa7OcwRJgbUZQMFkijuXgKFKFe-D7tphf25g2ORuZJt7eYEJtyLxE_YIDoHkRj-fkduBzbWOciQGDaZcjgzA-AfxE6ZycDUhDEctWc6IoxkzYRn6i6DLWNitzuE2gMHKslEi9T_ZJuZndvQ8V2x5LUza0kdZ6bdTfKIEU0OKuTIqYXdLTcOOXUjPswm1nNiIztK-ATrmMzgYzfHoyc96_dPTCqxss-af42UlFhjs_cpMRwvp1QAFgNd9Gv5pxQEpzkUhMbDAk91Q3344wrDOtqOqQ1ecnq4M_UcbPEKtcIsuIfjBw6Ky1hcl3RZ2hoEwdDNzgMHCUOk_zLeL4ym_CcQvFA6_IPStOYNXOlpZp3PIoDMhN6DNM4KEHg0S4dr7OSPKrIiSou79O6BIgTFCUd2MAP5uSTQ2zlXy1ECcvam47AcoGKBYn55NjygFHLZVh6kVRjulJlVVDC8bKkSvbKofSOX_TU9kjVOSmvMFvlQ-WcCxK6GKZUOqrs4u5ANQIrD_MTu9WbArm-TD6FPnJEoqVX_FXt_j5R9lShGMINWQMniw3wvpIKmETgvoBsxX5WsGJxO5jVlKbbIMn1DuNw5SG8EgyzNNEjRRmFGIjYlLA1tIzFrz927C9kYm1NUVMsV4tFX_7njG-ha4NJ3clphXMUWQBSP0SSox7vzoP_M3h8HbFSy6H8JKkFTTyxK7U8jNWryOoirHDcRoeiqDHryN7yYh3jya6lVvwENKrr3oD_4zgV68qlZl9AwTgxpJ1Re8GaAkx84NFUfGq4tKrn0jljEeQ_OohcDvcUb4KEhqsat9t7u6_mtr9VWAjk2VvmDquCR4j1SIphOgBj3hrX00JxdLZfaBxmxxyXwALCOA7oEYFKvFx_l6iC8DvfLO_fhN8H64uYYUimDjTgbCEUyFQf9rsTC-ogL9707jsM3IN55ssiG_BNj5V4KzUhz9bvYVieuxf0uBipZu6P27AxnOMH69xNnRRpFfK2ZjeoP6NnJQuuZAgTinR__LxGLrm5bND5wYLTs907AbYNnTIO2Od_0f2I9N0HoS05QzlN1vqlhzlLlgC5g2CCkm0IW03QSHX2QOQ8qTAI8mbk5lvmy292fCsArrMX7q4nly1uPwm3ynUoxPMnJ12-IoxlplXmYLod_-Ic-A9bMalAPZMLM4YabgooVPgyozK0eWEcFiBhUVpj8EHPEG9cgyFX9fz5PE0J5FuUfEohMzM97uHfO_w4ksMrKX1sPVFbjopKUbxRY4LcmdJVEDzkDFZ993z12mgqvciCG5Yt2Mib7LX_BpNTUFo-0yunAZzujLoq3tcTEDWNyWFkAj_rIXhJfC8Geazjo9GGnrzMzBadCu0tF7hmKcYftYHFJe-c2FuPMyYZUwEHAdwONn9sUSHiubFEpJrVJTCF_NdBGxQXwtV_HJDmb66wkJ6Y-vcmjpBwa7QQAqq3v4QzpA4g05ZBzoQezVYo9QDRXWPL7QdnqxIELVq9I-OLkmnoMBtfpUSMzasGvsMPCQwoSuwQ0fKv03pnTloZOrFOiWRrTLGgBtT3wJ7GRKvrf5DDDvydeSXb0B7zIBzjV5NZNfGM2D_fmRCnnMoR5hOaHOzKL8w1NIBtR9HrwP1wSJhdt0iJSGnckcU42dIwDVfUJiWXR8JF44Iwfri1WLrzD2pOu_3bldY62dYDXPeDGW0JS1r9y9FBCG2dkWMIe637oxjuSw-tGJDiHZundloGKrCn1Gaq27zfkZXHdEBrXRAyOPDqBzOXKbsnv19xFC-kgGXnaX0qW_nvu788db9LIucJVRknJB5C2DTFgfydZmFp6DOgzOW4PXt7DoZ5qG0X5NiQGkMtPqR2DQU0tToId8RZDDUuq5f-imBjh_8-kPhz_bhS6ENbPXTH3ndyQd733p9GkqRebLz94FLhwVpFP5ZGiswqECyPWOq3VCDmfVGwnyOTBU7Eo7bV_n6tSln-vvy7C7e4Xr9wJr5vBUsPO6Q2wMOSLUlaAmOT5-LGA22tnnF_UXQVOSwamEANpmluVuI_loz3DBmJYIvcJt1QxIsosxIIRHDfXbfAM0mMkKIMrvsy-YJlTKb9EoZVuzPJnFO2qOLtkA5_DKvqjR4DNlssbSYXwSzk3yyT5cYVGToOwC24CQs7FMAqDwFwfIitRD2wANblWDMeANbs9VzIMBDyR3PPARmp5RSlszhB34HJD_XPtaqTohgInd4kJsyWS7XcAdkI4LDlg-Fhy6XCFMhDnGneNX8r-HkQjLi1haQeBC5pIb0YAdxdHkAraIKt_m4z53ITq_YEyHlkKcvU0fjN_5_ewu3DbHVYyL15BgZEL9spWxx8REez9uY2OGk3Uxg3U1Sg89lpypqJU8s2kWF9DT5vYS9BGPLZyPL0ECWomlGRnebPoz3HFT_FJ2UB6K")}`;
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
