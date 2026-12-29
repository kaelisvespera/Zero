import { T as __xT } from "../../textTable.js?v=1.2.0";
import { glyph } from "../../shared/ui/icons.js?v=1.2.0";
import { escapeHtml } from "../../shared/ui/text.js?v=1.2.0";
import { showVariableRenameModal } from "./variables.js?v=1.2.0";
import { variableDraft } from "./save.js?v=1.2.0";
export function bindVariableActions(checker, row, v, presetName) {
    row.find('.occ-edit-btn').on('click', (e) => {
        const entryName = $(e.currentTarget).attr('data-entry') || $(e.currentTarget).data('entry');
        const identifier = $(e.currentTarget).attr('data-identifier') || $(e.currentTarget).data('identifier');
        checker.openEditor(presetName, entryName, identifier);
    });
    row.find('.var-rename-btn').on('click', async (e) => {
        e.stopPropagation();
        const oldName = $(e.currentTarget).data('name');
        if (!oldName)
            return;
        showVariableRenameModal(oldName, presetName, async ({ newName, targetType, count }) => {
            checker.addLog(__xT("cdrszG1Li7PKs5SXSw1"), `${__xT("nc0tNHzfYPbKsz")}${oldName}${__xT("-KBJlERLdweq6dN5dxwAhK")}${newName}"${targetType !== 'keep' ? `${__xT("0B2ZugWSRoovh2dcnZ2")}${targetType})` : ''}${__xT("VoV_Gl47kZz")}${count}${__xT("2Qr-ToUp7mYOkVz8")}`);
            await checker.refreshResultsInPlace(presetName);
        });
    });
    row.find('.var-replace-btn').on('click', async (e) => {
        const fromName = $(e.currentTarget).data('from');
        const toName = $(e.currentTarget).data('to');
        if (!fromName || !toName)
            return;
        try {
            const { preset, save } = variableDraft(presetName);
            let modifiedCount = 0;
            const regex = new RegExp(`(\\{\\{(?:get|set|add)(?:global)?var::)${checker.escapeRegExp(fromName)}(::|\\}\\})`, 'g');
            preset.prompts.forEach(p => {
                if (!p.content)
                    return;
                const next = p.content.replace(regex, (_, prefix, suffix) => prefix + toName + suffix);
                if (p.content !== next) {
                    p.content = next;
                    modifiedCount++;
                }
            });
            if (modifiedCount > 0) {
                await save({
                    log: () => checker.addLog(__xT("8A-blqwe_vr"), `${__xT("nc0tNHzfYPbKsz")}${fromName}${__xT("VyVPGl47kZz")}${modifiedCount}${__xT("caZLuvDenEi-mjAmRAKYmM5Z2jK")}${toName}"`),
                    success: `${__xT("2idVoSlT")}${modifiedCount}${__xT("caZLuvDenEi-m6ckja-UjL5Z2jK")}${fromName}${__xT("tjeXb73ujOgbsgAon12")}${toName}"`,
                    refresh: () => checker.refreshResultsInPlace(presetName),
                });
            }
            else {
                toastr.info(__xT("8XQ9ILMNh3_M8WBmR3t_OKnnDX3"));
            }
        }
        catch (err) {
            console.error('[Zero] Replace var failed:', err);
            toastr.error(__xT("AuOfnJOdQkaFA1wdYWwuhK") + err.message);
        }
    });
    row.find('.var-clean-init-btn').on('click', async () => {
        try {
            const { preset, save } = variableDraft(presetName);
            let keptFirst = false;
            let removedCount = 0;
            const escapedName = checker.escapeRegExp(v.name);
            const findRegex = new RegExp(`\\{\\{(?:setvar|setglobalvar)::${escapedName}::\\s*\\}\\}`, 'g');
            preset.prompts.forEach(p => {
                if (!p.content)
                    return;
                const previousCount = removedCount;
                p.content = p.content.replace(findRegex, (match) => {
                    if (!keptFirst) {
                        keptFirst = true;
                        return match;
                    }
                    else {
                        removedCount++;
                        return '';
                    }
                });
                if (removedCount !== previousCount)
                    p.content = p.content.replace(/\n\s*\n\s*\n/g, '\n\n');
            });
            if (removedCount > 0) {
                await save({
                    log: () => checker.addLog(__xT("03Q9UZS3Dj1"), `${__xT("wl3MwwEQCga1N4r8")}${v.name}${__xT("VyVPGPw-kZz")}${removedCount}${__xT("tBeptk0xuiOGVLwDoVr")}`),
                    success: `${__xT("ITIWxpgOkZz")}${removedCount}${__xT("tBeptk0xuiOGVLwDoVr")}`,
                    refresh: () => checker.refreshResultsInPlace(presetName),
                });
            }
            else {
                toastr.info(__xT("JjMNJSL61JOzHJTC7ysQkFrkXkFrO_RJ"));
            }
        }
        catch (e) {
            console.error('[Zero] Clean init failed:', e);
            toastr.error(__xT("wl3MwTUJ2z6RN4b8") + e.message);
        }
    });
    if (!v.hasInit) {
        row.find('.var-auto-inject-btn').on('click', async () => {
            try {
                const { preset, save } = variableDraft(presetName);
                const targetPrompt = checker.getRecommendedInitPrompt(preset.prompts);
                if (!targetPrompt) {
                    toastr.error(__xT("GFmscmVSgBcwn8yjH8Fjw0"));
                    return;
                }
                targetPrompt.content = checker.getSmartInsertContent(targetPrompt.content || '', v.name, v.isGlobal, true);
                const targetEntryName = targetPrompt.name || targetPrompt.identifier;
                await save({
                    log: () => checker.addLog(__xT("LHrw02ixvLJFVdS5Ufb"), `${__xT("zIWtNHzfYPbKsz")}${v.name}${__xT("2grVhREkO8rtJ93s")}${targetEntryName}${__xT("WeBuAldJFE9Cuo7V2HTwy2")}`),
                    success: `${__xT("3bxOg7Up7mY1N4r8")}${targetEntryName}${__xT("clZS_8Yq8pIFWfhpTTWcWXGkdIZ")}`,
                    refresh: () => checker.refreshResultsInPlace(presetName),
                    itemName: targetEntryName,
                });
            }
            catch (e) {
                console.error('[Zero] Auto inject single var failed:', e);
                toastr.error(__xT("Qx5GGxO7YwaFA1wdYWwuhK") + e.message);
            }
        });
    }
    row.find('.var-init-confirm-btn').on('click', async () => {
        const promptIdx = parseInt(row.find('.var-init-prompt-select').val());
        if (isNaN(promptIdx) || !checker._lastPrompts || !checker._lastPrompts[promptIdx]) {
            toastr.error(__xT("o5FVHA1mjX700ey7HqB"));
            return;
        }
        const targetP = checker._lastPrompts[promptIdx];
        const targetName = targetP.name || targetP.identifier;
        try {
            const { preset, save } = variableDraft(presetName);
            const targetPrompt = preset.prompts.find(p => p.identifier === targetP.identifier);
            if (!targetPrompt) {
                toastr.error(__xT("S8Y1amrD57eqESQS19W"));
                return;
            }
            targetPrompt.content = checker.getSmartInsertContent(targetPrompt.content || '', v.name, v.isGlobal, true);
            await save({
                log: () => checker.addLog(__xT("ZMfoN2JqXBzbv0"), `${__xT("96bZCYQ-8Mz")}${targetName}${__xT("6zGXukPxCG_NP5kktplrOG0i")}${v.name}${__xT("-KBJlWO7YwaCuo7V2HTwy2")}`),
                success: `${__xT("ITI_NTWkk1z")}${targetName}${__xT("c-GZ_bX0UeyTx7HkafZG_iWi")}${v.name}`,
                refresh: () => checker.refreshResultsInPlace(presetName),
                itemName: targetName,
            });
        }
        catch (e) {
            console.error('[Zero] Init var failed:', e);
            toastr.error(__xT("HHBEtIhCZ7w98KronZ2") + e.message);
        }
    });
    row.find('.var-quick-add-btn').on('click', () => {
        const $panel = row.find('.var-inject-panel');
        $panel.toggle();
        if ($panel.is(':visible')) {
            renderInjectList('');
        }
    });
    const renderInjectList = (filter = '') => {
        const $results = row.find('.var-inject-results');
        $results.empty();
        const lowerFilter = filter.toLowerCase();
        const existingEntries = new Set();
        if (v.occurrences) {
            Object.values(v.occurrences).forEach(list => {
                if (Array.isArray(list))
                    list.forEach(o => existingEntries.add(o.name));
            });
        }
        checker._lastPrompts.forEach(p => {
            const name = p.name || p.identifier;
            if (existingEntries.has(name))
                return;
            if (filter && !name.toLowerCase().includes(lowerFilter) && !(p.content || '').toLowerCase().includes(lowerFilter))
                return;
            const item = $(`
                <div class="inject-entry-item interactable" style="padding: 6px 8px; background: rgba(255,255,255,0.03); border-radius: 4px; font-size: 11px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; gap: 8px;">
                    <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">${escapeHtml(name)}${__xT("ISi1BoIkGqAgLNZzInOFxDDgD3plkXKiivmIV5GAwuUzTwfz0vBJID5E25UWIuZAiNVW14IuavbRAX9KVtDB4RLAVHd4cMFvIVSOrPrP7ErvyrLyIzRHu9vo8i6dNC2kjTnpGB4u8tLhFQqcMJwiXGHRJ6mLd6EZ3wc8RMFtRLFY3zuc0kOmir5TG_nf51kHT69nAONXgOc7Cy42mm-cY3CisKEN68kDtgHDZ_Ete8oKQ3owpB1kmZotnZNxk4qfgjEhOCmJ6Q-qTLtfUt0Ij_wt4pM1W-gQNNU1Fekggzr8Ai5q4CbGfbbeOdog8Gm55wQ6OTR5yIXfUU7JG0exmdfw1pTZxqvE4ly42ygOrpUYz7AJhSJt9NKwacHZ7SkCcFoeGcy92lplZTo09vZMxOtp5OFmDkZEifUQKH0OObDbyHFwncYvk18rhaAXlDtu6O0OetBxh7-LEc61iR4ZuOeZOCPMCfR9LigRyu-begnRIXSEoopwjweB4t2U9sjZERGku9ZrShxGs8wFKApJxBEMsmwUj7CaIEMj-3EzFxeaiLgcs8I1jQSYtwGPGErhq82St-F9V-CUWm6C2SCmAStYAqRsVvRZ2kmqv72GuG8akpuL67UhITekdVZGenVDX85iHPpS-4Dv3NoZSfJT2VDJtPi_gajR55ISudiUq0LvuHqg8f87Z_C8hShsDNrZpn87lEpnlnD0EnFvXMXo6biBf9pGW3MoJvEVoiF2VbmDxxFrBQmcN_oQuhD34BbedLYkjjgfoDIrx938FngzmZVWDubmZ135UVsTOdmX6Q_zkYgDQP2pSY0lBBA5aRiNMhmjSb9hNBdgpG9deDMR_TrrtvdgNLclFcyV_3C3T0z3qYDcTTbKHG2tq5FbdxsG2rinXHNk0KD_4cfwDvv7eWP4RkZ1Ifd0j0VqRA0enX_MyVtOq7SPN28PhFT29NU5bl2w9lISeV1zGrKCkfK3akjVDz25Utjj32XViLRAa6R2yF66EDnarDJlAJt5R5icvLfBjSHzLLxzD24rLbjWaT7a6h5wSkrB9z85IBBBJ-P25ybqwLbK3WqOHKSVzHSCfRaf2hpfTDf2aBppIGq1BRG1xM7Na39QcIgrZfvQuV8V60LKdQwkT2aSuhHdawYx0UB1Zvk_6jqhnIXlh2sweuw6rjQjy3K7foDgg4IA1tmL4MT1yv95MudfPbc4QFh3eWeHE24LMTi9ohvvuCSaoFZvY8f6m6-TCPoDqSVgu_w9LIv8EBNMot0K6XMoxqmbJ7bef271YmVldoBSbQrMZVemQQjquc-TXcm4zouITgIndqrWtAnrViy27wDC4D864DG1Va0fVT4y4QtJxpAy84KN3X1Ruxx1q7R0dvdUiX9klm6x2DEXyEL0AY6B3nmvZnr-MXBfl0DemA3ub_dosNLRm9BvS-zmBMqO3VBu3fs9-gKacQVc-inD9TlV-zAta8cNXmOf_SB3uW1A1hAWY2YftMnTdqL39cKa8LhPNakKxYvTxVYPVopDOTJ2QAl7B1M3vI-DntxA4XIIUAhC8fYIAOpiyegBiyQcAkUPFaUgFq7_ftCsta3VWDx8dwiNXaiFkJ34o9OWR6iK-YWqXrCq0FuFkVZ-JqK63Hvu6EFclG8HNnNl1EnNy3FXrmR04iob0tnvxJ6xi4bZkP3lCzU2swvnqYE48NUoNr0hVSqXUpVR3gCnnDGZbAjn3ImayjluSPscS8h_rLCEGrmayzYqyAhatrvzJ58nCpJWVwgMvPbq8HWhLOBBYuJG3eD8ATCU4ivXRdt-ofcUlYgpmL4uE4s_GnBaIf1L7hw5B70URv_K_AIbKJui91k8kcwlgEgfDnrcRhF0lW_SA4_pEMr7ORKNU1IFezBX6E5JHyGJJuYg9gTE0u3-q6-mzgnATsqWxO0x3LEDeSZCMBn0bONkFu469Qu0DITAIudiYbaiY18qCuODaed2YYjoO8_QzBB0tCuSRLdIxvAmhty7t9T-EpBo23gEJVQNfqq4JzuMAHETV4rPUpArcTtFdyo27pKu26aySVuDox01lBtf7jOaQ4M7wChMIwRDvpm5R4yZ6x-swkaAkMxZzMGrcRSCuMVELzMShVRaPRxLRm4MuPweClEpsJIuN4NOo9rkDli9S5BSlcQ5ZKE_4uRL71XVlojv6S88n7GMBXO859NYesVLbDbI-oS9FkI9oG2zC4_dJY_SpI4taQc0a4QhEz-FuvtOaY5gBSLpIGlZK5wmjZph9qidr1wYf4c0kAvdCFpxFf_xRi74Qd0BHmLdQWhAftemSxMPxDV40Zyd4Cl9M3sDHOsIEGeW3BfwpF4OAksn4XZwKx6zMG98HPW8QGiui7EEFNXs9XhiDsdN9cctZhfchEiOZ-Wx6-IyrPzIjg8aLftERU1fJ0tIzT4iaIGDd-ySukCkNeaTf8-ZEhmBqmlNk46Um-1D1-tdKtdDnNg_wfthxu6AsJmdFBUJqOkXRgD2FPnEVf3j3n_gIbavYlF7bP2krzOG8Gn4Oy8zPfolOQecRo26jd4szA1Z0g4M1R2FwR389GySNpZMt96xRzXbaNTxYPdUHioDBWXWIBAtS0R3JZpO3jf4vc05206lNxQ5UlOQ35DqOM8MoxFs8Gm_PK90wdOVJETLaurZ8ly3N82oq4YRbK_TAw5MboXt_T0BNX2x7KFZ529ij7JyCpv7Wvo-8ku9B828hFlybiFQGIq1gFZQ9pA_9oSi5BAaMZzLtmuuwKfzbWMLfambJmcwKe3oaF-LLl4LZGX-Ri5DZvyqpL9oNRtQLWK1L1hURyVhiBKxaF62eJ5GmFU3JVYwCu-TXdEm9Pa4Z4109x817MmXi96U6cB9SnnGr8-35mjIJV53Isi55DpECzCZ8FKyc-g74SY5DStIQRojPbzx1uMIFHiCcvstR1kXd_00Uz6Uh2eQh9xbYyyo8nIHCWXZH8jCBUf5ME2so0JH5DIkCaxp2alWCwvCdOWnnQ3BYjkqRTgUKx5tfZzTptkF0pJ0fFUV_hodG2B3r6qqvZJM-xp99Pofk_QAqHkzWOSI30eM555a1Hwe_a1HIPuE12qbHJJ8R-HsR1BDs5l5nKXeAyiRZqW-ZBV5RNl8Ekn8iPQJ9Is0uXRf-WJUqpwfgS50GmBpOyWlpV_Tu-4nYca7ayJbgQI7pFm2N8xGKv39KR1XLSxFoDsTZrZnuX-OE2M3aesSgxyXbw2vJ9QTMZaYqcyxG7v3Ojl9ZdLymuA06hgYAVsbffK1sIg1XM9SG4N04zxEE1Z8AlvISEpdkt4G-mN1gJcZhuBLK9zWPvDpgky1ENFviRxQ1YL_E7CmBwJl1T0_QI7H3pfn8be2Y4XSEPe55ShqrFHj_YVicuVTCmDE13TSfO7M99Q37e8zeQuzPgYyp4FrMr-GOBU6b5DgI4gPNhSlym0ORJJiu-R3pLVZSILybe0di1CVfQ_YCxFyjoAzfwcbjRT80SNEnopOCCny2DPeTLFLDm-jnzT5N39J1VrKS2jwdwpHQXbMsgLkwIb31fe5iQkiCKgGHQLpzblDmhxx4HFtXdrutJnBonvLQw0w8IQdInLM4sr5IROkwRG_-jYbgzSi1c8lpJc6CXkLrWmCFOI73XxatiWqovQsJpf0XbFdLrU2_Iqrkxjv1MsKhdVs-K4Mu3vddTtAZLx6RFlUP3BMcHAILZzjd07sIAZ60PrpbF303FXTiw7k_B3kl0FwWGkXROtogRa-MTYOJYZvN3Ihy5OdB3BE22gl6KHNReIAf_cghZCFrCsIMU6omRxyJI5i9YYvKJckAKnq2taIR7cphVodtlhkVYFrBvE55z85rHwnAP0")}${glyph('M3 21l5-1 13-13-4-4L4 16z M14 6l4 4')}</button>
                    </div>
                </div>
            `);
            const doInject = async (actionType) => {
                try {
                    const { preset, save } = variableDraft(presetName);
                    const targetPrompt = preset.prompts.find(pr => pr.identifier === p.identifier);
                    if (!targetPrompt) {
                        toastr.error(__xT("GFmscmVSgBcwn8yjH8Fjw0"));
                        return;
                    }
                    targetPrompt.content = checker.getSmartInsertContent(targetPrompt.content || '', v.name, v.isGlobal, actionType);
                    const actionLabel = actionType === 'set' ? __xT("M9ZftK") : (actionType === 'add' ? __xT("9b66Vz") : __xT("8YUOVK"));
                    await save({
                        log: () => checker.addLog(__xT("ZMfoNwGG4D_lvK"), `${__xT("96bZCYQ-8Mz")}${name}${__xT("6bZBudMRiBzFagzjja-UjL5Z2jK")}${v.name}${__xT("3N4OlMuX")}${actionLabel}${__xT("lqW")}`),
                        success: `${__xT("3bxOg7Up7mY1N4r8")}${name}${__xT("tjeXbUx68gNeIIS5Ufb")}${actionLabel}${__xT("lqW")}`,
                        refresh: () => checker.refreshResultsInPlace(presetName),
                        itemName: name,
                    });
                }
                catch (e) {
                    console.error('[Zero] Auto inject failed:', e);
                    toastr.error(__xT("76P12aUJ2z6RN4b8") + e.message);
                }
            };
            item.find('.inject-read-btn').on('click', (e) => { e.stopPropagation(); return doInject('get'); });
            item.find('.inject-set-btn').on('click', (e) => { e.stopPropagation(); return doInject('set'); });
            item.find('.inject-add-btn').on('click', (e) => { e.stopPropagation(); return doInject('add'); });
            item.find('.inject-edit-btn').on('click', (e) => { e.stopPropagation(); checker.openEditor(presetName, name); });
            $results.append(item);
        });
        if ($results.children().length === 0) {
            $results.html(__xT("zJa1AhOYJKA1mIRx1uDO5r04MlSMGB26yiSlLt1Jqjq3qdZ_oXXQVaBQtL4RHrN_0dKUItI8oo8AlZWsxjlpaWxEimpw8C1zY12WL8rOtm-nlNjSvGBWCPj_vaXiaK3dG0uq_FCP1qaiKCrlKIUJjepF_4m_H6F46_RF7Q8D_DQq9EuRD__fJpuHj2O2si53VZ6Zfw9Z4Z6_FfDVoy-qPdVdTDVQRhTwBSGewEEu0tiinG3mjKEtC1AEi4A"));
        }
    };
    row.find('.var-inject-search').on('input', function () {
        renderInjectList($(this).val());
    });
}
export async function batchAutoInjectVars(presetName) {
    try {
        const { preset, save } = variableDraft(presetName);
        const checkResults = this.performCheck(preset.prompts);
        const uninitVars = checkResults.allVars.filter(v => !v.hasInit);
        if (uninitVars.length === 0) {
            toastr.info(__xT("K2R-rN0S3G4hVjF1KWnIZzKA34CfmjVTj9QEQQzO"));
            return;
        }
        const targetPrompt = this.getRecommendedInitPrompt(preset.prompts);
        if (!targetPrompt) {
            toastr.error(__xT("8XQ9ILMNFJNNpmALk_bNF9Y9inj"));
            return;
        }
        let injectedCount = 0;
        uninitVars.forEach(v => {
            targetPrompt.content = this.getSmartInsertContent(targetPrompt.content || '', v.name, v.isGlobal, true);
            injectedCount++;
        });
        const targetEntryName = targetPrompt.name || targetPrompt.identifier;
        await save({
            log: () => this.addLog(__xT("FlTNKEOiGPWhIPOM"), `${__xT("2idYAplT")}${injectedCount}${__xT("caZLuLa9WjruWDYjhag0pGlvYYK")}${targetEntryName}${__xT("6bZBuYayJkJQOF39VTaCEranJP1")}`),
            success: `${__xT("2idYAplT")}${injectedCount}${__xT("-0BQADOdQkaL6xE6UmOvWK")}${targetEntryName}${__xT("Y6axbVMYQBynF4uGpE92GmLFywk0Z0")}`,
            itemName: targetEntryName,
        });
    }
    catch (e) {
        console.error('[Zero] Batch auto inject failed:', e);
        toastr.error(__xT("Qx5GGxO7YwaFA1wdYWwuhK") + e.message);
    }
}
