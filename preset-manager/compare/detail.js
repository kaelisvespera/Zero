import { T as __xT } from "../../textTable.js?v=1.2.0";
import { GroupManager } from "../../core/groups/manager.js?v=1.2.0";
import { zeroTranslate } from "../../platform/translate.js?v=1.2.0";
import { HistoryManager } from "../../core/history/undo.js?v=1.2.0";
import { getPresetPrompts, savePresetWithoutRegexToast } from "../../platform/preset-api.js?v=1.2.0";
import { escapeHtml } from "../../shared/ui/text.js?v=1.2.0";
import { syncBoundRegexOnPromptToggle } from "../../core/regex/sync.js?v=1.2.0";
import { textDiff } from "../../core/text-diff.js?v=1.2.0";
import { touchLayout } from "../../shared/pickers/touch.js?v=1.2.0";
import { createPickers, popupChoices } from "../../shared/pickers/choices.js?v=1.2.0";
import { overlayParent } from "../../shared/layout/layers.js?v=1.2.0";
import { refreshComparison } from "./refresh.js?v=1.2.0";
import { openQuickEditor } from "../editor/quick.js?v=1.2.0";
function getPromptGroupName(presetName, identifier) {
    if (!presetName || !identifier)
        return __xT("NKklG9u4");
    const groups = GroupManager.get(presetName);
    const group = groups.find(g => g.ids.includes(identifier));
    return group ? group.name : __xT("NKklG9u4");
}
function getPropValues(p, presetName) {
    if (!p)
        return {
            name: '--',
            group: '--',
            role: '--',
            position: '--',
            depth: '--',
            order: '--',
            forbid: '--'
        };
    return {
        name: p.name || p.identifier || __xT("NKAroly-"),
        group: getPromptGroupName(presetName, p.identifier),
        role: p.role || 'system',
        position: p.injection_position === 1 ? __xT("y3GmFVMW7EInSrxhrykCvhWNP-v5wk06M4r") : __xT("RbGWFWeWXCIlSdBhrokCvhWNP-vJYk06M4r"),
        depth: String(p.injection_depth ?? 4),
        order: String(p.injection_order ?? 100),
        forbid: p.forbid_overrides ? __xT("mfc") : __xT("HCA")
    };
}
let stopDetailUpdates;
export async function showComparisonDetail(index, allItems) {
    if (!allItems || index < 0 || index >= allItems.length) {
        console.error('[Zero] Invalid comparison index:', index);
        return;
    }
    const item = allItems[index];
    let currentIdA = item.idA || null;
    let currentIdB = item.idB || null;
    let isPinnedA = false;
    let isPinnedB = false;
    const nameA = $('#contrast-preset-a').val();
    const nameB = $('#contrast-preset-b').val();
    let promptsA = await getPresetPrompts(nameA);
    let promptsB = await getPresetPrompts(nameB);
    let needsMatch = false;
    const invalidate = e => {
        if (!e.detail?.collapseOnly)
            needsMatch = true;
    };
    const refresh = async (e) => {
        const changed = e.detail?.presetName;
        if (changed && changed !== nameA && changed !== nameB)
            return;
        needsMatch = true;
        promptsA = await getPresetPrompts(nameA);
        promptsB = await getPresetPrompts(nameB);
        if (!overlay.isConnected)
            return;
        refreshChoices();
        renderDetailContent();
    };
    function getLink(idA) {
        const links = JSON.parse(localStorage.getItem('zero_manual_links') || '{}');
        const key = `${nameA}::${nameB}`;
        return links[key] ? links[key][idA] : null;
    }
    function isLinked(idA, idB) {
        if (!idA || !idB)
            return false;
        if (getLink(idA) === idB)
            return true;
        const pA = promptsA.find(p => p.identifier === idA);
        const pB = promptsB.find(p => p.identifier === idB);
        if (pA && pB && (pA.name || pA.identifier) === (pB.name || pB.identifier))
            return true;
        return false;
    }
    function getNavigationState() {
        if (isPinnedA) {
            const listB = [null, ...promptsB.map(p => p.identifier)];
            const curIdx = listB.findIndex(id => (id === null && currentIdB === null) || (id !== null && currentIdB !== null && String(id) === String(currentIdB)));
            const canPrev = curIdx > 0;
            const canNext = curIdx < listB.length - 1;
            return {
                canPrev,
                canNext,
                prevFn: () => {
                    if (canPrev) {
                        currentIdB = listB[curIdx - 1];
                        renderDetailContent();
                    }
                },
                nextFn: () => {
                    if (canNext) {
                        currentIdB = listB[curIdx + 1];
                        renderDetailContent();
                    }
                }
            };
        }
        else if (isPinnedB) {
            const listA = [null, ...promptsA.map(p => p.identifier)];
            const curIdx = listA.findIndex(id => (id === null && currentIdA === null) || (id !== null && currentIdA !== null && String(id) === String(currentIdA)));
            const canPrev = curIdx > 0;
            const canNext = curIdx < listA.length - 1;
            return {
                canPrev,
                canNext,
                prevFn: () => {
                    if (canPrev) {
                        currentIdA = listA[curIdx - 1];
                        renderDetailContent();
                    }
                },
                nextFn: () => {
                    if (canNext) {
                        currentIdA = listA[curIdx + 1];
                        renderDetailContent();
                    }
                }
            };
        }
        else {
            let currentIndex = allItems.findIndex(i => String(i.idA) === String(currentIdA) && String(i.idB) === String(currentIdB));
            if (currentIndex === -1)
                currentIndex = index;
            const canPrev = currentIndex > 0;
            const canNext = currentIndex < allItems.length - 1;
            return {
                canPrev,
                canNext,
                prevFn: () => {
                    if (canPrev) {
                        const prevItem = allItems[currentIndex - 1];
                        currentIdA = prevItem.idA || null;
                        currentIdB = prevItem.idB || null;
                        renderDetailContent();
                    }
                },
                nextFn: () => {
                    if (canNext) {
                        const nextItem = allItems[currentIndex + 1];
                        currentIdA = nextItem.idA || null;
                        currentIdB = nextItem.idB || null;
                        renderDetailContent();
                    }
                }
            };
        }
    }
    const getNavButtonsHtml = (canPrev, canNext, layoutStyle = '') => {
        return `
            <div class="zero-contrast-nav-row" style="display: flex; gap: 10px; padding: 8px 0; width: 100%; box-sizing: border-box; ${layoutStyle}">
                <button class="prev-comp-btn interactable" style="flex: 1; padding: 10px 12px; border: none; border-radius: 6px; background: rgba(255,255,255,0.08); color: inherit; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 12px;" ${!canPrev ? 'disabled style="opacity:0.3; cursor:default;"' : ''}${__xT("fhGuZvXbUSWUJrgC8vMJMq2tPt7v5nZGDZic5QqWtQI2Oa9gYTgiiFU4QNg8cXC114BXmnkx0N8daRbOfCNMttSny4lhKkaQK4wRgk_2IISo-g2x5YKyACQvjjHuWgChYu98MSzHEPAgRSc5tVQenhVJ4rjDBLBPO6DWbogJMcX5oP5bOANQBIHkfY2_zODu5FDvHONWOm3s8SCcdunDQOjnoe_elS835qu0Z3sJ4DN7j00pImcLjJ03LmOuyxYvTMgjGx5NdcLcWSYzC49QDy0zBBBVTge3xC0qwOTPXNB7B8uzwJASmQff2XN7sxsGVV-X51ZyPrUR8oaaf0RbPIlqoHsj5GQRHHEOzmOkyl1KdSfdcfQUm8_t2BFL4Vhj6hnyFPHstbRSBuz7XEojnPE8BAwI8PMBbVPyhl6tNtx_h44Ub2WzM9EmBXkCw7CQUb2g-U0b_D_aXKP8kN7RHv910kQQxBzudWTciNKvBIy33Zd_YeWwgCHwwqUrsUb32ILvUWQLOqJroBC6H9392St5LptMMnDmyGLWY8qo3d89_3octzWG8ToMEyGnq4GZFq08SA7clbPUfSmtiI2qx_pbAvk0S0ogo0cU6dnIwqM8abjFO0uWmZkKZG_ngFqkZPrDnO-FWQUo7svUYZQKa_hKs2Nx8Op5AxoXjHy4SkpfSe8dDj1gpd_zqKrj3nGldByuV0iXVAxdrXk1FjpJb1kShpQFv4Jh65bpOr4Vq6B-6TpMvjAtzOaAYPzj8AF5cQh1_2qr5hLqIn0Ua8XpPyRMBXUT2QUsqSkDX13jYG5aibxOj0ONrbSDOQy3sC8vwHhGSjeA3wFwKtaKFVCwsYBXdIA83GnHD314TafajcaTvVbJf_UgCew2f7WImKoCS8cHLYADV7lC4FLrXroYM5Px0HDVtWF_tClDZX5eMOTszCw6fIt3lYa3yYkOvQ44WzBBgUabbrAoXneD08ha9oMLq_OLNYwi3fG-tSMvLmTRZS2lV3KJk2")}${!canNext ? 'disabled style="opacity:0.3; cursor:default;"' : ''}${__xT("WF36NJnplQSxuxD9b-nIgKarEdMOUeSUOs3-D7Cap1xdJwJhiqam6-oig7FfpZ8CsuYOWGGQQxLLlMCpPEQX8VjjnI28ZW5TyQw4pfLhoEIZB2p8P6U7xa9XnKMvfmTAkK0snqerWGJkl6daQue-xJN6S3-Ppn_fM-vtCOTSuHmBR6I4C4nliA2zZUSHmQ-D8e6Cv8o2JNeIXVduqx5LwuSH6zlLx3VOsFdpyK-5cfo8M3tB1d1y79C4OrfU1safOgX7V1pM_7xgpqgbpoOQlWRR-Yty3FhAfeGZTlgBYemkJ0wtwA63TlKoZnSW68w-gS0")}`;
    };
    let lastDiff;
    function diffHtml(a, b) {
        if (lastDiff && lastDiff.a === a && lastDiff.b === b)
            return lastDiff;
        const parts = textDiff(a, b);
        function side(key, tag) {
            return parts.map(part => {
                const text = part[key];
                const html = escapeHtml(text).replace(/\r/g, '&#13;');
                if (part.same || !text)
                    return html;
                return `<${tag}${/^[\r\n]+$/.test(text) ? ' class="zero-break"' : ''}>${html}</${tag}>`;
            }).join('');
        }
        lastDiff = { a, b, left: side('a', 'del'), right: side('b', 'ins') };
        return lastDiff;
    }
    const _coSaved = (() => { try {
        return JSON.parse(localStorage.getItem('zero_comparison_overlay_pos') || 'null');
    }
    catch {
        return null;
    } })();
    const _coVw = window.innerWidth, _coVh = window.innerHeight;
    const _isDesktop = !touchLayout();
    const limit = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
    const saved = _isDesktop && (_coSaved?.compact || _coSaved?.w <= 1000) &&
        ['w', 'h', 'l', 't'].every(k => Number.isFinite(_coSaved?.[k])) ? _coSaved : null;
    const _coW = _isDesktop ? limit(saved?.w ?? Math.min(1000, Math.round(_coVw * .9)), 500, _coVw - 24) : _coVw;
    const _coH = _isDesktop ? limit(saved?.h ?? Math.min(720, Math.round(_coVh * .86)), Math.min(400, _coVh - 24), _coVh - 24) : _coVh;
    const _coL = _isDesktop ? limit(saved?.l ?? Math.round((_coVw - _coW) / 2), 0, _coVw - _coW) : 0;
    const _coT = _isDesktop ? limit(saved?.t ?? Math.round((_coVh - _coH) / 2), 0, _coVh - _coH) : 0;
    const detailHtml = `
        <div id="comparison-overlay" class="zero-modal-card" style="
            position: fixed;
            top: ${_coT}px; left: ${_coL}px; width: ${_coW}px; height: ${_coH}px;
            background: var(--zero-bg-color, var(--SmartThemeBlurTintColor-Original, #1e1e28));
            color: var(--zero-text-color, var(--SmartThemeBodyColor, inherit));
            z-index: 20000; display: flex; flex-direction: column;
            padding-top: 0;
            ${_isDesktop ? 'border-radius: 14px; box-shadow: 0 16px 48px rgba(0,0,0,0.65); border: 1px solid var(--zero-border-color, var(--SmartThemeBorderColor, #555)); min-width: 500px; min-height: 400px;' : ''}${__xT("FAiEwp09Vad4Rusm11Yl56cIPY-81SMNtpQS_jLQ25-stCMW2DhdSyHPCxmlPgRtrMxZkUDJwLtzKKOCBLz9KXcUahMQ3ixtxYp5e-aor3b2tPQpDX29uXLTNYQGidFWvKaziPSScEKck0reGJGAWMMwKwarWmD6ww2vgpgv2R1WVsTRPzo2Q8L7SEahuGuLF-pf1PjxkcGZQyGmsZaI7AtWJqXaggot5qAG8pNGzyDIzvFc3aoPadCJ9bqcerIAPBAwezwrI80-AxlByrwIst3CZnfTKKu9VfzQc8_q_okgyJqAKlIsgOjybK9hl64kcVSf_75keYc5BLQDRXhDkSv8XQLYZOa_Dbmw9o9BThRp_9R5VZnLrPWUUgMD1lscNw7qcDWD7hh69d8gmBRazNDY2v72WwgvGxQ8ovVdESC-TDK4SYYCxpsYm7wX1FuSf9SDLqE8yz7mRDZ15w1j_hTGQ9j-vyybZCDRrmehxpbUN2Gb9Tz7X62M_Xie9e7mHJIL7lPvf9ONdH6KtmrYy8TyK4cQ7iPd1zriHSlWwdsRUTGP-5DGyy9uG_T99dRJv1KBUrFVwZosHWSizGeLewe70GoacY3gFU4MCV91njnXQlhz0HliPiTqDZIxDbZsymxIh7TiFmfCJ29ftGtC1vrCHBUCxEprTYv8SDXruRlOCUQ3pDWVF5pJ94OSeHPYjP8Q7UBup7ABM2SXcCuEQyRel6GuZ7mk8pWfjuTyYP9vgmXI-UIKktRCkVYyz2JeAYJ7dq1xUoSfM2v7pRb8m1N6ywANluGtIECiQf6pSTQagAUBUY7VKWjAU9WCcQ0iMGvsIO79YDcbAWEiKxY4Fz2vjfVQR0Fgb3kYXHAiLsUnXTHsvnP8qreXUEw2IfbyWan4allCPICDT3QZTLmCtRzolAUnipa9PzzQ5zGl16geKiJdJlL7mOz1C7pqu2OrHdu0SM99KG7rNAWz8xdvQhKZ25EikmROsnAUUvPOvHM6iGTSmklHeAmTqk2WeQsv0BuynXJ0BvwkkGtjkFSv9zvXkmXvEyoGZ7En0DQU3QUp_ZJB3dg_HLJ8iZ9uK6iIdKBpuw1s1h2x0F3C1XsEZNsiuXP5fjn6vAqZ-Rm9Aknj60kcWECnw7qsyef8byn-YOSOD4mH9tMrnAXQ06hWTHOwgQVTV4EieKpApX6M34q5ehG7xpqs3tixi2Dr37Oc8JCW04kVCjkHdi1bMyUg_7jEAOQsNT-QEnlxQKamxE2Yh3VvpJg5Cq6P2UumndSS4O4d6QWw7XdEH-JzSBJb6rkKPuNVIgi6LxYNptrD8wA39MihjSS15uDaZoomvvQi6v4Sa0vKH5wy23DmsUIBIgyV2HX9c76XfSPGKhAU8o-JTPUmb_dmRNn82tZ7URJXaRhy32UnfDg5qE9bU1_q4LBasiypzlvyexqAMjEB5f4qu7hy-I9GfLf3RVVLQfIwyTc1X3Dec2G-M1Eg04-qKXRs6B-ZBj1v9FrGfkoTZG8avunJYz5j-hQL3FW9rTy_hrt9IXQ5pb8biaumf56qn_GVTAeOmUTIzjskn8uAZjYr6KlXxkkRzclOkZNkAi-Qeiel1mHkqvGTZkbPDNKbQaaMnO4hZY-xK0uYNN0m4wCiQpFu2xl-ydXfY73sLldreleBK8KwAQumZdwpQtDKBYxuUZbUHAkOHwg6sDn-T9IJtIzjdp3_spFTH9q4HxVqq_8lZGk-qFOpE715jI6KazPbn7Id-FGbMmm9Xnk5KKkpEY1mQbJQZ-xAAmUQClZsZmnOPV2PFJG4JE-rg4E-tvb-X7nv1XUCclM-64YJeUwBU1wP1L3aAKpnL6XPf2V9ZjJ-JE9z0rRSgzmud1Vl5eGdXtXkV7vBGqI8hOYT1dEOTQQzprRfL85A7-HG2HA-UO1lCVoNuq9ycgk3bQHD7DDMf6s89TniD-0ZWEOabGMe-O_UkysrMR-nauyuWTh3w9syVyN3uyXO77oMfHG4jWul_yQtfjkt0ERdUvS80bHI2kIE32UP2L3Kxaf156-T2Vh6B4vexWPdAm89Mu5fXHGiRTknInd0BxI31ZEYiQgEhKipGXbmiNaItRERrcx_ZmjiIOz8XNNRqvaekLD3CzBFvp0IDWXd1B-meYTBIepcLXJGOk1gAcujDPyF5YXpXwXPNJIUeKSPQHTBPL006-HXJX3SwAZyYkm5BHnVVE3ocbRDkzdyMPbiytbFf0iWyd8Qf7BAKu089S55noiKNgLFTQsc6JeSXTCYZoICKnz-W7sZ-hsbK-Zr4nQ1uos-ACVYDgA37MgOVV_vuQidphx8s9BHlSrnKX3xziLgnUegSq6jqryRDOAWlXFzUS12CCLGXS5mLqUH_-yDfyHsHJ_GNNI_NDvGRD__FpA4lxUn99evOM2p3R8WVhCh8msS1CKYi_vlLpLcgTizq4HGJMT60s-a7zUTAbWOoWIeqOWZEZcjMvjX86sUJD9Uv980QNFEsO7-G5tGS0p_T9znJOhxzcWkkUckYNObTGRNvxi9hN82JJVnncKXBYHY4YCoTKgv7w17V9-9S9fNtf7YkiUIRIEEv407jxlnlsFxi1Gs9FCkWbDqjiO6NV478itZ5r8q3KYfCndJ214hlmnapG0w9k4QrgqiTCZxXjz1Y7R_Bi3OpPWHr7SJJI3Bn2-Y2iiwhtgbthz6uBMO1kdcGPU-5TGsu7qC1mplPmeJH0cL9ZevZJ2o3fmr5Xay8SnM6RcR0y8OPJEuVKlUSbm_kThbnKvXGvlBa13qEZrS9m532_jcIHROviLsaiHM6NDg4B0GN3IXj2QiaHfJ9s8BEvIkoKOv4AB_8u7Dnze_Y2ZPDMVeouEItSSVCC4zMns1csR79moGECzmPXZMsdaDpX5wd9BOFTCiD3nKMiluB-kgSxEbRKUTv8yJAV96HDuiTe5Jb__5bFORks-qXbp3wcQTa2dO3hytvt14RvrQ8sb1WW7FgQlaA8UlGWFWqeEO6QCA6LZovQSA8cKqFgdArVy1r_R8Mmf1Q4iv99K-nKzgm6fysy51v7lYsUJb0QzXFk9_KC6JZC7taBLglrxRJuy8zR3bJ_1DN24tzdDTgt-TJNyY737xfoe7ndo9QmOz6ZzL--L57f-h5ou3Wm0NYOamst7E5Nud62RkiXJiWgArkQ1LfZg80pM1UG7n8iU731JJpBJBJS-UoGKSNT3VUxbF5oDIftDaFZ-M22xUSpIZV-QQOKPJ_mkW3H2oqZF9nAs8RvEtem2Ky8eqxvI5bpQdW5_MEBuIiujikBO5iLBNCZZdDcgQs3zYOIEvWt32FwjGtEP_01cqBl4hrcSq8TphS_U4Flxsg2kRIQ2gt9m24DYL-r4UXsOusuMUie68b-ZtVUjL1H8V-7cVznS3Uo6PHQ0eZmZvwngSk0NF5vuhpVrRaxHyHlrSqQQ-LXQnps_wv1bOHtH0su9F1e9qfP8rVFBWut710TmLs8yqGJFaQqUFso_yoT47LA93S2toCVGYU0Fn9une8Jwyi1ZdvnWGBjbIbUBOhWNyEqXS4eWU7DtXRve5RBQmx3r02R4w2cjF5zwDNtETP8fp-D1YsOW7cYu7jJ4JaCbluU25pY5uhGSmBkIiCF8QgNppK3rZukakLOCfriJauxXX1fkvJOTtR4F1P19FBEP_-6KA9kEi3bfE9JavgERrY9VJ82boe5MDFXE3SA7W4ROKzpGBtPS4GnRnoI3o2ozQub7NzJFxya3d66ZtRO0P6Rf4mH5Il56uFg8dCpclHDgtC_2uh89DDbjem1KYqYnTww6E5M_fcpOsxa1SbxEBVGxY6JTvKCN4nMSdfoGB1d-cKfSXZt9Ex_sNE4Q5XQv_RK5mBAysVVHdH-kD2HAhhps2pm3JcE8Jt1gkkaLNCb8a7u9-HBA2M2xNXFjdKH5fNheH09S7af0GyPruafwGeylsVE9EtB1uWRrRAlLIDz91VEB8BCLdHVRocI8qLyXTYvF2kssu9opF11vRaEl9LGyI5VsLzT5-zH23IPJUN8wkN1GlblVi2XpqhE-NDJcJyBo-AB4EHhf-g8NqGmpqVj0-cOYXZo742umarYu5SG3DmvITwGlcztsKnbmv57A5pk0zRo3_8nLgbDDEakge5bbJI6EzChhc6QowkUjfNw1MXRG8zS3r6l8F75z9m9yszb2lLa3iyEWMnbEPpYtaRmcoybejvZBe8BoSOLQu3qD0AEs86P6mDm-6swvhS1d5XxtAG0P4vUZKPzNkWD1XD93hRuu_XY_rpuG8ngEHhalroOII7BOqqCrS6tl8ldqMbTTek9VWlD0y2q5A2-am0p4dXMBC1xD58lRZgXJ73RcdOCeTEba-SvC9KnRUPcza0xaHAm_36kH99p6ZUQqDQ3IBuQs2nQwgTaeH4XLbnSqcK3PvJijqhVczeYzbDji0DP7uIGAIQB7Ydujh-epJvLS2CRlKd7uHOqE-aVOeIaG6PdfigEncITms5JDr_PMTXmdCIoydgwj1hfYIFr3XZGOMeMJczhDx6DXyaw9bVqMUSV2NJi8L3Y_hTsFWlE9g0dfYz97-cnK4CCWZTYG1wpBOYPv6SphqcnOicBwpLephkjlO1C39xQGIi2Ye9f7sUaZlb7fxpIMesRgG5asBzdKOYxHK9xdZ3BkYXhQQG1gjC155EoEOf6dYgwFntEyPaf-dqIY_G6AR7P0YXnvyzbhT21U_3zVfA3US6_X9KhqVX_xyyIgPEOEU05sU5XaO1cxddkdhPrF9wqu2O5MrK_8fdp62LUdkNFJAW7nq8PVovpQhUvHiXXSwgl-CqGfkz-8cggiaN-1emDoL_8qsYU9uIMLNJcZq_I_KzcwjpLNx4hhnl8EdeuvqhR9L8Z35aTnVctCuTVZpBW0yriqW2awTGQ9l3RP3yEpX6e_tWA8E3Q_HEOMpowoUA6uydqwqWKW-L2nAG94DlxAPECkFbeaP1ciw1x1m4mQyCo9K48CajT8mzQtvXqs0EMzjpYNuf1FEG027MoRxnwz1285DntFoREWbgeUUrWAI1nGyc0ADHmYUQBiMkZMDYCrogCt4qjxSUCMs3KbJF93ZLehqcD4WTA9Bq3ii4LQJ9GFvhvDbbP0xdb3h0r38mItwdppNSP9OFd8kB--Sg0AbXdERrWJFW9q3oVSfXLPs1aBhzilut8JvsE9VbPtqgloJaHDxy2xVbiLFhdx96FfYHPj2YnqEpn0XKwuB4r376H7FZMn8bKQGXRYDR3QLQ-oLcpTw2KlHUZ_Tj4k1iTycO2oiOd7u0YY1_XxpqzL-JuiRrILIEQFMoc_rim2Mgf5Rf4hX8BN8JsTtww62WdjVT1c5-_Xr3Pn1zqcs6cYW3binSqSS7eHW-upGHxa8I9O6u03iL5LrW2CEmYm5mhKz-CnmmoWmaWJmDSV2i86d80qrgmaiSoao9rkIcVekhkGfWjgSjsTLZ2PRS2JW3W8nJxHkRs1iRYacExK_zgk6q45cMXwkMPBtqnYmyTp_p5KX48_bo2NUM0bGELVvXDt_QQzINd7ocmpiZvRgAS_a2NLVTUmOpgkHpaNm8hhLSQikEgCmDmZD3O3Ro3QiNAjcQdO3LN5QFf2g9Re1kiZsc7-JWKSYizLFj-miQsVDSs5nVcFlOm4e4jtx2ElzUF2SRqQinmVSWbyUkQQ--PfXJspPZR9qw7Hea7DmfQAyCcOR6OWtLq1xkRy3OKELPLCvIZzOckCnqOVV2UcrR76nchTMxQ7B7yVbSaf_qSwABYgd9Xd8_H79Uhl6-lXp3HYSy2rR5w1A-WszQgUMWh7c0bdyyGeDaiaGwgYp-2JtcWXuH56sVZwEis45BmM9owjpDoj5GxVICbwjpKTejloLw5LKfC0x8E3i5N3XhKPjyCXqztK0z8us8AhhG5JYoOEmJi7YkE93iNBdtg7R9xD9Di1biQtRTAbn2rFkFoSoNMdcLCg8oc944oloVOcqZAp35zsXmopzE73f6nSt_eUf7bP7srH2dg9h_wMJrk7J8W4ZpWBEaJbKXGJCdf-9ze-AA45O-2y3PNJHRa_lILHA1YdiYBl-5hnML4MsE_OBZMxCELIDzmXUdSuhnQz-Dr3p8MY5OWokP_Jk01E-OuUpINMTDRmZ0eigrfnAqlou7ILtxgYeDVE7bc6FgVUlnys_XcRj7iEYUDmeD94WC2Bch0wcACwlZFiOhmuiGdWTsh2LiSw38Lp2YP7-ZNeLnq0XElo2Ih2XHZuVmbT69kASGDmdkFRecH71QyYE1JsMx112sGiTTXtAt0aNbytrhOmxIXbK7lv2-NoKIs1ZW7ZM8T-mis8Mi_79mUV6iVrA0pfMJUY0DTOEY4txaDKpxcs0lJLxNsQACCGV3f7Es0PdSl-lDnzRxXtfmOdxE_OPumMJyN9sYfuPuHlI8Jly1m2vplZ_DJMs8dXBgsqDyKPyx-EMMCgn5QYU_z6OmhUvz7wueaeAEtQCLv-rbB5nYHs7NemqpmRqPaIZR_xZ0aROPfQzMF84I9iZINH0po8hyw0Mn_38-j0_ZRgXoFkIsCrn4Ljh")}`;
    stopDetailUpdates?.();
    $('#comparison-overlay').remove();
    const overlay = $(detailHtml)[0];
    const fieldA = overlay.querySelector('#comp-item-selector-a');
    const fieldB = overlay.querySelector('#comp-item-selector-b');
    const picker = _isDesktop ? createPickers(overlay, false, { card: overlay, menuId: 'comp-entry-menu' }) : null;
    if (picker) {
        picker.attach(fieldA);
        picker.attach(fieldB);
        overlay.dismissPicker = picker.dismiss;
    }
    else
        popupChoices(overlay, [fieldA, fieldB]);
    function refreshChoices() {
        picker?.dismiss();
        for (const [field, prompts] of [[fieldA, promptsA], [fieldB, promptsB]]) {
            const options = document.createDocumentFragment();
            options.append(new Option(__xT("OWeZbUdfBQ4sdQ0occ2"), ''));
            for (const p of prompts)
                options.append(new Option(p.name || p.identifier, p.identifier));
            field.replaceChildren(options);
        }
    }
    refreshChoices();
    overlayParent().append(overlay);
    window.addEventListener('zero-content-updated', refresh);
    window.addEventListener('zero-presets-list-changed', invalidate);
    window.addEventListener('zero-local-groups-changed', invalidate);
    document.addEventListener('st-myriad-umbrella:preset-groups-changed', invalidate);
    stopDetailUpdates = () => {
        window.removeEventListener('zero-content-updated', refresh);
        window.removeEventListener('zero-presets-list-changed', invalidate);
        window.removeEventListener('zero-local-groups-changed', invalidate);
        document.removeEventListener('st-myriad-umbrella:preset-groups-changed', invalidate);
        stopDetailUpdates = null;
    };
    if (_isDesktop) {
        const savePosition = () => {
            const r = overlay.getBoundingClientRect();
            try {
                localStorage.setItem('zero_comparison_overlay_pos', JSON.stringify({
                    compact: true, l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height)
                }));
            }
            catch { }
        };
        import("../../shared/layout/window.js?v=1.2.0").then(m => {
            if (overlay.isConnected)
                m.WindowManager.makeOverlayDraggable(overlay, overlay.querySelector('#comparison-overlay-header'), savePosition);
        });
    }
    function renderDetailContent() {
        try {
            const findById = (list, id) => list.find(p => String(p.identifier) === String(id) || (!p.identifier && !id) || (p.identifier === id));
            const pA = findById(promptsA, currentIdA);
            const pB = findById(promptsB, currentIdB);
            const linked = isLinked(currentIdA, currentIdB);
            fieldA.value = currentIdA ?? '';
            fieldB.value = currentIdB ?? '';
            picker?.sync();
            const $linkBtn = $('#comp-link-btn');
            $linkBtn.find('i').removeClass('fa-link fa-link-slash').addClass(linked ? 'fa-link' : 'fa-link-slash');
            $linkBtn.css('color', linked ? 'var(--SmartThemeQuoteColor)' : 'inherit');
            $linkBtn.css('opacity', linked ? '1' : '0.5');
            $linkBtn.attr('title', linked ? __xT("ATapxop3x3z") : __xT("nToFPtp3x3z"));
            const $pinA = $('#comp-pin-a');
            const $pinB = $('#comp-pin-b');
            $pinA.css('color', isPinnedA ? 'var(--SmartThemeQuoteColor)' : 'inherit');
            $pinA.css('opacity', isPinnedA ? '1' : '0.5');
            $pinA.attr('title', isPinnedA ? __xT("PbyXL1HuYQ-1NM28") : __xT("iDwhTlWkPcz"));
            $pinB.css('color', isPinnedB ? 'var(--SmartThemeQuoteColor)' : 'inherit');
            $pinB.css('opacity', isPinnedB ? '1' : '0.5');
            $pinB.attr('title', isPinnedB ? __xT("PbyXL1HuYQ-1NMr8") : __xT("iDwhTlWkP1z"));
            const contrastNavTop = localStorage.getItem('zero_contrast_nav_top') === 'true';
            const contrastNavMiddle = localStorage.getItem('zero_contrast_nav_middle') === 'true';
            const contrastNavBottom = localStorage.getItem('zero_contrast_nav_bottom') !== 'false';
            const navState = getNavigationState();
            const isMatched = pA && pB;
            const diff = isMatched && diffHtml(pA.content || '', pB.content || '');
            let contentHtml = '';
            if (pA || pB) {
                const propsA = getPropValues(pA, nameA);
                const propsB = getPropValues(pB, nameB);
                const isNameDiff = pA && pB && (propsA.name !== propsB.name);
                const isGroupDiff = pA && pB && (propsA.group !== propsB.group);
                const isRoleDiff = pA && pB && (propsA.role !== propsB.role);
                const isPosDiff = pA && pB && (propsA.position !== propsB.position);
                const isDepthDiff = pA && pB && (propsA.depth !== propsB.depth);
                const isOrderDiff = pA && pB && (propsA.order !== propsB.order);
                const isForbidDiff = pA && pB && (propsA.forbid !== propsB.forbid);
                const rowStyle = (isDiff) => isDiff ? 'background: rgba(255, 100, 100, 0.08);' : 'border-bottom: 1px solid rgba(255,255,255,0.02);';
                const cellStyle = (isDiff) => isDiff ? 'color: var(--SmartThemeQuoteColor, #ff5555); font-weight: bold;' : '';
                const hasOtherDiff = pA && pB && (isRoleDiff || isPosDiff || isDepthDiff || isOrderDiff || isForbidDiff);
                const headerColor = hasOtherDiff ? 'color: var(--SmartThemeQuoteColor, #ff5555); font-weight: bold;' : 'color: var(--SmartThemeBodyColor);';
                const caption = key => [...new Set([pA && propsA[key], pB && propsB[key]].filter(Boolean))].join(__xT("3FDkMklT"));
                const kind = !pB ? __xT("dygOliiT") : !pA ? __xT("dygOliMT") : isNameDiff || isGroupDiff || hasOtherDiff || (pA.content || '') !== (pB.content || '') ? __xT("2i5mAbto") : __xT("83wYW2");
                contentHtml += `
                        <div id="toggle-comp-params" role="button" tabindex="0" aria-expanded="false" aria-controls="comp-params-container" class="interactable">
                            <div class="zc-compare-title"><strong>${escapeHtml(caption('name'))}</strong><small>${escapeHtml(caption('group'))}${__xT("3FDRl_lT")}${kind}</small></div>
                            <span style="${headerColor}${__xT("57x1emIzOoViF09o_QJrQOGnpH5iRofL0mLFXBiA7vQ7e8AfI7Xad_to0WZ_QELF4iJXMv7PCT2_NfSTW7KRqvxNWEH9UoCkCmlskUZiEY0Q_VHSKvXwjIVdQQLtW4GTXAbw3qrPW_OeGMU7aVm4NbCQDIXADjaCOD3tLR5bqZZCEqpxuOQluVZfvTbHLH5ppABYlxkNpblH8UXhJ1kRl6goRxhNSskkwJQKd3jr6mZ2Pk4ekQpvAe6wBEIIkuTrL1Fxl5fJp1192oG4_GzfEm-9EhilVYfVMdtkObKaw9FpP2RYy7HzBabaQTV_50ochoio4LOfPW2yP35QGxSKNNQP284Zt_yfeyZTn0ZlrRyRzWJo6HaPr97RXW6xFe3-xc_QfD-NYLr7nS7tVA2aZium_2VUjDQPfu_HpUZMzchyVUXciIZUkQkruGBNrLksf0ZL8rVdC2o8AfuR3Bfm1Y5j86wwA1oNEcfMknUxCBSV0KbhKtdG4jGQCmf-nSIgfGi79Sk-OSk5hB2exJlBwOFRpdAEeyDmZomnst_ejcutXgmYZP9P5mPmTyCoCz90iaZnWxv0PePZk6AluwDWtF0S5OiXmZ3r6UYiOZ-ez_k1h-dDTx-_KXKYu4YEOuzDbl2RNzZU-8SzHyLasx07yep20UpN6yAjnWix3aHKhCq79IYK0qAnMiVa81BK0HllQNl2f_FH-d_r7KbZc7psu6_CSyGBTBrHxmSCif9Bz_pD9nfcVTw3G4D3lCQO4zWZFzThQYwNf3InJfR4GEa8Ir876alPUaAm3GrAcX69TAvsjjrMbOpk7UMiV3p_zQQxhyE_kp4ifDqDWzM4sp3d4NtpUUdq7WaTTgVmH4mok_j_WDl48folomjH60sgaRgfOvdPKMPGjWKXvAfYnw1DT3Q0nmFkSHbzJYMTHIOnwo_tM6pKZKWKrQsy-XKP1rFLzS3iw41Dwdajcn6YSXHYF_m9bsg-XAr5A10P2f2yym_Qyw15OuLGvb__y1YA8U0SKy8u0e22jVyftszrLrZdJXhkBtQsKWcZmzfcOZMkkJJuPdTBTQGnLE3FTc0IWdqnko8ylwP4hKDPq2PtdfrJo0r8_HmheE9FIGW_I732cYy768RtA-Roz-utYlwfgFrytnUbCD8QyOK94tuNN5Ki0o5mtKrxx3JFM8LgYa91PJcUIcBJ8Z1RPzD5r-n9Bw7nKzEXK3oi4_y-94hBC_ckcecEEx5KZ-98dbnOHsPvgEcXqgCYWVjsl9WbtFm94Y8EcGKHMIuDq6Mq_W4LZoxfCoxtmFSXJYjqs_HasATRFQ3kesLuVh1cWyzBKHl0F-5XzfXndDJ3l52_d2RUU2H3I3bUe7dpLHGYeVf_HrWPUYYts_1dqwyhy3pB_tHejF1Fz1oOg435ZA1Urau2D3nr_9grczSIJbdF6w6SHHVtsvuN-GY8UrqIDSu_Sns48wxCNatFKyoOQ56TRjllWv9TXkVXrNFYA5GdooM31uddbpsAYDtHVLCbqBiHfOW4IxNmBg5yIidYix8uarN5pCjmcI3ncU08lSR7Ag-aippc3yvwwyPCGPwD6g9WyVa3KIdSx30-gNbvp5z5j3JOr4vjaZmjNGDq_I-mgTvj3kolOt4WB18pkpec08a4-eaAyNFmK4n9kSYrGUoSMmuP5GWv-zNxgl-guiBz7-nXaa33lu02fovhJAq5WxNxBjT3je9SUbUJ3agDAa0lgTgEMjbnF5ELQOdOhO-jRbGCUz7R6obGPsuyWg5Of6PoPIjuWnqsze9QsrCtqi-g2uypKjl7XrPlS3rczhd5ySw2N2vAlopRdkulQWWy0N_dNIt1N8iU_Bgk_SLor2LBscXDwNPm2mA0sWQClTsJtOjJC4EqurcOmeR-nUXhPpM8o-viZvjtNazt68zAMahWikDfsA_JXYMtsC84HsKqpbYNttgSN0lTv3fZvboYRLW59LgMuXaeWh-bqqpiHi5fBjCllInkwy7RKg7GLa-Be102aO0-qNSoXBmkaITXVmDq3q5Oaq6ZHDpgR-xbW9CN5mbhjHy_74HJwVhRuAKeSTI8xWfmLbZApSbze4QhG4HM9DDkG5jIXy4uCaznZDOIDjMYXefDvmqhNtueMNrAWvNRU9TFSdC_CjITeotTrvWQ5rA3r7ATMC0TiodS3rzzSwvCjpzgiErrtJQpCfCp1aHng_7GshZ1Cdmf7VKEPQnhCwb5rr4n3bkY2yQlZ8760MXBEcv-KnecLlbE5pUGgetsXMZEOGYbzhEH46Jgrg5Nm8jKlQFcYsedfbVs2jm0on-AH2EkMG-9hC2qrA0yk0nCSMbJix1x2qXRHmlxdxvWyYap33xWXEUEOsXFCQ4U73i_3VMzcWlwenuXRcS15IRNT9tmxZ-3OjbRrrrXTk4o5KvMFzTto56R91B_nqcf1xLGWOXShEEJYE8bm-dKleU1sX8z2MnfcCSp1fyOTo7oZfRsC_IzRmDzU8Hcfpq-Hl_ptxMFz_4nw6PGfIzU5rhIVBWDOjV6rCPT8ByBK2wB0-A90iEgx1z")}${escapeHtml(nameA)}${__xT("tzdkpSFDEUjZOOQ-Nkshz4puxKdT4XQe5G2H0CeFX3lXvxU9SvqUvSFSaLoGe7P98akH1Fyb5P34B9z55sSE0KxqfxVDw_KCQ8mM84-mdhXa12i-t47XgKo4i4S3lsmlUgeQ8Capn3V0A-1lRuaJAJdnLu1q5JkGvgWOyEKnwA_zoJ4G3r7gybciqkddMS4EN5eU9HXsxEsIoehy1jRM63j_ZqixP8hZlGCAL9m7IFwgA4Zcdt9tqFSlVx5WyeUtI3e3Mc3M341jnDYZuwqBDtqBTqVkwlC-UAcS2-znDGdv9v-wymbQbAAhB8f7v45hJFqUL-5WHaLLcrN163a6AQxN4T3qNnnJkSoPLosNLN_mB3oEvqEeYf24WVNBWZnvGvmaovXl3WWlHW2fXOreIIRPDk0E_XOyxUHpYPTEalT06cG61C1gUK")}${escapeHtml(nameB)}</div>
                            </div>

                            <!-- Name Row -->
                            <div style="display: flex; align-items: center; padding: 6px 8px; ${rowStyle(isNameDiff)}${__xT("de8m3zY3_Acjd7hiwqAHDVj4o8e3TatM2lg2NHxLMV4fzCTWXZ5hwOtCI4vPO9YM0zAMppZtRB0i6yQvWZqd3sQluVthkcnVVATwxvaWTXVxttIeCB4tvrETm5PZC0-qTdYHJtRVA5ozz-yrmeLYNaEFFhjmMs76BLMQy1v-GPbdd694ZqHlh5OfmEdgDZwnHoTMtTm4_QbVOBDbQWDRr3EnJwK2H0JqkUQpuEUDRAZopy0FuLDVTel97-ouzqDmx6CFJcIwSAOBDra3LtW8p-Vtm99ip2-L3dUa6nVvt_FID21Pr5BSZ1LyCb7wQ9Y44bs2TZ1ifyDGfO6AprNtfh6-O7D8eQnS8llxa0b1JtxcbnscNGWWDcCm5IJpqKtUGfX0yYglP-Y9g7WngZ3XmjbkP4D5YHT5DbOyPKZvPpSB0wSZyxsuTHO1ykRC5C_it4qk5rtVvq7SCSv39DEJ8lNEaJyLfezlSPKE3tui9MXz0qmZP0ZkGLvNUeVq1KfMebgYAudcRLuw7z61_x-jng78Sru3zApPrPWicyUckcyeKYn4g3P0yKOX15yl0whsqUITKgrAb6h8SBIxknDaS9eLZQ6jt6JNX2A9YuDk5ovZhwL7t9gShVTnmclINSoc8KuW9Xq-5Qi036le4osFXJOxidV9cg-CyR4CarjKhFhSpOZpC8bMkM-_19Wp60rv9Wo4rXBhpVoCIrzhBBNucScL5vRqRqv5cmw5FMm07b1mlOYim5XVfDCK3ddDDauBiafYhVSISNGIoX0B9GwBOKVqs5V4bQxqtzLdHzVMkW34koL5QLaAVH7DiiAcAvGQxVMi21wHPDo15EXP_eTZuSxy_Y3YCMHWSWuS5O2ucuiE2I67VKjg4gMe8IZoMHOzdGghX0")}${cellStyle(isNameDiff)}" title="${escapeHtml(propsA.name)}">${escapeHtml(propsA.name)}</div>
                                <div style="flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-left: 10px; font-size: 12px; color: var(--SmartThemeBodyColor); ${cellStyle(isNameDiff)}" title="${escapeHtml(propsB.name)}">${escapeHtml(propsB.name)}</div>
                            </div>

                            <!-- Group Row -->
                            <div style="display: flex; align-items: center; padding: 6px 8px; ${rowStyle(isGroupDiff)}${__xT("de8m3zY3_Acjd7hiwqAHDVj4o8e3TatM2lg2NHxLMV4fzCTWXZ5hwOtCI4vPO9YM0zAMppZtRB0i6yQvWZqd3sQluVthkcnVVATwxvaWTXVxttIeCB4tvrETm5PZC0-qTdYHJtRVA5ozz-yrmeLYNaEFFhjmMs76BLMQy1v-GPbdd694ZqHlh5OfmEdgDZwnHoTMtTm4_QbVOBDbQWDRr3EnJwK2H0JqkUQpuEUDRAZopy0FuLDVTel97-ouzqDmx6CFJcIwSAOBDra3LtW8p-Vtm99ip2-L3dUa6nVvt_FID21Pr5BSZ1LyCb7wQ9Y44bs2TZ1ifyDGfO6AprNtfh6-O7D8eQnS8llxa0b1JtxcbnscNGWWDcCm5IJpqKtUJ46zBJIXK-a9g7WngZ3XmjbkP4D5YHT5DbOyPKZvPpSB0wSZyxsuTHO1ykRC5C_it4qk5rtVvq7SCSv39DEJ8lNEaJyLfezlSPKE3tui9MXz0qmZP0ZkGLvNUeVq1KfMebgYAudcRLuw7z61_x-jng78Sru3zApPrPWicyUckcyeKYn4g3P0yKOX15yl0whsqUITKgrAb6h8SBIxknDaS9eLZQ6jt6JNX2A9YuDk5ovZhwL7t9gShVTnmclINSoc8KuW9Xq-5Qi036le4osFXJOxidV9cg-CyR4CarjKhFhSpOZpC8bMkM-_19Wp60rv9Wo4rXBhpVoCIrzhBBNucScL5vRqRqv5cmw5FMm07b1mlOYim5XVfDCK3ddDDauBiafYhVSISNGIoX0B9GwBOKVqs5V4bQxqtzLdHzVMkW34koL5QLaAVH7DiiAcAvGQxVMi21wHPDo15EXP_eTZuSxy_Y3YCMHWSWuS5O2ucuiE2I67VKjg4gMe8IZoMHOzdGghX0")}${cellStyle(isGroupDiff)}" title="${escapeHtml(propsA.group)}">${escapeHtml(propsA.group)}</div>
                                <div style="flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-left: 10px; font-size: 12px; color: var(--SmartThemeBodyColor); ${cellStyle(isGroupDiff)}" title="${escapeHtml(propsB.group)}">${escapeHtml(propsB.group)}</div>
                            </div>

                            <!-- Role Row -->
                            <div style="display: flex; align-items: center; padding: 6px 8px; ${rowStyle(isRoleDiff)}${__xT("de8m3zY3_Acjd7hiwqAHDVj4o8e3TatM2lg2NHxLMV4fzCTWXZ5hwOtCI4vPO9YM0zAMppZtRB0i6yQvWZqd3sQluVthkcnVVATwxvaWTXVxttIeCB4tvrETm5PZC0-qTdYHJtRVA5ozz-yrmeLYNaEFFhjmMs76BLMQy1v-GPbdd694ZqHlh5OfmEdgDZwnHoTMtTm4_QbVOBDbQWDRr3EnJwK2H0JqkUQpuEUDRAZopy0FuLDVTel97-ouzqDmx6CFJcIwSAOBDra3LtW8p-Vtm99ip2-L3dUa6nVvt_FID21Pr5BSZ1LyCb7wQ9Y44bs2TZ1ifyDGfO6AprNtfh6-O7D8eQnS8llxa0b1JtxcbnscNGWWDcCm5IJpqKtUOTperRUqHZ69g7WngZ3XmjbkP4D5YHT5DbOyPKZvPpSB0wSZyxsuTHO1ykRC5C_it4qk5rtVvq7SCSv39DEJ8lNEaJyLfezlSPKE3tui9MXz0qmZP0ZkGLvNUeVq1KfMebgYAudcRLuw7z61_x-jng78Sru3zApPrPWicyUckcyeKYn4g3P0yKOX15yl0whsqUITKgrAb6h8SBIxknDaS9eLZQ6jt6JNX2A9YuDk5ovZhwL7t9gShVTnmclINSoc8KuW9Xq-5Qi036le4osFXJOxidV9cg-CyR4CarjKhFhSpOZpC8bMkM-_19Wp60rv9Wo4rXBhpVoCIrzhBBNucScL5vRqRqv5cmw5FMm07b1mlOYim5XVfDCK3ddDDauBiafYhVSISNGIoX0B9GwBOKVqs5V4bQxqtzLdHzVMkW34koL5QLaAVH7DiiAcAvGQxVMi21wHPDo15EXP_eTZuSxy_Y3YCMHWSWuS5O2ucuiE2I67VKjg4gMe8IZoMHOzdGghX0")}${cellStyle(isRoleDiff)}" title="${escapeHtml(propsA.role)}">${escapeHtml(propsA.role)}</div>
                                <div style="flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-left: 10px; font-size: 12px; color: var(--SmartThemeBodyColor); ${cellStyle(isRoleDiff)}" title="${escapeHtml(propsB.role)}">${escapeHtml(propsB.role)}</div>
                            </div>

                            <!-- Position Row -->
                            <div style="display: flex; align-items: center; padding: 6px 8px; ${rowStyle(isPosDiff)}${__xT("de8m3zY3_Acjd7hiwqAHDVj4o8e3TatM2lg2NHxLMV4fzCTWXZ5hwOtCI4vPO9YM0zAMppZtRB0i6yQvWZqd3sQluVthkcnVVATwxvaWTXVxttIeCB4tvrETm5PZC0-qTdYHJtRVA5ozz-yrmeLYNaEFFhjmMs76BLMQy1v-GPbdd694ZqHlh5OfmEdgDZwnHoTMtTm4_QbVOBDbQWDRr3EnJwK2H0JqkUQpuEUDRAZopy0FuLDVTel97-ouzqDmx6CFJcIwSAOBDra3LtW8p-Vtm99ip2-L3dUa6nVvt_FID21Pr5BSZ1LyCb7wQ9Y44bs2TZ1ifyDGfO6AprNtfh6-O7D8eQnS8llxa0b1JtxcbnscNGWWDcCm5IJpqKtULVG9YMgcEi-9g7WngZ3XmjbkP4D5YHT5DbOyPKZvPpSB0wSZyxsuTHO1ykRC5C_it4qk5rtVvq7SCSv39DEJ8lNEaJyLfezlSPKE3tui9MXz0qmZP0ZkGLvNUeVq1KfMebgYAudcRLuw7z61_x-jng78Sru3zApPrPWicyUckcyeKYn4g3P0yKOX15yl0whsqUITKgrAb6h8SBIxknDaS9eLZQ6jt6JNX2A9YuDk5ovZhwL7t9gShVTnmclINSoc8KuW9Xq-5Qi036le4osFXJOxidV9cg-CyR4CarjKhFhSpOZpC8bMkM-_19Wp60rv9Wo4rXBhpVoCIrzhBBNucScL5vRqRqv5cmw5FMm07b1mlOYim5XVfDCK3ddDDauBiafYhVSISNGIoX0B9GwBOKVqs5V4bQxqtzLdHzVMkW34koL5QLaAVH7DiiAcAvGQxVMi21wHPDo15EXP_eTZuSxy_Y3YCMHWSWuS5O2ucuiE2I67VKjg4gMe8IZoMHOzdGghX0")}${cellStyle(isPosDiff)}" title="${escapeHtml(propsA.position)}">${escapeHtml(propsA.position)}</div>
                                <div style="flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-left: 10px; font-size: 12px; color: var(--SmartThemeBodyColor); ${cellStyle(isPosDiff)}" title="${escapeHtml(propsB.position)}">${escapeHtml(propsB.position)}</div>
                            </div>

                            <!-- Depth Row -->
                            <div style="display: flex; align-items: center; padding: 6px 8px; ${rowStyle(isDepthDiff)}${__xT("de8m3zY3_Acjd7hiwqAHDVj4o8e3TatM2lg2NHxLMV4fzCTWXZ5hwOtCI4vPO9YM0zAMppZtRB0i6yQvWZqd3sQluVthkcnVVATwxvaWTXVxttIeCB4tvrETm5PZC0-qTdYHJtRVA5ozz-yrmeLYNaEFFhjmMs76BLMQy1v-GPbdd694ZqHlh5OfmEdgDZwnHoTMtTm4_QbVOBDbQWDRr3EnJwK2H0JqkUQpuEUDRAZopy0FuLDVTel97-ouzqDmx6CFJcIwSAOBDra3LtW8p-Vtm99ip2-L3dUa6nVvt_FID21Pr5BSZ1LyCb7wQ9Y44bs2TZ1ifyDGfO6AprNtfh6-O7D8eQnS8llxa0b1JtxcbnscNGWWDcCm5IJpqKtULVG9Y3X5jXa9g7WngZ3XmjbkP4D5YHT5DbOyPKZvPpSB0wSZyxsuTHO1ykRC5C_it4qk5rtVvq7SCSv39DEJ8lNEaJyLfezlSPKE3tui9MXz0qmZP0ZkGLvNUeVq1KfMebgYAudcRLuw7z61_x-jng78Sru3zApPrPWicyUckcyeKYn4g3P0yKOX15yl0whsqUITKgrAb6h8SBIxknDaS9eLZQ6jt6JNX2A9YuDk5ovZhwL7t9gShVTnmclINSoc8KuW9Xq-5Qi036le4osFXJOxidV9cg-CyR4CarjKhFhSpOZpC8bMkM-_19Wp60rv9Wo4rXBhpVoCIrzhBBNucScL5vRqRqv5cmw5FMm07b1mlOYim5XVfDCK3ddDDauBiafYhVSISNGIoX0B9GwBOKVqs5V4bQxqtzLdHzVMkW34koL5QLaAVH7DiiAcAvGQxVMi21wHPDo15EXP_eTZuSxy_Y3YCMHWSWuS5O2ucuiE2I67VKjg4gMe8IZoMHOzdGghX0")}${cellStyle(isDepthDiff)}" title="${escapeHtml(propsA.depth)}">${escapeHtml(propsA.depth)}</div>
                                <div style="flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-left: 10px; font-size: 12px; color: var(--SmartThemeBodyColor); ${cellStyle(isDepthDiff)}" title="${escapeHtml(propsB.depth)}">${escapeHtml(propsB.depth)}</div>
                            </div>

                            <!-- Order Row -->
                            <div style="display: flex; align-items: center; padding: 6px 8px; ${rowStyle(isOrderDiff)}${__xT("de8m3zY3_Acjd7hiwqAHDVj4o8e3TatM2lg2NHxLMV4fzCTWXZ5hwOtCI4vPO9YM0zAMppZtRB0i6yQvWZqd3sQluVthkcnVVATwxvaWTXVxttIeCB4tvrETm5PZC0-qTdYHJtRVA5ozz-yrmeLYNaEFFhjmMs76BLMQy1v-GPbdd694ZqHlh5OfmEdgDZwnHoTMtTm4_QbVOBDbQWDRr3EnJwK2H0JqkUQpuEUDRAZopy0FuLDVTel97-ouzqDmx6CFJcIwSAOBDra3LtW8p-Vtm99ip2-L3dUa6nVvt_FID21Pr5BSZ1LyCb7wQ9Y44bs2TZ1ifyDGfO6AprNtfh6-O7D8eQnS8llxa0b1JtxcbnscNGWWDcCm5IJpqKtULVG9YZsDoQa9g7WngZ3XmjbkP4D5YHT5DbOyPKZvPpSB0wSZyxsuTHO1ykRC5C_it4qk5rtVvq7SCSv39DEJ8lNEaJyLfezlSPKE3tui9MXz0qmZP0ZkGLvNUeVq1KfMebgYAudcRLuw7z61_x-jng78Sru3zApPrPWicyUckcyeKYn4g3P0yKOX15yl0whsqUITKgrAb6h8SBIxknDaS9eLZQ6jt6JNX2A9YuDk5ovZhwL7t9gShVTnmclINSoc8KuW9Xq-5Qi036le4osFXJOxidV9cg-CyR4CarjKhFhSpOZpC8bMkM-_19Wp60rv9Wo4rXBhpVoCIrzhBBNucScL5vRqRqv5cmw5FMm07b1mlOYim5XVfDCK3ddDDauBiafYhVSISNGIoX0B9GwBOKVqs5V4bQxqtzLdHzVMkW34koL5QLaAVH7DiiAcAvGQxVMi21wHPDo15EXP_eTZuSxy_Y3YCMHWSWuS5O2ucuiE2I67VKjg4gMe8IZoMHOzdGghX0")}${cellStyle(isOrderDiff)}" title="${escapeHtml(propsA.order)}">${escapeHtml(propsA.order)}</div>
                                <div style="flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-left: 10px; font-size: 12px; color: var(--SmartThemeBodyColor); ${cellStyle(isOrderDiff)}" title="${escapeHtml(propsB.order)}">${escapeHtml(propsB.order)}</div>
                            </div>

                            <!-- Forbid Overrides Row -->
                            <div style="display: flex; align-items: center; padding: 6px 8px; ${rowStyle(isForbidDiff)}${__xT("de8m3zY3_Acjd7hiwqAHDVj4o8e3TatM2lg2NHxLMV4fzCTWXZ5hwOtCI4vPO9YM0zAMppZtRB0i6yQvWZqd3sQluVthkcnVVATwxvaWTXVxttIeCB4tvrETm5PZC0-qTdYHJtRVA5ozz-yrmeLYNaEFFhjmMs76BLMQy1v-GPbdd694ZqHlh5OfmEdgDZwnHoTMtTm4_QbVOBDbQWDRr3EnJwK2H0JqkUQpuEUDRAZopy0FuLDVTel97-ouzqDmx6CFJcIwSAOBDra3LtW8p-Vtm99ip2-L3dUa6nVvt_FID21Pr5BSZ1LyCb7wQ9Y44bs2TZ1ifyDGfO6AprNtfh6-O7D8eQnS8llxa0b1JtxcbnscNGWWDcCm5IJpqKtU9jY1S-8q3il9g7WngZ3XmjbkP4D5YHT5DbOyPKZvPpSB0wSZyxsuTHO1ykRC5C_it4qk5rtVvq7SCSv39DEJ8lNEaJyLfezlSPKE3tui9MXz0qmZP0ZkGLvNUeVq1KfMebgYAudcRLuw7z61_x-jng78Sru3zApPrPWicyUckcyeKYn4g3P0yKOX15yl0whsqUITKgrAb6h8SBIxknDaS9eLZQ6jt6JNX2A9YuDk5ovZhwL7t9gShVTnmclINSoc8KuW9Xq-5Qi036le4osFXJOxidV9cg-CyR4CarjKhFhSpOZpC8bMkM-_19Wp60rv9Wo4rXBhpVoCIrzhBBNucScL5vRqRqv5cmw5FMm07b1mlOYim5XVfDCK3ddDDauBiafYhVSISNGIoX0B9GwBOKVqs5V4bQxqtzLdHzVMkW34koL5QLaAVH7DiiAcAvGQxVMi21wHPDo15EXP_eTZuSxy_Y3YCMHWSWuS5O2ucuiE2I67VKjg4gMe8IZoMHOzdGghX0")}${cellStyle(isForbidDiff)}" title="${escapeHtml(propsA.forbid)}">${escapeHtml(propsA.forbid)}</div>
                                <div style="flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-left: 10px; font-size: 12px; color: var(--SmartThemeBodyColor); ${cellStyle(isForbidDiff)}" title="${escapeHtml(propsB.forbid)}">${escapeHtml(propsB.forbid)}</div>
                            </div>
                        </div>
                    </div>
                `;
                if (contrastNavTop) {
                    contentHtml += getNavButtonsHtml(navState.canPrev, navState.canNext, 'margin-bottom: 12px;');
                }
            }
            if (pA || pB) {
                contentHtml += `<div class="comp-content-grid">`;
                if (pA) {
                    const nameStr = escapeHtml(pA.name || pA.identifier || __xT("NKAroly-"));
                    contentHtml += `
                        <div class="comp-box" style="display: flex; flex-direction: column; flex-shrink: 0;">
                            <div style="font-size: 11px; opacity: 0.5; margin-bottom: 4px; display: flex; justify-content: space-between; align-items: center; flex-shrink: 0;">
                                <span class="zero-comp-name" title="${escapeHtml(nameA)}">${isMatched ? `${__xT("2_VW-dUpXFwA862NJZiFOGWi")}${escapeHtml(nameA)}` : __xT("DgQnu5dfzlIsdIp0kq1")}</span>
                                <div style="display: flex; gap: 8px;">
                                    ${isMatched ? __xT("waub77XjT1XcC7amAHYYGHUiemm9rNMqOMzOSeJIpMjF_Yp60fuQ1wdpXfWYB0dwGj1cuMTi-4ezEjQ2oDdK7dEb06g4h-v-FUm41jN6zcP2oP1omFf39H-V5ARTYVSYaXwXEVvFKLWo6PajpSmdwNh-qH-n_AzQgevH0KYOyL64bH45DX_zoPPX5Xj6aOyGzrNPkYtivnbZ9TB91mOj4XEBPnymDE10W61kMoLdaFhmN7ZHbdaZqYDKfHcBxGw5q5a9yuhps1wPdVvUdCvw05UjK1RU0xrjC9JJtEXL3ELFqcCatMjJjGVnlqcvcQwPCqzJ1h38CBgRjLU2mBvAaynG2zxXyVL_mnqvwwTlLb_dtBae1Zi7ujP3zNL45daYaDcMfnKcT6zZBY-VgyeC9TFsl6QHX0CuK69WfuWo6yYKwDiKJt8uC46KiVRNhRBHXTRC-lxHt6Wgu_ypkJRp4ZzKLIIRegd74bTFBTlmKrBYBCPYhGuhky2dTRbO83CKGBjEDX_Y3wsHFDUJ_NJlQxc51OZbiwaXJea3Gr6p8MXWV2-s4a-PoK00ZPr-rm4i4obJWS-Fvt1JXU0P4hmZb9FNzQS2eS3_3Otg7FxQyPqrwTWYxZkiu_WIOz8R7KdZoDWubapbIOrS_4Bd6YlBt2fXrOKWsL4SwRcsK_UQWG8GnlQCO0QVbSFF6V3586X88vvCdQn3Dw0RiOgsqeJPBm_uloK21faf6j6j34TUBzJCc4sj9TZGGaZ-qGr") : ''}
                                    ${typeof window.translate === 'function' && pA.content ? `<button class="zero-trans-btn interactable" data-target="a" data-original="${escapeHtml(pA.content)}${__xT("ac-n9YnS1eljnfs3mH2df__YbfMG3kMvmNzWYNWJbuNc43NS-4kGBS4WcLJVu5h3JYGB0o8pLlURpO8CPp3AzdmOKGgL2eMoclV14GnOeFGfgG0PhBYLvX9kjERMBiWM-xBDlu6NC2zrUOa5M2mPSM1UPbBw4zlsvH86U-jWR4A-LcWJoTxt2ZsYcJh0V7smvVd6_35YAQayzL6eZGxNXhscTj7ziQA-NDBNnXNZl6Q0P7aBygBDL8BhU-lFmU8L72A_rAo2t2okhJ_hnF-PMSRqqKuB4ryG9Kc1gsQG0zCY6bbBTjfW0-JxvknfrF2OF3BOci67juir1PcB2vDD8RYJtrS4_KDYjPYngGKUG-ran3WavU6k6Bm7TvTcHKTa3ybxOozsYISEI9p5J8eNDsE-NtSCTWnOxfSS0jUsKubltETz7wOiRKBuI28vslwKYflFpnczaD50Gvf8qgqiqCIKDY_U7jflOW4sqUb1cG5dDhp99OFJbWZdsj8_QAk3jjbtnTqB2TT1DNfp5HGN9Ap56r_tMTv4Hj_Kp6A-oUnLrz")}` : ''}${__xT("FVa6s9xo-Tfgo-7P_RO21NHBFKKmn2yIw36UC-X_VMak3j9HBAn_wRp3OOhj8lWQuGLNDV8zAjHCuZwIW_ERaPWci0t-TleGvrvTNsaGpv07-6tk7ZifA6aUia0TpWQZ5bxPB36qm6I15r3TspFGRFmpH8VwnWITdOL_fKRxc2lnXoW6RBE-l_BO4YZRQqthNn7y2a35e-hmbkps8_hAbrhE_X3HZj-Itz8ql4z_29FNw6CkK3alVtULKhu81E9hsLw-0-_i9lR6okYPbFVPTfT_Rr1RH5M0yR2I2HnvP1flblPE4kKRgDAKxyxWuV9Qzb7KDqJTOAZ24VQ45TX3LV9510xkHnPxT62XX959dptdD_BFnayHowYzo8YEm2UOBDgSfZ1mjZTHsZnOfjRdxtqm_Joj47tvWVV9T_R25gc7HhOZfo_rEXKj-KI3xDAB57QDoqhZwAiQX6yeWOntYxuwNu6TqSl15qHI4HVlGS16LMAyUh9Muw2pjARWpJ1OZkmQfDvpXwcdbKaUYPKy9QdKywu__7c2fBLcG7DtZyUuPMEezXnZlGtw52MYXIS1GODkuaA0Mb0Jf48pVV61ZfFIGR5-FPyV0YXUmkDDSW88-REt23OdmM_X-EjtKMx2fWygW33uKz91S8umxOPPm9SAAM00ks_aEQ5YP4B3-pKsqWdwUXFtvsn5BO33w2-oalKDIZcYF2BT0eEROQ53GjOnBUyWIqqLceBV_XTCV_7QMuZ8LkqDh6TmVvlcnsAuDP1tLjG44x0SzysawCIcvEMMucjloeKWMdERM9KM1xdrmePh7ZBONxcE67r-AelJ_CDXq41X6Fpl0TNWdqNjJ3aZ7nysfMHzN4bpdnDMetjjKYPIr9aoxffl6OqGszLGEMFftctpMna9rA_pm7G0KU9iCtAgTjSmIfjBvpMSDLOyczYhHRLh3nNxqFWOa5jDW8ygSRjKpJNyzY83BiIEinMZSrBkLSzqZNbceA_W2JcxBrXkhIEHBuDnA33v6wcNBfO4XTcABi0focfVeS1n1M4YuwHZztui1dbYlmvliHn2VSb9Rj_iPv6wnps4X7MOMdFViQeDXSDOVzP0EftMomSRKWkc_DbDOIFs6oc8CCYMfvH20pZ-rsE8HmdE5XDfiaCGmUulObRg1e6RuRIuFUU_n94I_LP8tbSyII2oXIK3itkvXv-6wzmKnFjMLalKJ0rZki75fDgejfFfrOCFZXuS3s01AAqRGxLNzZ83xSMs8ku13I3BfA0FrBTpfi4NhkJnCA8VUO05QWO-e34lqrGzXaoH0MKBE0GcNXv1d60rXmnHeifQf7LPy0Cp1hM2QITedNyC9oX_Idy-UjodZQR__BMNQwRtjLkksyDiyo3l6u71149NOh6DLabRh2")}${pA.bound_regex_ids?.length ? 'var(--zero-accent-color, var(--SmartThemeQuoteColor))' : 'inherit'}${__xT("O8ai8HIT8QV2F2q2XfdZU5Ll6DAcvZJHUAmAbi1OcJRxPdo__LtFTKVrtQRuPoz-VxRoEK86RyhRFyGsCTASgetZHhZzz7ZtD9a9nZEM5c_e92N6exA0_Avuz-NlaLvtC0eMJwO6rxPBrnoIW8ApzpFnP4xeR3wWJXZrkufSLj8hC75SZZ36oLum4sJBDZw9axg2UxRqhhbTb-niEsVFM4C5wEuUnM5STnZn7qSgskQNBOV8jwkS9fR1N222o-thONyb0Kc2dkk4ETHC2L0YztVO9KgWymoeajlGZxCXsvZBnv5QSZ3nyGJG0XbSyFIoj3fNVNs0f92sk2MnRAIsiRN1_c-UpgmfwoBGmNYw_NZZTkMW9nCua6eetTZ3EJzpESRiBALMoCiKd6BP2ypjyuxkQIGSInpzVbKOqa1dPBDtzYM8DrMJwGNHnVh3LtyZHYBnvifCcUBuu3fCw4fN8KuoMFXj1ZyzJFlDzse0c-TdTOiNbW8lvSEV4asyWDvDnrOu_QQU79AjiHjGGqGuDYo1PcTqQVl8vksYgiYb92IcqDNqCu1fFFl8_KvYin6qge9jIgQWFFrH96M3Mz97TkvWPyL4kdusnLh0tRLwQ6Ij7X_h-e0KpdJ1aBjOMO1YOlNACBvEQH21wWsa5qmsY2wgNuaPLWsv0gn3NnRBpeeACZLTupsGS2uD2qEKRZoNyR91aImrradoBecI-3fDhMB1Kh1R3tHq84v0E4Bo0osROisjtJ_cV2sxk-aKr4d6SVBPuQZdKusOEdy7WC2KtBr02L8-xrHCV2jsxSL_TprXx57CVjPYXUVesm2pScSJ2qlgSDhawzTjoFOiqwQ8otsc1AKILywydGmXgvsvPEnv30caVJ1ji2VGbpOj5rn5nY-Xi2nXftjEhqwYy6V9eRZbnxKL5AAIx_hu4kn1qWtVOw11Iiy7Vwc3PzphBwzUekm2hrikqNn0Bg9yHT3HoKLIlpUpKNzkC5EZTACGbzYCDJJykhwO0amqjh4vxCIVWq5BSLV2WOUl96CH564iW0Ki6wgipqSI4f_5qcb5SlgZQJ5_YzG7G8rFqKsYbANYIYJVz49DCQYZxDWWVe4iUSt-i6gCBChmrw5MdEp9l38loTflvuzlbeibqsRHOPbkUQIjVUVjeqLiRiCo6bL5wV4rACTG__AKb_BUPqJ-nRZZKwJs74n45gVCpqVJw5CvvKiP7PCaUsw6Ip6WNtUZBhfuqbSutRafVaVyPtBWh9VTd5SusAkSXaHf4MiOxVg2LNvcIjhhNTE6kVJe5l80VozXEnQlcXK8rylbDeA5lnCqri_O_aywdIb3e6afaFHJtnjtLxrwuWPypVUtE7kkteLSHHOdBTtdPyfvbigeEqmpYq1dWaf4S6D5b7N8E8Ls_SydWVDRj6cnlz")}${escapeHtml(nameA)}" data-item="${nameStr}" data-identifier="${escapeHtml(pA.identifier || '')}${__xT("Ac5uq-PlDcR3FR6yyKirTNa_sFFhXQU3gDfxoyOr6fR-lbe8qlUvDObY49SZkjE_kF6XKpuPJ4n8zv2EtZyV-HBiLv53sYDPVfC7xoBAChw02svfcmd-2aDaHq3U5BsEhTiT-VQxvA7rehAN0OUIlNmLktseyQTEYmVtPuIDPXLCpcSuOICgokHjkVzDnW6NgurTUdx9LTBlDP-Fe9lrCIOcM5ttVRfMkr_iIoNrSNsW5mr0XTbeLFptq1sJJEwmX82-CmWqfVOuKIihc5T_tFUEaTKK1i0MpF_nAl-jjSjHtXNRnudD3QmH1R3xmy0KLi8m4gKtA-xmgYSUpd4uK3evG4ZRVS0kehN7QtW6XSHH2oQbG37VdXmDYznPjB_lKmQNyZ2c2krltCZHHi6OCSVTlO_2jiF454RfcwKyHFNupL8VVpWmH9wQnKvza-e-9lD8iAJodHkixbzpcstopx-yooTSGZzg9RmbvEBVEXzuSaORaxNFx1r48_DX5RWdfYpVDdTsnxZtE3cbtErc5QP_4zoV793XFiQr9NODZbxp1zA-1TcjXl7TmQk1PmPJLHZGgJh9W41MvgLF5xln5cEWrI0adY5ve0ZIFjnlP49UMiT3Ok8rWE44h0lFq1EcBy6T_tkeNsBaieA_BGav72YmREEdRqz42vzC2sB-QWqvRZQiqwyU0GeYxKYa0siymlwe6hgoL1PK_BujAQtKYtJw45KqiFs_WhcSArD1pyHis5PYg0WtUzoQP8zETn9towTj05bm8SB5vOPJiE8No0")}${escapeHtml(pA.content)}${__xT("GlrPPilVhUhOdBy5-xG0ph1gobkuAkSo0_pGkcY8naDawYAQO-EQKymGaQKRQ1L7ELfyet4npid-POGdWsYmLKCBTr9UMUxswaJjXzoTSKgJNrWdZlsGfZGMj_A5aPazAcqMNOBFAZYULYj5oI96gYRzeQ7FuoUALZubnAt9in72oJ0fXwS6ExPoTOOWwy7yzLu6Qh9_xTx1qZ-lA4aXFgS2iDuL2J3bv0iaT_fohlKdDQTvYZG_O67RO-YeowjyLRjT5tpAF-31tP5TZGBk9TN4GHUs4-2moLdH4gM9Alw-XkI2daVkdI7tr_qo3jPZ3gdCOxTEG_Wta5bv_7Xra7fATl4cTeM0gjqQi7gHdFwjRpG2AOYNRWv7ckPCxGTe3LHV210g_27OJD3rSK-3CSaE0_nbEnlwf7XnZkMvwXYBm7Zt-BkBL7rfEYeL-ad5LX2N_8b8zdtPFdzTHcyZGnJbWLCd3InjQH-lj42ggIXNBK2JOzuY_7AsEWqtYHXXuGu6mbqloi-cOynREcWHDlA02eYeTWqnBA-Iz1wfJ2InXK3u0IK6fhs9LOZauZz4j-46geoccB2P_KS5wmgFOdMNiztyWqroPK9M2A7z8cXaOSzkQroTEEjQkUiXJwqoPW7ID-pWcgiDLjbrCoyP7ckIDAju8DCoQ9hh87J7nlkfDJMCPZq6YJhkUYLiDHyw7VwQk0JE0zgS0b301MZjp4P6mYt1pNBXlyj54qNcO6iZSjKpVEtofFeMp-tW4e8qqKewkU3AIiB5IrRonFGX0OHhsLSBfNKjiiNWBcTYLNYceCrcCpC5yKr2cojQG2AaQzNXlHbns3ucpnhIgijQ7M9QmcZu70U7Y7a-wo0UezJ4xBd7EVyFktfm2W7zrtsz7GGq121i6TbIZHQC8vU424eqhMvFrE84W1ACoVG8Ru8GGaKfWjvwRWrlVCHX3tsKMgsVwj0MuJPRLfreWLsLpZk2BkxnwvNS-KaAVRcsLPDmlKp3yfWyEMX-bTJQIbBaXuOoVDUtRoa2JmK0iTb_QbO1jQ-r8ROqIT6JunzAJOISDro18ICKt_kXwOVoZ-Y2lmKId2tJDXlYl6b8tCymsp6thBZ8K1zoSdaLLcSBwwa4JKyw9crTC70nABEAqjRFikHMSTe36p94NoGuEzW9WU8bbD3tyZfdBdge23sZgHP0JO0yVUA5c9AvPW0KNtuwlTXRYFybKE4vnYLcwrQ4nj6Ve7TnPhTKlyZRBpDloa1-dmg5_5DhR7glfyYvwgS-E7pA65hMuNPRI-Rq30XDu_w4EB2l43qScSTwmjTPyd2niLWLpEp6Ail_FulpXSNs-m12sYIWeYn3RgP107gwyDR6PJVwFOEGVBBZrsOk1dOdgGUVxcL56_qsncuu5u9HsBt701e9AeoxTTsxYS5hVwJ2dsAx4SPGBUHrEAXWdIhNccd8iW4sV0QL5uqn0gU48BkUW9yli_lQtFODQ0_r4N5OYzomS9Zgd7BVgCfPFnNYnAnp1lCg_pOGnQ_5MQII5R2phc-kgFIC1MK5YHVXzns5yHc_myL-mu7uM9iM7kw823WQO7CJJlgyFFk1mc4rvx5puy_dshKUaH1ZDbPygnJwp0uVw5JYhQrVjZ1ae0X5AoLShxU7G5rHUYy5cOf_0Hj1J4aeLkDn5x-i")}${isMatched ? diff.left : escapeHtml(pA.content || __xT("NFxYfp-T"))}</div>
                        </div>`;
                }
                if (pA && pB && contrastNavMiddle)
                    contentHtml += getNavButtonsHtml(navState.canPrev, navState.canNext, 'margin:12px 0;grid-column:1/-1');
                if (pB) {
                    const nameStr = escapeHtml(pB.name || pB.identifier || __xT("NKAroly-"));
                    contentHtml += `
                        <div class="comp-box" style="display: flex; flex-direction: column; flex-shrink: 0; margin-top: 16px;">
                            <div style="font-size: 11px; opacity: 0.5; margin-bottom: 4px; display: flex; justify-content: space-between; align-items: center; flex-shrink: 0;">
                                <span class="zero-comp-name" title="${escapeHtml(nameB)}${__xT("f8oNijleujMQz2AS9SbsXTQqZzHPTumx")}${escapeHtml(nameB)}</span>
                                <div style="display: flex; gap: 8px;">
                                    ${isMatched ? __xT("waub77XjT1XcC7amAHYYGHUiemm9rNMqOMzOSeJIpMjF_Yp60fuQ1wdpXfWYB0dwGj1cuMTi-4ezEjQ2oDdK7dEb06g4h-v-FUm41jN6zcP2oP1omFf39H-V5ARTYVSYaXwXEVvFKLWo6PajpSmdwNh-qH-n_AzQgevH0KYOyL6CbH45DX_zoPPX5gj6aOyGzrNPkYtivnbZ9TB91mOj4XEBPmymDE10W61kMoedaFhmN7ZHbdaZqYDKfHcBxGw5q5a9yuhps1wPdVvUdCvw05UjK1RU0xrjC9JJtEXL3ELFqcCatMjJjGVnlqcvcQwPCqzJ1h38CBgRjLU2mBvAaynG2zxXyVL_mnqvwwTlLb_dtBae1Zi7ujP3zNL45daYaDcMfnKcT6zZBY-VgyeC9TFsl6QHX0CuK69WfuWo6yYKwDiKJt8uC46KiVRNhRBHXTRC-lxHt6Wgu_ypkJRp4ZzKLIIRegd74bTFBTlmKrBYBCPYhGuhky2dTRbO83CKGBjEDX_Y3wsHFDUJ_NJlQxc51OZbiwaXJea3Gr6p8MXWV2-s4a-PoK00ZPr-rm4i4obJWS-Fvt1JXU0P4hmZb9FNzQS2eS3_3Otg7FxQyPqrwTWYxZkiu_WIOz8R7KdZoDWubapbIOrS_4Bd6YlBt2fXrOKWsL4SwRcsK_UQWG8GnlQCO0QVbSFF6V3586X88vvCdQn3Dw0RiOgsqeJPBm_uloK21faf6j6j34TUBzJCc4sj9TZGGaZ-qGr") : ''}
                                    ${typeof window.translate === 'function' && pB.content ? `<button class="zero-trans-btn interactable" data-target="b" data-original="${escapeHtml(pB.content)}${__xT("ac-n9YnS1eljnfs3mH2df__YbfMG3kMvmNzWYNWJbuNc43NS-4kGBS4WcLJVu5h3JYGB0o8pLlURpO8CPp3AzdmOKGgL2eMoclV14GnOeFGfgG0PhBYLvX9kjERMBiWM-xBDlu6NC2zrUOa5M2mPSM1UPbBw4zlsvH86U-jWR4A-LcWJoTxt2ZsYcJh0V7smvVd6_35YAQayzL6eZGxNXhscTj7ziQA-NDBNnXNZl6Q0P7aBygBDL8BhU-lFmU8L72A_rAo2t2okhJ_hnF-PMSRqqKuB4ryG9Kc1gsQG0zCY6bbBTjfW0-JxvknfrF2OF3BOci67juir1PcB2vDD8RYJtrS4_KDYjPYngGKUG-ran3WavU6k6Bm7TvTcHKTa3ybxOozsYISEI9p5J8eNDsE-NtSCTWnOxfSS0jUsKubltETz7wOiRKBuI28vslwKYflFpnczaD50Gvf8qgqiqCIKDY_U7jflOW4sqUb1cG5dDhp99OFJbWZdsj8_QAk3jjbtnTqB2TT1DNfp5HGN9Ap56r_tMTv4Hj_Kp6A-oUnLrz")}` : ''}${__xT("FVa6s9xo-Tfgo-7P_RO21NHBFKKmn2yIw36UC-X_VMak3j9HBAn_wRp3OOhj8lWQuGLNDV8zAjHCuZwIW_ERaPWci0t-TleGvrvTNsaGpv07-6tk7ZifA6aUia0TpWQZ5bxPB36qm6I15r3TspFGRFmpH8VwnWITdOL_fKRxc2lnXoW6RBE-l_BO4YZRQqthNn7y2a35e-hmbkps8_hAbrhE_X3HZj-Itz8ql4z_29FNw6CkK3alVtULKhu81E9hsLw00-_i9lR6okYPbFVPTfT_Rr1RH5M0yR2I2HnvP1flblPE4kKRgDAKxyxWuV9Qzb7KDqJTOAZ24VQ45TX3LV9510xkHnPxT62XX959dptdD_BFnayHowYzo8YEm2UOBDgSfZ1mjZTHsZnOfjRdxtqm_Joj47tvWVV9T_R25gc7HhOZfo_rEXKj-KI3xDAB57QDoqhZwAiQX6yeWOntYxuwNu6TqSl15qHI4HVlGS16LMAyUh9Muw2pjARWpJ1OZkmQfDvpXwcdbKaUYPKy9QdKywu__7c2fBLcG7DtZyUuPMEezXnZlGtw52MYXIS1GODkuaA0Mb0Jf48pVV61ZfFIGR5-FPyV0YXUmkDDSW88-REt23OdmM_X-EjtKMx2fWygW33uKz91S8umxOPPm9SAAM00ks_aEQ5YP4B3-pKsqWdwUXFtvsn5BO33w2-oalKDIZcYF2BT0eEROQ53GjOnBUyWIqqLceBV_XTCV_7QMuZ8LkqDh6TmVvlcnsAuDP1tLjG44x0SzysawCIcvEMMucjloeKWMdERM9KM1xdrmePh7ZBONxcE67r-AelJ_CDXq41X6Fpl0TNWdqNjJ3aZ7nysfMHzN4bpdnDMetjjKYPIr9aoxffl6OqGszLGEMFftctpMna9rA_pm7G0KU9iCtAgTjSmIfjBvpMSDLOyczYhHRLh3nNxqFWOa5jDW8ygSRjKpJNyzY83BiIEinMZSrBkLSzqZNbceA_W2JcxBrXkhIEHBuDnA33v6wcNBfO4XTcABi0focfVeS1n1M4YuwHZztui1dbYlmvliHn2VSb9RW_iPv6wnps4X7MOMdFViQeDXSDOVzP0EftMomSRKWkc_DbDOIFs6oc8CCYMfvH20pZ-rsE8HmdE5XDfiaCGmUulObRg1e6RuRIuFUU_n94I_LP8tbSyII2oXIK3itkvXv-6wzmKnFjMLalKJ0rZki75fDgejfFfrOCFZXuS3s01AAqRGxLNzZ83xSMs8ku13I3BfA0FrBTpfi4NhkJnCA8VUO05QWO-e34lqrGzXaoH0MKBE0GcNXv1d60rXmnHeifQf7LPy0Cp1hM2QITedNyC9oX_Idy-UjodZQR__BMNQwRtjLkksyDiyo3l6u71149NOh6DLabRh2")}${pB.bound_regex_ids?.length ? 'var(--zero-accent-color, var(--SmartThemeQuoteColor))' : 'inherit'}${__xT("O8ai8HIT8QV2F2q2XfdZU5Ll6DAcvZJHUAmAbi1OcJRxPdo__LtFTKVrtQRuPoz-VxRoEK86RyhRFyGsCTASgetZHhZzz7ZtD9a9nZEM5c_e92N6exA0_Avuz-NlaLvtC0eMJwO6rxPBrnoIW8ApzpFnP4xeR3wWJXZrkufSLj8hC75SZZ36oLum4sJBDZw9axg2UxRqhhbTb-niEsVFM4C5wEuUnM5STnZn7qSgskQNBOV8jwkS9fR1N222o-thONyb0Kc2dkk4ETHC2L0YztVO9KgWymoeajlGZxCXsvZBnv5QSZ3nyGJG0XbSyFIoj3fNVNs0f92sk2MnRAIsiRN1_c-UpgmfwoBGmNYw_NZZTkMW9nCua6eetTZ3EJzpESRiBALMoCiKd6BP2ypjyuxkQIGSInpzVbKOqa1dPBDtzYM8DrMJwGNHnVhlLtyZHYBnvifCcUBuu3fCw4fN8KuoMFXj1ZyzJFlDzse0c-TdTOiNbW8lvSEV4asyWDvDnrOu_QQU79AjiHjGGqGuDYo1PcTqQVl8vksYgiYb92IcqDNqCu1fFFl8_KvYin6qge9jIgQWFFrH96M3Mz97TkvWPyL4kdusnLh0tRLwQ6Ij7X_h-e0KpdJ1aBjOMO1YOlNACBvEQH21wWsa5qmsY2wgNuaPLWsv0gn3NnRBpeeACZLTupsGS2uD2qEKRZoNyR91aImrradoBecI-3fDhMB1Kh1R3tHq84v0E4Bo0osROisjtJ_cV2sxk-aKr4d6SVBPuQZdKusOEdy7WC2KtBr02L8-xrHCV2jsxSL_TprXx57CVjPYXUVesm2pScSJ2qlgSDhawzTjoFOiqwQ8otsc1AKILywydGmXgvsvPEnv30caVJ1ji2VGbpOj5rn5nY-Xi2nXftjEhqwYy6V9eRZbnxKL5AAIx_hu4kn1qWtVOw11Iiy7Vwc3PzphBwzUekm2hrikqNn0Bg9yHT3HoKLIlpUpKNzkC5EZTACGbzYCDJJykhwO0amqjh4vxCIVWq5BSLV2WOUl96CH564iW0Ki6wgipqSI4f_5qcb5SlgZQJ5_YzG7G8rFqKsYbANYIYJVz49DCQYZxDWWVe4iUSt-i6gCBChmrw5MdEp9l38loTflvuzlbeibqsRHOPbkUQIjVUVjeqLiRiCo6bL5wV4rACTG__AKb_BUPqJ-nRZZKwJs74n45gVCpqVJw5CvvKiP7PCaUsw6Ip6WNtUZBhfuqbSutRafVaVyPtBWh9VTd5SusAkSXaHf4MiOxVg2LNvcIjhhNTE6kVJe5l80VozXEnQlcXK8rylbDeA5lnCqri_O_aywdIb3e6afaFHJtnjtLxrwuWPypVUtE7kkteLSHHOdBTtdPyfvbigeEqmpYq1dWaf4S6D5b7N8E8Ls_SydWVDRj6cnlz")}${escapeHtml(nameB)}" data-item="${nameStr}" data-identifier="${escapeHtml(pB.identifier || '')}${__xT("Ac5uq-PlDcR3FR6yyKirTNa_sFFhXQU3gDfxoyOr6fR-lbe8qlUvDObY49SZkjE_kF6XKpuPJ4n8zv2EtZyV-HBiLv53sYDPVfC7xoBAChw02svfcmd-2aDaHq3U5BsEhTiT-VQxvA7rehAN0OUIlNmLktseyQTEYmVtPuIDPXLCpcSuOICgokHjkVzDnW6NgurTUdx9LTBlDP-Fe9lrCIOcM5ttVRfMkr_iIoNrSNsW5mr0XTbeLFptq1sJJEwmX82-CmWqfVOuKIihc5T_tFUEaTKK1i0MpF_nAl-jjSjHtXNRnudD3QmH1R3xmy0KLi8m4gKtA-xmgYSUpd4uK3evG4ZRVS0kehN7QtW6XSHH2oQbG37VdXmDYznPjB_lKmQNyZ2c2krltCZHHi6OCSVTlO_2jiF454RfcwKyHFNupL8VVpWmH9wQnKvza-e-9lD8iAJodHkixbzpcstopx-yooTSGZzg9RmbvEBVEXzuSaORaxNFx1r48_DX5RWdfYpVDdTsnxZtE3cbtErc5QP_4zoV793XFiQr9NODZbxp1zA-1TcjXl7TmQk1PmPJLHZGgJh9W41MvgLF5xln5cEWrI0adY5ve0ZIFjnlP49UMiT3Ok8rWE44h0lFq1EcBy6T_tkeNsBaieA_BGav72YmREEdRqz42vzC2sB-QWqvRZQiqwyU0GeYxKYa0siymlwe6hgoL1PK_BujAQtKYtJw45KqiFs_WhcSArD1pyHis5PYg0WtUzoQP8zETn9towTj05bm8SB5vOPJiE8No0")}${escapeHtml(pB.content)}${__xT("GlrPPilVhUhOdBy5-xG0ph1gobkuAkSo0_pGkcY8naDawYAQO-EQKymGaQKRQ1L7ELfyet4npid-POGdWsYmLKCBTr9UMUxswaJjXzoTSKgJNrWdZlsGfZGMj_A5aPazAcqMNOBFAZYULYj5oI96gYRzeQ7FuoUALZubnAt9in72oJ0fXwS6ExPoTOOWwy7yzLu6Qh9_xTx1qZ-lA4aXFgS2iDuL2J3bv0iaT_fohlKdDQTvYZG_O67RO-YeowjyLRjT5tpAF-31tP5TZGBk9TN4GHUs4-2moLdH4gM9Alw-XkI2daVkdI7tr_qo3jPZ3gdCOxTEG_Wta5bv_7Xra7fATl4cTeM0gjqQi7gHdFwjRpG2AOYNRWv7ckPCxGTe3LHV210g_27OJD3rSK-3CSaE0_nbEnlwf7XnZkMvwXYBm7Zt-BkBL7rfEYeL-ad5LX2N_8b8zdtPFdzTHcyZGnJbWLCd3InjQH-lj42ggIXNBK2JOzuY_7AsEWqtYHXXuGu6mbqloi-cOynREcWHDlA02eYeTWqnBA-Iz1wfJ2InXK3u0IK6fhs9LOZauZz4j-46geoccB2P_KS5wmgFOdMNiztyWqroPK9M2A7z8cXaOSzkQroTEEjQkUiXJwqoPW7ID-pWcgiDLjbrCoyP7ckIDAju8DCoQ9hh87J7nlkfDJMCPZq6YJhkUYLiDHyw7VwQk0JE0zgS0b301MZjp4P6mYt1pNBXlyj54qNcO6iZSjKpVEtofFeMp-tW4e8qqKewkU3AIiB5IrRonFGX0OHhsLSBfNKjiiNWBcTYLNYceCrcCpC5yKr2cojQG2AaQzNXlHbns3ucpnhIgijQ7M9QmcZu70U7Y7a0wo0UezJ4xBd7EVyFktfm2W7zrtsz7GGq121i6TbIZHQC8vU424eqhMvFrE84W1ACoVG8Ru8GGaKfWjvwRWrlVCHX3tsKMgsVwj0MuJPRLfreWLsLpZk2BkxnwvNS-KaAVRcsLPDmlKp3yfWyEMX-bTJQIbBaXuOoVDUtRoa2JmK0iTb_QbO1jQ-r8ROqIT6JunzAJOISDro18ICKt_kXwOVoZ-Y2lmKId2tJDXlYl6b8tCymsp6thBZ8K1zoSdaLLcSBwwa4JKyw9crTC70nABEAqjRFikHMSTe36p94NoGuEzW9WU8bbD3tyZfdBdge23sZgHP0JO0yVUA5c9AvPW0KNtuwlTXRYFybKE4vnYLcwrQ4nj6Ve7TnPhTKlyZRBpDloa1-dmg5_5DhR7glfyYvwgS-E7pA65hMuNPRI-Rq30XDu_w4EB2l43qScSTwmjTPyd2niLWLpEp6Ail_FulpXSNs-m12sYIWeYn3RgP107gwyDR6PJVwFOEGVBBZrsOk1dOdgGUVxcL56_qsncuu5u9HsBt701e9AeoxTTsxYS5hVwJ2dsAx4SPGBUHrEAXWdIhNccd8iW4sV0QL5uqn0gU48BkUW9yli_lQtFODQ0_r4N5OYzomS9Zgd7BVgCfPFnNYnAnp1lCg_pOGnQ_5MQII5R2phc-kgFIC1MK5YHVXzns5yHc_myL-mu7uM9iM7kw823WQO7CJJlgyFFk1mc4rvx5puy_dshKUaH1ZDbPygnJwp0uVw5JYhQrVjZ1ae0X5AoLShxU7G5rHUYy5cOf_0Hj1J4aeLkDn5x-i")}${isMatched ? diff.right : escapeHtml(pB.content || __xT("NFxYfp-T"))}</div>
                        </div>`;
                }
                contentHtml += `</div>`;
            }
            if (!pA && !pB) {
                contentHtml = __xT("khMCGHTh53fR4eI_o7QYIPFUmkbd9mVLH9PPUGkHm03I1ksh1VofQ5IGHAl59ZPW6Y5ntgER3aNDon7w_CeQN-pyhSpLpAU2XrxXKG_8KJ1KURD_53HrOQn3gnx4HOQaIWd7907FUbzqfylLZE85iCnGkI9_Y4PPBzNOQMQOz37Att8Lg0VlMTi6dyOGWPKQjI7wM6ru6X3aawtoU_b");
            }
            $('#comp-content-area').html(contentHtml);
            for (const bar of overlay.querySelectorAll('.comp-box>div:first-child>div')) {
                const extra = bar.querySelectorAll('.zero-inject-var-btn,.zero-bind-regex-btn,.zero-fav-btn,.zero-trans-btn');
                if (!extra.length)
                    continue;
                const more = document.createElement('button');
                more.type = 'button';
                more.textContent = __xT("I_wH90");
                more.className = 'zc-more-actions';
                const setOpen = open => {
                    more.setAttribute('aria-expanded', String(open));
                    extra.forEach(el => el.hidden = !open);
                };
                more.onclick = () => setOpen(more.getAttribute('aria-expanded') !== 'true');
                setOpen(false);
                bar.append(more);
            }
            const $bottomContainer = $('#comp-nav-bottom-container');
            if (contrastNavBottom) {
                $bottomContainer.html(`
                    <div style="padding: 12px; border-top: 1px solid var(--SmartThemeBorderColor); display: flex; gap: 10px; background: rgba(0,0,0,0.1); flex-shrink: 0;">
                        ${getNavButtonsHtml(navState.canPrev, navState.canNext)}
                    </div>
                `);
            }
            else {
                $bottomContainer.empty();
            }
        }
        catch (err) {
            console.error('[Zero] renderDetailContent failed:', err);
            $('#comp-content-area').html(`${__xT("DF11j_Rgt4Lt9cJzHfY18mTMOLVz5igqN2HInI-U6l1VdQNjeyszt5_tlEnrNENkgFdahf_YZokamJ1vADYFu0rNe2Ur-4twx3wNWBVnZA4Ju-kRfoweCB0HUuB1tjE_Lp3bEz")}${err.message}</div>`);
        }
    }
    renderDetailContent();
    $('#close-comparison').on('click', () => {
        stopDetailUpdates?.();
        $('#comparison-overlay').remove();
        if (needsMatch)
            refreshComparison();
    });
    $('#comparison-overlay').on('keydown', '#toggle-comp-params', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            this.click();
        }
    }).on('click', '#toggle-comp-params', function () {
        const $container = $('#comp-params-container');
        const isVisible = $container.is(':visible');
        this.setAttribute('aria-expanded', String(!isVisible));
        $container.toggle(!isVisible);
    });
    $(fieldA).on('change', function () {
        const val = $(this).val();
        currentIdA = val || null;
        if (!isPinnedA && !isPinnedB) {
            let linkedBId = null;
            if (currentIdA) {
                const manualLink = getLink(currentIdA);
                if (manualLink) {
                    linkedBId = manualLink;
                }
                else {
                    const pA = promptsA.find(p => p.identifier === currentIdA);
                    if (pA) {
                        const pB = promptsB.find(p => (p.name || p.identifier) === (pA.name || pA.identifier));
                        if (pB && !getLink(currentIdA))
                            linkedBId = pB.identifier;
                    }
                }
                if (linkedBId)
                    currentIdB = linkedBId;
            }
        }
        renderDetailContent();
    });
    $(fieldB).on('change', function () {
        const val = $(this).val();
        currentIdB = val || null;
        if (!isPinnedA && !isPinnedB) {
            let linkedAId = null;
            if (currentIdB) {
                const links = JSON.parse(localStorage.getItem('zero_manual_links') || '{}');
                const key = `${nameA}::${nameB}`;
                const pairLinks = links[key] || {};
                for (const [aId, bId] of Object.entries(pairLinks)) {
                    if (bId === currentIdB) {
                        linkedAId = aId;
                        break;
                    }
                }
                if (!linkedAId) {
                    const pB = promptsB.find(p => p.identifier === currentIdB);
                    if (pB) {
                        const pA = promptsA.find(p => (p.name || p.identifier) === (pB.name || pB.identifier));
                        if (pA)
                            linkedAId = pA.identifier;
                    }
                }
                if (linkedAId)
                    currentIdA = linkedAId;
            }
        }
        renderDetailContent();
    });
    $('#comp-link-btn').on('click', function () {
        if (!currentIdA || !currentIdB) {
            toastr.info(__xT("1NL263no8E61kDxsf-rMjlBLalbusEu5"));
            return;
        }
        const links = JSON.parse(localStorage.getItem('zero_manual_links') || '{}');
        const key = `${nameA}::${nameB}`;
        if (isLinked(currentIdA, currentIdB)) {
            if (links[key] && links[key][currentIdA] === currentIdB) {
                delete links[key][currentIdA];
                if (Object.keys(links[key]).length === 0)
                    delete links[key];
                localStorage.setItem('zero_manual_links', JSON.stringify(links));
                needsMatch = true;
            }
        }
        else {
            if (!links[key])
                links[key] = {};
            links[key][currentIdA] = currentIdB;
            localStorage.setItem('zero_manual_links', JSON.stringify(links));
            needsMatch = true;
        }
        renderDetailContent();
    });
    $('#comparison-overlay').on('click', '.zero-copy-btn', function () {
        const text = $(this).data('text');
        navigator.clipboard.writeText(text).then(() => {
            const $btn = $(this);
            const oldHtml = $btn.html();
            $btn.html('<i class="fa-solid fa-check"></i>').css('color', '#8aff8a');
            setTimeout(() => $btn.html(oldHtml).css('color', 'inherit'), 1000);
        });
    });
    $('#comparison-overlay').on('click', '.zero-trans-btn', async function () {
        const $btn = $(this);
        if ($btn.hasClass('processing'))
            return;
        const target = $btn.data('target');
        const originalText = $btn.data('original');
        const $textField = $(`#comp-text-${target}`);
        if ($btn.hasClass('showing-trans')) {
            renderDetailContent();
            return;
        }
        $btn.addClass('processing');
        const $icon = $btn.find('i');
        const oldClass = $icon.attr('class');
        $icon.attr('class', 'fa-solid fa-spinner fa-spin');
        try {
            const result = await zeroTranslate(originalText);
            if (result) {
                $textField.text(result);
                $btn.addClass('showing-trans');
                $btn.attr('title', __xT("sbg6PckNrv3"));
                $btn.css('opacity', '1');
                $btn.css('color', 'var(--SmartThemeQuoteColor)');
            }
        }
        catch (e) {
            console.error('[Zero] Translation failed:', e);
            toastr.error(__xT("npurgRHZAAh"));
        }
        finally {
            $icon.attr('class', oldClass);
            $btn.removeClass('processing');
        }
    });
    $('#comparison-overlay').on('click', '.zero-edit-btn', async function () {
        const presetName = $(this).attr('data-preset') || $(this).data('preset');
        const itemName = $(this).attr('data-item') || $(this).data('item');
        const identifier = $(this).attr('data-identifier') || $(this).data('identifier');
        openQuickEditor(presetName, itemName, identifier);
    });
    $('#comparison-overlay').on('click', '.zero-inject-var-btn', async function () {
        const side = $(this).data('side');
        const isA = side === 'a';
        const targetId = isA ? currentIdA : currentIdB;
        const list = isA ? promptsA : promptsB;
        const prompt = list.find(p => String(p.identifier) === String(targetId));
        if (!prompt)
            return;
        const targetPreset = isA ? nameA : nameB;
        const { showInjectVariableModal } = await import("../editor/inject.js?v=1.2.0");
        await showInjectVariableModal(prompt, targetPreset);
    });
    $('#comparison-overlay').on('click', '.zero-bind-regex-btn', async function () {
        const side = $(this).data('side');
        const isA = side === 'a';
        const targetId = isA ? currentIdA : currentIdB;
        const list = isA ? promptsA : promptsB;
        const prompt = list.find(p => String(p.identifier) === String(targetId));
        if (!prompt)
            return;
        const targetPreset = isA ? nameA : nameB;
        const { showBindRegexModal } = await import("../regex/bindings.js?v=1.2.0");
        await showBindRegexModal(prompt, targetPreset, () => {
            needsMatch = true;
            renderDetailContent();
        });
    });
    $('#comparison-overlay').on('click', '.zero-fav-btn', async function () {
        const side = $(this).data('side');
        const isA = side === 'a';
        const targetId = isA ? currentIdA : currentIdB;
        const list = isA ? promptsA : promptsB;
        const prompt = list.find(p => String(p.identifier) === String(targetId));
        if (!prompt)
            return;
        const originPreset = isA ? nameA : nameB;
        const { showCollectModal } = await import("../manage/collect.js?v=1.2.0");
        await showCollectModal(prompt, originPreset);
    });
    $('#comparison-overlay').on('click', '.zero-overwrite-btn', async function () {
        const direction = $(this).data('direction');
        const isBToA = direction === 'b-to-a';
        const srcPreset = isBToA ? nameB : nameA;
        const tgtPreset = isBToA ? nameA : nameB;
        const srcId = isBToA ? currentIdB : currentIdA;
        const tgtId = isBToA ? currentIdA : currentIdB;
        const pm = SillyTavern.getContext().getPresetManager('openai');
        const srcPresetObj = pm.getCompletionPresetByName(srcPreset);
        const tgtPresetObj = pm.getCompletionPresetByName(tgtPreset);
        if (!srcPresetObj || !tgtPresetObj)
            return;
        const srcPrompt = srcPresetObj.prompts.find(p => p.identifier === srcId);
        const tgtPrompt = tgtPresetObj.prompts.find(p => p.identifier === tgtId);
        if (!srcPrompt || !tgtPrompt) {
            toastr.error(__xT("1OJK8kaMTfp8auc9k_bNF9Y9inj"));
            return;
        }
        HistoryManager.record();
        tgtPrompt.content = srcPrompt.content;
        tgtPrompt.name = srcPrompt.name;
        tgtPrompt.role = srcPrompt.role;
        tgtPrompt.injection_position = srcPrompt.injection_position;
        tgtPrompt.injection_depth = srcPrompt.injection_depth;
        tgtPrompt.injection_order = srcPrompt.injection_order;
        tgtPrompt.forbid_overrides = srcPrompt.forbid_overrides;
        tgtPrompt.bound_regex_ids = Array.isArray(srcPrompt.bound_regex_ids) ? [...srcPrompt.bound_regex_ids] : [];
        try {
            const { UiStateManager } = await import("../../qr-snapshot/state.js?v=1.2.0");
            const autoMigrate = UiStateManager.get().autoMigrateBoundRegex !== false;
            if (autoMigrate && Array.isArray(srcPrompt.bound_regex_ids) && srcPrompt.bound_regex_ids.length > 0) {
                const { migrateBoundRegexes } = await import("../../core/regex/scripts.js?v=1.2.0");
                const migratedCount = migrateBoundRegexes(srcPresetObj, tgtPresetObj, srcPrompt.bound_regex_ids);
                if (migratedCount > 0) {
                    console.log(`[Zero] Auto-migrated ${migratedCount} bound regexes to ${tgtPreset}`);
                }
            }
            const srcGroups = GroupManager.get(srcPreset);
            const srcGroup = srcGroups.find(g => g.ids.includes(srcId));
            if (srcGroup) {
                const tgtGroups = GroupManager.get(tgtPreset);
                let tgtGroup = tgtGroups.find(g => g.name === srcGroup.name);
                if (!tgtGroup) {
                    tgtGroup = GroupManager.create(tgtPreset, srcGroup.name);
                }
                if (tgtGroup)
                    GroupManager.assign(tgtPreset, tgtGroup.id, [tgtId]);
            }
            else {
                GroupManager.unassign(tgtPreset, tgtId);
            }
            const isActive = pm.getSelectedPresetName() === tgtPreset;
            await savePresetWithoutRegexToast(pm, tgtPreset, tgtPresetObj, { skipUpdate: !isActive });
            needsMatch = true;
            await syncBoundRegexOnPromptToggle(null, tgtPreset);
            const localTgtPrompts = isBToA ? promptsA : promptsB;
            const p = localTgtPrompts.find(x => x.identifier === tgtId);
            if (p) {
                p.content = srcPrompt.content;
                p.name = srcPrompt.name;
                p.role = srcPrompt.role;
                p.injection_position = srcPrompt.injection_position;
                p.injection_depth = srcPrompt.injection_depth;
                p.injection_order = srcPrompt.injection_order;
                p.forbid_overrides = srcPrompt.forbid_overrides;
                p.bound_regex_ids = Array.isArray(srcPrompt.bound_regex_ids) ? [...srcPrompt.bound_regex_ids] : [];
                refreshChoices();
            }
            renderDetailContent();
        }
        catch (e) {
            console.error('[Zero] Overwrite failed:', e);
            toastr.error(__xT("uNAS_RHZAAh"));
        }
    });
    $('#comparison-overlay').on('click', '.prev-comp-btn', function () {
        const navState = getNavigationState();
        navState.prevFn();
    });
    $('#comparison-overlay').on('click', '.next-comp-btn', function () {
        const navState = getNavigationState();
        navState.nextFn();
    });
    $('#comparison-overlay').on('click', '#comp-pin-a', function () {
        isPinnedA = !isPinnedA;
        if (isPinnedA)
            isPinnedB = false;
        renderDetailContent();
    });
    $('#comparison-overlay').on('click', '#comp-pin-b', function () {
        isPinnedB = !isPinnedB;
        if (isPinnedB)
            isPinnedA = false;
        renderDetailContent();
    });
}
