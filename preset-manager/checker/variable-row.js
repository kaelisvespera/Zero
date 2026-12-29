import { T as __xT } from "../../textTable.js?v=1.2.0";
import { glyph } from "../../shared/ui/icons.js?v=1.2.0";
import { touchChoices } from "../../shared/pickers/touch.js?v=1.2.0";
import { escapeHtml } from "../../shared/ui/text.js?v=1.2.0";
import { bindVariableActions } from "./variable-actions.js?v=1.2.0";
export function buildVariableRow(v, presetName, allVars) {
    const treatUninitAsProblem = localStorage.getItem('zero_check_treat_uninit_as_problem') === 'true';
    const isInitProblem = (treatUninitAsProblem && !v.hasInit) || (v.initCount > 1);
    const initBorder = isInitProblem ? '1px solid var(--SmartThemeQuoteColor)' : '1px solid var(--SmartThemeBorderColor)';
    const initColor = isInitProblem ? 'var(--SmartThemeQuoteColor)' : (v.hasInit ? 'var(--SmartThemeBodyColor)' : 'var(--SmartThemeEmColor)');
    const initText = v.hasInit ? `${__xT("De7CQu8h")}${v.initCount > 1 ? ` (${v.initCount}!)` : ''}` : __xT("9bS2lV_ZjVc");
    const isSetProblem = !v.hasSet;
    const setBorder = isSetProblem ? '1px solid var(--SmartThemeQuoteColor)' : '1px solid var(--SmartThemeBorderColor)';
    const setColor = isSetProblem ? 'var(--SmartThemeQuoteColor)' : 'var(--SmartThemeBodyColor)';
    const setText = v.hasSet ? `${__xT("Uv3iZTWk6Zz")}${v.setCount})` : (v.hasAdd ? __xT("AnZKlHTfcpfZg0") : __xT("NK6Lpg5x"));
    const addBorder = '1px solid var(--SmartThemeBorderColor)';
    const addColor = v.hasAdd ? 'var(--SmartThemeBodyColor)' : 'var(--SmartThemeEmColor)';
    const addText = v.hasAdd ? `${__xT("EpnPlaWk6Zz")}${v.addCount})` : __xT("NKksjINp");
    const isGetProblem = !v.hasGet;
    const getBorder = isGetProblem ? '1px solid var(--SmartThemeQuoteColor)' : '1px solid var(--SmartThemeBorderColor)';
    const getColor = isGetProblem ? 'var(--SmartThemeQuoteColor)' : 'var(--SmartThemeBodyColor)';
    const getText = v.hasGet ? `${__xT("nENYlTWk6Zz")}${v.getCount})` : __xT("NKuvpv8h");
    const statusHtml = `
        <div style="display: flex; gap: 4px; margin-top: 6px;">
            <span style="font-size: 10px; padding: 2px 6px; border-radius: 4px; background: rgba(255,255,255,0.06); color: ${initColor}; border: ${initBorder}; font-weight: ${isInitProblem ? 'bold' : 'normal'};">${initText}</span>
            <span style="font-size: 10px; padding: 2px 6px; border-radius: 4px; background: rgba(255,255,255,0.06); color: ${setColor}; border: ${setBorder}; font-weight: ${isSetProblem ? 'bold' : 'normal'};">${setText}</span>
            ${v.hasAdd ? `<span style="font-size: 10px; padding: 2px 6px; border-radius: 4px; background: rgba(255,255,255,0.06); color: ${addColor}; border: ${addBorder};">${addText}</span>` : ''}
            <span style="font-size: 10px; padding: 2px 6px; border-radius: 4px; background: rgba(255,255,255,0.06); color: ${getColor}; border: ${getBorder}; font-weight: ${isGetProblem ? 'bold' : 'normal'};">${getText}</span>
        </div>
    `;
    let typoHtml = '';
    if (Array.isArray(allVars)) {
        const threshold = parseFloat(localStorage.getItem('zero_check_var_similarity_threshold') || '0.5');
        let bestCand = null;
        let maxSim = 0;
        allVars.forEach(other => {
            if (other.name !== v.name) {
                const isGetMismatch = !v.hasSet && v.hasGet && (other.hasSet || other.hasInit);
                const isSetMismatch = !v.hasGet && (v.hasSet || v.hasInit) && other.hasGet;
                if (isGetMismatch || isSetMismatch) {
                    const sim = this.calculateSimilarity(v.name, other.name);
                    if (sim > maxSim) {
                        maxSim = sim;
                        bestCand = other;
                    }
                }
            }
        });
        if (bestCand && maxSim >= threshold) {
            const actionTitle = !v.hasSet ? `${__xT("iheddoNVT1J1N4r8")}${escapeHtml(bestCand.name)}"` : `${__xT("moiWpG9MXx0S8Ccqja-UjL5Z2jK")}${escapeHtml(bestCand.name)}"`;
            typoHtml = `${__xT("kH2OGKwRz0AqGRMX7Ir2XjXFCZEvI1mkBzYolGvhQBMTv9fzDNJn5-zjrO6ox0R5mrIY2xAajZ68RLgd4n39l4IsFn6V3P90Xyq_vFV_vUHC-tEtcLdHublk5ESzSdGQXGg1g02r8L0gTH-J7SE_uTXoFYDzVDSxScoeh1DEoMCZ-NmuedMvMeGDjQkE_LfyoxqB31ocJjc_7FVGn_iMu6IV0TxaLiiT_L7Hw3hU-dxP6Tcb2bznw1jflcp9Qvei1mbOluuTLtvVu_kTi_H_IFQLbg5MTdsIJ0RD0EkfapTb84XRt4pY7INntY3iEwChis9wRzt0pxKy_vm56-u4_ABbq4QLIvVfF0tQmQlGsx4ro2zWP1zmdP1v5pKb_ZjCI-Axlbom44sefPMtDISSJ8bVyogeCHm2E4hQ4fyKZ1Td8lJijp5SBUs58yR0bw-nEvELCYhmsXi_8m56i6t5R-xau2D_HtLNZRz0qVrvWg9cFvz0CTejw8F_ApRJOrnkhbvn--XVOEKZ0dwXpS6wa3-zoQi7lO7m1sKmdiQilRmcY0Y00YPNuyR_Py2tz6nPFLv-Zm7Kaozvy9AeRX3lpZGiB4FUj0NfQmbEHyFGi_pJpllRpyL32bpREqS-227NmyiETxH92kySSH5Yqw4UwGbrS8SbBcfFqMnIu0VtnIznjneKHfdq-KAAUuVdsnhIUymb-aE5bq53qUZYIo1MFyb_Dvh82ERVOzAda42aPc3UrFNBUMu-jUpSwNjqjP2NHqTYDUb0xwywe-pqwIRgPtz2UgDKo6T6CiDnj5qN0OiQLxu7PyCaxdTBmkwIGFf7sV0cSGoTUM45lpI4TDq470tz8bjnP7Hm65VPxmVopYdT5d3nXP421xgVZCyev3bMEgvVCUykr_QqcVc_tJm1K7Vr4mieU-YsmzIlYcFnq0ClW_wRxcNn3MbF13NtlgyH8pw163MZE8I0-LIOSF64xGX4czpB3MY8nw6UUHzcgCktsHBOBdkBykRxLjYDAQpi4Id5XHUgouq8u6K5jtyqEiegwthlN80_6UyTa_Snuea-SicBQy50S1hvLZtnR7RM0ieGmkmFMTQw7fn4M5gjfXTUNVasTsO1BtHbm76uYm9sCEQeyYfFT-eU_MwV9SdaJVu3iUeGj8147lm3Kv02Fki2")}${actionTitle}${__xT("HsWFpznTxCp1HQxn8B0rLF67raeg1YCj881Wdpg5Q57CS7EUqQsvHCxMyQkC22Z_5Kjza3NEKaeOXElSBKbik_shmxW")}${(maxSim * 100).toFixed(0)}%)</span></span>
                    <button class="var-replace-btn interactable" data-from="${escapeHtml(v.name)}" data-to="${escapeHtml(bestCand.name)}${__xT("eAqfy6r7JSe-ogmo5KFLQw9Q1GzDx_2glaDaDgYTojhhgZoQRKvlB3OCRbtw4HokSoJDnEJclUozv6aqniXMa4Pr8GYH8Y27T-4ykdmJ_9qeADDnHq4M2kkbc6m9WhLzNFzahDFuK81LbP5HKa2UxguTSv3epQaPIhHjW-E-e2HlaER-1cczMV0e81MeqbcrhibPNrmRlTWb4xQw7uICUCiv7Z_0GXE5FJyhGo3Jbth5DaCJ_lmUG78nxVNBXDGn0uMxHT5ltaNV0KPOrGbKrZXC9A6JFpAzUfgr0b4K3lgXXQg3NJITv4f7yYeEybMnOw7DEirAdwDs7zDqJOF2JwtiOIB6FOk0nhfxVT0i6vJ5WSaZCR-Ot4uONwEr2axexcAgngRPcLWZlvYyeTA97Kuh6klkTaa0eOulAHXdeLln6CIx3llgeSGBchv1sTGOjp1kTO-xp8XgD0Qxddp8lPp1rCI_5mQgGCgFo2BEUNXj6dRd5fsT-JA_W2gYuVMjttntAe5coBKZ_Zij489xA8RZjSDjPzz0_RPvduYHhGCzL1JjgDsw5qeJxb0UVjEzF7ysG0nCa2Wg6ZjFicdPDTZxfwriGIbfnfhm9tSJWkhbnlIGyPXBZckK7PkCPlth9XaHFJkaOuKsw7vgANfb2zzjUphQg_eoLW1sft6BJu5B6dJ8aKxwNV5PgXTS84lnPrz6G-BXy8z0dMYnCgVT0rNFJbytXu9czlYm4D9-uXq8l67v1AbETOocklDIPGwLotrdzjnvZAHn5PxnQu8ae66OcVmJWED972Xt8Pwdnr9rVWzT")}`;
        }
    }
    const occurrences = [];
    if (v.occurrences) {
        Object.entries(v.occurrences).forEach(([type, items]) => {
            if (Array.isArray(items)) {
                items.forEach(occ => {
                    occurrences.push({ type, ...occ });
                });
            }
        });
    }
    const isBatchActive = true;
    const occHtml = occurrences.map(o => `
        <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; opacity: 0.7; margin-top: 4px; padding: 2px 4px; background: rgba(0,0,0,0.1); border-radius: 4px;">
            <input type="checkbox" class="occ-item-checkbox interactable" data-var="${escapeHtml(v.name)}" data-entry="${escapeHtml(o.name)}" data-macro-type="${escapeHtml(o.type)}" style="display: ${isBatchActive ? 'inline-block' : 'none'}; cursor: pointer; accent-color: var(--SmartThemeQuoteColor); margin-right: 6px;">
            <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">[${o.type.toUpperCase()}] ${escapeHtml(o.name)}</span>
            <button class="occ-edit-btn interactable" data-entry="${escapeHtml(o.name)}" data-identifier="${escapeHtml(o.entry?.identifier || '')}${__xT("IZo6YMSIbe9sSeRRKxTfybRAaSNBNhqLnro5RknQSZPK2286tKZCt_b59Rv4R54qsBRgWyOQbbN5hxcI4gpS36Z5w3-C4ZBTph2Psc8OfYR-lr6ZxcBRKNe_MlJiMh_ZI0RsrC3Fyi3C3r2P9QLYm6K2CRItGWJCC7WuBSRrVgJKTMAHHkmbj3_qU0wj6MP1Gbh4T9_PwuAISs-w5V6bssicK5V5D6XFe-yA9dipMCa-GD-c8Q7EdVnRmbO0f1BdHkPxAbowEt28b-WVfuykOTqLsj4VcDUx")}${glyph('M3 21l5-1 13-13-4-4L4 16z M14 6l4 4')}</button>
        </div>
    `).join('');
    let recommendedPromptIndex = 0;
    let maxSetVarsCount = -1;
    if (this._lastPrompts) {
        this._lastPrompts.forEach((p, idx) => {
            const count = (p.content || '').split('setvar::').length - 1 + ((p.content || '').split('setglobalvar::').length - 1);
            if (count > maxSetVarsCount) {
                maxSetVarsCount = count;
                recommendedPromptIndex = idx;
            }
        });
    }
    const promptOptionsHtml = (this._lastPrompts || []).map((p, idx) => {
        const name = p.name || p.identifier || `Entry ${idx + 1}`;
        const isRec = idx === recommendedPromptIndex;
        return `<option value="${idx}" ${isRec ? 'selected' : ''}>${escapeHtml(name)}${isRec ? __xT("uwoOoJM9a_wLsz") : ''}</option>`;
    }).join('');
    const row = $(`
        <div class="check-var-row" style="padding: 10px; background: rgba(255,255,255,0.03); border-radius: 8px; margin-bottom: 8px; border-left: 3px solid ${v.isProblem ? 'var(--SmartThemeQuoteColor)' : 'var(--SmartThemeBorderColor)'};">
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <div style="display: flex; align-items: center; gap: 6px;">
                    <div style="font-size: 13px; font-weight: bold; color: ${v.isProblem ? 'var(--SmartThemeQuoteColor)' : 'inherit'}">${escapeHtml(v.name)}</div>
                    <button class="var-rename-btn interactable" data-name="${escapeHtml(v.name)}${__xT("YZzdWAEz0xtLoz4cMvgtLrA06yIQ_AJ4fDgz5DvsS8_FLiXZ1dvmNXAAsEYXnf8jFJDi80BYCUP5-7-BC2D5LzVgdXMkTHm6RLqWBDnVmncVfMkZGXkB8-kJGMCgkn9JlgtEh6SeN_dbiK1ZXJVPKPwRwAhrYMzOVGtepeukKu8UBBnpUJ2NvsiS7s6nadr0It39jqOzBs2h--hlyd3VKHnYAe7hj2NBa7sKiUfW5F2_vJKR1zPNVf8iC81ETbWMKX4kLNf0yjeXE16ox-NSQ-XdIxQwSjcVgjxQEdqytN1yNqCF0pDFwwcyIQ1iRRN2ymy8KAirQp1hXDFx0RHROkB_e3WqCtFX9meLrVPq96WuDCD2Endaxd13a_ZCRo3RadxVh8kASVKKwycA1ewapqnlvDEmUvl44U5pt_4C9E37BE4-t9vOCyW6XW4COol2HLXINgl3kEE8AxXUVuFoxUsnx8aJ_C_4prTgdnnQ2GSKdPedrLGc998PO8I_mlgGZCpruiVU5ERTSCCkxYPhT5zz96VYPZ6Ei2CJWA-evqgMWVCCTtrn_9lmC9yKxu5tbNHIVJJPHyxputhx99hqnEv8uUq161vCVVhgrc8Zg7EOdsVSrshsvUFxKXd1UVq5eqmFZkjJsapdDstwqHk4QLB2hs6ZVJ2ByUAxJTUqIw9kxRkQZ9jUJlEyljjG4px8oWSvDE0IR2vy9Om9_LH0TlppEYCtXn48e-UWQrPgXCAbme8RKG6bv2NcGNXv42VLDB_X1kHIcpGz0A7TMhCnvcn_ZmtAfCQWCyEs0s7uMZHecNm0PY0tgPZMMJgs84m9NrBU-FKXFIxSZQxKtdXuLazxpyKf0XggcuQYkP3VrNb")}${v.initCount > 1 ? __xT("13OgFuBLth8SIbXgadPRxJhf3mB_PH-cx8NcCGCOjDJOV2cAEES1BDA13adiq0i-cXOcs6M65pd1bxnwz8mckXZwgmHZIL_tLNxiULVcvpMPUqxk_0hGxqS5Q-Jr27cTTFgeuIVIhl9W7Ls0dn7jU1bee37sUmXxjSi-KgTRaEakkOnlvkl_ub0tIetG0Gf4kQsSVIdVXbZDU7QvkxKmYiIY-pMyqScYdGoC4umcCV6gGnAZQWNXUo0GiY3GMqwpDzsbAcRLXTaGWWLwwHrHGJdQlbmtba_4kcwc0CzrxrqqBcn1VeklYcEyIJf-zn-VgwuPqPhjyUNtpHzvgspR6Xftimz1WnrGzHsLFsVLI_aN37KwAZmuNZn1B1pwHeRxtNVTESltb7lw1BmeZTFdQtr0eWbAQtjPekhNs9F_c2pePTcLFyq6SMjvxNP5LBtUXKJqlU0UgjUJ-41FehCVW7JlAdNkMSuimC6Sd7jWwkyhSihU9uGphfZ7Db6Qp6PNPgV-NJko8Amurl3MU5NYF9bcFGeKhjwo6e8XFZTOfC9xy6TeHvqNu_Nxf4NcY9kB5NMs_ALtS8-RcoBcHoBPf7lfku-2dqRBSuqmqFc0PvapY1K-6vpT4Uv1pqF0Bx7gqbNL1uD02d963Q1pZ2Yil5gN3YmyUVzB2TsMo8l8gN4-ZZDfz77_Kc6AhCMoY8smci692IrBRCmacBxC7NJz6ARN_NStQY5tqhfFalaVq7g7D_8sazjgiiD2qnEDtTuQJF6OQyEVyDWDTi8C_ERQCEKA4AixOVWcI6XaCiJaKFlPTz2qFeBWbesgwiOtMWw9vmALto0U1ACC437LAav36RWgGXT-JJnNvVYdZ3zm6dSewsPV4gyem2-4cdUA8EBSfAPRMyH5UCzzBWVrQKVbNBMSNkU-F4T-IyW-qkTSOTQWQbRpelZxufAXdxyr-gsPR1F_XJ2d2-20mmMp") : ''}
                    ${!v.hasInit ? __xT("7MKTu8djO8Gessyqjj5uH-nCrRKg5L3ewny7sQpAtr1qAbZ-UksmIMxpmOjz8LfBl2mxeYVet219eC4ouzfqLjm59MHjhoSvZOq5llAU__llhRKtJNjK_EAha2vV0Z0YYOfF2l22r1siNnt531K_4dqz2vmfgcOhV3C2G8WrmHOGruZrE_hFu4tFTS3Mi2qsr7NJ74gUTEsnq5KoKD6T79WobC2ApHc6Udp1udacUXvMri5FiFs85jDOWIrOhaqkIAVMmrw1aOogg98UTJPCcfS-Auq4G4oMbdAILwayjRRz-ONSH9lRZI76_iWhArDQsB4VUAWjaO7De8Zm9w9a6qnf9z5aWQOMIUqZcXC_z2c6cfmjWNTjINKVksiDPe9LihohKzemtQv-3QK8CMDEGSic2bQikWHxv60TTV7BN-wEHb8GlpSqUpM0pkrvhJe26gq66bsNzn_xm0U7IqDgLDH5Srt5mLXpD4p-a0U3gTtDOhHVuQ3m5WjFu6TpKZl-2oCeUpTGb1_1Hbye1D0hZPjj2A4dP40its45hgF2k-G0u7sMDjqGATnl-UoAlM-tH7Xn02znfYybHjOgAHXGEmVhrE-8pjiALFyIbWMsOCJ3UnM39BBM787pn5qjcaagYm9JEAsStjIctgXCoTlN3DwQcjAOa5S4spMUOOExIodAhrSxP13W6xCxyf5jJJ5QwQkBGWgILrXqcOMRBAArDhxEdFRTgkQaVoIKWnxZa_Z5MWGyF-oWuR0D4MgVRtEkHx4f9iE1bGrXHgtrfpnGG_P4Jw90UyZTnmGuXxqmxWTmEBFGSY_z2gf4Ghm0iHC10o6zFI-5LW-winodV2q0e79MB4Pb-zETW9d5o93DBTN5-NFs2KTOUw0o9bcgkZDKY9WpKmcwrpEA4VTfXb53acXNo0xBuOWdMj8tUjMlsmzvfMAlwUkd62UjSBuvaK") : ''}${__xT("aMmvZCh6QrKoQYQ7eEEUXCKMRUGRW4SCsW5pz9y-H5eMaMybg1z57b7ripcR9UPVRXrdd42mzXtJRZEfkDsWqfB9ATgSueN9L0ZLN6Tu7iubuy3Rjh8646SRX51lLn4-eVXetioleJC9qGLAStTAquReYDE6BZY3NBA21pAnVFhKAcbfeuJ5EEO79qcKMHH8fHZ4KPFWr1xhSsOLTvf0XwOQLaK9ru5T2x-U-Dk4_0OfzaYIMDdzy1PdrPXP0c6rJNX9x5cDkuJ4jaJxx3CLgy1m2f2GeD6KyNFchAqkmPyUa0FRozNTqAkUn_RZtGe7sXbcVwxvcUQ5Qspr0kXz_fQYyW-h5QW0mUm3IuWiutv6K7_9Sz9zVAQ01B2HNic2W7EejCDfQ_9HwpKmQYwt3TUXR7YpJBd4p4mt46GX1ZHQ_8WiDe-bcdq7b0pwX3kCsTUPGq_VodZ_-jmn4IA_WjryqOj-HGj-HxwRoYmEwicK9DtjaICpLUn8TMFOG79Ni6RbiVeNODz-XiJjHHi8gFqd0w8fNGEzBAR0iYGPY5JZJ9fTrnOgT-4yslvtGyBAPDGqBJE4sur7cP6D80uGCZxPqyynnwViI_QTEsoQPh6MwNb2KQAtjOR93s4QxuiEuOU0Fx0EKr4BWHf6HgdewfjNxOOZdwnt4uiemaok76o9w1JNFCrMf2vwJWWDeeYuWNQvonPNwlw_sMqoXezeg874B-eCVdJcBjSZtiuvWAua3LxuUUYJgiYEetMRTLc5aZZ2R0IasMobj763YcRRMpxaXSNfLFuIxlfVzunKcpOiDqmQoPEovJJG2ugKwf8U5mKzghGcHAZU72zUae_FQXLJ5gqlNXUdl1Sl4aKvqRFnXAgl5y5bC-yWvJkv1Zcn5-MjJPD0Xjn6pdrQeldo9XUq5Awwf7j21RuPlRlsDHRy07q-8C9Q_Gda4HdPx23pXaVwosHTptxEXOY-2v7yFpnAHrTWghh0SqEq5745AD2EDS0TayyLg-Y3LM-vC_xm9DW")}${statusHtml}
            ${typoHtml}
            <div class="var-occ-list" style="margin-top: 8px; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 4px;">
                ${occHtml}
            </div>
            <div class="var-inject-panel" style="display: none; margin-top: 8px; padding-top: 8px; border-top: 1px dashed rgba(255,255,255,0.1);">
                ${!v.hasInit ? `${__xT("_XmfI8RqALmlMLj14QrzzHgci695XXOzHBB4L8oGNYiv0ld2XEEv8cHzYbZHQR-QtQ9PREdVNhbVJp5j5OlX2771ofQNapbDiXiOLApNbv3W480V0bnoGZke2j89-cCcsiiGam7_4n-Y4m6Vz9DZDaGmxRCMJB0ej7vXSiPq3MnA5Hvni5DNrWZAZBewaAnex6Yo76Ba4hQju2yYp5TIcGrJWH8bMCWKUzO86XVkOAYjy9Mkn-0Ydqy4OP-kRKTEQ_buNU1qidwOvUpzSuLDX6g6f4zO1J040bpL5rGzLVwGyfw3mk9XTLyA0ArJdK5lI5w5EuJZV0u6QSag903C6aFeJA3Oss2qmAegMth9G_AdjHcNzgy-BEsxJfADnJRzKAOnlwzANYQlCGgqdhKtg0PbjMow_Lm9_2CTKxx-NyGHsLj7xGykNsSBfGSwL9sHDVeVv8MMmwhm0UVDjes-nmLJoHeNUsRTOXUWluY1t0TSIpWv0rz0wsWIDwAXeJjHyqJh90BaFXg3gG1GnaRBsLfDdq_0f6jaJ50Zx4Yy6v1qEW4MPJvIQFhl0YJClGdQq5Omm7Q-0uDarB_BbITUsGShFGuR38D201ql5_JCpyy3tCbJCA7WMyDHudvBxsdaofkc1GZZzNTNI_IDdDaT81n2f1BFCkQWPr9O5z_aBOzxN5APz0Zs1bnU5e0onWdOF6oDvwJmxpqPcdFMCYbXDtRJHZANTNsYIJgaAsy6FwmvDbPSKGnU6y4D9QXb4Los3A_yDKPaAs55yzDbqTGxezBlLvaelZyLc6_bZMMDHp-GJu1NI9VIoJRgdQ8EtBkTscqUuSjJ1q7-HBdNNY4Yt5hIO0f0WRpuba7wXWD9jWTcxvpi0ISDFcS7p6oKan7t3gNohxeKE7Z9lf7wplteWYghnoDqVZZQyBysu1lB-tthuIoJMdQVNZOnOQk85wz61CQV8z9LOPSh2WZSr1P-tNMl0WHveJyXHO1eTQrLcRZXzb1vG3amD3P5aoBRExQs9sq155DVYl6zI9l6TAHoht0gLr4KItd06yF-dO2bL25lsvQ7YO7DRfwGD3xPh9fxwz6W07zHAldNMu7olOR6B9RYMXfF5FzqOR_v_CmgduGxNYZgTCvBZLtWn3cHC25EzZk1l-XrDFMvWgKD5L19aYvftCY2LSIdx3Uw2D6jpMjBkRU5QJqM1MyUoaKdI8tOpL6RM_ys1G636VTQCfRyQo8wjb4DYy3j15ck4vr71ONzX5gy6CUjPf8Hw9xAPu8kRvZinxKl-YH_zyy-RbyBVVui57y_dircfHbPDYLiPH4zG8t6UEPhZk-Hm6wTM5AbLW4HNPRECNe4KjyHUC-1530_Lw5WYebpKnkbadiws1-EEpXWvVCiCf60XlFVN1aMVOk5EzmWiDpXoxHCj0RVfrqMAbAKCAmhv190MoIm8gHHm2hKfg_aiS9hUcz41DXmgQy5dELosW-dn8dBDFO3NcXuSPS1yCv_MCMXyGftB3ePhFPCFfLzKp7Nv_AgUWnTZRDs1LsUNSIGUDBECE89DQD76VTc28z8vYOf-IeEhKRFeSuRvkJACmKUAw9pE_uMInq_RPpB2d-WvssC_KCOIYs0s1SnH0FutW18-RYNgoF8VzZrXII5HyclaxUCPJQsCeZic3cVVeRExoud7nlE_EfMipQVsemjiG-j6rIcUjRcLjIuiJNLgMLDOhfOu8YAu38HnplHXp4cbnWpgyjj-WUW1QeSS8v2CSD6qRTqF8gc5nn6HqkL490xjV0-YUwP974Ny5DsZ3Gr3AZ17RYUoQMUyd5Qy_xrSy2Z2bdlc79G6ZR7GEbxFpu8vQWe7sycGtSKERKHho6Io1ndOjtXu_uUNf6sGmlF4GnzqpRL2ODk-zRn1H9joRJhEEp_lc7HxSbaEgiVpcbwPw_7p1Qyu8qnsMMgwAW-FKKUWPT8VLvUB3dw6bHd9CNohZCMIK")}${promptOptionsHtml}${__xT("v5RhGSkae2CdmnLYXmc_mUKx8JRE2nEgtNokLGG3O7hRiq2AQDOWS_N9fWRRSXO6zJ3THaek05HmpWMkUBEhGrgkn40K1abtjMGGVDqeHCEMpUHr_FC6sWiem79fJcvtBsD455K_MgZVq9lWWHIJX2sNL0pyBWZ129o6RWDOCAbNMF1oiPQ90BwcFEc0xpmVkRsclTUef7gc-HH-Hht4S7HmwnZdPlkym2RprECupQUdSwPVcFjhS_wvGMRB1w1r_ZAFR4wNTF-hXdq0DB-yrwOxyqb5yxwQ9jui5kon-fHfoEZLpxBGJ5-lyJgLL3yYtwd3SmdNObgErIerUljCmNQGRAQNno2GeauMt9dADdVgt6ZPT1noKWjUiAnSSVLSXuQJwWKvxU3xl4W5r8o_uA8gLp88mJGBEhSxWRhm4tDBjzoAXgEDwHxCVkkJcbCZH50SE-D5yWKT3_gALAqorfU1zW_AgPwrDzJMzhKp1xNwjAARrgmbqzJeT809-8dnwRxsfFF7qW-h9nfKAuDr2GRk8WHoTJmK4rVMgdDCGKzjvNGtnOBQ0hVifnMQW1ROVE4zjzqH2cLFCruGNRYkk0TC82tovZHpf0OiBHQI5okNKq_amtHPB5QHEKNW-GEsqNevGxWlUCHe7XSDiCBJ04B5grCZe_mOXMmZ4qQZHvTTIZi3nLgRcLPuKolctZMN5ZrcyboMgL4dnMayrphVTL7cxYFC4tjI9Q6aKWPgeRTzgUggkt6yVeXDxcArp5utieocpdReXWzUmLHMvajRWgKMigi9WgD3YfhBAbLjxT7_LJ76jSndDAKNc6KQHBh_E9ygmcIHpDMbQou54GN58Lb0DDNlLSTbtsf0W9wy8AXpJslJIRXx3Cf3izm8gAhUTkPUafhCZ4ZmLgONAp-BeaE9mLTOalT4AaJNfTlK6cl75SGSm5PCnKDG3_nvoZbybKa1U9_sc8-vZGnoFq6PK1PjwJffBUuBSwuJ2gyHDIFam5_pFVzcW2R85eZKc0oCrBqekxcT3EyS60PZlKpqW6DzL3fXVpsWMo2-BeaN7G-P18ZRJy-UGVUqeF08pmGcRvfIEET2nHaiIjb7NBHjG_JAVrtXUptlvAULQM46gbTtFhNBaty5Mh-IQNfIl-LcHytxq27zEmzZ9uu9eZuarKumBqet2pDuF8v14UU3b67dd_oYI29m068gFIp51RiklD-ldQ_qr3ykqGRniob37jC1V4TwDQ-2vtDQm76raF0uw2WToTG77qm0BOmudS213SObChPbG_7JkkhJ94OEYYg1y-535y84Pt8nW2NaqCb")}` : ''}${__xT("9n5l-rStUUQryQ4H-pUXnqwzDwHqlZhEbDAE40Vr6MATErjmALwEGX_HE9I-4vpezMwdmhQPBNQlucr0hcJR63CBrUr0u0ZEXMx-Q5uo53izmQ9CNyysgMXwumcSfXYUpf4xVhzLldQWpaz_GSO_T_GWtS8_G7SWJH6S07UEmRe1hUR5wZGG5dRd1c4PduHTZZSgbXgmIfOLIODZmuXqdjuISKSp2FANKNJBN8wTkiSb7MZOHr3YxYuuXZjmxNJyFsYeAhfT53iQPh3HToJDWSxs2wItyyQRK9nN873BeKq9oBN66kmy8RVx288I5puLZVsufe1z_JlzY5vfa4K_KcxBpQDpfVsc35s0LA7Jt7LAcPeW7b_VXql4xuWRJKr4zEFCc9ch_buqYFoI8U3WqJL-grGlvrGMXMoXeZj_rrYZohPsuFJ5dLMo9u11Qs0Flyv4AanTcQd0cgzd59OaTQIKYKVkXaaDveruafUQMekaNi3YsKB_sJP7u7OaBITTFhvsRUNQ0dzAyBJ2xL1lOjUnyB0Qahg1_8IytzsdZVpt6EOZcD764JC3t-SZ8bbJo_mLjEnh89O3q0ODPZrXESjBubP5tZv30iTVU6Wi0KH0_Q1oIe_NuRZ-5Bx2RBH2Nl-ZDyeOO85v_QuZ0c-MN_SlySdN7WGuldLL96j2VjxyMWwmeo8zcQs_zflz3flmlPKlQmnVhHVeRD1V0-NiWirgZcCsm-kc40T9NYuCTuf0fFdTpTppgagzb2Zzlp8NwdY70VWwVOdPQqmsTq8RaD1kFDVKa3SMkg6gh4tbBs5u6wMsePSmzfOE7BNC3YJqaeRLVSYl7JqdCtU6MfXwNOgK-3qIH6lIPX8p9pmNdOi7vAfy4jhuRKHtR6cGyQf1Dsj8smo-1qFFHADWESiByAgCdF2x9QZDcMY1qiYwDg7Zs_AGiCk_60YScqlPR_bN-hLGrvlkcclEWQYIuTZTLaLUgONvFuA4RSOhKtA_PapvBzaC7HnyrlA0Vk6e2gbNjd6JUL5qskPGMCUiIDt-UpUxvxbRnQEg6TPNHCdlEWih-oi-4X0VrB4uW9oSqw0wPzTL93UhPV9RYCoZXQcmCc7ZmKPttOEEQAps0v4UCJdUtPhVoTJQR0oIGalRysh_uWR78BYzJVpot8FdXcjvjKDKWqDAT0f0yglA2slRtJdJ40EBvGkABvbL7WFLuhEb6Ail2LyY3LOW6yLrTgInMwBwNaJBAz")}`);
    bindVariableActions(this, row, v, presetName);
    touchChoices(row[0].querySelectorAll('.var-init-prompt-select'));
    return row;
}
