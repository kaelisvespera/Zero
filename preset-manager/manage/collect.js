import { T as __xT } from "../../textTable.js?v=1.2.0";
import { escapeHtml } from "../../shared/ui/text.js?v=1.2.0";
import { overlayParent } from "../../shared/layout/layers.js?v=1.2.0";
import { savePresetWithoutRegexToast, refreshNativePresetManager } from "../../platform/preset-api.js?v=1.2.0";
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
    }
    catch (e) {
        console.error('[Zero] saveToFavoritePreset failed:', e);
        toastr.error(__xT("cb_-QfUmmCbj-HCVwIIGlz"));
    }
}
