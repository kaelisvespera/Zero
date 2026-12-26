import { T as __xT } from "../textTable.js?v=1.1.20";
import { popupChoices } from "./migration-picker.js?v=1.1.20";
import { overlayParent } from "./layers.js?v=1.1.20";
import { HistoryManager } from "../qr-snapshot/state.js?v=1.1.20";
import { presetOrderIds } from "../qr-snapshot/shared-groups.js?v=1.1.20";
export function syncTheme() {
    try {
        if (window.parent && window.parent !== window) {
            document.documentElement.setAttribute('style', window.parent.document.documentElement.getAttribute('style'));
        }
    }
    catch (e) {
        console.warn('[Zero] Failed to sync theme variables:', e);
    }
}
export function escapeHtml(text) {
    if (text === null || text === undefined)
        return '';
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
export async function getPresetPrompts(name) {
    try {
        const ctx = SillyTavern.getContext();
        const pm = ctx.getPresetManager('openai');
        if (!pm)
            throw new Error('OpenAI PresetManager not found');
        const presetData = pm.getCompletionPresetByName(name);
        if (!presetData || !presetData.prompts)
            return [];
        const order = presetOrderIds(presetData);
        if (!Array.isArray(order) || !Array.isArray(presetData.prompts))
            return [];
        const promptsById = new Map(presetData.prompts.filter(p => p?.identifier).map(p => [p.identifier, p]));
        const ids = new Set(order.map(row => typeof row === "string" ? row : row?.identifier));
        return [...ids].map(id => promptsById.get(id)).filter(Boolean);
    }
    catch (e) {
        console.error('[Zero] getPresetPrompts failed for:', name, e);
        return [];
    }
}
export function refreshNativePresetManager(pm) {
    if (!pm)
        return;
    try {
        if (typeof pm.render === 'function')
            pm.render();
        else if (typeof pm.populate === 'function')
            pm.populate();
    }
    catch (e) {
        console.warn('[Zero] Failed to refresh native preset manager:', e);
    }
    try {
        window.dispatchEvent(new Event('zero-presets-list-changed'));
    }
    catch (e) { }
}
export function debounce(func, wait) {
    let timeout;
    return function (...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}
export async function showCollectModal(promptOrPrompts, originPreset = '') {
    if (!promptOrPrompts)
        return;
    const prompts = Array.isArray(promptOrPrompts) ? promptOrPrompts : [promptOrPrompts];
    if (prompts.length === 0)
        return;
    try {
        const pm = SillyTavern.getContext().getPresetManager('openai');
        if (!pm) {
            toastr.error(__xT("ONp_n_XripXV03EDbmW8g0"));
            return;
        }
        const list = pm.getPresetList();
        const presetNames = pm.isKeyedApi() ? (list.preset_names || []) : Object.keys(list.preset_names || {});
        const favoritePresets = presetNames.filter(name => name.startsWith(__xT("pdc")));
        const modalId = 'zero-collect-modal';
        $(`#${modalId}`).remove();
        const favRows = favoritePresets.map(name => {
            const displayName = name.slice(1);
            return `
                <div class="zero-collect-row interactable" data-name="${escapeHtml(name)}" style="
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 10px 12px;
                    background: rgba(255,255,255,0.03);
                    border-radius: 8px;
                    font-size: 13px;
                    cursor: pointer;
                    margin-bottom: 6px;
                    transition: background 0.15s;
                ">
                    <i class="fa-solid fa-folder-open" style="color: var(--SmartThemeQuoteColor); font-size: 14px;"></i>
                    <div style="flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(displayName)}</div>
                </div>
            `;
        }).join('');
        const isBatch = prompts.length > 1;
        const displayNameText = isBatch
            ? `${__xT("-DVKKHw-kZz")}${prompts.length}${__xT("VoVlK-HyF9x")}` : escapeHtml(prompts[0].name || prompts[0].identifier || __xT("NKAroly-"));
        const $container = $(overlayParent());
        const modalHtml = `
            <div id="${modalId}" style="
                position: fixed;
                inset: 0;
                width: 100%;
                height: 100%;
                background: rgba(0,0,0,0.65);
                backdrop-filter: blur(2px);
                z-index: 30005;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 16px;
                box-sizing: border-box;
                font-family: var(--mainFontFamily, sans-serif);
                color: var(--SmartThemeBodyColor, #dcdcd2);
                border-radius: inherit;
                overflow: hidden;
            ">
                <div class="zero-modal-card" style="
                    background: var(--zero-bg-color, var(--SmartThemeBlurTintColor-Original, #1e1e28));
                    color: var(--zero-text-color, var(--SmartThemeBodyColor, #e0e0e0));
                    border: 1px solid var(--zero-border-color, var(--SmartThemeBorderColor, #444));
                    border-radius: 14px;
                    width: 94%;
                    max-width: 400px;
                    height: auto;
                    max-height: calc(100% - 24px);
                    display: flex;
                    flex-direction: column;
                    box-shadow: 0 8px 30px rgba(0,0,0,0.6);
                    overflow: hidden;
                    box-sizing: border-box;
                    margin: auto;
                ">
                    <!-- Header -->
                    <div style="
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        padding: 16px 20px;
                        border-bottom: 1px solid var(--SmartThemeBorderColor, #444);
                    ">
                        <div style="font-weight: bold; font-size: 15px; display: flex; align-items: center; gap: 8px;">
                            <i class="fa-solid fa-star" style="color: var(--SmartThemeQuoteColor);"></i>
                            <span>${isBatch ? __xT("FlTNKaoaC2RHnSPW") : __xT("ST9N_9_ibsbiajQl")}${__xT("NI8T9uvF2QyDWEDOgvX3BZfdpCxnZvZitzdh8NSjYvWk81ggIQrDfy1ueqKHEvespl-r0ZNFwNUdUZJba6TuC9Df9ImxzYrkFfgkSCxOCL2paZubFGvNXCukdUpz_FQyddMUr8-lzpBLPR8dZ0rrHJU2h1aYuachs7WnSULVtKlUe-9pcxcbO-MH67q0501j8wO5qfowDwhu0V7eL_lL0Q7GBL3ubYKmzwTYH8Qa2eiFxmTUFj1VtaD9fcCXP9xn2YtcBInSvK4V38BHHgg2vlGxH7c_fTV4P3I_NdrpnbbBMqgYGm0aNOVAY6j80Hyr5AQrkLDtvtZ-D7X_NFV0Z73QAAgSZlMBeroLgNAJCdo_ABiVcpZtdjzD5q12XcHKZyJEbSqb-w3n-EwhfhJ24iBiLZZBVzCGK66nuiKDwh8im1Ppyu9Vrpq8oGyLJDywE7d9Dav6Y23E4tAFY4Js9cGggURunVBgAgMvSyywcGPKXZ3w6rxVlyeSLEOISVapQDNnxIPFxGPcX_RdMUX23I1F9xeFlBqq1bptOcoCWPNwtdB_xVvPb3RD_6T7CFkzvIItoORF0E6kLw7tvzBGMsXvKmnhiZkT4_En1yxXaiaR2Lpku0_ovYLTVjzL2P3vjvv9xloNlVefYuzk_pIgHutJscsAuY1vo3EUMpDgvFUQ3H7m6iypdpZ-ZgKnHD49j0Lx4gT5-pDc3DOHl5ttCeoTWsCaOPz1iYk3X-9-g9pZv77xfF1Vj-d2veyn_WL23vsAuhU28DfaxC3-WLgToImGIfW8yfNFPv763yasDtOjjq6GAsLy6eXvTZ_W7y2REhc1fCtHfAdKYyFEzLf30oNopWMoEV22QjuV5GSw3r5W_7crqYFzjmaOlesBvnsdu0eC2_kPgeM8O4y9piAyFNDBbueeee0McIQl16xWNf0T_-PODJ3wlOFENyZc2a7acApL4AR4w_qLHoTQz1KxKul-K8S5US7LDRLSmXCpCr0EGmsQEbtBCVeN3u9sehQlhwEeuSm0490FnUL8EZiSrgW67BhqKzneyuCvtLfAIExD5yaDXvITbGxaet7_lkkVnFEsFfPfB6_xzBC-3SyaPiJ8XWgxhHda6-n0ku9bbifaEcPqui3J-khkzZSXJ8eNmO2vIFQWtKgIoCWc-Fl5vR1lTYhYvQEMLozOXohZM-wTFk_XOQvrvLGNHi2tQ3BaZHfvkTg7u6FWYXC5K8yuUd6w0j-RGFJK-V5O_pQIOAFj3571dmjCfQQhNrIMnrUadcDusXDc7K0TiGDEuFLxfSSY0oIXTp-ZFpDguZ9QO-kc6LQMrJuWL7F_EVMOkitAGmPhXVjicxOKvMh52RPyfRALbTKdkG9-s6zWmKsSFoNs8F7L0Z4Wv9TD0Vvc-lD36gnYGROLm03UwecdhZrwmhiTxBvXvkEvKYcjx9yp65nkdGxcfH-3LvztoZbPrlyN9fXdGTSOy4KgVmkOSQDJvOlWZergElxdsxXbkHccVv19kVCBk5oNi2R-uW2birJM3JpjSMmHivqrmlAUpIzHwb0Trompmp_hPxC-E4E5tsULVf4EhqHx9zeiV1RQwS4X3lk6KXsSMeiAVNP0jAzMY9BB8-oXcxSoxv4cRPgD-jzrKibGSBTxCVYFyYiqMMuyDfGh65S3z5O6PDIf-nnYTX_Ver8SU9rSAbBZ1iv0PLFsI3I16t5kpvRsx9SC7L50FFvqXJ8ZRar7K6LYXuUxFXIYXjQgCStSTRHymf3EMycgXEYbgHydK45QtFRqE6GwlSTRgoJsPm_WKnAI0_b0iP3Q9KwZNDBxSnYnS2D1M6NGPY93jgprWri6VC41uqLabXeNDeEouA3Xeb1XvqA3kMYf7XNUq4ICEhHrpEiOBoOy16XhUd3AQ_MmI8DWE4sDxAvj4-qGwx51vinDGunuBeDcXEVmsmtM6gTdToOSZD6OjpxbgZSb7dxcqA6vKpBTLLzVgB8W_s-PeG77okJdm3tVooA-df3jvg9T-4uG-DuPfXB4CJRJ2MH2Za4HyC6EuzP2As8bxOuYNZVUXp7JfBNuSn0ahCjXGPOo8Ht0rXJm1PKtwNGRIXhtQ_ic2rtrIQ4TZqtQikj0zoMmrV3rGXxcUYxEePhHHLYDcCJSKBHwPgyI-bxKysaRB664p2mqX_Cu2jAocvbXlqFG3mFdNmyjMWN279KjeZBA2SYzrZtCe8_vm6CkfUV8BaTEzOH7D0g2lZiWF_AYicH9I5okUzrrG9MLftN3w9rWao_y")}${displayNameText}${__xT("_x4ReY9UNkXEUEvpxq87KGqkf_vqmH_mqQO5ZNvJpr4wBE7o-KdUgZU8H6y4kv_l2e2S1AKMp4d03ApCe48VZ5LjeeY9I9r3KBw-aQE3T5Qpr0LSrNAJLm7y-zaEsO13ksdgbUQrhYbJkgsdl0BYwmkOeR-mCg1AnmpHnSTdEpfevD22_UVhtib5esppi4bLgDNyoHwNEs5_QKEM5a3pRFeFWzEVskTt0pXJqZPqI4C81TWxD75SpPDq5DwN6VduO62K3kfa_shgB0YjM7trsHCAMwhgXjGioDg9o07fFg1DdEYyuyAlN0sEUMSfy7UuSjYrSHaUkulnXLQHvwNW6ZsA4qVKG5koI70YLaaBgPZtHp5EiunNHZBAqpDfHln8zkock6bq0aA-RIPFKhhMHVD0kV_-tNz6N3gk3maIckumDcSZMFanXwMJNAGCbqhfAsO4xZ5Tur9S7inbcrLSQg6BdoUTRCIeHlFi25BtMJNRlC4GDrGuarlvGwSmbXUCAaJaq9RDKM3kCCjo34ltlmUwHUBRSzWPhxP-7QlPpjmsLf1vAgPfZgJQFh0OLz8AtB6TJtRAu1IcPgU09XX1S2NPSjMgMYsXZRPFcxZbUveBtATyytoukAs-VtYAn7r4lvOoFd38ArBBEv-2gyOhFUTxYRMD4o2O5Q5OIsAlyWpqcrQTOlu9cWDo0P7c9T8zLZXzRTWdFenY1cqTsJgepjk89uqyslKZwXHXqvOr3kC8k7j5--cu_2p6Sfoq6mp3d4yG9fqVvIyngdV5VMUGIbCWBpRpeSSlnsTVKzQTXmMEjwypveHDrDyiLwnLRXWNKzEuNwm1NmzkGg3VB5ylJEqPfwxOm1_eRWELNsoT9K2PgQOCe3TJ5TF15q_vDPqyIMbRz9Gie6jkWJfUtAypa-fLAWkerAe3rZT96PC8K2OmWrv1QgDM7BFjgHPO3d0QD3OOw33gE0jcJNR6eO9KmVNRLbExZOudYpcKCQDEkXc6XUyWA9Qb22YiI0S3onabrKW_L4CV7-AeWfFXHNM3YYoSofsLxaBLrkJa4sSD00yNiuy4mjWFa-xzov884Q-uaPsd-6D1n2T7_2ZvQmsFCID8fCjX8oApZqMbPENs1mJ52G_FUKAZBpSD9bzGE8fTp2Of4RyPJcIOkdg1lyOqVAKQH912OwMeHO9YjKGyRX_yFhryggGtKqEtiSRcSHQYyuc2b3QD4DbyrqIc-4b70gTOvECLhDcbKLDDFvoab6G0r53plYAj99lpZyftwEU5_nTKiEO7RhsqtgfCHuGdSE3TAN9B8zpqClybqJnIIb9M5niP0XqU5ZFZ1VuRhAD7K8A3SSLlISUuKlTJEoYC4cKnyNQ_9ugW9V_2Nwfs6LGEvCBgZPpk2XvXMVwMS55OoxLHSYJtXzw17o6CcQVCPaXinWxxglMVSKrXkZrK7ixMyWbGZyeXQ6Pclex0AwR6st7-I6_jB8s2MB6Ego37pxS2j4hg804TcbUfdwOwqz7u0bjHBxAVaBHkYEinqOZPrRa6LxaSo9xqg5Mnn80afpOtMjTA5Xc-w5EVDuW4Y7rxw_oU4ZI3dOY8mLwDJB_OAXV124byWcQS2nJwlu0r_jGbNcnzKsMVCXF7MeKXPZZUBJnwgvNgP3YGXsROQemqOt2-dKdF8oIxlryjPZMy7xVhlKhAVUqZ7IlfbItULMcyVB16O6G8n6I9ORfLgp5Z_vOvtBgeCD2CNjoWBKYZ9waPrdE9K4By_6yhhVe4l-m_QVvn4sl-bkVGRNF8k0ClZSSzFe3ji6r4MRjQ-peJilOqqXk_q2FGyd6GRtBAtZVTa38UVAKi68Ycse37-UOOKtpz1IRMISjT1PmXC95gS8iSs1JWFHWfuZ8RvqYMPgqyZURXku5l_zCha-wWsc8q59KF4pU-EPnYpDSKRzVXNxtVEf_K8VDgqt4yH3YPtUTYNmp5jyOTbhG4ObqFtWA77o3GTQARLM7dUxbIxr7buzOXQ_yaGtOk3xx_xqheyNtyE7AkBODTkKOomLvr8KNoxt7GT8bxONueUa3AW1HtBjgj_W0qtAcU2U0sf9L_isgK_RpIriv5ayv1i-lRJ5F6gYf0L9pmHQ4CyKEEOeWDMpkEK2TmvhTb_UkBPRNgf7Z0T6jnk7bbfH2obI6OTr3FBkMatP1xD1Z7_i1bOL3ZGFiX_wnOJTehIDhkH8kZaZWWuFhHJrjFxdgCd15lZpS_oiAvcnn3qrD0wAGZIrN_dasLZlHR-dFKOrcVXHgXjU1q-cH30fwZhvYxa8LNAgp2uxsPJsfnyY6vD7bTiIdM8J1CYKcJW6IE1_0UyS6bEmCpKttqERy_-EUX9buLuzFB_kpB1i1GKnXuU-03V0R3-kqWJyaw7x1OhnFWs6k7bj2LY7LV7f9y2Cmuhcr6ba-TIisdUv7EsS8Hyj_2jNRfjEQjMPQbfB3ksomh5axEesNx6IyJHdA8fIl-Mc3XzaagpFb7Kg2bwPjX-z4o7y5sa-xXN34mbGwJU5OM4CCwapnKj3Bmufh-ZoKrbH7WZor4KUsD1EhkSyWo-0DyWebZB_tOnMwf8AwnMODIyrsbKmpriOVq3ft3jS6CM5YVPZu5coDqfZanVjtQCRhmjhuLlf9ehvr1IW94sMkaV5bc7IuCdOSA1VqAT5XflSRDM0rxqSGrxlQdbxOsGz5-1aYxJdpfdh5q9FxT09gtQ2EVWLMy1pvAu32DUvcsDGVUQL_e_ZQxRltDv_XYx8wQvSuXfyC4ofQ9CEWNqH3r-blzHX_34eTBuihI3q3sd_5lSaqWZ5Fx4CWI2PQWGQsUQEFFCkZhvegU2AIemSXY3sz4zgdDdIZnY_J-tVAV44-N3hWYvxhkmAPv6GQ1wGnEjrFzKt4fudpoS4Tr6977AuDoewDslDcUOu91NdF0ZyfP_GNr_iysWWfhZvleY5k4c_l-bY0HVPZY6LqcWO8KrK-SM3x5JZxJebAKglcEMbIiXTNtSGl9LuN3fmjD80NfKREdXjNLgLHYEmviTMrp4rZbCImoiVTdbpl6BdyAo7B7rEZAH5Z9Qs3e5GHdxGy9zyEdQWMY4FR4rxC0uit7Du2ZTF2BA3QmFtrFO0yjteJ3sarWSUweC98DuogrCO7ufRWlJR9HnNNWvcodx7Ay2_9q7UvcMgMjkuIqVmDj5FIH1wJbyz6hxfSZzmXNgs1Iurxt15KRAqK4fpS9vPjeVl3ee0WXvhidvgBvo7BtYa4eKqPnFXZ096wpLef77tUfrUrJDgLhuKZKQK")}${favRows.length > 0 ? favRows : __xT("dzePStZ1lfe9FoSvjnDXFUbjJ0YmYFsxukd-1fdFyT4rpVA4S8Xq-nCMa3BF9fxfBH5qi4P2ofcmfVZAaGa0jUrKv_69TRMMO444OfVySQYl6VCTlxWx6AXMgvZ_Wd4jj7g2cJrx0kO8LBMeeB2A-vBoJaHeNU06wnwb3IXPrka6_w1hSZqgkBzepYvTOUhTUKGLb2BvIAyMt8IjvDDo_IKeS6hk94lMALVcRu1A75BC0iCKwcZYoLv5")}${__xT("2jw0sC4r4e_vGd-tAuEfueOq9HW9sVT9ny-kPLLnf_JGbCumwFwGvMRmXzqtDTjEOJcwJYGm4ngEz3SvO3TtogwR5Zdgr0fj8x5VVdhIu2w3JcwqKxVW4J-6dX3yMZ2PncsreM75r9yJ_r8MxWWYSLOATni5xZxQPBTkzfdisCw9AOJcUdG0ZhAOnPyyNGuxwdSNbxZW9hb6rnPPuUjBF6Dq2I6EDTzwN17knh-S9jO7kbvOVHMI7u8cXwhRb1sc6jpcKg5sE0Of4WDUYl14xUv1nCon8T7V6kCOzj23EiV27dhxsj2MkzNo0kMwMvtdx1S50_YvL7uHA653w9D19t0wG-HKwiez5Z2oeCFrRH6J9KsJewQkmqN43Yk5jpWV6Y80k4885jYqGpwG9Qm4BL6tVdQTvaOcgkbgY1rZMYo37iseQFR87brOJUI5fWrizvMexiqPixVBNw1UmzAq00No3G8MPbvjzGbhQp-yWKshipeYruCvfw8dmOI6HB8PJ-VnivCv0qgpz2itQFr1jOkdjf-90A6yrF8Uid4RZgELlqI2lTHjmOckdKi5hRjJ6oOhsVNFGGmOa7dv7_yqbEPKn9-qnBN1c0DAIcVoxui3Ppv1iLUFVr6ZJf26jedrQYfi9oBBOegt2S6GuQzFKDx6YGf2MDpFChVTSSQZGCCvl4E0uHRwGsiU9pnI-ILdsKS-c_xZgJgKL7kuYEipgmuQL9tKkhyjeL3NnP0A9eiKwng7flZJDz0W4pbQrDHfOFegknjSvTKHWktGZUULOb1f6nwTkbKSP_usnVck9RNADIs87cOC4aGDK9G5AAm0UjMP-JsjwAyftaPt0rFu7fXGzWG8uo4I1PspwLqPGgGvIttl6YgD-dszURw8JAaEcn-ntMj2SZifmmbtio-oYJdcvzdvpIJWKBwPJ-iGhJuhMh2YS_aXr5WZnF089lOVeHQKVEiB5j1zd1EJ6dQN-1rPH0hrSvh67tX49Id8vVB7enlkexJhmyfxJHu0p6--s-WgM-Bfk8TWThbn3LfwjI9w_jS8EhkOnK4-oFqpSwihLYgC50W7XaWvI5TRY1VhaUdMpogBNsEYogOFjk1jJGEhA9L5qYMQhGL0qLP5kuG71E1wRZ0sQLXdsSA9l1X2MmUA7gMCq5XDj_yEeUyEe-lUTU2L0SfmhX8rErYDl_SujsiIylwnI-k-QyNQmuAcByhnlMed2OHFIgZTVmJHVZFeXfBHQk2eqUk5IsQE_7LAggY9QYsapcEa3oqMiLV9yM9WWMi_618Ag3i1E36bnP4kGIez4J_sLFx_W2TMHDi0mG4kx-xoHeGed4so4AgRfJD5xlEezuxUhln478DI_GbfW6AOy-8mFxTON0BUdAqlfXnxlNlnv3b45j4-7ekTdd-wfXRLqQM3_pGdshouFtiFiZGw10wIhVmBr9v3WMzhOUoLO12yjF87jEDIyNNyeB8J8EqPANN4NJek04rx76gjDFWHKBu-F1T6yaLVb4vW5qKTlj4xhc2VlfcMwTE_DTR1FgyCGnl3iukx5jyvY4l8DhRxrqRGmZKlDcc9GcEVQIwd2hh7ARdflkxVNoMK-e8GEaVifsxN8qpW3gM9qaP2sX3P8hJ1HcbS5ox2XwEZGBmJD5iszmIDnxBXUh5mhoeDcpaUuy984YKIExCaqPOtp7x46jbBW2TRmXLkOUk4VViSCrP2It8gZusBV5JU8014Hfd8pSdk4m-ylHIqvWPaUdeoX16C_I5gs-vK2-nuGRy7k4uHljqQsBGkwvk4i5eQgI_SKJDC_AwjsRyV1A6VSbmiaZkI2z3G2tLZHVck0Cpr5ALe_xImlgoF2rOx2spvD_-HtOxLlCNmUvi3UWyPX2eTTG8GdkV6_JEyXgCZH9qnI5fcDekzPZSaEo8g4stxRABxdD2A5BkXRAOf8nHmWWC5IZzQosF3SZ1Kq4PXqLsFX_CRJGxfSu2tl_h8aeb9J77OgoBdrEvZHNcvVNzclu97Vf2Wd3s6b-GNxW9xAE7TIqKtg-Z0alp-x1ij5DJIIvvDEC1VgEzUlZVKMQRSwDtv3udZoD3CZKulahOhiPkPAlGQe6WlDqKia5BOPxzsZgTe7ByHzpS8hmOkDYhfqxwhBeIl5UnpruWrREo7pqeYKiXk33k_nQLzVApnapmLxRd-cIWMineeMXvTVCRER03LIRsAbnR3pjj5t7RLQ4ANYf7EALMoBskCZimwRGPR84tb2FcZdt3ysPt05HnhIASvH1Wr9S1FvVTfVdYEZDaB3DV5t-F-k3EUiDhWBA-j1bEFWYiKLYZ4SY1_z5iXPg5-wbiTJQd20wz2VuGCHE_GvkaOscMGXMxeDkn51LohGZltj_K2CVAKapTM0uw9yGFtUHndXLDjCkSA4wh-W6y1I8JwzN-401FU45jf6iwDvIW_a61SNSE6yaLR-E3uoSBrKSRzQCruyCilG3kG1HqH1QE6NyLZ5jGducsea7ohlvTn4CtuFzBbgfwkz6cBYwUsxfMvvVGIlkw-HUgvkS7Ga_mLnLVlKmBxxxnEuL9V-q7KfFvo9ptP5XoWjsTVZRF3bqtmRH4O9M4HIM4VQso1PpAMFTYpRD6nIoWc4nARNrXKX_ZBvcFjJkzDtaI9ra3qtpuO3GrmrOn3JhgyMigzQ0w_n8WrACJTu1jgz6_SPY4ZwMHTXxClBwO8Lpv0Gc0TJhR7nTayRGBrTpT2hy58-BZfdbTW1SEjPiWBeqMCXLesgEVfE9NzHiGrf-ffwW1GDVZD7yuif4q6JW7UcL8NpTe-CiCSiEz0zrqG4KTo04k3mZEeZ63SrB-w3m84bCW0VxPep_Tn-PpQFYoHpWNETDg8YBs5xLabkvwrZ4JdFIs817utzV6186Wu4B3ST3IHXzuzGxn85iomnbKvbA_Fpgz6WWhOJRFt5kS1YJt0NvArotc_LuErxQgDS1CIG-SudRUe_hjk6td05cH6DXnKGNpsBsIR1MzcpumoGB0DQ6_Eo2li5PGxX6fpfhCvQ_3VTAMw29lklL0FJjm6jMUVMcuRHKJ70UqguQZRnynPiUC2RvKi-Yr9JBfswboLuzFTNTE0MmhRhnzhtKCtwWddOpcuAZ1LH2l1FUfox4w-OZVJk4Tey1WybPID1KFDICufpDdQRZZkGBCZw2LWh9ZBTEAoDIdGUcUCYV2QiulV-EOpivDhrc1A0kMA6QWUxPshJzrV__VxBDDe0xhwqxdMRfTUZK-106FuBTO0j1py_90JspeDTYDKFsHU8HCplfGTQyXmGsGJAj81AOtP85RAqy0OE4LjB3njXRtsqQkITVBuI3iq3o_TF4GnoB9xFAi0VCmydTezKelvGBg9TVmvpJqeaaNrzh2-DqQCR0z18MOMaAQ4sF7BfYD76PmAJWjxXA9t9dFaizMW5t9LR-JURt7bm2Gx0sn6BLn--r7eEMcQ1KPIcBcRRqwwOxJPHwCX58SJIY4XsKuRawJK7zj6RloR5r0UuDSb5LuJY4lOJY5ZN-gved8Wt0ah-JCR9VRJHuki_jBlUDUH3sDR1lJpjeVdrU7PKbNb3Ch4QPQ-bsc4I7VQ5mWhANx-XWDWG2ZQiQo2wcj0CAM3jw1Ke7HN5TZxVH1rDVEcWL-05kI9FkdshJETwQUjSI8GG2E8a3vHaKhVJKeRDq1tZ-uTlzV-esf1ztdEVDctoTKgcvoDEbKzPGUfMdxcjd8P6uC7d3KnQtBLc7xVRVkmnBKl70v8UhfXHUp9_iqOsU3SNvjNI5lqldbasOAy7onM3Ys1xiRfukq55tHL38qCHld7Ks-rRS0_cw5iXSbGRU1fQ0NuaoocXrKD8s4DXf3vj9jXplT169A28rpzZvZSuor5YbFLmEJKXdlTF1_Jko4-UhbJmvVbfC-yQwgjcMoFkyt8PYUNL-SODvZO7WHPsSUbgjv1vhKFp8GpM5wj6YHnQiZQlH-wJIXCMGBV6QZwmr3aqgN18lKHXDuvSKhk2KK5uXu-Xn1mkC6uDd5IUY3-YXb3HToPS5Ma6EeOcMOb_a_0Dze5oukOYhPfE4K42_bbv25rH6eFkbeIwHTu7jRITsAVHciRV9yYMJLjxCaaVtQ9PRgRlMOcK4TXPJK069Jm6eAoH5PBgWxw5TZXoIFMn12MS-0X5dw9uuQ2qMGkJW5C1PX52mydHjYd0O-iOTExsYbw184pazK-vtLHrCpaGshre3MtY3kUth-yrsk3YVpq77tGHaIWaUsvwMCWUfihrNyd15IxVK1sPL5usk5H_RukIGZt-w4R8PYnOQkmVvOyX15O5NBdYa76F-WiSTzsMo9ANNkbebao3mQ1kYo4e6wme24Z2owH_aNMqEs7i_nQtCOaHRSJfGsoRbb1SaJSoyZB6Ym5ASNGKbUg6P2SEDJ2vZ-13stw7BG7hpKaDXIFt-bnu5H26mj2wYbj4r41-uzveYyDxRQ-GSmoNReuPfQX-QS3yBXwNKLHQwiPxA-I_T2KaYC_MJ8knFzuNdUrZqnO2-0vnJIV8H-Mg91dNOuopAYX1TO6mBxk69RYIE6VdmPkLSUZV25HSijKqUj7ASIzH_E9Skf9KigTre8Q284tDpRLIt6k5v408vBLdVXb_wxJz5zjqfamZht_NWMJrZmoMhUmpup1D133DhRGDvGb-JCMiwyyLIKzhixX9Hx2cqTYcM4CKOFDNb9g522zvoYWJM47BzOjMWa3F1ZYJbVZak1o4-waCH_em6NR_yEHGmv-jk44pNVOcEVT8BBUfXVa8Yw2BYO4seKVWvyIvSqyU3Kr0keWaqJ0VTdWrRK5nfqCkcZ-EOzQ-Sb5Gg_DW0ZFd-uGEZzXkVDiddYrpXOxT3mC4jPc2RlYN3YbY96wDcGChcAZ-f8qkfifjsAzOU1WI4K8IbYIBx2H1jVjqq4gOj309B0wJNv_HvqHBXSgeI6Fu_xeuJ4rJWnYYm3bxkeHC6C_O93_oHTqataAPxzdtzqvuMQxmYnuYGO7KXkJNhrDmO0a57Q3Pvm9fKixORHjch80wpLW9Y5xy07sVI1DmuCxQtwed200q_g-_STTcwgkyX1VxGE3FpOhjs4EQ4cQpX13ezZYQG9fBS6VLlJpm2s6ZBVCYxd67MmUUYrqJ8XU2Gt5LwENyRlwI-O7pqTFjRawG-jE8GanHTdcL0qoaqHyyqEB5zeSPQFeY43Lj6Hcr0GK5V0acEjAXbliWR4ac14y6rb62eDVl8w3KMpMbLCLzv5K8NlKbAXmsp8mNPGMJ00WkD6LWIiqkhKHq-61WIhQPzdBMXtBnMmi2zNuXzWx6YW")}`;
        $container.append(modalHtml);
        const getNote = () => $(`#${modalId} #zero-fav-note-input`).val().trim();
        let handleEsc = null;
        const closeModal = () => {
            if (handleEsc)
                $(document).off('keydown', handleEsc);
            $(`#${modalId}`).remove();
        };
        handleEsc = (e) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                closeModal();
            }
        };
        $(document).on('keydown', handleEsc);
        $(`#${modalId}`).on('click', (e) => {
            if (e.target.id === modalId) {
                closeModal();
            }
        });
        $(`#${modalId} .close-collect-modal`).on('click', closeModal);
        $(`#${modalId} .zero-collect-row`).on('click', async function () {
            const presetName = $(this).data('name');
            const note = getNote();
            await saveToFavoritePreset(presetName, prompts, false, originPreset, note);
            closeModal();
        });
        $(`#${modalId} .zero-collect-row`).on('mouseenter', function () {
            $(this).css('background', 'rgba(255,255,255,0.08)');
        }).on('mouseleave', function () {
            $(this).css('background', 'rgba(255,255,255,0.03)');
        });
        $(`#${modalId} #create-fav-btn`).on('click', async () => {
            const rawName = $(`#${modalId} #new-fav-name`).val().trim();
            if (!rawName) {
                toastr.warning(__xT("ujuWhzkLmCbj-HCVRIENvz"));
                return;
            }
            if (rawName.startsWith(__xT("pdc"))) {
                toastr.warning(__xT("OXXdB27PfGXBHQdR_CVCsbWNNgOiFvjhbgz"));
                return;
            }
            const presetName = __xT("pdc") + rawName;
            if (presetNames.includes(presetName)) {
                toastr.warning(__xT("G0n6HzicU7vrENS4I41"));
                return;
            }
            await saveToFavoritePreset(presetName, [], true);
            showCollectModal(prompts, originPreset);
        });
    }
    catch (e) {
        console.error('[Zero] showCollectModal failed:', e);
        toastr.error(__xT("St2ENI-3aB_ww1VCmEw28366PVvNZ0"));
    }
}
async function saveToFavoritePreset(presetName, prompts, isNewPreset = false, originPreset = '', note = '') {
    try {
        const pm = SillyTavern.getContext().getPresetManager('openai');
        let presetData;
        if (isNewPreset) {
            presetData = {
                prompts: [],
                prompt_order: [{ character_id: '100001', order: [] }]
            };
        }
        else {
            presetData = pm.getCompletionPresetByName(presetName);
            if (!presetData) {
                toastr.error(__xT("ytvJLHaMmuLmz9FToCPqFHmHO_Gxv0"));
                return;
            }
        }
        if (!Array.isArray(presetData.prompts))
            presetData.prompts = [];
        let orderArray = null;
        if (Array.isArray(presetData.prompt_order) && presetData.prompt_order.length > 0) {
            let globalEntry = presetData.prompt_order.find(item => item && String(item.character_id) === '100001');
            if (!globalEntry) {
                const first = presetData.prompt_order[0];
                if (first && Array.isArray(first.order)) {
                    globalEntry = first;
                    orderArray = first.order;
                }
                else {
                    orderArray = presetData.prompt_order;
                }
            }
            else {
                orderArray = globalEntry.order;
            }
        }
        if (!orderArray) {
            const newOrderArray = presetData.prompts.map(p => ({ identifier: p.identifier, enabled: true }));
            presetData.prompt_order = [{ character_id: '100001', order: newOrderArray }];
            orderArray = newOrderArray;
        }
        let addedCount = 0;
        let duplicateCount = 0;
        const existingSet = new Set(presetData.prompts.map(p => `${p.name}|||${p.content}`));
        for (const promptItem of prompts) {
            const key = `${promptItem.name}|||${promptItem.content}`;
            if (existingSet.has(key)) {
                duplicateCount++;
                continue;
            }
            const clone = JSON.parse(JSON.stringify(promptItem));
            clone.identifier = 'system_prompt_fav_' + Date.now() + Math.floor(Math.random() * 1000) + '_' + Math.floor(Math.random() * 1000);
            if (note) {
                clone.fav_note = note;
            }
            else if (promptItem.fav_note) {
                clone.fav_note = promptItem.fav_note;
            }
            if (originPreset && !originPreset.startsWith(__xT("pdc"))) {
                clone.fav_origin_preset = originPreset;
            }
            else if (promptItem.fav_origin_preset) {
                clone.fav_origin_preset = promptItem.fav_origin_preset;
            }
            presetData.prompts.push(clone);
            orderArray.push({ identifier: clone.identifier, enabled: true });
            addedCount++;
        }
        if (duplicateCount > 0 && addedCount === 0) {
            toastr.warning(`${duplicateCount}${__xT("rb49e8JearGi7Vf7R3rHJQPfnATd3zPFp0JWYK")}`);
            return;
        }
        else if (duplicateCount > 0) {
            toastr.info(`${__xT("3bxfrIRzbsbiafb8")}${addedCount}${__xT("ciGNuzg4yXO2OmE4WqwqyeWi")}${duplicateCount}${__xT("uwGzXdjf2jQJxz")}`);
        }
        const activeName = pm.getSelectedPresetName();
        const skipUpdate = activeName !== presetName;
        await savePresetWithoutRegexToast(pm, presetName, presetData, { skipUpdate });
        if (isNewPreset) {
            const { presets, preset_names } = pm.getPresetList();
            const isKeyed = pm.isKeyedApi();
            if (isKeyed) {
                preset_names.push(presetName);
                $(pm.select).append($('<option></option>', { value: presetName, text: presetName }));
            }
            else {
                presets.push(presetData);
                const newIdx = presets.length - 1;
                preset_names[presetName] = newIdx;
                $(pm.select).append($('<option></option>', { value: newIdx, text: presetName }));
            }
        }
        window.dispatchEvent(new Event('zero-presets-list-changed'));
        if (activeName === presetName) {
            refreshNativePresetManager(pm);
        }
        if (isNewPreset) {
            try {
                const { addPresetToCache } = await import("./main.js?v=1.1.20");
                addPresetToCache(presetName);
            }
            catch (e) {
                console.warn('[Zero] Failed to add preset to cache:', e);
            }
        }
        import("./main.js?v=1.1.20").then(({ populatePresetSelects }) => {
            populatePresetSelects();
        }).catch(e => {
            console.warn('[Zero] Failed to populate preset selects after fav save:', e);
        });
    }
    catch (e) {
        console.error('[Zero] saveToFavoritePreset failed:', e);
        toastr.error(__xT("cb_-QfUmmCbj-HCVwIIGlz"));
    }
}
export async function savePresetWithoutRegexToast(pm, presetName, presetData, options = {}) {
    const originalToastInfo = window.toastr ? window.toastr.info : null;
    if (originalToastInfo) {
        window.toastr.info = function (message, title, ...args) {
            if (title && (title.includes('contains enabled regex') || title.includes(__xT("9HLCOib3DtPF0_fwQfB")) || title.includes('regex') || title.includes(__xT("BSPsVz")))) {
                console.log('[Zero] Suppressed regex warning toast:', title);
                return;
            }
            return originalToastInfo.call(window.toastr, message, title, ...args);
        };
    }
    try {
        if (options.loadOnly) {
            if (typeof pm.loadPreset === 'function') {
                await pm.loadPreset(presetName);
            }
        }
        else {
            await pm.savePreset(presetName, presetData, options);
            window.dispatchEvent(new Event('zero-preset-saved'));
        }
    }
    finally {
        if (originalToastInfo) {
            setTimeout(() => {
                if (window.toastr)
                    window.toastr.info = originalToastInfo;
            }, 100);
        }
    }
}
export function getPresetRegexScripts(presetNameOrObj) {
    try {
        let presetObj = presetNameOrObj;
        if (typeof presetNameOrObj === 'string') {
            const pm = SillyTavern.getContext().getPresetManager('openai');
            presetObj = pm?.getCompletionPresetByName(presetNameOrObj);
        }
        if (!presetObj)
            return [];
        return Array.isArray(presetObj.extensions?.regex_scripts) ? presetObj.extensions.regex_scripts : [];
    }
    catch (e) {
        console.error('[Zero] getPresetRegexScripts failed:', e);
        return [];
    }
}
export function migrateBoundRegexes(srcPresetObj, tgtPresetObj, boundIds) {
    if (!srcPresetObj || !tgtPresetObj || !Array.isArray(boundIds) || boundIds.length === 0)
        return 0;
    const srcRegexes = getPresetRegexScripts(srcPresetObj);
    if (srcRegexes.length === 0)
        return 0;
    if (!tgtPresetObj.extensions)
        tgtPresetObj.extensions = {};
    if (!Array.isArray(tgtPresetObj.extensions.regex_scripts)) {
        tgtPresetObj.extensions.regex_scripts = [];
    }
    const tgtRegexes = tgtPresetObj.extensions.regex_scripts;
    let count = 0;
    for (const boundId of boundIds) {
        const srcRegex = srcRegexes.find(r => r && (String(r.id) === String(boundId) || String(r.scriptName) === String(boundId)));
        if (!srcRegex)
            continue;
        const existingIdx = tgtRegexes.findIndex(r => r && ((srcRegex.id && String(r.id) === String(srcRegex.id)) ||
            (srcRegex.scriptName && String(r.scriptName) === String(srcRegex.scriptName))));
        const clonedRegex = JSON.parse(JSON.stringify(srcRegex));
        if (existingIdx !== -1) {
            const previous = tgtRegexes[existingIdx];
            const prev = String(previous.id || previous.scriptName), next = clonedRegex.id || clonedRegex.scriptName;
            if (prev !== String(next))
                for (const p of tgtPresetObj.prompts || []) {
                    if (Array.isArray(p.bound_regex_ids))
                        p.bound_regex_ids = p.bound_regex_ids.map(x => String(x) === prev ? next : x);
                }
            tgtRegexes[existingIdx] = clonedRegex;
        }
        else {
            tgtRegexes.push(clonedRegex);
        }
        count++;
    }
    return count;
}
export async function showBindRegexModal(promptOrPrompts, presetName, onSavedCallback, { draft = false } = {}) {
    if (!promptOrPrompts || !presetName)
        return;
    const prompts = Array.isArray(promptOrPrompts) ? promptOrPrompts : [promptOrPrompts];
    if (prompts.length === 0)
        return;
    try {
        const pm = SillyTavern.getContext().getPresetManager('openai');
        if (!pm) {
            toastr.error(__xT("ONp_n_XripXV03EDbmW8g0"));
            return;
        }
        const presetObj = pm.getCompletionPresetByName(presetName);
        if (!presetObj) {
            toastr.error(`${__xT("08sn1mrDO8L2n0ronZ2")}${presetName}`);
            return;
        }
        const regexScripts = getPresetRegexScripts(presetObj);
        const firstPrompt = prompts[0];
        const currentBoundIds = new Set(Array.isArray(firstPrompt.bound_regex_ids) ? firstPrompt.bound_regex_ids : []);
        const modalId = 'zero-bind-regex-modal';
        $(`#${modalId}`).remove();
        const isBatch = prompts.length > 1;
        const displayNameText = isBatch
            ? `${__xT("-DVKKHw-kZz")}${prompts.length}${__xT("VoVlK-HyF9x")}` : escapeHtml(firstPrompt.name || firstPrompt.identifier || __xT("AnUllQJc9J9Ze2"));
        const $container = $(overlayParent());
        const regexRowsHtml = regexScripts.length > 0 ? regexScripts.map(script => {
            const scriptId = script.id || script.scriptName;
            const isChecked = currentBoundIds.has(scriptId);
            const scriptTitle = escapeHtml(script.scriptName || script.id || __xT("AnUllQJc9YjYv2"));
            const patternStr = escapeHtml(script.findRegex || '');
            const isDisabled = script.disabled === true;
            return `
                <label class="zero-regex-bind-row interactable" style="
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 10px 12px;
                    background: rgba(255,255,255,0.03);
                    border: 1px solid rgba(255,255,255,0.06);
                    border-radius: 8px;
                    font-size: 13px;
                    cursor: pointer;
                    margin-bottom: 6px;
                    transition: background 0.15s;
                    ${isDisabled ? 'opacity: 0.6;' : ''}
                ">
                    <input type="checkbox" class="zero-bind-checkbox" value="${escapeHtml(scriptId)}" ${isChecked ? 'checked' : ''} style="cursor: pointer;" />
                    <div style="flex: 1; overflow: hidden; display: flex; flex-direction: column; gap: 2px;">
                        <div style="font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: flex; align-items: center; gap: 6px;">
                            <span>${scriptTitle}</span>
                            ${isDisabled ? __xT("EGotLMoX1SfYBczRJObSS7swwD2LRZRN-yKcetRQEp9Yz9SZJ6JbmAGfuH4431LdvmYU8eT6UB8ZJbC_kko7t8uG_yWQYks9GfQvLx3_Ai4uGEKriKxklvVbQQKgDf7PLsDSAwZifNrlciKBrIN1iA5e1yIqz0w0ZaxVkE5l_Y1O86-Xc8jBhKeJLrmV7rU1zPRctJBtHttYsgsnmO3ZgElUXCZNo2ZRG-9zzQuYvO85r6PSAeGxvZxgtYrGXVwxQ4hiLF-8sag-IEF-kp4JqHtpPvqBc-lWg8s_Uig5Mu2y22KSDJo2lFLC1L2Cm8oCJYm3lbNvCCjGi9qi05FVF0") : ''}
                        </div>
                        <div style="font-size: 11px; opacity: 0.6; font-family: monospace; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                            ${patternStr}
                        </div>
                    </div>
                </label>
            `;
        }).join('') : `${__xT("X0KoSKX0eerXPxXPMuFCZzHW-nas33Q4XmHv8nG7RsR1DH3DSK8gumSU7MKgUx2_rvqe9t7yai1yEtGK1PW1_wAutmR9scgk8PuXAQ13afueSfMxt5iDVnbtQKuWddKyTMXFSGg2Lr987jEr_IgZ5XJYxrkY9S4WEn4k0tkQI88t2GmjVqnNIMVHVNkKV3QCdJlVq2ADkKoqKXeKM31AXjbIF1H8JlRAuYJFVvcn1YrxMZEYFSWLC9KFuJ40FQfOA6DFcLE0Hy6lRHjbTsOV5mRMJ8eAQgDluUKSNsIy9LHe6kTLvJ4p9knnf1bnEwLOB3C4K55JpOf1XBCKHOASSidZNHvQs21LuhwefLUPuK7pQQHjxJj_cJyKsnA1ijTBwpIGUAFsuiRs1S6jbwm1FJRm5jqbK4L5quDYrsIE7piaEQ-p8Cud1101zCYlSU1k-jm5U3G0oNwJtZgIsEyRfXkXGz-yQ92zi4V0QPk74QS9OsXJfZHXHvIvoEuD5cfK2XR75LJfIkHpXuDsHh9YbPi4FcmwscXuTgezzXEQvjHfI2eOREHO95SX4uAKEs7g5TqRLqi87QVnq1RjUTaljkcNUMGlQKeU6gSa-AfN1QRVJJ0tbKEvVzRswJ1")}${escapeHtml(presetName)}${__xT("sKVaC5iSu2HuAFL6MrXvibGmzhd9ltVYUdY6EOcd0S_OIxjNa1FdymcrI0CiljXpnAEE6vmXuFykN9k6tJv6nuEllDFfdVdl6vePKM6_Udzma48Z")}`;
        const modalHtml = `
            <div id="${modalId}${__xT("RXlA4fQhhIrGreWN1HCGi5TkOXzZ8yiqSNnYoDo60PGyEoJE8NyDwpuYpjXy9KKK8kMBuoD6gZyZWIA1dJD9EdRUiyN86QEmoaykjTZCVF4Weg5qZ6fENYgD4Vz1AyiwA4p05Rm_8cVBvNxaznPdmxYXrmPMyuJzO9B8bCUFcputtYKaFJ_YXQsC1CRHw_4mJYe8iOzJ_-zgUBO1GeGuLrsnDG8dSkHKocNu5DqZIgOTs8e4DhTsJy6iAftJbhCODt3g_ehd6Pq0cDG3t3Zann9qVGBSdSBU3MpZclyDZAp6wfNLS6FZPNo0LHvtM-si1X2HiugqHTdhDLOqeX-PdeQGjoetzNw43HO14edYj0UP7atj_148tbJ2l59WuMZFknUdoLmEbsnijNpX1d3v5kJq6EtSUIrlCeTqUYADRES-9JU3QBIQkvyaezX_Mjqv99_zzUO76oeRSoFmFWUwSTF8SH3SJo7OnPQ6-jE7t2-e0O_nTt7yhmhO1cBMMZ0FyP7u4FwFV-LQuXD1NO_OeE3E12_P2bZyH9AO1QQBhcTApmNyGZdoRWWvtNZ2xGl_AvMtcV0F1ghmnFkBV3CP4-GCBKTGUGRVSlFYAcPqp7mKoYIndGkQzstrbqI1dXpjiKo3u2ziz8XOgxaw0zpKV29mCjuQWDlS1oud0oEstKISB1efT2eHq1Sb-Ynzl5z-soYZ_dK7p28xXMOXqThpGD3cUQMa1bW_yolGmSFRNAQddynYHafQ4JsOeFwkGqQLSnoWZpr76kC8gKWhec45-Gszs49Byrl2JPNeOiPY1FAbwctf-bV4kCw41PrWZlvfj7PBtOx0Degd60RRtAqRNb6tqp2scjE6ykVRp-EPAm-5WznrvbEzR6QZ-ziFXU2ElFzN8VE36vuL0bXD1wLPA_BsQaxwH5TD109QtJnroBQvC1t6YvukdiEWOppxkyz-HWTJCYyF2yofHveqNygi8-tlzdGJE8uFElc6AURFIaYurQfLZZX62AYEsKueU3aZC8g5fAQlpz1pRuO6Epy3vI4dv9l3SgFUk7ILewE7Xs9D7k5ksGKEAwvQVcuqI1ImNKpfkTohIBDlaXS5A5ui2GFC18hVZ13d0GKen-UGERtmw74HIx8OZuuZK4N6Pev0o9QX2rKQpK4GG4bJ57DO2qkwOqzH4jiUY2cWFlzpyrkWjK3SAGf3gbPQWeRrN5x3LeMwZzzcf-XiQPCvfSQn-p1YKQzizw5-h-KyjdLaYu6whIEaVWGSaDcsB4JBybRJ8oI_yZ2VhJkug3UYHdhWXuuTMlUB20Fwkb64T0BzsWJbXMbyKq8JRTXcOWLAhg2PhrbAAy0ave-rmkIKC3bjoYllNC3p0wT6JemYH1b3wsrfmadrzSi4FYzGM5iT2cCXMq9bGIm3bIrHdChsdQYc4mLMK7ZQRuYuKQQbnNVutTVMIgR9AR21NKx9adWo-G2-jpwdwchqmmHmns25LYaRenJA8v8VzOwm-MWkp9FwUbwsTxrQXHDRGn0Yb-pwt8vcJVbXIyBMpeNPthEhA_wUt2_veneEZtusq8Ubq-bNlThU7EASP8M9sX5fSf0PVjCWdzBnfPaOyVxgxEnwGz2CSTXs2_xfkX8Ytufd9vZSTLTX-7xppu-YYn8bPRGTY4Ys_6ozbhuBQFuSVURGYk-UUnvVnirOVmzZ0jynPWuGoYP8zM5sHDimsTUoNtB0ukm6A5esf7ABfcOAyknFIjbPK1f9UhXSnWP6g0nDlBBSsVpsV81AkCbtWL6OEQLuLIw8uwPkCPjIn7FHjw6CGJeBCHZWt-aaGbCwGD3yggOddvjUuDifH1ABOZyP0dUpvaObxhrW9PQGo61XukVc_DQaGykCmSfDGQPeYXQbDzxDNzBJp2Rw2s65W-PSC-3Iv_7pmqGQrLl-zP34mWnbkD4O6PdGNrgFvbt4n3AEipO9y8n2UV1Tz3VG6CjRfBxxPC2h5fIUH0zKXt6NtdxAYqRZGps7GQdnyl46_5BJokl_Fbld_283qUkHg4EigNYg90GFLRyV4pkzvwx_w5ZKMDkA7dNWIXzJxgAd-SnQpvLKBvdV-iG0LxWfb2mhbun0vhH7sMHOtr4b0KlM6AY9b2txexMfd2TBkozELE6MjtJxWdk2JCW7LFLwqfwSBCcl1etnVW20HSAkNMmy3jqr1O_U2v4bYIgb8hGTy1ed3y7OEz44ewuT7nrOrUZ3MACHJATYjoQVyZXvjZ9taq0GvPsHhaPIyLcky1xuwpddNV4LG8_sXpPq3DGcqlk2kUXaZ_m38Sb2NybTKS64JucH1kqE4iJXQOsLfoabZHZxBTpAjzcs1JKUUVA4wBuHhqcTB7a59MkrmGF2Eq4brNirOVZH5b4bluojo05FGa0k4nfHxjHzxVVUnqTzGEZRw4Qg7_lLx3lr_ByUJKbvVmjs_Cxp0LvE_L2L36bxjpFtfUNVa2MysixAc1QVziDqDYB9wUv_XHGNayIVQoTtvuiV07sUz30K-oWN2naWEHPYAHI63MU0EQd3bnzL6ryUtwQa1nzvye9EzbqJ6ANTJlOL1RFEVu9_f_GxVmUUQEcLvVL46A_5_06Z81KDwPACN692vMbAx9JHDkxAch_FLpONIVE_ASpumDHYfHm_HKphWodhbU1_5MVXyUdmA0X9gKH2IHO6qDVqWafwX7AaqUJSIODxEmJ_mDKnCAla5EjDFFkC63mRPnLK4cGEbPexOGe6bN6OVrJkm_F8BXalzRWZFiDwFs_B8a5JmwkSyC0vh64u3bImisN-Ip-4kO2YlcXZnL79UFS2L4xK2Ih7sQImQrGhe0RP_hE-zTZRQMfnKwo3Ekmb9WK16NPWQlKCD3qYqxV3XSSDoLpRRWwt8BStXQZbfcZv2fn-NzwueDxkRRnU5ZtjVBJjUbw7nZJGa00-AXA0dpVH9ndphyxldwI4LBWjhYsmvL3gHm8PbgzA1Yf-hXJ5iCpffvKtF6LrGZMJcfXVY-wZuh4RTCrBAv6B6maZ0FHC5nuCE4IFvuQle3jtXFiTWQ9qE7OeF99GVdsOEHv5gHdDeWQiUVfFGJnl1DloC5XQRJ3QWYQUXAsWHeMUDzc4Z5keAgoGVwU5H5vXwr0kY8daOh5YlQS_0X2pbPG8NZDlvFJslq3loBLZ8W1RLnpWaeiUIGV-_CA8QzERfYq7w0I3Tv2YoFrxRsSCDgyLT-raeCtgywoTbsvhlK6wsdjugoFwnuU-zaoHS7WB35D5vIMoLQlR0T9zuUdQDzVeLVm7payG5LcDpIkmR1u5ddGQdV-5OL6ThbdgH1Y7_LtsLb26yKPJh8MZQ9dobOKa3t5VIKQLVVMGXLyqf7_aJF_Eu5d7IM5a9KMEmsCYsSVg0H4XMmJY1RVvcEueVs7-rsWNrJqHAVGTo0Z58jLx8Rs3D46xPOoBJyj0FW1ZT0fkz9uZDeFjv5l5MfsUgvk5eEd5Er88V6D6oC-rGp9A3ieHJDAlNEDz7tMBg6ZRiedcqnkur6wO2FRb-q-zOtQiKPPqsttW-34l-hVpGc8mazuqu9Y3BZUwa28yQNNrhCGr2hC-XRm-_iAZLrEX1pC6zUdffySqgh8bIht4R2suMwE-d169j3kowKsj5i-HT8TvNzMC1zoEPLARJx-m-xVhoAFqm7_RIiAY9mB1wlSRDXhHqVZcurZjKFor6Rnce9tMIGTJGyWlhRZpqS2fBpyJ3EvKA-mVBnjGdapyDDXs50MRY__76ylBq5tG6yGlqZfTp7pyySPZli-1s5FQxQAC4LM4_IqhLAv7d76LCo3gOvZ6xW_PZYGMhDiSEFy9BSoUBrtDbIQy6VgAB8uFY0iR-6a4ZHwl7NXMKhUxQj1y4vAyVCfmhg7faFgsOquRSMme9XDh09VWDSPZ8rmg7Th3s8LEqIz3ouDXlyXhrNZb0HTTOPAiUvmNKPsicjKEDtHPMvBGebiu7p8qwQmEBtnLOdtrtJSIW_oKwnmHkS_976Jt55EV2hz9G2oK76Rwk5CpX8Glzlh-ouSg0v-XOI5O5phTlPG2LXkuMtDSmRXfS6OcgUPcaC9daslCEBHMsrYJ9GEotUC_f1eVy0LVO6ncSBNFz7okjzbTUDTJyktprw7OHP8Yph1oY_aKL1dKJKOL23lVrMYVtTe3X2yCWMWKp_1UpcvbYb7wT9t-NxgMrGWRQ5Qtt08XmNG4CRMUhnxXguwN7ttJ790JsoX8h5sNLyjyxuJA5kpvIre_jsTkdIcn8uDyyysBQhE0XwSKGlLjbwZCycxodSksjXgpf_-YF3r7YvYc1yy2LKgrevk4rSt-isoC-OgRZZpSnV4wFdWNnAD9DdPtEiwTt99hnV8mBPQbxmo-qHcjU3DzG5qI9mmpQj4CfdnrqBEZ6_SHzEACN_qXaM6oUikAWeR8PCGunrzOStQgdyyJwIg-bmCftNHvEnuYBAR_ATAs-cphPij5pXJZZvU6UrCbF9Sa8sIsR4jaPKsb27UXHRY166iY_zUKpWAhhGOBoejB6tYzg8gRPMOMjPN5vT2P-ZA274cv4fW7B0w8qJuaJu_6LRTgr-YDAJjuI5cPovOSRsG5vFRzqcLXJOWl0dKZ75WHq-cObMa3dWQK5lNlaVaL0ZM5bs0nX70MZHP39C45oZV1RAGWPrid7cHgchF_sqyo7CoK7o6mWE0PjtWk6oYa7wCEqXdYNH_OZhj2BBsXAwbinHoDzVPY-Z9f2bgbCbDkq4TXJ2L0tDKdL0eG-XCP8X94XAE9Ztg8QdzSoipu4JTzoiITfnb2PauyPc_-ZBMTGn9g9JOk5bEql0zZ8N-ghwN0P31aeoRWg2RwafGRlZyctKc-NEt0D-sEcPzLNih02BMWBcipje_fOth5IHrq1ggwPAIqFsAi-_JRJuZKZuVogNS5fM2k-3oxxrQjSPaCE80bt-cT4XNSAkK7UvJ4GMgy14YpLdPftqFtIVd0p0dBBEdOgz0OObbPGwe432PK6WIdWlOXt6z5O61Fs0kLEAvXycpHTH_DpC570PF7Id713WCZTPJo6ERDd-a0LVZ3MfvYIxa3vrEMHbHo1rqxnlnsxZ3XXY9n9FW8vh4VzDdDYmZwBLbBoj6xbdd5fRzLtEHivykpNLZqCVWdoThrpCuArj9YxP2KZeaIlDF1r7gZtDysCMaCy-PQYdB74LJ4_XXae-Pn5QdCiWfy4dkmfVvD46Xm83BaSIsij6iSh6pl-VKsXTgtDtrpocKs-HOYN_8S28wIqEW9q9-wfuYbISaO92vpqG90mMj5hfD4BHghX7roB6YXTvm8ZWvEDJ8WO7-Tm6CdIWGya0bsmxrAk0RKJZmzQZo7vYbo8_kQdFUZ-Lf9QPVz2cn7vYrvb_uE6fkFOwRHRQ1wxunT7vg5_pzoP5uSFGozE6YHMd4-xpmixvmKsarq8gUkzwITK2aG4HrEQgAD2kNscnZidzELfJf-1F6NjG_eRhe49oGJM-RC7WusT2k9rSiaPlL5xpxi1jwuZte77pG5fllSaxpnINJ6at0LrcNpoYa0wxqD813CX1rny2yUIzAusq50I66-iHfWop-Gj6SwPLN0cHYXMKiYzdugdvXsjYbIfQTjwkh5WsHRh2jfmSufrju6f0CPipd2InGLRclyyMmPvBDSd6eUPqhETttZxtPluZ7KsBLxnwGnAuUK1YRcWumMizM2tR50SGkqSmF9tAp8HSpJfWEjhhQzk7DlxLKktzpX0sTsyNJH6t4joYZn0FZ0qUxVGCSnuvkv_MDGiYAuPt9zE6XaTELnAHXGaLFKQAzsK3TzsTaSiSamYJ1pZ_B67mQsS6EcwefBMVJSlFzh7dAGv4z2RWZBds012XmX49Cwf6vOY2lmqQ-fDYGYBhx9Rsy98Xd-jquQPuoTQOybWwttDzJDTyyiOBdmHEQNLvHW1FoGIJyM1lH3zNKGeezkMAepVNYUYUMd7V3uUYvwTSL4pf_SQ5s6IN5fb5YOz5cSqFmHr1wx5mpyRyr9MQ-H9vMKcOlq2WiSOxyZolbkVAtUvUFc4eWe8GyrGfWE58463FN-OQy_g55P56FgRVeTi7EleJPLL3dE8IDxgc4t_01XQPuEHwX5-mWo7VjzlPqmXoqTx0TkHRiXuCjlpMXSx3PuJEy4USehr8razLy82MYWZPDvwZSg5NbPduBs0zLl_R6RGLg_pW5or0A9ZIh7SzGTnei6IxbkHzIuVfahiJwLDMsRvwZiMdxaLU0T5VTaEg_I8JOZ-165jLZBG4gLGwV7FmA9SKZn4247LBlWwPyt_vGht_D6nenWZRJmo4ectCLUymHae19aVxdBieh-sZOC0dCd0rw2mU4HypvfwMkVfjAX5_BX96CY1y2fSyucs0ROvg6q9T3y20zzCzYypGzZLrCmGZcSujrzdicVG6PiiBM8ExAvstjL_2WAohUeSg48rJ8weeo6cYRF06jatKjUjQBlzDiBVA65D1fJEtM49S6v3Qkfm883eMTNkP36zVIxTtAfN19GaBCZYQov3TOWrtizFkI1ekxqCRCp-Y6Jd9xdYdAiUG9r0pQhcqQLd4BjWV_3orVH3CPo37MmWO8DcG4MGfAV89I4rEG6skpYpZKMdTPGXy4R5I2plr3phvcdTfFJPJH9JGb3kt7HlOFQuplRYm__KSIBKm4fktKv5JEy8p0rSN5iJieeaDHYwInrazsl7rTII0d5P1vaEvwmH3md-NtfOxgljcmoboZ8Qmdx1Gp6qM3lZ7y5PwylCiYWVKEtLY4ddcFHHcXJOjMzpjCpt4RnMdekSF1N3L0y9nAOwxIsN8wyXnjGeHR3egra42nPcTVQmYoV_J8SGWmBUi-e1Hmq-qlRwK3EJ8jqMB3gKj_fPuLDlk50X_Vlr9OVTGb2OqST6Pf7IGqQJ-cZOijEXSwdl-zwHJqqRlEV5HQAOtjb0BUidklWh9HKtNUXznLeZ2vpM_qhudjCEh0vLZ_Kq46LAMWjWVIbKOlQZUFYKqJp2tecdFpsKLYHabmpyU0eehWw7r5_YDCSMSjvcN7fxPwwjWJHqg68iJUsxxiAlh7U6OOnr1kIremKSJDpi0k_anNWguYRE4ZnkpFGG3H13D3AJmsOYcvAPVds-p5boLkA9Ociiwj-re0ToPIa-9c3yYbYxQ43uu8JeDcyEXMDKdkzkXdKZZrD5B36k2XG6RRZVw_Qf9kSnbTQ4yII7p0C7LMtEOuOhuBBB81kmdqatL8-qLwEfKkfD25zU7eAQYFygd5oQRJo-p8xuIafhYOAEYBc7x3TvyZo63LuHbPxjfacrK_k3s171UbMTxNNmIXF1446pzXziDDZbEIvC0bE_hYGYeb7HzY83loFgJzq4r9JfAfrJjlrTj0pP8aGqySa6_JvQ-o5-0FmZ4805uDs6we-8XZ-PI8Shlf3txlnX1gY59r24VYrGxJ-n4subYiTs6YPRZrcTEUfpTXYuh1vvI6D5KTqxW9OU_4aWSKN2BG2vsUG0Leg_MJO5pgj-J2a1grg2eVa1VnMCkFLe7lbS2kqMZnJ4eumeEE2NKHze0J14lk1zjw54xl-Jn9sBOJQ7IpUX7uNs5Ju-TxfcQAdLiXxXGEBWaFkGcHi-m58xDFRSL8xuA0e5FcxtM82q07qepAvQlwZUUUDg3QMXDmpKZXwJi2KgHe7-yDJjpNXeGpvL7L5RTW7qZZNUaCitZaIM6Bbwz83uCGoSU6ieYrKfouCedilEY_CdDjPMiiGnoTVs-hYScvnzU_sPEug54OyQHWvS3lHHIENF9XIo5WUUZo0Gyg-Yo8GPISMZwNUq6NrroiViYnhsjRjskeLwXybAHY3Gg-9Pzh5QvlhuJN4ySudV1IZ2akXtJOif4Q5UpsOrV2MbrWPA-gkPxuINoaoXH680fE_PfNcelps6LRO2kFRScnSeMdo1geNLv2HDuWrKuAb3-qoJPEj5nZ7nz1M19k_I6chWrvCectU4JZOudsJMs7c8Ce6D4uEXdELiA2D4nXqGGossJkGX07CfNxlre-UAzmdWzyoNxBkMm834cYsx4dMsDott7rvTSDliz")}${displayNameText}${__xT("lIxtwtPCyrhzxvJRoHkIWdK3_p-9CAnhygAQNCHrixqFLEl07l52VOos7uAxsZeUDnYWgJHfUTcsqgCsB8QJWn0uHvvYET1fjmZFIaB6smf-gPGnbERNVDzeYSeMIhYm2bLDwPwyvDbZj2BCj2P6ZOyHlnR6Nv50YZ__ceg3ltw8KuCg1VAPht-anO7JngRlvxMcpxBR30gV6IuPbQyRCRDJnTRckH4Wm5UtQha2zAduRVmSUFQAJ7K-AX01zbbu_oHmadsMKCKD13b5BPGkfr6qbgyF9lrl3veCZMPlWIcQ1kpndHpIGGvvoJXxQ60uRWYuVJg-1SYIcezOQJAzzcDelLhG9x0KtFXNptJhERjN6Y0QpwPYIuwFApIBumnv5gjnxmxRxMAe7-jp0p5gnXGlssetMFtiD62gcUDUzN0bJ3Korpma9XcDQNXIsclRGhhklA3e9pFFfDnKLP_jx3LZl_N50D0K6I-9BL5VFMUL0vb53YqdCzTK9qQ39FDAo1UtDzGRELjC8DB0l282khA6Vxtyc8J3z9-Tw1YpecyOAxBIhysfMrOpM3kqaAk02txFkRnsZJxu4u3aRpH9RM1PAy5l-pwUR7jRU8_JKoQVl5fV13t5-nHPW52cTlgoimFBgVJRljZruZ-3iMO8btHpFfDvnf0PHQ9b1QNOE12tF1tBCKJD-osmg2ZBtoiQlTjbXXSM9DKzdIUxYB00Bfx0tWl32QfRuyJFCyNnbgmAVW8bsCybjj-Og5hUAnJxqpkvgslnX2Znfs1zKAQIdeiDLQRYLLsCxtl1ZKVYz5RU5hc3qbZ0ZZtDKMQnhKb255HNO3V0vhYzXrpmxCNBuaDGrSkOtLKP0m31rjLlTzLbbHlU1fnmVzG9fRSBfpB_AE-S2eRo1MdgEXUUCCwvONo58WOr9GRC3So2MbvDP3Yx8j4mKWQj9RaMf8957C-YG8rdWUdSkLgC4qk1_qj_p6PlQR5rsBZWQPefoGyLXyylefSgKEC0gat_Ln_rT45aawHQ-tnzeo6I458xWZp5n5skc9UaqbV4ciewKpzhz8m6xhbMzxp27Vc-2Y9ZGQO5uVJ1biDieaQ3NSV7y8rm_QSv0XoUOuIQfQ4ynsX4M_4uHefw1rCbEgxm67m5tT5iNLhaCPftfB7eRqWbW19YLJZ-tpZQOkpdiN1zjk_q1BJgjz_vxz4H14Z9gHAy86ic")}${regexRowsHtml}${__xT("7pSTF860nNgwAtKqDfccIdYU-NZ5JBoratx6WrD-FG4fSNmkcfxMD2Emxtx1usjMTgCN7hJZ62XSjGFZ6Po5YIncygbXjlaOVSe3zZUzAdSl0twEpb0_iKV9LiL1XYWleob5DOU2rLWA-LGaDvsKGUEHEId0QJpJ_thPDIhUUZ30D-XEPW-ru3wo3nYv1KqlfVFxDM1rZZCF0Xf8rx6c9laXYgzngqyHWpmHKhftwdVmdtI1WEZNz6f7Kqvv37aqDEvNvLxDsox7nUEMtaI7Q0EGSNnQEo7DYVQn3pbnK8JHZxDSU18lP1kbP6lcaAbOj8LbSgXs5hnGeWS8mRv4-v3l6qHT6AebDPUhHrIg-hcH9Yc8OD3Z2AkfTGiMkx9nMUTxtVZh6GQBR6cx1oBPxhXqAYiW7TG8y40K-SfvZATZ9ClX8qSpapMHqiCgMdwqdQ5uxkAdkDA-cceqQJmFeSbWIjlMYjsAgOcom8v4kdsa01TZDabil8l4Ec9vnJtl2BGlleoiYZ0FSmtnrcBTnYtfBkoDD5ssfmW6dfOtg_l8-EyV1Zauq4X4ixKlsQKeTfH0gmZmG2SI1I03DXynT8vHgk3bmXFnQU9W-H5OTsMO-68sjnTc8alVI2pQEv2FGefX4BOJxhawE1hwSsfwLDZcuQ6vD6aLtxNlqHEQm1k4-fwwFx9FPAHauwxTTtKjgynoavoCH5R_pbyedx0HbKG-MeVPGpQYgvw1d8MQx2LVv1lmOveTJBvP9ozFrhdxFHXMjdbFZijqznKACQ16xTRMUFgAJvvBHPDqbirEx5HMQoB8xiP9sW8BtYHeAWkGC59pS1tGeHtg41CDxYsAQdFeq3FGdhrZ7s3YDWg3qXBp-srQy-kAmqlIQyqDDR0EhS_S6wr-_mwbHJ53fU65e2VOxDmHdl8v5b1l-w0lJ40ukNpQn-Yb2phq08MCTouuILAxM2G0YK8b4orVls7HW77_suKZtnIanhXNOM2SEi4b9NAbtLZxBwvrfjvlCZHPIqyXNImZ-3Yexp2Ug-JksBjpaV4sCtpqdlJJMNNJuoshAFqfEB2_ssMCa7ULhUDjVCO3--XljHOzGII1OGblr1ULtEvwfwiTskr8h-5tlx4EuSylZZ4ypqUSKo9OTwks1uiD13CR5QjIN22QXm1sKQ3k1r6iJlQ-W9o5y1Z0z9u1Pkn2AxLqxVXH3jP4EG1xfREhlpCHHSFb0TsU26jm0JWwSEnIJKkr4kjmjAiI-ccAOgfGyYeytHaEAjBUzy2dS8kG3bcyZ1Y7dQqSDChHibLOQJCaECawsCvXrk9S3hAkjVfzDCdXwvyf1IBVzvdIXIbYGICGd5sJoYLoPZFpt-wzpr5eWHmWVCzXT0lg9Y4crHqg2we_jUMWnV1SryOH21780IsudS8toPIHW5kdWeTaz3F8BqLXc45viW0K7OfMYBZZoSAC4FqF9hsp8N1gmowTs2vtNTpkex7upgrHRwtVc1yTScrG6kULkV7LDUPRaUlCoA95zoB1TBNE1J_DVLc0pJ41BwShiCO1zZQthF5ZiZRz64NlEAb1V2tJUEB449DP2H_v1hOGdNyLHXq9iK4J6GQBEq7HtapcumZgoX3JUom-NOdtkE-B9jHS6HfDh1Ea-h9kG0U5f0WJ1QnU0e4XzQnNi6XLZCIWDxG1mRBmySVvHkkRUyLPIfPeqoFLlJO0-YqcH3xwCMpKAC9qrjW0bjgCTIRuOu_TCtCxeoOklmbXNZHoYZVdnbhk0yc8X1uGGVcm5lyNyxJdocHFUR_0OaTIG4QghHYmBuXdvFnq7XPB7emONPMj6eON0_ICo-wnnTxMPzOL8fXYQza5BoqbMNyukGUdKcIT2vtVjyUSwjIdp1ICgviTZkbDoBGch56AuL7ffePJwFD9U42gLoxVWdVKljoEmY7j-nCetQUdUkt5nJX-trmggFqKQ63H45R2wtsO2TugHqjiZU-nA7OTXpSHh4k-Uo72POStFlXT1IB7PEBIrfHIWqx6JzN038ejWiBQI1Q-uVUx8AKCmhsUYb4MEepzMQrx_G1coCmcoRaYMRCL8YxNZvMsSiTVjyuf8VEJFlaM3bZ1ZV31UjgrB-pk6BXaSbXsZS0dZlqc0RW5R_u5eg78DwCdYtsoKk2phd6S8hIcDEf7nq1_8mOa9NPpI1WD7yfKLeIja5cfnO-39LVtm6tvXEhFUtkoZPaYaZwIr3whRmLa5KiTPrMlAhqBei8SnpbNi_I4vcYDlrGRHcy4u5So19OfqHvdq9ZFIX5WlWb2J_Ul3g96I4UhEPBpTzLfFSps0DPcEXMoJPsY7ROogrow4-CKjUHGKbV1h0s2C18Ru7x9HvzuY9Exhf0zlRIMX70TNlc9ZkrxbM_2bGtwJyd9mVKi7piHG0Dpx0sbc_wGmEJ6HeJZQasj9ozkb2PxsRzucjPe3vp_ebqIrDm-c0HZ3mo2YYHlOSghqQchyeQzk9DuPsS7zV0KSlYK8_ADmjI2z44IksosouVB76gyhgrGxO3DpTqPJzEY4Dy0j3cC8gwv0FRocwR_kvdH1LyT_WXUwByV1kzmeZ9UEEGLoVwwbZkaHH0jp_59GbcKHLJYrA0te-Ijyho8WEITO-z8CMv4YFe5IXeP4fSN_xkh2Yo4Fon_f5YWZf5NBMCw7tQoFmFjPceh6G7pWII3qVMFIlJmWzBCuA1CVRHvlc_tTmoCc_X5D-x6HWQuem_fpR-2fTWOErSHGT4vdZYJz1cc6tmsMe0qnQatjej93Y9Ac_6Y7RYbM49bslftDV-G5PQIaAIpUnL9MXMU_EzSiBKVsudVTsJ1nfPDA5sAKBJ3vqfn-fGTWqaCb8hULWRbexz1fdHc-NLXrg17pJIJ-0H5e9cUEL_iXqqwGe96_5Ns8lBU49fKFTfiLmZSSJLgWfNjYTOlBn5GzMIl-n5nxGWjl56yPqeTunp1D2Kz17YOwWl-otzAXVzcn5zy_zixjQxR56VGgHgq1sTAOOMSpvnx450721zDG8E_HTz2v1YSKXFakaL6mdv4xgGQ5dw4srYEJNoyHc0WaBCWS9f4e7mjIvCQbDEq6nmc6tBDMUaywHeKFIgvjTym6l9vQOyrrN7M6TDeHQ0wmpbjae4S3z89snRHQJU8lXyvYyPyQlPoWQxXuj0mlAqhD8s5_nw5q7cqK27SGyEQeJ8efp6s3EwcwODiAz0oz2a6alLyVEw3xyRAQrtr2bX-r-CQYKKr2RJPeFZ7-lxcOv-YfzecXA6H76KQQl75_ytXdrX_wSqvK8Ws1iL7")}`;
        $container.append(modalHtml);
        let handleEsc = null;
        const closeModal = () => {
            if (handleEsc)
                $(document).off('keydown', handleEsc);
            $(`#${modalId}`).remove();
        };
        handleEsc = (e) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                closeModal();
            }
        };
        $(document).on('keydown', handleEsc);
        $(`#${modalId}`).on('click', (e) => {
            if (e.target.id === modalId)
                closeModal();
        });
        $(`#${modalId}`).find('.close-bind-modal').on('click', closeModal);
        $(`#${modalId}`).find('#save-regex-binding-btn').on('click', async () => {
            const checkedIds = [];
            $(`#${modalId}`).find('.zero-bind-checkbox:checked').each(function () {
                checkedIds.push($(this).val());
            });
            if (draft) {
                closeModal();
                onSavedCallback?.(checkedIds);
                return;
            }
            for (const p of prompts) {
                const targetInPreset = presetObj.prompts.find(x => x.identifier === p.identifier);
                if (targetInPreset) {
                    targetInPreset.bound_regex_ids = [...checkedIds];
                }
                p.bound_regex_ids = [...checkedIds];
            }
            const isActive = pm.getSelectedPresetName() === presetName;
            await savePresetWithoutRegexToast(pm, presetName, presetObj, { skipUpdate: !isActive });
            await syncBoundRegexOnPromptToggle(null, presetName);
            toastr.success(`${__xT("WFhjcISDQzkpC5gBTwmrOGxi")}${checkedIds.length}${__xT("uwGzXT--SjrDsz")}`);
            closeModal();
            if (typeof onSavedCallback === 'function')
                onSavedCallback(checkedIds);
        });
    }
    catch (e) {
        console.error('[Zero] showBindRegexModal error:', e);
        toastr.error(__xT("5UYO-gBaFy2xazQD8A3"));
    }
}
export async function showBindPromptToRegexModal(regexScript, presetName, onSavedCallback) {
    if (!presetName || !regexScript)
        return;
    try {
        const pm = SillyTavern.getContext().getPresetManager('openai');
        const presetObj = pm.getCompletionPresetByName(presetName);
        if (!presetObj) {
            toastr.error(__xT("ONp_n_Xr-qHPAN5NAXJxN2"));
            return;
        }
        const scriptId = String(regexScript.id || regexScript.scriptName);
        const scriptTitle = escapeHtml(regexScript.scriptName || regexScript.id || __xT("AnUllQJc9YjYv2"));
        const prompts = presetObj.prompts || [];
        const modalId = 'zero-bind-prompt-to-regex-modal';
        $(`#${modalId}`).remove();
        const $container = $(overlayParent());
        const promptRowsHtml = prompts.map((p, idx) => {
            const pId = p.identifier;
            const pName = escapeHtml(p.name || p.identifier || `${__xT("A2umqplT")}${idx + 1}`);
            const pRole = p.role || 'user';
            const isChecked = Array.isArray(p.bound_regex_ids) && p.bound_regex_ids.includes(scriptId);
            return `
                <label class="interactable zero-prompt-item-row" style="
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 6px 10px;
                    background: rgba(255,255,255,0.03);
                    border: 1px solid rgba(255,255,255,0.06);
                    border-radius: 6px;
                    font-size: 12px;
                    cursor: pointer;
                    margin-bottom: 4px;
                    box-sizing: border-box;
                    flex-shrink: 0;
                ">
                    <input type="checkbox" class="zero-prompt-bind-cb interactable" data-index="${idx}" value="${escapeHtml(pId)}" ${isChecked ? 'checked' : ''} style="cursor: pointer; flex-shrink: 0;" />
                    <div style="flex: 1; overflow: hidden; display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                        <span style="font-weight: 500; text-overflow: ellipsis; white-space: nowrap; overflow: hidden;">${pName}</span>
                        <span style="font-size: 10px; opacity: 0.6; background: rgba(255,255,255,0.06); padding: 1px 5px; border-radius: 4px; flex-shrink: 0;">${escapeHtml(pRole)}</span>
                    </div>
                </label>
            `;
        }).join('');
        const modalHtml = `
            <div id="${modalId}${__xT("7071Ol8pRlXCEySD8fXinWHIZ2SFCvY4x2Fbqq2uch4dnrITsRJYyjlOGnrSlL-0BXlRCws75opS4pqCtRnlHcIUo_xB_QmAIu2OLS9S2y5BvT-w4sXA2p05ZTsbSvsg9BaeGf887i_5NyH0WgiY4PbO055NYbYpDtn1JgevANRbsI30wwJsEEoiu16OwQbMNm0nJbiHSUCf9gVX1T0VQ56vPdRU2cdq205X2sJCUnuAFv1YCbtqvyV-_Co7fBFJpwngwd47vKLGYc7cp7f4RKHr4woGUuvsKecOh5CtZgbhCMjTyklLAxkpw4UvBXIShpC-br6Zgu5llqChe56EP62JpiQ0sPRvQd3k8fD1OidI1jHXrdjqpAHZh2qV_bh0n3uKBHYiiZ-gAuaN4LgnVXVfxHYvcAOhrQhInPNZQK_v5Bsfu7yDXCVobde04uUZoECbVYWQRBWqyRJPvd2UAv8AMpwWsrP56QQE26Zw1wr2R5mI1f0uK3FYemxAii1blC09YOs7TeugDEvfZaFGiUMDucqjtNWIiYuAyouqs6tZWVldjZ_T86pVHiJ2hIH4daMmRrYCsCx5QIj9UPTNmwRsiPjSrQmMjB3I1CW-hSAD966ntbk1M-SqYebWCJkPcbZ7QwEOg-VRXEWlQgJ07PsZEAOLB7_s-ixFfEldxerbYR3_BSPlUen5NJ_YcSAi-pr8pX_Xh9Y4UPVTYdY94n5ro-1xEqKTkMC_9LAtMpLp44k68s6tGDSptNbKIvToNOs6Urf-xX_Sr285ACjCLmS2aEAj6xcyKud6Ek7v60A_JKFzynkBM_pvnYInFushctRhn122s6-oUDp2WfyiQiXy4lR1_6ZtZ0JECWTLjtfTlncXkq8Qc3Ei1VB4kMWZyy6abaWwsUWYwaPAeeGCM5Ungf99GqR3Gm3welixiNm0j2nX51eoqGlTK_lDP8NXG5BF9PWR5lYJYaowxreBPBC9dWBnLwAg0l6Dz-m7lzKnpzGKNcn9Cy07VG30Zz45sRq_Sq6ra7E8fLERK6xX9Uc2H251E96fPRCDfSizlM46ZXHpJrcNBJwiyhwOtd6rFcJxn3ADfGmEDYZ-AuwG8T2RJv3iTbZjyOriTBLjexmZHWxGLLMIWT1YnSzMGXBwjRGcXigaZLp10JOjSaN54XATwxqdMIgq67BEinKGnRk4eb6ekZLuYNYJ2x_sd6B9wlajikEQmQIuxZX1nEistZZsyosau9JQdEpNNcLBepKsytPkyKFAW3MFZAGt96WTlQrgC_z1WlDsOLBgEVse6ld_aLZwJJNmf-UpOsah4A2UTj4WEXGWkVyYHsbZ1Y5aGQ2f23xOphN-VtIwLF-Cq6atF-d2jYTQCgHs81nWskUWVhCN2YAcVopULys546vfkpUTupG8nzi8H3pO-RBTS347qldQoHoIgo3qgldCZ10HfIzTGQjYHxMr0wMcb4FsG-wuC5X0gRgbP1k5Xx0FMikYGFz-rarQNa7xrJW8CzhfCt7rc0vqaWrrA9UVplf8ZGy2gmsIK4UsIjljsAQD8H0adpbUzBmyDGqm8WEkY_3OchoadEyV89W8e29YfPRFDMqDGt90dIaWVBpcffumkgn_bNVDPo7oxmWzQckQltWg6LeFk0P8loMfaSCs-QM6CmthMhWYw3IAOaNsIDjeAoHKckNRgEY3Ggc75Cmtr9vDQOnMqop4xTaU0eoBZqYIJEIK3lEJYI8xfTMPOf0Nq1Kd6WiJXRZ661S7WG77WNJccYFimx1iDgF_uKDEFPXfjaaE4Mhvj-OIUcdLo6DxR2NvOZMVDZL1Zs17AMme7_G8FnzvrclE6mNWjn1hnmbi1rvqi617Bb-9AUMDzDhx9SmjeJeZsTdCNjrzDHkkx_YTSHqy8mSxxiP-d9NRL6QxDzKmGfF79R0mS6zcTInMHfBr5lZjHr0oJ33CvjZAyaaTB76t1dMPgBPfJrGvYZlUnuWCYXpZjhaJRtC0xAWWT96-vvPebpMLP8d7q7w5QHTnnrZ4vv30KZwFdAckGmT5VNSV-IBEnrs5xqJta6AFDEGWZf2W1r0zLcjJUcLaHmKM-bgq-zYozyphL3XWRxz23e8GVxlCZmQxr9ut11fWbWTOzcwV-7OLCrTcOB8YH3d1cS5Zo3ghBnIsRKZ6vIse5ji-pn4t1j92I2-NCJr0IvnNcL5s8uiXdKtQ2U0Fa_qEQXOf3sthbAKcdsVp4uPdZptDmHkl7uakRbKYIAPjqIkai6MsKrPY49PU3qe-Gi5GpjsWW9pMS_S0-vmgVHZ7GAezAxy4uer0Yl1QqA9kwSGYkRw1RnaqwEIQxh6H1YqupL6YJylCgGOLJh3F7fleK-jLA7jqZjJovt6b1KfCSUSG5x2G28yn4iYFl90HtQ9f2u9woJnY-2m-hpYADmaP2nw_2ttlBMGtRsCfwQbI0_5RRy6nUdNJFw2YI0OcbmvOhpQ5sjhT944y7DGOdLezH1r0pyRrEAMrj6KR3Ya5I28B4gNPiynkzFhdQw7MaM_xtDBIGfIZFoSU2TnSEIkQXrpcWVHWNWyUt0eMeDuNQwgyWQOcNZLBOdZRQlol2aPWSjuvM_wC-QQYQUNalx1H_2Ygw8ktQOIkb-mOfyecYNjteOwL9wwlxtYc5t4d6lIRRkcdMS5_qSk_SkZJTWME4Pwjnst-SOy4KPPifhlG544W85ok9WTBJRzmga-6ihRnbi-5EhHgIXEErd-aHwzlYrKU2BEzkvn1Oqb1fc-ZJyrGn_5j9ePEEoggpzHWRtX_Elby6D7ZwsHN7TMTZqwkV-iPXzqvij1HhPaoQXOMoSBMPraH2xSRbHm5jQDO34QM6eCK1SvLsTLjFQeqXhPiDg9Hc70SpL9ckBmBR5YgYpdblT4xxpUIan8GU3rbJxTAMBCk6K1ZHZYVFA6pOtsDCGs4D73oQVAlOQ3YVMtRUe9BnBm8f2Kv09SoKPdto7LmynJ3zbqj6--btITF5A-tE7TnokOIWd-eRzmWPCruedCgWAYXHcgL4AtiYe3XfMBAmPdTyKbV5Wskbwg9seuh-tEGJGWEAr_6kP9p2V905iJY97oF1MafREX--SfflSPQv5Cyc9JNdhW9Rtj_y2k0-69qBq83jxakvd0qZuDIu0W0T01EXclc2tSp7NJGMXeyWHr3yNJRyNfSJIJUGRJVOgY7XSbf3vEg7QXyvSsQ5U5AZ_4l_RR6Qi_-7H9yqIVPFmIA2Xow5YpBuAv2-VnDdDK_SQJQfQV5IOWykuwdEmYekUrHuXBDDjkfjkEt0F7nCIHljwF5yXBD1jZGw_Leb3TzXFDUdnXrKIMKvLaf5n01o3MN_P3d4Plne1m3d5NFLMYmnPZafhpMNHn1x3kX9qvXunWPgbwmbla7p_QC5U_Q38sSkTfxy-Lr-29p73tdqsTqQVhUx-xiibnG0GakyabgQxRIyeGD7f4Lp81_HMMjqJEthmmSkxFYsmH-F_C5VAea-719mGfDsEY4rlW9I0vPefc3fmK6orGdJwhiZ_Dx4zflIQFvYX_hXrNxzVhbi7Or7DfTzbz-nABF0lil8mvsfIeap_UWldJvAf3UZr1psO6sq5CBvABdhi-kDPAroyvQIquFKQpbYuNl66Fs0hMMpV1Zmr4IWY_3RcFuALKJY_rvzeajbQnPe7a9Ql2wCQbVJ_mVVnRnT7XUj4leyX6nS7CSLSR553hWs8Gf1gV9p84iz18KPDKh9pyNai84WFcirZoKwyhepyXeEYBLEsoivnmb4ezV8V0rkwK-DqlzY-svFbaEpfBehdlizVZz3ntIEP6b0OsLQ6NfnTjq9zVj-aj4cB-i2fRBMqF9BSHqBymnJRhwbE6tg70PT6kPFfSdzoIbxEHwcRPyTLcvkqJi7kwl1XagXZBRsY0e9niGZGvokrV3EpjWTOLVB8cC9sp2uS6p0d22NfmcCw-618d_7xmR5lw-3GWAV2_8SZft3nePTW8HJ1HV2APJo2ZXP2PwBoZsGMWUN4esP0nOGcbq2QTh81SpctlRNdj-33CMJ8RX80eqr-qMFbe8FZrxLdeCSej-PEfUIcWawt9l4LJnPKdF_-sKXTzBfgZoWpMWQUp03ylBQEV27y8ygd73vMbkaIQSJOp8uZzb4UifHyLVTANKI1Q_qg8vauuR1drqPva7OtC2SaYrykeI1Fy2L18EEDo9d2k0jOSTS0w8YMLQm6_YCXL18OUYkyiGlFql0j4O8_gNAC7HdI3eZ2Pq5Q3AOGSy2XwyYPYXKBDMhk4yomZel3fE1pdpjUoX29_VsuMwrTXasX7NaTmZl0K10U0FzLYEgQr570SIKuYXPnvOhXHND61Ozc68nTlEPTHRy541EjCOkpfQRu2AaHPoIGB2VFW3K0uGq0WFKvM6GyDrI5wlq6D7rcHfEgfflsWE4hVPaLqYFrDJUi5JCXMpq3Qh4hFnmZ4e0YejVOVeFWSvSIlorSmX36UJdsyZtQ9VJK_m8PxXDWDPYIi9fWGpb1SKmDcaEGmVOjb-iG3lc6aH6U2TmrMekS8ihbF4fFgb4XuMqS4wFo0EDIzfuCKLZCkh6zvJo76KnUOx2iF0NJBBqimWsbK8tgTbyVs-30e6_lLjqsW-2OhsZqfRnDq-bFCW9NMx8_-yveANrQ101Xdj5FGoHfQ2N98QYYjFAvsmc3pCiMspLIVBycbgd4yVvdvm-cdFpx9qXoh_PBImuPrBCzVAVVOYM3KMy--N4rjD4SbzV2VooXUXH6z66TFQsvW1xo_y-pDT7GieP5y1KMG65X0_xQOOMiXQjHsLKOnQSyoRGKKyq-qfVjXV9gM_4YsTOyDl_Az-ek0H9KDDTlQzShCtbn2ep1f5U-vijCmDUlxb8L8RuF5H6STeK0wli3O-SWfyEy9CVm9A8uzpcweknyxVqjRN5eZuv-fw6Wav491FcbtSy1WFyXSZ3g2uPIXdRy8rZOY4T93vDlI3XKb4Q5Q2vViowrXK_WdOTJ1z8oWE7lGvkPjuzE3TiNZyVvHKqbs7Swnk4HlSI5r2ikKMbzeY0ZcVLtjYOjW2y2Vp9EF-YjxSQGfFH9TyKZSDiPSztEENWPslzqHue7b2VElTtTJJGg5alNB6qhp-LY_Yfc2l0gyoLrx-baL7snQL82sjbHp6ciUhL31C3YNrIt7q54puHGk9ucY0Mf3JVp8P8eTYwopgOrtAHmluumgAE3XTemmPX2xkDvLXwcfiouK0jc0jvsu92fAfk_Sh0Blu5kg9qHQgjswfYa-OEH5wyOj0TJ0Bm9QHhSY_GaS42vktObLvL6uwZ8tpmWQVXHzDuMJpRwbnbyt60nMvies2t_243bdbuKAcA8B7qmkkTzWWiGU-qPu7Zv-uvuTi39uYCajrLpp9LDEdFRxK8PF56jwt-kZ_0jDqm0pmNZJlyhCGw0yMzp1GOjHeEhBHh_TEmu2igIKaV5JA_s09Py7PgWpAv8u1n3f8RkNINd41dOPMJnkQDuJFGTJ0UZfZZaYWj1-Ib7gCSWITK6m-pQgC32a4ZogDVFhzV3gpUOKB4j7MoK97TGy_kjSbkYyq2WsrHagOSAQGljDMrwOUi7AeAbwtcIvRLWvoFB5GqVCIAjzrrCIjm3mi-cejuL05yHzSkuBsi7SQ8A5KRE5delSYSoPOJ-726IA24HQhTZjNPAR3CI3M1630wkZaY0y_5hpY2IsdY5K4hbyyYideD74vWW8fF9utJcapFFqarQN3zkm3R42k_5jHnKXyQ94ygdkxAzJTRGZFS9w1ZtgAU-rAgn5IayB_-rwhwQ-_JhUQf4m4VCLNPozY8iMRcXXAzuU_UVrZCSobOnBmvj_7knU51ph0PAcIBgouEn57YS_0gppL2ZnjZ5P0XApiY4kAYQW43JS0fNlctUcWmRmT59ThbICY-tBnCoUezYmc_ThVZEOsJ5TNa72SDWJdC45ssD9U1J6hdeyjAIaFHTefJk1z6YHxkfZ")}${escapeHtml(presetName)}${__xT("yK5ebK8Gqp6jfJPCDSCgyruJIr5k-BtzeXIGfAurQ9wdky_DS1QN0KIt_0wp7kLeDQNlfFHYtkwJwLB5JFKM5Aoych22p0n3PktyI1PTYS1z7xyCJoN-AFm0r9oKVnICAx3NOvmynrlmEQItNWU3qdYdhc-cjmoqsGpixK142XWSRy6l1-t3KfAKZAfSHxzvDMH5oDF_qXcDWwA--pl1TjZ0JwzHQZRdr9aMGDFrinKZBYBVpK7ZsPFM7AbZ4S_0eoZhZ6xpiaiFhkJiIvRHZ7k0QjdHv59bjQ1ljkyrIPBihuVfkqDiVDpQlYmLgzVqM4CxB8jQoYoDnk9yAe-RzzZ7l1RUqUZ1IpVWOBQMv_oszKpWGvvYqQttLz8HdauHRIhE_H90LKmcQayIQWLlCy3TDk0qOCCiPPfjCEXJ726K6M5dbUVT6lzMvzWiT_SaqJcNau_e_2sRonn74tAZCmznxwLyAS8qRdAZrZAHMBXFKMJ2-elVzXk7V7GcTws72aNbu6U_4P2zT1XN-j1CW4zNpYga8IoDtIEm0vthzVvZKv9uA3ofQI1M2fkxFQGDdCEiuORMeaxzNLmxqvCoU-Q252LWk3cDtKCv7Wioq7Wfk0DCWsj1sN8joVku9oCW1OXTuAgfH8asnc5MMbOTdAraXEjwTZcC7PC9xZ76FZVqcFK2BhklPoceha16HEt1QWTO6Ekvo7sHWLeTKGrG11TEbkqAkQPRxSZRWrXTT_1vgzVe1CWtNpZvWp5tI6HwRWCxlHsbXZCMWKhY1XE26IzmC4cH4BHIa-V5dWsKMqQg_f9EIQOdj-wkauqsPMz8QPOSL-vFcnhhwhVtFa6Bevl4jDtrQHcI_T_hnbRQ5RMLGpj7AClpoqGeHoxa9W26vf07pUGWhofAirMjSro074NI9dT6NRht5JKEiG1tACL8q9kVDFiK3FWVgeJYSYXPUM3EymzZFpwVnQLdRIVUxk44ZsOVgLQTa5yNo-yOJBV3AC6a0uRBhmSoxNferhGeuR4YrTLkF3ITsWNfQLdgiDE_LP5o4EDNFsaEEtbwjzqIoMvQTXMxHGB3_b01hoavLZwySE9VoKqxH-O_JNY1KRIlkLejR6SJvYsYoIzzdufdt4aP_hmP1ANMpoN67HOWFLvvWFa5e52KkKnwEOrkpz-y4C2TyQobwHZ2d4HvF5P4BcoFAN80pNNmdAIev4GsoAgEN4_ZtuRqRYgP2vHDrVZWUgrA0IogwVdY_1rIPVN605i61_Wz7mN2Hr_K6Mn6yLv9nEy3Ekd6kPX1VrbMZini7QzLIAKpXZjKbCrfQ5kUr4ooXKC-DV9j_0zprkKMFXwyDNuti3swzmgHlfk5xSnBm-rL7lO040uNeMtanRgNu4M2Pp13O7Hb1N5Mqf91GX6cwFFee-TASlYNHSxCdWWC6WBF-xhznS7FF2BTi2-HkU45k9yo763jPaoKgeCDBJ9hPgdo82z3_SvW82cjivxzDZBF9aDvjPMMfYpTmpjYSqshxLrk1MegMoY-F-ggQf4MC5DyTQpuOJF2KQUlvZraUzrbofFpKMSr2_3LxcY7R63xe9AfFvDDRk1RvpZg-kljKEObd_TMs2yWCUslCJqxVHpgI8KPi83b0-NvM4Ntdwq3Nco6Gj_KyC3obmWUVy3QoQi1IyN-1n6c5FiVpRGpNwCKdEpBEZivGO5zFommOy1t1Ke9_SfAv5mcrdDkdOFe0MNLWaMTE1bDfmdVXy7mGZZT6-5cokjycrmSCva4FXFEzru42yjShCFWl6qAFi-XdpCsTk_ZUSPlkMJqr-hxL-lLXgETiAr586_Bz34U7l3T7MxIDyu2N10Vx7w4MVI3F8XiAeF1DGjtnRxV-i4jaDcTQO4GFbyqffTMyo4BgmplcWSlXoVIGeAKL_CE1rQElm_pfatKyk11p4UVyQk4VD1Kd-ye5y5S72SxPn09fK")}${scriptTitle}${__xT("IDVDxnCd08fEcS9p4ANCLqEdYfRIX_X-hfaaQJrYky7-AdehL3A5AKnGevt-FsL3BNzclbAI3G_i3jDyCO_-1UmRgsaOG9b8NExsJzUeWCbv_k9eobxsK9VZLu4amkYK0uOzR7TFlS1KK1lMPsdSrUI88fVQQhogg1S3MO7ruzOgfyw2VlKQ_LVE5KqcPQxBb833gvB7EezF7djB8PzceGEGGyrmJ_aPuo7eh0hm1wlNuqR91XYYbywQ6MVT78QLUCKGD4CfwdRRCT2jWndTQUZW4INDVXqyUy0DMT0Bp2J6MEoRVt5J4VNJeAOQakNE0K8tl3gKgEq9oeuqUsJ2kEtI5EUSGQKnFrb8QwhAAiqFmHD_XaKGUbmrrYVUwHMkKFzh6dHNkwan76yyhX2DPWLVhaGIrR0HDEtvl3j9m0Bh4C3zSx-0UHc60KEO-sT1aoPleNnHrom7g-bjdmqhVi_m6_h6ZJVBdnGNI0YrFGeVfZJg2v0eNpTFzKXiu-_6HCH0pl8slg81XdReuQekSMNWGO5GFEm8cX3V5NPxrlRNrEdOFz1SOjpWedPaR-oJGciQpIJ0z-x1wjWWZgKy-ksxrEV0Z7KxFeelU47upq6LG-OrI1Vzn9iPt55wwqrgtvJ01oFps2JGVjIMjW6QRVntXqX5T9Kiku65fTXm4M7Sos-n19zSL-7V4dZT2ktIKo9AfUaTCPPuhRmSTq82wEFyG5BLiJ6pfBIepG6cT02mDZGT81iMIY5MNQtcqBxVbq9b2TXT3OzcR6kMQPjcI4WpAnQwTIEe2VLwJNGfj8LtvnJiBK5SMZOXpLWrxrPNvpdasxEjma-79q5hbdPsEaybGHc7DnVeNiZoQEhItwDPi2dRVmnAbIISYxNVQZIyes8qZGqiTiJ7pyIQhWeexRjghtQFZnQwQ4Nx7zeu114o9wsffNWZatwq95F0VOqhMG3Vprql7_lV2_6qcT-DAQL3y9rmSHqg4KJDlQGw8uVPxSY13HGNukKP5eQm8Ta-yuoe99A4-XmA4u75HQzh_ndrOxjD2JVAqmiyFIg6DZbCqhkq6mIY_Aa2ByHJraPUy4Rn2P5TZOgGNZqiCtRcynIU_Kj_fypYab6q7WbDdcNtUk1eQwXkm4iVTE_VvBv_CmhO8lUX32K6_mbSm4HEo8HEu0pp_pdtg0cQe4BpN9f4gOXGwW4ggr02eMyYla_F5IBttsPgjbMPwYFqQ2pZSdd-_PX1qR6bPbpLT7vasGXJVnv7TJUqMaidavnwrAj-VAj3uu0JUCqvDif4QilmHgv3-wk6cL_h4vcjRU9EfNjW36784Y9uEOgL2FSaEI_4CFfViLyAZprofBZD6mgrUPFes_32CUppoFUk7LkxBudBmKIrfAjoK8Y6Rnb7xr26BXctWkjC1p0bQoZW7RfVwsUrYV4-FjAnIRgGnKSWI8KDCcP0cBJ8ZXIPkgPo9RwUiC9w2JJOtALSytqR3VrUxzRt03KvqL3AKVd1Gjd5fQKFzFZccaJbI9lrfAlK9yheV2zQFT_WdMYhl4SMKZt2eTlYCHmsu9q8jDwBUjnu7Z6fX1VIKaEi9Pb6fXmLeGn4JMhHBhmatMDOqshhGqZ2dHT7jZWOdhbZiJSPzK0wHk4gyflHoQ4uiZny0ampQhtslE3cnIFtESIg4neaUdzFF-lKQ9-SfZLY1fbWnJ0i6kwB1_Ka6oQuO7qgHGWWTtCKuRHe2evJswADFdxgUuKYIzTIJxttuY7U7bihzdMYfVYeRG51Y1x_Ae5dct4nqoJnbLj5mz1FjEKvFzyoEkF2to0_mdb72YFHkIbZIJIyE5iC7COWVmlITF-dMw1wEuv9WdJUqQuqQ3mjwM-VGuYl5koK-8dwAX-CPeqBGoEN1SyC9lH7BF15SzARUg6_xoEWdANHzL3VyL_zqq_c_PPQqbcGAf2RQGzQUcFKBZrA_B5FfLQUh38VGOuvShU4FcmAfx8gS9sRisPOzIQJJ96A-QdEMmyPL_9nvx9pKTidGNMWFoyrRse0yq31wI8t6iYJw_qoF4rrnhn4yKSuEE5aZRkedZdppyNsXgueYkNxEn3KSjYSJGIZaWTdp9Bh4OLCwd5AkWjmiB6ZeyC9_-8rvwBQTrzqdPOsOHKu6fF09Nd6nHvhDT-6cHakFL4a8d-oLD9ZuIGkzXHV9RR8xoiy-i39MXwKcVcBlczluGrQvdPGlmZpoWbHxznoXOm9jkP-voabgVJC59Fpc71KmV_mJHSlx6Bc3YeCS1vFfBdKBAb_T3af5xoaibuFaXu9u-2n6k-ah6zDZ4CbEV-vRz6VDvk9D_OHmdyYe0quWCFmTTKRgwwdQMNdU9QhaJ29H8RM0Pc504M5eabehWlEiu-mhMGS6KiqmQxbnYde4r7g_Q8dL_VGsLtA98Is3FivSixJc0m7eAGpj3clbdCoXP4EpsQzvHhN5Nlt57zyQ_n2xSter-vMWT0DcN8JQs5sO3iCtQx1wQOuFJtLpWTnIc2QO2xql5lqfCchhoNV0PgxTIGz4SADVoIVuoVe8SWKbCVHf1-ix2")}${promptRowsHtml}${__xT("z67Bz9M9g8TVsqR6nqyStGG_w0Tt_KGBVB6NBRrNpDMkmG-pHrhi3JKzY2mKajRo_MzBoLBzKPets8v2zk9G8s0iWfr8-eTWeeRje7hO0wmPWw6Mb84p87TNMyFe7XbOfp4V9kvn42mPyQWHyHC_5Xk2WsmsDqvNxBdvtpWjWBfMljHRMlBuqc7LwnDMYsTOSlpYoTHrJh2KVKKeaHjhCzujq3c0D83I7qJ1xKZbK16958oYh_rP-XOOKLtI3vY0GEfMTCtLZlCUkgS5bCN6EF8Vre90uzL3QXHTg82v95muRZ8n6F4HCYd9vAsCM4hzMSQLF-UoXCPlqHgXlculEcwJFSanHOUTmi1VHUMn6hupVNVV4V7yxPwH-HP_g414uH6kshObVwu96-1a5ktcIjIb8Dwiw4JnS9hbH-niqFwtXVGQxx2wuuWjfWtbzWzS8RTkwaAFNt9eeoaMj4yZZuIDhpoc11B33JbxV7T14_keLAY6-C6UP9NPFkV1cD5PuUGKLb0gMPhgI392y_1iyc-UV8FLudB598ojGbvcBIAYN-qYl9T-GMCsOY3TwYRapPIMUE2t1UnXtHbulMU_FOZDzD1eIbrJKwSCUBEYj6OuepAq95xmyut-yentogXu91rmR937aWHPTtR6h1fEjO5Box67WsZ51ZDob034K3_TEqJLYgPTCLuUjr8J236e4UD8_Qtr0zmkj9YCbd04QWbDPpUqOyDwwWkr8qn55tgDcwXKqMVeT2D1d2NXsM5AatM6OoAbDcASN0ry0G44or_yVUsOfrm3Fo4OQMr8lEOV2GtjI0hv2dbcESjTRrV6RKajXODzRrTcwmvTjEQWXuckqWspRF0GFGj1jKJRWqnvP-ydC3nPI2CVYW4uAV-3LDaSj0BNcpUNiPYNOFxsIovzPQ3XhBYMr9MD22ZkBg3kZoCECHwgCpUTp0dqL826o-2DVB-ucZBqJJJMJi6yFiIV-06Imm8ElcjOxtFHBjs_TXBY7c4_2krS_POMr23aC7M32dwVn_kj6kYq0fUkvSq5xPmNi95mD0w2fnAmnP27kg1OdmaMovwFYOmT3yvy7V6_2GyaVpkD2Tv7d7jw9bhTxu3kaoXzPlWExIfVgEQRfY3P2cHHIzZ7CLhltOVuSUs1kylWnkQ_iZkmzAoEaI2uWs5FLK2_Hh-izNrAzxf4K2IVkcRGoCavqhWngLEAIuS5RuwGtYob2xezuNE6qFMM5_38MhRjABORn3ErNP7C3HyXuJcZgrbaX0H0MlMEPzweB6GDDqQ6uZ7P8JECtruF1iLs9FYs5HXfBWcSUL1g8yNGHSowAhjLoFSNr1tEeCZ0e096qaOYBJhjAd-f2gliDLDgPrQh5_9nTIiE49BFgUkusFKHnF2SBHfzLxtZrNEtSKVxYYd4mUBAmTAb5B0T7S_M7y48-OSc6bfJUgAg03UOA9W5-W5FMvrrPyxZtezN_VDKMI7n7l9D9shxlPiI3qH1sl8mm6WjwPWDt4J0PgEdhPlDjl0Qag6zogLRMNjeCHl_9E8LG6l3K2ieRLvt4LStwAleYX3rD-Cjj8x335murbfiNCDIl_zirR3BMAhVzaNBVppqhvmWCxHufPNOWP_Li5uQuSyj_9eVJoOp5dVB8i0vZS-ARj5jtKPm0StpEWfdVTI5z2P2nnvBShFYM-DF033gs0sKNLQy5t6Fzi_2nhaUGpPggE-JtgziulCpbNtVaTdQ3N4GSzdH-vZ1IdedTXxkMhSGtr1LddVkcx-bNB72rYDUL0Rvr8Eum_-EGQ-iOrSW9l20cYYQPUFKSYaTOEyTp0EaZlBl9yLgoSZSlcix1BKc9w2mzegonUQvlolx4eAZY-rAtR_v_Xi2ji1g9UNLZKRRNe0Zxu99mJll_tTfZDQK5Xhu8RvRlAw0QagABKEzbCjCKDCD0VKqKpSG6jOyhj-jzFm5ghf3ZMGeGIaeTHQJXYKLeHxhHQ0tWpHmYMzkiNyBHT3s0uglJISU43vHRGOtU3MGJ9Z8I49OZCpb3PlVCmzmWyQPq5-uxPc-ZjSGe_RdqcyErAJzsdcpdS3iLRsNMmFPDy7ajxj2KpaFM-3PuOneK_AlVE2uOpggNSQaQXzBJceo9AHobKssOYCWZhOuuXLAysMf1k-QUHVC0EIXoDLx4NjzJEPikpxRWmfUjC8-ci4galpEoNgMVBWbQvTHIMYdnw9UZ-ngf1EWuSUaPa8lov366SsN10V7t5P5hT9PPPFTW6X9aI5k8xtqpLipfqJDstRwcR16pLDwRYlg1JK0BXk_2Ks2SV4s1ZSmCqZu3VyoVrU_pCR4YMNl565FVl3L8EiR6D2MMdo8zIVkppk4WZkOD6MopGs8sFSW-OfKqcUsR-p5sboosw0T84joXgQRZoNnRZPbDJTK8vzmQowD9oghGiFMUrVKWEmSLBPIlivGJTXQq6n2eNeNy2lgRF5wujXt25Eeqk4z1zt_2yvjRxBwcEhTKVp1IeAG9YAFSsufNuaey_sRuKR8jTBYP_880cTBJXIXJh6llDj6IiuwLr8kOoDnNat0o69EQyIhLxTdx8xLplj4nDZL6sR1Rew7D-wcWQfQ4nAQga3AHFU83XCkUGqyu8Q0sJ7f2ThWcAC0O7YgDwgbjPLKh3VVQnf7ZAQlebxFImFmFSSV5Eu6fnLlO2TLU7NuJTqXAmwZvjIs98Zah5bQozUJSvJm6fiGI_hGdn6G3SZgPaZJc7j7zwYjURy6KSa-Wr36pxi6bu1xnmhaE6sdF32R4s3EU9yQTvFIRWhjXuCjgtxsIDgvRwTdJDYVAc0RqNHSQuU7xqTRe2A9rFmTQOQE8mckj55L0QwzQet_rJkmYj7iUabvcJ9UhL30PPLVUfSf1V42bp3Jp8sY5OAfTF6SsUgOJcjAxCnvvSa4jqCq7l1z4tcpH4FJ7e9oVF6gkFFwykmquD1ocZZGN0EthIp1mtLEebTeHSRmjZlKIKiWH7vBUy4fliVQAGA9CEoDP14EKwmwwDQQgHEC2ktBoA2mxbUKpUckavQUrKISh2Xx1ygcnSr2ph8gsHSPdmcHI0WT7NVP5xeleJY1hZcxU4hAcywb7Gu1hlLd6o3LCGrQZGOIYLNKcbRMN2SwqgpItK1r9_31Y6IS0Dqf5UXMb9TLCh2_uhEMr4nXUOMptSv3EHOk9v7PD-FXWTp4QUG2057xFZmFH56fp8xa9vmO3xd5dnxhgIybLZ1xcsAJPW_2Ss6wL_Vekt3ck1Dpe53ry8I75FLL8nNMrhGF2ZWY5RI4cXIHn7Mb2XxXSS_Q7A0ttTg-Rf2lM4ykFUswXVbP54tqhxSYPaxL95KeUXMReDenx6fbwdyaa2_8p-s-WMorc8yQfsxkcJVWYD3-IiNy56PuItnwD-URsXzBNFkCywr2ng74tcfJutdn3UhidWFh3YmMyULTyBkmB0LPg7nTFe7SyvZHaVisUnd9IpFAUhkNq-BdbhAUXIxG4fIGuuyUYrHNEQHFJppiSNLhAeqeXTWw_At2bs4qzO9u7w70PvARKYEmqm9uN3m6xX23YqPof_u6YmRD9wXxbUFMPXc_7lZUheSALS_ovcpWISLQFmiokp0FFxMJPT4HjpVB-94lOgbxgAoT63BrCro1aw6brXRkWjBko_Oi_4AUyR477HK6BZsxNjnBU20PJqB-mP_LUrBeR1AsUFV3cSKcFo4eGxBYkBYecBnXkzk2_Pxo_DGnnGVwZmIcIU2OJvx2UaTBYvJ0JY6B3dGYzgSVE1uDtMoMWo9vt0N60_WiKVrtSomCpOpS9ySRTP8jnHlX5XTJrRr94AUCNbHhx6luNMRAyPnTUvmQFXCIVn3huds_l8N4SaKSNiyWT0tSnVUvPC19bADcAsw2Nc_rJmT6Bld3597_0Vlg0hHPQYC99VcSnSoNC1xIgksZvb5MZNObWa7KFSQXgDSzcsfT3LCYNPvDLt5Vue758T5T5TUarGEgxOL0UnwT6Qbz3D-KKtoKgzwcCQ-rJDbyw2f5ykG_8IpLLuGWmkSRioNh0coDvUD0R1xm-JKtuAdkgAWdfKdgDATBCWGjTOOVzKI9FH4ygh9MQpc8kRdOpX9SxAcnHnHo7ewyaNwM7HodSoLjv3CVwcWZFJE7Anndq_p44t51GrMV_AAHbE3QTTd6P1Omu6u_CHsJ5vMBNQ9E5SCEiOcVD1ANl0-rD0kNDP6zMs0nHGptl3ISocJsvBOs2NT63glU4z-GEBYZQuN8ioaDjbFQ6d5WVnpasVYfpIWFmUP2CSX7qPpM0mPZ6PdrRoEkfX2Qnek5hEjx6_ntEyeq3cnVWoV4_IYuFcYQQNNW172qVDHaxS9eXh3IQZd4kldOq1UxHP1wX7GN_KjQ79S4dC0R-epLfgBqrrgr5CXu-0GjsbxqWY0r6TSzbQnBAgOeyNRNwEUM7ikzQroC1d4K5Vas7lmbtl3B7r7xcOAgA4k9erkLgr-cPsom7EZdjBR743rngGKqbZozO25krwnF1oy1mbd_Pp-qtfHfJe2cdbGsG4Jg6gsrEdfhOBnFHCEs32O-51q6UmSPzthUTMtrV8B1g9RhO2dCdgNZwBactR1Z0rrVjIdgN5nsw4zFfwKg4raXWhzSHnmOeOdqXJKOZYA1dMhUqKKimpdUjkjHcAFvcLQqMWtd4c-fyBKMlWVrYTpIGhW05HLR2H0l26piAsxD2eFrC65ZwCd156rCeCA2onrLF70KivlTbu8y-lRT0PD_WFxW_Qa1nL8See21xuXnImCxcqpFSzFVlE4ARyIvuD46l1_2zsNkjZRIlyH9Hf00-1xPbab-NY9Qolvj7attwpp_IDCXbtyEUwWN0d0cN4OtEvBIMSQEdZwIjKo5jXqP86muw-1y4BhWFiECWZkTGlk4_zeViEVWjUQG1GDIO2B82WC_2i4zSUk_OvZltrONmUN7l-SAdPuTsdzR6GqzyOF0x4n3RO3hciEq-29NLsX-FZNCgRN36HwHc5HXXYFoGzCCoqYw5XHAl1w5bq69szVgBM3l9EE9BHS_H3jrFmKHhU7MsXaXufyoxx3q7FEwnNxvupaAYbWNBCmpcbA6wVAv7OUME0xcnuSQkfLWoRvrLqgn-LRWVBedXbgfIF3jgWbsnSYUU7BTxfOn6Bg0yZ3TVl737dYpDUYIzelxNG0BqUdFTRk7qh_KIneiUbwZL5YVhzMAIxXe_v4JEiF8bbPrOAZ1yHJeNJFH1ulw468co1RunRILD9Mz0YjZJEyCve3QwEzvNj6-fX2GvteKkamDR1SV6e_8DBkFTSdM0xXIsyKdLfJyeP5k2pDw16byfXkggf1VrGeuo73whlZ8ByqotWRwRIgUHPzAAAVmJG1HdCUu6gzv_RaPS8uc2LEe3U12iBd6yX9rXtT335YaUGZtSvOUYUpstjO1Cl-qrnVULZnsf595NkGuTXiHS3eFwXwwYLqBoQpXYXp4OR9SYf1yTOIC-smEWB5Im4RxhLlydVpMXDj_MDPDihkWRzKTYuIzt3z7p_q-ko16FhpuLBq9IvXrnxN8oij4DanOPmE5mTfdSNwuoTLv09ydhfkmy6CliXSEQv-0qxzgVXsaUptyPPQ482ABHlMUQB02DEp6fAMJL0d1R9dTfyBLKdpr0Ia5endr2Tq6mBy-n5cqdUfIj6PlbIkziYMd5ReqHmeH_EcztHhnkpNhktlumN4ryZowzHqDB-Iy_k0AzlaHq-MvSq_9CssDDbhVTE6WSU4LeJh6V6RwH8o80iCLsRaH87CmRcV4fEoK1ixWQIiv3nbqkr57KIB_Ec-XyITr8R14aLwS_uVtE4lausJ6vQQvHwUS4Ol_075Q8WiEAaLEXwBBy-KSwPefC2HGuZ1esQSVJkOigad-h01As7VnscCf-_EA09KjThNBpUVmL6SZ8zPPdv_sw3bxqwqDuIcwLfIwUtVFlp2CeBoV4HRC6Gq8xvB2Fn8zjJGX7cW4dq6SOoiC7amBQ_HBgULaMuEBAEEs36a1j4IUkGuXnjSGxfWQGGukK7jYsxXGBJ4iZETcuUHRriektuWpF3aRQ5c702_QFJCvcrcXDO7zPGWINrwSWyR_fMBer9bs683zViAo_XBTKiJybkQcgm_hpmtCAgdEMOWWDMqkPj1eq_KI6GB8nSbeLlNdMTV6lOjTlI5samg1leDz_CT-KtrZSLvNUMvtsee1tiDxQw9sKUIdpcP7awTDVn9yAxs3OyA47Uh-RAb-IDWGbGRQ4qONRVXRKyBX5UK8Z4orzzI7qKpeeqOSKpeTSEZr_qK8QXD2brfubFZTJA0tj68Cl2JL-DW94p6EJfGm2B2peh4nDrpL0MyvTMNzhG4ztXoLUn8FjorldyL2medikQDe2A23EwR560DHd7mFGMcj2ofp8xnDwSUSGMjvpKZRNcvu22UOTEctKZlfh53WYR_-c8iMDqWS5U-Sn9efYv7gF3qc0k_YDwjL0P53XwFlooR3LQ7mCsLh1FfzRgc2kgDZzrKU9Z4hHVCYLs2LndLYe92B-yaAg0rQIC-IiCKDT35XVnd8PSj7BAYDUtTW1rwKgSWA1tfbupxPJh2mo9pYUu37bqW8IzXtG4sIiP4YbgEHk2ErEmichP-J5emSoI69kt4Q0IVl9GVKcTWvo8GhjQxHEgX577xsxXrFkAMLcJ632erUkEqIXgo2Py8pZV-HAz5918YwYZUC8wDS3sFd")}`;
        $container.append(modalHtml);
        const $modal = $(`#${modalId}`);
        let handleEsc = null;
        const closeModal = () => {
            if (handleEsc)
                $(document).off('keydown', handleEsc);
            $modal.remove();
        };
        handleEsc = (e) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                closeModal();
            }
        };
        $(document).on('keydown', handleEsc);
        $modal.on('click', (e) => {
            if (e.target.id === modalId)
                closeModal();
        });
        $modal.find('.close-modal').on('click', closeModal);
        $modal.find('#zero-prompt-search-input').on('input', function () {
            const q = $(this).val().trim().toLowerCase();
            $modal.find('.zero-prompt-item-row').each(function () {
                const text = $(this).text().toLowerCase();
                $(this).toggle(text.includes(q));
            });
        });
        $modal.find('#zero-prompt-select-all').on('click', function () {
            $modal.find('.zero-prompt-item-row:visible .zero-prompt-bind-cb').prop('checked', true);
        });
        $modal.find('#zero-prompt-select-invert').on('click', function () {
            $modal.find('.zero-prompt-item-row:visible .zero-prompt-bind-cb').each(function () {
                $(this).prop('checked', !$(this).is(':checked'));
            });
        });
        $modal.find('#zero-prompt-select-range').on('click', function () {
            const $checked = $modal.find('.zero-prompt-bind-cb:checked');
            if ($checked.length < 2) {
                toastr.info(__xT("_rCHeQnM1w27pMqjrV4NjJTGjqsj_2"));
                return;
            }
            const indexes = $checked.map(function () { return parseInt($(this).data('index')); }).get();
            const start = Math.min(...indexes);
            const end = Math.max(...indexes);
            for (let i = start; i <= end; i++) {
                $modal.find(`.zero-prompt-bind-cb[data-index="${i}"]`).prop('checked', true);
            }
        });
        $modal.find('#save-prompt-binding-btn').on('click', async () => {
            const checkedPromptIds = new Set();
            $modal.find('.zero-prompt-bind-cb:checked').each(function () {
                checkedPromptIds.add($(this).val());
            });
            presetObj.prompts.forEach(p => {
                if (!Array.isArray(p.bound_regex_ids))
                    p.bound_regex_ids = [];
                const has = p.bound_regex_ids.includes(scriptId);
                const shouldHave = checkedPromptIds.has(p.identifier);
                if (shouldHave && !has) {
                    p.bound_regex_ids.push(scriptId);
                }
                else if (!shouldHave && has) {
                    p.bound_regex_ids = p.bound_regex_ids.filter(id => id !== scriptId);
                }
            });
            const isActive = pm.getSelectedPresetName() === presetName;
            await savePresetWithoutRegexToast(pm, presetName, presetObj, { skipUpdate: !isActive });
            await syncBoundRegexOnPromptToggle(null, presetName);
            toastr.success(`${__xT("uI3rawc7ctjqIJ_hnZ2")}${checkedPromptIds.size}${__xT("VoVlK-HyF9x")}`);
            closeModal();
            if (typeof onSavedCallback === 'function')
                onSavedCallback(Array.from(checkedPromptIds));
        });
    }
    catch (e) {
        console.error('[Zero] showBindPromptToRegexModal error:', e);
        toastr.error(__xT("Lu2YzJ_z34USa4o6wIIGlz"));
    }
}
export async function showStandaloneRegexManagerModal(nameA, nameB, onMigratedCallback) {
    if (!nameA)
        return;
    try {
        const pm = SillyTavern.getContext().getPresetManager('openai');
        const presetObjA = pm.getCompletionPresetByName(nameA);
        const presetObjB = nameB ? pm.getCompletionPresetByName(nameB) : null;
        if (!presetObjA) {
            toastr.error(`${__xT("08sn1mrDO8L2n0ronZ2")}${nameA}`);
            return;
        }
        const modalId = 'zero-standalone-regex-modal';
        $(`#${modalId}`).remove();
        const regexesA = getPresetRegexScripts(presetObjA);
        const regexesB = presetObjB ? getPresetRegexScripts(presetObjB) : [];
        const renderRegexRows = (regexList, presetName, otherPresetName) => {
            if (regexList.length === 0) {
                return __xT("3u9lyENtpjv-Y4_2Hm_DT9jL3fdE5X8h1EDlOTzBSJtcFisO224fECwIIOLUz8JQpd-cafGt6ovKHZgurKqYt2CZl6krnVSJ9sUICht2ODDO0Gf_hHey2NzztUBxXoPQZhKDezDcAP7E4KTApZSq6GSMpqenartCVHswJXbBr6vJNXkv7ODyPCAYi5Id9WgVFZcZQ37k75M6zoLkG53CwG2HKYkLRS3TWeXSg027QwjzqDc19pPICDpif4mAp0");
            }
            return regexList.map((r, idx) => {
                const title = escapeHtml(r.scriptName || r.id || `${__xT("AzpjGplT")}${idx + 1}`);
                const isDis = r.disabled === true;
                const rId = String(r.id || r.scriptName);
                let migrateBtnHtml = '';
                if (otherPresetName) {
                    migrateBtnHtml = `
                        <button class="zero-standalone-migrate-btn interactable" data-id="${escapeHtml(rId)}" data-from="${escapeHtml(presetName)}" data-to="${escapeHtml(otherPresetName)}${__xT("EboHFVGWiCIlSd1hBtAovh0N3RIkykDPPfr")}${escapeHtml(otherPresetName)}${__xT("Bwa7oHMwFzEgfeX7-0_8uEOW_juRU3cd5ogM3zhmj0zkuSN9NLjawc799qKjsjLDs5nw-KrHz8IVNXOpuzj_KAY3DcqkgiKOcnQsDHB49C7NWu79gRX14pNQeNUkbCXyoB76smYa-JNW-wcurBj3p4DzSigd175MZp5H06lLbrwbH6arySPZNzrxAD0aZXz8zOzEjisctHk6W9Dshr-Ugz4Z0-rXcHRRTzJGHJJ_oqnTaNha8Ue8-pW1HZZSbStbKD71zfala1skS-4ObB9oMJpEiv4fT2p8XA4_qOyUG1nBP50KaA9SkI4vg3AHFWISDqCJxKBOl7C8NR997srYiGC2RnpPQupoi3QUSE7_hi6XTUtpAOdh0BOMwR494-gLW2MgYuuy5eybmZW4fPvnbgIQV2fPoIrGcP36rGeHnxrGNRrDmRKy7VUp8M79RO08h6qj8uXahHG0CGcQyBeUB_lZrXq6n2KFgAkgr_3R8ff1OG9li1c1MY3A9z6O7qBGp-YU0UkEBDZyaDqmQ4929v1-DKkrLTLe18rgBUdY-lxioGpJnIwxM1t-3X6c0Lhc4tdhGpTjNxJAx9sbjCuLAAJhOyYysYoJAft5F7lG94bjlaER9gSIlRtgduyHYIkEIuvaTuzVbBIjpn5M6PcbN_L7GzA0GVMsiAsKovVDuZveqSExzbs582sXVoYpqQUEDkQ42x2fU8DGa1iSfuSycngmSr-3djpeorpAFpPwU4YXpH67_A5_xWTq16sM6RR_LIPV-Jic57WDgFqFaF4MPUpfKcLEkGnkKaUtu5GTDt8Y3qTvjgZFAfZ1ZdndqdJIvNwiV9B81_UOGgRszOH3kw71AAlprABIWFV4eTmA1gOzYUq5tR9FYPCbciSBHkxXCWOjuLJRxwRI4nXI52VNWl0xw_YHCZfj6YTTEtjjPal6MaGtYlb")}`;
                }
                return `
                    <div style="
                        display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 10px;
                        background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); border-radius: 6px; margin-bottom: 4px; font-size: 12px;
                    ">
                        <div style="flex: 1; overflow: hidden; display: flex; align-items: center; gap: 6px;">
                            <span style="font-weight: 500; text-overflow: ellipsis; white-space: nowrap; overflow: hidden;">${title}</span>
                            ${isDis ? __xT("EGotLMoX1SfYBczRJObSS7swwD2LRZRN-yKcetRQEp9Yz9SZJ6JbmAGfuH4431LdvmYU8eT6UB8ZJbC_kko7t8uG_yWQYks9GfQvLx3_Ai4uGE3riKxklvVbQQKgDf7PLsDSAwZifNrlciKBrIN1iA5e1yIqz0w0ZaxVkE5l_Y1O86-Xc8jBhKeJLrmV7rU1zPRctJBtHyths2FnVQ_cg9iUKqZNo2BRoG9fzAtYrX8mrG4SueozvPjgeYrJXHSx6wpXLF68VTgSIEt-zkx3qW8p4Cqdc-eWR8siUlk54R2F2bZS4JGelaJC9LeNBUoCJYm3lbNvCCjGi9qi05FVF0") : ''}
                        </div>
                        ${migrateBtnHtml}
                    </div>
                `;
            }).join('');
        };
        const modalHtml = `
            <div id="${modalId}" style="
                position: fixed; top: 0; left: 0; right: 0; bottom: 0;
                background: rgba(0,0,0,0.6); backdrop-filter: blur(2px); z-index: 30005;
                display: flex; align-items: center; justify-content: center;
            ">
                <div class="zero-modal-card" style="
                    background: var(--zero-bg-color, var(--SmartThemeBlurTintColor-Original, #1e1e28)); color: var(--zero-text-color, var(--SmartThemeBodyColor, #e0e0e0)); border: 1px solid var(--zero-border-color, var(--SmartThemeBorderColor, #444)); border-radius: 12px;
                    width: ${nameB ? '680px' : '400px'}${__xT("F2135Ud05LHHNO-eYKDstmATvryqJZdJUdDv-wscX6fgwjsj7UZdtjQU6LuUdO3PMP8BxmYXrURTorZwNr_EFSZaGYWgmUgxi60SUDtx5RNU14OI0ti0fnk64GRVub9rHTkYbN9hT8rs89CZSYLpulHR1Y7SY2t9Yq6tCusOJYNBn_Xgpox2_uo7Ebbw7LpriDG6X02CUF7bow0IMRBPZW5tShF5aGehXXU1REyX6cOEY5-BWbwN5lQDStjt9fLYWcGXWEABqnM3Ji9pPZCzI1yBi50KaicyqJ2LgdiMUkRSqobgvGx9GxT2PlthP40UMThxvS8ecHDtZu00fqIsn_avnqwX3X1sZWhmsR36kbqJBrkFMtPaav4wCHP9Z0kwJP5g_n6XiY-mPaKcf7zXM_AzPQJsFlGMluo5srp4__Xt00VJviyU2YQi3KYTkMWN3_D3PybCRFJ6-_HfzWlmwhgc4wuilgtOJcZsxRcGvcVgRt46u601KDyZvFcLGDcOxpTWVMxjEzlNTQMFcn38GVjqNglg5NE_2y1WYwe-7gF_dBG4cvFZ6_MuC8Lzs8LYgGksf7ikZhhjxXjkgPpcyMbiYVaBFFwAfIUbyU7PtLTbs5_8SlLS73jsQFDujYi4cuc6c7KghPHk0k_GV-Ah3_rOGeO9-jYtkrVmjteUuHfpP-awwzxLHBcCL_-KRVQ-8NC-Fmm4eHExh002o5qqjTKHlyiXfAKqtd4nGW7yNCrb0PYYoOpdGZwvh99V3ZJJY7XGoKSHF8mtWUUod7jfbt5uIofjgtC0u86Jf32m8SaOkyR5Mme2vs_0fcsKxuGeTmRwgc_btLzzl7ZztSA4ibrADdBa4uNmZo6yiG2Y2JrnFXrkJM3GtJRGesCv5ScUTxkomekdz8gH-WVfSbKaWYCmaoWjow89DTlECx_qx9fOZtSc0ZfEIxmfFo7z12EA9924-QV7gAYr5quQgmkutrQkJ-mFs6bUh6pNk88uQmwDjdotpTQAVpSJSs_tCnomj1xq6ofQAJuHQJw2FQifTb8QLTZ4QtOpaoLXs_OI8pHYJYPcm9eBpP2Ai__0GJ1oR25xLTXADuu0bZDNalGLWNL6KcK4lxwIglbwPRyeSgus3d5J2n92pBFT1QHWmYLIVHC7bcAglx0LRWmSCw8FbkzNlomI7BihbM2j64NuN_74T-p04NEK5Onv1ibSBj9XDbdtnjwUJgoQmUSMllE3P3-8xyPDI4UrCyxiTbcAVhmCKihPCEGNCVQZFG0suL_X92VHxioGfdvxs-dvS3ezAK6LxrnmjA8f1W_X4s2KehARIZZlPFqdqnM1vVLDGudMe5LiCe4yI4iloAu-ieL-Ipn5p0NgFOxFS91-SsDGcE52Tjjyiwmxc-YU88c48iWzqVshHKvzUbyk2PlhBvflRY085XRicVAjISecUAt0XclhMgCOVQrrmIiK_he8aSnphuvJT3ZodbCl3tTWMs1Kt2tMuACMQvVELYblLL9gbsYr_5wxJjVTV-pJR93a3K6rQo3OyxUxpteR9PywKcanWU36Wtd8i_zfHtDMXYCtYiZwVdl77p57k0qDgWQzytPKaqaNlcfGKsxRtit_hajS__lGG7yFP_aQUzztH0TGnPMTuP2ODdo5MVCqTG93_D6fWo1uYJCdjy3XcexVKy24J8sBYUPLiYt7fOZCe90ZGJ0RTI0LC0dbN8r7Qypjp6H-zh4_SwXd92HhBUDZTMN53d4X8yawbn2LQLw9VsVHQI_pdPUnnB1PatS355D_bDY6qMD-9NFb6dJBCU3MxW_YNeODDbMOA5LqYypw9uDoH6I8uneGxwYpi-KVarI5QrEFRAeRIBxI9RClrC5RCXVnRbVwv8U6E96eths_ByRoAcm4BqKtLZWa17v-m4cuXg7foCEf9zIVx1ioVsxu8qfFXsJXOa6coFX-kPTlZDej9S3pwbhm2e2CjSirh6y9OdflFh9qiGdoWO8W03QeAwysyfwXjQrS4N120NOkBeUsVJtvoqX54y0siMYOxles_Y99xq0oO2JG1XlfibnaYmv5eF4f6vdNnzR5YPeQXMuumMVGg4ffyV8Hnty8YAbK1LDINhbbuPc1v-qQwYTu-4XnCjNTTwZCJ0jIjJh3nU5j8ztW-T5Wma2KP9Ku1mH5at0GJvMAlMmX9mjFR7m_pZRk4yuziJlHrr_CGuqAONcubM5pUUYg0aF2lz4NKICGUeea0QRmO4Bx94P37b-bRZNXU5pRkdQs0wFdp328tS4h6FmHGTjVlrFCXa8YdnNpvevAFbKOytPOZSDcjWNz5OvxaKDE8NqzhsinoI09KiMKjowXoTZr0aCiNHEj8d9WBl2Zx25q5g-LHe82F0KzFsg79qCXjlH9hBw7CAV6YtMJhpHZQ2Lu6d1sZoHo4Nry6ZWaC0dFo856Isig6u57rbMPOAHjDADKTtbil3LDQ386q3Hi31_w0A9n6Iyuj7gOPL2exO73LWtYFRg7Jjrr7CO42PdlB1lczNWgbzJftXtRFW2YemBMg-VJbyPHcV3NAx_GyfROUBdbYt6G_YQnpEXtP2cj_upM4UFdIN-QbMBYPYIERgfX0g_5Te13fU1LNLs5XuVcNk3YobRpljElt-sCEg-wIFYkRmBkUKX7v24EiZzbPWEP32oqDA3pBxaeY7vG7XZDT_s2KK24-qGjnzKsrFMjTsUvpmZ9ey2pdNny0mRgA4uNvY6GEmpOQUQz5GQHSu4m_TUIq4wVR8EmeFdcUoCtNNqfChT7isuD1tWU6nQg6-GLn9nk2337sAtmFnreU7lRuMo-sr1BkWRnCaefii0ozgWN8PYk-DbuSGI6qkPQXXU9CErHq59AyFjWuRcaYoiDwvoH5doCvGMo-BMBObencbf1qsllYMxo1xMBwCI4ZBdOuomyXiZicir0CxYiVzuVqOIfHTcdmyX-GDRrN7o4X96sZ4RwsYIUZYAVUmTTZQ27-tgujWXef8RwGj1K26yJo1mPcokEj3Ig8fseU6fCbKMyYrCSJlQMA7nRDOo8uNZYsHUL1sd_6hT8f6F0LnFnZ_AUzy9VzDEX5GJSTV2kj1g6CWlMx5dJ256L3Ezth22MtPrHeqrLlsjuPDC_4MK8J410DdXgDejWGsRWmqGI8XgHvjWKERKBoFhZ7Kd4yvFftT5oMuG8lqSCb5w5vkQ_Kk4u0jp92uGAtWUcLZL9azwYoxtX3xHQJ6_35XpRCESUm9aFpJQtG7YXJjdlkk8syj0rwi92guV1pbh4QpM9GwsV9wFDvbDVqHmiDDkuEGzfs86N3zQxlEEmTW1oYKjpASh22hVamFMRlt84jkudOUo3SSpRzHcBbCh0klX2FXUDgOfriVnnFxFwGPCF_eKZfJszigKTsC4yORbU8zWQCXdG6H1V1W83uhDhcwluS2dydcVNlZ6OkuYdpBIVB0iEayeBHLb1gijXEv4YYq4IMPWdf_WKQ6uKTwPNIbZVxsbU2FRNiHEsrkGaWL5DHwQhTTk8YFzS-1kXY2OWoGv96_R7Az0RheHvTFekt2-h3eX6wLpDKClXxFvacKxOqPX7qVBhbutcpfhAOyGt3H4cQU9KncJiBFSBEK")}${escapeHtml(nameA)} (${regexesA.length})
                            </div>
                            <div style="flex: 1; overflow-y: auto;">
                                ${renderRegexRows(regexesA, nameA, nameB)}
                            </div>
                        </div>

                        ${nameB ? `
                        <div style="width: 1px; background: var(--SmartThemeBorderColor); opacity: 0.5;"></div>
                        <div style="flex: 1; display: flex; flex-direction: column; min-width: 0;">
                            <div style="font-weight: bold; font-size: 13px; margin-bottom: 8px; color: var(--SmartThemeEmColor); display: flex; align-items: center; gap: 6px;">
                                <i class="fa-solid fa-file-code"></i> ${escapeHtml(nameB)} (${regexesB.length})
                            </div>
                            <div style="flex: 1; overflow-y: auto;">
                                ${renderRegexRows(regexesB, nameB, nameA)}
                            </div>
                        </div>
                        ` : ''}${__xT("IIZLsY93IxzvSvqi-kIpoAX7RF-NJdCnbtJsxoE92oXl8wNX0EFvfJffMubHOEcwDh1ElqqVA8NSlKF7cOsmsUSn1vOe7uw-dc_Qe2xi9UVyNKWnPUmRpz0dQa4hIlE7vVdUpIKg-7EEMu_gSvLGqUI5L0mXsVzJsGEj0B8HRSkKcBWPn-51_4DXko3JolSRLeSc7Bz2IqYnTn1shBO_ZTX3WMxfw3EDhXj-D-sL1fQ-0suUCQR2wCDjYp65XRkOVGvObNaiV_6mm6MOd5d0VKJ6bqpr5PIPPtZtqonnXXt5i6PKIiYv7HHIPM0nZokjOpOI8gs42AtJEDfbKyur2nZmj7pzSFdbHYWCBbRC7SMszYLR9J261kGeswJJf2oR0FNq7-FIxMkPt89Cum924GfovNUZf1z_cCgwvRIIk097VroXvGjBDXNIcIl5Lgh9Ovj8SbOPZwivuI0R-vWTMzhwupSf6U9yNlVHewmu5Cx4UeEDjso2QHjoshvtIeWz4hvoCHZurAhFQRh7nWBWUIhQHDqTGra1EGAukvQ3OfepPLEzS5Ye149cAYdrEUS8Z9jn4xVGM3rFt8NKyOYfZIk7bTxZJjiuJrWldcLkjkp0Xm4FloZGHgCFYs1ZckhDyaCqs5jiFEcgEzfr8VDEv9CWlfLoxevRWcSh4F9aUx24QoJG42dg9YJAcb3tB82Kx3A91u8RR1gvhvKuDlP65NqeATrukikfkbOnrAu4JtzqPv7AW5rfid9V9Goqtr3pj36n_wdNq46-0sgMKbGIceAZJvtfOY-TEKw_aVBadVC3iqTMjANnOvMI4uqxCve_6ZQ9ovhxBBT1nIS9GueIKVmmq-VaEJfHgAVsEl9H_ZWxS0G3TFcvPordMZKWM13HOKL4xNzbYt_eBe5eh72KnIFnUlbsQr65wZC0YvPlcA1dHPvIApkQNW8wOBue-wO72RKlvlrSXbh0eunKH9KVch9dczFNhesNsPQpTkIsGK6u_8LXCMcXZq6fnAHR49REIgzk3TcHWZ4jMBjaK-w4KyOFpaHQ1ziV6fkxjm92KQK3M9aPch8UwTnXIJf_QSaozdaI8xFiAUBLL1L8oDv1YRlE-0rjKAV4UIv0Ee5GMWeTL5Fk8AJM0ort1oJizjGVTDJydvPtrDHFyHsu5ODAkzX07of5davTEXS5mGTjT4vfZ9_ZlP5a0kUgGLRnAWDiJIa3_FWIvCtn_9viTdiEYLJJoqOBhdPuUFev--xpQ0ankSYZNwtgPN33vXruj1OyVdf-W3c3-GZqSg6QjFcVXv7TpM3vZ7qhkZv_VETcKZTdHd8CAcZjY2XErGE6Ol09h80BDava")}`;
        $(overlayParent()).append(modalHtml);
        const $modal = $(`#${modalId}`);
        $modal.on('click', (e) => {
            if (e.target.id === modalId)
                $modal.remove();
        });
        $modal.find('.close-modal').on('click', () => $modal.remove());
        $modal.find('.zero-standalone-migrate-btn').on('click', async function () {
            const scriptId = String($(this).data('id'));
            const fromName = String($(this).data('from'));
            const toName = String($(this).data('to'));
            const fromObj = pm.getCompletionPresetByName(fromName);
            const toObj = pm.getCompletionPresetByName(toName);
            if (!fromObj || !toObj)
                return;
            try {
                const count = migrateBoundRegexes(fromObj, toObj, [scriptId]);
                if (count > 0) {
                    const isActive = pm.getSelectedPresetName() === toName;
                    await savePresetWithoutRegexToast(pm, toName, toObj, { skipUpdate: !isActive });
                    toastr.success(`${__xT("8gFI5l5vqMB_OfchHtAMvhXxnkkvykDPNqr")}${toName}${__xT("ar3")}`);
                    $modal.remove();
                    if (typeof onMigratedCallback === 'function')
                        onMigratedCallback();
                }
                else {
                    toastr.info(`${__xT("a13")}${toName}${__xT("WeBuA44e-wmr62wYH5km20")}`);
                }
            }
            catch (err) {
                console.error('[Zero] Standalone regex migration failed:', err);
                toastr.error(__xT("0azz2jPPlLldzftG"));
            }
        });
    }
    catch (e) {
        console.error('[Zero] showStandaloneRegexManagerModal failed:', e);
    }
}
const _debouncedRegexSave = debounce(async (pm, targetPresetName, presetObj, isActive) => {
    try {
        await savePresetWithoutRegexToast(pm, targetPresetName, presetObj, { skipUpdate: !isActive });
    }
    catch (e) {
        console.warn('[Zero] Debounced regex save failed:', e);
    }
}, 150);
export async function syncBoundRegexOnPromptToggle(toggledItems = null, presetName = '') {
    try {
        const { UiStateManager } = await import("../qr-snapshot/state.js?v=1.1.20");
        const state = UiStateManager.get();
        if (state.autoToggleBoundRegex === false)
            return;
        const pm = SillyTavern.getContext().getPresetManager('openai');
        if (!pm)
            return;
        const targetPresetName = presetName || pm.getSelectedPresetName();
        if (!targetPresetName)
            return;
        const presetObj = pm.getCompletionPresetByName(targetPresetName);
        if (!presetObj || !Array.isArray(presetObj.prompts))
            return;
        const regexScripts = getPresetRegexScripts(presetObj);
        if (!Array.isArray(regexScripts) || regexScripts.length === 0)
            return;
        const isActivePreset = pm.getSelectedPresetName() === targetPresetName;
        const togglesMap = new Map();
        if (toggledItems instanceof Map) {
            toggledItems.forEach((enabled, id) => {
                if (id !== undefined && id !== null) {
                    togglesMap.set(String(id), !!enabled);
                }
            });
        }
        else if (Array.isArray(toggledItems)) {
            toggledItems.forEach(item => {
                if (item && item.identifier !== undefined && item.identifier !== null) {
                    togglesMap.set(String(item.identifier), !!item.enabled);
                }
                if (item && item.name !== undefined && item.name !== null) {
                    togglesMap.set(String(item.name), !!item.enabled);
                }
            });
        }
        else if (toggledItems && typeof toggledItems === 'object') {
            Object.entries(toggledItems).forEach(([id, enabled]) => {
                if (id !== undefined && id !== null) {
                    togglesMap.set(String(id), !!enabled);
                }
            });
        }
        const activePromptOrderMap = new Map();
        if (isActivePreset && pm.activeCharacter) {
            try {
                const promptOrder = pm.getPromptOrderForCharacter(pm.activeCharacter);
                if (Array.isArray(promptOrder)) {
                    promptOrder.forEach(o => {
                        if (o && o.identifier !== undefined && o.identifier !== null) {
                            activePromptOrderMap.set(String(o.identifier), o.enabled !== false);
                        }
                        if (o && o.name !== undefined && o.name !== null) {
                            activePromptOrderMap.set(String(o.name), o.enabled !== false);
                        }
                    });
                }
            }
            catch (e) {
                console.warn('[Zero] Failed to get prompt order for active character:', e);
            }
        }
        const promptEnabledMap = new Map();
        presetObj.prompts.forEach(p => {
            if (!p)
                return;
            const idStr = p.identifier !== undefined && p.identifier !== null ? String(p.identifier) : '';
            const nameStr = p.name ? String(p.name) : '';
            let isEnabled = null;
            if (idStr && togglesMap.has(idStr)) {
                isEnabled = togglesMap.get(idStr);
            }
            else if (nameStr && togglesMap.has(nameStr)) {
                isEnabled = togglesMap.get(nameStr);
            }
            else if (idStr && activePromptOrderMap.has(idStr)) {
                isEnabled = activePromptOrderMap.get(idStr);
            }
            else if (nameStr && activePromptOrderMap.has(nameStr)) {
                isEnabled = activePromptOrderMap.get(nameStr);
            }
            else {
                isEnabled = p.enabled !== false;
            }
            if (idStr)
                promptEnabledMap.set(idStr, isEnabled);
            if (nameStr)
                promptEnabledMap.set(nameStr, isEnabled);
        });
        const regexToPromptsMap = new Map();
        presetObj.prompts.forEach(p => {
            if (Array.isArray(p.bound_regex_ids) && p.bound_regex_ids.length > 0) {
                p.bound_regex_ids.forEach(rId => {
                    const rIdStr = String(rId).trim();
                    if (!rIdStr)
                        return;
                    if (!regexToPromptsMap.has(rIdStr)) {
                        regexToPromptsMap.set(rIdStr, []);
                    }
                    regexToPromptsMap.get(rIdStr).push(p);
                });
            }
        });
        let regexChanged = false;
        regexScripts.forEach(script => {
            if (!script)
                return;
            const idKey = script.id !== undefined && script.id !== null ? String(script.id).trim() : '';
            const nameKey = script.scriptName ? String(script.scriptName).trim() : '';
            const boundPromptsSet = new Set();
            if (idKey && regexToPromptsMap.has(idKey)) {
                regexToPromptsMap.get(idKey).forEach(p => boundPromptsSet.add(p));
            }
            if (nameKey && regexToPromptsMap.has(nameKey)) {
                regexToPromptsMap.get(nameKey).forEach(p => boundPromptsSet.add(p));
            }
            const boundPrompts = Array.from(boundPromptsSet);
            if (boundPrompts.length === 0)
                return;
            const hasAnyEnabledBoundPrompt = boundPrompts.some(p => {
                const idStr = p.identifier !== undefined && p.identifier !== null ? String(p.identifier) : '';
                const nameStr = p.name ? String(p.name) : '';
                return (idStr && promptEnabledMap.get(idStr) === true) || (nameStr && promptEnabledMap.get(nameStr) === true);
            });
            const shouldBeDisabled = !hasAnyEnabledBoundPrompt;
            if (script.disabled !== shouldBeDisabled) {
                script.disabled = shouldBeDisabled;
                regexChanged = true;
            }
        });
        if (regexChanged) {
            const isActive = pm.getSelectedPresetName() === targetPresetName;
            if ($('#zero-tab-regex').is(':visible:not(.zero-tab-inactive)')) {
                import("./regex-tab.js?v=1.1.20").then(m => m.renderRegexList());
            }
            _debouncedRegexSave(pm, targetPresetName, presetObj, isActive);
        }
    }
    catch (e) {
        console.error('[Zero] syncBoundRegexOnPromptToggle failed:', e);
    }
}
export async function showInjectVariableModal(promptOrName, presetName = '', onSaveCallback = null) {
    let prompt = typeof promptOrName === 'object' ? promptOrName : null;
    let pm = null;
    try {
        pm = SillyTavern.getContext().getPresetManager('openai');
    }
    catch (e) { }
    if (!pm) {
        toastr.error(__xT("ONp_n_XripXV03EDbmW8g0"));
        return;
    }
    if (!presetName) {
        presetName = pm.getSelectedPresetName() || '';
    }
    const presetObj = pm.getCompletionPresetByName(presetName);
    if (!presetObj) {
        toastr.error(`${__xT("yTOTr6CzjXXyhY3s")}${presetName}${__xT("ar3")}`);
        return;
    }
    if (!prompt && typeof promptOrName === 'string') {
        prompt = presetObj.prompts.find(p => p.identifier === promptOrName || p.name === promptOrName);
    }
    if (!prompt) {
        toastr.error(__xT("ryNDLUN05C6odqTZfmjnIsJGpYn1L8VhdD_ED-dMIJj"));
        return;
    }
    const rawName = prompt.name || prompt.identifier || 'var_1';
    let defaultVar = rawName.trim()
        .replace(/\s+/g, '_')
        .replace(/[^\w\u4e00-\u9fa5_-]/g, '')
        .toLowerCase();
    if (!defaultVar)
        defaultVar = 'var_1';
    const modalId = 'zero-inject-var-modal';
    $(`#${modalId}`).remove();
    const originalContent = prompt.content || '';
    const modalHtml = `
        <div id="${modalId}${__xT("SCYLtzWwgdDBmchJ8_0Bn9b431v-M_5kZn9fiuntvmGewcTdWbBGf2ol0gfZZTSQzZv9uLp4wrI8EcvKIZW-jrZEzb3jDQxV4SGwPsnZcX3X-UilL6yfASzmtc0r_uhcpOUSKseYyI9rYWLPnnvzGVeukh6tsU-kNkS8LE1_drWeDKR8VY9R8fSsgZ5XqlxJXDi9Iwl8xg4prRLtHYb7wv9qV2-zwqM_TKXyfDUfyPU4hXuLlFZBNAlM_TZpcKQfOikRmYV0AYYtIvYtoWvNzldTD4X6f11aNrO89BN8GtMV4GgzjXM2z-_3Cwsz8KmuF-c1iqEeTZ-SJwzRqicGF834DTaXcpEtNL7Qn9k12gc4MZjkNOG4IRuolxvsqNNnZcaEhToC_MCPUkcgKbbU4vxVkcEGEf0-Q-MQMab2Z-j2j7wzcsPvcvi9c49WxyzTmniSmJRpB16S9dFSELRygsUBqwhkWHQ1osSVzm_tYSC_aF38cKMploY3dq23Rvf6yyR_sTP_ebmT2SLQU-FhQiFP6C-Xi_zh8LnKUqvh0ofevrJu1BZK9ms3mhtY9pCKhPRk0LfVpTqv5-p27JQhXHIxIF31Fc3LjmZEfWFhBPsW2yb29hhIvxs4-v84VB4C0-q8BHukRgjVSnG7b_v7VuC4ge262sKVmtWGxtGs9G3zz2W3Vje-hN_GR6JY-SD-uJCCymS-ZvumtBowQCkB2cYTS_NK9yhy5kHxHAPrDOtePzaKIjVqc1r1ouv7h1-xWSKrsze3tBXuPCP_XowpzG0fED3qM6D1sColREoKf-GtFJZX0WdMWNZBg0HCSQiQLadimeskWeXs-akEl29rQoAaRDNAUVAoA7U0wNHBBy8Jf0tsZhrtITVTLsDFcmTrXMDOHU8IYmoaFUqffOBX02mfKhYlKCJ9ISDaAAW4wn7nVYl04g6YWeBSTf8s7JGnMjmrclRU4_OUcR_JVT1J4KGseNShUds-fPk-o0uHrCAOJMbYTZXS6c9K5ynrrxVilmsBSJK2jOTvqkjcuJBW0vskPi2EFqYSwek8jcYH5vr8ztc6iFlyf3luHWvZNJVEAF7J-2BHv2iUrmPeLC_ggi02vlJVGpSWowfzK2okWQcVUyybMqG8QpGFTfPycibhdRQ7OmHwIXRKV7ZwqP7jZDk6dIwpFkabvR0HwqCR4ybzM19Hgv_ivd-A2RgZNFJ3eKUdTZ6TOQsejH_EBcTuAPNm4ZGz0CTiL85LHHqJRP2zYp-drzRDR4vAj0HCb0w-5CseVUPUgm3hYiNU9lsM8E8YT9qF8Wc3mtQ9tanexfRrXkxvFimNaKokoc8WKSqna8rePWinfxa8douCSmrN4ERNFIVSFlK7aoFRY0lXz_H1dQDTGzuMf-JK7NoKj1OsMTBmzFZnHvA6CXSN2-T8NA0O_VUEhbhnrvomgluKExA9DpxrkcO8X24-V6C6xW9OCVvwSa_6wSne2-afg6H6dwPROjLkB9k9upFufjipaeaopdqKgyxg43Le4LZ7Fss-HagQ6wzy8gFAe9e3HOM_ClggOUNiQN3aXY9Q9C-ge99DAUbBbA99ZQEPxMMBjiVVCsRbyKe1EKSWYuXZDdP2bG7weCy3GFl9V4CbqtsXClvkMGkls9w1EDGB7kGzbApjegHBiJxoFdeSj2hshqfcwYnQIN5AGcRSyKzXLvHoeE0anCdD60RkhOcFb0Y_yk5vJH2FJaZyLBaZ7Vj8lJwT047kEOTv-P0TpV_-tslzoDiantmrtECrMRfkv0RdJuxw5h0gWOeILTDqTqt8zsI54f_aNgQf4jH8b-41dXLvffgjVSBbeczaKSJLTMUgStMTC1EPNuwAhujoqMt3KxmljjP-wwzA6j171IWHfKroA1EgodSpXyD5sAnmWTLubTtfjsIhjtovXBjywFHGk0vXUNKtiuyAn_BGmFW-1ydE3qRU1qi3seL3dI9Q4aWpeZA_9KjYO4VXP4DnJZQ7pIJGugCFJxnZJ6w8TrCMKZdTLqlHUZv63fmE2OpGEqkGTnJAqQx0LR8Xc1m_a3KXnTv2PriBQ3hkDSkTQzpSFrggHeXejrNGb6kueXzUmxLwHvex6r7R19Au_Fn1VI69BxRuODRU57muyUZoXKUdREPZ8bNNY4DTdrxn0gC3vSJkXa0hQp8tiN62LXXMBJlOtAQNBuQUYHqcwmqcHZFZMgGiaCtqLwr5XkFnchTECF6LvwEM9KaxgvOIe7e4n--p2CDoc5pSizZMnm-DTcgnSo9JCavOLFtWLdZgvzsljeTItzMPEYTFFjrrO5G3gzuPcnSTLHVhhpUnVE5q0qDE2yDqx1kbGYYyhnDYq0c7JQJpCXSFXmPWzN1jZulbJvZPgyUIlW2e5Mdro29dirMTQDg-FMaG6nNxNOYQum87lo69mlLRBrGUdgKPvE3a91PvoEjwqZFnAMBX14U-qR-8Ugou-9LyNqtSQIGe-M9KFEC4TjCnhafwk057pGvX6MawkaD3-FHYdTvFP8VXlERfw2_QS56iHQPusT4C4DL-MIzvprdd2eBRPpwaBfJp8TpFt0Am5qsBfk1AVOP97Mv39YTxi0RLoXA7n1sX53n7EXKYK6ndHir86AtlkpOW7b-6QoXX850l5H2kDxFEmP5GBWcpjqhxSZWd-JsmdqG14Dh_7AWuHG-laE3HEtHGpSs7gpDVV83W9aus8XDsvwsgbAabvIV_tAa0PTxHXp7yxuXkWKGVOzR5V2x5WzeNQ2MXCCjrZahRqzfENgtKjHhgdkTgQn44jWOEVkZ8XoqnV4UyHKa-YJH3c6qHnqqSDUqC03A3TTGnIUiXRtPD1839lFnt6lr3xHfuji2tGOPr_ENy6tcJqvMx9xZfwGCVR04UCH3iPCxYG10XadtTiR3QQEgB2LxSUcbbD8ECF0SU3aL95O0fdUCJC42_I8m1gsRBhKO9f2K3UNIMS3Bbti6NnzAMg-2vCi6yjXeQrqGm_cM71jBWEp1Cv_UUXjQU0YhVqz047dLZ9U5k9YLBKlHIMomdFFE2DKTI9jUODFsWZq61NjnDcf2x8rCx0-IkzKgWeSpsLqx6CqPymt4ZSig_3TLNjEYgSVY89s3LBc-JVrZi7GpfJjzDq2lu9WFdeGVYr-SJHHN4kh3gI0ZqfjN6HfkYjwrLRQthZrDFQX0B3w9_w4lDBejlojRmYua0ZheR9Gx7WVJIQ-bdd6MkQkxIaj8yCG5aPaNzh9p9YuDj2H1NCW3hUyf5wat9AwMfr58kNRqUBncyea9xwuf_xK1AgfnXg5MdGAeKGj2UX2bGe0XC4ctGIlaifdU1jPJNC_x7oKMWppzXW83VdB2eL8igXc398gXJHsmHEcO3w2iDHj1DTJz8EhEmfsOmftJON3YmMzEXX8p-DKC4V8gvaW3S1ty4HXwTR_8jD3G50TZErH9NHh4C0M2xFgpqbp4gduRUva91KK0Ybw3omQnxK4hBcMcXvWaSjavF4PEeP2cxA_bJo8TDqwxzCHNWrHDP1bfb5X9mERDKAoe-t8ctzq4rYE_TsRnk-nwd6sQ0kpxZjvHkYA7ZLFH8Uhd4Ur9FIqPzptOz9NUIM0VXDmKVFUT0XsdalehCZYolzl-PN3H1_1IavFn-1y-OX12MNEsP5sd8byCMaxhqOBMUdLjfLcbGCmKslWn-wr823zCk06tHn-QSWRXQjwnIrbjqdPfN95HmlOPCOMQsF4xH7YZiisbU1G0WqaSi-vg_S917BNo9RtZzkMB7aFneUmdrYV2KF6h93t0XdbCATXaoOvtm06fpn7LSRnhgUzrCYPOak1qHSrAlfzRW2Qkht51pwnxfhgmWENo7x3MTDXhY0YeznNV-5xfm_d0VOqKZFqmSqHCLsQn03HxedS1f5s4p2Rohrq2dXco-bgaYnQBoJXqSUqwIjBy1ROhlOVOCAuCSRN4fEV1TgZN5AFK5sDUkUnbwxK")}${escapeHtml(prompt.name || prompt.identifier)}${__xT("Er5WItRxDWhtcjYrShai96Tsn3TJkCrNP_UBhhNBS_B9YSO4_8xhurNQBQGPwFhlLMW4ZbdDiglPlz4y6MrBhsZfBLQRLQ9-H7CYYYzAM92QLPtldtVlsfwZYbw0438HXFKEG62--nkQ-9yi38XkPvzUr9hpLXJKJRjcrbfbYxvbhADk6EWnp1hyXBuJz3wISAxgvjLFLH_uFG8WCUwJvqmccAxNh89r8fvmgY1LbjkLuj19BvnmgmKUr6uEPK0-3SaCkxnwdwLCNpGR65LdyKzhkTZ8N0-SzINbQ38lykc9XI259b8jawMHicWXthyjc2cmw3JlgYl3Q8MZ7HnUUxokXD3PmAhTq9cagUW76zp2hPUkBCQWr941A1MivfafVIgQZSJJ2cVRWa-lG1w7M3plKmtG7J831Rjzf2C0IKVxcultQlSlrpcCtsUDRlKCGHyEgPS-xp-PV5r0xT7a-_E_pHMzQhSHK6VTHh0-YBuqEwTAhq_LZz1xe3v3bpc-WD6bzOlVNdAJ7jTpE3kaRc5qjioGIFils4r5m3_08IdG_z8SK4Yjd43LNHTD4-rnog3xESpSpq_s31_NE7Q1czAl2whyMdl8m5c18Sn6lsIXufF8RfTyhfe32-hClENW1ipcXy7iB2BVfkPCs5uI5IEy7EQaHjJm5L1c_JUiODDXuuwb9szqOIJMaiiE4QR5C_eyeziPYTowuVwLpxxkzJDtW01H_-CBxWvC9rU3OZCStyXMoT9Ck757MYcMSuU9I5J3ErFYmnPl5Od437cSfPRN7zRcoiAWkpFaNJ1AYstLKRX-A4nS_L9DmYnFpcxUfWs1-8zgYsdQhzpjCXPuQWesXQkf0J_5rgN9KcOdazubdK8yVehwotxzhPEI6seDiEo8jHdnbgM8f0It8a4UwQtLA3yydOiqjnHr7neP4r18Fh0dXRpGyflwv5x4aZzUzPSAqdAoCxEJ9qrGkmMxCDfJQOICR6LpisrcISWBa4mfpKqV_s2F6j1H0yuNRZeCbQkdyO6HmavgCjytiWqX9PlDcUoRbm4wRhEoFtIxYhPDi-X08z76CDkGCuxE832KE7MqTWdDpASAZEYCg40gj3f32W0fk_RJxJvbx1j38mmOmTt-ppzoaeqQOr6-OZ71uVm66Z3JoHzyRZ4hEx9CvF7gEquuJRjEoDkrEwp1JTgdBi8W5EsyOdEgjiwWUHasp5FZnUfEAtra6XERGCKdJbesjrg33x1b_SrNUb5enephImcYKjniv-4LLW0QHKyp4nuou9GAkLPR1knJ4NGffAYm-lCzdukoyi2PyW4ILi8ifC4C9vmXnhpgM_Yju3Ur-qVMyXUGURwo6Jin939wt7VBA7swd04rbwZNymjtJQdk9SqZvJPeiHBYOCO1QRQIlPYcj3XpXsRdfykwqAk_AhWkdar9Pe9Lk1XMcjHLKhMvMt5ueOT4StP_CpZZ9FIRGWFCrf9fSsCZiFJTxmZAlQYoJQ1HUS6nPzp9_LEhH9RM3YqswADfg8KhR5pP0olBZawR93ZFZ0R3UKxeAeQM5WJILqxXlZo6CMnLwMDC5CiGCJcTWsIj2TVCoP1Y8qkmUHEKKJ-Odv5QDEVtGPWEGZOX0gLwZhqA08DbeBP4_GYMZ6-4vhtxpo_szG6r3RX7IbPmcsfiDJVECrV8GibBOudF6nuZkBeJX3sAjTRuxFnxqtRj61Xq9AgoPDzn-1z5bqhOlngOjZbrF2s05lTuQFcWAY0BrbitlIDE-J8zkokcktSsbMhXznJfaSB6KtRS_oGvcwIdKre-OHrXWDahdaG4jnqNwmOpALZhbv1n7YlpxxWYsCn66albr0DEPqYV9tRKxfq3WQWPQxnsXO_AWRF2QP0KshrGpxtL08ZTGLzXx3IKSjqQWvNd9VqyeOSVp5BwS-409CPU3jGR169uLG1W_eevJUCmJhZiDw5k1EKdpHjy3I4j_x_L1D_MC-9kre2zWpIWQUmWAWqODwgV_4YFehPFj1S2W_G7E9-88WX6V01C8LKF1ufswLn9qTuy3oh8o5xg2IUM5i5Omsd4johsxp__VeBszxnm60Utc5g8lYud5zPZhLo0eQS6yKb0FOp6ZluP4Fel28aZb8AUkLBxSxHMA68RWkSYkh7zQ5ePKJ6M4c_mMQi35dtwN47wOyD1Pv4SqIwHwW4PAfH5bxOp2-ZE8fPEkbfVSmBUDB-IgJJazkJVnOm5--5CS2t7arAmMdfuzukgFJr737egsuPigLSQHs1C7sNMkU885uHcohIm93M-AwkbX0Y9k9M57pgcuakiFxhspE4Mzz2KGMqp4iSqmw8qpdmluKUmqJ6ZkejVhEhGZ_52Oih0UDSIxWR_PFfZMrUpfqQNm3by1KxM16UCRVeM9OdkJKaig0MpRP_QVFvw9NV7rJbMmM2dgE_D4stFvD3K-OzX0ZfaH1w8dXjBbdjU29W4K_S7y2HiVFUICT8C5QN-0DO4__sRmpZaKS8C7xGMGpWvr479ZF4gyTLNtn_c5WFgq5-_FJ2669Khb4wTNss1AgDQehXf5b1v_xZW4wI5EOqpgHtyXoRqcYB3v9T9j84Yr6i-dj3aVggF4ZcjVZoa3B_3Nb18f8kfM2tdtijpIHSgOANDIzzH0VUANwTHcVgZyKuGQmwx9AtM_tqh19qkrBrWfKQKv4J9EPKL8U_1lH7mMQGgMsZqsMOHS5PweYov7zmjeX65SOyaXSidwunPcUBa0cMp3DX5NrnYbfTkNshqN-t2CQilLWkZtBl1T3oF_VlLXApg8D6T3dMaxuwh8txd5PI4znRbFG_RzRjPjx4xUrQweiCwPPoi-81e14xvvrhM54FBRr1uF8XfiQG4tilABA3qkO4UcuoBSC6tAPaJBWQo1j1wdaYeUYqN3_4hpl1ohXxzs36RuGPtVtuReqmFNXWZJFHxAu3Qkzc_yj6BhXd0_bL6DP_DBtImCL5JfMvBMHsNsgHXwGlRJxg97OtDKkxK0tB70G8MTkBOCwlCrGljP56Wbn1touO3y9Qtio4TEVznFmQk9eM2zMUf_eXmle6dnFDsSEcPoqzRXtnfBwgu8oi4woQbBSAnpuEIn5HCCQuPBxxw3tDXRYyU-K15W_7waF1lBnLUfbMR1rL1Dz-bvNeFclytKwFITXda9PAxTjA5pmOK1qS1t2voF8xBFJPqJNyCZX-woe_d28pSPtSpcQG_5cqG6vpGc_nSKHwHHUyL4Awy5BHU9BTekkB5i-wCw82LfghST2CG2aiFMMMPKc5rlbi-8tcI7iawvooZdFtbYh7FNf9OYt0cM0c5JavWG_hn-eGg5MEnXHDrzkp3AjZesxsJv5E7UtDTj_8P1vQGCtUEZDGIliuteIwAQpzOB9IMMT0Vk_qOHfHjq5IUX_qIK-h22Ss0uKQS-wxbjINkRWjwaOTV7TfV5ASD4iM2l6NyByH5CZ0ZMnyQwhOqgyLNGnAM7xuMbLQNhFuip-_xsqkamTHW-7UUNnN9IVrSL4JHb_uPKkAZ5vG0XDi1_GMzibWR6oW5eDQj3eZjtgY1I1AsuxiWAzI1bZR4ygxCXozs20TruacLyAWXVY-YsydjJlfIxwKHXU81cNy2B91pW-IK7iiz0JwFUopRncFgDxPm_HWPBol5kV0V1IJsWp28_HXRJoD6dAmQCb9tOrCc48hD3CLeK82KXieOyhNzoEnCn7sCJ0avRkstZ9m3yBXdflfLtJN8yQMp3sGEuZ19DGyxbBXnuCniIdCzRhZU0fMz6BDSk3jj9AdN4T5eiqPDwPHRkIweGbibVCP7uivayPaNSLdFEA365PgbcT13DdP-1JkmFuouOD1A4sOu9hOQLKrBb0MC1PUqH5DFwGMkp--LNnogL2WpU3QQDzbf_t5NePr1SlfH8y4Kk6yqA2")}${escapeHtml(defaultVar)}${__xT("jyMD7v9n_KgnoDzLkts7tj1b0Y2oNOxX6XjkXq7OrULH83G0lguIwA8ztZ2i4oyorWujhGT8xzCyxQ03MB_BiZJTrObH_DHr5_ZFLSNkNsQk90SWxE487IzgDWu8ixFerWtlKmsjTG5WJ11b7eSlAdk8wc7kpuI3sZlfnDgI8BI1GHlOTyDBbzVuidv7kzWm4aDJ8YLV-2FmzJcAYhIGdhdbvGUq7a2rgZpwP_ObokDOAWtDpLwbdnI5ASy_r9NXuipqlhCBdAs0A0cpUx5HVLlizb2RR_EmrN2WMLiEcv-qfVpHEWYSdY4JEAuYVySxcUwflDTrQhW6w-6INwwKabLewa5vTJlu-WofC6Kj1qYYMFE8xdm6HDKKlBUPTWx7WQkDiy0EVVEXoHXMlK4Ua3uCQseAppnLGt0BGgl8Co60_vL9BS2_8P8qNUTstN0G9WZZIKBzkQ7dzKiudB4P336wgmgbZR6lEtf2dK9Il0qE2FHzhKV43LFf8_sv4lF4O9ZgL-Q_J_0Z3z7cwVnDKwm13lyJglBPK-uPwSeBs2-q127ZKnBXQCFempW6l0Mx7MH7px3nqruNVjTc1lhhSCcRqIrQw_aFTlHTMxdL4gZonjzteSb36YNoQNbF2A9IHQB4Oduph0t_8oIAKafoEmqmP5fXCZut0Bnn97fNPNQfIMmpvYqzDVpFWavOcKflBDXHm4iWg2DXrEpyUAzGVSyxwmkpM7MhOiKJDTHHsl-vv6E1B2dLF1KxJJKAB8gx9aaEyRJun_9x6yayxBxrxwLAlFWTGEXPRrLTWNUiJhlMih4QAD1j0ICm3g7VNWGyaao-DOAesVpc_9uPz1Je0eTNuNfX29dTxGpopeD2u6_Gdk803Zy61aDaiWUISdKigODzUHDmOI8ZByOjbRsd_atsiGfqbAw4rpx0oCNBhSfQLSV-BCgXtuUy8UDqmIMKt1lcymIH_fn1dhCYfZ897m-RHWyPPlGQlI1b-fOM68pscoarAEssGG79IWv3_1rZhuWeyED0Ofe4xYVwcBkQtbOoaqFd1uFiXjSYazOXUx3yHrQCC67D9tVMx-bGd_GbmetK91ybf1HGV7NkCQg7h2BOCWYB_i54mu9vnUva-GujmI8lcSsDXYgDGWeXJHhANTIph4V0QOnpxdNYKwfa1a_pdAGNFCSBmw3SiVXXSXUCKUCY5mDvqNZScqg4_RJyUbeTl1asiJ6shwt5x3Cppz2U9CRFSaevTyzK00WTcWbr_p_sWMRYd-1n55kYH8TpUUaNOcWMlxGNiuJYESFyagJliw4EUEtHhKub9IHoLCHc5SsbKLYxrts8um3Fj-7pN_RGHzpBBue2jgsfxacFLTpPGNlrIPLH8pOxUdtKSIAHsjlaXP6RcuXtWLxFTfg_ToLjVkXwIEYKbmeK4vCuk9uZbqmB5r0XSTOItxce71SVSVbHsRvBRs9vjdUVUHFUqBQvMNbdOwYmE3oHIG10KBBVOEGmGU4F_P94wTDEoADis4M8DLyRgrrLdJcDBhz2eb1UG6dDQVHiJzqwovUAjqFnE1tg-6vok31szVqZ3vxm0FEl9Etoi3x1n-yolZnF4Xm8gANM_XnBmBEAWMzXAqwrWehhWQtlQ2vYClyYzR-IlKjwlpGQOISyqC1guyl4aHncniMo6QnzybtS5ktDlbkSo2x2FLNzLR6d1ltHWy7x9eqw9qRmChi2df_WNARO59K4MwVE2byQZGpFim1mczj8sfOLSaOZKd_A7B3SJ27ehRgk9gi1oTOA1izY2acz_cHrJPcS2Kq8FVWfI2BAChm4PU4yKgwBNUqRQCvMvzlvIiu1EQthnVtQ02D7-NznciCf28m-MQz5_ARHjT5-x3sgSkhE4Hi_mcanOsx0jwAvrrEaKOhAPcwzaGJjpHI0lBZPooCWzcgK6LicFzHztqxPENT9jsfWfjUJmo-C7OofqhCJonIlRSMdK7fTI4_nc5cx3GYL69fOsK5iYvnHBaAu8Adh3ybjLb8hnpJFoOH33ZutzLTP-7D_W0Z3wSCpvocKlRVtXUWKmdNJ5drYAl8FvCs5GSAijcbGC7IVPaIcVBzfG8J_7LpVbVTjHeNRWTAdkb73rWGjLMMLuPppwvZZTuY20gRy5VmjZDd31-mFOYwtUF-GpnIA9tZ_XJ02Y4SWNOPo9KBU-ISqn-zd8AbA8Qiai7TpYeZTDM5hEGXetaPskfDkQhT8kTqffTgbboMYUwmzLKLmYjX1LmBAlN45zPwWmhrxmOo267XHnmGp9DZ3cqorV5Sar0Un0c5bv0GoMToN8wRWmJOMHf3GaTqBkecmLXIgiQN_Qn5mb5PPrCrlBMrih0ha9-I8SoILY54DjTRq6Qf2RGkEGwBk34YkkmIkp_PqwF6ihkOKHzgMBHwuwtz9QMGoQ8kvmChClgAdu6yCt2NZIMWIRy7c3ryl0L4QjPc-WDP8h9_ZT4h3y1Si2iuYSlxSLyVIbxZ_hJGHq_LGHdAselVrags__yYsHhcgmQc4OkoZGA5D9JIzOBAiGImZsUAyEWIP2pSWNBG2G9uzxi-WTR5JUpCA0lXKQMfE3y63Zq0E0CxNMiA4qt3B3MfXPX18CD89clmSKrXRg9_MlCbXuMLNckzjgWWXBWhfusZ_Gv9Qs5ZRMk4SOS6LQOkv-6bEEXryTnAVgYzEzUztU1OR5h6dP6n-BPz5nVqk8ggzL6TowkRYa9k4pQ5x_U26N_64oWRDk89ZcJ-B49PNkcpLDDZeDgMnhKhtqKw-hUH-dzW50EkatNAA4tXwutbIySIUwFx0vhAb0KKuEi1fK-7kpX1MMqRMyvSkq_u8fIjEAHgnRG5hIYpSLPB1r00Do6f3ugQqX-kT0KSSxCXsDeM-XRuP4Wti2Etf9boXRsJ2GGNxs0a8GwHa6gvKcOwlAcnNhLdLDMWtgFut_QtAPl_oEIo9bkU3kQ0efYfYsV6DTDFjREMHYI08MLpeic3eX3Ic")}${escapeHtml(defaultVar)}${__xT("JqPiwmSf8dHYTf4NlDHSgd2EFiCeUH3OK2C8mCbtgcbqPHKh5EJAN7xfYL5HUANlYYndOJJSVjaQ933u5PlMrmAHYhJfaHJSb2o1R-VpGpUYOp3O4XrDXM9oCgfl8eieyOsqiEz5IMdgkGTtnAfLqQ8VgB-2gE9-ER-ydeKhIkDXaqtGn6w1KrIOBII9F9i6aMv5HHsQqa6XW3V-fUpknI7vty5GOVoR3d1DSBM29kCpgW07StCmTBcNT7yB-AiU-tJpRhWw1rQB_VK-PGKC3WAU04UQv5UmNWL8nFJ3ir9wlo2UHqXoGieSoXUE2pPcrxuEax_ZGwhYMLb3XSRNkdiUtt2wsB9CMs1UMVg7jAUSDCMolXHnn2435OuopHKrPHlBfzxXU4Xf7zHGKYJIZ4dGOqgFPsTrjrkh9MDrLMVM6ONppKi512jnjX_Bju9GobfrSwwT8EtUt8RRBRocMw7AHzsX6pnak04p9TSJ2Fu5trxNsfJY3ErBdduE3hZqQJ2zB6d3C9KhnLdcgzJOZ3rwaiZx8t0VANgBPAbc_QW-r56UIo5DkNvAHGjbPwxtaFI0zToafTF6884eKAtt0MMfEYgu-9qnASg5UgODcNQaJJ88gpC2tMzbrR6BAiWf9fuJCyM75FFH1p3DvnGXBJeWZjLTO1CfsVogCEI1TkQz8isOWzX2almB_d2yzEGNNebBOct6uLjvDk4k9YgeXJEUFx97Ap0Mplx1PqOUL1pPUce36MSOFQRKWP78cahR6xj-CefXgKuxDZjHvFbx8RBdQlogjEahvKcUWca4MaveChOaFSbgi51WmI9donSuriCqNXCieCMKPuodSnC3ncysIwrGZyMozbx_po6Yw32pUX0W7dFaafYtC82op-AC5bRwEP3U21jA2zzh5PBuFnYDE5YpwM2QkSCGFx5ABpfkjxaLTKnWbYtB_z50svaAUBXTbzBmRWj6LCE1B0a1l9PtrtHhQZEJMh0KTL2Kp1NxBYPq7I8jtcPK7BX7479-FuBOP4639eoIQv5dZLOQf1nFO0ZAwqfKlGoRW24xllmCgncio-ovdLPWmjLy824nchyL0STP5NRDeO8BdLeXUFaKbhqGp_mvCDfU7iZOWhk3R3jb2I683JuuYbtYTgJ-HaRAaEDy_l9PdLXU3AyQHDadtNkWYU8tNX3XefbjWMNCzsHbLVub-P9Z6P8etBmb2BqhBsycrVfucViNoBwlj0oCKse0IwXZtXPvPvg1EFmpHt27UwOg10VACcZj9TTaUyoJ0wLPO04jDo6v6pW0Dn3IAt-0OR44iooZ4EqmnPWsZw-n6FjrYQS5RH7MRs5y3gaynSnbNs8q_EkxUKX-p4ojJyr-uHAVVfEvB33lZoSZZrAeDz4EJsn6YPwDqQW65Lq0SO2yCCnE7fXfHWqwXLvcoCLuCPLJfcRhN2g4FVV_G9UMHO9JlN_d82hxW5FHJVIfwJTLD-qQMHaTtn26Maq2D8eDSsnr4ka1D66y6NbNHcCWdyAW-_BLVmGzlCPOcR0B5Bvg8YZjdiEKUgvrsF7GK9HEh4uQgFJS3oEyQiHHlWo3Azrbf-alSnJ2GLPObtmThGMBPk087zeemLRYBkifgnZ2k7ozDuvTq9fxQKrZQCx-6neZ0UuY-Om9wu1V_LLVEzL3Z3vxQ-22pvcDeoYcXhqsM9-xOIETo-vxXYsDDdaZxWGwWuy77IFx7JyDb_CnPf9dvB1v4eLSr4ZvQve8hqhfGL_zAis9GdfNRkw2-vluO3W8ht6Fa9x98Dg31Q6q7pk6ZvjdaBG0pHx6ypg9CKOPSU5w3lY5wSw4k72Hrs6gPwesPGDW37PMu2avl0pBTAq8ZcAuszvvp7D34RkB45U6TcCnA3M9xWfLdBlQrwX2BXzZF6eL2vqJWV4_1q3GhavCNXMySIc26isyhiiGaeZZRoXnLCFgf1r6d4SU8FyAJ1ahhISo9_Sabtxiz2xAVVzIGXHxgotAvQZWPv8O0CaWWbX4j0E0Sw-0IaQKIXg-f8OHrpe7kuoJgFi1jEo3eg5f2d61jIxrTVGLymyyN_-oFl_qPwv1bcHXmF7_bWqwSjO77Yci3RHZIz-98sJFVW1N2ii3UHOtKYVslA_qev_cB24eW2v5rgM8VxHyNl3W3HwFB8zbZK9d0bKQLaW7VixL3lu4fqOF6esx2JlKf_FRkp-5obPAJum_6fYsSvq1Pk-ny6GAqvQBiUqkp09SzXu7eVTy-7iKDRTl4jdM4xnj6H1wxC-Q_6c6_gVh4ROLCWsA7BNOMTISQhMJZ4vRNMDMdkmxHAfqcc9bfJU_S0fpv3Tow-s5p3RX_fNBTqt-nM5Er8iTVuCpu9709SuJFLnOtGExrKMn11OKhHxYT0-GnZkXIBNvTtQIaaNEfuHgwP-LwWsC9L7bjnPLiie7DNKcQlckNXXyjCUoxNSPPgpb70IDakrgHGLNBZM_YIxcUNDGs2LBiNaqUoHOJrgf3REtR3msDLvw8gUBH0GMxxZEyQVjrgNVFKL-Bo_EdOx2VTWX10y1vRZJdehq1UpVuoLYyF7Zv0flaXq5ysTWISmFfYAfBfOwmE8cA4bZFaOCpe2V5w9v-bL25TasYVcGZY1LD47BXfxBXF1VnpJcAFE6Ons-fXW8okB7zbze-9hYUz9okJE8dQbI6vqXII0INAi9UHGYPvsS-sDDjdXRowNdVjaftOHU9KiYn_5sCFU89FFlyNNQPPCq9V4cojR3Yw6ukGgQpJb-kUfQyzp5ueuwt-cL32aDNMeyA0vPFG6Glcsg6jKks_8_wYz0USQFdXdJcNavCaWCLD7vchnhtO06APLG4D36aW_zF_X08mpaNTkOk3eoO4LfY00Bj5goghCThjvDzii_BUy8vFNRnNwQs-nh-Dqiz3QR2vG08BMB6bFY4OxBBwvvkR4Y1WxQJ-dUy3hnvdnRmsVt9fGZncnXetYy221VhMxjXjUqPwlD3zOhp0oITzljv9xkhUVPN8uLkz8e7fVmFeMpZ1eyXfFsc-b8UNuzJkGv8DMC1OYlMlR2uQaBao5Eh2FJ-9p0L9L33WYhIXcIyDWHw9cmHJp9rD4Fa3DTVcsRaChFo-sHulALXq9996IO3VCXm_H5hpAiFe-vYp6eBZ0")}${localStorage.getItem('zero_enable_global_vars') === 'true' ? __xT("mW3GYzlXeHOWzOwFaYeK_6k1OwSZWzQm-pTYCWgl0MsFQHqSdoFad17BvsJPhNaGNza8M0_SZ7wq4dUbcpmOrXwVPUAlTOMQI4oYXksvn_oZDywlgoihnDZJIv2ZyMRHW7tWE-pHu4zAr8xgCCfcFVFbAp0qiR5iCM1WPhoYvoGif0-COTchXVSXpXHLZ15IllOrkgM0G_Qsy1--rPjKjzsv2suc-NzumGCzCaphfvDCVxuSOwcy2ctFSq9y9cEC1xCW6NKnnBztLXodBytRJefy3HYO179jOv6Uld8kuQRqaQevRasPVZBkb5PuZPu9pzMhH0wfu8wD2YmLlutV9PWv9Shm-WfAbzWWZFDnns8KD06F0i9OlhY74cQeX1qj66owVba0W-OG9wU2VTgrEAsM-RF6nGmZjcDNK6XQ8rqy5GFo8jrZIa6sVsZGj34M4SNwabp4I9ruRE8rAWcM-BeQzZ0AFxUrJGO7Nnwi87Xiq3HW_mRKTICb_8sGx3BDhdU4tUGl8SF0zICKr2oTvZZ9ndY4SkXmgRlCwD1ITE_h-zu_WQDVD8WwHoST2NjrsRrWr4jVsBn4BKroV9HjWA3DVD3BgP1pp-7q5pFcCzsZwYL4DX8HHR7oqRcQQWf0hmlHNJamUazDZ14L1IZShTD0CoGb3VaEbwwujoHeG4dQxsddsbBQjnB2oZMxNotNDrHVQAFLvIiiDDWxeU88EIcC0M7J1vcJaqgjlohlLI8f8dfk7lkvUk5XoL4flHGl1cpRLnEAGAlnyDR4WW0V8uxao1Dr_eqU6rNPb6Nx-XWsY3bXq7QZPzxt2vKYKc1Qz-Cr6JfkoEnO9SgsF3aZvti7sUnNcyFNjIKpH0zcV4fjt77T3UAMtOwP42t4QDJsOlIPwhDsbyWKHceNKDiooxNXCUXMFUCCh-elUh8y3GQ8pp2qxPDY8ESRdlSHWilKeuET-d0iUarmbE19bohlBqEcyWiHmtRYy0Usc_N9WiNfSh1kIwgtAHz_u-n2KGfvd1zJYNUcPeq2IWj6MZe3WxJg8HEr5PywfqjlVrozEfk380") : ''}${__xT("CpACEgCP4mQ3ErMNF-vjJ6oHNIp5EOUul6ly4WTdT1vcbM7529xx7GYd5E9CZ9wOB7mTPfvawb1WkHJJ7lOPaksoK9y_bGZ5vRmVHSc3VDI2Yn8TgkB2s8LAA0V2HNjlCEbbQ3G1a4AoPlBvQ-rcdm5GBJvP0f6bp4cSM-N1krS1V86RuoYFV8GfLFY4cbqJ3EJnGQZRwW1OngN8bHWqU8-NgKoR4mlchaRCDLp8z3FgPZFaEnPejN7AS2sH7VH_CcGZkEAf7PGF4DvWc-wmxhq_P-FV7gees7PUCXWEWbtbje1X2YzC1cBXP0YUjQKRvCvl0Jv3u-E8rfG3o-tw7M69BorfBxaZPRQMUuUro6JId2Nm0PaPlPPu-enNeimf_LSjF8M5DTYi21vsxiBXAgcwPwXypvnM0J1QIJbTq0mIa40Tk2ivJpbOrOf65o3aKdpAQgCMvivls3GkDhRAYlQKH6WnxU3G1zOYbVa2UPxP8X7S1OhIFI3GyZLimz0ctK7ZDHPTaS1Kcke4fMtdym_hvdKyrGmcx49uzZrAO_nnNEvKctBHXt9rYJsj3_PsH5YUpSDyAloilQyc3taM9Sm_PGI5J0xVFbzR7pot71ptNhHNSMc7Ke30KGuNN6Wl0G6oRobDaMWhYU2CHwRP32PdNuTIG0D4ySEoyz-Ewa4Bdqm2_gpk-Xyt01qhBYeoHiSsT0E9FMm0dEj3PWnTfj2IG2_Kfv1PGLWI8Hmghpd5DFRPQyLjw2Is8t47nbmlVI_bY-NOhPxs_D2s9HGGzzQIShJMiSDNpfqWABshbtzG8H7Yin2uk5wpQJuWd8SGjliXuLJS1a1QMa7x9DlGoxS7guXBT9370ZsRKahXiEUC0TkSroTHmv_i2ql8pht17bOdXbldyloLpaFURVREskPlDgHJxCIfyJQh5wbzbDw3aHQlxnul1oPwTx3NJhq4701g57vbOa9H2oIFwZurJhMqca2YhXKrdWyJEw7q_Hd2jFhL2fE25JWh9XD94SVzMboLR23dETQw17OPMOnMNancDPpX1bV9OTUseXXaJ8Q6jeLMAK7AvjS4Fg9AbNZr1-TNhlswkJc1qvKl5WMAjHbdkjdVIKDo8RTSlIcPkq8OJmtcuYB8cKfy8gwEiUpLpB1ByhSgybbb3DxRao4q6llhrL3WeB7tTLKFazfFsTwm7dhJSoYXMgLHUj-bXhDmd-cjo7YYpMVcyjp303DimVwsCbw5hUFiJkRBoJBfL5PN1DJRQQr6LZyUJc1zj36WeUKOgzimJywJ1NbZyePqsalzOUP2fGX14BukvhLbLvtCH87Snn4KZ_oLvjoXQgZ4mKpIiAGrn4a7SOlzx65WAeVOp7-rzZOOYqHk5_d9gmc9b7tLub8ZRDtXhh8qa4wpqV1caSs_jqu8hGbBrAnsfJ2mkHHeisAI4-S3wUHTURYIBQo5dckpy3-GB5Z_2deKvJgj7NqPMtwUxqAetm0YK_M6NWHzT7CONulGwpnts-83yZx3qhnteNgsTj-5AgLYwJPrU_vwm-e0vwTEd0k5iz0yrK6C1kWYHy1DGZTrBz7BxzpevljdInRLu-XT2p2b_kZ4J7b8j0l1A6zBUfMt8nTgLL1ev9_rbmeOPlibDLZlkGR2N30errl9_Yl7LrmVlIi9n26cqIUBTQY4_V54-7Z1H_86en1-Sye_yu6U9esq2wqrto8VELiE7WMNLy1rfWVywMI7x0takgr8MwMU_hiSHZgwE6_o3Nm5-tFBiVh9nmh1mOdJYs1OxcIj06H6rwdI0YPDDIcLH3ZZoT37fyCUs-EnJqXy34e-m1WQlxze__7uO3e515JKOkSqmp-CcabLrk4aD-SfSDNkVfaV2L6b2H6rqTf5y7b7OeCVziggh2FNwlKZuIOBhpE0En-29lH4l0BH34ob470JRgPzg8_WCho7T04ykRntIODlO1gRlpGNQCh2PE08smUF65seMX1DtZvqM5bnzw6eir4KJrmoRs9fT7qi7WryfgfiZYqLeFYPcWkCcvfH1s0uSO7rH7h4W08B5KtWmklti1tyCm0wNMquAlglmgnAcXRBvFvxnezECbrAsu9cdOENUBnGS1YA_hYc6QGaSLeSCMmTSZEqlHCMKi2Hop3dhKaS7IZOswtqwh8ivUdf33fix3YXv_PwIpfueUJZod5xQDoi7WvEj7Wzu_FFplWU7sIeKk8M_8Oo2mbQl8K61jUvTa5LX8njkNmXSnq7_l36lnN_D-NUNP2qr8PCTJ-_zxITbc-F-9Ic0PaVxPnWk3n3NvL_0cdRmMMy-qaAAwti755dSVoS91Z2RjRDaLIbdEYdzdc8oiYtyleIjTAWgWoKaZBMR563cMJydr5S1kRPImU3RWmSNA-ESWNqe8A4As9AA-JUsKHtLnqYQP3YVu9eH0oIqtBrNdSptZltI84xtKvnVaprbYcenk--q8ZP25rreQtDYtaHCpsOADtTgQV_sNJivvGdgV4bMXVpq3tjD367Y8uwz-ti85zzyPMQNnYuJSRittj4OmMaYhjriQ1psYAit93XnzQbFNJ84oBrCozCteK0fQj2CeQhjNtItXg27-609UVC7OPZmETPDqRXXEsLq3Vai-to3fDx_PyhP4srfj2K54LLHIEGuRsDZ78-GboUNfEmDY3xPuOo-aD9q9S5SE-3RK1vb-scsD9dfhVmYDa-2_RO1OtpiQZsEIiqHxbL03GeF73Zt4APhpfjtTMoFsTQpRvkUcIV7dGglcZu2U7WnsDG0k34_N5iHIjbYtH4EZehIUwjileMKYYt5zYWEedPmaiZpzEtKSexyzLVJTapPyLa3UO8q8ZEkvrjVcBBTm5eQgAZNV-q5sU6PB4Db3E19xV1CyCjJ6lVVfTJP9zPorXazJbs074kmXswwU81A_n-x7LpbqFktzDcaf-o_cL7BLWnLP9jfzJGEAtgI077_WtNrIdqJgLmz95SUPaa-3VmbEYsEpQ1vwV5FrXUxlvJaohqpjMBULySWLSW5rELRA0NEzyzQRvQbEWPmsOlKRIhlydiYnvTmxPFC4CA9k36rdb1sEI_9HnR2JVt-k6du5W7Z2QR9KdDQi5ebXjaGOPtk-SJ7H68bgbQ9ugEiQsp_uZ6NdhPBcZojpTVEJSemkeR0zSinoEmMGsDI0j0gSqQm9nzsNPVu43SHKlfLwHma5pxnRBw5y-IjDRltJu2BvdxuU6N1JW-DtreX9dOaSSGZ4qQyEvIyccu3JZu8FTwXK97yJgc7K5VEuRUWZKQ8NFvjjnMPRt9Se8tJ5317_AU2EziHb6xQBkEqwbsf7d30QXP_oWleEZQrUxAKa0YxI3YnEwgjBxqcz3MlBJCgGyFeeHWWUDD9rPlKXnxt0NUQoD03cfpxevO59On5nNEj4Y0W0kh6Cp_3nwrzlenAMVsnm76x2UfnBliwWzxA3YloSWJ5N8WKCu20VeaTsTib2dy2JUuBiaLdSI_T9qQSfI_tSNfdtDJ352GliHrh-FcsM9LQpBcdQFFGFcZxkNvcqsA8y_EDBgCkN0wJZhQYnpwPeOuwZRksx9Lp4gmrb6UEAZhvJYgVY1svB_bS7n5BW3qmbLjUxmv1SXpzh8mmRE-152ZDj9OpD--0s_Yv3mC4OWL0u3scIVSLkkYAz0IfGiMpTOQ4_jRrMKIdDiZsJPAlG3tFW5cVvxuQjHWv_LKbm62w6LkRqsYn846xMri8tFt3gfmaCL8qBsFd-Q7zV6x-LJ-lCpj7NCj5nR1-RSTdfXiLvdmTMfzHeeux8QnsEYcjGF3xmQ8mCLqS7VvEzhTwmmZ0vWEhNXEYwiRLh7mCsyByL1x8x4kpf7AicwD1L1ibHw92TWtqDZR8M9Jv5wR6T9ddC3kCJ23CvYdzDNkVFW3uHTdzg42F63JHDiTRMOdt0DwwtNDCxLDIBQDpkiHEsNZ9gu8gTpVxzmEfe_r8fJaRqiO7GfnwTI3PGQyDONzduOAmhux3Lt6wb8lIFkOIpyXIFTXN1sNNt1tCaag2RyKMPHqkdQpDo3esRqlYvx3p1ni_wg-DQadM7ci3tVjS7gTaDBo3ZVBtzccRRMtBhzya9d6y7sGKxEwLU_QY7VsubJ594DKdbrGgQPBOyeDUOsKxJrWK2hU-O5qgnAKiNQQSeu80WOYvvTaXchSL-UnuAMN2E9Cedp1-oddTIJVAriwdTJ93Pvj8PudzTwjExJ1GnWBSB5JDOwgKV6p7eA1j-2HcbTDuPbO1dM7wMQdSBnVWQvb7dPcYLvf4NBTx_2n21yiwCaTd1osHnmqP3_w7qHNxeKzW8CtKsmKCLnG5dIFf27uEZRd899BGIkWYDHO8rY2XLsCTweeJJ6JePTu2AnbgwVAMKg9_0pEBSymgdB2DovwH_PdNBAPagCNKK8YZCnj6OQKyOXaL3xXkDOlSeP65hBmUOqatYVCi2QNWStm9pgnZF_XKX1ssb0T1TEHGN9_EP72rI-3PjgWqhJnlVduxU3iMkC4Pt2FV-VvD2CtyuC7nwH8FIzdZfZL0kWvW7C-o0g8suE6bBqqgAhyMwiqQaSS9UQv9L21Hp6OXmeZ4mzkFAKu221qzF9anFs15W6-8EWjqDi61Y0fETsC0SC1xVYlEKijrQSYvJ7iu3Le0NJzEhzQYGL1tlWIUPpmmPXJ-oaFcVowNVndnOgejWr7jxhY_PeT6e1fEYF5wWSCHxLtBxum3ZcjNbPdvqBuiv3jr78805iPTOUn0jw_uWjJ4nALdQZ_ZrbDtlt46Gfmq0aNDjzUvAVavDU118e11yaD3LvAIJvWIa2ewrd-ZuIJkgHAo4SYfKEIqaKcl12JccP-qkhegw2cBLYbKGQWgRwRaY6fhzBf6RpVIcj2f9Oe7YVYYEAg0YekyamhXYg5PBTsoxnhWRWYzN9zC9AjMA2j-pUsJS9DMClrpOrGa1vzDdM4O93MQIAtnOeBpc3VdouAu3S63I8LWOfLZ7fwdNUFt4xUfePEvjHbmQEwg4pU-UgMH6BwYzy02oyKFWyWtvFUYaFowcV-Q-m0IHfUChhoRjgWX6ZsBxwcK9DJWHx7n_2OL8wZRjx--SPNvJ0rK0_CMBQ4e2ANpR4juCbrrZoOdmG-rfe_Rr4lufCsRKOdFpsnVAlFUmbiDFic1wM98LUWc_0TsWkgFjjduzWoCiS78_GXu5Hqk56y2-EL1lt5t-L3EnxCEoWanI1T1TVZ1z_Dmn6i3YUgDrPt-_RVs21d1Wg8HJ07Dvkbr45emfi9JvCPevQIzo97EwqmK_PnY7XgERUet-uhJZlc_EJVtzylAmQsQuCggd6zPEODw9fRWMk-jqTSIHCBj5pwhq0XOTN_zI2oaBLjftY3KxftHofPMtpqgT2xUEwtj6rYyDGgqprVBP-mFZCBMLWwNe0J9Ny_gsxnS9zrCpZHdhNnCJPiowkvdRGrLPyDMeEAbaujQGLksugyK0U11uno7LzkKW8YzWpbfNaW-N3qkyOleqd5Oj1SwN_dDKZ9AI9ZkSKUeM6Nb7KIBpCb9lhr3O6lZd_tz0vA3qN-daablrGsaxHiFwZTdXeEvvEtXfFTNS_MS8wioIODy1IYqmmGOuYA6PcgAtAfrZLUb75GONYwlNGqpdAtdwWLt0a3sWQ6yPx_6pmfPm5jAEeu94At-pI8HI3DZwYVKpJtti92paPBB5qF9ShVtpX3wfxQTqMPchnKl3FOZqPVaK_v_lFsQ9tGwPw-oESt_VHwgmGivSUW0hFDi2oC2ZnBKYYctWXrAW0Uh6beRL2zp4VDZmHSjxkkSv6slSrernWVo3IOG0Zv2IeWiBIfy7UvNLesuX7GO2W9ChV6zhju0YoGFdb-Eg2sfQvnuTrHeMoO1QlN48c0kyKPnGRNIWOShl3HSJ0OErIhZxu0B2nVatt0J4rvNwvLuMd-mjizlu4CHusauSKvgmAgOhp5W5rXdwU5dlxeS2rakKzgqkxyp81928vRKvWrXmFLBrJcd219dcb_E4B8XAuU_MTrboNT1jzP5RUccroRrM17cGAH1SQS5cBN5_0Bv8g2r_zmAXZ1siCpukQxvY7Jq5X2sPDHm7chCOxKYd8WMmoAVkPAzPkIwKjXcIS9OxXFN9GdWTgAtBVCmUYk904YypFoavLmkrCBN2MyONXhkgSnn1ik6HlT1u7pj0H7sH6qBfbiPO9Q34MEMG71aDMxEyZvS-hO91B2OdLlKwaKOhukW93_u-awFxHHkBG-sDR6AWlLynmbkZf1jv58oqU1BK88A-Gc4OPM4rx5MWH1PiLLb9d59JG-zkVFEphVBM2d0o_LwjwSObRSE2IFZ9lMLHC2Vd0qDEgBnPw3rV6OFmxkQzvFpEYSrc168FiHMsbg7y9WwTvR24Pi4GWcmrIak5oACWGCbgXz84E9qq2k9Yy5jpXtLygX5pC62b8acZO21CnnHYpIO-0DvjIBT9mVhCfVXTyuBDOVNB4JPdNbcS5eBEm53s11b2gPospZCKPRkCjmXm6U9wyu0NJd_wFJS3-aPWRUJXYU123xivZlSsjsADDme1Ts28p4_jHbvalrDDK-RF9JdgsDtzJgsGnRF01eGegjonx6z2-Kl279sIhzn5AhQbaVtwtk0hTjXf2ifE0iO5HquURoiB5fXYBM0hCRIC7-dkHSxFhs4iMhXGAwNx-fHckzjvd4t9yVsS7pCJgyfKsyycDiwEsuPWnig0q1Fy6OSC0sVXCxAEOJKs8VdAvM596rE-ILZIoMyur3-2a1zfNOSzF1XvLT3Ah-t3LjAKpH0p6O8-w4_ESrWjmJEC2EXssObBwdrDR3YFd428BNoqZJNzXgDfUAIAru0HbHduYEEtrTy0JfRdCxrUolgpXtxeEasjzW2GxSEGtqcnecNBUXXgz284O2Jb56EZ3fXuPzZz5hOthQve18-QvNIpk_AHp3_obTPQm1cIyoCDI-OjFMyyyMhldMfh9Zy13byRmCbJ6Y3Dz811ju4Awy6Z9RUKPv1bsfroTWTrWTIp63FxlwkCt_Fou77uhtyFIdQ38iKGdUAk1GAlGsqZP0vtbFtmMKP3UQruIBN7NyyC1sx69HB70vNKNEP_LBvM0K5AU7qWD6jS0cG17Y23-0GJZl2F04P7KkocDsJkjIx4eoOASK6w2AFibM997vvhy4nk7pwdcFPd1Fy-AXC2FYX-kjd3s4zZe-_uc6bah9VNrWYNTMhfN-K2_MmA4gBhmtFrV4tUp6MJPeUp4QtpSybv4lpAdHHK3mwPWDp3h4_goPm2ZUGqHMNOMNN40_EIL-pjCVP1eIjDfBY00nfA_kELVpvgx-ONkAbdb8-_u2IU0mWOKDOX-HIOwXxaJZSzX9AbhJySJbw85-9AdUVj4K4bEqJZdumhn9dPxbKNl21K4UkwMYMRHx56P6OeUVu0NxhAllutgOiKjQdZdu0CNrxatvYYs1jFYA32-5XO9QPr5kmznq4N8410WzFn08l7cqkmuuOe5NLl-B_kYNIR2E0AdANAprVGTDNIsGJMd_DwFLRy6VyTbptQwLxji8gMCuAtwTFyPPZiRmbUpTzlKzlNym7evz7TvrY_5r3DYiJanvBa-e2qQkvgRIxyEeP80xaGvqm--w3nvZzSks46BTu0v8N1oTCmL5_0ZlMp2OztujZaYURFAKXpUll-nTEwsLVa7r71NB7UUVlUUDXYmW5RecFY_b2bWlrTbEBphTNscqVggdwhXc7WlHGVCkRKMl8thFOF7olfV3alb81YQBQiU-WWL4SwzqWAuE8FwLXI590fFlvepBka0h_7b1MEzGEuztQHxJvbj3IK1dPVhHPOzoS0P8ugTmeFg1NA2CbJItxilo6wDy_4-U1dA-psFvExzJfid1mrQywUnHdH9uhAPPnCn6ZvNJxJpMVsLE9n774wxtuOpNri8UEep-WCd964FZ0n6arixIuttsuL7WZiL8WLLSPbH_6R4mbVYiJzBYvpx1H5EDmLI7IS-BaXf5w5HIQJaEKuo9q3HrdMnjTLwwtC_N5Q3YL5w-I58f1fQJ7NytAxQqg6NGB8zqCEUiaLlURCQGI3j52hfr5ISkvAgpgmZslqf-5dUe6RB3txi_aiDb-1NDqHz3_9ZsZEgqKdLYiKNMkY6IIcv-CHBgK1ayU0w6-Z2oViU8QG6DNoI4No_3w4IPYi4fG6HvvxEXYx-fdVU81K4tQ1u8ltCxLsUL3QTjhQnfAD1wzOaCT6hQW0sz0X_YRMmtmn9eRyHBHR8QfcVHL705SHmWresEPnB3Z_ta9G7BoQIjnd8NBDBz6Zf9r8Nfhy6sx_iS_WhW5t8coey9kjCbX9JV3DHt21Mq-HkJrzBDdRGqksjK10Pl6pcbX29epQpQOspaaXSDpaA9M_Z2CBkiJnrhf0jxYQhjJWvlYtPu1ShF-iCosivDLGSfrAGpTMhEE-GJp3vD6sfmzf371eX6ncOWSPsm8eTMKnvBKBJVr0m8ENj01rzf9t2hhLTrNKq-Kzsn09eUJ7rB7uSZ9UGkqC6mbBVtJ3cMGjymkVEuu3CmU4ydS0DFV8m7X2f4zcN8sfTqB8L_W86yghtaOHP944Zs41YQ3AXQz7l4bx_HcZHdmTzqp5v5vDXf5xIYCRPHTK7OPlLI_q6cPR61Jt9akPNpubU-qw0aD5GR0nEl9jgS-UQUnuD3L2B_iuDA8Uo_LEQ1r8Cp9GNNqM2OfsYonZo6jVheLXkQ94EBmYZ0OMEGsqY5eJn7cPyZSodopcLdQVjzCI0uBS6m7WAI3yPiV3-oHdPHF5OaM2zHqIHHFyfHuPv4ek52u1oJ22tkNYa_TH7zF2SS1T6L-M55gYGjnogeuLkmjqtx367GZ1XIn_3YQfIBMhgg_Tm-x8L0_yvEiSr-gGYYgcxPm0")}${escapeHtml(originalContent)}${__xT("0xzA8V-g49gY74ap8yI3XepaDPi0xzEextPADZGkfXbCwFtq07GQoU-kyKg_gesqdtEbs-xwrfLSTRkZkzNSjkYk01kjhQA869OOYm2HmLrWLax12FPS6IMzbgDcrdbzOncunQXqUQMBgIZuDteE54tHYSQ-ulKvuMu9gfxuOWqoSUg4fJy5qe6v9LPxuoBMjDCccLqpijRfZ9boNo4-ePl4WOtZjMe9SLslaong9WtcRroB96AT6P95KK86AQ36pnu8LO6a0BfQQ8PtYQMu7DJjWQT-KvvWmY2lX3UAX8Pv8VAGXbjBk3ZkIfYx68Ujp6_wNwLpzkebe9vn6oebkbplNY-6Bx0ZJT37A8GPRJ-lJuTA07_ZUkEl6sH-7NNcZtUv8ytZ0mlCNVbLxsTTLFdgTXuJbVav__K7VPQgyq8bYn4EH-savwLMVivOQcaLPIQJBtrUL3ijYJPREm-EFejlkNpK4KzYSOv-_1rHkha5Be9U639-oNWOC4wQPPTH_bIuUcJ6X-qPr2aOwbb8m53GyuvMPJ6GAMG_nQx-YY0HrbBL_-cgej33Lz6kb5BoZzbn3x-Niyt9Tda-yFdAILdvVc7-bE1WABtKgaq0tdH37Zx7Q094f3ZW-MzbUaFSJb2Nd9mb-ibzq4Mj3fWDVu0WxLBV982RbazdBHpakTyZTUPCPCf7W2eMwfphjfSf3OtOW_Q6i80ldxIYHfBzFx_946gBHjw1Wys7PFaJBB7vEjFCkQ1wWmTnNj-EDX8rPDZw94ZEhr3YcMRCOOERwuu3eTf03p1JldFY37d9eGIc3BRtYaukGd9Tgl-FMvazgmpib-gA5WgP-LfxWvhMV9NrS81osJZDtwFOHShAE_TPplMYDZTNRpA-cj7hP17IWnNZC36eZdfw9h0JBR9nzlOSK4jTutI2CaGECgmsd6_zQMv1N6ICw1ftFvXph9qOZkMSMLJBX0GxsfOwVfrXCo01SPfoiuBZQq3mW1DIXyQTKgCKcmqm4Yb9nDMMUrpLFf1OCRdHop4mMmwJiFnnd9V9P_Y8VP0iyf76UQ2eUv_7zNocitdU8E4p0cxf-lkeNZDpPEOeoCUoyAxSGuCH9nKnlnfNLYJbQo5J7PDa8-2Z4owsP899pdJL8Reuh1Xv_MddBkDsjA6AHUl-zIuJ8BkZdONdUBhYm1pPA-I1cRdUfvMPZLdwRbkGnozi_TVZqR40MFmm-znDijbfRGcGZp9aJLRr2CN03rVqbXRddIoccUcpHHTUOhRdkpHiCRGRYIeZ8PcoocfXDc98lntqqxzjWswtQXPsnlQxAZcxQqre5j4Kmon5DukOnCz7HfRcG3M515NIJOP53jzlcAj8maU-DF-HN3nkuSBtHDQ_VvLrksKFSBb0CCzZkm_c62zzqptfU1KWGJa0lZ01J493_ZqB4L1sXjbpOIob1anWJ0SV3ZVBIXPOY5xGd9YfNWdNogiFNPGxCTZF3dMr9J-16cobbubdgRXIuqTHOuIqDCDmM7A88fmU4_Si6c2roPXxKe0urvfpC9DgwW8_ypZq7rpoKTo59iTKbnhbP9cH2jEV12U7VWTw5286ilLLIr4yXO0rB_68tt4Oq2dUcJnlAxYp74Q3SX73o4tZxwTLOmF1gzcRmsgyyU4sTE3gFKJ1cCystbo5EkOKOcqsGcFSsUUOJeHaUTUtjS9M81ISQdsJNps3B5e9_OrTXNYLvoFDMeAoHIJmo3DoEJpkp79ds55ucVP77WW8uqDiAjiRu1Hrb9qxqB0uH_YS1UXuFSrPGJPzRP2Mn4dBEgWAB96J8iXQM95eipZ7gcZe7VYO60PU-kNSPL9Nh201X6nyDbIfxejz02zteZicPhQEhZZBR1tInyRqT0eRruC59nOOxIfgoWxk1G7NwOzs5ycH-aOz9UCt7rkeDMcTiQgwebZt2Gnh8kWIxRL8jVMhIGA7a8GUy7UDvjWBWw-S2GiaYIoBrOytit13db3RiI524GVgxGWYbHQIMQTybgurHipnF8mIy-BGaqRMZ5dVMvBbdgKRzVEVN4E87Bq3Ae2HRdyQrFOPNxR64fa-js8dasJsbHLae7G_3jK6_YFZu6vh-auUBthWAJ8JfbzZmHz4Flw3Z3zJSonyRZKe5Rpu6UV5cSpbuBjthos1O0aryhIus3bKW9o6657gGpYNrbcEyEtOhpAtCz6MogDSnwUYR7s2ht5Lh0c5WhUtgtscbjpDkiX-2RJcjpCNseCsPmLFYBzEb6kV65dnC1U2DbLyOi7G_wZJFfMPtJg5udtfhC8fk-52p_daVnq97Xke1-fVQ3-dSzSjdKez-Z1piHQ0HxGGpIs3_JPiNSNNrP1Dy6sLGqjtE7xLQo8stC_5lKw_PRTvlaTK69Y9qwo-P3t9g-hrNoq91MerufA3qMiBtc4jidAk7BjqJ2eqG3OsmPM8e3JZ3_oQyawCefnf6uTafBAuclCL0jPVaij61Lo9ji_c6DKHnnjMm-H7fm8TXvoi0EfSv6LHKXD74HQjbWm-IWVof6N-_lhTffHAgjoHUmvP8PGJPERRSLcMM8GyfEdVMSPu15cqnalfwuD8DiwHZy03AU9AlNwB2wq6vgUFdi87e4jTGKgzn4a_8z5FGzabHhPD4M8bL3nMC0HtaNNuHDaqExijp9wlSEZISRSb1mt-HR6dSKN7uceCYYYIwNjQohubexu1DG1YS5IDl_RAZSt5vw33mLZIYs_O_WhKXk8SffcvztOCuPJKKutvtozB1y6faMo1JJFdpzw_mV5gNASdOeZ1_6zhhTB1J1tuhx0xqxlWxZzI54XBptJAoF5K2LoV8nCQu2NhYUKMGGlGU3Sclht6ljJwWEPWVGn904CzgSKx1MUZY1QnjylIz8HRi8O8hNatz47y_AOx41-6_x98S-sAuUJgiGceXogijGu5ZS2QVbTJOBzeFMB12BLO6a9PtOUqturW7fTaiYd6881vr0YT05zA99vXKsRt1zUAUBWdPbsNSkrpdhqpWJuSsWaZVPAhY9LB8_3VkWQn4kn9TKQ4__BuNlFDslW-gTapRBISvg5FhL2UKnHA9bNbOhOvO9k8hAarjOqB3TqmgPc8fMNAihgMVFjoiVOIJJpBvfPh7vP_gv0sH5yiD8NP_jtjPodegLTgy0VFKt_F0s7WdB8CxByyksnPCooA_zHPpZ71G657BDxZxF2FqEF7GVWunBkJSAaixilrVQceAoU-xjweMjzIHyvyLpFfQmBjeupea6387YA2BW22aV_bXqFjsf0lINjiEULW_U_-oO5zpNtJKtgkHCekO4ZXNxIxK8K2gyuFWn3p95GSn48zjO6WeqTre42xbs1O9afEl8uoD0Sj_-lUuFW9d4Vt8oSQ_vG9UFYjnSRfDU6YNApPeW7aryHHg6U3jLBRmMSKgzLFVV--iSu6lmPZ4kA1EXg1rvSbeKUs9GYUtPmAgUe6y2PZ-hMGlTbsexev6h2GITSJL9ayPNx9KJCSVL5ysMZJmymNxJ2dxt6ak0XA-AQr67lXB7FOuVFDjdRRWNwTfgd4kNkDvEHvR5lcZgKs5uOySwgVE-SwR-nhvobTxrbuO8eE6zRlt6TI9S9W_lVE4LXEqrrki-2jeUG3RbAyiaa0TRSZJyljufPq7nY77d0HL2DGEthhmkxaF0OsaQfHyP6isgAyso6vENx3J2GgIjCQlFPHG3OJJjdEFUKxv4fDu8m1dfptbDk8Ui190VXu4m-gig7VDO8idtzCs6sLLS7gycPENHoEUFx0lKwI9nAJVBurNipl5ikwnwyYONJoLtHmBOp__nd-HaQffcOLU6kqUKRJHeakWz7jTj56sVxe-xV4s2c9WuD2jhtJCNU3cmFp74s3byym8J7i7kHvnfeqiof5ToI2szd5wVx4NA2YluqKYvP8OaCueNOtoTDxvfafhM76xJ6wizr783frZxomv0DZPJFpd9UB2wzF-Jnli7LzLUjH2iBuU3V7CJfIAo-yBDcieUm2McIxNo5GoBEz10RYOpSKPSCzp61zk83bUeFWrMNJc7gYwsZaMcMi7V_ZnfRyaYPqiAQt1zrJXkgHU8vfM9QdrNWWtyfqYUcdmuPZnjB2MD-Ks5vjZsQ0MkNyCDfQXhhpNT6LQQrL5lABHkysVTqTsvIq5R6cZvIRFZzRZYQSbtNKzClGmoIKCTlzpQDJRT7YH15LrcVMBQ7Ul6eCP6O6kbW7Mm0miGKZx4R0yU5FS-gPBc5Fl4YNPf62p2fNjIVVKLpSONRK22yqQnMVl0GAXq4mF_W2y8rDSgXMkCaRJ9SmE1FmdgAiF7jkhG-BfcCxN1FFA6hJTICeQn3Me3K")}`;
    $(overlayParent()).append(modalHtml);
    $(`#${modalId}`).on('click', (e) => {
        if (e.target.id === modalId) {
            $(`#${modalId}`).remove();
        }
    });
    popupChoices(document.querySelector('#zero-inject-var-modal .zero-modal-card'));
    $('#toggle-inject-settings-btn').on('click', function () {
        const $container = $('#inject-settings-container');
        const $chevron = $(this).find('.chevron');
        const isVisible = $container.is(':visible');
        if (isVisible) {
            $container.hide();
            $chevron.css('transform', 'rotate(0deg)');
        }
        else {
            $container.show();
            $chevron.css('transform', 'rotate(90deg)');
        }
    });
    const updateTypeVisibility = () => {
        const varType = $('#zero-inject-var-type-select').val();
        const varName = $('#zero-inject-var-name-input').val().trim() || defaultVar;
        const isWrite = varType === 'setvar' || varType === 'setglobalvar' || varType === 'addvar' || varType === 'addglobalvar';
        $('#summary-var-name').text(varName);
        $('#summary-var-type').text(varType);
        if (isWrite) {
            $('#zero-inject-set-options').show();
            $('#zero-inject-get-options').hide();
            $('#zero-inject-var-insert-cursor-btn').hide();
        }
        else {
            $('#zero-inject-set-options').hide();
            $('#zero-inject-get-options').css('display', 'flex');
            $('#zero-inject-var-insert-cursor-btn').show();
        }
        updatePreview();
    };
    const getGeneratedContent = () => {
        const varName = $('#zero-inject-var-name-input').val().trim() || defaultVar;
        const varType = $('#zero-inject-var-type-select').val();
        const currentText = $('#zero-inject-var-editor-textarea').val();
        const isWrite = varType === 'setvar' || varType === 'setglobalvar' || varType === 'addvar' || varType === 'addglobalvar';
        if (isWrite) {
            const shouldWrap = $('#zero-inject-var-wrap-check').is(':checked');
            return shouldWrap ? `{{${varType}::${varName}::${currentText}}}` : `{{${varType}::${varName}::}}\n${currentText}`;
        }
        else {
            const pos = $('input[name="zero-get-pos"]:checked').val();
            const macro = `{{${varType}::${varName}}}`;
            if (pos === 'top') {
                return `${macro}\n${currentText}`;
            }
            else if (pos === 'bottom') {
                return `${currentText}\n${macro}`;
            }
            else {
                return currentText;
            }
        }
    };
    const updatePreview = () => {
        const result = getGeneratedContent();
        $('#zero-inject-var-preview').text(result);
    };
    const doInsertAtCursor = () => {
        const varName = $('#zero-inject-var-name-input').val().trim() || defaultVar;
        const varType = $('#zero-inject-var-type-select').val();
        const macro = `{{${varType}::${varName}}}`;
        const $textarea = $('#zero-inject-var-editor-textarea');
        const el = $textarea[0];
        const start = el.selectionStart !== undefined ? el.selectionStart : el.value.length;
        const end = el.selectionEnd !== undefined ? el.selectionEnd : el.value.length;
        const val = el.value;
        const newVal = val.slice(0, start) + macro + val.slice(end);
        $textarea.val(newVal);
        el.focus();
        el.setSelectionRange(start + macro.length, start + macro.length);
        updatePreview();
    };
    updateTypeVisibility();
    $('#zero-inject-var-type-select').on('change', updateTypeVisibility);
    $('#zero-inject-var-name-input, #zero-inject-var-wrap-check, input[name="zero-get-pos"]').on('input change', updatePreview);
    $('#zero-inject-var-editor-textarea').on('input', updatePreview);
    $('#zero-inject-var-insert-cursor-btn').on('click', doInsertAtCursor);
    $('#close-inject-var-modal, #cancel-inject-var-btn').on('click', () => {
        $(`#${modalId}`).remove();
    });
    $('#confirm-inject-var-btn').on('click', async function () {
        const varName = $('#zero-inject-var-name-input').val().trim();
        if (!varName) {
            toastr.warning(__xT("VntNFEJ_FJNNpmALja-UjdDj3Lh"));
            return;
        }
        const varType = $('#zero-inject-var-type-select').val();
        let newContent = '';
        if (varType === 'getvar' || varType === 'getglobalvar') {
            const pos = $('input[name="zero-get-pos"]:checked').val();
            if (pos === 'cursor') {
                const currentText = $('#zero-inject-var-editor-textarea').val();
                const macro = `{{${varType}::${varName}}}`;
                if (!currentText.includes(macro)) {
                    doInsertAtCursor();
                }
                newContent = $('#zero-inject-var-editor-textarea').val();
            }
            else {
                newContent = getGeneratedContent();
            }
        }
        else {
            newContent = getGeneratedContent();
        }
        const { HistoryManager, PresetManager } = await import("../qr-snapshot/state.js?v=1.1.20");
        HistoryManager.record();
        prompt.content = newContent;
        const pId = prompt.identifier;
        const pName = prompt.name;
        if (presetObj && Array.isArray(presetObj.prompts)) {
            let targetPrompt = pId ? presetObj.prompts.find(p => p.identifier === pId) : null;
            if (!targetPrompt && pName) {
                targetPrompt = presetObj.prompts.find(p => p.name === pName);
            }
            if (targetPrompt) {
                targetPrompt.content = newContent;
            }
        }
        try {
            const openai = await import("../../../../openai.js");
            const promptManager = openai?.promptManager;
            if (promptManager) {
                const stPrompt = (typeof promptManager.getPromptById === 'function' && promptManager.getPromptById(pId)) ||
                    (Array.isArray(promptManager.prompts) && promptManager.prompts.find(x => x.identifier === pId || x.name === pName));
                if (stPrompt) {
                    stPrompt.content = newContent;
                }
                promptManager.saveServiceSettings?.();
                if (typeof promptManager.renderDebounced === 'function') {
                    promptManager.renderDebounced();
                }
                else {
                    promptManager.render?.();
                }
            }
        }
        catch (e) {
            console.warn('[Zero] Failed to sync to promptManager:', e);
        }
        const isActive = pm.getSelectedPresetName() === presetName;
        await savePresetWithoutRegexToast(pm, presetName, presetObj, { skipUpdate: !isActive });
        let freshPreset = null;
        if (PresetManager) {
            PresetManager.invalidate?.();
            freshPreset = await PresetManager.load?.();
        }
        $(`#${modalId}`).remove();
        toastr.success(`${__xT("uIlg1pKDUehmhHHhAM2")}${prompt.name || prompt.identifier}${__xT("Y7LOLy8GMP1itfb8")}${varName}`);
        window.dispatchEvent(new CustomEvent('zero-content-updated'));
        if (typeof onSaveCallback === 'function') {
            onSaveCallback(freshPreset);
        }
    });
}
export function showVariableRenameModal(oldName, presetName, callback) {
    $('#zero-var-rename-modal').remove();
    const $panel = $('#zero-preset-manager-panel');
    const hasPanel = $panel.length && $panel.is(':visible') && !$('#comparison-overlay').is(':visible') && !$('#zero-quick-editor').is(':visible');
    const $container = $(overlayParent());
    if (hasPanel && $panel.css('position') === 'static') {
        $panel.css('position', 'relative');
    }
    const modalHtml = `${__xT("qt1RVUiILowduSC5AXLRcD0IT9uEkRO0Pdv1M2hX46OR6MJaUj6mMeltztsY0fEGYnNVfQFWLKIpDzv0Vx3iWHAHl3kb52wZH-G-CNUfjJrREsexIQhtDYgSu0H3O_2VyF6QfIr1N3pAPuG4z5FjtaJokMuyAdkzF6BxEaXwf8r4CAE8sJ-srqRMVm0KhRJEdQVsMLXXmC4IlxdI_UYEpD2ULcn_B1RgFilhOROt2q-yS8pn47IMiVpyzG8mkggA4cRrDZk_HbYRKv3oGYjotfNDogLuUl6F3VkyAALPP_r2Kt3rCC0vk4noxQ7th0dWzjzJaTJX-bx-K9lwqwG1Q88S362vn1qH5Tn6FbbM4P4IjysVUKSaezjU8qliSgvCWxReA8fvlxhG18OlDmN_1iARJ9RzC_iGuOIifSSvzhu4lsjQJtDtVN9hIAsfsIVsoxDlC9knSnaoFyVUbTVE-YvliX4aoPs9yp2eta1H9JY1SYH5tLPgrlCTZtKcRNYGihrlPZ4-U1RqWORTdT5LN6-oudtR1FFWQgWxF_Xxb3bXkMwNJ9VUh4vYiKMzA8_o6zbFbkrkB1rOr9mZ6jztBkVBtSuV4lz34RYI19t_9NMJYOXQm7YTHEurPQ-RIerVKK-XwJzEf0qC9n1AxZVrGFhuOZ45aHhBzbnwR0E3NqBaOhjaMD9u7zHgSKfnhoDflON01uhvvBUgcIGJAE6-3sNx9S0Tpbgg-CQtX1akambmubGVM-duI7oLbSiHVWBAJOSdybk7WZn5YHcQ_boSNgnxSBXI6iyW7BdOp93kBXoI1bl1kQa92hh4TqfRxF76rgoEh3Scy-f8SClyMc9cgLcXSNREWoVy0TtIiE4xX4Kl64a4hqQ99gsxDAQ1bzZjTHz67CYCVCt1ZSTBhph1ZD0hCegV_NJ8_G_3P7c4NwStY4zhEfG4cRzyeVYKdI3iazLYekDUgd3jlilGXlAiBNBD6mUJSJzXCbY0h7eNtk4hwhlI8Ix_aHDJuI8DMT54OC-_y-tBheOt23H498DT4JMX0oUFTbr2R0qMUcgM9be_jkYBfqpOLm-FjoMWZjiZ8icMh2MH_7AAj0f4KlnxuewXVqY-30j7kOH9aWCZ4l32LdTWhHjg3mFMRaKdY9GiwcQ7TF_mm7z7xHhkui5I-08XYV3enfiwr6b2XmKgGc8A9acZppImSTWiLq-bvkflC0Xu0I1GNiNX4vFHx1e4QcTvrVjPj266RbYAZcyDCnUSMLX-XvcCFQuVv9OMfmaflK4DWbUJ7vgwNUWUg6AZfoAmgG4mAcLKNMRQz4PsiKm-CyhZddY47MWhRiJhKxj7E8o8DodP8ECkERvXNbgRXwyVKRM_GL23N-DWipnbWCuSWde42NtcQxEYG4LpBDGFfha1qa4v5TyPhOmrQFPkCGKqzVHovCgBXN2qSJwdUTClpxSDIcME63ySr6cn5RYzMc_NPa4GhLTm94TNmciuu6-VNnm2IVpEpBssF2pTnzNlrAP5WrhcLcgv3cwCxoZNOyIjXSt0nrySu9iqj9G-SVjeOp-NPqnMREgaLbnSdPWOCK0DGRzllKpyCMb-yP9vGpo9fqoYsjFoiIGr6NdfyxXfBeaqRmJL6KqjZa-SSy9I6nEpvMrQjyVdWEC5Xk6tBQVeUgyZS-_gKzpYfFn3Of4vh_qcs9tMe2SiVpo-PxSp_WMSRlgPIprohK7ytKLJV_hUicFe0eqFb3UNapYUNIEVsOLUEzovw0Ke0BR5yq2VVnTVQ9aVqVM7nnJaOD6WGhs1XTYMuiFIYIdbF8lLhX4_D1naR9K9zsrM2QMkf0VMLOOFH8msrKILDWKZvEHf3k5R_cMoQxx17s1lS3wlPjSgRq8z0oaUCWQeC-mwLck07fOyS6WHdO0LsNLjkVlKD72zH6mdeADi-KSvbSF1ZXgpnnc0xp279STzi59BoVkfpC7pVyWNPcms9WRCIFhD-XfUpPGvlClse5Zc5XPiYNfTTJ2TO33sJHeyu0IOs_f76GvM8w2c8Dmx5jCVQvTd80aaOWyxuC9PNnYSUCMlW6MsIKvpL8pE3kxBuEi77WVpJyUsoTW1jSqR9Ia_q9DmygrPY_FbqtHIdnrXR96R__PSEeUgz_CufX0bGW6uqqwFOlEQRNgki9D4deWDYybgh51ngH-gVDMkrho4vXGfsj70FLgff8HvkA7N03GmzWjG_dPlZ44PtThSXuE6E2o0aiMZnDJvV2RH3dpPz9mNi2zE46JdW4nrbiiNNDMAl_Q3baxWJbNbo-79ZUqEDvpj1ufMaNepxS0Xs7gEZ7VukcHQ5ty7WVWLLdmGvDTZ68UQkFgfvyIDLWci_tSJQN-sIWeMd5g0HJEPII1R9IG_p9U0Albi5pCj3184b83yNbqMXPtNoIE0kyY-l8OXGdofTYYZWwkT0WR5_xHgA8-Pc2zzZ0K1kiV5A5ixhiHOu0nj5Oi2xPIy22CbHV5Oj_co7GazPZLzh3OePgYVoS_fVgN5gGjT-JX91ezY10etKpzcOAsH2QXBGNGFZvdTS7b73QYS96rbaPBjzwAuphJi0SAQKOBe50rTIxwcav_ti8NpZ8MupvFeM3lrd4co_pvBB51i1L2YrnksdOB7TBfQcFC1GngU7CX8xZCtoVzHIdgzOEDBWA9eMIsfV2WtW0tcDpDOn_sXSFCzAWnrlHdIwQxdiZk6xrel1ZaUzxjJFVhwcOXTTaH2Jy38IXoj8ScelHE8GLKMB42D2rW320QriJ-t_7zIkgqYvLg4OBagwNSBXhmn_Up4g1qLtBMQbmYKI520gtlFuR_3MdrFhhklYml91EdJjR6ggV8dYAq_J_L00-0ujlBDVFFfxp31ErPOVsBXpGA2Q13Ho0s2ilEjH_tJ2-RSyKocSfFQvXemOC1kCMrgTIFucZlz4dHxg6xKAT93Vm2n5W3aL7zEtyrJCfZL4XRgpPQBLg_tjGpKsczdqprGEzbaDb4CjxKi7hvQsP28BNaP97RJhzsHeUdzxJHRnh8BuegneOgnN81rHnuCeRD9St4H-4wmvAyPHg5y5Q0VxJjnXS_gTsRMdHim-VuqdxEmJ9-KqXTC7suOVJ6ma08bPud-IP8rNwS-OZKcZyo9G0TwjO9_jkhKYuzTOQEfe3QDVs-XXIw1CIRPHms6TviMHNoajppg62HxuTgPO6NrkNoPcMIVq87LQRWVzE5KyTBasRSTtciXwGQWHKkxZjQ0Bt8BTiY-pMZX3gLamarSoCkt4mZrA0pYlsVG1WL7O6_u_eDAwU2OUmoLMwDWtMJ6jMMlqAXAlFIF0T9_JAqJURHRm1PTIq0okuDUGH6RzrT1ZdjBPCa1fCM9ObhaKJgtQOMNWry4y_xzZgrJ_2nGdG4Jnvn4FWT3vMLWr31i9Aju-2X-OzWCJhZPrrwRXlU6aBAFCYeJzggi8ai_HQJxA4Pek9qU2MeTdIYc6IT7a3MCLrYuGtigSxlY2Crt0iCeKmzqnaLtjqQoS6KhS7M5a7UGhicn2QXzQgkh0xeONHGjFuHlE4mPavfVRD4ySad5iVTlqkppPE7H2ddcQ3CGbHhZJTIW_TLSqRwV6h3TF0ZREtm7MjgoIcxMPhja49IG90ZdjLdHj5spH7VqTa6oTGom6WUpsjs4Se71FZ8o_Kzr0TJb6QuQRrEdJ6dozKK3u3gr0xo5--ARI69A-hET9ZMqJP2qfk3yoDy1_JtX7PsGx5lY5brTfy5hPIjtcgx_pV8yzSYE3kIt3Tz7p21HetV05x0BvGAec3FovPwy1kASM8xrjFqZIUnRgf_zycyVTGuwHRsG2mS86XYgfkatlPKYaq7ceSyLcuPiH_wbH5MaMHTrbtnC71q5dnuec2ozXONYdV7DJfYtKoLqf3CldhvKZ9epcB1IQ8mLX8qg0mZoJxzWZLSYqy5TrDa9x6SaRoU4VDghVU40O1wpzpsFlSOc3bu3Ik0RYjhU7eQeD4iHF9R46vjYmfXzvXZq2y-_gGauTHhecVCB717W2JxG80wU335LB61rqKlxNgGib0C-8fPLbSTxxEydEPk1wV1rYIImovNEjlkzetakvcD5UTj17dLEb2Jq9S5-16PRO8DbdTGyuISe0asJU1Haaxy0k1cbUKnELNk2WnZqPMD1VjgTd7HXy5whzicHRi7ZNAOQzeBW_ZPNByenSlbXfpqgI71xY3VQNPGowUV3WNoP7A2gzCaCKZUPwsdLtLoIV4M-yuhvCvu-SFTrUW-8u-v_ELGF0_K7fL3CPINRisg0EO7AkMxgfBzG_t5qbwjmBG1_mIWeUh5va3mF3fokRTY4mi5gxDVrE9ZjcoKdY3LkwUcHMq_trvSULHHoO86oliW3MJMdigTZkPS0vw4paAp4JYLG8-MRqzzb1ys4YYMij5b5H2JHEjlg1ITYImp-YZcYjxICPqN4-RCNGEEsgE-QcUrotY0OZ3RjsLdau-6MJQoacZPFWvqOOBHcQC3I59VlMyqq-n1u17q0FbfuwyOrkuskVK9mwf-T0ZdKK41KKaMx349xoB1eZXAIICgam45U9P-BkGxUQ85D04scDjKy-TqAsfvgZFiIE57rQC-worXZdBoFi1npeVUvmLX1g1hFZ2_chUacdKvYIsxaVnv6Ej0FbeaXK6Ixl_Qlzb9yTKtFin8BYUP0FVgNSOCz2uNwI4wIj-0Vnrnmu9Y0lE5s4mDfx9aIbLL8s5s7L-KeHQGU6UwsHCB9AqdVameYyWcmwEujgRzSuYw86mDvwOaUFfRzX3ByC08YHveoOmc9aNbq57nvao3q-MRAbM76uHxzSooBFBFtyTY4YbO1DCGDeLC-RgM2dm5wg6K_l2TTWY3yFMRqdpWwE7BefrDSMzY72heNLtHYNPjunjEfrt2M-scafjtXj9YeJg1BEyWtovJQVKd50VWNTWDaMGH74JyxdoZeYGq6Yt_RFl3V9tJW9O7F9wUEV-sNCWakwIsDdzuQXBzUUYrFmwiB1BRAZ30Qxby42dyTKp6Yc6gLROrCwlKiswqzPQtsSfMZG6YCK4Z7NwaEwO2cazH93usZrbkCcsn35JwwlpJzUYkeNnLIbS6M8qCOEqDkPyFPG_jPF2z88EjX05X_cr59TY6FJc8WoVX3rRP2mzuvluuPR9qUpYrr76a3OQB3e-YNRqxxNzoKCtIvgO5fQ7DN7rxtO0URPdK7K65DzItxzExWMTmtqNPIgTySDYGbLKHxCeyKfHfZJHhdu9ueoLqnnMumvMNZ7bzoMpYKgyABmD0PBW4dC-rIH5BJ7GjPWRcTnhv5touohUWW-evRyme6WTzt-_S7fPE7husorKnb45gN1aaemzusDbTB98x-3LKwaqn6SDqhlEa3IxJA0jUbZCdS1yPAqxDrHwVzYs4aRK97c-k_EoXeFYlgyxebj2ianO6IEXYwjJdu9K8kDY6zqlUWGhl-n_njds2xBozeVzzPKPX29lImAkyzLSbaqzkGP4yQXjeKijOHFLMiu50yyFAZ4oWauTWLJMpNRZwGP5Iq23H3bkfZ-vAxMW6d4D3A0GlZPg5soMmDNrecaYZwQh6WRj7ub4nzfOsmHKVdo7H4tFL8HZHBfyVLipLBf2yyInJ6qGygqo1uizs-5Ry6UjZASN9oA5ZI-AcX2H31h_-tpNVsTLUC_0upvM9g3gkYfuXU3L6_rA5qqww5YBNOkJ2QhljWfdNP2B-s52DmmzowHtU_7eeWS7HxZynkUbOwIDd0w0imrh3RbvyAXfNOpg0LO-rIpgnJqiP1c38HLiXsZhFgRhy-Z56sQ08yQV8aoAR5lfvNeJAN_c0Za8KCN8DEGyQ9HysbFUTAi7L5TLxFrQ1t0jPk3u1gheALDJ-TObqv8gdtyvoZ14zuH0-OgTd23XHV2_03jmBEwSRR6Cc6rTMPp989WdSs2pKFrmoMH9w5JrSl8U9RGAtvMHYU0XetK8XIeXRlCRdcOteIypijQLiLXOxV23BGLf33JGOCTuC4lxpiU4YrJSJEeneCrQD-Cgpv5YrUk0TFDnLD2u_5VLPmJiZBugkHa1qC5vTRk8IILVJQWNgdX_i0w0CKJX9K9n0PaS9uyXUYRlbWxmjPv8kKrUtRJuuy4-ga9JqXxCj1o-c7LtEsm-EeEVCimZi4WEzYVzwElyWFX2SHjCj_Yy3TOUB")}${escapeHtml(oldName)}${__xT("ABiQ4ExTpe8c8Viv8EyaNFUmiFnyb4bhXljdZ4LoR7H9bc5KmVNJYK4xp7UQGdfM7nj_icJmJFLKwLg2Y0Hxa2Qp__5dJhT9RyLws3GmVgmGB5ZwpFWFJxLJVZsdfhdAV_WNxSTYeEnH2CCNj68YiarB1RQVrJ_SvvIbIYBnSfebmNhZWg7Vbsr26Q_cdZQ_kn56YTy1XsAij0794xj_gDkhnLsRzlXu-yosXrc25KswrGAkYM3bBcTjEksav0qe5eHHQl8qjOS2L8Im1fvppIg5im-wQGO58_O9GxB0ywfsGcdixDmsVWyE8-QDwnK5g4Z4TCaZFQVww1qrB2ZIcwOE2ia5c2GooSFijczW87E7hV8Ric_m2gTn69U8qBQhNDGQloaxJNBUUx2KtSGT6Phyea_2dCRJTMUyZMzRZ6LSn_u4JckhqZ7lqGiiT2La5730v0rxcxuZrUlfVmm7tS2C2RUIIL_M0jxlmk8MKSaBL5rGxUcTxZACBWgdWq68Z3SPqynmrRXaYc1nMMhMx2Srp3XTnifpZ-O00QEzA9KY5TuDlIjB0VG8o-s4eOPgHWBWljWyO8OpPpCMzpDhAFsmaTkjJ74TrD7649b7OQWysJro3QxIxU_tFdKzza4wQnlBp_Oir1MvhD8FEZEbRAeezzqFpk2ApHiqWG86iiVaWpMxkuq5K--eulzQOp7y_49qjndc2HhNfNMdw_vyBeTvJiu78yiGTRHPzw1EeoCQBIdg4oZ-yMo4lW3ferxvh_RahkkjL4024jygSRKqCHcEZzJJSXzbkQ5_x7gWVGjtpuKF9ZOp3WFnnkHMYbEdrGeJW4Y8kAEfoozRYYXDNwKc97byIGN3RBYfIXHwaaVU8o_-2h_fM2")}${escapeHtml(oldName)}${__xT("KOLDe-1vGwxp2Qbpx_S3qoNvsQZZ-Z9KTbjyLgUNeFeRrmMDYiEJfaG2_5YdNDZTpaeAfsIXOHgHhNy_s9ZAgGOwl1l0t_Y1cpGEQBToxViJk2yPaC5wPpZaQctoRPMqjKR_goEWw4giNm0JdVb7MVnRN_CqbuJC-dGReiiLE-ZFbCnK10rK8r4qW8apEBmwFq-See6_ulvRFyd_oEUwMOOxbYApN19IkYd55g5HNicqPfFBFeiAkcnHFwZK0ESzY2d8WNQFEam1dQ22MxuHWLLN3FXsxCx8AUl-h9YR9YfdryJg1pb3JBL2yO4yvphFhKyrkKNUB4iSAuJZ0e3iX-lCdA2a5qBSD5M-uG1QRGTYT0wo1rY2WIoZFWvZdAod9kXRd9spJx8V0LPCJ1acKR0-QrKr3EiBL5wstttkLUSrRDxgoYzkaDR-LtC6wSJNV3h5In_nPd43pHyy7tRB9jnB-B2M9gE3JOg-6tXdOvP3nFYGrKypN4-y3nvUxaWJh-dCYz37IvwoGCpYBwGDBKCrJBigVrDuDaJPG4uvSaMKlkX4Y5jj1oK2L6af709TcgvSjRY_8uXwDTX8fdoOlzib5ZKTMc1cGgFCSetRjo6_KGCdcDvZzkssPuO9KlLGhxC1eeu1PAeKIH0jpjiESQkc_hY42AP1zP2BDkhQCRtkqnf_cScAivAgIiWyy2SS9wphKV-lhBftyrI6MSB-v0OtS_DHimCO0ZSpmIiQFu3jJkwnRWxthePt9ivFsNaQSWhzI84jRonNPAiM5r-UqkSRtKrzpZKwRd4ulgCdig9Zcz-pzuixFNHjcHtTxnNuZTBl3_IlDhUucK0WiAdi5tjSoEW3CPkTIScu382dJMGFbjMMLCSWiw3H-jn2_8APHkqvRRSY8GQhE1LMBYA1ZWTAb5EkW9QwL5alE16xhIKbCsfRs9T7Xez_rfwiEBjotmVK7dRoOkItEK1spUOohY0lUyHYEYXpFHvdWtP2H2HRayt_wZo6JIcTHgAvD41MiT-bVXhn_Cge1ZV5HhQaqnbP1X7B0pMJNnCsOfc5v_O1ix69qHVuOEUexSbr9YE9BQoCwzFNtsJOiwnUTTNGyRgokOfsQVMK1SPhRJOYFwgTaNurjaGMeAfhO5R_vFd5HnjvD7UK5PRvfSv9FnQoJN4flv4CBDLXvwWF_FRMnahqsMpo5kGgmor8eH8clSnfJJLk2PjBB6MEUyxIrFswcMryPAYWQCb-vRuwkts7LDw3EffeuV40l-uFEDqSEzP4d-G99ncqaEijks_R4y-C7VKN1om28gY4cylasdgTTWaaQSJ15H-g3hpGfTZSTDtI_feCIvLlojJBh0WqUfng2RtUFiGF7u0t24kxBKluZ6_wf-Xh8WrAh_O5q4f0fS5snrCOIYa4_uwBw4C5pBGKu4PChtE7TKXsS4w31JpFs_Dy8bq8yJxXG1fWv5Tob0hoz0bnY9OT2WAFTTUsdqdL5UG5ER_CXSLLCqs124tMZaMRNgFB39p-TQjATvOFdWx5rLxkwk5ZCB6cbV0bp-VjR-x87b8G8Uo4iXmvz3yEmCN7ieYem3uP4WHL6ubhPu9kEQANy-AMTfVRYOXR_WmHNaklQDbMPYn46csA8EpZ7TamfiRhXKROt9Tv7FmN0s8EiWPkc20rKatucR6lCpvxqgapYlwEIhB5zWc4jTYT5GWzK3BMIrKXsX6XZD_E_DxIqFxRBg3YAYHiYD8TZyMR9axWuk-xDGBAiG8T27aUL_XXCXO7c-xAb-_dMpOYhdf7HLgbEbVkdwZuQMCPORs4nrpXRSYkGbDH7yLP_knek3-HSGuOJHBbG6VcpK4YLVYXaHDxXUIm6FO5RfByaoTcSTOn3tA8VqXmqlJpKKhiWpm32idJYN-oZnWldyxJwV1KjkylMNB8MswOiXubl05xJVahcu8eZFTuPw3adX6bspdnhnkZ_QUzC7mJpMuu1AzViBSvm9cKqQ17eLo063O_qkvlgQEWqBWdC9LtysRm89tP7HnyVnRwZFcgk6B8eeivdVfmK2ZNqkXQi_QToLRsqIeYJkNRi-3cyFL6hwwBWcIvgI8tsRhYvrgtHhHGyhHZRmT5issMnmG8lI4zqNQClWLP_QcNg-tRPeRPfxnwsesAFykIb27mWgslYoTkEByGQSuIfh6uzia-EjBkjIv9Ep4fVrGKXe1_IoV0BtGN40DWj4WFUyg4ofd7SKDbjCdrMeyBBTCwIdPZxmzCngvnLJNq2BiNtaJrKL-hYIQHn4LiKNYBfHAu3J-nAzTE60LC59VvdUa-mglNni0JeRJ2gGDPFYBboTVl-SLVUTUXqYwzLE2Fx38s2GGGhsS2_foX-7tuul-JneYdaeRi-lMrDvb4D8s5T-6fiMrIdKa1osxLuRNsSKjsnDw1a-YAKjazKQtEmpcslaTkOdrvBdZhdCHwtyaqX8fjV4jj5vIjFIS_esqY5v0AJ3EjCO_pGT5pYAktbEoZVp55CaklfRPHlAazM4y1DZbbWvmKvSq5bkZvUD5eAxKreR3DW73tytTCH8eN5mQ0gSHAIHIv5SHunpz-SgK-GimqNEW-ODGG9lzORtNTHZww8lJ4b4FHqMG0Zcww89rc4FxrFGbAR-ftSTHDEmtmKjyAad-Z1mC50VDZ35IJyhQUBIR3Ityl0Eq5yGY3hEQ7Woc0OHi0SyMuTWjYUDDN5OsRw7PS-JmttjcXXr9M7LM4MRbKpUvyLjuY2Ugayj7DyoLcGFRtkUca7VwFHnFJH0Jz47xT7fJms4ncfR4nThVtHlrFH1anZHBad_uP5r1XuAe4x213VYOF14dv3q6NqmwXV4rL16YlTW5XjJcDUJscjn18CV2sHMwfIz8yDsNYuYB6WqPmav7AB4K6-N0uumu5jGNjB5HCaHAws0tbze-H6Zv1s0vrZkx2dnkNfOJM8esbu3epMB-2o9O-FOeHwv4rWmiSZsG2PChw2TDKGlmA_ReE4Ec52AxuWtulaJv0w9DMMSgQMiILdzsj2pN6uOPNtRI_xOaMHmIwhI3CIEARyNm4uzuG0bWwfeKsJtcDGI0jj9u2mJSHscqXcizhu2zceuE-dOyW6Mlnr99NPaClJ3Qtu5nksqruNBIrIej_1dOnEs1HZkH_Ns6rHYSOBPUYfySFkKafulQMqIdFKGsXdPdUcEN36TEQnLxFeN_7jblHBB3E1Iz02KmDtLreaUNljf7AzrxKxO8P-y9Un1rqidmL0ml_4NKarZhLcFt56UP3D_-YlyFqocNM3mCSoI8Erqk66gYI9zPv5-Z91sP6QEwAW8PaT_UlChD7A8d60tzXiIqfwPePdfNbjkktw3uGNyzvOct8FvvyhKtHCRdvTELNNIXaLn1AR1bhd9haCJWljktM-Y8OLbU2d-Gpq_ThkZrInuEe3QVyYLJx_VSJU2z3UcpSAnKPV1pFuXKtDm3U_zEhkkW_fX2_Z9vy5OWP2cjBiPCOAD4PEJcUG3MST_2WwVgQ45cmM3mvlsoDvkD4yfZnm6KW_I_q5r3FvGkygvTGDt4B97rnHezkyymnAyg0AFHCjoYFWG2K0oKFw_Kb53l5KwSY0VoCK6tzREYgR-8OMVUkOqAgQjReF5agPbm4ewM-Vgtbo0xRJ9brK8zJJd3UXjrsTUsnJ2WlbGQM7-Y7xeAAP2jPJ_JSY0C7c_hcC7D2u0GXZ3jmvwUJ74vRyG4XXmGvBopHO2rmVlU_zs1UhDoOlfWZOrqghTMuxtg18fR0wBr5WjRbTChrctvqnWxfq5zhbrluAsGco2pc9CayFypxQC3e7JE_YeB2UtVCESHKfEuv5SEuTd0hK5TrVC7BI33Xwl7SQxLqy6KUDY-3X7wCnjooyoSUV9F1jCI-hcO4sQ_IEmN2nrCUeveBuUL2s_i-2MBaBNozZ2MozKxPlR_F39ebVMF_XNWGyIU4VPa4smDrjQcywP6ejFZ3lDAbnODXLicW9ZbX0c4pavsuQ1O0WaIoRFqyqQ-fx5PnHWpA2sCLYcXBZebp9bRgpBVKQjPiep6Xa0Huua5_yL8UBVpdDenbi5s0W3gf28MAsJKNti48wDcEpXG3wVjLwWMIkB1NA50Cn5wnsQ1fHnIlFx_41wg4Z5rvkP40GXmwdbwGT5NAxLVgBjH9TaRxDkAZbAp-ZEIkP-cJq1W04_ctXeqMo_adBiigB89wugrVj-tHNvIGzbmqZ2siYrJb3lpO7TaOy4w7kEmG7QQkqspGPoQlhnkm6tFsOH4Da6vNlDTMLzcmLhCmUdqfeLE3HgUl93u2M2C2Xc70QYfL6RAU6EKEv_wM_JqRgQMcxjWVuhkK987hqilNsad9dHgFDcFIOfNebKrq1sHlHjamohHQPT6DhfSpalJMbcuZTFLWVeJnqPolvfBIu9oDUhw0150Hnsp_8ekuHRUK49RjoJF1CgP8hWcYd4QfdRNMQd5Ru5TneW57FFUIFlvy9HTVE5lhZ7Yi1UtW8I82m48fXP46NgJJoq-4WAx9Na4Oxx28q4poy2xCLOc7zVG7ROGqxL7n8TeFe3_udwPkqBNQmbMiy0AJfs-fHIOl2NKxc943_cpwO4eBqRti_AA8-FJRIp3ieJku1Hyo3DZlcZhY0b-rUxiFxwTVqFfyvH6tnI-RTR9Yia7cZ9mJuPh5qEUoGn78U2bNdQZo229kRXGUOwTpltVngE8zOOm89Xgnw7OkijbmWCrPY31d5IrOtpnM5mXEeyxSWxDY2roGDY74qM_jO_HaDuvP4GQywpTScXT1t66HEa2KSp9YNkoDkh6Qf1D7QjHDYkj-feU_zgwp7LXvn-MWiy6eZdcP1vwAjZLtlSt1rltMJTshcRZSdOru7O3yvuEQjAb6MGAAAOmq5EWWtdAx6iX0T4VSAyGNYKPRJ4KDctZn6Gc5f7PEOqs_c5tVWLszUOzNr5KqZEr10vkACWaqHoubnKNWjfNtehZzN10ennnfyu9KcgwiwG679WEyZ2WoTBsdIIdtxssKvkNJ8vfAk00PeqGNsTubS7-UDBIV_7JmOUKXtCAJNb6mq2k_KVz5F8yZBEIU_B3J9_48rM57C98-C3zxs7un1ZlnWDoXB8tCrbkki52R3yOznnSsekj8UHgQK4JzjDzoGdPegGF_StbGqd90pWxtTdOfv_IpmxTptVNnBBai4qZj0zbmY63UNYanTVQu5qel4mQiND4n84aoQl8eGvpnlLHFB7aZLjPSx009tep6qCYWV9QmWKCBcuuwpcODrDf60UoBp00IjkdmXxuEy7ARyqvOpQXu4OoF3bygp64j3yvqOTu5dkkge2hRPeVEvRxgrlkoo4VKTsR1AiZihlpuKXmUv9bvM9ACt87hi-u9GdVGDv9VVjGPgWYN-ttdG59dqoVMIPwECLzeL7zRDXmulyY3SaKeTUMEbmfjx7TQ4FVKNaBvACMXPQrk2mMf2eeKtwKah_xWwjuF3v8tjDjnuI-gquGS1P9n46f8K0HPiJ1eVM179i0pSEEoAf9b3tezt1aaC_rLVpzEVEgKfgvKKazQNxDdslLml5jsJNXWAbH_TQK1CwS6HR2glgZkCdikN1T3G5bgM2JSKPL6c9e8qYhGBenu6SDQYtco7Dy287YkK3wQdhfvFLhvwhEAa9KyOUt1VASGtiNRFaF6OPR6N5gp3TqwBQQbqGlqWfNfAOCHhMHRcFPGw1gCwWCCDUh2b4wYS0ot8COGWSv175Y9SktyhEe7hHdWwwFk4xx_iTujzk3i6_MCm10osrn1Rog2UqVHg6qmoi3D9M2kNtS4HtMut_zcLUfqaUaxKDA6H8Mo5b0JuKleBSJ8ComWoMo1K1SWBigZ9BFdlOKrudmRnigECItPPAzDkAX7wim6LrtAMI8EeP6dRxIsm2yh1bHmZvqNVNrNgNfG5K")}`;
    $container.append(modalHtml);
    const $modal = $('#zero-var-rename-modal');
    popupChoices($modal[0].querySelector('.zero-modal-card'));
    $modal.find('#zero-rename-var-name-input').focus().select();
    const closeModal = () => {
        $(document).off('keydown', handleEsc);
        $modal.remove();
    };
    const handleEsc = (e) => {
        if (e.key === 'Escape') {
            e.stopPropagation();
            closeModal();
        }
    };
    $(document).on('keydown', handleEsc);
    $modal.on('click', (e) => {
        if (e.target === $modal[0]) {
            closeModal();
        }
    });
    $modal.find('#close-rename-var-modal, #cancel-rename-var-btn').on('click', closeModal);
    $modal.find('#confirm-rename-var-btn').on('click', async () => {
        const newName = $modal.find('#zero-rename-var-name-input').val().trim();
        const targetType = $modal.find('#zero-rename-var-type-select').val();
        if (!newName) {
            toastr.warning(__xT("IpTb-RSv89lqQQf2Y1KZv0"));
            return;
        }
        try {
            const pm = SillyTavern.getContext().getPresetManager('openai');
            if (!pm)
                throw new Error(__xT("1_3w8dEHriTBBjUPwDmqr64k"));
            const presetObj = pm.getCompletionPresetByName(presetName);
            if (!presetObj || !Array.isArray(presetObj.prompts))
                throw new Error(__xT("8pUoIkSrTe6W4YF85bsdBmQS"));
            const escapeRegExp = str => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const regex = new RegExp(`(\\{\\{)(set|setglobal|add|addglobal|get|getglobal)(var::)${escapeRegExp(oldName)}(::[\\s\\S]*?|\\}\\})`, 'gi');
            let count = 0;
            presetObj.prompts.forEach(p => {
                if (!p.content)
                    return;
                let modified = false;
                p.content = p.content.replace(regex, (match, p1, p2, p3, p4) => {
                    modified = true;
                    let newType = p2;
                    if (targetType === 'set') {
                        newType = p2.includes('global') ? 'setglobal' : 'set';
                    }
                    else if (targetType === 'add') {
                        newType = p2.includes('global') ? 'addglobal' : 'add';
                    }
                    else if (targetType === 'get') {
                        newType = p2.includes('global') ? 'getglobal' : 'get';
                    }
                    if (targetType === 'get' || newType.startsWith('get')) {
                        return `{{${newType}var::${newName}}}`;
                    }
                    let tail = p4;
                    if (p4 === '}}')
                        tail = '::}}';
                    return `{{${newType}var::${newName}${tail}}`;
                });
                if (modified)
                    count++;
            });
            if (count > 0) {
                HistoryManager.record();
                const isActive = pm.getSelectedPresetName() === presetName;
                await savePresetWithoutRegexToast(pm, presetName, presetObj, { skipUpdate: !isActive });
                const typeMsg = targetType !== 'keep' ? `${__xT("-0wPzKyOvC1v0ivcY1XuhK")}${targetType}` : '';
                toastr.success(`${__xT("2idVoSlT")}${count}${__xT("caZLuvDenEi-m6ckja-UjL5Z2jK")}${oldName}${__xT("tjeXbMjri7PbsgAon12")}${newName}"${typeMsg}`);
                closeModal();
                window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName } }));
                if (typeof callback === 'function')
                    callback({ oldName, newName, targetType, count });
            }
            else {
                toastr.info(__xT("ytBbeSasmSd8GIOCVVkq-FJ7jqsj_2"));
                closeModal();
            }
        }
        catch (err) {
            console.error('[Zero] Rename and type convert failed:', err);
            toastr.error(__xT("DlHkTlUJ2z6RN4b8") + err.message);
        }
    });
}
export function showBatchVariableEditModal(selectedNames, presetName, callback) {
    if (!Array.isArray(selectedNames) || selectedNames.length === 0) {
        toastr.info(__xT("_rCHeQnM1wgS-9gxhxF18FJ7R45wrK"));
        return;
    }
    $('#zero-batch-var-modal').remove();
    const tagsHtml = selectedNames.map(name => `
        <span style="font-size: 11px; padding: 2px 6px; background: rgba(255,255,255,0.06); border: 1px solid var(--SmartThemeBorderColor); border-radius: 4px; font-weight: bold;">
            ${escapeHtml(name)}
        </span>
    `).join('');
    const $panel = $('#zero-preset-manager-panel');
    const hasPanel = $panel.length && $panel.is(':visible') && !$('#comparison-overlay').is(':visible') && !$('#zero-quick-editor').is(':visible');
    const $container = $(overlayParent());
    if (hasPanel && $panel.css('position') === 'static') {
        $panel.css('position', 'relative');
    }
    const modalHtml = `${__xT("5KigfNWOfOJoL76HLakemvzP94bnPP6GWaf5rrXCBhvh9eKRtNMkQSW3TmhF3xvYWWodjDcWNTPJBCIkvniTVRI76dcfcy1Y9DFckNJSbAAeAiLzwDp4inIORVfHMhseK8Eu_xxFsaw5Ajz2vPmJ6iLXxceJWhupPBf3VF7mK8gd2yLQBk05FeZSW6XN_UWnN2JEklCa3Vfh0bXj_ewfE5FWTA8x0oFbYC5LJpn4aqSJi0Tb4RX2AK6rFPI0CYGxTYunA2STNiN57LHrbBEK8sRS8mR-T86uD4vsLeA5exyG3UrPefra9p-Ju_EZHRvpCK3PSZlWzMmtED_kEWs8ZLuZvT5uZPrGBwAdyVWY_zfVEaksqgOwrcZ6MHvVuF0PjH07mKyFmbuVc0KZNAOd1SlliOllRNX01AJG7FWqXGDWEYh0vP5jPhMzqYP1OazH73DLuLZuhtFOED6xz48ljxQ73kDvc3xFCS-YZ3KkGJpOkHAqfMDtiZ_YpDy8Vq-iwMbe_0hlHu6J-ij0g-ShGeX4S70apL-uD-cuKWovp2WWdw5kMRWOgo2NmsG9qsueDHHT3-1fFbswyf9rAWGcTIGXOzoFK72hf_x601oDPTqeehs7M_1lweaC9vPDKh7LfGjDu_HTp8hyriaRci-ssjs2zD7oOB_aT4IiT0GlPo7s1GpXleprcNW7QNtBVfZJTQe7CQrZTa8Mf1iH1jHn6egv8Fl_r4rLtXUtVdGgRyM1kG5AubmpxKm80e67RF7bu5ZALfSQJBRBaZqOaY_uEFQgY9E_Czad70rv5PHaZ2e4q8kMnoijtpqX5q6V_T7bR87rvOMU3eIfovY6tWmUrphivV4zrWkgOnHzARvzv7lbckIHQzDod8BPSgU7CmodNbQI8YgMoGPHBzgdqPg-zjqPKFaAR7Ud8JJMDnY2tkmmd0bS8uHX9uTGK8rb8loOXiWSuGdID0tjNR7Su_L7z-GAgHTyrKh1iwnq9IDJ1-7APgZaU3HdMNslLg5emrfa9s3rfaL1p-o_HIny1_yTApLqIqgReJYUSN3zGEWfiW4yizutIX3ohnLzIzWq6wZSl67G_jDGsyn2wlsrIZVdBg2elFMkctmDpCMfmDoKyy_tHaVISlDLMUzCwktgEF8_CJHPHmjtpuhyd4aRlPZ5DodBZ9u-OAdMrKv_gQ5jR9FYUmYkKa7St3dNTO_SxYsmXMKBZ1C4AWBPNSPcV0qPKbMldz3098zIH2ZADxZjfoY6eb3hwypowF8RVBAnQgKRICiDH3oP-rHYSsbyD0BQpsIjcHf-N_rthE65wqZdtDflFiId4eckpOCZUWvpuFIalXOl3VOh52hwmMMnREk1oKf1WLbLmYUA4oZNj3487LQRMfL7hBmvze7Gg3rxzru7zD0sqU8DSYBjDj2CMiBlo-ddgFHbUuHvC5ueuYtxBcNWGSLkt52diiTYrJttcdJN7UoX-o_6Pn2RTuBs6-_0WvNGsSudvlgquIm9031c0fW7QXpZuVB_8NZOtqFCpck1XWrROqMbbFtEUpspm-CkDCHpaMPLFSKnRXFhZs_i4UI2sxa7g78fVsAcqiyxdidOj0JhIuZ5Tx0PlUpPNCQQMETxb7O6BvUkGHttarB4TqnUwR_u6v6o-6G7UlbC2bWYpC9bkyObHg9qanuFTDd6D67hfCg-lZbaJyXdvTsPxsfWqqzzZIn_CLzG0cX5bJcYZqTyv8LJwoYNSOdJrc10euy13zIgFUE3wU-RQc_OOrhPQEaw0C5jPuOSlrgok00_OLlIQAZL9PtrRcF2yw1cm7Pox_jMpLePcE99x-S3Vcw-EMaXpIhcqmq52BP6aEVEMsJrmRZZpICJfzUG1DL9Bf5BTzt1JpVoG8lDoZds2HFo1NWJ-RjD_JjokMlliTu97p9GKJfzGFOAGjdFqvCmEAc1IPjTNL1q37YSKv9HQdpsnBFRhc-iKOEjTBRvEEjtMS5QW7J1F8CpTeIYXK2rhUBynTiSPDPHa66SpKnoTZe-ruVIxSMrI0sXyRginC_GuelXHZnhlt8jI7aJ5plLxcJViVS79R4JWByy8kBZK181GHngWdvnbTB6J6fM7spunckFCLBkz8zBz2AFiDFvHznEH1A-KSo0blmrvy4efyjOrYIYVAlGXD7Q8-n7_QPITBkgEQLbuSmDH80HIVIzuWKSEqv5UJOCvEbEdCMIbCpRZx8JkZJ4cdujwumkhq0EWQj-Gt1t-BCo_Cw3ozzEY-XAC4QslSxqrkAnpZ-eV406cWwxJz9Oe27M3q6M34f_nbAdNWg-2NEEUt8BAPRGCjrDwJVMBspvN5AB0Dvgqrl5DL3QxMlXTuwMSvetm2NzJdsAXPuvsVTkXsSeCEAca1LPWkrxUJyia-0V9eceKasfSWVTXzy7lA23ALpXEu2gxZT5cWcBiC7IntvD8FmiKsUedSHgCoVWEbLg2nHZNmvt7WtG9Nl4hJK80lS86MbxNsiloZqcib6pNMA8MP2Ldv0UTa4lRZmzBmI8QisXTf_jEyfsmRDn_s77OcwMRyk-V8gq2N5CNTMYKIKSFiKGvO44oEBpjoskv9ET2nzXdZFEAxsyv1omScY9YY8-EoP8WSmT9hddy8sT4t2PGu_F25r3SyjZes80qQ6fwNV-_eXeNm1YIuUFpFtGBywA_34QIS25992kWQSufgnj5AhdhrOd-1uUhtkpUaipJIzGKxVyX3LlVPtv9yt9Ony_gWFHxAAjJDbvaV0lF9U1tIU_hzMmSdczuQRMm3N7SH7i-1ljMVSwK82f2KwOdGuNuCotZuWYvCjFT7eIMN-QV8XFHkHiwFHlIvx8CRo-uw41ZDimwDSbNE_XVO_L63oP68TDoMfRPnB5sOdnYx3mWPaovg3bJKdXwDl1kgqX_Qpas0TAlahd5KOfTdYl1CYIgLqzoEWdPtqT0LPyM-_BzYX6pnFxV37ux7eFBDLhgN5tca5Y7ADiieFq8Dx07XRmvA2guonhl7NjVK0nNGMJgLZUEn4wR67htE_SdTkINRNuHKBo8rT2qsV0fPY7AxTvC-omGpIgsG6I7X9chKX8u7y3TJPZr9lzHGMDNn7iDl2KUrIRDs0xt3BukleN_TfKJgtA2QEgHfJDIN2MdtOsA_XVJYes9US7f2xPPol6aDpRwoOeZGCjR9HuP0QrwZfty4Ecs8l_c5EAHSdWfmV9eScfWh16MA1G6f9P7fii78Qan8MdwfMGp3k9wG1AmJdgrQAsX7TiGbnxNPTG9KzpGn7_7XJ0ZFiOYAjCZWXozfE6-r10ETJiIBUcNUw-x8hemSK7NLkwqDl-eqTBJrGsoYewEQPyP6zxjfJ5ybxEX_oOjQ-nEETHNs9r2e2jchj5zRAnsIzvOnNIGAdqirKQ__h1ou_neGJQYAbDdTt4LWdp7fYhDdFfJKO5QFKkh3it81ObEGW1841m-Ii5gkjaNn6uxLtiZ53ffWE23hwQoeIti1EEe3wlqGDvjyrI7XAaIzqP_HhrSgTc82TKVgTDOwh1UtJfL286KUPtAbVGVQwEHv2xZKjW3OuVr2PM5VV-l36-mpcI_92yWgR4_dB-Lb6Bw8YJ8AYzWHHXvPKNd2OF93KRJu2kGQm6qHCdtrIkfc90F2KmjuLDTNCF3XP6d4KNUhzpGzDwz60eA0Xa53LN-QAxVpeCZ_HC-bW50SjG_v4AUS17qqrl4Zuy3Kt-QzE1DafReOx73IGKzhVrjj0x-P6mIaIwhg-xG_gHenoT0_jM00oHPymuwRueLlCjqVykR-V90vODBU5mENgN4UG7joNyJK68H3dQ8CS4jbNW6XtKs-0ybMTLsOttln5QDkWwbsdeuePc7xUIIFV07Bj61Wbb_CKUBXXCf_qInIA0O3VHeDdQwwWxYTl_M6cpF0N0tJ5BN-1RyazKbOYT62LBj4KqKJQIVdNTezFwvajuUYnkx_rsDoZSplnH_qhnhYlyEObtxcbbX79a4ABqXCehgEduhpdxl0DfyddQfoHDMMrA4lOnnNsgl9LCB8YDMFDwGWGololCHdlks1mSlbkS6dXM50jDuLi1BBBreHuEAKOUglFhHtEg8ZVXokgWtmkprSVd2jzvk5gO")}${selectedNames.length}${__xT("hVbZWGJy57OmInqJuiX1o4T06ODzUyLJxnJbMxAH4wDg6ovFfAsOH3NBefe1Vd_weH69hkczCEqLKOtqwCRoyuKrYir-8DkMJfm_YTuv2LxQiavpzH2_0Xr9wxzG-Jc7ARZbgrZ4k3DYikWdV0SQAmbjoDCMJUXw7lJgB9LlpIMB_NPlcR5vn7BXy7GXotFHJetwVElmQXiDESvHHZA8QYiBN_CK0AjkSIbLJDKKRQKs4KaF7QBuiacNEPjR3XB_nXRsFSbjgicnJcEbUrARQKGj64oaien530ZoMgrSrXRajEbRi_4OrOZ7XL9U42PklNnXFS6Gc2udlU7REne4hQ4DdciT_VdWwfabShxIU8CTo0zWFY3c7tf1ZOZ-ECnaUpxFzhhtEhFJk1qn-rBabWh4EZtK9N6FdGmSTXBpFW1OSc1DU1Eup4XGh0VlKFzin1ans9N_ALJaZvUyxI7d6BsTr6n3Req9MgidqUHpwnXeqsB0D6fpM4ZbOKsmle-DTjRZiDKyzoj9VeVLFMjEUSMmLHBGK7L0dBoU_SBzdF1lBHaZNtLxnb7Yotqy9lD980hnqsUpt_UtTrt3AQ6EaQ8871dl10zPdLC5eHvYbgB4He7XHRYL3f_a7iMZJCoxlnKGm89g7jF6nxh-P4kL9E8IM9siVu8KKkJ3ND_QrUxVThbbdEoRumyWksY3WhOLb4SVdcbPMmRsSnk_zXjEgwo04W7O2gCepTGLmNmXT6pcHi2WhUueKQxffsWdOooan6726_PFNUSOiP_7aRa60pJPnJvAk0hhX99Pz57V6gm5d-3FK04iSUw9FK8HHpjySEZA0ZrpIQG6qslQsLL6E2DxL6hWfRelHarIdmL_N5vQyCj79YgaYeaYucbEduF5KdQ7sp00rSVeDZ_x2VFbnOcWaUE0Itd3NSK_g1FetxkVwxEl2scC7LkjWHaQJFLlr-wcRcOkDYlHP0GVctmD87cvg1Ku7_i6yLcRr2kxnZYfASW0CpUuVqNDC4u2E9We_KHD2XuNz5T4UIu3JT5nVulqtujXYqzBP52CtPa87uBNRGvPYqdq0eJw19MTOJIm5yzm0nyh_rV7PPGflSQdmFzxNcg__S8KGVeJdy_o-yRefQ_vN15fjF0WRpaSGxlvXX8SuOfzaBy90ZDn-ssvO6zhr8XEhWy5DZmkYHU5yGOIogTEjm7FyQDtnmSLH-rS75GV2hlZFiDPQ-nIDIyCDYb6GYwuU-53cjR-F6N9VUA_AKzXeaye2Y958VkBeaeYs1tpDhZzLdPfe53B3I76RuwcnNt3pTF972gX7PkKHbIop1ug_lxzBTM-dixJ-KhkrmaJ3YRvwkOmg-1trGT9OHLlsFS9Jg73Dw78ltAuQ7n84qeDfgrPePGc9fc2hG3i-v9DC4ci7YBWkIT7_h-9lA8CSU_iXaOijLPSHyFrmrNk-aYnRR0KdUcjOjK6qAKZN-aPwngJ6MN3gTGAPj_XhuMhFz_fpFR8w_3OPYLfXRyzSZj3ph4tRznQnR5S2Rlz4NRYG-S4UpqayAIfciZeTxbL1-bT0qkF")}${selectedNames.length}${__xT("CyPIME_1qnGv0fyhP2BkJYTZfSLBZy46KmdLLwAYgM35qHJ_tF4kVMysuf_RlcQJZ-4ROQfUKA_otffD_-IkPYL_fAU00Giw8n1U8INIkp8cUNr8qHpYdxEM6Vpo2G_EgkspzcHavK90zFRQbRby1kaW19JUNzEfFNQVOEaQK21z_swsbADd9653bW5c2UEoxqK7LfrRMNJwRz7thp2KA2CQMZXhaF_Z-vD2eqa6XqW4S2-YJmbZuqO3jBoJqMovZhp9f-eC5KD6uFqRXgIfc5vnMk_st_2jZAIM_woxq2t-CcBuKC6vGZQUTwqPY4s8EeexCr6gwSAhXKtkYHL8hDiVOT3LhUw20rr8HMM15fX3qniSORluEnTGd9lW4nW8C_HOcyItAmgiFEf-TP8SUkT2AbRNKxWrTSWhXtcDt5kVR2bbzjPzVNT2HOTqfCgAJ5geDbubD6o5YjWLZ8c1mCFzh1WcMNB1u3Avz57GJRZngh2ayk3vnV_YI6Co-ds7808B8fmqgYXDMqnFtxwAF-dg0JZ-pw9MLve7Cxjn3MbrwIZiZ46TqQ4dnFwYHIW4h_17ArlZLjTiPyGLrk1GzcXSltJkzN5ZQDGg6FLPpsxjiB3q-_29-JaOr_8P8QWN50pil8hj19l_BmsaTQrTZ8zSCD3Fj4DjrIzdV8QX56lQC73pfXygCPXq67UAf0CHotSW-lyBsH9Y8ORkijZo_bs5b7Yafh0e9bVvFmn1i_7YaL1GnT7uA9dfkeFZ-b8aTsTyd3IpFl6s-CK7")}${tagsHtml}${__xT("eSCVAK6aveXQo8tciHp5oNYXXtp_bG0DOunq8FiA5-lD9JNsUKP0VRYeev18iDbw7AZGO3lGL7kXFHS8V5n6NzdAjDAEBPErRKrbZER8jWZlMxeS1gZMqgzwZj3e8aFGgOd0rtdfD8Xu2KQcZV793RgBDu0YexgRAvk_IrHkXF0FXzHIuDuisMvEgbyr_GunItc4JQ2hT0IihX8eukqmJW1HyCYXT56MbU9d-8ZZjdlnhwBqheIF5H0RdeFpsFM8-BeSRmAtvzRwr3KqyzFTdt5JsmJiRmexegG4E4v3JuVGQUo678OvhGc7KR-e0rHIZ3QyVucKam94-jISDd7ITvkj7ktc0eZOR9guLOrqOan3dfM5RMPqABQkdpNCua7rucA61yzfpC-4oAhDqpLAJVuv4fkMgBQS1jNNgIhpMANGlOOxR4-iYA9YvHLrQ9eEzSvMuPNpad6eX9Cwqb1PZGAe_AC0BA9Yu_spQhQF0heevi3dXeCwyAH_uAnMSJOi5ydRji6mmIrxziIH4gYDD2-B_ginBz2w0PGsFtZ-9oDAORhoq_e_Y769jsT-khlyPM9kdrBIKcXv_6MtmUZDVnD_cLmCrfwZ0Hd423RPoSeXHUTsH8jtuaV-DuygYbZV-oF5HstJLRvQwaSgapZwN83mTzIWuqVPsYRrTlkHFZvJ1X0getUKNVMyCHf_c6TYN1AkI1klO-q8fw9OngI0tP8eKLz9yPi1jEAA2yXraunAn4XSmTrF3odXe5qAioF1nBvKYaYu1FFb2Un4ZNPKuXvr4CvEKVRhpS8o2zirDKW6gnhgF69uMl_94Cs17f9rGmtxWEI9q6qydGJtiqxwlWFnQsVZRhQMoize6nyMDeKhkZkh4u2yXgGgp6GbO1yZ_HokAUIffZaXWo5FmMXTLqi3LTVSXSov0nUzX2nvrbXXm6DxVIBuNnDWFQiyi5QTZEg1MBPvfu-knwXAice7G6XoMaI5ev2YxjbR01WZFJjv-M5Dv8DFxTu83lbrSOVw247fCuM2sc--763c0px2W5O_AuZNnrdF0W0nMN8HsaiA8FLb3UA1Apt0O0Bff-G-uk2cBxToJOyVKli5CV3XDlGzkfKDxZ036HWVyW-A75L4GqRV7vG7pYamTPhn6Doyfn6VTQvDTloCscfa6lCpYBUDX2ILEkKT2PfKlwERh_imsRvU-MABRPkmFuoy9afG_g_g3cT2gdaBk84fCVmbO4EMD8-IC3HB3qmSu7-3T5TdntxnsXXY9R3UUv6jZIKv-hikQcuwF5-C0H911qLQeuBXlOm_JI2bo7_LdSdfvLK1xc85T0OWa75qsCpx_XpWR5yI09RWqkX5geCxJ3PyY3B_ofcUgDqNx7ncUulyBs8iEglo5XBfRBEZ72N-TNYxb1PuMqiEPG9cEq1WINVLNh6RNuCy_ibTKzoG9ytVueQtuu0nPwlBiDwpAhS4a0vkur7BU8be03qAlA_VJ-1jEsqdmFuBQs_2soiGNazE5DBHIwMVO0mKNbTZtapsJ8Hh_Qfc-xfzMcDnluz0yeU6PRKlNZoy25KCTqHrxdjdzHqWAZVL5_HA1RVFxv8mOpWt0zclpG2bQCBMp-GTZZYj5KxI9hN9W4qESVQQgDahkssOtyrjUpmJLiZQQMo91HYZaTBWPFzqyfAvr2_Lrl8zyAvc-ARxcwscHxIKnNZ8bPku9VVRt7tS4I9ph5K2QFNQzL-0pAUZ9BpqrPpTsuMs8fN20vahZj_EaYHfir7jX-kGZ_gw-f3jM5pL5howbEwORi32a9xQm94zxQNi5rAn7OzywxrQBFJjM-uDB7o_pQpoBQ_emWBgu_BCO322KMqEn8O44xbHxxSgDgrgp5rKhg2we_O6vqRgsKVLL_ANZhP3r7wCgtquVKkWBmY9pQKQ4pdvrt-4PY_PonxPatN6i4r_j6er98yL4aL39s7Su6ORUTWmCP-k2UuykHyVuXyJxOAtv8XGPnF4euTs3RkpslD6Byv2iasrQvl5l8J3mfjmQOogFixhSt2AZ--eolyQZuc1Qhi8uB5kjQ3brkPopQZaXjekd8NVvKjouw3IKGNx9-UeLx8FqhEhgOdNr_qb6xxDFEIqCiH60WUvKOrMqYmb47Z5B6XftJIRRtrIxOesPvNXIOVy2aUaYapxV_J3p2keawL42n1wpG1wPh6Ojo3HjxFLUziUkMDQ9CVlb6jYif45P5RCtC08Y61Lw4LrnQ06CHN0G2V_oHjkdlvrPvllq3OzEUBTdyocEMCXQfTuS5KryBxC-SroTTN2s1O_Orl6QPvubprFJT3Wb6bjpAN8LNOFJC-6aZLqy2g-2SgsfppoaZQxawfN0yiaMqxhUtIrhfMVTk6rZ7UlrXpLUX2T6wI7r_qTO2RNUVgiWZsSmtTE1C64xypqBGa9JAfsLbdnPhjDOgsDlNNvNzHtjodm1UcivRyvvtrmnTYvdBbINJjhvdMCaIsjCFEYJfqY3lFcnOopRtHitTwhSvBFbccPF5FM6-bBfuTL-2cW5OCQnNnSj1MaQ3sFTmVClL8bNx8MDzyCpFmNXe7DrHaoRJk9iYvXejMWzCkBtynn2hcCxaSg_dnNKhXmHXfBrHiU44wONcmKZepw4_YWcK5qWYY02tDME4txtyhbhgwEmAtMQYdDr6cRpWJzFUQAdYut6VBBuntTdtFQGYGPqTVVXFdUDTe9gWYhM40gJ8m0ouDPSk0NhlpMooJFm22stPXZL7Bx4ox0lj-A1iUtgHEr9I5ljFy_9cYeuz8X-jJ3k-FddrjhxCyAwB3vvJ66QNGD3C8Zk7-gLWSNaowVGCw6OmJ3vTHzf7tPbzxu2nIsT7zZZDiyF0Lqk3lIqHS2_AJwBBw6llwrfwOdXsYn_-NTtGezjneWg-ZEhH7LXcfNvHdWhn_E6as7IT25E_gITEYx3pzqkkBo4YhjromuAanf8Ksn-Ybt8a93S44A5y_LgPGoPRS5wvX-talFCqP6I2zw2Ndf5vYepL_9uJDl0VazOCfpkJylOGHHIGPRDZFqpY5-12TJ7ilhH-6QSmdl-y3_XMTmM_LgKBOk65yWlM6n_yfcAZ7QOQFZ_dPJv6ll7w2-NlL2UryIwB1GRth1MyYaMz3Cpi4brmhDT5m-ADDI7BWecXG4yXj_1NyRCmj5-tcRhF0bEWZiMcNl0pNpvmKtzWAhvpAxQvbvR7SR9B4ks4v--a782dl1QNuQyfuNlzWZ_NinzoNzfRM_jJD1Iqinq3H1X3JSnwtR6lazg9Nad7PAHHm4Z9sQmIULEOrFE1eZ1z98BJwiasGKjm8VePx1A-3P98h5qsofqNN-NG8Y6CkibaG43hQ6_l58ny7yX8VqdNiGkdkO5SD5atEFCyeocVV7xK2oIW3SlNaaN0syr0g77e2KT5An0pCe_m-ZUmPepdZOMSfyaIt-RtwX86EodmesYeykFIORADZQzs2Y_QU7aoGA-LO9QnK0YluboFOmn0-mSakuoCw8pldKdebV6RKYcl3UMYJBdgC1gCXU4m3x-wtz69VxaELDl_vkkhithlpyRPCHIIsw93VVMD0GXkCmbpPczULJgoKEfWXML_DEXvi8KQYsC88fohGIEeWLo0-uypcqcPLfNSOB-GigGMiG1UaKlHPc_ffXJGpcxmohwFGGGQIpWdRFoKjLO6LlJtTeYLnXnW00nmn7Jbu8svuCwyg_SknfBofOz_GMAdWX45rm2l51YZbbHSJiYGRpvXSzqH5GpmWN2Pj1S3xupKt5EgN7M7siauVPeaHN8IHWvnefbPRORlO48zjV6Wa0OpOzXnG9JIlTfXA7Fr34VKpmtZ2Vb9Hq1vqc35IoTBk_1nbfOUKeV91Fjfzef9tL10sqQ0q9rQpuf4Z_D7rJM7b61MYI2IgDZd2pbkV1iSXgkHn7c4TLOBt1oMGa20e984kwVHANVUsB71Kao1RfiMPG-0l39wJ-OY3cnYe5Dlwv280puz1RAKoQGROQM2bZn2wzZ_gbKuuz5LyXtCjaGMKwKgS7yuGIPdqR5r6RXReJeo7_jfb3TaeQr4pEZf9GI3XPv8PjCgpZZPRr5HMQD55fJFcCHRg3MXfU2bdbqQ72gGOxZQR71zpHNLD_Xu5AEjQds48F0fu_2nYub56qU3LiD5oGEaNlRH6I42i-1ap--SYcNrMD6xnor2pDS9Y2evig2ERY_KtQduq5gW1Wq2Tti-vn8uL74YihBsJlepbqyFrDiZNO-XXK9-dAd8VliVDrip84egP3sy0Zx5d883UcbqdqfbKdWk3310_WXOpeR55MiDvWTZVXCrLa6S2_Vj22TERFQdN9fyzcbf0T_hlTCSQYkJMsmLT4n_j2Pq27aBjSM-EQ5PQ_kPGZZTXUbLMXbGC5cMLhNa-p_ecjtj6Z9ChTxwzKo3HfWs1CSNpep_9Mlfp__Ipi_8odf0dvNHwXfXYsIHjeeLG80Plujja8fCw2EvIqCaWHSF1waO1VZAd5sQ1QuTc5CBp6rCLDqQ7ObJ9S9SXMgtRU7SYZYUYThjMRegP-pa7w0au83LyzOMzcmwMXvbpzsm56e5UJU-DL9-N4JD5gXmo-Wm5_hw91lcK4tls0cG4YSQfAwuTeryOLM7Gfcx9VaYq9Uk_smmruan21pk-1qlEAIacki9BOUadrk_6ZYLApwqMB37lRYYCfYw3wi-fUYvutyfEirNQ7gLbih4-BFfyXjJYR_UyAZxnCZgyEJe5CRAzxV2TK44Od_-k1p3G6lM6Cdv9cpiU9Nt8xFCGgJP_1OhpQ6VcuFXrokWP9ySolg9Qglrjpm9f5ZOSHdrUutb033eRuPgLYyFl58pGIbpXLrjEQgw7lgGGdrOaazGvIy5iZcEyKMZtTXkXzWQ2NOj7F-5CAzBfy_NTrsqjztLWA9q55311f6dBGKYRklXCrVhy96Vyc_CrFNIUs_oUgNrOlTBrd_zk5AuYhnwG9o3Vs77MFXfu-bCdwO8SgyTXaqu7WCJzOklvSKfuvQMBw_2xTYgtSVw0h8tB_A-v-MhbFDbAZoD-tt_IbSREdrj_KNmo8R3gGF89y5tSGl8dE8x1DhGzaZOJFY7ZG7RZ6HBYOwu-avsOowsqq_HJzety3t7LhBx8M05OuPlEjCrpArYkzk2Ku6SiYt5hEHqjN8zc05Ct5vVuTZZEsGJTsWfIYRXbwS595W9s1sVcQurjNSUMxYHnsa2NLEZJC3ktXvxnQiYEIYAruHrifevIBpgTx1qeJkoKinPHVB_j-i5klOqdzzgkStzubvISxB7kQ5ysO2z-3DDjrupRgkDfKE1CsbCtCSWJMC2tc6yPBWOSOkh_xrsDemBNDHYpIaNX7s3vCrR3ytQOU5Km7ozFYVIKRwOucYCpn5bGPfyA_EnaNVLZiXgeXqGHSOUd-sFNbazKZUHkuJyuyrryRrPEPIN3iHE33X08iyZSbBWoovVERPsYVPcJoEchLJT0iS99Q9wDrEWP5S2jSx8AUyyOs5FGeEKVJw3LS0trqIDzqjT5wO0qKrhVBtywmGF6OQGTzwr-ZNv1ODFoOGkJh5mvvYWYnZPMOJaGLqbPYfmIS7sUUibHb7mcDzterxMNa8gw6zJLeOGlaSr2gHxxjomYSeE-5WEQ_l8CWc28S4JOAgYOId3j6J_hucwkIpbK5kRetrsDUZd6wR8iGFKgYChCsAMPWsuW6-I1EC4D3AwcTU30Wgoor2AETH6jHMmoU5AVkbfwSjnCZVkoxCjP6yB71U9Qs1qeBX1X370Be4nSydduz-Nn3TWDy5Xuqq0gJ-dZvj-xcDaYDt3nZ8WINtefjpYVrClIuZQL0bZ6Sfo3FisVSdeAb2EGKNsUO95GZVwY_xfWn-fZgoR_jE7uyRh6FFvjgaPhF9cCfFg3U8S7ncJpdebhW56YxUirzEVVyN2JmX4Qa9wx-yHOb4vLa4fm7QoTekktvzgR9CooSIMW4yHq6MUZTbkfOAbu6uFWdtaA13s_MN1w5zmZ3on_8hNu-MxZwx22sdGcSC1Cm77oYtf73FfYwYzAvBr7LZ4Bfq_AzPsMpSAThH43oZDZ38eMbgc9cbF6I94Wv2VCFx1K3LitghTpfwnWKu_bFGPNle9jFqx_WZVhwXrKlNcDf8RSNVK63bwe4tbzqgxjtxpXi-70Dfp1km2TcOvg4UF8I9IGomQrXk_gTZHbkqq7bmOq-Y1T9Ch9HQmMPxap57jFnnYD2y14Al1a992mE49Ugg8T021jxSn7LJGN3mBx-r07Hi8S3ONYbNN7xvPk0DOyBoRhtgOO3xjKky_YxfZxSs1nCdcCFpQnTrh5OaeSPN-5L_5r5ZxnaQTtTdeQigbDoSMTcZY7JXsQ8VFvyb3EHZOcajSuaOI88MmSwg9zGJrjer_hShfMQFISvpcD0jweJfMBikIGI822HkBKYg63wxdYgzlMP8mSkMyYp_mcVo4-WkcFWZFAehh-6hPRskNwyVsiCRLk5apvdY671IvTndTXf3T-kMFKQ3geGfuGp0Kr-vKFQrPZvyGc0J-f0Z46TDJvomAAwYWp6R3xtNAH2z4riOPpbAdHuf3wuoXyHo2nFNQCHtlQZbO9YCkrDAb255CG3HW5_aBZcJ7mlPqHDThfW1LN-gbL9e_k6iO-Pvak0cI_T3ZnR0AA40OSI9ijgEQ5qlhqiR92SxuigGfr7lyBtShAiilVKV6DVctnQnO5EsagcyZWent-aa3uC_qrXzk94jcJZGfPjqnUmQ1LUrNbKEDHXyY72fw35l9HbJwEMQBecQBhcEvixfJejgud2AqYPwABW4GKghCF_uGXv1A0Dy2z8tAi7kc2nR-no4zMOro1CBPtPrOeRcrIVCKTb_E5xHfScB6uHR0hXziXySIWJfKgTKz0VmmOjiwdx1x2iGx0lec15dtwxN32nwuYcT3WmLbXUuMdWXgfum-V5h2AW-FRfvH4YOipdNDnfT7eKIhPNDgp7KbBS5m4LemdCViCTzLGkN-mNNKduV3jp87byAPd7qf-3dm0pwaHrQpJ_SPNl89uGRinBQ_2VS3A_5DhZuCPZMQwN0_j5h1O9I0sU2dTdRcU-BBj_HFuYH8_cECGpAWWx4kMQopi5fKs9quNC2vL4rHq9kj_e00lE-5Qr5UzJzSg3eNbVc0kwmqoWBcW_FV-cGudaH-NjrTzQ4NSTamKetAVycu2BblXf0mVOmlM1vPIq3zvtaNaTyPoSTwaVNQi68vJ-6kRSa8GJvcKcgmYZR1PxI3ctHyq63Mxd0Snt_vuiVe3MrraGxXPs6uJDHMaMKg_ey4q1cRaiPvUvAW8wVcJGU3Mh5poGLw9h_nZxH-W0PEbqL0nHOMTVjlk9rQapQe3B-NchgjLYxmlgOhNVaQ5uuk-CrSd2s8WLBkxBk_hYNQi91pB0Cbm45gZFjw2k3aOp6mkUKWyHVb9nkmWVx9gVPKXaTxrY9-lsPPn5u6JGvuIlUMng1qVWKHwEua5jaeaobl1zWhu4gwei2pe_2s-_9sHLoLAW1wZ9Rn4XfuSNYvHCmxOztWXof4QnLM65SNDm-qakPsn6YMx0T1roVdcFNCMAN7xm2KxyxY3AwD2MryCJtcmarQkW_OLxzQinxpaNE2zl77bF3BLqy243EO0pjSbZLEeMcq-EgX3tUrR5o-FJrHCWCG-Ne5lidoYgbH0XpP61jbKBk38Mb2ajk7GAjuL3ozhkJgxxkybSQJQAoSg2RFIWb8PvkxSV636esiJBKXXuqepUxJZcmvP2G3_Yf_k7WIO28H6kVo7cyZkNAoEtwo_1aPPh0ZlBAl7E6yP1vCPULziCgSPPbJ1S1RHMjhxG_ywEJg5HJSP-U7jV0RXJT28wbUdp-4HqCIYK9wgCOPpOMRLzE2iLSp2TVLCzKUR2AXn95eCXQo-61lMOZ2QNJUo2BPaFXEqQSlZ3KI1uh_-Bp4b1aWO2o-hhSMq47srk4jKoyHqv-LW4ZTAisf2j9_lw-SnkFvhEPZqRBe8-WoyACrBgjaOd_U5Qr4THW_2V2YIqw6oIb8Y-6EMzyMEUGi9ADtEiwWIQFa_xG6jeeGJxLHnJu-7FNWR49_hVp3dkERajWJmRE9oEKaMB3vnhbnB7pnhQZFHa64LWRmieZvEfBMXUUsxCT9QsfP9dJWBV2hQ-GKB1hfw_5raFtyVNn1aVVmv7_4ExeSUks2mbc2vUlbWjr1MW0r6gRh0QuiwO30e4uDebb4wY8pDCfpWvRwDCMBfbGkxp_t3_IclzUwwDsh5nruMWZpYbfXzxDTC8f-oFIXf-hI9umQlXNSI3zMJgwRGbuQ6OY8qgJer-YTmh0jc7Pto-gTDHCZom92stp9ZwgqPV2xq86EK0E_iwqe-uG5DT_eCWo1IaM5sfVQDE-uyEyDVIPGyluIIGdWfgwRu39tyLKbIa-KbEZr0XRIv5dQ5WShdK_lDVkPGu4p8kphU4QWoK33Gs-yPVkq0IR27VjuNnKMd_oargD1KdvxxsAWjFJ0U2SebqoDPjipF35VS9IT56gyWapEAu5lNuZr_yjz0HPrQw4IHI9wzSzY11kVJlmYxrlCdsTFuBz6H_OT5e_WOhPdwL_SoQYej-7ZXYrQBMqj5k5ckjuz5acAOFp0VjTz50KAxxfyoBPmh5MyeVcaY015iB4v5DxuNEBvu9JxxsXqZFWuo8x9iA4ICRUi7SIKdWw6UEjRpZmSC-fWiXiWN9vBmoSBXuJ-SSlr1RsHaf13DGt-J8UiVrHaFi3b5Irkd-xtJXP7cIrYv7A6iVVK4IQyKR5B54Ara3HU3D2f_6i4kmJMTpegUXeHV4qqRuYNVU4t46PfpriV3cJH6MQXJKZLlbAQyEvEBi1QfLZNSaoo5tuTQ5lUUSk6MgB7mZgYRkYpMPm7dhCbfRosG2aeHeQlje_oPmILyceBoIbHn1l7M2aenbY40hVh3thqqNKaFtwINM98Ntjsl_LUBeWLpMNY7Dhw1Z4VKwxJmvntD3XlBv9hGn6sYpwRpwJEdq1w_91WPKnOsL7xH3lIVj8ijdVodxCGyr-41rWenceVx4nXM0zeipgIdigUc2Trc1dWFUx4kvWV1ZnBQXuCWYJheXPcYJT2Rdxs-O-dg_TW5kM5B-huWPD9xu0FVy29RrrUo589x6R6aXl8hD5QWFiZ14LYxczHAR9I7jXQeG6vAPsfSy4g00F30iIjHOlmgW0nUHTGLtY1rE5GBbJ4R_zKxptz6dv0Xn0-ylwtnOIDl5ThUP7s21nFCnOVhUTQRr6qflZj6-nR8csj_mxNMjGvfkperqdXfrL6EqXwUAiUoAxRXQETLOuvy_hkYOyHweH5KcO8In3aGqvsDlFdw0v6xZ-2g-9Tm-kBHYW62r4alv66FIcson_ZJdZYcITnldDz_7W5wxz20bbjV7c3n9XrPSYeR7Y5i4Hpe8o-2IM8LHOQ8qQoNV5L6sruWQByEKTBknlcEposuhzn-_OQJB2k2dXsT0bY-_yhjv1cA7FDBQ8y1jCjt96AR0ob33TDfmIZgLeWr1ixuiRO4OF8-_YDvoo0pC3_Qr7-xAkLLShr11I8YBpCZcaWNRL4iXkP2Q83n6mwPoizKS3vV70IIYNciMnYyqhival5O3Gjid24hp_aFUsJCJEzMZCHbcCyOGQ_bhxFsMxJc_NUzRJHwU6EG-2DiRG5Qt1e9yTFunXBMib9rvW_2mDljwAf3eXLNwEH5a2F5WqijeqV2_wHxYCjLcgvncYgDm_DJI2gqSxl6yHFxy7z_flpee5C8gnKocGFM_cHn7EJHg_Ff7_VGbJ-HsbYf9Ff5hWijSwwnMTIt-tcsyV3EgC5cvtPL2chEZbtm4JkfQDoQMdUw6XGb0gRKMEhh5UqDD_SNUriwXZAvMImS4eTR445f72dv1FiT3_3-HO9kUm-Hg4JIEXveacmy2WH5qMXD1_pNXGdFbyJXGtCc86uQvz0psQCVGZxqUpBGVJYvvLcOxuHct1LNS3aeOPb2ZS8r6VWPJY-v7A50-F_t49kIMxZJTuXCkqFi72VZT0XMYkyqM-sOJa8fut3WIeGWe_7XFWjLINXhXU-svrZkpqVayBvPzxhOrWVpqYD1KeIXCv7asBeAVvAWix6bZ1RLQN0g2ShWj4HWyAkDQdLDWoVvJzdKSVMsVmmRgtxQvcnpKY-HE3KsY5Cg2VlV9uWVBgWbtr7RRHQDPG3PZXhUCqmPL3V2H8Vgyt9H2f5Ac6xaT5ufgEsocVdGmCIGPdYhzyekYnzrPF24cLUfqGLC53P5M3zLKGCjxN6aFeMIc5Tgq4JeU_i9SAbidlLI_p8br865nuF5MpcAFLwLpkb7cDVc3j4YSpqrIW6wcVeJmNgscsFIJ7YwhFFysiAlYmeIrVpmxYQV9VTVKEueYspP85a83B7Q4gQLRcZToUQIzodPORnPPJ4Ct_G2-PWTOKmyR4DDgWQlLrx_e4LC68rtV6muCHUZBOsFpb5OGPTIw_Zd5Q-ZFaCT2J1v_yU3Pfq_zc5Z4AIO_NZhD-Ase1HOjgYYmG74btBey_tZYfVshrz-BX5BfX5GLR3hxLi3bwo42JuULOdBzx86WR1ZRjpKpBN-WMUDePaoYezeXADYEFqaw6kJkTXhGg4lUtmOKAdTRrmjFG-UP90MuMl70AFdLtvaHYzRZF3L-dwo85cV7uSg5ChPsaTybra5NCaocuHWF-vdHF3-IcuWlMrE3Y2rJo4efUQbemwlWiMyVwdFypPaPDQ9FFMN4JdOHay-qOEhtI5Y9LWChh9W8ybrkQv9c3aNErdjj9qlopTu7yNb7bMFh3wGotoN9r6C9k0faPs86QspglZZZWNGNkA6_VOVrvIslJnKIwNPUCigC25-Kq7l5UyiGdCb4u23vGAvcaVHVk6LKH0MCqwaRXV-meS9XdH-ySzncr6Q9yUzLREYXc3R2qLDDGj3oq3PYro33wTwmAKgB_8jF0IovIYisGAQ1uJ86OdZJG6NmyFoNwcH1C0R77VmNREmhLBVKILCNHB44j7zFQSjGAuwElfcdHZT5zgNJ-hcJfGxakmQfNDF4ysK6Tnm4V0mZGCZdewzlaZZKvxbGfbm8IZLoGnCSjvf_Q5EnIK7C5CGjU9tXlo6bYhuwec2mndOxsBNI8Py7BR-XrSx8spdJok8PJghvwU8XRbmuYj38Vb62H1RPC9f5-iP8069g_bOwZ4N0Pv_zxmtqvWFNchtQklPLs_Op6VsVSzs2rire0UYGWNtarVGqAbDWElWZWXRGfnW-Fq4ipMAz8apKtXNHAM5DeJtoGSmyaxxX2YX8Zpxxv66Fdae7d1c7jB38gc1iQD10UukyVcemLN91AeTpqknx9x54sFMijIj7iLbGpVMDlWiq9F74bMwokSsZjAgLWGPcE4nWYypXy0hct6YqocY0_L5YI4wdDzHWsHzlPrMlvIXWgaf7X6P6aXQ0OylfULov7X3N6qNjxCKQrOtuhTcR2F4drbfzGmmtdWKxR4Z38R9Ns0irOkW-45iadg4lCKQ60J8JCTH17EcAPmRaPXDgkzVY_DlSvX5rCMtvU22Vo5m6-gonWovm_5dW4iMSv-dIF1tPALgrZLRDpJ48bpVJT_IEkFV1QicvFdMTNzXcnCnAfSE2q3HqQeJd2ayDc6TB4TvUw_kQcDaIXjXJm2uNi1XLIsc9148xy9sNgX_h610hu8-yMz4KYi8_uCiF9zNONbFgGy0UANHF7xsTl4Ozslkxa9bFeU0bnoAhT99zl86MICYNXsI-JIVnE85fGsHaQeup8E4sIT7IFzI--ym9Zrmh0cvzZXxLc2hwJnqnoFsUYnk-bX-lsyB-HKjlKMjqrURJv4gF7gbFG0qOvHJqNC8KVFaDsbQnPFB24Op4KVAB8Fk4ehrGkx59izpgu7mkJXBMfO7Die3pefAINYZCb53LwSuxd8d17touZ-afR0VAXqY07TejR2J3SGpf2LvvI8wCEADtojLcVZ6xwpJhvvqya_8BC6qoFYV1J5Ugex7pbrxLVzhrDQz_dMnUSVdOXF11Xepfi_l8ynkFFlGqHq7wUX4JQztEsJAoxKE39DY8Gui6pI17zCcXHGP5-g55HJsQrzlck3qLAGMTFVKFl1bx_Gx0pwriaRrgEHVtfLuz3Vyn56yXIJL_B1HACciQLcwbp_1Z9O6D7hss8uGRe3V6Mq3yTjyX7Og0-Um6BQbixx3rfqMBa9P2oTVl1PnPO6E3gOmDQmRXfoKGdpMB4OuDit5MCdpYTZTjNxHV_S67zvDvCGlLGlp25I7Vy-Bpg4pWnwPGKjU9j6t6Bqc3p7kcEdVNOqHi584VjBZwooirE03TGwonzMRnIkgqN0aMiA-2Mm0TuodPhQj3b1ISf-qcHmF60LAlYD2kWE4NenoDZCTt3XCdGFNePP7Xnwn9WSeSYjQrJXhCYVBrWwpJta4jXALz2RQ2n0pVwJtoalN3rmil0BQFupftjDPywscg-JNVJWf5utePI22vdTSxIGl0EPwXUGaEBDbRpX-Psy4T9vWfuZRof_rOsXbq3MZpgAfwD9QCbIT8MKQ0557xtPx28-EVEbqkY7Z9obg_pViXB_jBiNPQHH7wvH-fDnFm7xuQRfhSivWNI2swLh_Fyw83tMGXfasBKXLsA3bnX6CHz2UynkLDMNB_pxlML_Y_ssm5fv6aTLm_xBZuZtYxGhp4ubwznusY20qrcu8rbKJEupogaysTpwTHPADOjoCF_pcTampLYcyT_a9omvICvI6oMFEJXjO6R1Lvls1c")}`;
    $container.append(modalHtml);
    const $modal = $('#zero-batch-var-modal');
    popupChoices($modal[0].querySelector('.zero-modal-card'));
    const closeModal = () => {
        $(document).off('keydown', handleEsc);
        $modal.remove();
    };
    const handleEsc = (e) => {
        if (e.key === 'Escape') {
            e.stopPropagation();
            closeModal();
        }
    };
    $(document).on('keydown', handleEsc);
    $modal.on('click', (e) => {
        if (e.target === $modal[0]) {
            closeModal();
        }
    });
    $modal.find('#close-batch-var-modal, #cancel-batch-var-btn').on('click', closeModal);
    $modal.find('#zero-batch-var-name-rule-select').on('change', function () {
        const val = $(this).val();
        $modal.find('#zero-batch-rule-prefix-box').toggle(val === 'prefix');
        $modal.find('#zero-batch-rule-suffix-box').toggle(val === 'suffix');
        $modal.find('#zero-batch-rule-replace-box').css('display', val === 'replace' ? 'flex' : 'none');
    });
    $modal.find('#confirm-batch-var-btn').on('click', async () => {
        const targetType = $modal.find('#zero-batch-var-type-select').val();
        const nameRule = $modal.find('#zero-batch-var-name-rule-select').val();
        if (targetType === 'keep' && nameRule === 'keep') {
            toastr.info(__xT("8pMpOBQZToKVPHP4nCAjiKPQ"));
            return;
        }
        const prefixVal = $modal.find('#zero-batch-var-prefix-input').val() || '';
        const suffixVal = $modal.find('#zero-batch-var-suffix-input').val() || '';
        const searchVal = $modal.find('#zero-batch-var-search-input').val() || '';
        const replaceVal = $modal.find('#zero-batch-var-replace-input').val() || '';
        try {
            const pm = SillyTavern.getContext().getPresetManager('openai');
            if (!pm)
                throw new Error(__xT("1_3w8dEHriTBBjUPwDmqr64k"));
            const presetObj = pm.getCompletionPresetByName(presetName);
            if (!presetObj || !Array.isArray(presetObj.prompts))
                throw new Error(__xT("8pUoIkSrTe6W4YF85bsdBmQS"));
            const escapeRegExp = str => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            let totalModifiedEntries = 0;
            let modifiedVarsCount = 0;
            HistoryManager.record();
            selectedNames.forEach(oldName => {
                let newName = oldName;
                if (nameRule === 'prefix' && prefixVal) {
                    newName = prefixVal + oldName;
                }
                else if (nameRule === 'suffix' && suffixVal) {
                    newName = oldName + suffixVal;
                }
                else if (nameRule === 'replace' && searchVal) {
                    newName = oldName.replaceAll(searchVal, replaceVal);
                }
                newName = newName.trim();
                if (!newName)
                    return;
                const regex = new RegExp(`(\\{\\{)(set|setglobal|add|addglobal|get|getglobal)(var::)${escapeRegExp(oldName)}(::[\\s\\S]*?|\\}\\})`, 'gi');
                let varModified = false;
                presetObj.prompts.forEach(p => {
                    if (!p.content)
                        return;
                    let entryModified = false;
                    p.content = p.content.replace(regex, (match, p1, p2, p3, p4) => {
                        entryModified = true;
                        varModified = true;
                        let newType = p2;
                        if (targetType === 'set') {
                            newType = p2.includes('global') ? 'setglobal' : 'set';
                        }
                        else if (targetType === 'add') {
                            newType = p2.includes('global') ? 'addglobal' : 'add';
                        }
                        else if (targetType === 'get') {
                            newType = p2.includes('global') ? 'getglobal' : 'get';
                        }
                        if (targetType === 'get' || newType.startsWith('get')) {
                            return `{{${newType}var::${newName}}}`;
                        }
                        let tail = p4;
                        if (p4 === '}}')
                            tail = '::}}';
                        return `{{${newType}var::${newName}${tail}}`;
                    });
                    if (entryModified)
                        totalModifiedEntries++;
                });
                if (varModified)
                    modifiedVarsCount++;
            });
            if (modifiedVarsCount > 0) {
                const isActive = pm.getSelectedPresetName() === presetName;
                await savePresetWithoutRegexToast(pm, presetName, presetObj, { skipUpdate: !isActive });
                toastr.success(`${__xT("6_Z9nMdrrvWjF0uLY8HuhK")}${modifiedVarsCount}${__xT("ciGNuJkdvndc8QANP4rQbGWi")}${totalModifiedEntries}${__xT("uwGzXT9mxE1Dsz")}`);
                closeModal();
                window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName } }));
                if (typeof callback === 'function')
                    callback({ modifiedVarsCount, totalModifiedEntries });
            }
            else {
                toastr.info(__xT("hxO30vpjYT3ofDSq5CE5kC3aQVQD_kqh_paeE7bgXXsAVz"));
                closeModal();
            }
        }
        catch (err) {
            console.error('[Zero] Batch edit variables failed:', err);
            toastr.error(__xT("SReb-BwO1vTFA1wdYWwuhK") + err.message);
        }
    });
}
export function showBatchEntryVariableEditModal(selectedItems, presetName, callback) {
    if (!Array.isArray(selectedItems) || selectedItems.length === 0) {
        toastr.info(__xT("_rCHeQnM1wgS-9gxhxF18FJ7jqsj_2"));
        return;
    }
    $('#zero-batch-entry-var-modal').remove();
    const entriesListHtml = selectedItems.map(item => `
        <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; padding: 4px 8px; background: rgba(255,255,255,0.05); border-radius: 4px; border: 1px solid var(--SmartThemeBorderColor);">
            <span style="font-weight: bold; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(item.entryName)}${__xT("9qjvgRV62DeIuBBYZu0lOdzT2114QdBZ1zYFKK1IiCf3l6vVTwxqkSZga7tX_TRmnPZoTPSfjCIaeFOQYNntWSCCVFIMCFggbSj9VHiNoxE_0tJ3U5BKgMIeviVTiQlChrBxlbvl3oq9yV_E36eRidSwNoZlEW5duSGvgP14gOE8kAzYVptUrZhOVQ7JFjb2ipnjIu3-LkvBPieHe4QBdLXO3skNznor8jIKWgjHIRy1Pg_TcdpkDH2ER63IoBUJSmJ8GtgPDpc2wRaVH9kdE2")}${escapeHtml(item.varName || '')}${__xT("eQrVhvd4Z8GRN4b8")}${escapeHtml(String(item.macroType || '').toUpperCase())})</span>
        </div>
    `).join('');
    const defaultVarName = selectedItems[0].varName;
    const sameVarName = selectedItems.every(i => i.varName === defaultVarName);
    const $panel = $('#zero-preset-manager-panel');
    const hasPanel = $panel.length && $panel.is(':visible') && !$('#comparison-overlay').is(':visible') && !$('#zero-quick-editor').is(':visible');
    const $container = $(overlayParent());
    if (hasPanel && $panel.css('position') === 'static') {
        $panel.css('position', 'relative');
    }
    const modalHtml = `${__xT("0LdYeDixEt-fZUcRh5emStCTfBhlJPys-cZaNrWIr1VJ2h619P-NHFYy3lQ84vzX-QvY-01sQ_WdPgntMh1kZbcxlv3LYc8VfMs-6ollm45boeZmaRrt1GQVmrsWBqw8abiARfB-B5fNlTxpu9X_VOq5JzF7z5IceCzCkIaUN_ygn6PXXkoA0g4nkzJp23MZnwxkJh0K2-U4-gi870BHYE-p9bUhDrDjw-OdabOGNg05PGHyadMgn3jcRIPbHr32K-Xv0fbFSccRBk__g8J8yyDlKb6XotJzGukoxq-Kvx__0TOEaWpvuvgy0W8DiDdhrCuhc-3yABArq7KabTZjlOY8EGFBNmQd-TKgdJtyVMWRt5wN7LDXcK22ZO1aKySNO_mMEDyLz-zbIZSCaSWyWJA4IYRzQpjZxDOOV6UHsFGLIp57fLUbS4VunPddWANHLy_mvqy2gs673LVUeNei-D0ji3CSNyCpmJs-NoI5wfCFevNiRNGVxiIbFfcXf5vFKVX3JullrsfKEraPhXq0wDCNBMUdQTjxdsvKMFUILZRW7-NotFm2YmXt_1Z-3iGJwAmzOHvsgrtt2rV-5eOQP6aobyb6A6HtQW4_83qpla1YX9gv9X15EBe2u60v8fZQZNu-q_3zisA2zpz95YHt-bCiVZB2DGL78_I7-hYOa57Xp6fnkShTo9zl7bFNXNw7ycH4V45PDiLqfJp04hGki7XoOMqfTzMBUjxpwICcVa_gJ_kZ2m5BE_cBm91OCU33gPpQ__0vF_fUBBKYXOgmzEQPoxz0X4JMa37-owizc3zI7mSZyXzhJ8glEkUYMC1T-SW6qAEWj_9tJrGwU5hdpQFSzkRKtZGUDCv5F1CYVdC0bwVSBLiN6-LfKoU17JWcPX2XMaAsItiaKjJ5fe0x-TLaceOp2No8gPIH_hx8Gr1QVfnT5Sd8RA5hCSzGt5Zrb5oBEFljLG0q2mY9BAp28GA4SM44arE_y5gg4mcltwL5T0FS5ZPZETQI0mVpZyNk5jJr13msZ3iU6i3dU6JVVJMrmUlFhoNuDFalwuLQa4yjfmd_Rivw8AD495b4_GoqNLQoyo3U-BiBXshtoqBByjWYlX-mcoNH8y7RcWLMfam80_4WKFXTWjhGMtVop4q6R_m0fEI-cEaE3exeYcWOKK0abmfRYeyzCZ7oE5LHKl_j_LtsqivnNsM4_Oai2jDc13VxQ-QpV-RHHEVifgKOpJ90f1VTmOY43NH9Yj_tYVqqpFYGp9UTzZcoQLWr2JxN1iBFdJRfwuEg2MGkP_zZAXJHmvnjjVu1rn74C2IvveTH0uch6cOZaxrD-MWN1wmFCzQnF0DcjDSG68ietSqIhqHCvlbxzux2aL2TOBW2e23VHdHWF7ALBmJOh3AdvHFId0tp55QdKx9uUMH6VzRm_AwAYN6MGXD9txTeicD6IoxXKVrjG2VjNKPArbO1VlpZT52JMoP4TF5UtsbKB6T1lKJ7Ni-bZCWV909-ABd3KVmLwtSdTOURL0be_8rAm14G3fDj2SqIxIck_yfm04jsRMSYmmZNrtmQghcgOzhw4sGuBYoARj0-cPXARLI4Cgyymdn7eKIQR1cSyIpJ61O54lqhSBv5iEaG8mRBIZDWe-qe0vSTWdPuAhfy22-hF0WczoDfGgOTLeN5RudsYXgmbVo7FtCh8KoMqZlqRlZMeqPaX2DwJUWo3QjOqpD213Rw-3Q8EGZJi-ec3-NoKew3XBtKIRh6vRo5goQp4q1Lly8lIRIU5Xj5Rx_IclglE79Ko0Eb1R5IQ_j-LQyrRRoBlTa90ACEtcA9rq5NTE6mAgY5V_Kdnx3zkWoEcDkErYk1EwfRTeA4yuh1JZVtNTHcQOOVRDzp_mVznKYp6enUv6fX3Bdeh6t8PizBSV09L092AKJ8EOSJLEb2XZxjar4Ww1rLMUOUeszgYhPxiQwxft4ra-ApRXODvGRygglcbC1j6yVkLMVzWOj_6NAPoo9pJmV2fvy0q7AYZ7FBcXe4xN-rIu7cC62GqYGjb4BykWDf_bKPH_Sv1gKG0ZdCQGRgLOCXhLKZk3sYfEj-ouc9hqSasE6dVxmtMqzjUympfmCBTYQKJrDUqi0ytvqpwW1laGzyZL93bTrWHQ6UZUJQCMqWU0-x6g-7rGGCfD2yiewYSfNZDYvhMdtQqkKVmv0bN2TbsRRObz9kOUc6icGF34d6oXh9L4S1WhFMxVzaW1_OqeWrdinMLZibAibB13zCF1d-HEQHFlwloKPcr6zEcUhbJGVuqwM4FSuXS0yzwWb68khSnSq6IljpE0p5ISiJkbyDgzleZBmN0m9D7dtyi4NQW3sbkmT34PiM1nvlQDVum8JysPO-tQYfV85IoEfh6IARFVJVeqHKPsaKyhA5ldKXfHPL_oGZpB3icSqAfvhTTWrInpXVQHFiOAwdwMueVUT0BKrlFV9gSMJ3srTdxQGZ_8WFzvTsf-FVJ_CBSayySQc6sVq4WpOvNoVDJnnPsAYDIJcnHEptE5zS5mI-2m13jOzFbQKuapn09PYHWfe05pW92tZYnGKMaolRdbhmO83jsoTM0qQf5Zy8b1MhXb7VqqyUZku7wOkmOKX5fMF02iqUQFaH8CwojCXpfEUnXwv4_h8lS_nuOdhfabOBeQhQ102CVR_iMYNA--XsBo6h0M2AI6UeLPJsVSGYPvELTc27SiuRhZQliHFru2CU5qiCHsTSsibqWwr68niDJqYrwylE6QluiADzUI-idTQQXh8Kt7EFf3ThlndZsJ4OVNenTS2swyMqxhLqQh4NHTXo420451WqvKSL2LwiPw0JonC339xoNlEs_EK5He54vqPAzyHg1y8NxqV1EKTWVxtcOAKMOTa7ndLBamqaeCRRd5dnzw-2nmbQ7xOW3CGdIb7OB5ZtIO3LepJ1pjKWNTR_ThAWtIxCVK--itiCTXHmnrcjuO6-IjBCMUT6P8Aia3rfkqskntcSBMmwecLVu6FC9985qmRUwntBYVU8o8EjFBrtpyluR6HQd_tI6OGmuIewPGYHdMozVJM8Io34_KmQYqtNGQdUbBgxbCECuR5zS4PP0Fsbm-ODVtF6Z8jF7y4oPDaN8HlnyjhfLBKSsocDvb3O47Y09dAED3YNEHiDdEqsDQFw6U-ys07wXUYa-BQuBKUcztLWPtQJduk_PqoHC72kM_BFkQPQ-9zN9Vjss0BQtU-Pk_tbtVKb_Ct-eMppyX4fIGRiaWmHVKsUMmCkukhpn2e7fiw8zPQe1kYrSWSkqB-kgk4q0mH-Czr6qHhydUb2aYlKkRjdAh9S8Z_5mPG6b2NKeOzpwU02GV_6phvO59-vCyrWOX3Abo8aWkYTBwnqP9qpcsiYtPZ17U71biZOFQzBdGaMFB6XJah9Fdfeaocey0xmTgngXZ82WpLNmmR12WlofyViHFkSOZYO_p3TwiVvz15NNtUu7E7gNksmH6SGkEpTUXfiSiRTNc90brFQfbeh2PMvgXrNc7nwQspwb8w3ocvOjGffFplUtYwxhYHXo7odsCW3a8uG29COfTO4pb3t4265oD9TXJafLc_LsWPyLUCSOPUjk3cMkZZxdm7E4_eMBd5OnBQ5LD_YnDJqEjBs2cYeC2qxvvEJNR7z-LSY-cv4Yo5Veeb-kVuj0bjZAgrdTgaz5BOccXRsV-RwOx8dWqoLeBXA14N9MEFmxMBOaEUZYFk4tBjb-5UYkWtJzPd-bu_RjQDa0ZYbf5xrGcKIC5NserR9I76DUjQqggoSVMaOBgdARJ5ogJdYVqWXAoqmXzuMXGlMbcemwblZMNmYZ8q8WcYdR5rlx8VUyc5Xm0XmF4A-hL5PgkxkdYavrTMu_ceIBfG7Vg0tAvQhk-uu4nmkJKxAVzb2gRBMkDdPC4B-3GoykxGbwDvA2Zj__H_4XtI6xj4hli-ZX-fLInDVDGTVrHW3qqjVWbSpACJ_lLesIJ90yH00NPUtG2RZ12CPkFwUgylhcG38PLIIZwpzsfTBhtXQmK2VVlk66OgcSUbR-V_vG1qELHqVwvFyc3Atcv5YDWsHY6X0hqBY1tnUo2kp2np0qufhzWcvXj259NRPbAU6AsmMTFBmBya9YCJ_B3Vux7AugDImqCDA6aunYZ2bO1Z")}${selectedItems.length}${__xT("wzdD96eOd_7dwEhJRuGkZMnuwZ_SiAidayFHHfE7gZWbU4AmwO4ZV11w3jihkYi4IgdTm2ig7Mt3fEAJ6pG696FXWuqxMLsCVbGTZZZnQ9uPC0vs2S5EV4eR68mhd_XP24BtB6Wl91DjnCmocG4prfsUpJiK80SzwC5HNGbU-lvIXSpldllFbRpJjhaOvbmqMcXXiolEl74H4ZMh8AZ5s5iq_SODJjQ4qOtU_aImpleYdgumQNpmGAUK_o73kOUmx6m_kBj3ii6rCx0qZFWvfJCth4xYZnDlRfvMRWSbMKhj1S8gUUZY9t23mzY5SzpUaZhYKG7WZzm_y8MYlzhLdWO4LemOuCPyRcUELPyGEN60qKAFwixsur9aJEqtVtYFKEjZq-sVkYoVMJHR0WnMk2H7NGyQ0vKXOivtOYFjQfYJOXvr7wOH9qaGcDu2It16xuZJR5tOnw-XXdOP8LJe_LFSwV_QnP8TulKUYuEuP2N3EwvCt-NyipY-PRWTv0AHLOdlJDCY97SsEgGq1MzBJzMskpfig0loqF8Zt9yl2BrMBkYXWads72AlBa0nY_Jzsz1Fw69P3hSDZZZzgK9OzyA5Fpwgvgv9jyh8Fi8cFP2vScyu3MJ0JTUjZcxR_gysTQvByip7PpLRXoZ4JG-mm7BDVBKgh59FRFcb5GEXozuHAis19hXgEKSlzefSBD6VHLApW2oXk815xg_IHe__0BOunPmQOvqjxnYduv8LdcyKaCNdezEz1z_jRd3rQ4olSdXs3DYcv7YItJuGkEZ92lCtG4NPhJFtLBf_oMd5hTWqq2dKWoTqJsQktP0umV3vQd8kKdJsufhpQB0Yvc_cschVJGX1piaDhjHteEzCYall_3C0m1TRcYWn1vUvpt2iSwoL3UGUj9Q5RVqibFBnLqo5lc55waReA03-GuhYKN4AxQ36QQpyRWqLeploh1mMern47CpY9JQTx6YrB69iXa16hsIFFxXX4uNV0eIHxFP5bfskCdnrROsTOwokmIPY1zsEBMHRmvl8D44-RuSzZ_FsavnLAEintVvBB1QImlSGkQo6vPmdGG5i8lrP6tRV7VIa9pFRpmEnCepOV8QmRskIpjvsObr4FC1TATlm95tdMeUc1Ub9Lp5YfSE-mFsaoaMuhpYo2QNWCQ9DOX5l4hJk-a-gzrVhFSwnYCs72Aa70K00y6bxflaXLUeAsz7KSd8B7nS5KfnWXt0w2UUPES7CNvZvHYTWTjQw_qlGxGvPpIXmYBp67gAL8Ff24ujJE2unwElXYjJmTS195IZgH9RM8pXC-pOSDjTqDa95p2PEuoK9ZcRdOumrPAJOpISPGyHFDOCLXnsstYMxxcqp9AG-_MMSE9ESEDe_mrUEYZ-C92XBz4G_Liu2nBdPEsRonTJD48ojJCn6F11o6dIr8MhoHEPV2zOWl0DHJxByQTB4arPEJ-WirInkgO1af7umJmmavQYL7BeVz0H6b6qYxrd0BzeEweiVlyBhGs6ECZ8x7V-tKRNWwIgLdmF0NC8y9iuz5J-3qUJzLUmiTPBrC5hPf5VmAvkSP5Ktq__ffgGmQz9f6nO-t0")}${selectedItems.length}${__xT("8o_Kgg7f6Br3b10uXVs_TxStD9hhimhZ6BMQVAatJVBY5FywPxW3JB_RP6KviuwYluirnN5IBQt9RRd2BEnFrCIhCcl-9rY6PffD3VK-tC2LNIV5BlMDmajLV3hiJ6XGsnNo3xJCrCQ1lqQAD9oHed0PR_iOsY5vL7SS_4fRJSTDP7fsdu5uISJgkL6zhji3NRcOJS7oaNwq2quQbWp3Tr3PWwiwXo7mgQ4nS8ugKEB_OgRp7B0mSL4zTjZOLb5eclNrZ--PW0U5HlIJGBmy_nj4pM516sQsFIx7e0vfMHtXzEonVaGYRQEpKR2LqOMfGgnJI1_53MLDWx18tL9kf2i5_mRtbCaVOtIa8ZW2srr8rozfDuOOOkNCpay0KWbJWhthr5E6HuZjpL7fny0p5tR1QLqHYLEy0oH15fmgLkt522qqLYXeqV76H6e4k1ja2JHQsAvQjSiASlom0lf5Pt-kDK9F43nbN3Gc2uZkh8S61uhMLGdEnzO6N5EZX5kZwoMbtS4ZnmAT5pYoLeiR4hUUqgd50uvvxFVaeYH5lk7ZFHp6d4mITdZr_C4f9sHl4JEEz51xLVU5RsGNz98T3x-s8xDVNkLKXSx2vQm2ldIv-aOjt0AYybq3kekVsxsnM7XHcCaixHrOP2NOTzKfYVmU4cGsEJMVJ9Jj7uAQJfNGaehh69s6lk_vL7r9Tu-8nBPveFwaE_lRhU_bOAD5tvMyU2cb34CF_AKK3vvuea_nB7ftGzVagkKId-ooaJk4ZDc_hY9MCXKf96mbpDaStkahKv5L-kXS8xOYV2")}${entriesListHtml}${__xT("5ZCI2yP37xLIX_5OpMbPArXCNLU1t2akuW9cwPH2chGFoPeP0NxISPIQ2PXI5tSseAiVSWzORQc0u57aJwy3PV4iur9DFBdPaXLpVV0dyGYE8Bl1SH7M9weDhovrTVasbTs7WjBCddhZP52Z8U-yP0AtjuWQgs2QTrbVkv-5hi6lYB-2uDajKH9VO6pp-FEcK5RrE5jYIi1eakemF1GcxPUWy-v2WshfhyikjgWJeDxUBrf0BHKdWsnQuDTor7YNVm06U3_DvDNFyBW3I7UROy5XmWjkdJSRhaku4gCl602oYx3SA8hsPuSQI2bLg_H0Fc0Dszf2S0cJJ3muaLIY1rbtWMw99xTm8KRyZx1OymrLwbC2yYzcKBnV7wFr4Z0Y6AuuYTyTACfO7GO-wya1txcVfbTh0aNJbTHRdPtbmambM49jmwrx7KYu6Urrq4hsP3ffsY8VJhjzLw3ipGxEhCifn6zFhtsmdqyPOZpH--WN9RyOoAURXNtV3EXoH478uGeEqhy-6N9mF76izb2T5QewDcjTrpztGNDLHw9H2D-k2rK2VmHNnJNU0CYy3BipignpcDe49wlmi4mqJdTrKA0bmJdy4lU_vlz3W50H_OU3CMgpxviFlLv-nonRnBcfPqA5Im6JPA19v_5XhG-KbCOA8eECeZtfj9JvVNBp4uafho32qgV7MdZpJeEs3kMhSvQVQfuFQv05BcePQq-Uvis0YEphfmGtCVmVhA7yGHXOSwi7eS8nVbQINLeGEkD_iJxYjMQ_mJQtGcuyiTaEckQ-oNWivcHE9SRAXeZpC0sba5jCaFq7hzp16dZo98uiO6WZaHaal2lM5Fw0m2zXyFUaUDRSjGLMF7CIapJ7maGu-WL86-KbRfP26KFfkEdNrHSzSY7iw9SdUjF1cMeHSJVvBOhwqgN_nULYuo0jJf0DbyHbiySbdv77CEzyMIiGracarMeX4JXyy5QVaLaoCHpgAnPUBUG15Ke6v_a4ls1MT2I-6XpWQWksNApGoybjrrJvNC3iCPJ0kDGDLoi5jvA_C7SFSm-NpbOCYad93p70TWTbxYR54RkWYrWTngu5YAoZgyzYAq4SG8acNo9g-YQdglodEpFcgFv5kx4Leq_RhNVfAtV8veR6whLfFZjBeCsIdDp9_gn3LOTZnGBL9v-_QhxvO__fHIC4bdOau_lnQodICyV292i17b2g3dk5ksPhTLc583kL_XvWTQGHrN6j6sSntGqnyoNdRHOpvykj-9WRvp5p-GiTV6J2atZXhTSesoYcztuxo0Q_5pZgCD_5MH77kh978EOPELa1jy1h6rzMDzraPjb0bekAt-l9sBkZ2aDszlUI20oeyvBHZe4jV0flIzDHcxvq1aUSOFHtSEtfZMQ8cfb552Z8V2RMHe0fI3LVMFxQ2FumxmqOdv5GmGJ2IPTv4MIrDcXLw8J5y1PLqjKtD7oBTzz01fNAGajQHlleggy9rbPTPvIKQ3VMYNV4O7GybZG49Oo-0uHtJ8ALkesdkHS19zSgglEo7hVdE4G89k9q8E4VzotCdOjXUvWv8ztCxXR8cpDcyhCWmFzcTHWhlR39OKKWwxPV4Lha2PFvw0OFjHSM6Q4OlCYpd1_7oh3SpOipKITLPocN_e_sHI9EXIPQKwP0r_-1P71WW5yy8M02Xn3_8gVneETK2_Hfe4MfE8N1rdyxkDwQOQMEl8gQ7eBjfwV8XEusCIgCH8xspxkU6fUd70d1gavo7sh7BnDe3wqN9XJErE1lrZ_5f48vi2_yAFAzIGJbZyBf5lbloTXrLt_1MzERVYeDaugeML5wvt3tBqPPkVDIa95OlPFSWrAVC__9KSWeDlDmQzpfWtsCYGp7VxJbyUg8RzqzdBiFD0BGf1IBUSBfdShE4IrvpYjDu3FLAT0hhnpguCHLF0imv7QgCVu_ETESgVVgF1QJ4J12Ynxm_uAW2JdWyxNzdtmN5d_u-v38qdrrbrKMVU95eWKncUbnMHGSiGxqGlDzTYGVWyGEhUvQ04Aaupp_Rag3xMt3QezTHwhFFkV5faA0KXb4n9xrRAHIhvnHabTSLpV0iHhOvkoMgXw41ze8Bih9flOjlO3c9oL1CxDswPAGYcYnANRME4Jn0e786xvUe_w2LeEOgbmxSOY_AYZxCkSaNe-75BJ9hkpfhXT4SZQzy-_xsDFuL_vCrLBIFpyquo6SE-Kq_ZbBw3ZP46FMMDi0-4-fx2JDNfFxKXYfC9sXIFerKiPLbQEBRd36F41-sbjIs_Vju4oiF6t7YO-N8-tzblHam7DuSv_tJrItVZJ-u5kbUsoFeKTdvN_5VW96YMHX9y6b3loIkYf6WCoAbARG7me5FbppggHOB6D26ascrrlL8gwI8I84EX9MW1Yckt2UVbBm5j54ZDA6vy6A4Cd-4gq-U1cRFoZRVhtbx3b0GM-8L7MIRa9UibW9-bATAUat4a6ib8C_IKDLGwzuG2b3DpWm7hnG2a06ZzP6iBNWUnMfp13qhd4z9MEn7WWYo8QyW9pYWuBCCUAOgdwYG37Qnipt5_GF2WKO1NTshdgXKuHNa6TT2LNivS5LO6A64Kzb07XNuZHLSzEzez0Qv2llOqYgDH2YV4V519eHC1fPxpE1Dv9Sf5rX48yRtAjjgBqu6wUGTuF5keIi1J8cafO3A7uirmiAaqjH1cU6X3I7C7BzAnkW4C1rrk9Eq1E9xhmW7NHRn3nGEFwMeTsemPBt4fCvmlvtk2SEv77WgngvR9sfrc-k0WSXXrajryvKRMQ4X7xJGdZZB4w6rTggypG1nKLWyDalG8w5NteYg62PlrRz5Ij7-4ylcyIELNtVxaLJxlDwHPb7_Dlz8VQ--KK96lM42m5LmpkmpLiI3uHa_pINiXu_5EmE6G_qmMSQuK8eKI5F7TmpVOzRGuxEoqxIJWHyduej7NzPvBFvE5RI_jzSlMO6_sSF-_oBK4u6pYhV5Iq5lMBfeeSqX5d5OdAQPBpidNK3T1A6ou0M9-gfDulDJEAu44X-Zd00PJXfeul7LuLIjI50vWoS2W5_F9PcDjQjsFb9b11kMRr9aR92lQEY38oYaEoiiKVVmzkrfK3t2ezcODkdQOxEPQItL5ztQmzQTpel7zyL1vagsGx-iblhgIWvJsTfEOrf-_98JZFnkfSrlp4-ZRazF1qrHxeRiilLYXXmQkBalIl7Ch_-5oQXwnKg1_Ti2aFpBftVj363KWXWwmg_S_32x5N-N_4lKDvBNRpvl8o0JkkjcP5Po2qr7XMPRqxyuFr3y_UQaEuNqvR_fVfwBYJjw_JtBiaTIIVS8YGVsj7QYgoC7J8gmGVw8hghfXu4JMpeF5DpERFteKlTh0rxYgjyK8LrsFHbbohMZ8DnARTzn-LW46C-pLZFEwiXROoRudpUPWfpZa1sHxQ0CS3UrrgQobQ_nMSTyENki5mYiYrshujabii3uYj62igGxzQvHc_j25H1n-2tBzIoPA6uTLDZV9uwvySxm3rXBRCGtBatzu9t9TQXfUsYvFtoEfDdj7x2qC6092MXsTsNireUQBcHlQN2Rc-UVZbuBtj-bsVUuB93vtNVX1eKnU-50XZsq-Clt-WKqP4q8WFo6e0-vB7rdI-dNlMMnAaYmgnNOVqObDo_NZkY2BEyLTUx8J1OSR1v61RPwk7hUY0_Te40a47XhflQ8Uv28IkEiWtsobSwl1QQBsYRMW6j6JOKCYmSD1sS-61aZaa9kUHTOrIWQFtDiFCTISqnzqRJQ-OFZhUtk3aT4Pu_m1qiiipHBvO-xb0SDRUpuT-hVXjFG3h")}${sameVarName ? escapeHtml(defaultVarName) : ''}" placeholder="${sameVarName ? __xT("2ng2QlMg_CKuWDYjHTrmrmNZejK") : __xT("dbbzBytBP_jbMSHWRSKKPkZ-XyvaoeaeKh07KhJmn-lj6NkeQ-x")}${__xT("Xv3-FycsNXBPoNOnvhQaygCTkp315bIvBk0JEVGkVcIHw3IeJp3TbzhO-MBQceeJg8-co1Vx5ChgSBa3DQwH9F6D79odSHM91Tb8QO-ILjecXqpf6lJTQEkcK6dqSP4SGZrAuHUmFpliTw-pHZNN8rZjGRyYdCpit7gaIyFG_sx5IMv2lcl7O5Y0STXAcENRqC_zFb7b6OAjfdUSgS1k7sBbRnI3wTmAYjGIlM9e7fji3v0goJHw-bVqC4u_vuGWXxXyb468mf6T-8YGeXcMh_i-HmlwZyT-462JeKAbrLdRPFmgia8q-2DFydo6ooEBqty_4Z_pI3bYz5Fy_4QgLIJ69ypNAAA2GDnld8PLAjz6DpGOA3cyL9NGGdDZLIXxMoOA6p10pOc3pQFBJS8xHE2ygi8XzeJWmk5TIv5sbZRzmZENoeeqgtcxhZM0pA3OiZ-f4DCnmEJht-WXIsmRSRJIruw-nzBeUIiXrgUYauzcMPrTSIG11TIuh5V5x9PK47xDBiOmME1v5r31QLZbtTBLue5y3SHNnGhGVwDhveRpgChIf7zPocWL-ha5Wi48sFxpOrAIwXcgBLCWVSkeaYp2Uo907VjLNRKS5FVgXgSt5FwMJmb17SbahGK2Uhupg9e2qbtibgNdFlxge2OPJIy8MewTjPNqoBb6XJN8OS08Oo5OMUNpvQqCXmn1qnW554DHcpHpG6Rq-XgrtyUIZdDfuYnCfNzJAvu60xxaoQI4qCROzF3TFvnKvaBiLDF6KTZEq6ZmZEp4hnDUOrc1ybUopmDw4Kgx-BTdzuOpvAGS0xwvOFIt5GMnijIbYiTG1DM10QxLir-mbvzWf_VzAxyqil0op8V8wL7grBKXtNccUbEFnAJJMXZJgt4vYevq0hcmhQo3uKtwiRdlgMesqBIGNqz33E9EdSYJcRPSDO78NuJdsxMnnsI5nh6XEP5Vt9Mq4Z1IeS6iS-ZOFDrVvv3KZfLWFzO3NSKBky75EMuoQIQ1L2oTdSkYUNo757B99wQB2mFeQVPm9F5cTvS1gN0f15xLGBm9ZQWif6BfKESuS80meEudfKpniv0Lz512Ye5GYeEfGGtjTbWXAuss1hWTAkou6rrJbSvRqb9Hp7_EyCU2WzlTRGOZJS7GUGpWfw6hFgfthlYcuUVCPx9Iq4lwH0j26ozq1ygeuSre7oxpEW_ZHdvc3dB_znTriYlgOqBSDDrW-fSOtTavrucMF8r2_22EI1rmnzCS4Q6YdrcLp4Vl8uo3YNTimmkXGpJCoQkpmI5hp__Szxa0yDJu8AgXO6Kfm9fuwfac-nS7u4vJwPioEx0JFx1wPZf8d9V2J-GKEeYUP8UZiZ-5u1sBmb4eQzh7jxesQEgiOs-PsBws4BPTrytlCGkDElDIHtXKNl7EeAM-XzO2_HLuuqXhEX7YSbMfBu6aQc4v3r8l6BEmTc_k1KPEtykvPKjpkPNl3H7yh5LojhNyv9ZBcAULgeX5nRML_RTOQ5EtKfE7zgvTJii8fMPzVAubBnpV0_SayM7vxESjzjbSGAoG7atE_h9WeD9od7G5QaqnxyTJLxFRvix9Tols9u-JCegJgo7GG_AoaR_h_lsW2RVSl_0uIDSORXL9pINdFrm5MZkau7Can_HhCWWU7mbox7QEAXcmN6KSoLhX1ZOKS3GX03DDA1Y3HIJ4H_QApVE9V8wR_TfA-hjTB0ur_e4irP2Yvv-c-NYDcAzC1_JyC97I5toP_ubnvtMThBWgMGUAhnMmFGnVD38f2MClghnUQC1ybf5QSOfcKNADhJ97-FSydPiNqBBBga2ZI9gnaM_L3V0y_81kjitd4xC__Fz6U7sDGHTSk5Kf9iB5-K0z-DFWIFAzWf2Ttui_4CbsXYD9byrBFfWlH-3Rs9G1HxjAfRFPiCXiekRoHT7QBQ8lnF0Pa2tR3qVP3uzT4IkRACIHD0d8UvZ8ZiJ1KEN87nNkQ2ILc53Tp9V5UU7A0u0rbPPFKobCpawJAbaZ96Fbx220YyvuUZupeq9PZs1Ur8HegM0jbYhGpRUhv-AhgROOg1hiXXFwlOvzXkh4gkkt-ya19RnByWyQVbJNEqDNhaMnKlOuQ2Q7dwmyEj-BwKoYGGBb5AXc6kSlnIW00SZ3pcM1lTauMDVM052E5Y4JiflvByiS6gUibZ6KYBwk22eDosMPO-Ix3Nf-VNo_l6jlWE-3HOIou48VAshrPwmXEQNhvtJDxjIQrNoBTkGOeb-Hj6T_aZ7NP6u8GqJAKis2wygFs8qCNf4JEAYQ-SJOq46SCcV0sm3SO1Og-_-eNBIsYoO_Aool-FUD4l-pqefriL8N69x_zf0Il9BFiQXsfmqfLoMg-Xs-E8UK9Ge-Zy76Eg1u1DJQcdqtvDrAyLb4nmyVQoR8F_8-AZ0w7Xu4Awvx2iyyCFtqB7vgk0aRcyQtGgRb8WkCJeoVCdWicF0h2WIgjNJjbBAee9ohn4kDV4S9gvehUk567JbfLVqefWq_ebDIPtZf7LjLWIrPR4aIJGTuT8L0nMSIV9EpRLnHVr9nnDolTUees_kV2Xp0M9gig5kXKqUR2KyiAB38H6zB4q5hxVdyhB86p4ULtAHO6blVuayDKcMXpib5GN3FwXSigCRPvmvF127-g3MV1JWEyVFzD-TA3VAWHDPrx2jbVea7rvawTR2ua5m6HPbuu6nz816tpoSlsHhRiRVzf1tSZdkXhtD2xzH1tTFBG4kk7RrLYUjoEGAiAqjdhMvUfhCxsvNMG8woPEaVCOjQRHVgNa9pOcFoW9bLsC1NqRYGDQ5iiyz_aFS__itMCUIsDfoFOnnLgB1b7K6oNQMLLcdiNkOAjYV0Prvh7WJyhtDiaq2RYB-P6f8eX0m0_0FA75NvauWkHDN_lmyrIS6Re0xkqrdO_CWw-_3VzGVCvv_vFWskphnUQupkiEHJop-NPRd4lr8XelGhpa_pGNWZq0sBLH90X6qOa0wDVaQf7nIzudRHOt2-CCAUdPsc0ai-s2h4AonjVpYXYRZmx2sOlDXZww5cdW9IqcMp69bvBUdJMHia-Jnx_CLkLfL4pXSY6qq8G9krnVF9OMQE8FFSGBzlcz8W4jzz8ReTIVHqE8w5MbcwKl6w_ahihdXjX_mPqLVNRQVTT6SXP-NkoIvQu3Ebjkl2ff0newBa9U7IJHTqRo8I3uIW3j4bwGpadZaMUuREmaZYgTfRPyezvqn-avGo0i5V5BKouA-nVQiKgSpwaBb_C1cH8EG4U-jc6paefjKrwX5RVvcjS7WTNH5iz1SEEOXHGuSzf-1IyFyUTTyvEUN50DM1alWw1bOdUxjqnkGJi-5xTC2")}`;
    $container.append(modalHtml);
    const $modal = $('#zero-batch-entry-var-modal');
    popupChoices($modal[0].querySelector('.zero-modal-card'));
    const closeModal = () => {
        $(document).off('keydown', handleEsc);
        $modal.remove();
    };
    const handleEsc = (e) => {
        if (e.key === 'Escape') {
            e.stopPropagation();
            closeModal();
        }
    };
    $(document).on('keydown', handleEsc);
    $modal.on('click', (e) => {
        if (e.target === $modal[0]) {
            closeModal();
        }
    });
    $modal.find('#close-batch-entry-var-modal, #cancel-batch-entry-var-btn').on('click', closeModal);
    $modal.find('#confirm-batch-entry-var-btn').on('click', async () => {
        const targetType = $modal.find('#zero-batch-entry-type-select').val();
        const newVarInput = $modal.find('#zero-batch-entry-var-name-input').val().trim();
        if (targetType === 'keep' && !newVarInput) {
            toastr.info(__xT("yTOG2YFZ1cctkBQY"));
            return;
        }
        try {
            const pm = SillyTavern.getContext().getPresetManager('openai');
            if (!pm)
                throw new Error(__xT("1_3w8dEHriTBBjUPwDmqr64k"));
            const presetObj = pm.getCompletionPresetByName(presetName);
            if (!presetObj || !Array.isArray(presetObj.prompts))
                throw new Error(__xT("8pUoIkSrTe6W4YF85bsdBmQS"));
            const escapeRegExp = str => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            let modifiedEntriesCount = 0;
            HistoryManager.record();
            selectedItems.forEach(item => {
                const targetPrompt = presetObj.prompts.find(p => (p.name || p.identifier) === item.entryName);
                if (!targetPrompt || !targetPrompt.content)
                    return;
                const oldVar = item.varName;
                const newVar = newVarInput || oldVar;
                const regex = new RegExp(`(\\{\\{)(set|setglobal|add|addglobal|get|getglobal)(var::)${escapeRegExp(oldVar)}(::[\\s\\S]*?|\\}\\})`, 'gi');
                let modified = false;
                targetPrompt.content = targetPrompt.content.replace(regex, (match, p1, p2, p3, p4) => {
                    modified = true;
                    let newType = p2;
                    if (targetType === 'set') {
                        newType = p2.includes('global') ? 'setglobal' : 'set';
                    }
                    else if (targetType === 'add') {
                        newType = p2.includes('global') ? 'addglobal' : 'add';
                    }
                    else if (targetType === 'get') {
                        newType = p2.includes('global') ? 'getglobal' : 'get';
                    }
                    if (targetType === 'get' || newType.startsWith('get')) {
                        return `{{${newType}var::${newVar}}}`;
                    }
                    let tail = p4;
                    if (p4 === '}}')
                        tail = '::}}';
                    return `{{${newType}var::${newVar}${tail}}`;
                });
                if (modified)
                    modifiedEntriesCount++;
            });
            if (modifiedEntriesCount > 0) {
                const isActive = pm.getSelectedPresetName() === presetName;
                await savePresetWithoutRegexToast(pm, presetName, presetObj, { skipUpdate: !isActive });
                toastr.success(`${__xT("3bxfrIRz71nSnfb8")}${modifiedEntriesCount}${__xT("f5oozR-FgDKbm_6xWOU7c8B4SwEqkVvh")}`);
                closeModal();
                window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName } }));
                if (typeof callback === 'function')
                    callback({ modifiedEntriesCount });
            }
            else {
                toastr.info(__xT("bPJjb_u3aENFRKGbJ4_R4Ip7yUks9az9sIGUuxfYk_3"));
                closeModal();
            }
        }
        catch (err) {
            console.error('[Zero] Batch edit entry variables failed:', err);
            toastr.error(__xT("iSK2daUJ2z6RN4b8") + err.message);
        }
    });
}
export function showStepByStepReplaceModal({ matches, searchVal, replaceVal, presetName, callback }) {
    if (!Array.isArray(matches) || matches.length === 0) {
        toastr.info(__xT("ONp_n_Xrcjq7QPC-FQrM7K"));
        return;
    }
    $('#zero-replace-confirm-modal').remove();
    let currentIndex = 0;
    let replacedCount = 0;
    let skippedCount = 0;
    const $panel = $('#zero-preset-manager-panel');
    const hasPanel = $panel.length && $panel.is(':visible') && !$('#comparison-overlay').is(':visible') && !$('#zero-quick-editor').is(':visible');
    const $container = $(overlayParent());
    if (hasPanel && $panel.css('position') === 'static') {
        $panel.css('position', 'relative');
    }
    const modalHtml = `${__xT("zy_6TBv2n8Lbc-lPl1N-n7fQU7ZTwpXF5rAPeS36U1CLgS3ngG8RpTeWb4DGk7nFBim2M3SKIVeL9us_0kaqrcooZHvUXMvGWcgsZ0nKEdG14baar9Th5RucVcTtl5lOnv7tIgDhLz_ruM10NJzjlQxfwoDfbjFqota58Uo7432OVnv8QZLCHeEEwHyC9_1Sy1vM8hV-8KbKFsC2qgzZeB1VFUiHK3cYORtDJvA4BU7hV1_DV4svqyyTZmJYiH3OoRQflrPQL85tDfXxnOPRfPgWYpgzak28_JI76dwBozJsO3w6KpsEdv9gazjfDGgWF58Gx4THwwVBRv2AuZqN9DAjn0xaHqKcOPnDzyGZUsd5aWRgSKfFe7EBfO3SPAZzc1g_hyGu3WxCvhGqvdo_1sFG-2wX0a9wDf2rNZAPuEzt1S9NGTynhGebvYm2XPzlsJrCW_HK4YnJi2TiMZ6s4CUqj0Cl3ZAjW79g3yrPw_lZg39Qi-6cFZg6K3ea0FkIlHulXe9zSfTVx8mNX8rqE2h7ptAP-rW9QL7L2ZAFa4Z4ZlTEsY7KYXYvobF9elnGcqGUz2ESHY3BGmfYGiRjXLYsWJUsf2VJMfPRpPgUuRUdVLhrYgESC34zQ0d-uM8Dtgb1_4nxxC-QDVm04p-RjfK6ocCRUgIaHhWnKCBgFioHrcJ9aEBgirC9SquIHr4DKXjSCtWG5hukM23tecxbufslGWZ0uvlK3ZlpgQQxlr81kNePr79fNyY9VQfais_Bmnsum1mepzSSSh_8kCWx4isjnRhHun6QNEAZaEFYyERrsMP21A97Zow-viSn7EPipEKYdFRzeZjht-Kz01hlGwzvi5a4AlhP1p-LYfa53vdg4lrV0Ag8O9vKeLg0gDg5sdMagMI6a7oj7b0RR0x1UoBMZKXJYVkNaJglNwhfFcl6R8CEAP8qUpijlhElV5lsG0iD4MmZUQNZLIWIigYJXTFIvcU0tZkL0to1DpRYgKxxvCEqNIN_mMTaIYAHfAH3bFbsADjkzsMhlep_PpWKX55KCKmdpvJttWr0-58hLIuKfj5UzQA9gDfhap9nmSDSRsv3F62N0RH5bSEm0BD5rNSH6GXNCiBaZC3HaC7zkd_BJic71GzOrZS1__s9Yy65vyMiQWG6Z4jKIndmmZ9_5JCH-mXtrMsx7fgvxLP81L6qdvejr6v4uZYMe8YH27DbMdlpB93XpGX_iwuW1eXp02j1bwEQpXmfLapmDxKSvQBEJBCwz_-qzDGQZ26Am9EQanoaET-MsJEJLE5EmPF5cEwhA5jyazSr8ZWpJ0XwFDrSKAjKTJ_OoF5GLeCfPDpbcuxhyG-DCQTH5_ea5cPV4jhuUBz68jep1e5qAOp_7BBKuJRSqjFXX-QP380U9FUYYT5VMDg8RRabAV-fP6amsxW29Hj7fsKASmCCKiIfKSvQIB-iF_jGK8au1fKL3iN8zbeRXcifdAWSiStv5OsZUFS3NP9pKBxI-7omuuvusx9VKrI2ww8V7qm-wnOLN9GN359f7bieiEXYFcXXXtdVVJ1ppGWUUJ0LvXYr3f7JbYhJ5azUVKVnXAtPX1dXb5y2AJsWARCQySdAp7lDXaHWu-lnYkEgMuSJc8EVcdWIeniG_qAVuXr7RTcYPWA1QP3So5BAG7x_TPzo_YekGfeniuXpCn5VUzEwFkOSm5DjwjFx2Iq0Tcq7ZWr5Z2R42aJQ_0zLyhLg-o3EBxEJsYA_GQevu7659aO27E6ph7e2MkCaq5jvQ9fKjfv5vXcRX3PDb8LMCxEqGTrZYQIxNfYkYXcenlW8EfSpeWJqbOii8a9_3gavEdmVV9GGA5uHeQb56ZI7qy5FJVFi416nMELkjpQ7hVxXztJONh_rftqBSE7kAU1C-2TQr5c3ZhaQ2hkJ86YR8VlCdbGECkpd6YWwR61qbHEwnDvFLG0sxVvGBF2ceG2YmBJ0IazAXMuRIUjeLW_MiY6S_ewaQ0maJ_CMFYqCxzsHkDPdvCmx31bBLqzCp_DYuKdGpI4sv_QXxFJmMnG7zXqO8c_jyFmyVSl1vB_8RuDA7rKWKEckOfhINu65FKTejD4ab6qpQeUUcfk8jGL1N7AS0vof-PE9Cky5cWnBYZFXbUs7Z2ygt-5184BuPcPL2dOEVW47WdCESMy27H4nJEImvcRCaTEhD9MPuqQxRis6AgsO1D4TbERgYSEXmltNDMULxdMjPl7ms8mYwHgFp9mnTQ06nNacSI417fWUO_UNc8SNfqq5aMD3UXdTyCwXNmAAge9HWZslk8VS52J2qP5ZOIDh4WRrOhCKxTtoHR-qRY1jOGqN1Vp4kZk8KRhP8thvj580jqV_R7ftEvmbKLCCFy3JCaqnvhuRzPq1GIYMTBDyTvRj19tJMHp1IfX64VDm4lRTA9W14GyHet3JVU0L-6UtGtbtFMio6dYnCYYvAyfyjpJkAB0fNBd9qU8xEqsEhGIh6zURdaelPHNxnUxXYr-jEWFXilQuWKVHYnGT1oV5tLm-46R1eALuwJkJXoidIjqvS9EDjy_3ZrUqUh1VScEIkYbNIfj4dbmd8sNA5Vbf0OL_JyMn9sQtZIIwF-CWQzEBceFYiyWlBJLkIUzFtRFTJsl0i6tX-3SX_K1jGAhxiS5xT7jsENuTBWwTQAJCHzg3_rNWqq-9UFZC8IcmzoZ7Mu7FUaTechDlQibbGK0V536yO4XYTt_Oc4ZDtC8uUOYNCYIQrT8lmaGaTo1M2asI7f1bfeXoAcGnxQF40QllgXxNT1keCzjxAeX2Q4-K1IGe70ajb0rS2JyirlPQlxeLPwoFLTsFMN9CFAp0aPVBQ1T-MlxYXD3K0SVBkFAfLISdXhYH8wy_wTEoy_fVYb1vEQj8AUEiQituNqxiDUe-lQTNQ_g0qVrADOIcCg4TkejXkLw5eS9usDWOHKIh4WEe7lLMTlcsNrkEolGzRbRaqabdmZe0GsntCEOcbRW0Ey--e8nBiohdu578gHKcqJODl5tix_RynROFmRNdQlz0AAd6eFc6a5EflDjKsREtlOveKryEs-XGQSIPhH3WY7c5ZL8a9TYIT9g9zC9WyOIrXO3BNfgnsiDlpqIX-BXPcsSOwcAWeEEMw4KBCL7iYG5CD1sKjpmnFmoBSqFK8DdVgibnvaK2SuKH76zMHPJQ42Gw8K2-0n6KCrBRaz8QRiOsyeZbQtEmf5XBFGuw2BQ4B3Zm03yx4IuF7fK1cVLN6A1Yiu2MAaQwg-zxO7mYF2XnC1Nyr1eB6PPbMGDAWPib-CTDd5NjcC_c_xGccedfuoXsMcMZNZbPwRPp_DBYeKjM4NwRXNlW_Kup22vikh9FvE9QHK_9ogEBu-sPcE16YdN_k0eSW0DFGHR8FH3waXQNOcChpErH3BIr-Nhatn6k8wSW9BFkpCmOpjgFM-bgExH1Ap-9Idgki1pY2ammWfpOxsSUlHHv7a5-enOZRohplSIFBmJ3yha_cjn-dW1cvxKDsx-qqIZ8tkitL7dEuGXNyN7d5bC4jPWpfYK2BB5YiiF65kmmySJG4lOjOV1uDnw_8IraiQiJ1MwhWuJdlrDdmXkaAjSxNr3slegQY8U4ToDaruHPWvPDXGP2wyVUaGM0VIB72BRxPjkCHIwKKZpuSGDD9KtX7_2faCHn2gKTbvCOB8472xYIn1PFkj44YLwaIICDcfq8W6rUuNbHjTzS9W7INJjsYSKkVicLgrpKkfikSTW29MGtwCGJ-am-UZzZmKhVg9XrR5phRwZVqwYx8xrX25dKOoaFqnijgxHhMFyin_gmZmvEkcXP39Gzp4OVbRI0i1SOeZP2PF55mFHmIc3ZLLTKTuX_rK3qz9Wjr0bAS2HeWxKHP82xzIxqbNpi8rBFRn-wQIeYLohWU4-3aZCw4dMwdCWCPpEnVYvPz-bHRI6Am-67cEQgk0eYtFKsDX9dfmJ5MJC6UoKMUtsHgLqqqM6ev3ZROyTM-EaID6R86DlLsS15c2mtaqdEpE6oG33JLjFNoa5nSLq6k-3JOG7LKW19-dalZeiOiTi0QqY9mUs4k5XzlLQRQPymAPbBbN5tKEUFWBXhyg6ZUxrEM6pFLWO3Fo1aDK4HntzTvtVdF6SdNLoLpnpIhLMst26SUui1Yj6kzDLUeCqLbVJOoQn5dkVYqVPV2djUACAwszaDYi4Sv4KbiRo47OxVXVE0Vs5tA90Q61vKyAAI-fcCkmE1hepkYqP_ETi9fwXQqS9GoQOQTndIqbNikLIwEdVyrs5YSKhrtK676A-GWh0rDMtvgENExWzECdCsUTLBnu1n3VELcKmxCTR1YDDz_oQfR2D1pC1n9gp5fkBRccuQLQVkyfOpnXDGDQ2cQS_aeAIPI3fDK55itCnm7sK3gIz6QdnRgOxbjy_UImZzDHhmEn1IOw15defysKWZ_a9iQxFMNarJbYfytstOg3ytkrigsQ6g0Elvs0--_LLcEvxWkykA4fbgaT07QcJQQzktod2XTUEqSdf0TEC-iuI76gkdgEFSq2rc-UevWLXPhOfiHLoipZa2Sm3Q1k4nUIVyglnULSrCGUejONp0YqqhJX96Pi2x_jMaoj-e5Uyi5H9lK88u0SXNOWNQFKXXsY2pVgktQoAR-YepsSsW1y9Fq03hW939xlm_qRNtY5eJHp5wOZVb6-b5B74sItIuUVjIsau4nBYt76IUIJWvNBqHR-y91FE99cdLH9MfrT78G5fmiuEFBe9CLtAxxgnqCsOzQlk8rWTBB2-HzMUyTbeP0heIcKCsKHH-fXk9D35E_eBIluvcbmbwMEyZPF2MiK7zakNiVrh6ts2IltyZz9bTcwXQJRvt06ZoOD1G1XQJLI7OmuCkDlnSyOpiTWeTLgVhrwB9LO810b6uhRKXqG5uIXCm1EAxwWQz9m6YlruS_zIdO61RyXWJwZRWlUz6x09b5QY_qvlmkoF-zax4Kq0v0fVeYFB5FOMrmrPUBMslk1hONCxR")}${matches.length}${__xT("qE0KOwW9rjkjqCOKdHsCrEWme3DUa4LpwO6BtLQTRfJwNKgkDsk9t3wQcDocxScFZcEUUurYXOCtINWtpxOmrOXZVdyp2Kb4_b7M2O3KCAtnoO490I_NO5Yh6T2X5QjqtLrss6cm7baODEq8Yz00lu2ybyBBVy9ge5ppg9w-7s_y9ecLZDIr0SVINNAxln7LI_0GJLQFUxm3b59X7YXwY0xVjAyqjJo__wHK4k3cZXuDuDvQKFm_5vPHi3VV5CiRfjkKjLpyhsSXLYtE7r4p6HGCfmDWSf4D_DAPA366YJn6XRZxhXKTJypEZpkvDOn0vZfQCzEbldCw3DEpbRmCi2icztfLfmY3FFN_WFn6gLsY4Q5CRhNwmuM1V-H6syqo7-PSMQFA-cyRLNlCf39kk2Vl3QBbQZioV7oPADs-JY4DLypjy2n0jrsZExowKSGfy_DBRAWQpCeSgtUYQKu_VLcifXeb3LIW43Fl3KXvP45-8SUhkGXU_O_Ix5ojGC5RMvaMq3XeqEGqcgOlg3T6EBmApAEld4aN7o229a7DqQNaE4PicPhIt_Wb60lzVW2fjpUJxc0rgXZf03rU0qbht9VoEpgr-KYKtCGOzvXKD1n74d5_L22UAvudOCqXw_dlvs5KAAORkEYbCxse3u3WKHNpjTn3BvHbkJmdigRSsmCAx1VcV2KRO1UkhG75j-9-xDuD0ukfKlrFToi8HF7D0OuKXiNMn5MsSI8ZtGKddE4QJji6BnSfK_kOr6ArfpSLTZSD3sbkeoOeC5qMt4JoCr03nteKOUry0luOsw9Izv28LZvousy-Q1Awz8T8PHyVu5iVZTerP1DrYqj5dd7jqRR9E9AnQKipCzdIEwU8-CcZi-Vf1pI_hJ5zOQ6yGWE5V8xUFU6VGsV7FbIHdiCKi4TaHq0nXqE0Zhm3xB4YTFc2dI5nmVMTIWrGguNxVZ9mofUwk27_7qvLBPu7yAhidXZHFo7r-rnseqJQTzbHK2KBA1OOwyMZ7DYOgVKR8zekKw37lBgqh6WH1Fvy0rMKGJNHfbT4V__aIemaSKth7wYfdVLp5YLgi78W5DwAcR3VArHP00iJxTdqZR7tJ3IaH1Kh8S0jgTyzEryhNQTS7FgTX8CdSO0SZYm2L9TdDn8W1-gjd-6ERaHgsFotncyK4iD6Ir3bCXnYUtzEVzBjBrsXh-UrTE7xBEMpMK7SAKW-uDu7ztNOzAqLPwl4CjueYcFBahQ2Fii0us__f5UbhaQq6gJOuurMq5wLo6VwGzWuLAC44JVxKhxKvi7oqIxTz31k63XtIHj21fWV5nbm7aIRweLW6lN5vmJEJh9ZrKe3YdKew7H2eS2Locra_lu6MkKqZk-tNXB3bMhEEgwpnPPwsBxhWtA6aalObMGN7X0NID7pMac7uCsyFYStf9uVM4tQXwJ5-Tg4ET8uR3cigHi1uXmCWxIANNSevbvtwoiXMQQJBwIPtOqvRH_GKcRvkUIVfkxQGkHDNdvgRqhicT_cou4CQyv_xTpkiXfOkGRR_jGznjMXTgxPgYr8V2MbntFrMrFovBsJD_LW11Dr-aWd1_wTA6-ad4Ptfja4QtGpIpOLFmHrC675icRY4t7HILsf1OUQFc6qxsE-da8apFis1XtH9UyW_CU_nyFoIRfo_RIzLZyqvVx9eOE8GD6RrmrA64nosgQangShIeRNIyxU_H1N9-MThv1rYqjLt8hNZbSHHwIyJrx7F1EyBCUWW8FcMyDQ8eAbSF_pb2cIHlyOZPuTp-yUCm4TLUxt2l24KU6PERsh5gou09245mSGXMnjlaDWDvmyhk_7B8uIPKgVqR24ikavkcBAk1Zsa2GWQEbyZtlSJzoC3Awi9WoWRhOW7JZ_l8c9dlsMMHu2T9T_90K3pVJyoCyd7DJ-KxHyy3-EjfA4OtBp7cp-NcOr0ixl-7PzC61skXN78BXbi5mfO1kFnZvTRezyVzo110qJyIh3wAXUcbamb7vnRsREROBBp7zmK3ZeObLg-gnpKGXApkN0zupfpQjV9JKGjdkpmt37zScpHk92sLBArwlF1hVXzjgfnWrARFIL1KjycvkGYPxwuEQF_zwogOt4_TtplJI0F7JC_tM3Olvmoue307hWteW-GDrtekN64WbYJJMWVE_2N_gagOWtI9c3_O7pzD26R4U5ueqK4uwavjHLk8p6xh-qr9vLkzGQMe0Gr606gOaZsmxyR69kaZJCLA_i-wO47KVaqz8vY7V-IXGmoQyOyOGaDKZ2dGmNtFZupwsDSk8-UJ-dmFvqIoQgYhs7MZIfmytk-mgasXlcxQCerTPMHuACvi4aIRyiwDTjzNuDeEW1Zi7V-0nCc10P6b05CX8NbeyvwddVBv84zz_Mv7esRqpuOqnEL6i-qWe2GQvbfzW2-hUWbwtAlifJbDfUG2iiD5ENt6ib38kzpUCBp9hoH-8DK_hxH21GwghJUHF0Di8sXAFHgCUevAF9SiidwtbPO5OgYc-fvGTmyTSloUUMkn5xin2AcE_72sfp3t971OJbtqFcuekf9Bv8IpuFWd5lLsopeHjx5w7Wdf-qbyd2fOFCdxdonYmreK5Ag6FG_XTrVX1n-sz5X2oYbG_5PCah_APKXtRGM5HRoiT-jIROkI9kc3Ys5_NNtouUMyKC0O9bxMEmIGYfKrjElfkE9ziBe01dBsWa25axC4BptsJ__-m8jZsXa7qDUmQOHTsOsOdVfEyUYhLfpSCaVbGx9fUoIlcWnBLNUFAg9YCQcZP8vw1uVCA3HOljswNXHVuBnhJWijkiLtcxjlkOqOxZVoWMCXFUw35o6q3rw7d8nMcXN-n-XjrjTS5o946_looNTqQ-N3m6In1BGhSgHgM1PEj5UZCIXFJdAD3l40gbwNNvX3z0IO9NxS4JriYVqH4rJM9etnWhwYTyHoOavC8f1m2g1gf9_cWAztN1V5__MNE0eysrPpkm9ZbTJlw0nKzxCQYFuSmVt37qRKcSOtAk37hJKoE1gmcv9BhzoGdENBUYOhg9vIeTRNnOW0FoIGz1kUmoMcZIF0XxcgK_Va9CM2SP1-5aIEzpm9edr0gjlGHsC7ozeXUSeRBQSvrimhFSjfSglaB-zMPzrKPi8AY3gEAI7rWabmgcBaANPcsAdgry03r1gE69gfmbqRExvSjAhu-l16IpkaMULu8WbKRWKES6XV98zB5Es2LvRCbr9sTgR9ADCTCp_r9sdlCrM8m3_SC68680-nzFfE6QeYtCcpNswtycnQmOzweDLT9r1edPjIFUQoaNCIFDxF9b9AzUcslNthgcfVwx9UjRUUbOWAfhdRPpIfbjb3Mop0Bx77OXejVxIF2OLpXtlO_0i9QXJY2itRaQF2mkOfEGiyvSy--DH-RFipOW7VNAJVz20LLVGnKPK5yOCnzIorAOQBfAo-OmA1SU0rqN2cuPW9WjLigNz1eWLfq3tMcPwrQloT9j33AiHndvKOSuUAar3lSIWZDOwiOCPZMcQ1Zp4rCB9Vm5l5IhmEyrAoV4zR6sacyMc3uJsTXP9c7HN40UBe1fh6L6HMpekL3A2bwU4QRbSOm_7RZhH5O-qMHZoLKOh_G1Vpxl87FudWPfvZGHQPmzxxkg-dlzikXW1SgpGhPKHQOckS05BTU5Nf5bpnXqrNBgyZSxqXfttCXrC65n1blNengQFIG_NNPMiOQGW5NZ6AlTdJrFYdC0o2DJcCf_iHbnZ-ZdfYx_vpruMSdUmYtGx5PSFEIi_XZi3LODt7Aw3X4LWhvwcS8eovprGrssRvf8zI8SZKOS83F6URUcNRIdv-fAMxX7_jkC_KqTAXWOJ5FKTLYumRFc56ecrifxRIBwIkR0Ki8xpBGK6TSKwegNVa3kY3VmpzQFRlkxBRpDJ4ook4ACc65P64uQ38mnSGQFVEUqL-UX_6Qy0A3tdALYDC-FER5kPMGpEg58yr3WAgJZovjr6uQPWU8Ia_33JB8T6ujVi9HmiranfGPNjQh5qB9xDZexQGVmqbs57kUyGyp7Vu2QVergsNJdzx1Kj4gqyUgHFo2B9tBdm3lbV7pvoMs4_7Rq-ZRXJaWb9JPSEUUJhmgqMiWuOh8fyXVysZxXed9cNcGj6MdmyrQo0ZGj_Ofq6DHszPqBHk3tsjv6vUEMmKWAOLLFpEkIj1G7nBqrxkEFGCEoOVjq0yy-jYJqmYwdGWq6usELFS9kdzA4_th3IHtJYdZmnyf5MmRtrdQhGkVcmbswwRgsHqV8MwGUVuNLs-VKbFZPWXLoRv_GDqckLAqVkQXYMkbCbHjtKdIKe-Va3lrcPhi4UjTFu8h18W0fQ6Xt5oKA4eBPQFvl12pEhqTc17o-rT-jFW5bM7tLcx0004U0l5EPalMe1DHtU7h2yC8bnRY9SbALcJhSGHiOjU5SVjkTvCfwDBom13pXvYa0ua5ELVqruEU3QPosLuBk238LGEYZoaaQKK2Zjj-jLG4dAukIZkJN41K95V_kN2LCQzqx8M3xS8_G9yC_yamKMyoFJrV6EakzR-h3iZyoIGH1xhnX3ZEYC4yw7YY8S0anMGKUQ5OfCtJF7d-Dvj7c2G4JBU1g3_W7z_DgEQ9uJaeDDemoSOV2yugVMR2iUf1cddC4gkVPtZYe0fXZCffeM4YZd3vCqhmX6GgwHJZ02kny2YymzkxBrrmXQgW6ILh6i0KKqrv0SUI-M86ckfMt32lRVkeq4EiTRE-bq1QERSNtVpWx9LyiTCnVDxIvMoyXVTowHJwM1YYxhUzh1Rhn62yIFMoxxiQdKjjooL7kMJrzvdOZbHF6tf0R2sckWeBEL0T_IduTC_h6cPY870VylwfbijaV19rY2Iy9N-bqlRuLSwFoEJz7Pr_8WG4OPcpN-fv6SltcAEW907Mr-46HnVagA4PQHjNlvuKA3_TKsQwsjA_9cQqwLTOVGiCxJTerAokHDe8yeDMA1YSZKlahqXtF-xHT5kEP4pEKx3PYQ46MAG8HLgZRDMxAMhh1awjsJUwLyVMLhnMOv827JwEjaL-vuU8ZBCoA8fcJvGFjGzDaEYRFrW32KbBtPugYUTzCnn_0mzXBtuYQyP3Kw-rTne1lXdvzasfFpbdcQIXWqRaJsw3jNWNcUOsMcQALiMLbhTeVlJyzs8r_cHKUdIF3p3VnWPi0FDH_kK3atsXM0PL7YodfHPCuCC4jMPtkFkFEr_CkhNCVwjalKMmFOWCUNyudB9hpTuQBcfzS_OoLvGcFQgXDXXEQear0vPIsFPfpCI9m3qHZFC6_AfuQS13YbFmvFqME06zAbxeg-9EsD2gAYkuFIfLj_izMfp9YorInqxgwofnSD4GYDMP-Pm7vhAhXQAX7ysc7MiVZf0J4kOZeHLhXRedToQH62LWGaFlSeFdhL5WRomStImj5L0ADqHfoOB_mhKPgQscPDm5_8unkT9ST0gwdSrJ4eTEnxGOn_GbRQPXCOAG49ALFRa5ttRHW2x-_FXBB1QFhHwfbUNv65ba8FRwCxHPZ1c2AW88Ii9U_yzSm92Z6nZzXbWUe63st6cnOOCpzHlPEyUd1iseyuipltm7b8wWMbKLIGu1rExH-YqEaLvBcTe7hKnCpnpYKOOhH9Jln7dBvFwkCmG2rLvYbVcDnu63RMqE439W-ZnQLxWeWipZZJkhBDGSK-XruHrVkI6kx8hkJvKSHHIJcBML81OlY7fS95Hy7Qt81_AFCxrYZieb_-y0RMr0cWPCdEyFd5bpF-dmy3Ug8BlHm7A3JvNMUQfN7yRICFkdNbnJr2mhi8U18uHJW71hJdEXOpaoYkz2IFvPoNshyHm580TB-pZvhVceot73gVy2_4PoCZMSOiGspMgkWw4LMyzOjPzb4znxV5iOAmKNphQqOb2OsmcxJguzGIiMgU1unq4pLapBND-ie8MdRJoQUEZs7M2-ztoa-iAop2trSDvfTa9uSWcBqV6acj4usx2dyfpjVlwBUWRcqNNiFHWcvKGRk1fEIa1j_HvU9p-sGM0nnO-hWWB9j7W32ZQ5MtBri-F18PtcygLMkjkzQPAFnPjjrDgvEWO_Zr-KygN7BAQxX6uaOBW79KjDCzbkBAQ7wHNGoFYPnj1Q-ABHRcuTH2kQ_-dNJLfezGnm2A8XXQLQPyFiSINavlkBxUCOEvPb_XhQW46hf6AsNZFrNEvf-YlksC40r-TZqjdCy3fEQy-EljQlhUhEFjr5R_1Nv0Pg1P886Tw7jKt2yeeDNFhO9TV3f0JsgcEnhz9DvUt85LU9cstaTolvD9gwLyFup2Oktcl4m6ZputDYscXTbpAeDrHHnR2LdoEQQRrzKgEm5phveaRIJRCAXuP4k_zcZ9Seh_qyPa84TnjcYnxFygK-FsFWnq0qSeqki3goEqSGlucEFcy6yMaD_s-DaRZ20OZ-YSdYVZDl8nhiZa9WzG8wCMfDq_KZWxd9aSGUVJAb3CyYtGMfKBBgxXQ_cA4va6XXadHzNEcNwxXHQEFk1oHm9a8z27R0ox99TdI7eq8ME1s1ZoJ6K2LMCZ9eKJvUkOK79Kdfh-RcBNIxl0bBB6QoZlVps7sn99nSFjx88LPnvHPhSF0ZvPOG2mesS6Bg8u-0fytuwu-VgwP04ocAmWZZAcjJZ8VENI4Ym59eXyF-fOhaXlP0dgjGwLbWU_v3hKr6HfKLDs8y-MchefST7TTGrRk8HWxzdmUgQxixLVuVtHDeWZFxGjJMVxv4r8Rj_--wdslf-Dw0H8SVG2BRCAvLbtJFRk793YNk5mpuVAjonUakYGWS1Bn4ue2vqcqYQ2bmOeyGvuwUtadtRBGlByVhVDpQ7iBgKCr8mABp4drVTiGKq4kERxSM5rJml5bmyVsXT46x5W5K-pmRhNKzS23JCKX9oY5CHlHSBpMeQzAFsmFHLjUxHOBj4hOfOxzZLFOqgKtyTZXEqYBTk6Oh3c3rtnYjBNF61xWz7Ybdxh41TvdO6D4s1NTLHY-X1yrKtird8IKSmBWk3NfYxuRCpsHbOGwBwYsH8nUtkmOaV8HItagdix1bWjqA9Gi96wBIWb5Qzthbfn8lVWshM7xFz2L5ywyD2PrHNItwGycaeEFDATgUk8uO4d7Qe5BqtxQZXVggUxFrVx56euFDxdruyGWO-UVst0-CjHbtCiHu7UrVF-4JmQZY1SAlR_hC4sr18bWXqo1q5VzckEjiogPNU942D6vytcf-lhmKU4l9nindQ42HGH2K_nUAb6a6_ECo9xIwLAJ7c0y0ruZuRiBTXXKly21VWM3YkoFpdp0PUI2_ntdU2Mn9yLUPTZgTonRuubVs-e9eEbv0f36F-kynz8GODu5735TNjc36zdCSMqNTrTbUEWbE0pfaJ-DCNEiDM23fHfR3WcFz85OZGnT311_3-EmKkb2lh076EAUy_frr-iRnJXZyxEj8gMWqWBOIY9TUnluWOWKmylJdSoMpNDm__dFoKUMhv96SLsMnoN1xcmBxXXJLDGUElPIP5Dm8VqVGk55rYpBridfk-VWH3YgKfG8rl8RUEmbkO06WOesVPeXmZfrFgh5WkSSp-VWSUt5zrkINRQ0AxzlkYK-fwuwGLRJsMvKu2uPSROokph2dWgnLLvPP2fTHdmasx9sR9ELQ4peq9fCsuhwUESBr701ZYSOXyJIzen18gYDukGhSgpGsIEn62pNK09orv86XuvBzUWm2FqR06NHDMdvigiHAXpCIWNgLgUbAJhSgSirdExobKThhzIK-kNliXc_9XEusV9Td-jrSlD5LK_a-61bY0-qNihRldM9WD5CVpnshKDS-ePTMyClMf7a2k_poBbv-vmKJcDe81HCi0YIiv4hOyIJlOOQCbPcaJy2vx3kAbTB1_CKuRjdnCaUu40NfTTUNgnX0_-KQLl7UpSlLtNR3fVbyKnY3T4zPglF64Vcc-y4mgpRRl2mmdkFvG-0aAgbBjYnaz2mmyiw5gIdH3cRSzzY6Wlj1QESkUo6rSNYVgXSQeiy1bQ7supUJx23Q2qYJuddG5NKec4syJwpLZ2io7dm3ZfAObsGUhGiJNWwv4NOqenylauf4cslBoyCA5eoXw3bT2WteJurg-XzJbqanWs_QtCKLVIdeflz4KVBQ3r1ae1TbA2KX7kh4e-vd_uUajs52rEjEYbW8j4g7z3HNwdzAML9dx1gh4vZ75GuvwbOq1WV9jCmxykp9w3AlStwfdTxCCjYla3hGrJ0BMyH3fdeDT3fMYrfXEkpGCKXicz1zx_r8TH5s2J4veFlIKJH6TBOZ2xWh4JXEj6iu9KESa2xPbfwv5ObG33IbmByWHEDO4WBhwZkSvhGt0d6mU8OiVssGztGkhZlabvcioVt8AKOEDQ7CFWXmDXyLfFXFyV648NdPcSj4PjNexhfzKHTALQHzfxWyGOiifiWsPgUzypbx")}`;
    $container.append(modalHtml);
    const $modal = $('#zero-replace-confirm-modal');
    const closeModal = () => {
        $(document).off('keydown', handleEsc);
        $modal.remove();
    };
    const handleEsc = (e) => {
        if (e.key === 'Escape') {
            e.stopPropagation();
            finishProcess();
        }
    };
    $(document).on('keydown', handleEsc);
    $modal.on('click', (e) => {
        if (e.target === $modal[0]) {
            finishProcess();
        }
    });
    const updateStepView = () => {
        if (currentIndex >= matches.length) {
            finishProcess();
            return;
        }
        const item = matches[currentIndex];
        $modal.find('#confirm-step-progress').text(`${currentIndex + 1} / ${matches.length}`);
        $modal.find('#step-entry-name').text(item.entryName);
        const beforeHtml = escapeHtml(item.snippetBefore) +
            `<span style="background: rgba(255, 60, 60, 0.35); color: #ff9999; font-weight: bold; border-radius: 2px; padding: 0 2px;">${escapeHtml(item.matchText)}</span>` +
            escapeHtml(item.snippetAfter);
        const afterHtml = escapeHtml(item.snippetBefore) +
            `<span style="background: rgba(40, 200, 100, 0.35); color: #77ffbb; font-weight: bold; border-radius: 2px; padding: 0 2px;">${escapeHtml(item.replacementText)}</span>` +
            escapeHtml(item.snippetAfter);
        $modal.find('#step-before-snippet').html(beforeHtml);
        $modal.find('#step-after-snippet').html(afterHtml);
    };
    const finishProcess = async () => {
        closeModal();
        if (typeof callback === 'function') {
            await callback({ replacedCount, skippedCount });
        }
    };
    $modal.find('#close-step-replace-modal').on('click', finishProcess);
    $modal.find('#step-btn-replace').on('click', () => {
        const item = matches[currentIndex];
        const delta = item.doReplace();
        for (let i = currentIndex + 1; i < matches.length; i++) {
            if (matches[i].promptObj === item.promptObj) {
                matches[i].matchIndex += delta;
            }
        }
        replacedCount++;
        currentIndex++;
        updateStepView();
    });
    $modal.find('#step-btn-skip').on('click', () => {
        skippedCount++;
        currentIndex++;
        updateStepView();
    });
    $modal.find('#step-btn-all').on('click', () => {
        while (currentIndex < matches.length) {
            const item = matches[currentIndex];
            const delta = item.doReplace();
            for (let i = currentIndex + 1; i < matches.length; i++) {
                if (matches[i].promptObj === item.promptObj) {
                    matches[i].matchIndex += delta;
                }
            }
            replacedCount++;
            currentIndex++;
        }
        updateStepView();
    });
    updateStepView();
}
