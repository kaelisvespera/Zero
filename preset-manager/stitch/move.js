import { T as __xT } from "../../textTable.js?v=1.2.0";
import { getPresetPrompts } from "../../platform/preset-api.js?v=1.2.0";
import { escapeHtml } from "../../shared/ui/text.js?v=1.2.0";
import { GroupManager } from "../../core/groups/manager.js?v=1.2.0";
import { overlayParent } from "../../shared/layout/layers.js?v=1.2.0";
import { popupChoices } from "../../shared/pickers/choices.js?v=1.2.0";
import { performMove } from "./entries.js?v=1.2.0";
export async function showMoveModal(items, presetName) {
    try {
        const prompts = await getPresetPrompts(presetName);
        const itemIds = new Set(items.map(i => i.identifier));
        const validPrompts = prompts.filter(p => !itemIds.has(p.identifier));
        const targetOptions = `
            ${__xT("oLZcVsQHHw7mGiohAuEPp9bgnhPXnEZlijiqmrT5Cdn3bDK1d9lYX42w8tFvuz") + [...GroupManager.get(presetName), { id: '', name: __xT("NKklG9u4") }].map(g => '<option value="zero-group:' + escapeHtml(String(g.id)) + '">' + escapeHtml(g.name) + __xT("rbDR0v8AHceKUmhIsOSb7CecZXow6wBYW_T5s2")).join('') + '</optgroup>'}${__xT("oPra-Smh2uPAWM8Do0pwifTLkZbQVcuffjgbdBmnMCiHJfawy3PFWn1ovZKfvn_yvle03nAMPBSypkYrdegW5ri1KoUU5W91gk3lNBqYtIQMmZ5RJenVCmKBBbAgr4wyArDHl2EqNgVrOAcWNUNFBJWD6L0_SMdp5LmbvD9PJJh0gAGduXfCQuk8EmNDqvStBOpyT5XndtBFFS1YRhkCQonmUdl1CL2Z5ZzziSCjbFV8UCTwp2eBi82VB6jL7Guer_eBNsd9rWbt8wsrMro3elFfDvzAhjzRC7zFN48X_L5WW04kmEU6Zugau6XvuuH6Y0ydq1RymL8Y67xOvpj")}${validPrompts.map(p => `<option value="${escapeHtml(p.identifier)}${__xT("ufG3oGMnYPbKsz")}${escapeHtml(p.name || p.identifier)}${__xT("EboHFEsFqLZMSw0hv7knvOBNIeBZFrdZCwr")}`).join('')}
        `;
        const isBatch = items.length > 1;
        const title = __xT("npM_l-HyF9x");
        const desc = isBatch
            ? `${__xT("ArMqoo8x9Hbcsz")}${escapeHtml(presetName)}${__xT("_uVIWYVNDv6_DUfrAqyIiRekxxYuh92hR1Dz_su2")}${items.length}${__xT("h0BAl0xsHZ-T7rN5H8Fjw0")}` : `${__xT("ArMqoo8x9Hbcsz")}${escapeHtml(presetName)}${__xT("85o6izR_jUHSReYmI7oskQfq4K1kT66x")}${escapeHtml(items[0].name || items[0].identifier)}</b>`;
        const modalHtml = `
            <div id="move-modal" class="zero-overlay" style="position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: transparent; pointer-events: none; z-index: 20000; display: flex; align-items: center; justify-content: center; padding: 20px;">
                <div class="zero-modal-card" style="pointer-events: auto; background: var(--zero-bg-color, var(--SmartThemeBlurTintColor-Original, #1e1e28)); color: var(--zero-text-color, inherit); padding: 24px; border-radius: 16px; width: 100%; max-width: 360px; border: 1px solid var(--zero-border-color, var(--SmartThemeBorderColor)); display: flex; flex-direction: column;">
                    <div style="font-weight: bold; margin-bottom: 4px; font-size: 16px; color: var(--zero-text-color, inherit);">${title}</div>
                    <div style="font-size: 11px; color: var(--zero-muted-color, #999); margin-bottom: 16px;">${desc}${__xT("cdRuSlGGJreiYUc_V9ktEg9I0ehKiVMmnrplg1YivlAcic0V8UpTTrumalDexJEbGemqx7sORnQxxOn-_gL7u8OhddZLkpeUdnY_c94mqAdu3-e0aCQ1irkAykp1qddzfwTWn-vysLJIb8N8gHXQ4rGz9Ed_gxPThGgwIRhkXNR5WnHm1LjpROAzMubJyYSbd9cWl_qSdAF1iO2SL3pxtplpRIsegwlxioc2hdy8igvSyH2BpDAesCTo50sOd8ucaZ6tBNtDE-9j8EZ382VN0Xbx3Jo5fWZZIKiRyHJ0dPPyKjsHyhBu1QHJZIvTL4k4GS36BBI7MX02fVuaqpA1HE-8SbxeVmVPPsX0zLqrELcx-Z55q3veWLfGUeKjd9gB9UIZMhHLEvzuqTVx8Yn1Qbwr25i1EIrXsgadtEbqX1J3hZQEi-c3oV00s2eO2gqe6lrBVLq8h6iuf3V9aO00nT1uJKQmv9StGWNM7ei-8W3ZcczqSvPR7CCG5V0BfrNcdBuQENaGdfPQunSsyuDyxONThzHwGIxlglKe3w-y9f_ObS2vn26ZC5hVv0LBqPKN_BZBjKXMt6eC5qDzJeFUGhJrHnkJYqkICDs26L0ywDglJTdBeRoTazFFMpjSXdqTYQRtWSv_DDdzgXKzs6p77B6gK2YfxUxyWLEc7g8r8l5xGSfQ6v09dEdmpKM1_JTx6AzqvbHBPJhary_15OJmypCDuxLxNrbNpPXP7JfT3doxcNVcMdg-AbwprTNGABeC0efQ_Lp1GFipwXHWnwC9hYeB9bJJKLNcWJIg52v0Ebt0Et2WW8GWPATaDo_sBsv5vYiZwhIP6LsYqyQaKRMg1cgbXWXJxn1REmqPgnNbRwV5I__rvLLMk063kvssWYo4kctVt00gdRXwMJGO1oXImnuNKsTM3Ka70LAzCHtYV-qtpAIxblikda5pL4sv4zxSm-ieGQGHY1mgs4sdkWl8OGcwi0FlI_0nONcUGv9y5hLriywP1dzg1ei2JP93dlMcDvZHFk42lLoDC1GieAVuToP3y_A3M_JcoGyyI6t0UFdN6myDYFtRIIaV8T2plTjeaga3IqF4FqlNyPuTGLbGEbbgLZvhdfynDp4AY-vvJKhrfJNGkUZt6s_nliVtMBmNfRVE2L-5bjpS3mhCIVCor6RG1Jiv_vTvWXGVUQ5qNLaSo83bMjAR0sMTI_UQKMHqKVWbprluhedQfnWkpF4UIjGd-oqOhV8wz7rWFWBhGhPfJA8R2waCwEFeFE5-gpLfPFlF-VMQ5R19MIMry_CplwcHI5mwEXbv_pbA57JnEVUW0kW1H03RQO7kgHd72ZS92EQqjKileuBq3kdzgt0skNmb5MJbyZlbYj99f0qQEOuu5AjTd8-wvjS_MEILitwphusKfQ0A_jtu_Oh3CEZaH949usbMJQ_sKRyPYK")}${targetOptions}${__xT("_I-q0AMDH2JC3A8d-6y04cVR65sym3felGXgAnk3TJBDaLyD6wHei4t9F1Fo9JWl1Lr-gRf3Dd_Q_nUcX97Qx6UCFl3ENm5YMy7eLSgY8ycDeXaJ4ZBxQa4KY_oQlpFnwasAjpATusVujhGTs8YrG1khTW6kHoBvwvG7rq8wNUw7OnCJQ3qSxxuzprHz_nNql_rFM0GlDs391d5Ko536ElN04cW2O2ecmTARvcS-h0i8wHVIEm9f_EDH7oxPln28OMV1JHL2g8h9sjhXxIkj-OjWYPFGTFyUJ4oPV5E4XJgOkVeO9mh2M6p8PdjPK5wBzNQY5T9Q1xJWJoA5arjWZx0mPxsyCvVE8tqTkKo3TQLy2lriigpdpAiXMX1QDGkbcLKewNwddiD35CJq7FgOZevFVkoYQI2iVd-K1xkDfy3wnlP4vGuMYEdIpHYVhXkmCeeKLaPVknqayrtSrp3oQlGyZgnO8YYicouPcQXpdi8nzPYt740FlqqWMROTNsz8_UywIKE8RU_cm7qRA3siHblUmLF04Y-6pqigW3jYAA2nIDxSrDF-6LoumHI29JSWqcs2SxfiyO-mBEQYGsWJylJvRZjINujvpZXmiVEDEEL0_L9Nxv76V9Ng0YLp-SwnYXGuGamln_sQcEYDNyNFi1PZ5o9WDOeeoHqppKdGxAAW7MTlay5pNFFK9TpxJjM7Ype4SlOmNHDECJ46-gwYjQIi_VD1Lyx3FYMRmkJdkjVYfD471lngoG8_OphHxK-gs9FfQi4ZUBcOELkp6qpCieONrTJ2GHZeP-KTXVXdChyLqPaC5d7YBcnhq-X2KGUqcB18OP3Z_U_CzKSR_6RxRsrw7d6oZoX89NfM1OWBo5CnZfBcMv0lUo_XnyRnqU_jx-QaUxSlq5Yc1DuCi2NBV9Sf3ehi4yYMppMzJg7tcRXAbXr0hpfSmP_NN3ReZjiEahZgnI9WC3hhw8mJo61smbFroU4LNTZ0kIDBaywbfoADJzdvExGbn-eVnvIofnwXmWvS4r_LT92lhBhUinYEfmA3PS7bcYWtQv_hYmvWRFJNvTpHzK-AYhogxKQO41KfDsFfpxjKPwM-qvdalZh4R_sQzdWAmg1CkYvSaQKv2doUrI9foVu5Bh47471qDO0hYOGSpkULcpObMC9Bj7SJAfEojMjFPOoP1Wwag5i4ZnsHyHlh-dbppzkNhz1R3HjsWt4wmpKCWyWsjfmIfxIifDIInZojJp2D3iBS2JLNlxOQVqsNM4ivakq8BK5d0jzDPcmqWqNT4szI6KjmjkBgl8VbufzQLfX6_eyKzXaGMnmB3FK-tLOXQfzLht1XcYBCGVzmAWzI6kd9ro_5AIHKIMit0FC7tAAmDHOFIRf7IlDbfmp8VzPq2mqdJRYWMRw8r5ItYjw7OsGr0GjoT14_BTczRBjGa7t1jHHzzz0Ql0hezvzc3RlOgcmT5doQcdW6iqhxiOnwqR6cTrOjCo6hXDdOceya4dI9RLrQWSg8t9D4q70m7RBncSC6QzfSfS7FpoUFTkHEurIp_E53DzgyNHU5XKyxhTak3N5ZtdB0Cns1Pvb6LV_-u1QJM3lO_BJ_gthNLT7HH0_MIc0gtHgcmAAonbBTH2770ZM41NXrxY2D4ATLDO2l5KQ85lmNQgNk1CjTYs5kUq5y6PoqaGvRGsB3jnVVY4dL6NcLjHj06yV2knI8Ro1JYmGDzxvdktsUiW7PXyGqjOqlVAvfhCQCo7YTCnkXhpzJlIfQjcyykSrZAfe0Szj6_X1BE0u1aEh_piZDMAsLteiQUKGE")}`;
        $(overlayParent()).append(modalHtml);
        popupChoices(document.querySelector('#move-modal .zero-modal-card'));
        $('#close-move-modal').on('click', () => $('#move-modal').remove());
        $('#confirm-move').on('click', async () => {
            const position = $('#move-position-select').val();
            if (position?.startsWith('zero-group:')) {
                try {
                    const { editGroup } = await import("../manage/library.js?v=1.2.0");
                    await editGroup(presetName, 'move', position.slice(11), null, [...itemIds]);
                }
                catch (err) {
                    toastr.error(err.message);
                    return;
                }
            }
            else if (!await performMove(items, presetName, position))
                return;
            $('#move-modal').remove();
        });
    }
    catch (err) {
        console.error('[Zero] Failed to show move modal:', err);
        toastr.error(__xT("GFmscpwx1D31chUtzLok22"));
    }
}
