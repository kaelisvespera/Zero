import { T as __xT } from "../../textTable.js?v=1.2.0";
import { getPresetRegexScripts } from "../../core/regex/scripts.js?v=1.2.0";
import { escapeHtml } from "../../shared/ui/text.js?v=1.2.0";
import { overlayParent } from "../../shared/layout/layers.js?v=1.2.0";
import { savePresetWithoutRegexToast } from "../../platform/preset-api.js?v=1.2.0";
import { syncBoundRegexOnPromptToggle } from "../../core/regex/sync.js?v=1.2.0";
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
