import { T as __xT } from "../textTable.js?v=1.1.20";
import { touchChoices } from "./touch-picker.js?v=1.1.20";
import { resultGroups, groupIssues } from "./result-groups.js?v=1.1.20";
import { showCheckIssue } from "./pc-inspect.js?v=1.1.20";
import { PresetManager, HistoryManager, getStringSimilarity } from "../qr-snapshot/state.js?v=1.1.20";
import { getPresetPrompts, escapeHtml, savePresetWithoutRegexToast, showVariableRenameModal, showBatchVariableEditModal, showBatchEntryVariableEditModal, showStepByStepReplaceModal } from "./utils.js?v=1.1.20";
export const Checker = {
    performCheck(prompts) {
        const globalNames = new Set();
        const varMap = new Map();
        const results = {
            xml: [],
            variables: [],
            allVars: [],
            prompts: prompts
        };
        const fullContent = prompts.map(p => p.content || '').join('\n');
        const xmlErrors = this.validateXml(fullContent);
        if (xmlErrors.length > 0) {
            results.xml = this.mapXmlErrorsToEntries(xmlErrors, prompts);
        }
        prompts.forEach((p, idx) => {
            const content = p.content || '';
            const entryName = p.name || p.identifier || `Entry ${idx + 1}`;
            const getRegex = /\{\{get(?:global)?var::([^{}:\s]+)/gi;
            let match;
            while ((match = getRegex.exec(content)) !== null) {
                const name = match[1].trim();
                if (/^\{\{getglobalvar::/i.test(match[0]))
                    globalNames.add(name);
                if (name) {
                    if (!varMap.has(name))
                        varMap.set(name, { init: [], set: [], add: [], get: [] });
                    varMap.get(name).get.push({ entry: p, name: entryName });
                }
            }
            const setRegex = /\{\{set(?:global)?var::([^{}:\s]+)::/gi;
            while ((match = setRegex.exec(content)) !== null) {
                const name = match[1].trim();
                if (!name)
                    continue;
                if (/^\{\{(?:set|add)globalvar::/i.test(match[0]))
                    globalNames.add(name);
                const startIndex = match.index + match[0].length;
                let depth = 1;
                let endIndex = startIndex;
                let value = '';
                for (let i = startIndex; i < content.length - 1; i++) {
                    if (content[i] === '{' && content[i + 1] === '{') {
                        depth++;
                        i++;
                    }
                    else if (content[i] === '}' && content[i + 1] === '}') {
                        depth--;
                        if (depth === 0) {
                            endIndex = i;
                            value = content.substring(startIndex, endIndex);
                            break;
                        }
                        i++;
                    }
                }
                if (!varMap.has(name))
                    varMap.set(name, { init: [], set: [], add: [], get: [] });
                if (depth === 0 && value.trim() === '') {
                    varMap.get(name).init.push({ entry: p, name: entryName });
                }
                else {
                    varMap.get(name).set.push({ entry: p, name: entryName, value: value.trim() || '...' });
                }
            }
            const addRegex = /\{\{add(?:global)?var::([^{}:\s]+)::/gi;
            while ((match = addRegex.exec(content)) !== null) {
                const name = match[1].trim();
                if (!name)
                    continue;
                if (/^\{\{(?:set|add)globalvar::/i.test(match[0]))
                    globalNames.add(name);
                const startIndex = match.index + match[0].length;
                let depth = 1;
                let endIndex = startIndex;
                let value = '';
                for (let i = startIndex; i < content.length - 1; i++) {
                    if (content[i] === '{' && content[i + 1] === '{') {
                        depth++;
                        i++;
                    }
                    else if (content[i] === '}' && content[i + 1] === '}') {
                        depth--;
                        if (depth === 0) {
                            endIndex = i;
                            value = content.substring(startIndex, endIndex);
                            break;
                        }
                        i++;
                    }
                }
                if (!varMap.has(name))
                    varMap.set(name, { init: [], set: [], add: [], get: [] });
                varMap.get(name).add.push({ entry: p, name: entryName, value: value.trim() || '...' });
            }
        });
        const treatUninitAsProblem = localStorage.getItem('zero_check_treat_uninit_as_problem') === 'true';
        for (const [name, data] of varMap.entries()) {
            const hasInit = data.init.length > 0;
            const hasSet = data.set.length > 0;
            const hasAdd = data.add.length > 0;
            const hasGet = data.get.length > 0;
            const isGlobal = globalNames.has(name);
            const isProblem = (treatUninitAsProblem && !hasInit) || (!hasSet && !hasInit) || !hasGet || data.init.length > 1;
            const varResult = {
                name,
                hasInit,
                hasSet,
                hasAdd,
                hasGet,
                isGlobal,
                initCount: data.init.length,
                setCount: data.set.length,
                addCount: data.add.length,
                getCount: data.get.length,
                occurrences: data,
                isProblem
            };
            if (isProblem) {
                results.variables.push(varResult);
            }
            results.allVars.push(varResult);
        }
        return results;
    },
    validateXml(text) {
        const errors = [];
        const stack = [];
        const customExemptions = JSON.parse(localStorage.getItem('zero_xml_exemptions') || '[]');
        const defaultExemptions = ['user', 'char'];
        const exemptions = new Set([...defaultExemptions, ...customExemptions]);
        const tagRegex = /<(\/?[a-zA-Z0-9_-]+)(\s+[^>]*?)?(\s*\/)?>/g;
        let match;
        while ((match = tagRegex.exec(text)) !== null) {
            const fullTag = match[0];
            const tagName = match[1];
            const isSelfClosing = !!match[3];
            const isClosing = tagName.startsWith('/');
            const cleanName = isClosing ? tagName.substring(1) : tagName;
            if (isSelfClosing || exemptions.has(cleanName))
                continue;
            if (isClosing) {
                if (stack.length === 0) {
                    errors.push({ type: 'redundant', tag: fullTag, name: cleanName, index: match.index });
                }
                else {
                    const last = stack.pop();
                    if (last.name !== cleanName) {
                        errors.push({ type: 'mismatch', tag: fullTag, expected: last.name, name: cleanName, index: match.index });
                    }
                }
            }
            else {
                stack.push({ name: tagName, tag: fullTag, index: match.index });
            }
        }
        while (stack.length > 0) {
            const unclosed = stack.pop();
            errors.push({ type: 'unclosed', tag: unclosed.tag, name: unclosed.name, index: unclosed.index });
        }
        return errors;
    },
    mapXmlErrorsToEntries(errors, prompts) {
        const entryResults = [];
        let end = 0;
        const ends = prompts.map(p => end += (p.content || '').length + 1);
        const byEntry = new Map();
        errors.forEach(err => {
            let lo = 0, hi = ends.length;
            while (lo < hi) {
                const mid = (lo + hi) >>> 1;
                if (ends[mid] <= err.index)
                    lo = mid + 1;
                else
                    hi = mid;
            }
            const foundEntry = prompts[lo];
            if (foundEntry) {
                const entryName = foundEntry.name || foundEntry.identifier;
                let existing = byEntry.get(foundEntry);
                if (!existing) {
                    existing = { entry: foundEntry, name: entryName, identifier: foundEntry.identifier, errors: [] };
                    entryResults.push(existing);
                    byEntry.set(foundEntry, existing);
                }
                let errMsg = '';
                if (err.type === 'redundant')
                    errMsg = `${__xT("oFRSuUpjyLHbDGVsUYmFOGWi")}${escapeHtml(err.tag)}`;
                else if (err.type === 'mismatch')
                    errMsg = `${__xT("D0xZRPAxCMqWmkhHtHAEUsKqDcXbwMKhh1C4_mo2")}${escapeHtml(err.expected)}${__xT("ghF7a4RI0zgfNQTXB4TztGMa1Ddujz")}${escapeHtml(err.tag)}`;
                else if (err.type === 'unclosed')
                    errMsg = `${__xT("081ZQccPXOr2-0ronZ2")}${escapeHtml(err.tag)}`;
                existing.errors.push(errMsg);
                if (err.type === 'unclosed' && /^[\w:.-]+$/.test(err.name))
                    (existing.closing ??= []).push(err.name);
            }
        });
        return entryResults;
    },
    getScrollTop($container) {
        if (!$container || $container.length === 0)
            return 0;
        const top1 = $container.scrollTop() || 0;
        const top2 = $container.parent() ? ($container.parent().scrollTop() || 0) : 0;
        const top3 = $('#zero-tab-check').length ? ($('#zero-tab-check').scrollTop() || 0) : 0;
        const top4 = $('.zero-panel-body').length ? ($('.zero-panel-body').scrollTop() || 0) : 0;
        return Math.max(top1, top2, top3, top4);
    },
    setScrollTop($container, top) {
        const val = Math.max(0, top || 0);
        requestAnimationFrame(() => {
            if ($container && $container.length)
                $container.scrollTop(val);
            if ($container && $container.parent().length)
                $container.parent().scrollTop(val);
            if ($('#zero-tab-check').length)
                $('#zero-tab-check').scrollTop(val);
            if ($('.zero-panel-body').length)
                $('.zero-panel-body').scrollTop(val);
        });
    },
    async render(containerId, presetName) {
        this.containerId = containerId;
        this.presetName = presetName;
        const $container = $(`#${containerId}`);
        const currentSub = $('.zero-check-sub-tab.active').data('sub') || localStorage.getItem('zero_check_last_sub_tab') || 'xml';
        const currentScroll = this.getScrollTop($container);
        if (currentScroll > 0) {
            const scrollMap = JSON.parse(localStorage.getItem('zero_check_scroll_map') || '{}');
            scrollMap[currentSub] = currentScroll;
            localStorage.setItem('zero_check_scroll_map', JSON.stringify(scrollMap));
        }
        document.querySelector('.wb-modes')?.replaceChildren();
        if (!presetName) {
            $container.empty().html(__xT("nX9KhDahbODiYL3Qh9kd8wUxrLoHT0N6Fl9hYGMJmJP3I6qjqf9MzJ5Giyd9B2fZ960_mmoSVerNIM-XpwVSOZqPYRc1zU8bRplpkrRX8KIYBIrP3C-KHnjg4viuDeFgwYZalbQ7RPTgCFM1GmU0319iEtL1TmVQCMeEXDy8K-rGGnViwO2s8ge5lTD_MI4ILnpKVuLW9NwBg9aF"));
            return;
        }
        $container.empty().html(__xT("pm7h_U2_xmECdTYYcS4dG0s-7uzcnfFQN5UFrITNbDL6sT5zZ_a6IBYvd7doD2eRtfet7R5X9uyZMR14FHjUieUkc8c7jLppP7Q8vpKu1k_N5U7h2JuuiBsJV74d0Yn7jTaAV24RZqfC08WYpaffYyWZf_wXT-g5PENKKRo6PoP09LlpKIraW7Toj3o8Y7kkEzFWjtcQg2Kd-5SPcbhY0FCWi2dHgn23GvAQfy3Zm0vdc9ZpJcthyxLCDQwXZ9DWWnjO0_ibty6X8z"));
        try {
            const prompts = await getPresetPrompts(presetName);
            this._lastPrompts = prompts;
            const results = this.performCheck(prompts);
            this.renderResults($container, results, presetName);
        }
        catch (e) {
            console.error('[Zero] Check failed:', e);
            $container.html(__xT("KhTpV4deNSJUlQ0qkPjWpndKXYDqDqwVfKclWugvlZFetaRb6sZaVhbAKwgThapEiBz5bvdc5yKzTJO6elvbVSUt-gXJHF1XZLcDGKtzBSfZkTvLIi6712Hwqv6uCPODAgw2lYex8-GDeVXsp61jA3uxDC_hlRyH2aqTWpYbMODUEn4KuMgZ_doRuoiMeG_APwgpchLWgSnmgKoizF4KoLS8mh15FImEEWqU0iGP9eZ") + e.message + '</p>');
        }
    },
    renderResults($container, results, presetName) {
        $container.empty();
        const xmlCount = results.xml.length;
        const varCount = results.variables.length;
        const summaryHtml = `${__xT("sibq0XlVWXZLh1AEShLcmHj3VFZ5kDHQ69rEzi2ThC7rIDdmwRNmac63IvUCcho6MCk_NHg1aE2KKvG1CFrC7RreF3nnmN7a0VPH4vN89ecItKqQIGucZP2KmJ2Svvuj9WiZFzmaIMV4eNyziLkjvo4Prki8NHMocpsHJUNEbymRhevWiDIUzqT6gc3ljhuOsSFGNRkTlOEJJJwR0K50aQsHZhKdbyx-9gyM-DOcIsciwoKZxKFjBQAxZxGAzRyCIh0PIFdz5lW2LlJgTMz0V2v37NKK1KrM69psz5RaicmFjGM5tITHTLqrVD5JCLqPCDJF3e0lw_gvW9GGxqGTMaxU3M3AU0Jo7v_gUhtTTSS0Qhv7zK2zsZ4TQ2JIy0p7Qk_VOMjEyWDJhCQ6WQNXTFzMaOPJuVw9gkbJ7pH6tlUt6KyZ5BHitaLN61P21OQdkC4giW5q9HWf2f8IsNNukXN5ABaAR0Gt36l0REGEZZodicrx1WUDfHvDGslKYS6Q-H5dLXlt7WYzii27G9OSKo7tmihCd6k-SZt90SIOFdv_5ZSJC912Jhj8mQfgHH93xkM9xKtni3JKf-vqvONAL53FfkkchZLTtq0avWU4Lzf5vwE5bpQKEJavBuqUEiYHQs7wcnUF9dHroiMQJIZNGqjNyTH6JyhVyAZk2GV-KxG3gAXrxWdXj8vAAUQXIfFYG0ZBlfjnU-oPANEAs5yI6bWZL5aRvve1YteNVkt9ECb-xjqCixqDmC7K5geJZ8oAfRFIEW4LfViU_DRu9I5rUxIHvv4oSfM1Ubvxr-BxFHYNoBDZbSXuM2vFKA3XddgW2N9pmIXT2bQUddvgqx8GTvllR9brUVNeQhAjbPIpE-GB5-CIxieIhjR50B_4E3Abes-bHtZy5d2H7w0LIEovRv4MtJycAEB6QUMBmKZZuT8FyL_usBOc_7lhKMX01hmo5tTslQN4nGT2E_btah_P_6WAgEhhh5p_Lcpe7oZeod4YA9s7NhvnLw7pvaKIAEjEzw5ADqhK8m0yVzZ5CNyplpZuo-XrATTmOyGHu_xYbVv_iwiUBWSLHDRgBlJDVBr_F7cT6YkBPHxxlr1oUlHtDxW6JD-8YuN1Qystoqtlm3u4mGEcLz-tLpD8njMBQ7ztfysJC_yqVEgCPDlyjlzu2YPz7wFoxyy3NYsWBEA8Y2BTHtAw3F7M86kJq7jC_3iLEQ3yATDC6YnXqClqKNDsHcGCUgKdCphQJ6ZnDAcdr5xOX7aSNF2jSPcuVR8hu3So9APMD5aPH5bJIwRoaoyJV_lX2E1")}${xmlCount > 0 ? 'var(--SmartThemeQuoteColor)' : 'var(--SmartThemeBodyColor)'}">${xmlCount}${__xT("gbVqd3glJggNOOk_wu5LCa-GgmESr0B1kRV5Jdm48QTJwe8UcWO83lTh2YHn4UZCktWrq5AqZNHT3RZeCjjT75Ai_7ueHxuzhA8g461rxKYlO4-fJfxEaJ9g77eb7E3d-kJ1vl4sxebsVw0dcQxnOlLgx4jOVgNLP-0n34Fi0dfBdPIxEiD0gR3auuvqpuXIH3qcoPWISaEOQbj8HWBF7Xhy1H7gT0QmYpReMVaKQE6n0CFj6oLeJxzB1PAaL20O2YS34PJ3WSKEbpuY1kI5vicClMWpKwNMxNJ2jsaRZSP0qnjH8ibjdL7NzTU5xXPvPxqfw8OIWYHHG3RFz02Q7DYFAm9cuAobdoZGbd0VWRh_fF1VQJ13h4Kg2XZSlJ5nukrvSCOfTGm5oiRF-Wa5hzOQV95UI4QUm5Ise1IG8zxTUXE1vLFY0HaBCDrkCMIBq0shqLdNF4nc5LISOg72w0TVazLNzTI9ZOqO1YR-tC9me01wCS_KWFHAgA1Lc6ICkXrFHbh_2ygUEVR9tovQWUs4Nt8J1nvczeXLRAAwOV9cb5iFK-QXHF6mGuIWFLC4vTAWVtpJBCK8aD1NIqrlSZAjCuYpiz_lbMjoyJn1MMC-Ow-vb_ffpjno1P0qCGCERww6ffo2fpakk0vHKDKBRtnj0M9HjnL7uymu4HOjt-LGL-3ICe2mdv0Sv3Z1ZZw7LUAM3ZXqhYh7y1jOnCdBsK_oFWx8m1j4M2BXDxTlUYTDrrNB0r0x7V2zLmHelRbLVZw-snN0-v9LBMmEp3G3QBItlaBZ-LcXLtj_X9JbCzwi1_jiEBZTOMZoZFjNEYeG0VJV6ZbEaH-7a5Cw0ula46HWtrt8ZwbS7LGEGTtRGBJw5Qf7QWtg5IFBKRxwXI70jMB6sN8owxS4SHm4_RwW-n5aGBH1G--s90U3iOXgiumQOQuTTgzPsmVN_lhMHZpevw_e0OHmXHXQjA3QKJorJT_FhvKL9RyUXWAw_6RaaQjpYwA1YzhoUSRcegZXs7r_TNpW13gd6xtE8EZ18PRzTbJhAEB1oqTCgxvT09mKiT-OQ2918Rw4QbXMPlAt8-7JfIQC4lvIWmuORwB59nHhQtxc8uK")}${varCount > 0 ? 'var(--SmartThemeQuoteColor)' : 'var(--SmartThemeBodyColor)'}">${varCount}${__xT("S4yZFHe6iXNq-rL6YsaDOAbZwRjeqWBHE0aanr3L_70Pbb0ulQwQ0vJgHJY34Q_TB9aR37dw4fpEB8M1-s4-RXFXTuabEkEGASDBZQYBo0VR-O-zCyRG3jZRgc9VsOe0zM2-wPCk3Yb3gTe3b2Ij0yCQjWdKOaw3-dRYcRJ6ImXfU4xLh2G3_Ev7j5ehI1CLXv8k7_D59VWSrVUZZvuY09dQiePjra7kJDE66TpgMlHDVOUILHzvKgifUder_TH1oZiMutd0E6oSLGfj_FGanJzSqlKF8UUpnEuBP2D7fIMdCf7hQOktfpn-8nfQ0N0abdbOAM_7nQjQher3U-O0YqfNdpZ79fB5OKRsSOvBThLYjgaRULBGrZC60oFULsxUwyIQasyj0zoSOp2RqU_VKw4NLu49_fHWdffXZl7sDGg2GH4lucldoA9Tcfpjed2jFAt3kXih9MkmvdbVtTXXh0Juw1PwoSeNhNF9ffVgrPbo5erH31m8FESKc0oh-Jh31F6V7vPUBeAL9MViPLXzZZAsa7PjcqgzZun9vJ9zMoytF4sQbAvKvSboGAnU2ph_Bo3KKHDS6VkpIi1Zn05IvagEpdeCQ__cTtCHDeDVLUUIHprez-pNSTjznojtL2C3yuQ4Nkgu1CG9kdVAQch3RmXoIZwaR4r41rlyC08y6NDX42onCLeNI-SkkDZgYoGg7CI-wkBuAxPAO6HuOHah8A2XPZdTMQeAFHD90Ua96ZsogCljnymVQHStuMG1a2VPBs1CkDegabx9Q4swfshCRH-eHP9PRICi8PgyS6kurKBlL-ImtVy1rtOcVWyZplVERquNG3bBNsVnqX2AGUhUxbhznwbbyiIdeqS2vGaYJq9CbhyXX6XefpbZcCBaKbjUdwiWK4VTq_oSCm41yFosZcLbl6-pyT4klaem_h82Oe2rXsufdDmUf7ChOmihFUEe8X-HnAaCR0rutlV8c6JrH5pG_cUFkW_A9jq0ykjtuT3WaPBjvc1ihCoegTklPdmXbDMA7KASawzfCPwsbe_wMnko5C2gY6wJdNGfIRqST5k2IK7cXo5jTp43RdRufdC_BDJOpyQDSIfZp8bwNIT8ftTDbpqJIcp-eAScpFQQNJbAUT-BuJ8fOegkbZw6ZkaHLJo7fwMlH5MdaG0O7Xl73tlivB-dwZZ2T4cr_keHyhBpQ8DPrSJA_FKBQUDJT3o53E7Vm_GY0R6a6n8atE9jKStj91eT_p25_EX_ARwmYDZX6nzXkBR4GjNFqOyGvHEcCxs4WT56nhdmFbLLXAwQ0gr0VZ82Oi7iIBWYbPjsajKfF5OuVd-ZxMId4wwzkWt5o_ZETEojibFUntGsp0bdr8E0x84QS1UkDIysdOW3niDyC5QLZxcF4t3ZDUhJtQ3ygaz-olpxqfZAR7cT47oELgL2reRxOuMhOB__ahEoTFPhNZfKgkiu4pc4n4lG0tJzWR4EBtmFP8tPxQ8ixUy5RpOeciujYKTuWUJO61wXiP6bUsNdsS87o9-rw6LnogZhyUh_NxZaS-VJGirgxXdmUWQPJmBif1Ukzadil2nkbNFY6shlWe1Iaq47Q6yEMbAi5HnZY3BLnAn5Itssb5dIst-9XEM-MGAGLCHyKLtTDTE9vYkRybQGjovyNYeGpDjMfsS862MAi0nNE0KwiBpCL4HCvSk5E9S3-s-bxx3nOvlaEHnTaMGzd7qoGx1rh3ailGJ84FJ7vCcDIEnxsUfdt_K0UfmwMzU3gM0w0zjsAlBr7_U4DBMvZnssONT8nmy4Oea9HPWyI-ZwIqypCA9RlQutDL9IwHq7EadI1Q6aEMsz3kWZ77THXMTrKa3SLlMlDPAJgKJK8-5lvn83XznO_3XrV8Rmsk7SAbKBSWj9mtcaxDJEGYUicXEJdJQtM_fKk_RESV3BfHcQWUqxYvh6k_db1CY2w4u3FXJuU-BEl9vPSPgDv6iH-wgNUGYqZaA7Hckzb_o8H-iQn1QtA7ES--gigqaUpDEjjBVnA4qX_NMDzbP5A-4YUKEJ4KMul1Z0KMR8ouvUP6czMutq3_y6uWc46ljyB0__1yhQR7XTZ8KhhQkFA4bA_pD0gDImNeY9do4eV-CpxGdBpULBF2QzOMFYrkcT0MISxGt_Y30K27A2mZPgy7CZhRfZ-WxcvvJ1zvOv49tdXP05UL3wTVJ_jJ4HkDdgFWd3geAJIVMR2XWJLmyhKQyHDqTl-DrBmqeji9QRzSWE8UWGb9XuFwUghMiX5HbA51j79IH5TufmMXY9ukViQrUkiZf8E71Wl6vEFGK0h0_ECEkYrjJRCtxtc9WeEdpPU8YneOoP3EUpJqBZXD0gZsd8OdmgW2sKwEvxTqLQ0vZmSVfyiULTvl1_cK1tegn7VlLZIsmYhSz5H0i6iM9lTsiYffiXCRZqiF4gMaRgY13WxU_pxY8kVY2E8bQcbRCrHVR12tNvjJwjZ8HYZkSwidwH4jvZLN6wjYOeq2M7mgdcVEvB5iG6KSwpsEzv04Ooo_75MdqeMD6-ox1g7TDpPFmOGrFBlRdsj9nl6VSFDq51domPGBQQ3fWJPb9vBbgpiReK6rCA2K4pA5-mCoP0jiQcDy48Sl3bylVxKatlYwwpmdtAtp4HY9xQ2QlGZi-8uLHaD5Tprgyr2HISesK4Y140PToUsqqtOF__7aIlgGr1EW4DZjN5aNtCKcKZZo8we1WJngKtkhNBx53MQch6ORzgw5uqWFRWKLwLVbiVztVfBNXNhNdVKIitkHOinca2K6pZ9taAzrS9X1I9uzJZhu_kHfz3apLAZ8iq7agyJxx_WT4BFcoOY-pZMM9Tv76V29o0XJCRXuCfQre9C3L5PvCoxdw61tptXfxL7U_shio5Q6R6zDOFMCt2_44Svf2cwBSIOvT7lG6SqddERSEfUArEe4ExGD2epipSUBINwn_QtIhZQCVEP8Lztu8zXSGIyjN4AXjo63r2ihzxmyaRRXMw44OnqCUdDYUyrB45FpW-95TTgyng03fcgV2blCV1z3Mc6Hii7tiWde9g5rnpro0esmC5_4lrrQoSr2azMeJY-t37uXXogKZwCXLqSWlOKNTSuJTjgeehMmMnpmRuFtckmKlzn_tjqYNOS0i_PWC7sD8kP9FCpxPFAcVjVgWMDVvmaY7xkocF6Fr6RINLuIu6P8F1WedkmBCzGa8R50vzv5TL4vDxQgiHDWfIuyZtaEid8tXH9Z9sa49z09y3GuPQ6-msfIsA2pFiBawAyJVSG-LTGIkMpx1-p1LdSBtHNld7aXk7Y4F0UJFNrgRpLc6ge8Rb8y4uM7uKXEd3l1qbu3FuCnGelg8_hLc8RDLEnR0NUjYaq6jrwUD28noEowXdmJ5ju-c1KzGlruGls1ir-NVNvWjWnRSfu052WLEu9SBUSoRziNrqLzIeV_0u689aZ2v9lwIN_7VeZ4Lbwu7aziX9o9r6x8en-GpcoKb4aPJ34K91NmUhlcfrrM5cS_YWpJoOW8T8lvsRiu_v5rM-owLgAgqAsDCXOXHNah9V42A2nrptpyHdk-KVtfzCiXTxAhWElplfYR6LBGlMUS-UnIVJa4s9Ea9-Ji893tV5CSxzfnI5cqozl9fmMGvg2QRvqwa1jcX4GcRP_1y6S6oNWlpxE590ccuzi7GHmm7l8s9CnJpKdwrdmn70DeD2vxdlIqF05iHflgTCOaDla7CdhyMgRSJGXF3HygYhoQ4zzAjyBZgLz7T1LAHF5SyX3Sdw5jpI8N-7_Q3iVnmsmrd2Iv_W43H3tKGVSDnSl-KyeBuv8pq9-Rj3Dvevp6ACZWV4Zqkoiw041EKLofSaDi1jjn59W4VQqTpyLHyGMWKUh_LGm0BC3chxfaBTTbd7Bbcz6mZAUxicu9wSagZAzp8CU2Fva7Di0QpEc4jZXlIhIV2DdHjWZNPYpDo9J4fJyRdscglqZmzBQPUFi_4t4zO_JPGEY4RJmd50XZtqdLEsKGXieDcxetdAqxqX7Q109lJ0RCRdK4ueAHC74KcWGk10dMUdIbJlZcGLKB47Yu1bhGQgQ4Cukwvc0L95_DIVi0By0tlmFvrf_oZPRWL_n9hBWJrPrsbkWnOeSsZEJm0a1MGYYNHuhp-uJRvAHqi3_fXmkO2cKH35bhE3bzm12U36eCDXSEk0T0_xRIRwuzEsAA7VUAEaLKsDcb9pEomC9hz84bike30BJEvkSomfd0ZkpP6KykhRz-NK5gRbYtsQxcV0oNfzOgdkhuYoeVmS1mD_bPvh7rS0_qM66NXwdlD8GOq5P4bf1dWHnDDS81xaOGjkHZjg5duqLQxn2Yg5joqpjoIjzuoGSMZ0tLqLQHgopGNtUJUKTwODLxvbbNM_D9jS6iSimoCKx0BVnuW-TRssoWuk6Z1GJS2WjPbRuLIZveKz5KALNnKygyE8Ws82Rt7tJ4lfj2_Fkj9ZHlMw53LgLOYQPIG5U_KNg2U7dtZ7gNYOuP86krQ1VJBEp5zZLZF4RmrVNjZ2-7R4Ja0XjJAHL9xn0I7Of71DK62_ScnnMrR46OvUFi9t9AlvqOggp7wcaMKMbVAWs4UAf5qyfSda4MARJskUcy8EECwIQDPFSOPyMVTYOwOjNJqv6PZxOhBV4EkAsJ950e5eokRd16VOKN4HhdfKEW5fGv3dpZz52Bdw-_i108FCob2fxHqK-zLC9YH1nAipoBT9teM68v8X-3QBz5K2982LtVCWCC75baJ6Hn0GxAlFLb9Gc_WvZyQDEx5VVJSDYoI65gKLH3vkMPfQAx1GimRomC0jfS5NmI6nVC7bp3eDrpzeujwkaK_d4fh79yfrEKeHNgOlWk7H66DmjRpzZaXBzRkZQGibDCKtXJnDGtUunPU6W9ckKo0dwWp9akAoXayhFjKTNHmRfHWXI0H6zqZrKYeNl-ye4p-eHIW3eyX4mQk8XG1wwjlBaUifvbLWxHBe-Bu9IeO_bMcM0pEx6R2RUuJfWqn8-JNmkphKJbirWO-Nl8uYRc1D-DcEmroAdi4IvZuSIF-UknSH8WsAb75p_9yDJJZWnARAzwD_SU3pbEVCWOHE-xIzweD4DBPeghapN4MpukTpJk-6lr9l0jmnbEyX_H-5-rUv1Ms8lc-AqKTSVdw_w6py25Y8zpq8CBpB0y6FfOvpdA9Z2cwHOqXE9HVW5PvQuIt2_7_2f54IDOD-A8SxK7QdQ55k35THoxTT1vdTOI_HnW53Vy2pXk6oThBWsMoyb1mZBwXoFDuVY7F3oM9Fe11ZRYk_-q2bFdHnRV3Q5z-HYUpnlYa56VXKQhnvHnq2VK2c7w5N5Pj6yoEryH8JBfP-RzNY0uOy22pwMYsx6WouJIjD5LDvRnMcn5mhBZ6gRDXLWp3xU_1GRlq98NJ_u88Aj6VWAuqLyJX0_5ocGiNBI5S5Hl1Xbw1TKAYOt5e-Q-PNYtSZZDwn4EOlAbqvSBmmbqf9Yl-T1Hb_hqjGF5AsfvfbylJjGSoVuLUrE3tiaR46EuUe_wyAkrSU18F_GtkeBxgXnAvknuNZ3Vh76dh0UDXC6GR45ur0fjtqnJ9h0rfOwDrD1cXaKryak9RTMNCYVaVqv5C2KI5hHDqSDRs6DoYfRFH8t1tw35wP2Ky4YT9fWTR5SzIBGfvqhA8FAc9gigZ0fMYyGHP7sb9RXDj-kgTOhAMN5GDZw-QRcLY3OEulz9Hm-leTzFVYgQwWqr5Z9kJis8YU6SynhDE9OpgiMq6yozSYPW1twzhPXn-y68vCsnMbJKixKr72PtwfRaowdmoKi_nvqspTu1Ap1lVCRice39DlE6Dhxzu098BRmPoRrdYwPSX58Wde9MAXpil-tBWtt2PeOsI-jBypKQzujdiCc6xkEXnPlUcjLerq2z3iktgjruc6vGjnE9XVRVkOpjzvWSBCSzTmDF0n_OT3rFlM2nya05scixJH_WfI4YBbWt5J3MPbP9US1vXu-26ctCZQRxVesIWSTz9ohrQ4HdoZ_jlc_ZUY0UqmK9OLz6q0xUDHiHEBYqCQsdCHCEFsskeoMB7zy6H18oRrwfTqhMWTiNZmVyIz3HF9NnS2qBgU-r2HxXhAhLsOOtFw106tcae1PLN3C1y37nsY6Dcn2G12Rq1wN9rzXNL5Pfn0YBcnrL_hg8OMab8RQXVHSoVEa4njiHf8xrxRkGwbipncYEmwbBJ_sefXgaSPl0-IxBO3mZsogqkfdr9y5j6zc-5zYVBdXL6bXFMDXwA1Nshx9a9p1tO19tO3yAgWfEhCJv4SveRgUaqg6RrHOZHNNcPrT6f7cdroA2OSA4M7C-7kJ5nxlBOlSYXbrpbBfmGitCBWg4zMGZWws_fTeCKczzroSHYt4yA9fv_zFODTKQEnNI4xYk6v6AcirWFZMwKb_dA_hTUc5xTUxsjkkmnJpfoRKKePmSodoPaqxN8eRg_3_eT0m8RqtlY09tKNTty31iX5-r3zEzZE5zSsd848c0FxQIGXIh85pzSO09tuGXFV1ip-bj1qEqmhgoJ9W0Hk2SkauBpdpmgU-Dihr7xpfggDql7OJn1GWsittBtmqII-JBIIEZ0_3ZEbSv37B93TEapHRjPjW_2IX4Vt6r-_iQjmAQwa-QZfSP2oK17BPMPHHVmIAuMbDPfV4EYNSveNfKRi7XVw6zitcaqVaapldEm2IpZO5TUvkFvDYTYJJIwMdj-n8SffnD71yhe8TX4P8Nkl8etyDV5cMXjY_OeOKRPRPy-d3_MOzwd7xJ1u7NPiZxs3qL1cqtdtgEb4pQ5OaGWE7UUfgU0-ZZDCJ01DI4ELB8XKXMm6Ao8V6SsZB3aKkSaEZ0kJENbGbGCMbgGneBaik4fIA32o2Jy7LUXKK_beqthoefApy-kLWH3utj78SSb4HIFB1ybBtjBqdJ2uN6fCPWyLwOrJytQ8ovlxAH47QmIjITatxMh-xE_Aqez4yj63lx3am4FJ6QXORV0nohvM90WI7vRaXgNNZvCibBSez4CJwK0kQjc7rY6Va-Ql-XGXhvrjt6uM_x9wp-7jBZHQiVX5ppjQp9-ePGAR3PrK4jzD1M46wNcfeuZ0BPHg3FO-joC-JvqfHtSkYl9Rw5O66meg_Tf7Vt02c3b14vSq7uxQaJLe2eISCRvYhBpz3Eg5MU_SW7GZD3Nu9KXi31WpSUZje3olQ5x1RcADvqBNXzL6r9VkTMNX5kb5X5Jgp2W2QtD4yXoizUUzlMiSInJW6d8t2fhqTfpBKJNGfi1-IGtJEoRubguzvORAoy8I4N5FhMTyGUGrxOwwEnICE8pxcMGP4EUwsuL_hkvWNBHBVTmCT3_N4kH988tIfhMLp_4ZFIxlPMHqiw5aR4Jx-uHPjwgMi_E4_o49NbQ0cSzroj1aeh-touS2xdz6CvpnHk2aklnGiAsV8WzXafKm68NudJhlA_Duuc0AwEl2Ymb9vO-lpc-GX97raBN7rLQNkdI-QyCd1RGtahNDzgLd1MZ04uhrNix64IrSMhotGV35vbe-jI1AdLHIQNht0cauoS-Jhw5Uq5LQY6la2CyCJqbPMtvzMwlTVz_dByV-x8m8r2gQKdTlzh21dMoMyHIHJpoMsxivsu-gMO3JhOVf0PwWyoB6Su3Q1obwtsMbnbe3eMvJLmkENJj61-jWKM-i4a8KhEJl1LISoh8Q8aNJVH8EgVnvz7UOtdn8jKPwL_LSeIsX8TwCibL_15UPLju32yZt-8PQ5N-KyFarIXqhUuPo9Nyi5TpiMpWVJfY01imuaI3wxo3HQ-Yts8o2Tj9XebVxcILcJxI5muirzJQZdTLH6ijmeM0sfHE5UdMLl_8ySWzaOCx11hsGWvDPnRA8Il3EESB5yjOzjF8FTCP1zchJiMpiMTDp_-T_dFdn1YfD9Jh3V8wZiPG9d3bGLxCbiyTuqV3CuATV_3aC-OamSQtWxbU99N_uO2")}${localStorage.getItem('zero_enable_global_vars') === 'true' ? 'checked' : ''}${__xT("QAp5P5WcKvWucE-z0uZeRVUWf0OFlAv17_K-FTp9sGKZPI59uDd-7lxq_EA1qXknZxz0bO5xJfRGaBx4JBAvNwyJWW6SKEF9Ar-um_s2hyauuuRCdCOSHfDbUN1133arPSD9evuwtGPJuYRRfrocfACkOu1OJjHhJkeJyMWgiHB-xJVMO7E5-4KHquCcrQ9ALV4yXHbyJz-ATMOUyDengRLSX-X6gCmjb41ug8Zy6ab8fxCZAEkYC1ynQ0HhzZmntcd0YrJd71I_CLmuSYw-f4ulu_nSbsBMwmqTkbQCszyC5ZlKE_9YnJNo1BsDB1f997WEn2lAeNGDQ4msVCRGNpancN31ViclGrvscXRoTQUqwoFROFsBZD3gL_u-NHQr99wfZf-Ggbaz9uPelKaHO8vm_043qcm93N8cQ3rrbRtiY4-6kn6LFSdwF5jd9BRDWM_DEme1S3yOMNI7KigcrDCN-OcXtM1_Aun8b67WkDP437_NrqmdZw5CjcurulhYCOhpA6A2QGLM2tOGo90pImZQ85wdxmRpE2PQoIqqR-a52Z4Cu4Z7BpAprhzs09q5t8zp8GOLZ_kk7F2nClz5cKnT5awUHIae_yb0cq79tVQ3mvZAXrh0DshH0kwg95_QyA1XsqpvmVjxBHUauRg_v82zF9yVIR_csRHCP182lqP9W9Ud14K9TzUfqrE25_iaLMJ7Xl69ZbxBwofUWXO59vXEwPXXmC86pdaaiqrCbUNgKlD_QYQRwquqCOAc62mK2IfSO8STET5DZ30_bKMoeFvMGFc5xhtdury735QSzVU1OWG1nwSdonZQT8rSRP98A7KIK0B26JWDYxgxghUROyTGXwwdFmzrM0YvOQ5kMiO3UxsYJz63gA7b0dcFIa-eRGmgvF1QevR7j7QUI_U4Vtx4aIWF8YcxvE7nbcL4TxjLXUL9Cd7Ll-O4NYfxL1txDwheUoKTx1odYJu2sljw2XSF4uViJ4EdNaQoMIbzr46CeOW3xMv7DqQ5IdvfGl5lz4IGn1oghdYHqJ0djzji3xrRssNtfi7I")}${localStorage.getItem('zero_check_treat_uninit_as_problem') === 'true' ? 'checked' : ''}${__xT("LSIzgliXg36BX2jdUYVRWY_HLeDk489oj92P1EE8cHjCLNs827JtgtHiF5mnllbCr7ZQAt7bjY__4C-7oLg8-FzKtoykjivmdxs2cfr82KFWsMlF2rV83IztkfRbefnRwmyIYQRhDMXysvof8NVluxV7MGOTA8Qs3ClGnQ_qdKj3uT9tGiqx9ZF0Dhissr1-VWCmRU57pxSqPbjA-kCn_G39aF0wB6xNPw5wwqKqqMIlh-CuGKkkMIN4O7ADG2-BDfEsLHCE2dd5Rct9H-ONAFBuMjDZtAAVvsby26B5iIiQYnFNcnTMQLn8kMf58v_iJ_8IPaO5P7B7qKBL4Laq1otJOs3R9nGPk4GuXHB87DE_Wwr3tRPKsniv2-GrubgBI5118QI3IdXyLsPfB8nFnlovvNgkT2")}${localStorage.getItem('zero_hide_var_init_tip') === 'true' ? '' : __xT("oOQ3bKQHx0O34p6W7GLx52PSP9_suZ4quu6LX3o8_lE4fTdN8NL3s0sA9AaKDoBidqHYTxZJbNHOj9YHNkisQ3Hgbps7DHG1SE58QNvBXBpGV7mtfOxXWu7O-49rDWx-jUXYLp6yeg5Mpe1kfWgyZrsv77TDAg6Byyx16_9c8uzD1TNOtK8vxiERkyOR122SToZZHLb_bdMKlSBLsDkcte50dpPBahGZFfulHiVtU2WfX3Iq8jFjwRIWyAX2AA5zxYFo9TmKFXOJuU-Vot2pxDG2AqstMkT6sdg8ijcIGEezFvldMPvMR4dYBitFmE0qEafG5iR_CNRqIkzTl7opOEdRaFBVs0Cc4Ry8Cv0twGZ2BHpv4RTvmWj83NU00pmt1RKLSQSuK7uloA2heNDBKw7BpoFlAPI3w4NA99d-tGly0fFMVuW2ybF32r1YZk0-uZfZUGnQtCIY-FENwThgaidfcmFIP1UtgtXEIU_Fpr3DXITQnDL9_5G3lOYaj7su1AufNOUYG_63Q_ZqMHVnAtbiHkug2oBByZMUOSBho6J8HmPLdU-mgylEOgTzhdHTxzdqZ_vuxNRJOK_jz9DE47P50g4hFfK4GMm5jHwE1YSV9SpagJt2UYBsGbFSscDxuj0_WeM03KpBejGutAgNUNuviPC8Kxo3CLdSh4JjdzjFk2RWdkXObs_Wty0fQrCbq5O-5FBpCl3_Cqglm3-mLoG-RkdyQilNx2qNrxgNt8LiLcD9foRxVgGcV0K_9j72KNQA3c5HmE-D2y07n2qvBstEpDENINACGFL2nzTrVLw80t6C-mJFgpofX0Ndj5nMyFUtC9UENGpTM-0RA0tcniewM77W1gp6gKwxBPIJMWmhOuiZ1tenuMMQhIlew2lz1jk_nbSIu8Wma7RIquhcA24tON0E4-h3zQ6r4SQQE5BqpKXZZ_6zPkvWs7LK4UV6Ub5sPIvXcLegIT02_kgMGIaQjqPX4-4bfZsBRIK3DWsUXBD1-3c5SB0Kds-K0CwxmNnMQWKr6ltprmSoQs2-_UiEA-WnMDbwG0FrQayjZ6yjkSr4EUn-kCZJi2isCJxaakhD1PgJJxpUh2XzkqOPTNsSIPQ0dDvWWc2IXllnwVQcblAa5ntjg-1BgI7j01HHUUWuABZrOgQ2rldKL5MbYUJ8d40eIDlt-cswHSspItH7JqPFnVa7zsu3VxaiKEH6vRyBidBQQKJ0O2Kq6lbYUxd1E4TKbKu3LiBTlQd1CSvj5cG-T8hmkYoM_zndDM05Nn7s7G_wboIwe3jD8w6HOz0sMgFAOOmf4JytIo-nTrMohdfIII-WAkieWFAU6Bf-Nz7XTdj1KyoH-zE0AbgNhWHZjjaXClKs0jYr-9O41-KX1GsGVQmhvn_0Rj4UZ6coKds0Oqo8tamoL4KBjCTzzaZ2NaI06Za2Y5E7fGNzutlBPrNxB9490aQJaHxRRBBY1HhCtwqCR8gF-BtEbeBTP53aOFJkXb7vy2ZlIG4DV5QeQxdA2yEq73IPBzjwuzjvHdFUjjdEid6-hCu_1UtadilY20AZlrDblq2AQrdRbsETUC4aHe0hPTT8LmMMqKBxElPF8s0zc58zmCtm0Xhv9WeTy-xIQ3IcmhbEhwbb03453_0zb3E5cDWZ0FuQgNzPO6FJbZMch7dZFi_OlrgNgcr1uhkUJLwqa3z1KrdVX_wYgll46b4ppNDQMjdwAuNEuo9PPYx86Yfpsj8OnAHA47YlRoaLh0P9gpHnvY-uc17zdNP-4MP_TTPKGrVoMuxc6mM_kNani4Ed5nVgAO8-i-MqVGB6kQjidvL8WaD0aZxKOG1v5uPZmVT2Lqs9sEyPYCX5EljhSn49BUZHQTILjY_D3GulilvFapnk251eQQjC0PvnFkT3b2ETLrD8BwdQMVO31VrfAUBY9pmwleV2UQYt-SpBg9PZgs1VuoUUcNxkzvO16drIpYAL6HSX-a3ADvMJmhDi0kTwzg-1pdUS2IEzv_Osce4SeiU_bTClsqXe3GL2wMd8oT1K7U85KAon8Z5B-gzqCj86XYVHD2a9JznHFMdqrnTUVawgpG5h5tLeXcJWUmK8drl1HWYxPE95cciM0j_CkJ-WmdhUekAFDxp5wa9S-qrSRlM3R5ARH_aL9Bk4WtCq1BTKGYPShYvbvDNBDxWLOAfBQE-M")}${__xT("jWTbWkrgplG6t3_vhLlyyDlkhZMIWyMJGeWX5vCj2MXEf8KwVnaHn0x0Y8sVZCf9u0ro4Gimv00NjW2OEuJZjha-lePstjRGyPSgLnB6MGDGEWjHPcS9E3VYTVD7MKb_hRb9_jMwNeeG9TapFHiITOvnZMJFflLvFJK3yV7frwaXn0qvVV1Fd1U3BUh_iWL5jjdRvu2bGfomrBZEOXIxXcR2wkJJPLKxsKUyA0-H3C04RN7Et1u0fmGdejJ3BsIfTEP5zaZY5pN5gUaoSc7erbqBAjlp6_vZhLFBZ8XAXDzAIFKrf0gwmw8ePKkHz6DU4ZxDygY9f6Mfu58_Wbi8N_QvRTspgdU-FWatJ5xp5yEySEXyETaURrnSuFh1-h3JY3SXRiNTqDy38oFMsI07-K6YEAttziCMc70QasoY2JlyFQzqI_NO_pvYCAtfyIOZQM6aJBS42bnL36We3v-3ZAWBOS_x4PfkKqICQNB9cwLVFliAWJhh-eNdfdPQzYQVP6A_Ewa451DC77SkHn5zvSfSiTjyVyu1s6iEQmcivYXD_4yiv6JdfHn_MUCgQuUE5GdKb7kpE6eDGMjOKYlpoHuv8oN6DItln0mWUih_JYQ1shvOnZK9IRld4KOInFUN0dxd4iDEGdYYmzRxJlt0uqqrzfAmMQFVCL-Ayjn5XI3zgg3wDcgcsQ3RilnqETsqf53TIS1GhWrP_vv-18lMMNkcZdpneMqusm2uB46XAjJR3IPYN7Umredp01IjKzXa2ApyAev9VVqU_8xriDidad-u4TUA0Zc5L3iO1JKBMtF_2R7TrYzsViJo4xsBqWq8IAXn-q6NbakQaMZMutICHm2hYwuLU1BCDfjUHTxOCmvkXMPRl3SXZHytDVeESD8c97NdocR_9LK6PQmh9j4TtDXJxlB2RHkJBrxE_z8g6TuMbaMrMk58pptBXa30wmx7MC1865N20e1UsJRiM-2IT48hH3VV_M0WxbxbOMnK-0vrN_BgCw1fth79I8TFUT-XWosv7K4KdoBEbPbOPuUtdHbbdMSD1HD6A3L6QFJYaXHTMMExCML59spFICXf7UPRHmXOD-4ygWro4AcfQetGnRjD36lbaJRg8RN7tb7RtEZPbV0aVW5NtIGJ4FsK5F0cNLVk-4GSc6QIGmGVqm0kIQVrE8l3wELqVPvmDqM08XBRbOBhLnvnfOCrg7GEXabIuOn8Y7cCcBMbROdAgkCYh1_BLZutQMw3E1hawLUUmOX0GK3nClQdpmeptGRMwPW8n2ZLnqItn-S3e_UKSHlD77QvhqOzS6u3-GxlirAHNQRh8njLvp-3oObkfv9hH9RMFPt6kPXz6iYKCdjx-bQ20RRfFcdm39Tnc0sIpeIHSYHsGliydvX0bRIRLlkctPiyEICS20KrcLYU8SsPp8zauyQN_dWZXEg7YHCyGuRuLQef-1Ppi-WT9meerae3F_35BEOPq_0NfiRPEYMp3AG8qtwfMwwcA3gV9qB8jiKOuG2t7tbqWCHEOyitz3QqOcfBDyF4mi5GzFVuzPBpbWIONzv58lsDLW8M7xshPvrpNnTasTA7v1a-LSFlAnbEIe5PH2mqs0Ulyi_EIYp3j2DvLoZ7Tiqtj75JfQhCMROK9lr0u_xMGUj5LIDl8ACwC0Yq-a4OJV23-iudY7Ui_L0hUgizXCQhgfCgLWRPoIX6ctZHtz90C_iwzk6wYkUyiuJBDHm_R6FkCenMfltLsTDf30kK5M8yJ1ZvEkoUsYGpO6_WP-q5LfM2NB4szsyqUXPXv9XlMRqtGJVZiLOb5NG1ZBkA79tFbxp4t3sC_hDG61M1UaM4C-DEu4r1tkJLreX7sKWOC632HoQkbi507XPP_cLhddq9RBZyGTcAMluty3TGHtrTOIU2xdTsa9q-XynX2xDKGO-wgqYqKgejhkNZKdL5UvU8TWZrHF1o70VEgCq2cqt6d96cDgGGk6QJYaOpXfTzlYVydIrO7qaKhqegD_X6BBnCRhqb1yK9i6b2dPz1d29XGxGJigLuxBcZ0g6rbdol-ZbJXhVvS_E3UVd7W7rx1jPU0FFNi56sVzydlOrbANz0N3rUkrZikiF8j88TpQXKcvFbMMz2MOnHsdXpXBcVyJxXu1D5Al8kYFNCN0iEVLOR3Kj0oTrebkLGwHj70K9ZmEUcpSfgG2sxA3RTmxJsdSBPIAu7cI0rCfMRfHqROENdml4jQAp1MTw60yXUthj_G9eBAIjBw0ARdtwrTwG0z43lk8Dl7WL1YKPBqGwRT4d-vkpnxl1PZOErMNTJ3cE2sqh2EZXkxGZmLe3i2S9eiNojH4q4NJO2XNuQLl1w6SwVpnqhCRZTVHXlenF-h_B99KXqVl_Ur5sgAsxUoHHaqzRBREKk_XKIv6BsLY5tV_i8B9FiEDvluR-s9ZXoM9bbW67MITLHQDe_WgWryvVXdFu1YwaFabHXe4_IdyWrniOcdLJqINBo5AdNy7gQhblhew1xszEwyYZGsLyojR1hXbkumPzLmn2fh5LVheEdyCmUgeof7NIcv8M2z5sArkT3zrA8OURGyKGqcOrNn03aGe4ucuWdQUDTzsFdWESKcV3dz5eIWxBTMUtt3C5YuF8Qo3SIlgDIecjrXUHNVh7MtKKsFrq5DZHS3i0kA2mjLasYf-DD_k2uSFoXylGkZWFIlk11sfk9MXgZXHpXnIdnQV2sDM7iTVeuPJM0WUuAYKzbJ9useyFd7JI8GgA5IV1tYTz3b-BzUsgEcT8jqpwIeQ3B-HAhLxJ-DZRJg-OpNAohMFU80JG8TTvYsL6Szk7YV9A24B6tG5V0B1ClUeewIZPIEBNQPEepXHU8bWJ8_PlR6CZjByiZivopWZIfQ9wuE6ns2DJmGZ1cWp3cahGuSigWe4YQXL-aQiM6f-vLe6BfV6DRWQFDKbf8PssnCpdL8bN3jaBE6mfh4UI5t7wr0-XPLNw-9c2kMofqZmcGitnuWJrNhnZ2FiylV1nvHv3ug9QOv29XslYYCKXQx0qzXuxgO-4JgqfvWVpaMW6wQVICET5rS5pUtmvuR9gfuscuQ83qfDsdMdBJeKFLssWyU6PNQpgsJMHQj8NxYcYl5-a9xxpAWAcsCW5E0S4IzDH9mS5QvEBWkfQNYoC4t9JBUfc_-j-Ajl6KMjvvZpUvN7EI0O2x2Wh7ssDWAUucKntD5mllemtcdk5GE0eGUnA_JjRlbt4jzzcOwq23EckfHlEWAUBA4ClJoIRInAUoGa4IhHssSX6CBChYATbbB0sIPZ_OG5-sO1W1pfOKtuUS1Z0qq8PfyV2RBHuw-kkqh8HUAf3NE0QsdwvvDPisAPkrW9mB-ngw3JmPXsyA6ZKk7HhsBkJhxi_7Zm1XX0L520Bp1wBq4EhJiNqhoO6TNOgb4V5-z1OyHCQQJp7-nDZ0hFEo8zzqq5vhueZFQz8vNck65k-epQEhHpM38OqjD38LOu8eNS9WpqrX-VuYWsP3TKvJcrkOmo0IRz6veU_oiY3w4jYGx5bodzL-o-C3btIuVATST_-vO3zZvElY3MOt7Kawq8kcMCcxqdiG7qy5HKKgvcCAx3FW_LKybWuabVHbf1PkRkauUWQ7NDEI9HWndVTofo9GINBLYvtcXhLtHLLdn2_6d8AhTtPNX8X8MxXJ9g_O36jY4kQyXo-IkFBj-EFp8F9W77ZpwcJ80Pd81oh_WOmt0CakaIOg0BD4Gw-jZqPfD8Bv0oHOM-GFp9y0LDBNrWzFXOhSEe4dJjHbsHKWJFophX9-UdsfGwP2faFzOa0hw9z1RxpnFZrFjm0tk1T2H-z4KADap45EQcR5j9F0RZ03nhQo4rxGUk9C1SWfe_-MUQVA8F6BYvO3IRot_Imc9kpl4rUj3GB9biunjWTjQghTn-71awIXMV0-P4i8zi1NotGf7yQh7-6s55uKkKfTVfPKy4dZdqoqRRKInJ0rOwAVENva7GGdCBFNH0-lLB5JECIMeQj9LGmMfa2cSulWL4whduJZ6QiqNC-Dh-TaL01Kcpcx5ygfYQQI0XcdGmEo2wRIj7yaJdnOCjs3urP3lNPxyQzkmeehIylWP_7mfVnNbv1ESJySNzYPOfhL5WFKgDKXBltKhVVWENlcq4DWqinimDL6sAJG-Hcuhl8GhgvPNqyAm_Zni9cTzUpHSCWiycEvktDoz9cAXIvYZ1GCug2RlApNx_FX5O1mA7HX6Q4vEa0Az1qEg7k2tzKSdKC1cjwoHPe2P5VUPDAfSQltJJ2Nf71kAF62i75EZ8Z8WGdYFvGhos8YFwigPdTrZT_oalFZr3S16CgCZZu5HDvdQNKJb6hCaQn-9tu4MYd9He3pKp0PNRjT30RkGoDIoRFPYq7XTXU0EM8BxQ03epiLMdA8lxT_VFp7IXnIsbUBvhJWj-2JoQekiYMkomF0ccihkkcM2svbUvgD9X4ppntKIPLE834RXFa0oUnXLmf1B72x6oPrb8ikjQDUNPWzzfDisCI1zRqOi7YHnihCCzpNBwPA7gOm4dFP1tKYp0sI_0hJE5z7eNAYc-6P8AUDfdeJCBdTCv7isBX-nR0bCUHbRctNnC5yLJRaUM0MJAEyH3BP8zYp5rAX4xgKiqdaQf895rK6oBehxzIXNTarBpZPv8o-33eaMVXDZqnimUZ_NltL3eOtWXauCglYrkuFslsUKrmJr_yT3pJ2VqZgPDvDah2vJ9JkB9J0BBTk1Hf_QMSpNUFA9U-nJ27Wlq_QF1d7z92qLw_U0BWl07XYk7KVspgiabbTq01H63WCgX1JMpti-6VGv-CGqZY3AVFVhIeyWplyOrjhaOcqmDmShBNH-7M8rA33-WshZi6MiNBnGc17VbdzcadRmMmDuUjfxV1AjvvgWbMnkDncDU-wBAxulOsG9O0SnG7_RARXVzPzMxPG2UoKZIVAjJ8JurLI62jrEao_8Jc2143IXCTvj8eUpuww9Q-dBlmhVm2vtIf3cb_AD1F1HHkO3FARZPLxFLDd_wdBqD96dIHWDcFx95glUwOzTLk2gvgwJxoEX7UJ_P8czPyrlBq_mQpoSkIdMP6FejKF8pYvHdduGd4svetWKrWfv7Hs3iyWsVtN8Peutqa_H_E_daSIx52esinyw5dmXFnNkzCbRLaCJoM6Xt0UQywnV8gt9OjqIZzIIRW5IFaF3_Oj7M-KA4RbTuvNlxa-QJEOAIMnKjklYDT2uw0LtlFmZZVC9A7kGgXYm5HVRRiJYazf6Zk2BmPfl76EkwkVLkyi4-ucy7ZwHRPQOslr2rH4R3j-xCwJB930k858EGg1ab1icCGuTwpMAXXM5deVueTaqeV6aCcGJiC-dbPSBjPLYFD80f8w0-_FMP47WpnI18fUlW9KKCFGKvCJuPlZKfXpZZat6LsbMuHm--DASJ7JRipbdLpm6MvBjAwj_lNzmk6t8JWKs3XPplx_0UyMeiMrG65WpvM05x361eXXn5AzYQzwBQfuox4YG-jMAQPRvY5hSDSjWG4QicEha03_JF04HatiYsW_JBG-O5nem8hq13eNM9b2wn22l66V_uyulBnvJe8T8JBU05BA65fmHkVNBOkJXzFSZe426SrnyA1goWj3eeha9k3z9_rWhUgwY33gbpbqslWijW9xuc5noWu5CB6tXG07Pl-ofB1JW8BxE4AJ_-QQLXZiKHNK9-O6w07DpCCz8ZrxBMq-qoxkiSE53a5Mgpn72FzUSedui1lhybgT3lQ3yOaZ5o7a2m48_NIftXtIx1BUe7530y31K6ss1Hn0YhoXD0yIRd6xm4_qpXCxFwYE90MLCTE1a2dBQdB2J2eEaDSsx4Jjg66D1Nqb-_OOfse51nuR4PYFalbtek-pPL6cL0zM0ttpIg4jvvikH69hlAtHg0u5D4XFLhD0hbxS8-MVIusdv2IvwRhWLA1HfKYQHryTvj6-KODKI770Cay3McHvvaY5rI5CGzvNz-2jnOmGJ9ZXfGXhjPXtKDbK8ucHRc0BO-hTQvWxoX7_sGvmnhcpHcf-YzSyUbE4c7_kztxrOj72wnsS29xiDW-OLYF7h4UwVZ6IqgsKx8CVmeNlr5WJWreLi5OevzeU5TDPS0yCXpOKds8yFHSOmXizuzfvyRFoxyeITIgYkus_Oc1lPh6lJ7gQKUPv299S8kdl8izh8iVjSAX_CBxkdxkh-0jpVTN9poVqkFyp7eFwqqmMjrpOlpU3DGdEbfck5odipBwxXmhxkZkWbcIHShFpvPjTCxKXQviHBoHT9R-LSXLl7Cgk1LbF3NwI0MKdBw7d5m4yA9pufK4X-uJCjZ-2bQD6m6TKA7mtCERqYPtUs7_RTC5hmYIP6hjD1aw3wdqj5pCpHuFfyW1BZ4ZDEyECPMYHya2eqR5qhhQYVG2mCWBJCokcBZhYVQCKzSkKitxdefq16ka6uC4tJfvS14b_ZSVEBryMZy83fUcNSufQ-Mu8jPT246BF9NWKLymh-fvFgBNm5xeJ0e0A_X_kGr95Z1wMiGHYjKkpXbhLJrHrCKuoFhjRJC2u3Ap_yxxzh3iKCdZeTNyrVH6KQaEgHDWG0119nYbkV3F-9OTp2RMqacWQMLqkuxD7rOXO6QG7MkUS8solOYhVDSv5QRgfJDOJ-7rbE3VuwNdNarAu58D_EGPPnqHkdzZqOmNNpVVuIWsen2_YOG8L-pBNmEqU7FkILcfKH7T5AVZFuaFp3Xmdn28jlKZC8_B4MPJHiGrYGYpA_kw3nRYdCF1u7A22jghWjQgvEEMWGbnTd9bPjAOMAQwl_6CmKAW0NZWBs1S8GDndkm7dYAGssKcYZZ-8mTBe-MJ7Fj6BLdWoJFtsy0Qd9tcrwYsYVTYUeW9ZYe-wnmpmkv6-B7X9pftFA4UCbsZNKlTo_kB_U6_MuLylHL45_i_9VTyveOMSjEgz_rjfh279ow17GSJte14veERIsQU-9fW5KhxH_wix6UxUH88Mob9FqR4zS6l-roAmIMdUweuG0TpqACbMmtvPshl_JTcxabpBiiQzGVYYm6PoJQimZVv0aW9HBXCiXVbPws-w69GhmCJDxUY6KIhcDaBEuTJEsbXNIGoh5MrAP_f3oqIJfkRfrgiqbaO5cJBg3nt8k2I-8fuTB-kREhjjCmBYUwsem_UjBiTQoHSI3p6_4UMbd8JO3UwsGGNmrDbt5CFSj6AjXSoYl9BMgZThkK1OLmFI08bNSdLnYuaIJpOQz-WQLD-gskl-JS79ff5fnz7ALKScSWFa1ezPdMLxsHePJgf7EB5ezOcDHMw0MRmgL74SEIWHl-QIMQTi7fKqmzslNnUihaidsympBc50WVO0FHtYOWIXUpRlxkHCJWAt6VC5V6U-ZrdpI0PGbR3NvwTtLwmZR7yGecUXLymlirBhUirS9TkW-Wgv1-n3LGYGDyIPOLQ3-JIc2wUk-snkxYt-iiHnPOYodKU1MGL0VFJhNKl6-n1ECmYv8jxUj5oo2TnDlX4u8lIzMwI_-AHkRNw7teJJ66WcwgN1mYV-HWxa4hjoOU30N9EBCVJWNwnBwiROKfuItOHpgVJNNTIkU9VHAsM0YwWoLlrWTWaSAE74ATh0BOsTi0qhyk5VJs-kHIvE-jJshFJL1bXY-wK_Yzh8RsfDoLp-Gb6rtIBc6vdE7dhigJ71V8ae3gsfoS1tibRhsFBvkuaWD5i_0p2sZOiSf8ElShtEPiXmjVPkbMncKWS--T5Kf9kxc4Jxc1dyqb7SWdRzssvTSAw4swsk3cvrj2BDsxX2OscwjL69KUwkO1wWKDhHlXC6pHRoaM3mB2HE-b-GO9NoSuPa2xIzSgZuIzlTALgpvSN_s64zKfJSS5X9UsABxytKmxUd3y-VoKVDTrx8OnR2b9rXQWWRoGsh8WyY2mnI9AuugCDIsHS0M3dELB53Lw_LRwdwhxsa7dEFP0racZRu_W9bas4L7lFTUvkwlu7Ikni78Groz9vult0xk-0Hj9nycWue8QoHtZ23o-pe5hgavY38rs6iPkIkGZn_TmqNJ8rneaFUVHlRLGZ13fBtCaImnAFOzB4W7kMQQzyGpbho0YZAotxcEPQUb320Amn4ltsn5J0j1kUmbNtItSHoQKWLQEnXCY1UCFoafxC6KE1bti-cdvmpsOWHejiXVZQ2Ev6a7Nyg5vpPwtR1q-tGdZMCz9Sks04vJu8h6gvdfZLJLtSfzj11i93XqyzigY5DoYS5j9EOXLIPnWxGulU4bbnEizXggJWb7tllAs6RUS3dMwYNEJdB21oNNB7wp-wPZNpMUmoC7yy5oFxkAPyrbiokus8OaGIqgWgxhylrV0nhgH7sczQTXWFo0VMSKTZ46YijfMITBnVfRad2Huv06FP_rvj_4C260QHztsXlFWJAttwkQLhS91XbRk_lQeu28BkHCpy9QmXqPOqHW2-p7kMn4-8T0WMd5-98inLGbfEZGEfpgdkDdO9H0HYC0hWJBWp0XLtFc7cjfEtjSrRILz9l-Lnz5a3m_3MBDGMUeRL0-K1fXhbrR6PVodCkgBkLyE8IhBeEmZpbNeS0e0a5yedpdXHMX60tJu1DELweIicldp4o9Vw4JW11A7d9zbPUnChQgvNsLWRKV07dp8bEswl0cu66Z0iTcfFDKic8wQ5pXDH-DZVui5nglaOyfZZ-24rZRXdBkEXSWNaBdjR7_lhQcg-pJ6oJKEtASV2nEBy7O-pKrzdv3GMqIWjm8gRJ5C_S9OnDwlhHKZkd1sEhXnaq2BDjaAbiIagUp2CoBXoOySG_d2BRCDbj0Ld1wDTl0SsBDls0fQjAvfUHMJFKi8hCEdeEdCtoffnSDCKt1aWFI7bUkM5j9K7Skyxs1Kn7bEJ16OFpzbC386T4JMOrdHYHSJ5Fig5srIVmDvgnw93muoTGLG0gOGkwAA-EwKUacRrln6tdNuFqPSDgCSeeT4rQSicUaSRz_8bVDXR7u1SWoGigrnv3pLPWdiFWHHt5VEpDGDOlNJX6wISx-14WkZMif7Q5GszPRyhu196KHIlz84eCD-L4LptpklnMiI2J_rpV0LaN1DfLZz8yfovWpA-Nnn3LXo23F8MhzlCx6mLjE2y3Ug2YTops8_5vuhHaS2weqsLFnPniexbPp2mxx2QAdmTFLFHL5qUZPmX2SMxGqJ9XMGFBRb4cV9UZGSXtcbWl3aI_mQqplPAPQW-gqtYT6aYQ8x7Bo-Kc1INIXjc7aMuk88_aHjfIVqHr84yRlLaSWYoUncGEcmcukTxF1imzPINjt9s1aqY0THcswUqVs_VCc6FuDryhAfU108OwwQxe1j8xkoLEKS3IX4-cOX-BEG8gwMzAyvt-y73glIMozUd_MBMjO6_1gTHIAprbQtUNjmfcd4yDvtvdACqBim_CVX3Xh6PpcFk29V2K7SviNbrKvOM7118nyXHGFrAJK8qAAhauGOUIp94uLWpgGi7sVQqzR-_jZ3mv3gZyw1gOFup17jEcbjM729uMPEIZPcmj2bTOSV6s0nfoMRmfEONNtVskichmXIZOsZKx_v0cvpIqa0RBQC9Mx7_ELhZFzR5dE3O1n-GgLB69FecgN11aDR54-p5oW_Pito0NspclYMpPNaFgf7fWOe4YmBdriot1vuSN8W6ZCk09hiWkHI0HmRLb0GJZZ1kmZb4utran0TEmFI5SmDpriqCF9O66xm_BXVHyw971eZvVrAP0C_qguwoOp_Hx3h6lRYcj8WzZQrunkY-JQ5tYN4IKGj0Z0_kSGJfAGWOG9RrtNeDI3ikC1lPBV2l-ze-h9wRpuK-huf6W7NMmp1bzewLMnvZREV9htEoJm4ksuI9xpGaNMmVEuJwKNxOkrWQp4ZJh0__H6vwGuNHSrHvzhSNl1jE0LU0olPqwv9FYpT_gYR20kf-tQpHA-aisc_0dzrWBOPfIZHblfi8j7OWUWp8hsWxSZmmNsVlfmaszV38n-Cq_omKGC8T3uC9FcswE1PB14VvHIQ2Cxbm2QiOuXlqiP-716rZ280z7Kot0-bP_0nGWXYSFX3WsEuhXo2j_jWuxJrP2Zkx7AdlvFqbt42Z_FRQfzSyoOGn-mkefVbw_zTx7UiWc9ZGlCPw4p2z3tyfsNXT-ra3enGeSdb-dvi3ppi_6WSLwNi6dHbpnRN8mCx2n_m61bmhbtYs7XNWn_8k7yIrK68e-QdYYfBTcURTrmIfaDascALZ8YsWoplu0eUTFaDZI9ECX4AyRzaXqMNQyCIf2KXoxgojM9_c7cb988JqfCCra1mmmxHLOwJYabiTmhDsJa4c2MfTziC7hTM9RjbHu0BcEaLQnAnh97k5CaseVQli8pa3Cn0PNCLdwD7ITYl17Xx-Eu2A3Dl5i4KMpnPEH5G7ZfBUpbF4YrGNiuTLQfdgT2F31ZDDDJn8xZ5yc77KRzpxLJSCFWYix-qDjhqqx6K1CxcRcDWhq-xTQ75AMbG4AfS2H-3LjHYJIx2Xzh8Z-tGXfARPThqiUsW0AJ1r2tyQPi5gzxKNZEwliXqzos9LnHUIAUccjJzCpoUCGTu33AtAgh8sC20LX6hRw_P_MO0dNFdUeWoUbbCV2WuaoGTV54opla5DQp_cDlVcOkOkY1lxubsAsX3fjYCpDb6KPhvp-vAAJUdQQ1oDJwYpmNmcNwg7rmqxU4LSBD7IhTV8DmYOK4O5dTaYn4Znyedki8GDBJTYoJOYZI3h6uikH62ZibO8tglNstxmdyXKe3gH-iuBIbJWzQx-OSwcaR2tngi8C1m8Nv3bWrtzrLodTpXij5WA0jyrUBUHa7dk-n07CwtxXdzBd5r6ZGpOM_c2QZs6EpKz2y9QgOUmRwugE9OaOxqjABzrdHtrB_7Dk5N8JLtvqp7X9_Ipc7cVUaja53Pkm7aYzuD2aC-P3JlLRtiRWhaCqILis_2nel9sudxLUeVEOoj2JzQsNyQ1A0T2LU7XFhi01oWH6xf01-z5GFCH1EGclVfy1wvcTwXbHqj6sxbma--jAETllLt_jeTwGQX9gAg_oy1vlMi9OAEHEKtf7MZ4utGyRp7uLJxgEKo3PUSXmKdRhVhokQHnbR3dqXH9hvVinV5A8A0bEjqosnbxUpX3C-4v3bslt7h5iVznKDo4qjp7i-sDEzf3wgCSlw-n4g7X-T9LFwYfrS1BPVFpTutVJ4u7HvIpalIh2gYqImT7iPY2AnbN6SyWAHVP5KX6FWWpIVlqqBXobA6K7jElxjM7KB7HhoR9e7tqAjIdiYPHwozBi5JDMG5R1DFoyorFdN4J_ZZcq7ro70rTo6KVoufT1klUMSakXbqDOlvWzNBg9-coHjibWaNSgoy-FkHjqS7tADvQ8O56UkUv4eG_b87Qah279NEiwy4t7nbvq5AbUAxMFBq3nNTME-hiX6HOVUEahJDhnyWR465bchZeCrd_woKBbdKdM6opXr-xg5k_mpqf2glu_Ora5g3GcjI-zwC4llQ0ACWOCJE7eJ7irxspyMffAQCYN9o4tOJdjdbI8aVyYVd2w_AuIDiGPE3yqM36AeVpO-zTJksEAXlYCTU4Ma7Ok64u01JGylNqMMKorg2VitGpGf_FRA8EBTa5yd-JBiZWgj2TU0rBhWA8UskUJ-3Dmuau1o8cb7FVaMvjdn4jZaWNS9VWfTAurmHZypqCXFsBqnDP5v9qql8iNx0iZxst9i7xu9ObQrEvB8_dFUgRPfC3RzLRTiYF04UgfH48M0by_BNPVzD--kU8XpsHHaKOnzmnMOeqXQppolCoU8kXOdvV7Y-1blIzs55-KdiDMZPH7QbNfbAJ8Gp3-B3PmV4W1jlw3U4pIp_k27gaI6k6W4G0DMkCzwL8vaKJ3YEKqZfIPoHg424urxlw91JSJGgV_RadZi2vcgY1emfDcIRKPH5vX97vbIRboU0jAgNWIBvI060P4Y5H-MVYn6YFyczwbnSnTMb62Nxo36APozdcWrPj0-JCgNvd4c_kjSCoD2J06bX-9-vdwnJosTDKQv8fZrudp4t_9cmJSSoBH7FO9fAxIZLuAzzeXx7RNrvsoaxBg-bJVOBn5-_BrPY9smQ377rrt3n7yvhohgpdjmbvRCJFdez1gGtR_8rQUI8bGpWnoSagyJ0iZeJONhUsKX3Z2_XWHbR_El4ATDf5hketO0sQHYTs1kC_P_20gYuRkGzQocn7XA_w8Px9WnZgj7ImZoz0cRH9eg6ywjvdASq0it4zBF2J1XN-Y7pGCol9D3q7sOqyBdPWx8A4Q8sL-LVUlN22fM2ig-A8fvBZhyqoHOgQlJYBpWALSJbY3en94Y3idxYOemTFbqWkd7RXZd_QhFa9rjnseO9kdys4RR-y2OjJxG8pdFwj9KOiiIwmv1AcQFHV5nugltLuUlSQpk68-Q_nQvKAG5rzAGhL7XUZHmeSwxUl8xcxDfqt8aBrMjel0nzMgZSI-Yn6nBCxmIdAQGY7QcOWN-vVe4FHGcLrGQHW0eL9AqGvmgli9JfhIWCcuU0zFciwcptRhtYWq0M5GZPxjDPvEaWGm5vTi5-_3P_oYI4tynfUqxVMmBefiL7Gwi-0sbUjBK_2QdljPRadmPWys7lElp5MqvV6e9c69wgyJWadYkH2EzxEdFfjwK3Xpq0BvcQwT9VfQ3P9Vi354BPSlRROGawhkVcvSElwaD-30P1YlyPEBiLruTRGGtwBxM5-Hz6rM9ZiCW07WMwUnZOd86GkADmPSwvybWglH9Aurw4Qb56Qg8Y7cn9E8IIgJ8tgn3GhCYvzHIAL-rIw8H29veDKp2vhrm4pHy1lk9A21gZLARZIvOw_PgBgds1viksuz_fbXMaDjeQwEd5tOQ7eMxcqxVSi78FhYi7CDNd3yXrc0fghlcA3mM_V0hi6-XQNuA9GpVgfpP1sjYI0qgAJHh9SMuPCyaTzr97zTPOM4lXcBL78zxDHPF1-xhmPkEAchiSfXCzXE3NWbkVmcfSt9hcKN5ZF3f4Dis0BaG7fvo2bhGUotLW3BXaNknT6TImphp5mavT6np3yUfBw9l-z9Kr_jUm69gZLwkDx1A5KTUSQDRr2RGu300B9FbRxJfC-Pj5wLtT9AJP7nbN5vL5pJTBKxnPwTD8CP64vn1VEu_kRNGWw8W_hf4mmIeg4XdGwzVuHxYKiiXnOGUZaRm344Saek7XKi8we2pR0F2hzscT4duF3aqSCP2NB-_Y0FZFJfuZ5ssTwyd0lO1oSbf21rPrOF1GW4Gs3TPQfYzyhTsK7yQXTpjXOI06eNHIX1PZ4VmjIi9fDb35DQ5g2dFYk5DUqziQ5ij1kHG5IlFjwbO-zcwdNq4bn85RMnKqJxt16XMgwABn7AukITThABn6DaUlp2cyvZ0snd-L3dko8n68bvbC7wTSSiWKutfBDIHTBSH_l_mlzgdKhOCuCFHc8OA2AbnR2T_D5Hvyhh4_C6-hrqHpRYxRi0ZCHcCdzPKpia79OqTkplB0Ip_HWDaUxXxv2m-qGSbIh1byaQuLmfZSfxN0iKuk7_Q7YvKYIJAynf3Y0zIBBrkykKKsdVEpRFaNFo82aglIPwLlFI1JQeKOXPW7kqs0ydo93ysfsHywBqnQNdrpDivZPgP9lp1xrS6A-90WtaERrvZJxILZE-MMcuJLW9qMDh9qsf5UAH3soust-Y4A7HaCaciPRNa60vEBgHrdqF8LFuZyeoixcz9pJuUI-OC9LsAF0eYHans-TjDmszUQKq-_-IwyvfoVZik6IGOOa2xMQIRWzWvWFXdUNMpklk3hd_LsbBLHou2-6hVl5LFQ49bQRjZv8ttpJ0h49SeW-wUVnr34hzUWW2txWUUwnwWjI9H621coDStYF3qUNVUYqV6qJrP00NZnLrzCCM_p6H_zihz5i62wgrEZjr7zOIMoFwgAWSmB_nYqxodMwt24XI6Qqw86MqnfJ-oXCJXalzIHlVhFnIRZj23cGmXDdNrYFTb5ujtLx4W69DbdB7vdaHggNejYteorSWMHTutMMWykHPT6bZa-kOCgXUP2UE196hy7ER-INIiV_iCuvL1iqHB5KVk6XjPBpu8U2T-23cIJlT3aTS5PO7kCUkg2D47Bgs1_6mVuzUPzoce_nPDdlRNwHs5mWbVS9NZ4WUEycVppNUieNwBSwYM4JsdL3Vi7TAFryaa8TGgiJ3kt_qG6-ecosiOojbYvi4acWg99xhlD7UkH0dK5Jp6QIa7CtnvzfNM8MiDVdwGx0-_Z6hMed2PMrUVR0dEGPosg3DrDFBPwjknIUEZhVlP88dqGiVERdwa0Ym4WRDEtOrS-rG-KJlsHC936f8JWOFRUOBD7oldRYKgKq3bjps9dUcR8RSa3yazjAJXpCYzoo49DMglX1Cp30_cjU-wTBSBnndgVbD9xZuAyb9sFXU3NFEgNhu4nBUYq3LwIP-jVHrPW6XnzBcUXgZCtPyidWGL8mFnQwnGHc3BNtMYvVssr6n9Q0Z_yfIvXynB5fwM0_atOzxY0oxXXAcTezLjJEFBUOBxzfsWDIZyRy0Z-0rzv_KcKZd1Nqfk-wMSbSWq3g-LsRjSs89Asz1oRCOO8Pznu4cJSbPTTY1q-6BEjdXKWakC2BelXOPuJZZLHO9hBhfYrUSNRie0kZa7bBd7-XiKw1ojIyioXktymlbyxDBcxPduxufqFn1jxokGCyyFsNJ-egAzb_6tPNbRHEGUrEQICTw0XZ08rNN_-ZwifHgp1kd2VFQ0z0VQu0lPuyk1fOc8wbPl9PEdLpmfp7XfmwQeh62q1TgE-bHGLfxQpgLDl7kyTa45zE7DYwzrZCaYpx3IdV2-ltJP-iokEUW3wigqSsw0Vwn5BYnEwDN53XeQUvJNqqzzX_YxxikvckwOE--F9g3y4Jk7bZC04hz9BJ9gKJXDFro_11KhWSUXFvzcjIaaK6KsAMEr6WKm270hT4Xej_n-8NOEo3hnc7LK30I8BcXFAy_7c_6L1pZ8G3W4SBPsUA6ufZSDz5v7Rq36lI3YtvCBYjJx3L12fvK-3N7QILeXkMZp6mdNGPErb-TyqEM52J30AlSVFXMDnRk69zuyDEbsHQQBd8ewpeRE6lx01FKCtwiK05zoVD2lnYuxr8Iak7zWBVYObyJaSPknoye_v3sCelRfnW_KBlSfhhTGHRkRLwMLPRhKwNExAC2KwoOrinvCD4_oUGYWsaBQcHIALUnUnCYtnpoBvbyZ1DNM5cKxeDuYwznSNieX3yVOe-X61B7BolU86d4DtuGNy5mcDPl4SBZk4vMUNg0vDb0YyaDxPn1xIyN56VzwGxsLg0ROK1rpnQLtEyL6ZuacjTMjUVcBNzKaP5cRcDTsJKy2TGm52dyy9aVpwgtJb8fBAFXXE0WS48-UOYH50_vD619OL8cEOypB_4H2gyAQyznxE5phJNlRMYel59NRCIBTYeCqU-8OWHxWtr8bbPCCjLL7p0wP1xbCv7vKTi_w1h9i8ZZJfInNtUd2RS66eBjYpV5yfthl9VaABKQGfgko9lwdcmvepwugwiXirjQUVh9vNTRUZM95c53q8d5T_UYRN9-uz5n5heNU0yH9SWGkqCZAkTwSEH2Z2soP01HPuQnCVt5t1hG9S9C9ny7GUdOtNviUfktB3uWlmIxkzmAY4JKfbA4E7Mj3YFtJ8HTxLtbg6O2iRzAWvAGPtRm5R9M4eRQGpafawlS9eUEmwMbBVxqv-emkjDhuzmpvneBRaxzSCaD76wWxn2OERd7Ys4RLh_XkZco55tfeh1l_KyTjdsYZZBsVVu1D1QKKQW6dhE4YrriV1uv8IGzer5uADYGA6PsS8imWIQ0s5MOEmaafswkZmblnmvpPSKc52nEMzlDHLccoqPOruzDMTH2foMvR_xZH6kx6S4SapCU_vyfvR86nSnhFIWlYSt1AGJLrNBPHJIwtLuJL95LAjEfbhjwMwSkOfauiSe1ZEAl0j-jzorMYrvf3sRsezYTIbg9wPLyHiZpK2g0KBLzoGy9XIMXMzJczgGEZZbW2BuFSqbJoaL67XA_aWYJP8ZajuOoSFWrVqW3m8Y3mW5zaD2J-ga8TWx0zAHciknJDwxxHYdl5jYi6JDa1cky_bL8BwQ4B7-QSKg912qRhMUaYWIKlbIMQIAM5PunYn_7XLYCcH2pX3zQYG12gYIMz7QnTTt7b-GJ28WDyK2UrRDdGIGuBYaMsZS8PEXgGNYqrc6ZNc1UfNZ9CZrjEjVuCr1S2RevYOSkhKeGzBY9CEXuAJ3EdQFewP3Ld6NkITAvteNdXLQuh3vjO44BHijVB982yLaHdpHiXN45kXzdzj656OgPlQ1g-nDjTNNa7ZQgyfdl9HE-Kvtm6SmfYGIV2Hppkn5OL5oIDWp_mN_tkmGQaFkyEd5HyoMhRvjADlEpp96X7fG4ekNUKmBUODvl7JNFaV3x1j4ZyBaXrTDxOk22fc5mf5BubEya5o1qvigkZ0Vd5W6mOahtILpdGUnhjrfzg1XZi-_yB2V2ufUke_TBlmSN1Ol8tbay1ZTMsbwKW027FNRpa2o-O7zPb77d0UIltdEaTh4H00-WDJUY-mZRe4N4peDKhzKNhXVnXXDuUrN4GjT_Q7Deez6yWVdc8DJ4_S4_hzz-BxKkb22Y6rhcP0KCOUADny3xwqE_Kq7HhZ_dd884I_utFFfsL4S595yPjTDefF5Q4-Iit_w2Ykop-kaFdRdz3tLggdp8yJcmgHWBZNG_u0xVR5RpLHhpkIeBRFaA4F-Z31gsWcNk0_ehc7NIOLMwn6uL3ql-5a6Ix0foH22M5aCG5a5APKuoamMmJgAE6ZvT4mk7WrblCmafIrOCn0RVoKI6PjU23mGMnXBQ0DA-zJjbEdrJNSaICfQyUN-SDSUiUfX_6TPjNNssTEAPIf1tm2J8yJ_oHDIXcxBy21sXOXqA874_udUj-7AJDIgQxDtPTU8qa6ruzgwfmppmWFfOJpvgt44wNx2UW5y6aewvEyukdBi0V8RW53CZV8SSFGtrEyWZNhSE5UYUVLNtaJQRMi7fkroKXaI7RcG__X7l_6_4hGyB9kG_Kpk8u6oSJmPWOJg1OZPQptiQeBYYrZ2fZkhVlrCM1hGGfDpZAiIDueAqfzadMeZ5ddgcdbQ6UtMr5HeT6WbFhHmz4YhXEzu0goq9SEj-nFUejwH0EAFjl_uvRPhc7sS_4Fu5mEKzE8LAjW0-CtVGc2ZSIwX2QqiHb92v_KGEsr7dmkzCUHoydy-9CBTbtAQuxTmYvJkWNbvKSkAS9f4zd2sZB3qEN5DBA8xEUND-5cbtAp8chNi25iBe6e0MlqpFFCnswL1GQQc_Vh7HHwzBjDU5blpnntCtvb4gsg6V2GeZAUocOG5F-w2CxOi6ry2JnRhdF_CL3mcb02S4fhLWjADfyme0O-Atpv9aBQSRzaRrQrtRSFvXigI7g_wWsybi2eT4IN9i3HUJqgF7lH-19PXOxgvU9aUut8oOxTo0tGv0AyLYB5qWEM6DOAYWfShkww9y0Q3g1tYjbEdXCDVkxOYvdzPtpgp6IguDHjO_ai_HQGD-VVWGEp65ink2R8XJ1oZ4U8w6pxygZBeSv5Zk78lF9IYGUcR8VIDLvvhbsoAYg74idYLvtW-LEUbN-q7fXTOhOptlWZq8vMGZ4RKNdmOlj-JF_IO55npNfm2cntfYG5NZa1EVEkRIf3ZxWxtzaL2jIGLcg0h_qV-UdmtaC-dQ0TNek64RJ-kIpa5qClwjSXInm6TgL4LynVzms5-WG5B7p6SDmi2LJmTrHaizLOI55mU9sMtkkv_PUyAOQ7-z5XGxoRdTI2VK4l6pUEsMVN4WsGX3Ztnplt65jVJfNaoZltZKJVVzQrCsDLYKW57iqAWa-fL2uIBSTuh1YyQa-eGsVxhWS2n5dC7ZxdNXhC3pgSEHjGtFOHnU3jwG2DIaZEtEMjSS1GTAP0XVrgnWLzJkmVSLY2P13-H3uiF8ePwRo5N8MV1x1ulAveZrQJdxMDT-YfD9VBcyFNtrxkpyZmQ23yxeQ1Ex6dudGPx0L7ee88ddNfbVNyxYnIeP-X8dE5T2i_RmSkyJinkhIc0Ok8o68e_sTFmEN2t8GyvVYk05-W9zDTbD7VIwpadGiXHEQGqecLq66PbfxxbwBnC-LZ3__egrBOan7vcHwP7vjItg9_NWucAF16cMA6_g6dABECRt_32zag9WJKlCQtHTcRPwL_gUwAL8rsRxCZ2w7_A7eKgyO94CLbmm0nzQzHf6dzb8ouHOuzkP3_Poj-Zq0s9GwXroLxrVU_FR7AF52z3OG3RS1aoAGdFOgQNh6xJZrLggCW9gmMqRz0nXopZxXV-OAJTq7qAnO4aZF45lp0pEB0eZQOazSfuyWJw-ND91vHAy5LeeF5vWsbaCk8x7VTLQvzJf73S9LFsd3gQQG3xoeuHJsIWjtMhv4xVhmSlAJbFAvrUbuyS48aC1jUWHGRmqyffWtUYQdClNUelk1gbB3P9aCqlR5XNFD0D1PL1y1lhAm3r2gkkK8eLt09UTz3CFDn16_Gi_-3DDKE0O_wW4EzPmLxVzSipEPl_d3GvwulAmScMOuVZATLDkbkBjWTGOkfBzdtMWHSvflFWQnIT6gMQW5JaMyvFGZsr1Ma0Pp7MYcXIzyjTWIC5of-Y_yTzBfdEztEsmSHEXzXd-I3DLwD8zxtQdlCcQzwrwjfDOTKVHlho0eP7dfj0fzzuVTcUXS_7cVAXrafTrjY91Zj7368Knp0D91oXK5iQQMOznAyzdzsFK5hToU_6NQbq4zvCEJ_DsL2h2QaZzsetfrRV741MIQWaxHZ2cvxmCMIjkhFN3r29fxuH4nF5rye_a-5GSVGkuY17axuXiWKCr5oqbzoT_vMt8kFIKHC8iADEpTLWKuVGLs5pStpugBg7EDmhyBMggC6J4UytwqGtaqUvDcQmx7C62HlWVGNEbjw9ZDgdP2eTqVeHOQIaf_UNNXICvgEAZ5AsRkc4cvcZEP_WhDzlt_aYbpMKgMCQZvVh9G4rqCSZyB2OyPSf3pFIzn_aTpcbfTzpCGTv5W5rx47jFSAwqYBzgw52NubzapFizYNi2Pt19jEYDSFvJxqqgTIcODHYuwvwKCFBOR30LKrRMNo-2U-lpNZfpOPFf3OXxGI3mISD2_TZHS-04A-fvDlTUc3L2ucuVwnAphzFkMezOFe7zv8ju6nMupquBp7WLWCTb9RZLt5N3AR-PRO0evnrzF53BlGEDxDFhDlAF4x0MtY1uizPLXPahQ5ImqCgRyEZFo3FEqLTLEQ3nqYp5hH7V6tQD4iSG8NncRgqOrZQehbsFJzh1EvayFWjDJF7RL6r3aRZJrYL8EIsMLC2jRbHEb2lzfmNiKpWHhLLIScdAJbVMaK4mmxR8oRxch-uDI7-7GyvY-kwo4EhdvVzHNqRZ_bx9-gApD5YeZsoPlFZekK_3O2VwsPG0WOp9Etla9Xmv_Il1wRBm8aauQCKc2wQ8jgLl7EdoSuZhfs-CZt99PeBjeI2lYceC80ya57Z1IPVvz8nxW2KNDBvb9GDW3biEAIwSPMwnbaGwvh2Qf0WPGWhLUU3y6joJJFTmLSrz-wGFwnNVMYx2uImnvWSFRvxfLj8TG7CB3qYviT7Xx2qxkR-0qyQK8aCSqe8gEA3hMZiJpNUNrhHfxOZQ-7PTKD4h43jYeOTQKJ9KcVPJaDfgFreI0TYr-5zO1REtNaA_EZ-69EBBP8VYB3R0UkDEvpPs-ZIBEVn4VFyacUvAqISVgAm7JJv6CfRZOhJKNbWXae5kt5bWqteZBN9N9_3JPSJCzqXbfQ5GPSApROlf7hDy-YFW2xwlEtZJHn8ZhZ7Y0ME-1mZXfz2wdW8UrQCM3EPbH_2qMSFiBM5tu21kkEfPAy3DDRe8FbiNmgRa0r-wxLalnkN_7dFHaM4GR1F9jW4OrPknhMGQf4qBUEM2idXq5HvPQHBFHYYn7wF_IFevv7wdJc-hlSaYU4t7h052gM2FPUy5U5O1iOayPkFZAVsdL0XNeEJyuj8sTYK_Zh3mICTY0-wSK8iQc7-ypFEz7h0rpGoToMv-E_mjSOQlI_nBjMVmdq_TEnfXhLB_jpDahNy0iYEcIGVqiLhdLBubZFVv2iCbcswu55Ys0Cuv9MWPi-ZfsbbuwGKOEDAvtky5WIx8ElyNOIh8_Yyt5FQQKPlLMgYDwqF7dJSnRhlnBCCHEUZFEL1pq1bmLpDK3EzOGAAyXng5PKZKGvp50_QJbmI8FCpCkoLH2B0E1YIJk_K98KHv3cUVlQxaKdEg8j3fp0PNC86ubWzaCkT9et-J_-R9qUiSoBS3jM8jqtXQDm1qWhmfWlDOlPWcukGNrzoBXTzjeyBdbeZgEtja9o61JvTnjUEZu2hZ5dKZPj30Z6QGx1H7BC9SJLLNDtVbc61Ev4va8WLrXhHukN4XqgKkZOn_ask6AaU4EBQNw6fkl-oiUVQekVBy5X6pu6oH_Z8meho1t3N6vH2yqfvDSlbVbDTM0UnZDR9W6fj5fMPjmTPNnoKgAI5MONHEcKqZg-TCKZacM6P8dNk3UzfowtsU9Ouyhw--l4o9cw8fIRs2085w2SkyZ9FztlTx1dFWVxtU7IgTu10Z9u-iGZ4tlZY_WfZRq-IPzc3lu2JF9o_mQdpwGs4frsOhP_98TAKaUVkNBfOfBuV6SqmdvZwRZ5Xd7fT4ebkM57MG6op-HFKPD3kP5yjJ8WYO-iAKEuRm2wQjmVR2PqVIArabVQl3C6m-CyKnFQDUbSXBV89tKcl5JGxN0rKMGWG4VDNRs3b-kPU7PO02ivl-8KCRqO3SqcgJJwjpVugxCysY6E7w4CGp4DMjbO1PH0T1rC_crAOp4wqFfQZrbu9LqVqVuAQIrkQ7CGXDSmob2wz4nxPjnYyl8OQRdM1nq-GurFQoZyTXzBOu5xHr0RxzFZGtPrBPmj4_Z5al2GlayHHEGKPK8aITzi8b9vrhWf44avw_GEK4RUjVwaTxXvqnaisSuFAq145Tk-GSGZ4BsjIWKJloRV-pf0EG0hevzt49vL027KmdYd4wIHNtqaIUyEduuCbVxgo_n_7NwubAUX8HVrjUCY_dKn0u0VulrcRuloNoLB4oRLBAiuVfPF2eXlfWJ8l6QO1w2gZ91_dmV97vA4Vqb9VRk80ZnFqiNMrUrx6RDsy6Y0HmIqgBJtqxvzn_T5ZoX-IyGUda37vaZUqwpvawbOAzWsLbISyLBbsPLDPaL0JOEsupt3aJEGhyZsv46kuHEP89gxwtIsfE7i2oqlZYE1L4sNenzV84sbK_84pMjsCa86_Y60PMbBjkfwNzDAry1ey2YATQsY8U7ArPBDBSTWHqePBUJZSAxES77foQjJpDqc18mLWTBcKcXvK37Wv1GWmi_6Ek3aK3WRN__4s2tfNZbGCAkbi2nmLya7FKmdydWJq-oyw8qOIvqP9OhB19Oj4Dj1jgIJgUJc_S91FK0qPB_dloaqi929BZtN0nqUSLwPPbNBXJkHfGKI0UhSBj1VpYNSD6uQa9V0HfzMD6W3AK5vaNjiTL8RrY6-W3E_eRHpUL80aUEIaDxTaLUIBnVyFvHcX5B5S3oGqvW3lmn84RB0E0NM8kaUs_KMAtLkv4G4oEzI_dLA0TJoCXE2y1qT9XpjlyWxyWlKoOFFxt77eZk3KyhUw8ICnqRoRIzykeER7eC2S0clw0VqihoEdOJLOvNJgyVPFfSY6f0ZCyS0eRa-OBHOtlhSxWemHCMOSAc683ylOUkVTaJ1QGsuuPMFkmU6DE0wId2g8Fw_UEEBUoPYxKv930pRyKxRjzQJQtcKi-AjflMis18S8DKloU9tYzoe00Pl5ScQCrEXP57v9iMsTWO0ZRqX2pyQC_ZMQ7ZWL0IaaN_m1VzYlsJONOzD1ojQbEW8HAYa5CjLj0DfTT-jFMzVUv65u67L7jfrWpE8XW-eyi5CSY3AMBg0R02FhtUT1z0SI4Y8AIp4yQPzVigbchXUspUzQ27d3klsx1vAYc0pd7alA1wGjJ4r7XFzzt3zZqeFg7NW-SEXuSMF1XOULKw2ksf9op1DDiZErIW4qyaIgEadPE9mQ47FCtWWqzZp78QAn20KdRiUaRUzqrO0ivymqWKnqsCLh8_tbh2uzLrORvOXj8O_GylWb9CUIO9F7Fnd-LKtFkFGzkxXDgsm7CtvpCqc7fONzppYgpvLS0xWT9dgWKvUAcuxd5I0X3grmS_l6RnW61lokpNS03mcswr6aAQGc9A2t2_JLoMpFOBsInbgkZx3veKKHc_5n7N3RVvyTJVIhPdtdqg53jiYVnUygSh35zfqyFMIQ6CTboRJ63afVAL_u889yyYRFsizFf_xaIaM9PbUmzOqjIZ-EAy2ad1iWo41cyQpvsD7e9yhLf0q4v42kX0Iohl-4tmqR5YYlcmTHkFGOyKAYMBglxjz33mzXsvoskT7zgmoBO6fHaIS5ZADwgs7G5BCztxWrMnzjnPNILWVD2sExAGGDbY07DsYAud4A8umtjuJgpJ_0Rd5BcU8G9Aofh30hdzl_y8kMq1BM6Z2eidPvQBr3oh-0wAzaJ7LPEjRhzuSeTOIjUycjueVtt78PdyZ-nbuh97Qbj1-vevIBbBE-0aVeaz8M48Hi4NnegU9tkFEQ-0tpg5rmii66Z3W3gsl4-_wOT36T3EL8qsQZFCHt_IGqnhjudfQsmOsAnIIxh8AcaJtKy0M66zobY0TJeje3DxXcwDIaG3wfMeexIFF7Fn1BolvtHd3XzZSp-ZBp1k864F09XGQ4PiZYlQTKkHOfDw5y3HZOMPcKsGe9p93HQWJoEuYb_m9-DUyjJgF25kjhc9RiIPTR_gZjJCt_3-swGoya7claHvaEF8GgvTmTIJwIkSpVZc6-A5QFRVrVg0D7j7kHvj06ENd1VaXjTR39CZ4OP_Y99B9e47RGtmd6WpWS2HbG37sqsGiV3g4r91PU7aXGM6Ybwy3q0YfPlXJUHDM1v5ksvmCCJ-fT_uavMoHwgTn406GNg4UEqJYEKv9PWvNg5KENfsb4c95-2CHi-lCvw4zZAVTP8RSOWaXkZonlTSACpk5E6S7zCDYtH8kwytII7zGYi-w3e6dPxgGD51zOEql-8fbSwTwdZf91ryOdru2NDOt66tJ6KkOFtFmKRD83U3CPcwAz0iOQExOTo11AXry2A5XBPwCJvzj9S3m-tNcRS3PHt1MKo3pAf2N8mr_7B1IjDGEX1wvJzC5YqU3j_hA8nj7ofmX8M18R0Nr4sXTliFs_kr4tN-P2Q9Yw03PZpOInp_j42JAipDHhoo1woGEqEXw8X7TNDuGdNhHlKH39AvZjkkUuUHC4FTYGlsD4SZ2MtiP-loM7YhwLVgt4SQfWxtpcAcEjKpBp1fhduq3ybtuqnHrcKKNYTGvSe5oovOjr3kkux4QqMIixQ5T68d9OCmE1X1RnfvAnq4HbTvYf1NH47FCv8xOw9hbwlPLCW7o7BGNU9uJwraXduQOOUZDdXpXYGLgFW28rstQS8GTytieaxIZMptMGhbsCr8gOUDpeDPk8VXa3UgLFrRyM8UX8agLkBXLSPOT_IuS4Q3aBGXmQf0oe1r0EASsiZSpZJGDDevms43sphWbM2CFxBPtcV_oobUyerH_rEsxcZmMOo-Yr9NRdjEAVDFTiLXUdnCz8iy6oYCk561EmkN_ALZluy5_-_XsLcalwSEMmrzx81PObAxsjX8T-PuX6ll4jwP0j6eGmlteUXnU_GqlWACT27kuHs3yAyCXGZimPcJjP3CwDTRVUlxMxoOVI7AMRfLWY_9Lpup0A17-G-kxWZ6GwLCguwAfmV8UI5V5iw4PpQkd47QlPNzax5zr78eo9vh40OD5vXqr4p5YQ-gcnJPYoB93SIcSJHEYLQHicMEBUZcli2my-U0k0UdYCsWuNj6KZ2Sp6tiuNbivFZ8xOjpdmgsW18dLHgrOuc34pJtBtAbhN7LoogNL8Rvm-zRDoVXdv4qnSDCgpLq-3o3SKKonaaWmgYQz8GNQCHH5XHojrTZUQxgrYcySE2aVeyaFVi1PujdxXo1MlQnF_naELtZiGJVABQk3d5FxhO_skGUbjrQm0N2xcjmUy5NaKZXHdjfTNJJRYbnmsnrCTeu2kCjfUuo0XiY5IE73jL1s-HaWA7bW57hK4nWtcQuBEoLPuufSuE5YfzA9cUyCm5POWopyyLCTCy3N5p5zsaK_Rsacrfh4NyXNCLx9LaUwARS0es1mSPu3McBk_4CMu_8-kpt2GV0vBdqKFQusS8QVcJ1GnxbT-d96CV5gpa4ea__ux-yakfbssSvLCbfP-_leYjxidMpLRMqvYYUkO_O3B7ZV3BxpQktd2M1anbtI7zOis66fS3cV9Djxxnt1dN7epz5zX7vVAP2W46gnhVf7CZQ4uO06pbGmCfFEr5lAEFMw4sU98pihGmaiIY_36wnKz8VdjwUgC8sPox6HGTlMSnuRQH914SJFw5B4oPwD6fL9ZYlPABHZBXO_wJa0iIth_OQRhaLwPcsbPGLv0ET46CNMybnT-xLYqkJdQ5i3Rn7dSEEjSuJZAuPbp8N0_FZMWUKnxeVRwSqllPKf7N9EnsNMc4G3JyfptCVHJQZnmv7G15ohF9S2sAK5Xkgw9e0q1YSPgHyALh0ZSFkXiOn0gur0eLLLwpfI8Vvas4Yweiuz791b_KiEyWvfKg-EiLNmXaOhE4wtNhxLlcQSXATQkotOWBTeMRzi_ipmW9x0Kw9J9wV8OHqmYMCpN-BRBGKl2jTytCSe__zI6c9TZ4H9p7E5lqXiVvYZ06kut8K6vsWDUOhnF4wAlyIGQKU6ydh7_5aP018JTXC6Nj_4_BF54DilORDiVlZT33z_6hiyV2IZ4T1HrQKhWipFg5gKXg-SJtndNUkq24t_1zSivh46LB7-wKp2sVhkaN60TEKMP5po2C7GtIpdSjIWvuWtJc-mCjBkgwhC_GnZsMQHRSDprCSoj2qFv1ebEFezxBc6k-hqhAo-ODPBXmzROU_6BJfAex2np8eOdCC5DLVBWcIOkOORV8M553l0f45Zr5EjioXIb3J_jgMtWRkl3ECi55ULQMnDR6dLQDicYS1l3R31S3LNh6xqjhZfk3LarTRoSiU61S1cdpHzu3o08WGghiizp8Uqk2tT90-Ci277DpfqWgt1DROZhUvPkghGxZROIJu757bDKT0O_2TqCjWjXJBN0Mr-IdtkoGEJG3867GWaU-8BbzuGxY9O6r4e8QGxkBSgKnPz22_XRVZWfrOJBDCGP5nD9spJc8QBcFYv7d9YULvVo7HqbOR8GyHRD-UebnEHeKkGn75Q9THHUlfW7Z2hxdvOdyAzWFO8UWadrk5BDOTkdM7pJU1eARaxXxrFTd0rDsstG_N_4x6a1miHJnqFN4C7-dQq9_klEUOrB3j_ZtZPF_rZOAjCGQCwWiBCr-AFyivGP4OY7UMJlz3F693ZdZe8AubXmW9n-8k3REFMqLZ9YZ4COJBkRcXwj2aFjBboS2tqLhskZi0WAARiKIJEf5xoiCuHZ4EloDiI3DnnL2xDJ5aoeFfyBhd9KDLSIQzu_N4nIP-tbBlX6Mnl_0BqFV9pC__C6MWHGAd12JByoFHLfKG7IIkIkHCrspq31pCP3RGZjxZq4kQRdfa4_OPEFWt852fOFThj8OLSIbiuUNzgmX9NXl15XEuJ-Fv6sFHR4tCFCC0Usc0SkrHbMxjKZwB1GbmTYk0CC_yHfVZR_CBOsbLmh96olIo9e8H49yD6u1Rwe0DLPlfERXf5leqdaI8gI5GaLG2OJzGCmm2W1ltIvMqtidZykbnE-mFjLxWcnTM70ftOBI7SgWFNTIqilFBDVuAHHulRuPGG9kqata1CYYNMIcgd7QUFZ0jml5Fv5JDJ0TVZhh9sjWbX56ph6Wx-u8dT09CXFOWSnQHDmUKCqg1-demGZVDXo0HCpQW_P5aKSF02O9k1tVBXB3Zc50Y5yt4iROupf2iWZgclC8f4pdkAbHMAJ6TqMVEVukt7q4LeYGXI7GZvo-yWKcTz6q_7_iiU8szkpvBWgKXCH7seWyeCaZPMnLS17OjBEk-bz3j8mL978M0qvUQ_KWW8ydU8rJS2YLvhUC9H4hx3mAYxbbbFd7s-53rTIz59E4LT4QBfThkPC-5wMoBM0ZB8ulH62Jurg-_EEpCLDNno74fD7ubUXh5zjcsFYcfW4Z0GmgQUOgeVGY1cAOhYWr2Eo1f0xukvPzMJh811C6rwSOyD4_2dkPaD4TD2XXqztL9oKmuVigjjXO8huvy_n-AdEexrUqUfVLev3_k40c3YXRQYQyHyR1s17oD5XCLssNB4r9z_ItVhOo1bJrwJcOym9U51yCmXSVRdchZ3rNrK-1ODJAa6NqQku3ciOv6hm_cREzWVxwjboB1vmMkXgMfmlTvT2KrLiv4a7LM46pfzwyxiHNl5I0kgscCcvIRLxvvoHulGDx8hyyeO-XPzdLqpA3x-iZ1pr2L1ktK_ew_0Ub4T_XNWQcaeZZ8Z_Upxx6r5GAjlivJ2B--TcO8Hzgc5KBM9PYGdF6HJNkjOBtmmI0KACDlVhabOxBsmaAqiV29Hyyy-ZSJ4sdPmuv5wRm15xuJS0sblHqO2wwzcmqfXL7ff7MJqUnqbDhnIAhpf_5d2XUc_zX1ppVkRHFexr4O8-9lvLx4t4vu-lECY8EcDtHHuAdEPyYp7p4w1hYvN_D_lPsIHvP-NOxq1QMfG6KLTFNS5w_ELzTYFRaQXd1Fq7mJQPl4f6eFCVHpAe409C0GEEO6dxrNkAx1zYrkrMRwZwUyS_3tc-QG2PDiVNhStkvrlgTZxQ46pHjlXHZo5_roWPPO4OVOrDn5QTDdYCVsnWudyAP7047dHI8bpZTZzdp1rdpXr10U_v_IKxvIUBVuAyD1SlxHwxVta5q6-GpBxSrsw1tijQ4YRxZJ8h0EflgwUyYBiO4fnF1kv-pe7PmmFiXIBk3xdTa_l3jD4DkC79gtvBNfXSsDYmyetd-LjnZWpSYp8iVnTflDPCWKe0qlhcaAJQhXU57icNs8zuDYRWlCgbNtIv68uMS3g3FCqRynsldhymlmkwG1mSAOZ8y98yNgBjcklUvlX-0cEyZWhjed3-6kWSy7mN6dxaokDU_sHtYMnXo4YzUI6js2HZngAV6P6EjfYJVNwV2VhVWFYzrr3I3RHjm9ERzkwNft2DbreWzCvt-vlm7pH2PsIJ6oZG97z_BrQJEUXoffKFW5UTGNT4FdNjQPDhuZdLUkP3UNf_w6_9Q7vKL_fehpczRF9dWZch8irPi--ZMN0ZdqFQEOYWvSuzKs0LWQ6JFiOjh9VOsC_MvL-pk1VgtDf7SQ5lJDXzPDddxt0gggpKLexydzFLPlrEv9F92lFjBm96e85qGR5X7g3g1eWxQztzuzfTwo9qdLYW1rSZlA6jd5rgD7CaIFiJMb9v5j8lFnk9fLbdSAvGqOKZFZGjNLMUQ2rLrBtixJ17ObHD1iT6fkA6vI_i6G-7Mchy8KKITEhO3f6jDz2X8k1xipdd8kJOcL2ginj7rxE28pEfzi_c1egrkPOsSkNkMklTx0kTQFkT9xC7xVsvF7cb3D5HvZM7SDipuKLLzKDxqkcCI_MxrXacPA9ZPCoF5Fsi4El2bYqOhf4rdoIhQ4IuZXoev0vSWmwmk7oi28Rk6HrEW8GJspUi3gt5CAloAsFbFZy0bl16yqNJZA-xqtvc07I6zcxE7iUpm6SvRWGZvctU04GJqUWqyi3e--DVRdUg5kAtJjeHq2ECGUmti5o3cb5cvnhLNApzD9KxB4CSDJ3B7BmWA_WhJcjGBa6FsyOSWSN92_tANAJgIpTXbr_wufUSmhcqKB4xFJhSHaaS_lCJ9VlGQ4fijq5F7TvS0kYk8ns4AG25VCF2QnKs3TDQqTl1Cna8LXTCcquAnyQYaIjKJs47TCgLyCohkSW-WUdHrFMjDc0HO6ON80sF5n1i5tg_C_Q9yLcCXN9kuMi4hMXtsIy5nq_p1DJ2uHvWzNw4B_uu0TaFOq4d-JIan8AcLPZbk-9idmfEqshiNI6kpjWe3BKow_GnBbO0TTJerj9i3y6jfcDIWIrh91_QB8RQXu1aG_3L8wORWr_orKPzYxRb6NpGO4vepiQlPWr8rHEnbOPuQOriVE4ggsDL6nPEAwRk78H2H5HSgxOMFwIivLn2hRmhI1TcD2hQzBEyuhQWHFxQae-idF2D4qPHwK8A9N_-xnz-_BQ-zpeYLWpHvsSpnAXvJutWulggMwy1U7yDsZvWMmQAZehQHSX2U9sSHSJRab_vggrNUGDTuqzPkYXnk94pkyiIU9_Uw6RbpufglWyQQbNBZ1nfQhT_PH0")}`;
        $container.append(summaryHtml);
        $('#close-var-init-tip').on('click', function () {
            localStorage.setItem('zero_hide_var_init_tip', 'true');
            $('#check-var-init-tip').remove();
        });
        $('#toggle-var-settings').on('click', function () {
            const $panel = $('#var-settings-panel');
            $panel.toggle();
            $(this).find('i.fa-chevron-down, i.fa-chevron-up').toggleClass('fa-chevron-down fa-chevron-up');
        });
        $('#check-enable-global-vars').off('change').on('change', (e) => {
            const val = $(e.target).is(':checked') ? 'true' : 'false';
            localStorage.setItem('zero_enable_global_vars', val);
            window.dispatchEvent(new CustomEvent('zero-global-vars-setting-changed'));
            this.refreshResultsInPlace(presetName);
        });
        $('#check-treat-uninit-as-problem').off('change').on('change', (e) => {
            const val = $(e.target).is(':checked') ? 'true' : 'false';
            localStorage.setItem('zero_check_treat_uninit_as_problem', val);
            this.refreshResultsInPlace(presetName);
        });
        let _isBatchVarMode = false;
        const updateBatchBtnState = () => {
            const count = $('.occ-item-checkbox:checked').length;
            $('#selected-var-count').text(count);
            if (count > 0) {
                $('#check-batch-edit-selected-vars').css('display', 'inline-flex');
            }
            else {
                $('#check-batch-edit-selected-vars').hide();
            }
        };
        $('body').off('click', '#check-toggle-batch-var-mode').on('click', '#check-toggle-batch-var-mode', function () {
            _isBatchVarMode = !_isBatchVarMode;
            const $btn = $(this);
            const $batchBar = $('#check-var-batch-bar');
            const $checkboxes = $('.occ-item-checkbox');
            if (_isBatchVarMode) {
                $btn.css({
                    background: 'var(--SmartThemeQuoteColor)',
                    color: '#fff',
                    borderColor: 'var(--SmartThemeQuoteColor)'
                });
                $batchBar.css('display', 'flex');
                $checkboxes.show();
            }
            else {
                $btn.css({
                    background: 'rgba(255,255,255,0.06)',
                    color: 'var(--SmartThemeBodyColor)',
                    borderColor: 'var(--SmartThemeBorderColor)'
                });
                $batchBar.hide();
                $checkboxes.hide().prop('checked', false);
                $('#check-var-select-all').prop('checked', false);
                updateBatchBtnState();
            }
        });
        $('body').off('change', '.occ-item-checkbox').on('change', '.occ-item-checkbox', function () {
            updateBatchBtnState();
        });
        $('body').off('change', '#check-var-select-all').on('change', '#check-var-select-all', function () {
            const checked = $(this).is(':checked');
            $('.occ-item-checkbox').prop('checked', checked);
            updateBatchBtnState();
        });
        $('body').off('click', '#check-batch-edit-selected-vars').on('click', '#check-batch-edit-selected-vars', function () {
            const selected = $('.occ-item-checkbox:checked').map((_, el) => ({
                varName: $(el).attr('data-var') || $(el).data('var'),
                entryName: $(el).attr('data-entry') || $(el).data('entry'),
                macroType: $(el).attr('data-macro-type') || $(el).data('macroType') || ''
            })).get();
            if (selected.length === 0)
                return;
            const targetPreset = $('#check-preset-select').val();
            showBatchEntryVariableEditModal(selected, targetPreset, () => {
                Checker.refreshResultsInPlace(targetPreset);
            });
        });
        const $xmlList = $('#xml-issues-list');
        const customExemptions = JSON.parse(localStorage.getItem('zero_xml_exemptions') || '[]');
        $('#check-xml-exemptions').val(customExemptions.join(', '));
        $('#toggle-xml-exemptions').on('click', function () {
            const $panel = $('#xml-exemptions-panel');
            $panel.toggle();
            $(this).find('i.fa-chevron-down, i.fa-chevron-up').toggleClass('fa-chevron-down fa-chevron-up');
        });
        $('#save-xml-exemptions').off('click').on('click', () => {
            const val = $('#check-xml-exemptions').val();
            const list = val.split(',').map(s => s.trim()).filter(s => s !== '');
            localStorage.setItem('zero_xml_exemptions', JSON.stringify(list));
            this.refreshResultsInPlace(presetName);
        });
        if ($xmlList.closest('.zero-pc').length)
            showCheckIssue($xmlList[0], results, presetName, this);
        else if (results.xml.length === 0) {
            $xmlList.html(__xT("3u9GystthxYTY4H29m_6TscLkVr-5_7hsEDoOebBbDtfFiyO22xPEDQIfg5nznMQ0ItGaIltooYAHx4uv2JFtg7Z_TkmnWgJY8UlCpF2O9CL06H_hHey2l1zF8BPXoQQZhKQeQecAP7E4KLAt1bn66wM-EyDarsC1Is-J3zBm6v3NXkv_gDwPCAYi5cm9HHVO1cKQXvku5Mozo8yWDCopmFFTyRZAMSoJbCwSX3o1S3gMNuwNc1_CMdijVmAp0"));
        }
        else {
            results.xml.forEach(issue => {
                const row = $(`
                    <div class="check-issue-row" style="padding: 10px; background: rgba(255,255,255,0.03); border-radius: 8px; margin-bottom: 8px; border-left: 3px solid var(--SmartThemeQuoteColor);">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                            <span style="font-size: 13px; font-weight: bold;">${escapeHtml(issue.name)}${__xT("-lIM6mDBidG_baeh5NxFds9cSBqSE4Bk8hxPdZEJHpt7YUk0hIqEldPYZU3vWbTB1zMmrbtDGl6jTAbhPaisJPKt7SGHfwZp4OSIC9Hk8RLw-PG_E7meH8C3-LREmJ7NE4368nCLkfPVyBn_zWR4SVg5hSNXPsOKIGKlicIBZVuPSsYVNuiP-I1637tIbEI-cQhhjSG6Vaj8AYd0acWmtAeqKrEWs8CHjsYWnLmsFt77eWU0b6nNVMR9FjS8HtEpJaHTjo--SuA7x-SvStdoDORIBD4uuQCJXvod2-Wk6c-_uyJCsWXQ0eagdARMnrn3u61gOvwQqny58VHSpwqlrp3MC_Abd_131qi6p319PYvWRZ22tLEq_p-Utu4NcekuJhJgojswQ9q3y_S_wFFjev3cdrGPCzfP_EB3_cxe-lcSL0797J-NUGXPir-NocLpDbrLwxcOyNHKkttR6lyTHM_X6asHEflWWqEPJnI2MKxijHbRGXq7KTRQPOZg1UyEcaqHq38v-wBCSDM1CirDRrJqrvwwz2cSTjiZX-NlD8JXJcMQLjovav5RBkni9aOTiX75kM2f710zJHBn4Rtt73-1a-5XoO8ZcSKxdw2J6q4mV6ZteigAwHXm_l-ODFioPDFv4JXcdlsrsBkWEBXK6agzU8DGd25Ef0_6UzvpxOeILUTLILPLB8HRmTob2Pchq8cDfaBF70Xq0oc0oUwr_QDZqCyzVOGAvFjXHbHIvgFM7YMF873KrJpq_9o3kISbAYwVTFVbzjDzN4GO593TzffBd9ecv8bd1E6gZ2lcOdJC0LEOSqcEHvqQKhz0TSCT64YhQzrwsFbuXMeQ_NBOVQNcOtaylI6LdGkME_OsomlG9jdCFu6sdvmrUhlRRztz6VQRKvXIYaSRGTGQBaIz1fftO3cssVwL3v29eiHgxPXNoUbgBUk3Cqp7kmSuyuoMp3ZOOMVujdrSVjahyex-JJhNkiEHYANw6fpbf2xbGLVfDlz_WZRP2VeYrZOjLZ0xMPV6NqsPddZQxNQJP-UpwTidWKxH2GMWarLrYF7Rm9rC5gFxfEetOGJelkKbtqajJK8Cx75vSn1IpKqjas5GuvuOyFtNFX8UIQisswKnf1F95YWHYZHU_KYuITtg3JjQMtZ3Hm09Ek808XSzFGRHaHkDJvNQLzFVV4kYczcOWnZxIfw2u7BSDKulf-kRS3tkUmYTkBED_IkGuvsu3L8kT1-1pynr_YQg2G19_x-CW1nJFv1yZy2t-FGpx8xJtnsUuC3rRy6cg9htoKsAOvCzRS6S1mwqPoZTDTA7BT-cWTR-In8wVaQYd8KTMDA4EwEMP19CK1Q5OxoS4AG-hCyF90FavWAOOG-oF_jMCYmAJkQw-pQ-ztRoWpeZavFwnQxm8R3dswwR29NzmTcjqlm0aEq9p6zFId1UKeA0cf7BGNb")}${issue.errors.map(err => `${__xT("pBy_bCffITI2dQcynZ2")}${err}</div>`).join('')}
                        </div>
                    </div>
                `);
                row.find('.check-edit-btn').on('click', () => this.openEditor(presetName, issue.name, issue.identifier || issue.entry?.identifier));
                $xmlList.append(row);
            });
            groupIssues($xmlList[0], results.xml, presetName);
        }
        const $varBox = $('#vars-list-container');
        const renderVariables = (filter = 'problem') => {
            $varBox.empty();
            let varsToShow = [];
            if (filter === 'problem')
                varsToShow = results.variables;
            else if (filter === 'correct')
                varsToShow = results.allVars.filter(v => !v.isProblem);
            else
                varsToShow = results.allVars;
            if (varsToShow.length === 0) {
                $varBox.html(`${__xT("nX9KhDahbODiYL3Qh9kd8wUxrLoHT0N6Fl9hYGMJmJP3I6qjqf9MzJ5Giyd9B2fZ960_mmoSVerNIM-XpwVSOZqPYRc1zU8bRplpkrRX8KIYBIrP3C-KH81g4viKDeEgwYZal2w7pHR5Ctl1QMM23WJiWo5rTsQQnMyFXMq8RDQVT6WOa_4OPq4F0nhm1EekfT-I2F-WWuBRgF8i")}${filter === 'problem' ? __xT("JETmJ2") : (filter === 'correct' ? __xT("BSZf-2") : '')}${__xT("UAeNKaY7yBtrNxZ8")}`);
            }
            else {
                varsToShow.sort((a, b) => a.name.localeCompare(b.name)).forEach(v => {
                    $varBox.append(this.buildVariableRow(v, presetName, results.allVars));
                });
            }
        };
        let varsReady = false, entriesReady = false;
        $('.var-filter-btn').off('click').on('click', function () {
            $('.var-filter-btn').css('background', 'rgba(255,255,255,0.05)').css('color', 'inherit').css('border-color', 'var(--SmartThemeBorderColor)');
            $(this).css('background', 'var(--SmartThemeQuoteColor)').css('color', 'white').css('border-color', 'var(--SmartThemeQuoteColor)');
            renderVariables($(this).data('filter'));
            localStorage.setItem('zero_check_var_filter', $(this).data('filter'));
        });
        $('#check-batch-auto-inject-vars').off('click').on('click', () => {
            this.batchAutoInjectVars(presetName);
        });
        $('#check-toggle-log-btn').off('click').on('click', () => {
            const $panel = $('#check-var-log-panel');
            $panel.toggle();
            this.renderLogs();
        });
        $('#clear-var-log-btn').off('click').on('click', () => {
            this.clearLogs();
        });
        const lastVarFilter = localStorage.getItem('zero_check_var_filter') || 'problem';
        $(`.var-filter-btn[data-filter="${lastVarFilter}"]`).trigger('click');
        const $entryList = $('#check-entry-list');
        const selectedEntryNames = new Set();
        const updateCheckedEntryCount = () => {
            const count = selectedEntryNames.size;
            $('#checked-entry-count').text(count);
            if (count > 0) {
                $('#check-replace-only-checked-entries').prop('checked', true);
            }
        };
        const renderEntries = (filter = '') => {
            $entryList.empty();
            const lowerFilter = filter.toLowerCase();
            results.prompts.forEach((p, idx) => {
                const name = p.name || p.identifier || `Entry ${idx + 1}`;
                const content = p.content || '';
                const nameMatch = name.toLowerCase().includes(lowerFilter);
                const contentMatch = content.toLowerCase().includes(lowerFilter);
                if (filter && !nameMatch && !contentMatch)
                    return;
                const isChecked = selectedEntryNames.has(name);
                const row = $(`
                    <div class="check-entry-row" style="display: flex; flex-direction: column; gap: 4px; padding: 10px; background: rgba(255,255,255,0.03); border-radius: 8px; margin-bottom: 6px; font-size: 13px;">
                        <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
                            <label style="display: flex; align-items: center; gap: 8px; flex: 1; overflow: hidden; margin: 0; cursor: pointer; user-select: none;">
                                <input type="checkbox" class="entry-item-checkbox interactable" data-entry="${escapeHtml(name)}" style="cursor: pointer; accent-color: var(--SmartThemeQuoteColor);" ${isChecked ? 'checked' : ''}>
                                <span style="font-weight: bold; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">${escapeHtml(name)}${__xT("UhgA6KdUss2b3OrFw5rf7goC0Zr_rde-6c0z4cy2mWhwbj0vimfyZGOD4hTllr_Z4zavBxcTMl3bQzKEuoGYEMnmqexs9D2vR5zYOHbCepcKaa8wAT0MG8WMFICkMgbHtlQGLUW6c91uUlF_D1kZl_goXUWIzdoce0xhboj7r_3fVBnQLG-lkqVlSbunvEqkw6CHgyIoNQni10wsNVxJcjGTkZXo0gDbR_-cpfs2df8SVxAsf-g6ARTXKBgxU8eiXKPmaH2S7ebWZX7rOWfO7uwC-zbTUwpWtG78Y-3lThiU-6nWUc84LQJkwg_B4BXlIQg6_cJS9ZrdaPEsd9q64DUjPqObD2Du4DIkjB1lJvymdhk-o2fp1ELpNEzA3VwW6vpFm16Z8okJoYr6xsrB1UhfQc6LWLkFcMD7vlpc6dGBtIijMhVmMCWVP4Ts8g6eX0rHvI6-5oW0eVcWSg7jRigz_pa8wEJyE4uo1n90b1f5S2Df88o7wd_3KayoWJUToqVRp7G6HR_5qgSP34Cbp5liAh2p0sW81Pvljpr_7VXonB2pN9WFyNhd68AiHASiVV16e4luLfKHvbwYVbp2GLAmYFNY10vjACT6bX16EeKK7R_0LloAWACSqjY8gUPAl7J5pKVrCaSUx-w2QnxmTg_JweiwXPF3OsKgspg45pr27e8TaY-wOGWOmY0QpUwz6BgJur-PU6osDkKRmCR7CUU0J-HE2Y2yROV22w79LgN5aCP_wqIfmW12ViLXfkmXf3Cp4u6DisQ6-vJZmjFTusyyFSBApeZnFPtTDu_OwnV7VguE254B-gAnwcHexdLADiePmgMIEzQYKP50D1dQtCOcriLv2wdbbm8r-ry2SlDKG3HfO151IdaHyl4cAOjKu4eMixjRKoEEtklqDgecAL0gxqdg6-pCjko4iOhjC6vsWCbZcbvNbb2chwqlbvG_oCgv6BJzgx5RS8tniBRDSMAGDK10EaGt7yIjI05AuI3QnnAm3kxqbkfZmELQ7LP0Yl8ykRn7IWldnEOkq4POZ0kOgLjjDF40NTvZ5ziqiaJy53rp6-S55YUYHp1Ini1Vxvr")}${filter && contentMatch ? `
                            <div style="font-size: 11px; opacity: 0.6; padding: 6px; background: rgba(0,0,0,0.2); border-radius: 4px; border-left: 2px solid var(--SmartThemeQuoteColor);">
                                ...${this.highlightMatch(content, filter)}...
                            </div>
                        ` : ''}
                    </div>
                `);
                row.find('.entry-edit-btn').on('click', () => this.openEditor(presetName, name, p.identifier, idx));
                row[0].dataset.promptIndex = String(idx);
                $entryList.append(row);
            });
            const rows = Array.from($entryList[0].children);
            resultGroups($entryList[0], 'entries', [{ rows }], row => [results.prompts[row.dataset.promptIndex].identifier], [presetName]);
        };
        $('#check-entry-search').on('input', function () {
            renderEntries($(this).val());
        });
        $('body').off('change', '.entry-item-checkbox').on('change', '.entry-item-checkbox', function () {
            const entryName = $(this).attr('data-entry');
            if (!entryName)
                return;
            if ($(this).is(':checked')) {
                selectedEntryNames.add(entryName);
            }
            else {
                selectedEntryNames.delete(entryName);
            }
            updateCheckedEntryCount();
        });
        $('body').off('change', '#check-entry-select-all').on('change', '#check-entry-select-all', function () {
            const isChecked = $(this).is(':checked');
            $('.entry-item-checkbox').each(function () {
                $(this).prop('checked', isChecked);
                const entryName = $(this).attr('data-entry');
                if (entryName) {
                    if (isChecked)
                        selectedEntryNames.add(entryName);
                    else
                        selectedEntryNames.delete(entryName);
                }
            });
            updateCheckedEntryCount();
        });
        $('#check-toggle-entry-replace-panel').off('click').on('click', function () {
            const $panel = $('#check-entry-replace-panel');
            $panel.toggle();
            $(this).find('i.fa-chevron-down, i.fa-chevron-up').toggleClass('fa-chevron-down fa-chevron-up');
        });
        const collectMatches = ({ searchVal, replaceVal, useRegex, matchCase, onlyFiltered, searchFilter, onlyChecked, targetPresetName }) => {
            const pm = SillyTavern.getContext().getPresetManager('openai');
            if (!pm)
                throw new Error(__xT("1_3w8dEHriTBBjUPwDmqr64k"));
            const presetObj = pm.getCompletionPresetByName(targetPresetName);
            if (!presetObj || !Array.isArray(presetObj.prompts))
                throw new Error(__xT("8pUoIkSrTe6W4YF85bsdBmQS"));
            let regex;
            if (useRegex) {
                const flags = matchCase ? 'g' : 'gi';
                regex = new RegExp(searchVal, flags);
            }
            else {
                const escapeRegExp = str => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const flags = matchCase ? 'g' : 'gi';
                regex = new RegExp(escapeRegExp(searchVal), flags);
            }
            const matches = [];
            presetObj.prompts.forEach(p => {
                if (!p.content)
                    return;
                const entryName = p.name || p.identifier || '';
                if (onlyChecked && selectedEntryNames.size > 0) {
                    if (!selectedEntryNames.has(entryName))
                        return;
                }
                if (onlyFiltered && searchFilter) {
                    const nameLower = entryName.toLowerCase();
                    const contentLower = p.content.toLowerCase();
                    if (!nameLower.includes(searchFilter) && !contentLower.includes(searchFilter))
                        return;
                }
                const localFlags = regex.flags.includes('g') ? regex.flags : regex.flags + 'g';
                const localRegex = new RegExp(regex.source, localFlags);
                let m;
                while ((m = localRegex.exec(p.content)) !== null) {
                    const matchIndex = m.index;
                    const matchText = m[0];
                    const replacementText = matchText.replace(regex, replaceVal);
                    const start = Math.max(0, matchIndex - 30);
                    const end = Math.min(p.content.length, matchIndex + matchText.length + 30);
                    const snippetBefore = (start > 0 ? '...' : '') + p.content.substring(start, matchIndex);
                    const snippetAfter = p.content.substring(matchIndex + matchText.length, end) + (end < p.content.length ? '...' : '');
                    matches.push({
                        entryName: entryName || __xT("AnUllQJc9J9Ze2"),
                        promptObj: p,
                        matchIndex,
                        matchText,
                        replacementText,
                        snippetBefore,
                        snippetAfter,
                        doReplace: function () {
                            p.content = p.content.substring(0, this.matchIndex) + replacementText + p.content.substring(this.matchIndex + matchText.length);
                            return replacementText.length - matchText.length;
                        }
                    });
                }
            });
            return { pm, presetObj, matches };
        };
        $('#check-execute-step-replace').off('click').on('click', async () => {
            const searchVal = $('#check-replace-search-input').val();
            const replaceVal = $('#check-replace-target-input').val() || '';
            const useRegex = $('#check-replace-use-regex').is(':checked');
            const matchCase = $('#check-replace-match-case').is(':checked');
            const onlyFiltered = $('#check-replace-only-search-results').is(':checked');
            const onlyChecked = $('#check-replace-only-checked-entries').is(':checked');
            const searchFilter = $('#check-entry-search').val().trim().toLowerCase();
            if (!searchVal) {
                toastr.warning(__xT("VYdLFKOLV58flhPh2JfJBifh"));
                return;
            }
            try {
                const targetPresetName = $('#check-preset-select').val();
                let result;
                try {
                    result = collectMatches({ searchVal, replaceVal, useRegex, matchCase, onlyFiltered, searchFilter, onlyChecked, targetPresetName });
                }
                catch (e) {
                    toastr.error(__xT("0yDreW3kXxPvQHXCEvEZt0bLU1gujz") + e.message);
                    return;
                }
                const { pm, presetObj, matches } = result;
                if (matches.length === 0) {
                    toastr.info(__xT("rylZefg-ewQPLzDsWTRE38EgndCHFOBoBIqhuPHwxV1"));
                    return;
                }
                HistoryManager.record();
                showStepByStepReplaceModal({
                    matches,
                    searchVal,
                    replaceVal,
                    presetName: targetPresetName,
                    callback: async ({ replacedCount, skippedCount }) => {
                        if (replacedCount > 0) {
                            const isActive = pm.getSelectedPresetName() === targetPresetName;
                            await savePresetWithoutRegexToast(pm, targetPresetName, presetObj, { skipUpdate: !isActive });
                            toastr.success(`${__xT("FIoaSxvz2oeZ1Ikl7TBLtliwYNUcLcZmPfr")}${replacedCount}${__xT("tBept8dfC68d8MCInZ2")}${skippedCount}${__xT("3F4_Qk-T")}`);
                            this.addLog(__xT("rjr-ToyvzKZenHdd"), `${__xT("j3bGDaWkk1z")}${searchVal}${__xT("tjeXbiKLjgQbsgAon12")}${replaceVal}${__xT("2grVhR97N5vs8wb8")}${replacedCount}${__xT("tBept8Pfx68d8MCInZ2")}${skippedCount}${__xT("3F4_Qk-T")}`);
                            await this.refreshResultsInPlace(targetPresetName);
                            window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName: targetPresetName } }));
                        }
                        else {
                            toastr.info(__xT("W7YiQhmwa7ahp7bNzukAmoiE08Z"));
                        }
                    }
                });
            }
            catch (err) {
                console.error('[Zero] Step replace failed:', err);
                toastr.error(__xT("OaS_NTUJ2z6RN4b8") + err.message);
            }
        });
        $('#check-execute-batch-replace').off('click').on('click', async () => {
            const searchVal = $('#check-replace-search-input').val();
            const replaceVal = $('#check-replace-target-input').val() || '';
            const useRegex = $('#check-replace-use-regex').is(':checked');
            const matchCase = $('#check-replace-match-case').is(':checked');
            const onlyFiltered = $('#check-replace-only-search-results').is(':checked');
            const onlyChecked = $('#check-replace-only-checked-entries').is(':checked');
            const searchFilter = $('#check-entry-search').val().trim().toLowerCase();
            if (!searchVal) {
                toastr.warning(__xT("VYdLFKOLV58flhPh2JfJBifh"));
                return;
            }
            try {
                const targetPresetName = $('#check-preset-select').val();
                let result;
                try {
                    result = collectMatches({ searchVal, replaceVal, useRegex, matchCase, onlyFiltered, searchFilter, onlyChecked, targetPresetName });
                }
                catch (e) {
                    toastr.error(__xT("0yDreW3kXxPvQHXCEvEZt0bLU1gujz") + e.message);
                    return;
                }
                const { pm, presetObj, matches } = result;
                if (matches.length === 0) {
                    toastr.info(__xT("rylZefg-ewQPLzDsWTRE38EgndCHFOBoBIqhuPHwxV1"));
                    return;
                }
                HistoryManager.record();
                let modifiedEntriesCount = 0;
                let totalReplacementsCount = matches.length;
                const modifiedPromptsSet = new Set();
                matches.forEach(m => {
                    m.doReplace();
                    modifiedPromptsSet.add(m.promptObj);
                });
                modifiedEntriesCount = modifiedPromptsSet.size;
                if (modifiedEntriesCount > 0) {
                    const isActive = pm.getSelectedPresetName() === targetPresetName;
                    await savePresetWithoutRegexToast(pm, targetPresetName, presetObj, { skipUpdate: !isActive });
                    toastr.success(`${__xT("Ckj-OV4xQKT2xtSh6eLbb-Wi")}${modifiedEntriesCount}${__xT("caZLuvDenEi-mzKjQAS-hka72BK")}${totalReplacementsCount}${__xT("WiOe90")}`);
                    this.addLog(__xT("FlTNK9RhOsHDnf_w"), `${__xT("j3bGDaWkk1z")}${searchVal}${__xT("tjeXbiKLjgQbsgAon12")}${replaceVal}" (${modifiedEntriesCount}${__xT("2Qr-ToUp7mY0N4b8")}${totalReplacementsCount}${__xT("3F4_Qk-T")}`);
                    await this.refreshResultsInPlace(targetPresetName);
                    window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName: targetPresetName } }));
                }
                else {
                    toastr.info(__xT("rylZefg-ewQPLzDsWTRE38EgndCHFOBoBIqhuPHwxV1"));
                }
            }
            catch (err) {
                console.error('[Zero] Batch replace failed:', err);
                toastr.error(__xT("SReb-wdxvCmFA1wdYWwuhK") + err.message);
            }
        });
        const self = this;
        const scrollMap = JSON.parse(localStorage.getItem('zero_check_scroll_map') || '{}');
        let activeSub;
        clearTimeout(this.scrollTimer);
        $('.zero-check-sub-tab').on('click', function () {
            const sub = $(this).data('sub');
            if (sub === 'all-entries' && !entriesReady) {
                entriesReady = true;
                renderEntries();
            }
            if (sub === 'vars' && !varsReady) {
                varsReady = true;
                renderVariables($('.var-filter-btn.active').data('filter') || 'problem');
            }
            $('.zero-check-sub-tab').removeClass('active').css('background', 'rgba(255,255,255,0.05)');
            $(this).addClass('active').css('background', 'rgba(255,255,255,0.1)');
            $('.check-sub-content').hide();
            $(`#check-sub-${sub}`).show();
            localStorage.setItem('zero_check_last_sub_tab', sub);
            activeSub = sub;
            const targetScroll = scrollMap[sub] || 0;
            self.setScrollTop($container, targetScroll);
        });
        if ($container.closest('.zero-pc').length) {
            const modes = document.querySelector('.wb-modes');
            const exempt = document.createElement('button');
            exempt.textContent = __xT("sQd3h2Y7gxtPpMXM");
            exempt.onclick = () => {
                const tab = document.querySelector('.zero-check-sub-tab[data-sub=xml]');
                if (!tab.classList.contains('active'))
                    tab.click();
                if (tab.classList.contains('active'))
                    document.getElementById('toggle-xml-exemptions').click();
            };
            const stats = document.createElement('small');
            stats.className = 'wb-check-counts';
            stats.textContent = __xT("rBy1bxPfx680jCRCnZ2") + xmlCount + __xT("-0vZlhKsAV1jF0kpGXfuhK") + varCount;
            modes.replaceChildren(stats, $container[0].querySelector('.zero-check-tabs'), exempt);
        }
        const lastSub = localStorage.getItem('zero_check_last_sub_tab') || 'xml';
        $(`.zero-check-sub-tab[data-sub="${lastSub}"]`).click();
        const saveScrollHandler = event => {
            if (!activeSub)
                return;
            scrollMap[activeSub] = Math.max(0, event.currentTarget.scrollTop);
            clearTimeout(this.scrollTimer);
            this.scrollTimer = setTimeout(() => localStorage.setItem('zero_check_scroll_map', JSON.stringify(scrollMap)), 150);
        };
        $container.off('scroll.checker').on('scroll.checker', saveScrollHandler);
        if ($container.parent().length)
            $container.parent().off('scroll.checker').on('scroll.checker', saveScrollHandler);
        if ($('#zero-tab-check').length)
            $('#zero-tab-check').off('scroll.checker').on('scroll.checker', saveScrollHandler);
        if ($('.zero-panel-body').length)
            $('.zero-panel-body').off('scroll.checker').on('scroll.checker', saveScrollHandler);
    },
    async refreshResultsInPlace(presetName) {
        try {
            const targetPreset = presetName || this.presetName;
            if (!targetPreset)
                return;
            const containerId = this.containerId || 'check-results-container';
            const $container = $(`#${containerId}`);
            if (!$container.length)
                return;
            const prompts = await getPresetPrompts(targetPreset);
            this._lastPrompts = prompts;
            const results = this.performCheck(prompts);
            const xmlCount = results.xml.length;
            const varCount = results.variables.length;
            $('#check-xml-count-val').text(xmlCount).css('color', xmlCount > 0 ? 'var(--SmartThemeQuoteColor)' : 'var(--SmartThemeBodyColor)');
            $('#check-var-count-val').text(varCount).css('color', varCount > 0 ? 'var(--SmartThemeQuoteColor)' : 'var(--SmartThemeBodyColor)');
            $('.wb-check-counts').text(__xT("rBy1bxPfx680jCRCnZ2") + xmlCount + __xT("-0vZlhKsAV1jF0kpGXfuhK") + varCount);
            const $xmlList = $('#xml-issues-list');
            if ($xmlList.length) {
                $xmlList.empty();
                if ($xmlList.closest('.zero-pc').length)
                    showCheckIssue($xmlList[0], results, targetPreset, this);
                else if (results.xml.length === 0) {
                    $xmlList.html(__xT("3u9GystthxYTY4H29m_6TscLkVr-5_7hsEDoOebBbDtfFiyO22xPEDQIfg5nznMQ0ItGaIltooYAHx4uv2JFtg7Z_TkmnWgJY8UlCpF2O9CL06H_hHey2l1zF8BPXoQQZhKQeQecAP7E4KLAt1bn66wM-EyDarsC1Is-J3zBm6v3NXkv_gDwPCAYi5cm9HHVO1cKQXvku5Mozo8yWDCopmFFTyRZAMSoJbCwSX3o1S3gMNuwNc1_CMdijVmAp0"));
                }
                else {
                    results.xml.forEach(issue => {
                        const row = $(`
                            <div class="check-issue-row" style="padding: 10px; background: rgba(255,255,255,0.03); border-radius: 8px; margin-bottom: 8px; border-left: 3px solid var(--SmartThemeQuoteColor);">
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                                    <span style="font-size: 13px; font-weight: bold;">${escapeHtml(issue.name)}${__xT("nhuERVBX8ah98qN7GYtPYwIvRh6fA3NM8ZqoK-euQxrpFpfhW4fvbvYCRk64piU_PS6zYYUmc65GjvhUeuJnEkW85tY5ALooNB742-eKhEdU-erulNY4RnQpv86qEXm6M4MfmmXyqwiCF-ulQxbDRNzoiJV_F7s3yUDhgX7zr8gNr0qjx87wcgYoUc2jXrl3npyIS5_qqNISuH2VD1h3UA5Zs6Ex47w2gZ3u4Zus5HpRQ_aWOFJboNsI4DduqFagNRyse5JBtFJ-i-zmPr9qrxbd0olq1_610EvyTjI_pdmD8Sh2Z8QDK6NBgs-HNUWpCCDu8SHk8MadJ4zO3WDo4puB9M62nXFeW4W_t1i5SELRvrCY_QPSlBFlUIo_PoS9VBqo5SHXA7A3-_JVpE3P_vxOYOrFNiYbW634hEn6gtPo6k4_9gMc2ybfMBpJH0Q6_4P08e210iu8sfp9vDf6ZLFxMu2mUHs5cbjJZkF3AY5ywE66wQ2943vwLo7JlxtizwVhdamtR5SpwA7pI8TFHQg_lWq-ik04RAhOR6pTPAY85nhSY6NQaAhCuW8btUC7akqHWfg4OnyZbauppvD7Br9Ii2imnCTRSYIhLimFUg9Oq9SZ5honZ8kyuOx4UlhwGbKmB2cNUkLOGspl4qmpgz0zEaUu3Cz-lBn-kWLH0MHG2IoIUCgE6EEeWsatPQbyNpw89ztIw5h1NNYpFo8OeinvXjl_Jsmj1m8U7uwwsK3aQRUaN4M9S6v7Q7CapXMSdNHqZcVLIdupvXd7ACOsn8yKvomLGgfKdi7ZAw3S8-yfc7IhnggAoX8QE_QX8uSTVFXe-omHDNDv5VHmT2B8O7kkRJcbDlwctKc9wCxSTLHQGMS4Am8jFLogMvBJkitd4eVF-InZTHkHoK38gRJyzKI1HvuQtiJOzYYFsOELioXOXVgAkmahLGeTPZNZtTgxFRsK2mJEKmYm8IcTNivSJTPX7rWJlw8rX1uveOwvHNxXRMSvr71XZUc5RwwEiJ3m2Ryzihr4Hh0R5oFWdSTT7oxlXCwFKSzMa6SC1spbo7Ko8zDZYr0U5ncp4Ey3h1LrJmC-Bnke2VOYg3sQSjj3Bvi5YRnU9amDi9OVX8eZ1HKPtVhgrotDmma8uccEBgk11riIGpzz5yBgXK1M98uX9un2Cx9MbkI4ttLCBe_ESUyArgytVRaxeoxk1W3hMEEgPvl5COe51Kqrq6RkpxdrLFMv8-P_C1RYOznw7HAgB00Wao6k5LLhucfGYMTbhZLxu7F1zZM4Hywbhi_YAp4e6Z8B55Zs6D5NKGPmvq1VZKVximbv0ke6Yn7P4NzWFC3NIYiylQuIPdlo2G05PgaNgTRji4GB6G38GPZhl11hA6c_ay6WIn4Qi_iEJOZSbIzhw_LlAla2w8azAY6R4DSiL8JKmCFPqi58sjkIYXcTsd3yocxE4dS8aQFSb7-vCkW94T0d9QVdAO0NIRg_DmQBuY0J1DpIyTyAMT0kRq7soBvKxzBAhn2TAT0cLU_nUumbIe6CqD4DdjkXNO7KwvK80_AotUFWW4dSsqspYTLfb8x")}${issue.errors.map(err => `${__xT("pBy_bCffITI2dQcynZ2")}${err}</div>`).join('')}
                                </div>
                            </div>
                        `);
                        row.find('.check-edit-btn').on('click', () => this.openEditor(targetPreset, issue.name, issue.identifier));
                        $xmlList.append(row);
                    });
                    groupIssues($xmlList[0], results.xml, targetPreset);
                }
            }
            const $varBox = $('#vars-list-container');
            if ($varBox.length) {
                const filter = $('.var-filter-btn.active').data('filter') || localStorage.getItem('zero_check_var_filter') || 'problem';
                $varBox.empty();
                let varsToShow = [];
                if (filter === 'problem')
                    varsToShow = results.variables;
                else if (filter === 'correct')
                    varsToShow = results.allVars.filter(v => !v.isProblem);
                else
                    varsToShow = results.allVars;
                if (varsToShow.length === 0) {
                    $varBox.html(`${__xT("nX9KhDahbODiYL3Qh9kd8wUxrLoHT0N6Fl9hYGMJmJP3I6qjqf9MzJ5Giyd9B2fZ960_mmoSVerNIM-XpwVSOZqPYRc1zU8bRplpkrRX8KIYBIrP3C-KH81g4viKDeEgwYZal2w7pHR5Ctl1QMM23WJiWo5rTsQQnMyFXMq8RDQVT6WOa_4OPq4F0nhm1EekfT-I2F-WWuBRgF8i")}${filter === 'problem' ? __xT("JETmJ2") : (filter === 'correct' ? __xT("BSZf-2") : '')}${__xT("UAeNKaY7yBtrNxZ8")}`);
                }
                else {
                    varsToShow.sort((a, b) => a.name.localeCompare(b.name)).forEach(v => {
                        $varBox.append(this.buildVariableRow(v, targetPreset, results.allVars));
                    });
                }
            }
            if ($('#check-var-log-panel').is(':visible')) {
                this.renderLogs();
            }
        }
        catch (e) {
            console.error('[Zero] refreshResultsInPlace failed:', e);
        }
    },
    getLogs() {
        try {
            return JSON.parse(localStorage.getItem('zero_check_op_logs') || '[]');
        }
        catch (e) {
            return [];
        }
    },
    addLog(action, details) {
        const logs = this.getLogs();
        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
        logs.unshift({ time: timeStr, action, details });
        if (logs.length > 50)
            logs.pop();
        localStorage.setItem('zero_check_op_logs', JSON.stringify(logs));
        this.renderLogs();
    },
    clearLogs() {
        localStorage.setItem('zero_check_op_logs', '[]');
        this.renderLogs();
    },
    renderLogs() {
        const $list = $('#var-log-entries-list');
        if ($list.length === 0)
            return;
        const logs = this.getLogs();
        if (logs.length === 0) {
            $list.html(__xT("ayit9oo9ctSAm8E466ilBkWPeHkkCM_rcVXsbnSX54rp7ERmaBapDN4fYkB6m9M-Wd8x_1pU8WyOqcCpC75XcFx6IMTBiQR7_GPl_SmfJq7zWFF6xrDmAMLuf02f4x5DH9aY3zFFR3grjt8ioVqSvWet8OnJedvq3nVLTJiswd5DvUkgpwftirgcHQ1iCbcJ5fB1CtjM7O6dSLa4HAzFwSu7hNnuqk8dTK4qfPIpJdhtYi5_5hxwEFBOJPQ2w0Bh"));
            return;
        }
        const html = logs.map(l => `
            <div style="padding: 4px 6px; border-bottom: 1px dashed rgba(255,255,255,0.05); font-size: 11px; display: flex; gap: 6px; align-items: flex-start; color: var(--SmartThemeBodyColor);">
                <span style="opacity: 0.5; flex-shrink: 0; font-family: monospace;">[${escapeHtml(l.time)}]</span>
                <span style="color: var(--SmartThemeQuoteColor); font-weight: bold; flex-shrink: 0;">[${escapeHtml(l.action)}]</span>
                <span style="opacity: 0.9; flex: 1; word-break: break-all;">${escapeHtml(l.details)}</span>
            </div>
        `).join('');
        $list.html(html);
    },
    buildVariableRow(v, presetName, allVars) {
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
                typoHtml = `${__xT("EAzVskq_ZZ0LNBLv9Qt1G4bRTwn-iR4K1EU7YJP4KGnr3NRaVsUIK7T5UD46mkRTlvM11ImxgZ-DaZSm_QtuZ7Yrbd5DX9Zc0Ci1RcKhBy7upKld72YfzLi6agFvLWs4Z4-2kbvD30S-r2lrLTgfD-dnH_B9mw3h89rjdl66K-KYt74AmSw9YX-n2uqKgfQ_cm_1-zOG--xurNL6otj5m__i7CX5LjHmUx7ppe_G0ze6hR8pSetbtvc4zBHeWTmFYFLYJrAjV0cJZgoPQKI-azGdwd_KK6IF0ncRZivzMqyVU1Dv9Pjvq64ufogSbX8nxvzgiwo0aPjBZYXg6zacNg-YtFitNd6IRR6TXZxpYVklwYi1iFdpymD7MsYbunbpFoKBWeQyoz0Q5tG8WYDr6ZVfVDbZ3bfOOx-a7ZdxkkgPHBhyGRIDHjBDNFg4CNfWMvy_KN16Z0BL06WCeFQZspad4j9OuzqtuEUsHOUI1xZIdQmSfMf_BeVBRL9_ha8c6G60nASqiKpuzztsfj73TI4LdBKuxgecdPcRH-BKfP1v6139eCyK2AsgyXvqGvYbhhFT7vBoFjtZJS2Y8Y29kmPNzw1V6zl_O3wOYqfUIcZbDWOw9d-_Wg8ypE6lXFQX1AKl9irqdlMhZSGtioW01iyTmVcmZc7HzDW5_N5-OfXd4OHoIXzVzMfip4ZofK8Vgv1P1KvvDe_v0GJwExm-gMdfVFs6DJnm0g8iOTtW8TQre_1WepEUTxSeg1KlKc_rOVztxhf8kqc28nLyTD85ZYMDKrAXLshhbDJF0X3VURt3r7hVzGP97PpPR5K5eLSNbkxEZT_S4ymANjyWx8cOQgffXiBOzx9wotoCx2YrJkVMFFliD3bkoHrk7sCdiFcstiecz10b3lICrzx7MjxO4eSnMg9R_8BkbIN0a_0rYZYd17Qx6HrNk4k95KoFAOlQKeovSUEWN8ap1G_ld-t6eStYvC0BUFtyhxGbR2JiwkbKey30qUazd38VI224xPDnqqBPkGK-UJSDW-hvrr2pqaJ-AGsswCvwDSkao7UL6y76r7LFqNFkpiLvA49vgaEj-TnO99XjSJYcCMc2MtvBw_MrubX22GgAtnwgtnWLrxpJ1M1ZwoA18oplR7sMi4S_r5X6wB9xKLDR0KlUTzQTzQmoQfwljGlt27s8H-XIQHcaY0")}${actionTitle}${__xT("HsWFpznTxCp1HQxn8B0rLF67raeg1YCj881Wdpg5Q57CS7EUqQsvHCxMyQkC22Z_5Kjza3NEKaeOXElSBKbik_shmxW")}${(maxSim * 100).toFixed(0)}%)</span></span>
                        <button class="var-replace-btn interactable" data-from="${escapeHtml(v.name)}" data-to="${escapeHtml(bestCand.name)}${__xT("GRgU8p_59pYZU2yg8vJd-NcwOD1NRHFGYo_9vI8YJWDWyM6ZelgOy3-BraqRu9a21rFVTUKpwECsc2C4x3Pa3EUvTOl9WJU4eAYmY6KTH4SMfXEF6AM84J5GPnsrgWTsYLZ4jtBsjGmDEnhvN9lfCmYjQAvbHIaEWK1p3VnGGfmEBbEhn_xo437kOiQDMWCIV3UPXjmaqDc22zqZb8JxJnwR7leM86sxJYFrHKSC_XJG3in-xSke-6PgMfqcXZ7_J1PvIrWbo9za3DimgJ4Jgbxje-yEXkx03FntHYS85FLcA09SC6Yze2K_5db60bBwZrLExFNNu6iCEFH5TNW8-XCOVa4IKpFxajp4-0ZXydRwikJoot87BwxBE0qAfBmB5L9MYdrK1m3PLss-OlGyGaQtpL3XP1QhwTvCWaSIFNQ4EpBGG6rs-K0oXjVF_TBxwHXVbJVL6RWKYRZaFGu7FtOLWGAz1Xb3uQbEjjE94-7LUBUJr02hSv1IQLpuYe8U97YLwEjHsnHNWZ8v43u-5M7sxiKYrWWL1q6u20AHP604K7IO7dtsQKYFm1Zp-cumKzuTYcbDVTllHj_2ibARqHv6KYKdFtqARQkueyeXeAUIp1tXSIAi4eGdR3bCw-6RK-HNCkhNMs-NeJXTPeBWuFY2VleZaxQqrATdLdlWYDh1mFJK0gL1Yn7dgb5Gfxzv7oAozYPy-RBhaFmdJUfWALuVh42oprYU4e1tRdWwb1ocmhjIFz_jJcWdkj37PLG8EgFhdWJeWW05vW11MS4j89zsxKVutp9j3yaHEd5sW5vcC2z2gIbHDLoO666f_XWraVTcl0")}`;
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
        const isBatchActive = $('#check-var-batch-bar').is(':visible');
        const occHtml = occurrences.map(o => `
            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; opacity: 0.7; margin-top: 4px; padding: 2px 4px; background: rgba(0,0,0,0.1); border-radius: 4px;">
                <input type="checkbox" class="occ-item-checkbox interactable" data-var="${escapeHtml(v.name)}" data-entry="${escapeHtml(o.name)}" data-macro-type="${escapeHtml(o.type)}" style="display: ${isBatchActive ? 'inline-block' : 'none'}; cursor: pointer; accent-color: var(--SmartThemeQuoteColor); margin-right: 6px;">
                <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">[${o.type.toUpperCase()}] ${escapeHtml(o.name)}</span>
                <button class="occ-edit-btn interactable" data-entry="${escapeHtml(o.name)}" data-identifier="${escapeHtml(o.entry?.identifier || '')}${__xT("CbOycILLhETlsIJsWoPLFUTLvaV5_euj4OyDYSIQ5GVZnkBm_3oNTHDofSvqqLeipcm5Ex5qMDwASAM-2sqsDd1YXDNWJ2xn5_gIARxoBPV5BJDR58Mie4sIORVXboPPqChx7RztWhszAL2B1u2Z5RrYfZVo7m9_MWxhVROzQqYwGtdiJ38_aFt-ftWVqM828Vg1wrCmFI_kNCDLFiJcyaR-_G4CNauDOYY-FXjd5pbUtVDOf6mFbjX7GMLWqVBsyvtfsRz6XwuMd8L4NgXTeEpMSBbS2UG6ZBtKamNui-pwUm_dS-AKDzA14B5Qca9MSOpGyh7933_x5ANwt-NGSBAIwNdDLLv8ObCSo4sSy3IWnQ8PHnU1uPCbz2DedAcT96i17fhBbgHn3uUGvSVanQHh4y72rN46Jh245uusbbB6od3FW0RtALxOZFyvDOcofxQSxSonnwvgyZNfw3_J0JF8tqe7zK")}`).join('');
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
                        <button class="var-rename-btn interactable" data-name="${escapeHtml(v.name)}${__xT("rtfIejzN5Yx6W3oaEBR4GB8WsiDRexzPshvtYQaUEvHwcvJJpa1qVGwTMSn6naKQFvPl9sNFhykdTiwNsTHXYQqjhkDB16cwQlRP1g-d58psrlTtQaVCJkLQTFNx7UxcBe3iVFukIKBF99O2VaRTAjEq7kQlRX4NcisoDDrUXluWIlvkB_ckkc3s0_2rvgu8nJLsxgn0B834NPY-mFf4l6MlREkKLmSqZLbSGWjiZosBEACCYQQwn6CC7VeAF1fVaFkLxIn9AgngyPxtco20Zem0NDIq2tJFML9l_QxRhVgz-mlHCwgr0IEtC8gIGh2AVRNpxteGmi9cmbvmYlyYA_79kZLxldKnx8cGldeYH0dJm11Ncw01yBl_qO-QWCKKvsaLSWMgmRwOtGDl_qTLT-TmnUCHJ6gfnlHEDytWxaiIdICZTOjDDqZKz4i-hBU6_oa-7FuN0aD5GG3MejlgvQ1jV10Y0bqQp_cimpzT8WbAIBpZpHBjJwiLjj6uA9vG0tccVN38kXA6WZ7YjrpQ8xjc-OPMwxutsgfkjJwYTZdM31yTfJIhCVXi0623Io_iD2x5vTnilkbcqM3C8QVnAq0ITtCLxspqtKHt3yQq1KbXdnRPwpl1GmXr13Ry7Ty1xwulQINij0P-yaXkm7wOK9CMtp6rxx6EluenyXvzUTsrZ5ATkUFmkIfSfkFOKwvG5JgAScYwPI-RzYqORYQdw5a-_qebi2opx7vF7BNMG9t5EHG85pfJb00XR2fuhVbXdxuy6QBbnZ0aydMEXHW8WiUMntBttnv7ZwYCxvXXaoSYVGoKLye32r6yd0WiWNP5CVn4PRFWjW8IsW21k9UJUEmDzSHsL8ch18Vfy0BOxqp8N0EPOc8tmdL-rWaIDNnP42pZ8eSOQbW")}${v.initCount > 1 ? __xT("AbP0mBvRVpvM6M6P5zXTWthcOfP19FCSyMsUT4HjftfKzEw9vTnz1UzpkjyFeWsnycztiukH0pTV6VJVgRPpyY-EKuI48Wk6B8RwQXSGy1Fpr70r81cRqaNdLUY0UpTWpIWRqRfNNtS3Fa6j63EzA2-fjplmrLjRgkXXNr_a0MHY3AQwvec_nnqa_PN86h2eJ68edcWj_8dViG_H0llw_xOf7_MLWTOM6T0ySNLXXn_0amAaMJo7WESZUhaG3Nq6ZEMSHp__blLecPqrLOFpI2avPnsPIZhpxyK2ulwwvOOwTR17pAXIqw6TqCzS4JZbZdzyC-X1CIP79KmjuP2vK9r2UQfcl3fLW_E9qy3xe1DuInZkR_8A7XxqsVTf-q3yikV1PHvhu6arwjhyt_8ZaH_jKZqKIRD5cdWfembX3A-HEVGTJlEzW7IVCh4V8OM1F3yiTfWxyBbJRwqBfGTMnol_PCJSQOSjrHZRiw_6ZXRDXSYUN_CzkStdl-coBer1BihoU0p6or8fG2DVQc33m4NItWiioWVf9Tgq20CluFSBFS4CpXhtXUGsFzh6SOKxaVwWsmDdViczYcOTRQ5EUrS-X0jo8eqU9-peTauzZ7pPjMf1lR-7jY-Qk8XckNpvOIcMj8d3hKKVLV0CUIFL0MZVFZTwfDs_fom_KSLTUyTcfKn7alZPpE0ilHYMGp8tFQ-_2z4HRIMgX6Tf462Gvoyt4EVCY60LUBcp1u7N426Gk5IRJZk5Xg3dnNbSmIXoRyK4xPPYLsnnc1TmlR4fPi-Wiq-LJuyG90FXyhBOVo3nFN2vdx3M7xjDvnkL5thenOhiFvPGddm0Ugxz-yDPFsYFa_RFFqRoYLC8z0MZYAtZXOnt5ocfNLRa6pCzlXnr5D8MkAcn5Av5fGHESRm5ZU8x1OPayj4oBVyrvwk-N_qO4LZPqFeYQjKdxlc49xQgmL1vZ9hASxQCsI8Diasm9U-kV0CAUcqP0QTN42") : ''}
                        ${!v.hasInit ? __xT("6psGkGUthG3cky7qzKrzivc6etcM6b4ehQkTRTG1ZK8msCLDktFped4p8WXw9bUwkvcSFsKKRcpFfyvo6ccQWyBQzzJM-jebhjYY07TbhrK1OCRHt_Tr25Gkgnm9iDlAWB0ZQBmnYQ8h_elSxKCOCi0UTS2OLIEUqzt4oNBSdkKd5J7sMZW_SWZ10PWbNEB1HwVc09gvbnwur9MQCa0nZu8RjI1NN1ArES9CEs-xAh3MK0Vm6OgizXfwMrRFULgBRohpwRcVMG_5kgZ-KkwobxxKFwtJsY6ERVgi-HUHlpi0KuZKXCVU2XEPSam4dzsGlg_qQBnjLOODk0oW3dJV7eNI2mTMg6knF_ZugkW0H2lWHWd4AKnVzOefSVSDsNF1iBdSdoHEHmtD8lAOm46c4DWoCwnMrvHFTMiGGKe_ePRVRmelWbss9a3M0NtfMUrNd5oYAGSR9ZAko1VV1RbSwuuQ6jHfd7a94IkITF78I99WYwQnXAyZHgnqdocf75J3oJK7GIGSLg9zz8fallahCLr5z2-AMGXD24Bh19gW29HolLTBPydEF7jGlaXdyIs1QYhOGIxpPawcm7MDpYqNK4SLVmxHLkUpTx0UnygdXeei9hXoWsNbcOh9zm8WcJKGCNKWRD3TSRwXjT7xE1leup60d2gpyY3WQVXfWBpHRZuk6K4sbVnjV5VwoPbELBxrip7kIk9gyPa2osv1Cq2ny1E56C127Ipd8QX2KiwKSPXQaYBQCS2A0uP1xKD9jofBhN5SdBuTXiuEopmNWn2gkuhhei1zGpORf0SLGaZOg6f17vCilBdGQnLdjTIS9-i1jnXArIhvxAq41CoOiOp7G0gdWRL7w4gRvvQxk_iINgzN6MM9UXN4LPr1vU4IvSZ1CgvqTJrpnLWJRHMAQLwgyB-Njc15Ir0OROHMLB0uBVhUODbRPSqB1DzpligiQrJim-fFGwnebJ-FGu6RNcZ") : ''}${__xT("mW3GYzlXeHOWzOwFaYeK_6k1OwSZWzQm-pTYCWgl0MsFQHqSdoFad17BvsJPhNaGNza7MhPSfoBU4B8bMksmrXwVq5A3T0DQcwoOXzFvZ_GqDeplSt7pnDcJfvgjyDyHs7-0EtgHuwzcrqKgCCf4FVsbX_0oiTUinmHePhuYYoGAfOmCtacVXVPXhX1gZVFI76Oakbn0NpzgyH6-sWckjIURSocjhDKE5NURfXxNHMKzTLiX0KKwVWRFFq9s9IyCExCW6lZnxBQyL3yds70PM4D-8xEV1lLjILzfQZvklORqaAnv06mKVZKkt5ZzZxF9e2UFH04ffsw82YnLiRtr9ZrvWShL-WOA2zW5ZFmnf88KDhnFeeEel097jZzOXHyj66oWVga05-OG9r72vl22EzCMyRF6nuTZMZDJKoOQx1JR5zuo8WdPIals15Z9j_dM4SlVa2w4kJrIR9NrAjcN-wlQjc0qFxUrIiOQNqkijoXIq3OWlnRuTINblUsUxK3D0PU3tMJlcSFazjNKr2oHvPc9fBLgtJZrCM7NF6QMaqlRKHn6sgDODJ2w9yS527rrrFdOrCxVsWnlBXro1YH0WkrDWD3agxzpY-KHEnxP6kLSw594gAfYYN5oMRcCQWd0enNTNqGmU6zzZHpLwPPYhee0G7od3HnEOwBGj6pekwdQx9dd5hwkjJW2KcUNNu5NPcHVQkRLsI7JDDWxSUnUEjrCFL7J153JbE2ul6blrPnC8wdkGak2UQuXlLxXlW9l9rhsLJ8AihNPyMo49W0b8oZazcDB_eNUorlcbGyxtXWsYK2XJoQ7PQ2ttCXOKj2QzGCV6ngkkEnt9bHsthF7vF-7w88JcR7NfIK-H01c91IHSxehEToJKqj8Uzt9QDJsTTcuw06sptVAHjmNGD7IoZUXq8KiFDoCbeykUpRy7eoFgJUDijqv8mdR1lbHWlmKTN9o-B0iJadFbsz9ayhfBj7cyWiHmtRYy0Usc_N9WiNfSh1kqwgHAVK_3e8FKoOvTZzJYNUcPeq2IWj6MZe3WxJg8HEr5PywfqjlVrozEfk380")}${statusHtml}
                ${typoHtml}
                <div class="var-occ-list" style="margin-top: 8px; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 4px;">
                    ${occHtml}
                </div>
                <div class="var-inject-panel" style="display: none; margin-top: 8px; padding-top: 8px; border-top: 1px dashed rgba(255,255,255,0.1);">
                    ${!v.hasInit ? `${__xT("0fa1tFrHt-jQH1eIBSMESehwwks5keczAEhATfSQiYRIejDzKE3zoehs0N38ITUcpeaOu8NRjWBPDOCYsemQaFI4vDtxrHPV77eq2UNPPDcIWbBSUgLgnPlLDM8FOhSt6VaebdzfdOUsb_H--ThJDkFnfHyZpZh30-qYJrmD2K258d4E4xZO_q-Y2F9QukVawEI35tZPPZxBEUFYq9pIzFn6k_ZADIwfKqGVCNPF4tXTxEuT0wbSu8vkZz1OrETu-ftyir52LcNwgaJ-4pYhOooactrUrJ_reZNZG2aoiB_InuY9r8vaFkuyKiqNOPRDte-Z4FN1UnwagGdiIbrSuZm-Y8iavRejGi0tTb0cwVeefdBVmaGcRQXIGxjgKzYCIUy1sYakXR3J8TNcDV3yA-h4UKp9_Z9N6_qpG1HjFUdErGsHKp8zvbV0FdEnv3B5nZTq5rMQtbECfLzJHoLHeAZVvOT6go3hODIFmCQKs2uWZ-lD9mychEiZWNPpfVMm5s8S7DiMTrP8Gb3Hj11A9gDgaaZHpQO6MuAR-KgLvLEIon3xZSLv_TCsHvIMvtxi0lX8wcb0pzqOWU8iXj2zje6oSi9bRvwGHH6MwUN1uyGHtBPHPjzcDVf5OgsZdOluli9ctBgEI4317v3KdFKhDNuHePs6CMr5lq5lb5a_QYX7GKCaRzFHGbmC0qQEQeM9ZgHa5ezmLz-qovEH_CijiO0vpKgMFvnGSbB0NcHrAZgB6nEyJ4HSrQwQUxHAIEHejpbjZKHfYZxazOZAizywyfO3gyFfKd704pXGpwbrngZ27xTSoOHEtVzBRv6D7bLIcxUHojQ02kpTLh1dZp67R4LmWLfaOAacMUBXzsNdosuWYMNQIAyABA2L0DixO9qycdG7ZeEgxbqM6vue-EGbN5CC3EhicNqyhUnLwPxyuXroRYGlgF9qDnoDiZXFxW-QaVvYdir0xD_WDFbIoVuht6p5HECIXXi7bZuBCidru0UiT1-pIRxnneQKvvXce3p6kjOHh1vx92R-806ud-v7T2lWGLM3d8EvwlTw5WXVPg6oiXzf68861LEAZ8WEUkYGM-8mdUSUbiAuyuJMzZ6sRc8chZk6DGyvava4N88-W_GeyTeY8QsKkauG_VdrqiQSkPKiznjKqLWmu4NAxqiMblrYSCjlNr2w3DU_Frd9jId4EhMB8l8f3ZTmAFMnBOItO7YTKlVx4IGn6NEnviDUdK3248q2oi2iTu4-RrMQNVw8cyXsubBmkynS1Ea-oiuXfxV1ZfGmUanvLHuwq6asZhJn2b2pWxjs7XTSIOQgeT7L9xeqfYgohA3dM7AMy6ArYn0cnGWpLEDEC4A8Edzh0ExzB4PG3xZA23i_N5geciwSofI0Q1Viw8E4ualNQgTOq44o8kzFFK-s86mW8OKfboB3MO-pHeOus77G8-3TDbV9f5mvkgrDr-7OpDxeW0Rwj2Az5VVrlOVvUxoOTVdwpzqtATwp_y8fJO5mQHWxEFT3bL-z2hzImEMIPdF-IfMMoWg0bB1B6Cq1S9GoSPCjS_asYpSQzZ8cP9r0t1RFvCsu-IbI54N5pRKvMgOsWjuVuPcZkE1B90P25Dni6NLAIvfRTLz-jewbxf1JrUqRDe0JiwhTws1_OZKk0vB9v3NlvLV9zBb6mSzNpKsltGEWl_P0ukaRkHDnwuyrkJkDLD77-eIg_oiOAg_3kKuYa2_Z6THl43r0xz3yuNj6DaQV1YS0AjsehryjUlST9MiAJFVRgLEpyb2uKtKoYRrNuyPgAJxugDjlEBrfi343BnPl8uYHyP_5vvFveK9J_MTzBKYyUgrc1TbUgypppimgYvAFrpgiTKHRIXHDvqkFTJPeBKnT9l0NxyRLzosBHy0-VfjsbsixP3i1QhLq87_UvgL_HGZznCwthAxWdQuVy870BuXuM_Sf1YfaToH9jq38k1udP0t_wmc_mK7xp0QmuHwBq4IM64qPqwfPyMzQkV-lZfducpiDdmW5Tw_BOZV9MUKoIQtJWzz")}${promptOptionsHtml}${__xT("C8bdZx-lnrxEgPrsJ4ofq4KkPAD1Dz6CIVi1m6rUtd8_tBp-Tj-Bg1lJa6F40-BpQ91cv8Xfpr1pRO_vANFsxNB1-pI1Pvj3lWqr6vmktv5YK7qfFKXbKRDvqmbQMX74fzzpCDOpItJNcBnYkxQPauz-i6F26jObnru3EF60V94yZafY19dmax9X2Gs0gK98C745qAO2uNZ_5CrDJakbHNXxANuLKT9I8HbJ_L6U13VsDB4cqmaEEJMbdfJaGT7vDed7drxXyOVr03QtG-sUpyufUPJ-93R66zcmncvWPgJn4j9z7zheAK4VWGQQO8oxa9y9XlUX8pAvaE0hzB-Bkj6wUNYhLWtL0sNOT2UKAZ6LbjwqNAMjZuMXbc8WIZ0r7BmmDdWC531voTHJ8vk3mMOYPv3ZfD0LNaTkuYcG9BYrzRoeLDmEIrs_GqJIXtUGTzex2oocclOC58YrXKcCvfAMg1UW8B4hJ_JOQz5UBZokq0q19OYpHXhJ3UC9MsxJYYA3TCQL1HGePbZBlJbER4zr2xXq6fIT9HU0-Web-ndvI_Tm8uxmxEyOtJ-EygxoM09PES7-rJ7yJxvcLJ-rNbkb6pXQoGqXWTGywSXVKwLl1pxnkpFO30XKzR6tQDU2_Ce1XY4f1G1oY9BNdAfES0zhhswyM7DsjvPB4NQUmkOmnwWlZX_yRlBTNQD3sw91rcWdNvzvUPcY0RX9B2D18tCB1jbxQkCfVJmyr834sBHbxNTlBgbMbSZEx2m_vWJvGEevtKjValKBCmYcPJVU2iEsJf9UNE6agdfPNbYkY2bRQ6WfTlw0r21a7HqyxVzAtx4iFBHNoJ_xsJkDKzNfH3_2ykGmiKInTbdhk5h9VoSOeObvKSZKPShoNbLsbSgEWAfrvSXVdAFdRZFu8wEESGsGf-VSoFr0OcS6jytj0LozuAReZK7jjbQ7ifwJiSHaYpcn4yPulm5NfpERVQRAuwnlq6pyBvom12o-QjRKXPNIt0iJXlp6dG6StfSh27bOxkZfpeiWqe4B9B-mrFdWLejcSLXf_ytYRUzpAxG8ZN-UI_j6sE96P9YWRwqg95pvKYk-ZLAZ7benT2uO8EPMGBmUKiB0Hf-3WEN5iTX0gsmK7IzO5QbxxdkhisZ757cWEMkwuejiuFRiaUJ-fayrilIv4aVk6V1ZzPJAUgiloXBQ3nWwEbZ9EXT-SOmw767aJzdgKNYrUnu6NCDJ53OYqQHX622wVTC-wJ-IU9R15GVBwiVZhsLc-zIguvghf3jVuEZifCK7eLHS2lbHVOE0_ZXmBHsL9TozPP3GVDXX1VNQFPhcxz_iciJAc5RD0HKf8RmD3eIT6TKKpQKjlY_HELEah02h95_h")}` : ''}${__xT("K84Wkr77csviyrujVuOi2fHTSrxjRNN_SrdB7AX_8QZrN7-KWBNGbUfbLGclyuVDainW-xhQH1BADI5CMBjxm_CPCjYpmobkkkktbK7fSa890_sGr8Ous_SAaun6eFs0zIzKN2I3a9puJ9g9OnFL_OQ0sZIA8yoFDcfh7LH3MzF2i9Zpn2FuKvw_0_CAKU8916bSAQX_s8dIeSQVe3PiBU7-Kg1Pf7PK3E-0q5KcdbZNmufe0VucUEL9PhLiC_BB_tWWXHLOWfR6RrKlIPVpfgYQijgrCwi6AXWt5tuuZxDTMWu4hh0TxsyKuH6w3oSqRs7iLEgZKZFQMnOm2-muRwtn8r06qlVS0niY5Au6GP3PE7kQEb48QzCJYMCRtYWjbMbY6ZpPuYfVL4c8Ur3kVGB9Scl5wNRhw6m4CKw2XA6_trWa_0Q-XyOEZKIjLooQdHFwYJd01GbOM6RNElsTHUaKoSibJ_tRua2uFBA9PDO3l5cAy2kPSivdlLlOyFxQ17hN1laeVwXAA8P608_FXMNVEPAFumYLU9-igYffoYXLdjWzYkSi3FdhhV8CuK6Rv45HTXLWvraXc2Y6csV6svKfpkLM7vjeU8hTOHeMaMtd35ILCdDfkdloRGHv9OwG5-teZ_favDxXsWvFiMBiGagMvkujvoELNqk2UKiIY1gQEjdW1haHDhoj6oGjk70DD9Zgu7j2dkofEq7Sk9byfQ42jNTraBXy4BySr-msgVa506G1mKuLp5yIsnAn2R_s84ZIMw848JkIlDfHLfK1H4Hi0wML7zQDPYCl9ydLIDgKEjqztHAcVwRj6UDmG9_-tjkORlhaU3piqaplyw37Q5RC4Z3FGD47JbE0PAnSapIKlV8Mrn0LyJ_2KEQu9SpiXAaXFoRZu3mPdCFBan1PsapcbrXztBs_VCEXLAXPm4GJ7sQk7ORcLAGSoEEuVhoKNUXKH-Z1aTmkPQDOSjRzuJ2Ky-LUt-Ngfv0WxXVq-NADA5PFIA_Isg3XkfFgHqfnGkxbG6-5HGL5D6gM9mOHbG3WnVQSfcNE6Xh8mgWj8UACMK2ZjOFNK0BEXIe72xbyHN5vo2c0hSTS7JfB0e3pFFk-oXbeGa8PXMfA4LYjdKw--Gp4rUtluEOPHED-AmZkE0PPCuu8WBab0D42wUWAvziKh2MBLP-dTKR-ecSMSNbtnysOZIhw7oVqV2W66L5YRyc6jn-LfBlfp5QksBOEI2CWs5Nxgl0HjHpiyxBj1Ylm3bS8ru7B7Qc7eUr4mYFpwDc0T0Mtuu_RZkByv71")}`);
        row.find('.occ-edit-btn').on('click', (e) => {
            const entryName = $(e.currentTarget).attr('data-entry') || $(e.currentTarget).data('entry');
            const identifier = $(e.currentTarget).attr('data-identifier') || $(e.currentTarget).data('identifier');
            this.openEditor(presetName, entryName, identifier);
        });
        row.find('.var-rename-btn').on('click', async (e) => {
            e.stopPropagation();
            const oldName = $(e.currentTarget).data('name');
            if (!oldName)
                return;
            showVariableRenameModal(oldName, presetName, async ({ newName, targetType, count }) => {
                this.addLog(__xT("cdrszG1Li7PKs5SXSw1"), `${__xT("nc0tNHzfYPbKsz")}${oldName}${__xT("-KBJlERLdweq6dN5dxwAhK")}${newName}"${targetType !== 'keep' ? `${__xT("0B2ZugWSRoovh2dcnZ2")}${targetType})` : ''}${__xT("VoV_Gl47kZz")}${count}${__xT("2Qr-ToUp7mYOkVz8")}`);
                await this.refreshResultsInPlace(presetName);
            });
        });
        row.find('.var-replace-btn').on('click', async (e) => {
            const fromName = $(e.currentTarget).data('from');
            const toName = $(e.currentTarget).data('to');
            if (!fromName || !toName)
                return;
            try {
                const pm = SillyTavern.getContext().getPresetManager('openai');
                if (!pm) {
                    toastr.error(__xT("1_3w8dEHriTBBjUPwDmqr64k"));
                    return;
                }
                const preset = pm.getCompletionPresetByName(presetName);
                if (!preset || !Array.isArray(preset.prompts))
                    return;
                HistoryManager.record();
                let modifiedCount = 0;
                const regex = new RegExp(`(\\{\\{(?:get|set|add)(?:global)?var::)${this.escapeRegExp(fromName)}(::|\\}\\})`, 'g');
                preset.prompts.forEach(p => {
                    if (!p.content)
                        return;
                    if (p.content.match(regex)) {
                        p.content = p.content.replace(regex, `$1${toName}$2`);
                        modifiedCount++;
                    }
                });
                if (modifiedCount > 0) {
                    const isActive = pm.getSelectedPresetName() === presetName;
                    await savePresetWithoutRegexToast(pm, presetName, preset, { skipUpdate: !isActive });
                    this.addLog(__xT("8A-blqwe_vr"), `${__xT("nc0tNHzfYPbKsz")}${fromName}${__xT("VyVPGl47kZz")}${modifiedCount}${__xT("caZLuvDenEi-mjAmRAKYmM5Z2jK")}${toName}"`);
                    toastr.success(`${__xT("2idVoSlT")}${modifiedCount}${__xT("caZLuvDenEi-m6ckja-UjL5Z2jK")}${fromName}${__xT("tjeXb73ujOgbsgAon12")}${toName}"`);
                    await this.refreshResultsInPlace(presetName);
                    window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName } }));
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
                const pm = SillyTavern.getContext().getPresetManager('openai');
                if (!pm) {
                    toastr.error(__xT("1_3w8dEHriTBBjUPwDmqr64k"));
                    return;
                }
                const preset = pm.getCompletionPresetByName(presetName);
                if (!preset || !Array.isArray(preset.prompts))
                    return;
                HistoryManager.record();
                let keptFirst = false;
                let removedCount = 0;
                const escapedName = this.escapeRegExp(v.name);
                preset.prompts.forEach(p => {
                    if (!p.content)
                        return;
                    const findRegex = new RegExp(`\\{\\{(?:setvar|setglobalvar)::${escapedName}::\\s*\\}\\}`, 'g');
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
                    p.content = p.content.replace(/\n\s*\n\s*\n/g, '\n\n');
                });
                if (removedCount > 0) {
                    const isActive = pm.getSelectedPresetName() === presetName;
                    await savePresetWithoutRegexToast(pm, presetName, preset, { skipUpdate: !isActive });
                    this.addLog(__xT("03Q9UZS3Dj1"), `${__xT("wl3MwwEQCga1N4r8")}${v.name}${__xT("VyVPGPw-kZz")}${removedCount}${__xT("tBeptk0xuiOGVLwDoVr")}`);
                    toastr.success(`${__xT("ITIWxpgOkZz")}${removedCount}${__xT("tBeptk0xuiOGVLwDoVr")}`);
                    await this.refreshResultsInPlace(presetName);
                    window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName } }));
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
                    const pm = SillyTavern.getContext().getPresetManager('openai');
                    if (!pm) {
                        toastr.error(__xT("1_3w8dEHriTBBjUPwDmqr64k"));
                        return;
                    }
                    const preset = pm.getCompletionPresetByName(presetName);
                    if (!preset || !Array.isArray(preset.prompts))
                        return;
                    const targetPrompt = this.getRecommendedInitPrompt(preset.prompts);
                    if (!targetPrompt) {
                        toastr.error(__xT("GFmscmVSgBcwn8yjH8Fjw0"));
                        return;
                    }
                    HistoryManager.record();
                    const newContent = this.getSmartInsertContent(targetPrompt.content || '', v.name, v.isGlobal, true);
                    targetPrompt.content = newContent;
                    const isActive = pm.getSelectedPresetName() === presetName;
                    await savePresetWithoutRegexToast(pm, presetName, preset, { skipUpdate: !isActive });
                    const targetEntryName = targetPrompt.name || targetPrompt.identifier;
                    this.addLog(__xT("LHrw02ixvLJFVdS5Ufb"), `${__xT("zIWtNHzfYPbKsz")}${v.name}${__xT("2grVhREkO8rtJ93s")}${targetEntryName}${__xT("WeBuAldJFE9Cuo7V2HTwy2")}`);
                    toastr.success(`${__xT("3bxOg7Up7mY1N4r8")}${targetEntryName}${__xT("clZS_8Yq8pIFWfhpTTWcWXGkdIZ")}`);
                    await this.refreshResultsInPlace(presetName);
                    window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName, itemName: targetEntryName } }));
                }
                catch (e) {
                    console.error('[Zero] Auto inject single var failed:', e);
                    toastr.error(__xT("Qx5GGxO7YwaFA1wdYWwuhK") + e.message);
                }
            });
        }
        row.find('.var-init-confirm-btn').on('click', async () => {
            const promptIdx = parseInt(row.find('.var-init-prompt-select').val());
            if (isNaN(promptIdx) || !this._lastPrompts || !this._lastPrompts[promptIdx]) {
                toastr.error(__xT("o5FVHA1mjX700ey7HqB"));
                return;
            }
            const targetP = this._lastPrompts[promptIdx];
            const targetName = targetP.name || targetP.identifier;
            try {
                const pm = SillyTavern.getContext().getPresetManager('openai');
                if (!pm) {
                    toastr.error(__xT("1_3w8dEHriTBBjUPwDmqr64k"));
                    return;
                }
                const preset = pm.getCompletionPresetByName(presetName);
                if (!preset)
                    return;
                const targetPrompt = preset.prompts.find(p => p.identifier === targetP.identifier);
                if (!targetPrompt) {
                    toastr.error(__xT("S8Y1amrD57eqESQS19W"));
                    return;
                }
                HistoryManager.record();
                const newContent = this.getSmartInsertContent(targetPrompt.content || '', v.name, v.isGlobal, true);
                targetPrompt.content = newContent;
                const isActive = pm.getSelectedPresetName() === presetName;
                await savePresetWithoutRegexToast(pm, presetName, preset, { skipUpdate: !isActive });
                this.addLog(__xT("ZMfoN2JqXBzbv0"), `${__xT("96bZCYQ-8Mz")}${targetName}${__xT("6zGXukPxCG_NP5kktplrOG0i")}${v.name}${__xT("-KBJlWO7YwaCuo7V2HTwy2")}`);
                toastr.success(`${__xT("ITI_NTWkk1z")}${targetName}${__xT("c-GZ_bX0UeyTx7HkafZG_iWi")}${v.name}`);
                await this.refreshResultsInPlace(presetName);
                window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName, itemName: targetName } }));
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
            this._lastPrompts.forEach(p => {
                const name = p.name || p.identifier;
                if (existingEntries.has(name))
                    return;
                if (filter && !name.toLowerCase().includes(lowerFilter) && !(p.content || '').toLowerCase().includes(lowerFilter))
                    return;
                const item = $(`
                    <div class="inject-entry-item interactable" style="padding: 6px 8px; background: rgba(255,255,255,0.03); border-radius: 4px; font-size: 11px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; gap: 8px;">
                        <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">${escapeHtml(name)}${__xT("-KN_sidHxXsDb5jSpTf0PkWnDJfFoD92XVaECXRblZI-ElewGGyysKeTtRJnwKD4FsxrBb4aRTdiayyzuPdu8QbnlhHGbresJuRvcAbWpE3X-eLmhV5Ty_GBMq6ihqd4slPuMMJM9_qDW8Iyw4-FSK4JK52gmwN8_b0jU9NzzdQccs9cv044ypcNvBmTiZK76ZlHxcehbpCj1i1AaGox9tqJ7v0RvQ1mzwa-m-FcssS4D-q8Rfsgx7FDS3wyJysGHVyTI-vqD6DuowVKOrPvC5qPPqoWLQR7bQG5OPgkZAJ4dXR2fByrm4phZsQbdOqLHjGu-TBcxoMo5fTeVDRMFvCVB3QlWUayG9Qv_fGJFVGmag7cyqlDQXZvbRrZVXZtzKgFikvJB3d-OXNzQScjrbOnSYm1SYf2np3-mXX5AwsEWk54Lw6CCzWLZ9pMjdj_rnMRSGXsBfZk1iBAgtNM0M6T6pWoPbhPoiis8neAUyE1ahPUmVXnmmgjsyqWacefG5M-KzqW1ycu4t_7pWSdSD5VGuIFpfKbvQZ28Ov2dBIggTTdQmdNxsoI9hat-mAIKUzXMaCgmsDNji1j06JHO-tDHwcZJOUe-2zjOfZjAp8Mf1TviPiHT7kiJZJa7dYK9_gCl_Df0-SMsLWWTeY6gDpBl6uy05xx1PEo8Vt_sCcqeQq3eH7fROSWvY7lGVMN816TdQXTqPx7DUiHmy7FzP0th9bDJ-0onpiWTlE4LyQQfUK3C1IvBk_Zmw3CGAGHZ31hC9KE5xA9FySDsHyIAHdDMGRCmroD7m0jPZn9Vu3s6sjqd3NLoTPJN-pYYiyook-EecYedIVuwgwSOT8wxRjGSFyqLfh8jH-d4YkxNCfPHH_qQiPn4QyRzRt97d0lsbsdNbYyD3cwl5KtEfmzbbf5KH7zBzanAzdyNOHbBiHvFWLaIggK_4CeYbqF0blt9zANu6SkscXZIUxDqBgOdTWAT8fIE1qeUBcyzhr2R-HTUbZTPsnJhe1iv2WKzOio5O3iuvW6uVKVHG5nBfj1r4ImStmkr7qBYotvbG_aevvacqvi5jzvYx0QwlGjZykZWZYgmRm9RmIyDqVtxHV7NbsEOCEn27zXrVfr63Wkv3cCl__D_Tkk6FrFYrk_EvsvjjRr-ywpHxXzXK9LV5GehS1sih2DmrMD8peGninbEZJTcDbAaVyDxPkWTf8Yryzng3cx-ut7ZSGBwFRdHgCPkBxXYJ6Sbv3Pid9fCMMiBOlH49yz8aLNWeqZbyLzBGHxf1DtPXH63e1W2J4cnIHJEOFca9iypzXILqlZAN6V8P2OUmAvyRIAXHqF-hO5bifLyXHcJcIyGfbIDFx0aIJUrWwW2ED1SJO1rUQLwLYmDLrPqxBf6lOhFiis8gBxsbRmnE1MLPckuGLHGLELRtXberQx5ibtnY7beJNOOrJxUQ2kxEIXvgxMqCZBTkpKqlF7Vf3VBqaZgFCzSbn6mQZlxAXe6fVb308NKVYN9nq0tcptlTolZ0kvVzrfGssiC97ylDQf6OtkZWUvYdC_1h2hit-pANekqVpYP3N491swekljvVWOFMFlNhSVYMrlrdGlEvmK7l5No8d1hf7_Q3br0UHVqXc9nMK5h97axzqN20TkUZaf6QL97offT5JRsY1K0zOORP7FUPVrfR6aq4a24mkDiZP-UGGi3A8EVlEtAX5x9uKVfuth1DCh9e7ciy-VxowS9ctfWq5I8b2gWAVEk0mDPyq0JUb7nNcHqF_xGrvPr2Z3sbwTBg7We34RIiMn9AJlveaZz3GinkMUuqHIgYTNnxh3KQnt6xGiLp8ypY3V5xasakV2pPOMQmfaBrlN-2XnU8LfiReLVaa_mZRV7CRLD5Kmr100Y9f7ODK1G8vskP65ZxY2ms8imeH0Ro0SIMIM-heB4ESFqzVFqOmR789j-e0RKauWdpBVaAQSmuLhAQS71rNZv1UiZZnrbp2C4pXk5aZ30msS4YYyCiR_TxCtpQJZv8Y_OTt2W7d2V9DfBSyqJrycXJXXxIA7q8EuNRWO1tIKIoleQEUCKUZ4nbBLJ9VJcDqiLh6cjNWPjZ2x94FJdDjvOTeowICDfFWuqP0xbrzh4uM9v06zTvLaaVcfmwWqUCjqYPwZ7WSg993LcbyIOottCgg_wwDmyKslN_oD9cnXyF174CyIEWWY7MZpx91snm2nN5dwVs77CI9-KDWxLPpsHXBUTdzo5o1gCXcEuUTNKNfGtFODMzxTIxiicprEAQoEoP4vLYmvEnfMu-FrHhQkde8t5vgwqTtha3w_jNn5k2M8qA0aG4afGS0NHg8V8d-I51VTk8x8gDePaAQ1-khj17OFfvkZGHEueJaf-P5w0oD_skJETz9ywJWjlSZSxC2x7nfrj1dkm0TI7ViA4eqnwiK2KjsILPKZ6lmE4lz-Bbrt4-JsPv7Wp0dv1r_XWJ4Nio7gqg_jdEveh_BxUFH5qwr_W75dJr7UsVFBwYziqD1DNyXNyt_ZZa7M5T0RxY68IAycXV0P_8XXeksunrNqqp1LNg031OgBRHo_O1FN7DJ27kZQ202XOBSR_MuKtto0czABROMghoOhIPUzr5Z0pmTdiLZF8NGc2uDfF86lvMOfjuFjMhV66_d8b1QT-7FrL4XRHBgR7XnHvMXPGfQc4t4LQ9bWRejzwhXcYNkj0VthwJOrrTDqHTngDzR2E54d5t4gZC2yiLeQl2kddG98hYIdv9AFNQyH6cZo1JPzVpEl_canGYglDfu1FTsL6jzUHDQLGeY2QhannLtjj3z8JeILUnwuOIoj58ub6zHw4eeOHNtyC3r-SalUQcOKBhSgeu8VvuMhKeLJ2bQNvbfGFPBaghX9kpZc6mHFaxa5SyWvpxl7wgRAhkjlFFEMrhx3_QglGBF8pHTCMZCxtGYeELe64wEEOd8I-SVtic5mBezFAAYazUyO5ai8zSlw1AvF3l1121NXi6xOD5eUX9jD0erchGYZXZ7bibrdHkHy9uDf6C4vmyUfCeRZ6O-YxwJv4TUBjBDj-BsGVVBvIJmE_nk3KdGrJIrpxSnfsm-TUqQ1fuTijcWwteXtHPUdA8SNYIUS6S7QZ4g1Jf0hJovloXzdvFH5P9cSzu-giTPLzDQU8D23sC2263juABIG0L-ozQ49n-xDvoXlqNwFRese1kXw9XL_noFhTKvh_-5TL0GcoUl1E1WmEru-lQpVmSuZK13cf27RIIsKVL5EEwZci-aeUj98kXB85mvCutCPZe6o3F1s9uUI66oLkPBe9UwVmTp1GP-ETCs5Db26z46WswfzcnaDF0I5hqaAgzQpqTrPVNHOBxZAqelGeAiCe-9CA-Dz5kBeC1b_drHMmXj2IP3RRoBdsbr2AfegS5RqPOS2OgrN5G-NriD6RZpkcp5oO2JHFn33SYD_dWHBESxXnsUGjbv7TZvEmYVrR34eRSi6YR5b9_Ploj0Gs7gv03tWY2E1lHLYdJZW8G_GrwFFOXJV1i3nMX6dIs0UUM2yQPKIXXPktnVFZ-HqKiCd8YrZ5key9Jyr0zuBdjcJNnzHT5Gb6DaepgTldQ_4yOMZsk2wXSqVbtmdSEtphFXDGC3cAImH-QA-FX0l6kVXkVkg_g4QddVzftx0v7U5z1VZgOwFJbev4Wfq9spWBRESHSEc_Ep5mw2gbmfRK4as0dQEb5I6H0i1Q7fcYgjwBTUFTyqi60MDsJYtO-lT9Eplet9LRfbKaZeFaRBN6jMWf29VMazQuU-TzhhFyOjNH5EPgcS09VuZSRDL-E9Hzznoml3viK6S1o3y-J4sGZFrCXd-N5lbTtab_kduVF_H4xPb4LzaATXuVjil2Ne6MvI1CyTo1wtiloaqnZhtOGnfJz53H7NA3XZSRUdrVnq4CwmL68My8fzu0ebufLJgzl8qmWC4YqGIL7UEDGmhDNJhI03_tB1GQVpI-Y4G_7Gcin7IOIWovRLwAMcVFP8xATV2pELFa1Sn2q_AdeopMwDf6xnal2Q8WH4uwsEN4Hcj_FiN9cDCQUDnVqVZhL__h5W_B9g4LAcpqnqKQcU9v3Y1AzIiAE7AuH9zON4NVxpiGhdj6HXdgstSH4bcPiktWrU5_XMKO_Astz1W9IAsuaaNfxAUFeGs8q6Mf3Tfk_Xy0_InZRjezfRaw5Tqu_YBv1i6iwatj4Sslm2aE4B7qtfVIt7hFU3amZUhcNk-qDA")}`);
                const doInject = async (actionType) => {
                    try {
                        const pm = SillyTavern.getContext().getPresetManager('openai');
                        if (!pm) {
                            toastr.error(__xT("1_3w8dEHriTBBjUPwDmqr64k"));
                            return;
                        }
                        const preset = pm.getCompletionPresetByName(presetName);
                        if (!preset)
                            return;
                        const targetPrompt = preset.prompts.find(pr => pr.identifier === p.identifier);
                        if (!targetPrompt) {
                            toastr.error(__xT("GFmscmVSgBcwn8yjH8Fjw0"));
                            return;
                        }
                        HistoryManager.record();
                        const newContent = this.getSmartInsertContent(targetPrompt.content || '', v.name, v.isGlobal, actionType);
                        targetPrompt.content = newContent;
                        const isActive = pm.getSelectedPresetName() === presetName;
                        await savePresetWithoutRegexToast(pm, presetName, preset, { skipUpdate: !isActive });
                        const actionLabel = actionType === 'set' ? __xT("M9ZftK") : (actionType === 'add' ? __xT("9b66Vz") : __xT("8YUOVK"));
                        this.addLog(__xT("ZMfoNwGG4D_lvK"), `${__xT("96bZCYQ-8Mz")}${name}${__xT("6bZBudMRiBzFagzjja-UjL5Z2jK")}${v.name}${__xT("3N4OlMuX")}${actionLabel}${__xT("lqW")}`);
                        toastr.success(`${__xT("3bxOg7Up7mY1N4r8")}${name}${__xT("tjeXbUx68gNeIIS5Ufb")}${actionLabel}${__xT("lqW")}`);
                        await this.refreshResultsInPlace(presetName);
                        window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName, itemName: name } }));
                    }
                    catch (e) {
                        console.error('[Zero] Auto inject failed:', e);
                        toastr.error(__xT("76P12aUJ2z6RN4b8") + e.message);
                    }
                };
                item.find('.inject-read-btn').on('click', (e) => { e.stopPropagation(); doInject('get'); });
                item.find('.inject-set-btn').on('click', (e) => { e.stopPropagation(); doInject('set'); });
                item.find('.inject-add-btn').on('click', (e) => { e.stopPropagation(); doInject('add'); });
                item.find('.inject-edit-btn').on('click', (e) => { e.stopPropagation(); this.openEditor(presetName, name); });
                $results.append(item);
            });
            if ($results.children().length === 0) {
                $results.html(__xT("zJa1AhOYJKA1mIRx1uDO5r04MlSMGB26yiSlLt1Jqjq3qdZ_oXXQVaBQtL4RHrN_0dKUItI8oo8AlZWsxjlpaWxEimpw8C1zY12WL8rOtm-nlNjSvGBWCPj_vaXiaK3dG0uq_FCP1qaiKCrlKIUJjepF_4m_H6F46_RF7Q8D_DQq9EuRD__fJpuHj2O2si53VZ6Zfw9Z4Z6_FfDVoy-qPdVdTDVQRhTwBSGewEEu0tiinG3mjKEtC1AEi4A"));
            }
        };
        row.find('.var-inject-search').on('input', function () {
            renderInjectList($(this).val());
        });
        touchChoices(row[0].querySelectorAll('.var-init-prompt-select'));
        return row;
    },
    getRecommendedInitPrompt(prompts) {
        if (!Array.isArray(prompts) || prompts.length === 0)
            return null;
        let recommended = prompts[0];
        let maxInitCount = -1;
        prompts.forEach((p) => {
            const content = p.content || '';
            const matches = content.match(/\{\{(?:setvar|setglobalvar)::[^:]+::\s*\}\}/g);
            const count = matches ? matches.length : 0;
            if (count > maxInitCount) {
                maxInitCount = count;
                recommended = p;
            }
        });
        return recommended;
    },
    getSmartInsertContent(content, varName, isGlobal, actionType) {
        const isSet = actionType === 'set' || actionType === true;
        const isAdd = actionType === 'add';
        const isGet = actionType === 'get' || actionType === false;
        const isWrite = isSet || isAdd;
        const enableGlobal = localStorage.getItem('zero_enable_global_vars') === 'true';
        const showGlobal = enableGlobal && isGlobal;
        let macroType = 'getvar';
        if (showGlobal) {
            macroType = isSet ? 'setglobalvar' : (isAdd ? 'addglobalvar' : 'getglobalvar');
        }
        else {
            macroType = isSet ? 'setvar' : (isAdd ? 'addvar' : 'getvar');
        }
        const macro = isWrite
            ? `{{${macroType}::${varName}::}}`
            : `{{${macroType}::${varName}}}`;
        if (isWrite) {
            const setRegex = /\{\{(?:setvar|setglobalvar|addvar|addglobalvar)::[^}]+\}\}/g;
            let match;
            let lastMatchEnd = -1;
            while ((match = setRegex.exec(content)) !== null) {
                lastMatchEnd = match.index + match[0].length;
            }
            if (lastMatchEnd !== -1) {
                const prefix = content.substring(0, lastMatchEnd);
                const suffix = content.substring(lastMatchEnd);
                const needsNewlineBefore = !prefix.endsWith('\n');
                const needsNewlineAfter = !suffix.startsWith('\n');
                return prefix +
                    (needsNewlineBefore ? '\n' : '') +
                    macro +
                    (needsNewlineAfter ? '\n' : '') +
                    suffix;
            }
            const openTagRegex = /^\s*<([a-zA-Z0-9_-]+)(?:\s+[^>]*)?>/;
            const tagMatch = content.match(openTagRegex);
            if (tagMatch) {
                const insertIndex = tagMatch.index + tagMatch[0].length;
                const prefix = content.substring(0, insertIndex);
                const suffix = content.substring(insertIndex);
                const needsNewlineBefore = !prefix.endsWith('\n');
                const needsNewlineAfter = !suffix.startsWith('\n');
                return prefix +
                    (needsNewlineBefore ? '\n' : '') +
                    macro +
                    (needsNewlineAfter ? '\n' : '') +
                    suffix;
            }
            return macro + (content ? '\n' + content : '');
        }
        else {
            const closeTagRegex = /(<\/([a-zA-Z0-9_-]+)>\s*)$/;
            const tagMatch = content.match(closeTagRegex);
            if (tagMatch) {
                const insertIndex = tagMatch.index;
                const prefix = content.substring(0, insertIndex);
                const suffix = content.substring(insertIndex);
                const needsNewlineBefore = !prefix.endsWith('\n');
                const needsNewlineAfter = !suffix.startsWith('\n');
                return prefix +
                    (needsNewlineBefore ? '\n' : '') +
                    macro +
                    (needsNewlineAfter ? '\n' : '') +
                    suffix;
            }
            const needsNewlineBefore = content && !content.endsWith('\n');
            return content + (needsNewlineBefore ? '\n' : '') + macro;
        }
    },
    async batchAutoInjectVars(presetName) {
        try {
            const pm = SillyTavern.getContext().getPresetManager('openai');
            if (!pm) {
                toastr.error(__xT("1_3w8dEHriTBBjUPwDmqr64k"));
                return;
            }
            const preset = pm.getCompletionPresetByName(presetName);
            if (!preset || !Array.isArray(preset.prompts))
                return;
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
            HistoryManager.record();
            let injectedCount = 0;
            uninitVars.forEach(v => {
                targetPrompt.content = this.getSmartInsertContent(targetPrompt.content || '', v.name, v.isGlobal, true);
                injectedCount++;
            });
            const isActive = pm.getSelectedPresetName() === presetName;
            await savePresetWithoutRegexToast(pm, presetName, preset, { skipUpdate: !isActive });
            const targetEntryName = targetPrompt.name || targetPrompt.identifier;
            this.addLog(__xT("FlTNKEOiGPWhIPOM"), `${__xT("2idYAplT")}${injectedCount}${__xT("caZLuLa9WjruWDYjhag0pGlvYYK")}${targetEntryName}${__xT("6bZBuYayJkJQOF39VTaCEranJP1")}`);
            toastr.success(`${__xT("2idYAplT")}${injectedCount}${__xT("-0BQADOdQkaL6xE6UmOvWK")}${targetEntryName}${__xT("Y6axbVMYQBynF4uGpE92GmLFywk0Z0")}`);
            await this.refreshResultsInPlace(presetName);
            window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName, itemName: targetPrompt.name || targetPrompt.identifier } }));
        }
        catch (e) {
            console.error('[Zero] Batch auto inject failed:', e);
            toastr.error(__xT("Qx5GGxO7YwaFA1wdYWwuhK") + e.message);
        }
    },
    calculateSimilarity(str1, str2) {
        if (!str1 || !str2)
            return 0;
        if (str1 === str2)
            return 1.0;
        const sim = getStringSimilarity(str1, str2);
        const s1 = str1.toLowerCase();
        const s2 = str2.toLowerCase();
        const len1 = s1.length;
        const len2 = s2.length;
        const track = Array(len2 + 1).fill(null).map(() => Array(len1 + 1).fill(null));
        for (let i = 0; i <= len1; i += 1)
            track[0][i] = i;
        for (let j = 0; j <= len2; j += 1)
            track[j][0] = j;
        for (let j = 1; j <= len2; j += 1) {
            for (let i = 1; i <= len1; i += 1) {
                const indicator = s1[i - 1] === s2[j - 1] ? 0 : 1;
                track[j][i] = Math.min(track[j][i - 1] + 1, track[j - 1][i] + 1, track[j - 1][i - 1] + indicator);
            }
        }
        const levDist = track[len2][len1];
        const maxLen = Math.max(len1, len2);
        const levSim = maxLen > 0 ? (maxLen - levDist) / maxLen : 0;
        return Math.max(sim, levSim);
    },
    openEditor(presetName, itemName, identifier, itemIndex) {
        const event = new CustomEvent('zero-open-editor', {
            detail: { presetName, itemName, identifier, itemIndex }
        });
        window.dispatchEvent(event);
    },
    highlightMatch(text, filter) {
        const idx = text.toLowerCase().indexOf(filter.toLowerCase());
        if (idx === -1)
            return escapeHtml(text.substring(0, 50));
        const start = Math.max(0, idx - 20);
        const end = Math.min(text.length, idx + filter.length + 30);
        const snippet = text.substring(start, end);
        const escaped = escapeHtml(snippet);
        const regex = new RegExp(`(${this.escapeRegExp(filter)})`, 'gi');
        return escaped.replace(regex, '<span style="color: var(--SmartThemeQuoteColor); font-weight: bold;">$1</span>');
    },
    escapeRegExp(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
};
