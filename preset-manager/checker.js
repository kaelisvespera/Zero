import { T as __xT } from "../textTable.js?v=1.1.22";
import { showHealth } from "./integrity.js?v=1.1.22";
import { glyph } from "./catalog.js?v=1.1.22";
import { touchChoices } from "./touch-picker.js?v=1.1.22";
import { resultGroups, groupIssues } from "./result-groups.js?v=1.1.22";
import { showCheckIssue } from "./pc-inspect.js?v=1.1.22";
import { PresetManager, HistoryManager, getStringSimilarity } from "../qr-snapshot/state.js?v=1.1.22";
import { getPresetPrompts, escapeHtml, savePresetWithoutRegexToast, showVariableRenameModal, showBatchVariableEditModal, showBatchEntryVariableEditModal, showStepByStepReplaceModal } from "./utils.js?v=1.1.22";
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
        const summaryHtml = `${__xT("fDIGUJWCv7onAyiKz0Jo_Qb0kzpInvEOng8eLwB1DQvh1rcSkgfjTj9hMcwnBSzxoeA5YIROpkCGc54u0tP2wU3n-5ym_fq1ALA6BsVlcig1YJCx0RhDgQhnrP3sG2dsd70ht1rilysmAF9zpjqdPhhELmiXuQh1EFEKByCXNDRkSzNoO4jQ9p88B-DNCox6njzr04OWX1zw4cUuDaiR3LKp37Xs8WltXr0_Nb2iGWqBa3SF_o4NUflGNBpaZALwIRzVpYxFmxHEFPu2OJ18tsWTFfMK59YnumS5OxC7qLWdaa_FnqwveXREv6d3i0VI-PorT9MRTPKBjN-bJy9aGNthqoWJ8N15ZJ4exlIfr9Rvvi56tVX7quP6qafWjoobUrfY9MzHyvvLA8SiuVHDW8K5sXjet0rrvXtXUv2jsGHMO0x530AtJz6lC_dmhdAoMxyqNNoHQfYtCSUBXbhf5qDaVbaCw2dMcP4LcQaAghyl4z18jp-C1xNut4pmV6tZV8LmQZ7ZGMv-9_5mGNTqEIs15GRw9NTDi_Y5ienZ3nzCPIQ-emX5jPGq6HrqpFzQZQmkwGbYUBurHvgKHHMrkC32-4ZuugMu1yhOkiao6GTLDC-WU84uvNDE3Ezt-19p9Y4x7RlxYSz5kgJ5O8HkgLHfOt3RbPe-TdotuCKx4NzourN3C88QerhjIqAjLKi0Jzsmv_25AsBvKiBwQQNO5jX3fk98g51Vp9RxXeQblYBneP92sW0EUPTxmvz5gNnsj9aD2213sOJ_XNGgFfRW9tLajqe__fGMOwoxgUywAoYey01KJja3refDu4owa4CDhZvGfKcp-p1l8seO3JX88s9YzYuIRqn0KVJWWTnF0gjQeKfqEVgcqyGGfrIYvBC_uSNA2AzRHft3IgEykrvbjsnil06cm8DAVHBzhSe83uiFO5AM505dZKmvo2H3mUJZWaHeHW-SYz_2agl-Oaz3rxUhq4Hpli6BuZiAMH1SwlnYuKH0ftYYU-KTzefKsLYI-VOaoJQMbNE2oZHGARjiaY-t-1sMyZCEA-tVTSFEPDnrwZF8KeIO9I3Ly4Ak_468W2SPVlYh7iJwduvwXres2HGl7ah1HZKcUoMEzO7aKtYOstNDHb29yVKKcD3nST1sinVYyvEoelwSUAMW9ZqVJhPfuJsm3KgjrseophP66-iBBUe0E6EcvHeQ0kCuF76fRKL3jojsqTB9gRmOYhW_NbVouLvWme1Lq3DFRzWLp-mRmPPqfubAXRi4w0dUohmVZYRJnhPNNGBeW8akR6tveJBxTYoZ2TQ1DYoLiQ-FliNyBEM4co0Eu6a_xdlW1qD70x5zgUhQmeU1Kir3UUGRQCHDOu8_ZdXRuUcDYari9-1Y1pp-OYz76VFFx6FaeCPKHKeT6Ov5t_W")}${xmlCount > 0 ? 'var(--SmartThemeQuoteColor)' : 'var(--SmartThemeBodyColor)'}">${xmlCount}${__xT("gbVqd3glJggNOOk_wu5LCa-GgmESr0B1kRV5Jdm48QTJwe8UcWO83lTh2YHn4UZCktWrq5AqZNHT3RZeCjjT75Ai_7ueHxuzhA8g461rxKYlO4-fJfxEaJ9g77eb7E3d-kJ1vl4sxebsVw0dcQxnOlLgx4jOVgNLP-0n34Fi0dfBdPIxEiD0gR3auuvqpuXIH3qcoPWISaEOQbj8HWBF7Xhy1H7gT0QmYpReMVaKQE6n0CFj6oLeJxzB1PAaL20O2YS34PJ3WSKEbpuY1kI5vicClMWpKwNMxNJ2jsaRZSP0qnjH8ibjdL7NzTU5xXPvPxqfw8OIWYHHG3RFz02Q7DYFAm9cuAobdoZGbd0VWRh_fF1VQJ13h4Kg2XZSlJ5nukrvSCOfTGm5oiRF-Wa5hzOQV95UI4QUm5Ise1IG8zxTUXE1vLFY0HaBCDrkCMIBq0shqLdNF4nc5LISOg72w0TVazLNzTI9ZOqO1YR-tC9me01wCS_KWFHAgA1Lc6ICkXrFHbh_2ygUEVR9tovQWUs4Nt8J1nvczeXLRAAwOV9cb5iFK-QXHF6mGuIWFLC4vTAWVtpJBCK8aD1NIqrlSZAjCuYpiz_lbMjoyJn1MMC-Ow-vb_ffpjno1P0qCGCERww6ffo2fpakk0vHKDKBRtnj0M9HjnL7uymu4HOjt-LGL-3ICe2mdv0Sv3Z1ZZw7LUAM3ZXqhYh7y1jOnCdBsK_oFWx8m1j4M2BXDxTlUYTDrrNB0r0x7V2zLmHelRbLVZw-snN0-v9LBMmEp3G3QBItlaBZ-LcXLtj_X9JbCzwi1_jiEBZTOMZoZFjNEYeG0VJV6ZbEaH-7a5Cw0ula46HWtrt8ZwbS7LGEGTtRGBJw5Qf7QWtg5IFBKRxwXI70jMB6sN8owxS4SHm4_RwW-n5aGBH1G--s90U3iOXgiumQOQuTTgzPsmVN_lhMHZpevw_e0OHmXHXQjA3QKJorJT_FhvKL9RyUXWAw_6RaaQjpYwA1YzhoUSRcegZXs7r_TNpW13gd6xtE8EZ18PRzTbJhAEB1oqTCgxvT09mKiT-OQ2918Rw4QbXMPlAt8-7JfIQC4lvIWmuORwB59nHhQtxc8uK")}${varCount > 0 ? 'var(--SmartThemeQuoteColor)' : 'var(--SmartThemeBodyColor)'}">${varCount}${__xT("S4yZFHe6iXNq-rL6YsaDOAbZwRjeqWBHE0aanr3L_70Pbb0ulQwQ0vJgHJY34Q_TB9aR37dw4fpEB8M1-s4-RXFXTuabEkEGASDBZQYBo0VR-O-zCyRG3jZRgc9VsOe0zM2-wPCk3Yb3gTe3b2Ij0yCQjWdKOaw3-dRYcRJ6ImXfU4xLh2G3_Ev7j5ehI1CLXv8k7_D59VWSrVUZZvuY09dQiePjra7kJDE66TpgMlHDVOUILHzvKgifUder_TH1oZiMutd0E6oSLGfj_FGanJzSqlKF8UUpnEuBP2D7fIMdCf7hQOktfpn-8nfQ0N0abdbOAM_7nQjQher3U-O0YqfNdpZ79fB5OKRsSOvBThLYjgaRULBGrZC60oFULsxUwyIQasyj0zoSOp2RqU_VKw4NLu49_fHWdffXZl7sDGg2GH4lucldoA9Tcfpjed2jFAt3kXih9MkmvdbVtTXXh0Juw1PwoSeNhNF9ffVgrPbo5erH31m8FESKc0oh-Jh31F6V7vPUBeAL9MViPLXzZZAsa7PjcqgzZun9vJ9zMoytF4sQbAvKvSboGAnU2ph_Bo3KKHDS6VkpIi1Zn05IvagEpdeCQ__cTtCHDeDVLUUIHprez-pNSTjznojtL2C3yuQ4Nkgu1CG9kdVAQch3RmXoIZwaR4r41rlyC08y6NDX42onCLeNI-SkkDZgYoGg7CI-wkBuAxPAO6HuOHah8A2XPZdTMQeAFHD90Ua96ZsogCljnymVQHStuMG1a2VPBs1CkDegabx9Q4swfshCRH-eHP9PRICi8PgyS6kurKBlL-ImtVy1rtOcVWyZplVERquNG3bBNsVnqX2AGUhUxbhznwbbyiIdeqS2vGaYJq9CbhyXX6XefpbZcCBaKbjUdwiWK4VTq_oSCm41yFosZcLbl6-pyT4klaem_h82Oe2rXsufdDmUf7ChOmihFUEe8X-HnAaCR0rutlV8c6JrH5pG_cUFkW_A9jq0ykjtuT3WaPBjvc1ihCoegTklPdmXbDMA7KASawzfCPwsbe_wMnko5C2gY6wJdNGfIRqST5k2IK7cXo5jTp43RdRufdC_BDJOpyQDSIfZp8bwNIT8ftTDbpqJIcp-eAScpFQQNJbAUT-BuJ8fOegkbZw6ZkaHLJo7fwMlH5MdaG0O7Xl73tlivB-dwZZ2T4cr_keHyhBpQ8DPrSJA_FKBQUDJT3o53E7Vm_GY0R6a6n8atE9jKStj91eT_p25_EX_ARwmYDZX6nzXkBR4GjNFqOyGvHEcCxs4WT56nhdmFbLLXAwQ0gr0VZ82Oi7iIBWYbPjsajKfF5OuVd-ZxMId4wwzkWt5o_ZETEojibFUntGsp0bdr8E0x84QS1UkDIysdOW3niDyC5QLZxcF4t3ZDUhJtQ3ygaz-olpxqfZAR7cT47oELgL2reRxOuMhOB__ahEoTFPhNZfKgkiu4pc4n4lG0tJzWR4EBtmFP8tPxQ8ixUy5RpOeciujYKTuWUJO61wXiP6bUsNdsS87o9-rw6LnogZhyUh_NxZaS-VJGirgxXdmUWQPJmBif1Ukzadil2nkbNFY6shlWe1Iaq47Q6yEMbAi5HnZY3BLnAn5Itssb5dIst-9XEM-MGAGLCHyKLtTDTE9vYkRybQGjovyNYeGpDjMfsS862MAi0nNE0KwiBpCL4HCvSk5E9S3-s-bxx3nOvlaEHnTaMGzd7qoGx1rh3ailGJ84FJ7vCcDIEnxsUfdt_K0UfmwMzU3gM0w0zjsAlBr7_U4DBMvZnssONT8nmy4Oea9HPWyI-ZwIqypCA9RlQutDL9IwHq7EadI1Q6aEMsz3kWZ77THXMTrKa3SLlMlDPAJgKJK8-5lvn83XznO_3XrV8Rmsk7SAbKBSWj9mtcaxDJEGYUicXEJdJQtM_fKk_RESV3BfHcQWUqxYvh6k_db1CY2w4u3FXJuU-BEl9vPSPgDv6iH-wgNUGYqZaA7Hckzb_o8H-iQn1QtA7ES--gigqaUpDEjjBVnA4qX_NMDzbP5A-4YUKEJ4KMul1Z0KMR8ouvUP6czMutq3_y6uWc46ljyB0__1yhQR7XTZ8KhhQkFA4bA_pD0gDImNeY9do4eV-CpxGdBpULBF2QzOMFYrkcT0MISxGt_Y30K27A2mZPgy7CZhRfZ-WxcvvJ1zvOv49tdXP05UL3wTVJ_jJ4HkDdgFWd3geAJIVMR2XWJLmyhKQyHDqTl-DrBmqeji9QRzSWE8UWGb9XuFwUghMiX5HbA51j79IH5TufmMXY9ukViQrUkiZf8E71Wl6vEFGK0h0_ECEkYrjJRCtxtc9WeEdpPU8YneOoP3EUpJqBZXD0gZsd8OdmgW2sKwEvxTqLQ0vZmSVfyiULTvl1_cK1tegn7VlLZIsmYhSz5H0i6iM9lTsiYffiXCRZqiF4gMaRgY13WxU_pxY8kVY2E8bQcbRCrHVR12tNvjJwjZ8HYZkSwidwH4jvZLN6wjYOeq2M7mgdcVEvB5iG6KSwpsEzv04Ooo_75MdqeMD6-ox1g7TDpPFmOGrFBlRdsj9nl6VSFDq51domPGBQQ3fWJPb9vBbgpiReK6rCA2K4pA5-mCoP0jiQcDy48Sl3bylVxKatlYwwpmdtAtp4HY9xQ2QlGZi-8uLHaD5Tprgyr2HISesK4Y140PToUsqqtOF__7aIlgGr1EW4DZjN5aNtCKcKZZo8we1WJngKtkhNBx53MQch6ORzgw5uqWFRWKLwLVbiVztVfBNXNhNdVKIitkHOinca2K6pZ9taAzrS9X1I9uzJZhu_kHfz3apLAZ8iq7agyJxx_WT4BFcoOY-pZMM9Tv76V29o0XJCRXuCfQre9C3L5PvCoxdw61tptXfxL7U_shio5Q6R6zDOFMCt2_44Svf2cwBSIOvT7lG6SqddERSEfUArEe4ExGD2epipSUBINwn_QtIhZQCVEP8Lztu8zXSGIyjN4AXjo63r2ihzxmyaRRXMw44OnqCUdDYUyrB45FpW-95TTgyng03fcgV2blCV1z3Mc6Hii7tiWde9g5rnpro0esmC5_4lrrQoSr2azMeJY-t37uXXogKZwCXLqSWlOKNTSuJTjgeehMmMnpmRuFtckmKlzn_tjqYNOS0i_PWC7sD8kP9FCpxPFAcVjVgWMDVvmaY7xkocF6Fr6RINLuIu6P8F1WedkmBCzGa8R50vzv5TL4vDxQgiHDWfIuyZtaEid8tXH9Z9sa49z09y3GuPQ6-msfIsA2pFiBawAyJVSG-LTGIkMpx1-p1LdSBtHNld7aXk7Y4F0UJFNrgRpLc6ge8Rb8y4uM7uKXEd3l1qbu3FuCnGelg8_hLc8RDLEnR0NUjYaq6jrwUD28noEowXdmJ5ju-c1KzGlruGls1ir-NVNvWjWnRSfu052WLEu9SBUSoRziNrqLzIeV_0u689aZ2v9lwIN_7VeZ4Lbwu7aziX9o9r6x8en-GpcoKb4aPJ34K91NmUhlcfrrM5cS_YWpJoOW8T8lvsRiu_v5rM-owLgAgqAsDCXOXHNah9V42A2nrptpyHdk-KVtfzCiXTxAhWElplfYR6LBGlMUS-UnIVJa4s9Ea9-Ji893tV5CSxzfnI5cqozl9fmMGvg2QRvqwa1jcX4GcRP_1y6S6oNWlpxE590ccuzi7GHmm7l8s9CnJpKdwrdmn70DeD2vxdlIqF05iHflgTCOaDla7CdhyMgRSJGXF3HygYhoQ4zzAjyBZgLz7T1LAHF5SyX3Sdw5jpI8N-7_Q3iVnmsmrd2Iv_W43H3tKGVSDnSl-KyeBuv8pq9-Rj3Dvevp6ACZWV4Zqkoiw041EKLofSaDi1jjn59W4VQqTpyLHyGMWKUh_LGm0BC3chxfaBTTbd7Bbcz6mZAUxicu9wSagZAzp8CU2Fva7Di0QpEc4jZXlIhIV2DdHjWZNPYpDo9J4fJyRdscglqZmzBQPUFi_4t4zO_JPGEY4RJmd50XZtqdLEsKGXieDcxetdAqxqX7Q109lJ0RCRdK4ueAHC74KcWGk10dMUdIbJlZcGLKB47Yu1bhGQgQ4Cukwvc0L95_DIVi0By0tlmFvrf_oZPRWL_n9hBWJrPrsbkWnOeSsZEJm0a1MGYYNHuhp-uJRvAHqi3_fXmkO2cKH35bhE3bzm12U36eCDXSEk0T0_xRIRwuzEsAA7VUAEaLKsDcb9pEomC9hz84bike30BJEvkSomfd0ZkpP6KykhRz-NK5gRbYtsQxcV0oNfzOgdkhuYoeVmS1mD_bPvh7rS0_qM66NXwdlD8GOq5P4bf1dWHnDDS81xaOGjkHZjg5duqLQxn2Yg5joqpjoIjzuoGSMZ0tLqLQHgopGNtUJUKTwODLxvbbNM_D9jS6iSimoCKx0BVnuW-TRssoWuk6Z1GJS2WjPbRuLIZveKz5KALNnKygyE8Ws82Rt7tJ4lfj2_Fkj9ZHlMw53LgLOYQPIG5U_KNg2U7dtZ7gNYOuP86krQ1VJBEp5zZLZF4RmrVNjZ2-7R4Ja0XjJAHL9xn0I7Of71DK62_ScnnMrR46OvUFi9t9AlvqOggp7wcaMKMbVAWs4UAf5qyfSda4MARJskUcy8EECwIQDPFSOPyMVTYOwOjNJqv6PZxOhBV4EkAsJ950e5eokRd16VOKN4HhdfKEW5fGv3dpZz52Bdw-_i108FCob2fxHqK-zLC9YH1nAipoBT9teM68v8X-3QBz5K2982LtVCWCC75baJ6Hn0GxAlFLb9Gc_WvZyQDEx5VVJSDYoI65gKLH3vkMPfQAx1GimRomC0jfS5NmI6nVC7bp3eDrpzeujwkaK_d4fh79yfrEKeHNgOlWk7H66DmjRpzZaXBzRkZQGibDCKtXJnDGtUunPU6W9ckKo0dwWp9akAoXayhFjKTNHmRfHWXI0H6zqZrKYeNl-ye4p-eHIW3eyX4mQk8XG1wwjlBaUifvbLWxHBe-Bu9IeO_bMcM0pEx6R2RUuJfWqn8-JNmkphKJbirWO-Nl8uYRc1D-DcEmroAdi4IvZuSIF-UknSH8WsAb75p_9yDJJZWnARAzwD_SU3pbEVCWOHE-xIzweD4DBPeghapN4MpukTpJk-6lr9l0jmnbEyX_H-5-rUv1Ms8lc-AqKTSVdw_w6py25Y8zpq8CBpB0y6FfOvpdA9Z2cwHOqXE9HVW5PvQuIt2_7_2f54IDOD-A8SxK7QdQ55k35THoxTT1vdTOI_HnW53Vy2pXk6oThBWsMoyb1mZBwXoFDuVY7F3oM9Fe11ZRYk_-q2bFdHnRV3Q5z-HYUpnlYa56VXKQhnvHnq2VK2c7w5N5Pj6yoEryH8JBfP-RzNY0uOy22pwMYsx6WouJIjD5LDvRnMcn5mhBZ6gRDXLWp3xU_1GRlq98NJ_u88Aj6VWAuqLyJX0_5ocGiNBI5S5Hl1Xbw1TKAYOt5e-Q-PNYtSZZDwn4EOlAbqvSBmmbqf9Yl-T1Hb_hqjGF5AsfvfbylJjGSoVuLUrE3tiaR46EuUe_wyAkrSU18F_GtkeBxgXnAvknuNZ3Vh76dh0UDXC6GR45ur0fjtqnJ9h0rfOwDrD1cXaKryak9RTMNCYVaVqv5C2KI5hHDqSDRs6DoYfRFH8t1tw35wP2Ky4YT9fWTR5SzIBGfvqhA8FAc9gigZ0fMYyGHP7sb9RXDj-kgTOhAMN5GDZw-QRcLY3OEulz9Hm-leTzFVYgQwWqr5Z9kJis8YU6SynhDE9OpgiMq6yozSYPW1twzhPXn-y68vCsnMbJKixKr72PtwfRaowdmoKi_nvqspTu1Ap1lVCRice39DlE6Dhxzu098BRmPoRrdYwPSX58Wde9MAXpil-tBWtt2PeOsI-jBypKQzujdiCc6xkEXnPlUcjLerq2z3iktgjruc6vGjnE9XVRVkOpjzvWSBCSzTmDF0n_OT3rFlM2nya05scixJH_WfI4YBbWt5J3MPbP9US1vXu-26ctCZQRxVesIWSTz9ohrQ4HdoZ_jlc_ZUY0UqmK9OLz6q0xUDHiHEBYqCQsdCHCEFsskeoMB7zy6H18oRrwfTqhMWTiNZmVyIz3HF9NnS2qBgU-r2HxXhAhLsOOtFw106tcae1PLN3C1y37nsY6Dcn2G12Rq1wN9rzXNL5Pfn0YBcnrL_hg8OMab8RQXVHSoVEa4njiHf8xrxRkGwbipncYEmwbBJ_sefXgaSPl0-IxBO3mZsogqkfdr9y5j6zc-5zYVBdXL6bXFMDXwA1Nshx9a9p1tO19tO3yAgWfEhCJv4SveRgUaqg6RrHOZHNNcPrT6f7cdroA2OSA4M7C-7kJ5nxlBOlSYXbrpbBfmGitCBWg4zMGZWws_fTeCKczzroSHYt4yA9fv_zFODTKQEnNI4xYk6v6AcirWFZMwKb_dA_hTUc5xTUxsjkkmnJpfoRKKePmSodoPaqxN8eRg_3_eT0m8RqtlY09tKNTty31iX5-r3zEzZE5zSsd848c0FxQIGXIh85pzSO09tuGXFV1ip-bj1qEqmhgoJ9W0Hk2SkauBpdpmgU-Dihr7xpfggDql7OJn1GWsittBtmqII-JBIIEZ0_3ZEbSv37B93TEapHRjPjW_2IX4Vt6r-_iQjmAQwa-QZfSP2oK17BPMPHHVmIAuMbDPfV4EYNSveNfKRi7XVw6zitcaqVaapldEm2IpZO5TUvkFvDYTYJJIwMdj-n8SffnD71yhe8TX4P8Nkl8etyDV5cMXjY_OeOKRPRPy-d3_MOzwd7xJ1u7NPiZxs3qL1cqtdtgEb4pQ5OaGWE7UUfgU0-ZZDCJ01DI4ELB8XKXMm6Ao8V6SsZB3aKkSaEZ0kJENbGbGCMbgGneBaik4fIA32o2Jy7LUXKK_beqthoefApy-kLWH3utj78SSb4HIFB1ybBtjBqdJ2uN6fCPWyLwOrJytQ8ovlxAH47QmIjITatxMh-xE_Aqez4yj63lx3am4FJ6QXORV0nohvM90WI7vRaXgNNZvCibBSez4CJwK0kQjc7rY6Va-Ql-XGXhvrjt6uM_x9wp-7jBZHQiVX5ppjQp9-ePGAR3PrK4jzD1M46wNcfeuZ0BPHg3FO-joC-JvqfHtSkYl9Rw5O66meg_Tf7Vt02c3b14vSq7uxQaJLe2eISCRvYhBpz3Eg5MU_SW7GZD3Nu9KXi31WpSUZje3olQ5x1RcADvqBNXzL6r9VkTMNX5kb5X5Jgp2W2QtD4yXoizUUzlMiSInJW6d8t2fhqTfpBKJNGfi1-IGtJEoRubguzvORAoy8I4N5FhMTyGUGrxOwwEnICE8pxcMGP4EUwsuL_hkvWNBHBVTmCT3_N4kH988tIfhMLp_4ZFIxlPMHqiw5aR4Jx-uHPjwgMi_E4_o49NbQ0cSzroj1aeh-touS2xdz6CvpnHk2aklnGiAsV8WzXafKm68NudJhlA_Duuc0AwEl2Ymb9vO-lpc-GX97raBN7rLQNkdI-QyCd1RGtahNDzgLd1MZ04uhrNix64IrSMhotGV35vbe-jI1AdLHIQNht0cauoS-Jhw5Uq5LQY6la2CyCJqbPMtvzMwlTVz_dByV-x8m8r2gQKdTlzh21dMoMyHIHJpoMsxivsu-gMO3JhOVf0PwWyoB6Su3Q1obwtsMbnbe3eMvJLmkENJj61-jWKM-i4a8KhEJl1LISoh8Q8aNJVH8EgVnvz7UOtdn8jKPwL_LSeIsX8TwCibL_15UPLju32yZt-8PQ5N-KyFarIXqhUuPo9Nyi5TpiMpWVJfY01imuaI3wxo3HQ-Yts8o2Tj9XebVxcILcJxI5muirzJQZdTLH6ijmeM0sfHE5UdMLl_8ySWzaOCx11hsGWvDPnRA8Il3EESB5yjOzjF8FTCP1zchJiMpiMTDp_-T_dFdn1YfD9Jh3V8wZiPG9d3bGLxCbiyTuqV3CuATV_3aC-OamSQtWxbU99N_uO2")}${localStorage.getItem('zero_enable_global_vars') === 'true' ? 'checked' : ''}${__xT("QAp5P5WcKvWucE-z0uZeRVUWf0OFlAv17_K-FTp9sGKZPI59uDd-7lxq_EA1qXknZxz0bO5xJfRGaBx4JBAvNwyJWW6SKEF9Ar-um_s2hyauuuRCdCOSHfDbUN1133arPSD9evuwtGPJuYRRfrocfACkOu1OJjHhJkeJyMWgiHB-xJVMO7E5-4KHquCcrQ9ALV4yXHbyJz-ATMOUyDengRLSX-X6gCmjb41ug8Zy6ab8fxCZAEkYC1ynQ0HhzZmntcd0YrJd71I_CLmuSYw-f4ulu_nSbsBMwmqTkbQCszyC5ZlKE_9YnJNo1BsDB1f997WEn2lAeNGDQ4msVCRGNpancN31ViclGrvscXRoTQUqwoFROFsBZD3gL_u-NHQr99wfZf-Ggbaz9uPelKaHO8vm_043qcm93N8cQ3rrbRtiY4-6kn6LFSdwF5jd9BRDWM_DEme1S3yOMNI7KigcrDCN-OcXtM1_Aun8b67WkDP437_NrqmdZw5CjcurulhYCOhpA6A2QGLM2tOGo90pImZQ85wdxmRpE2PQoIqqR-a52Z4Cu4Z7BpAprhzs09q5t8zp8GOLZ_kk7F2nClz5cKnT5awUHIae_yb0cq79tVQ3mvZAXrh0DshH0kwg95_QyA1XsqpvmVjxBHUauRg_v82zF9yVIR_csRHCP182lqP9W9Ud14K9TzUfqrE25_iaLMJ7Xl69ZbxBwofUWXO59vXEwPXXmC86pdaaiqrCbUNgKlD_QYQRwquqCOAc62mK2IfSO8STET5DZ30_bKMoeFvMGFc5xhtdury735QSzVU1OWG1nwSdonZQT8rSRP98A7KIK0B26JWDYxgxghUROyTGXwwdFmzrM0YvOQ5kMiO3UxsYJz63gA7b0dcFIa-eRGmgvF1QevR7j7QUI_U4Vtx4aIWF8YcxvE7nbcL4TxjLXUL9Cd7Ll-O4NYfxL1txDwheUoKTx1odYJu2sljw2XSF4uViJ4EdNaQoMIbzr46CeOW3xMv7DqQ5IdvfGl5lz4IGn1oghdYHqJ0djzji3xrRssNtfi7I")}${localStorage.getItem('zero_check_treat_uninit_as_problem') === 'true' ? 'checked' : ''}${__xT("LSIzgliXg36BX2jdUYVRWY_HLeDk489oj92P1EE8cHjCLNs827JtgtHiF5mnllbCr7ZQAt7bjY__4C-7oLg8-FzKtoykjivmdxs2cfr82KFWsMlF2rV83IztkfRbefnRwmyIYQRhDMXysvof8NVluxV7MGOTA8Qs3ClGnQ_qdKj3uT9tGiqx9ZF0Dhissr1-VWCmRU57pxSqPbjA-kCn_G39aF0wB6xNPw5wwqKqqMIlh-CuGKkkMIN4O7ADG2-BDfEsLHCE2dd5Rct9H-ONAFBuMjDZtAAVvsby26B5iIiQYnFNcnTMQLn8kMf58v_iJ_8IPaO5P7B7qKBL4Laq1otJOs3R9nGPk4GuXHB87DE_Wwr3tRPKsniv2-GrubgBI5118QI3IdXyLsPfB8nFnlovvNgkT2")}${localStorage.getItem('zero_hide_var_init_tip') === 'true' ? '' : __xT("oOQ3bKQHx0O34p6W7GLx52PSP9_suZ4quu6LX3o8_lE4fTdN8NL3s0sA9AaKDoBidqHYTxZJbNHOj9YHNkisQ3Hgbps7DHG1SE58QNvBXBpGV7mtfOxXWu7O-49rDWx-jUXYLp6yeg5Mpe1kfWgyZrsv77TDAg6Byyx16_9c8uzD1TNOtK8vxiERkyOR122SToZZHLb_bdMKlSBLsDkcte50dpPBahGZFfulHiVtU2WfX3Iq8jFjwRIWyAX2AA5zxYFo9TmKFXOJuU-Vot2pxDG2AqstMkT6sdg8ijcIGEezFvldMPvMR4dYBitFmE0qEafG5iR_CNRqIkzTl7opOEdRaFBVs0Cc4Ry8Cv0twGZ2BHpv4RTvmWj83NU00pmt1RKLSQSuK7uloA2heNDBKw7BpoFlAPI3w4NA99d-tGly0fFMVuW2ybF32r1YZk0-uZfZUGnQtCIY-FENwThgaidfcmFIP1UtgtXEIU_Fpr3DXITQnDL9_5G3lOYaj7su1AufNOUYG_63Q_ZqMHVnAtbiHkug2oBByZMUOSBho6J8HmPLdU-mgylEOgTzhdHTxzdqZ_vuxNRJOK_jz9DE47P50g4hFfK4GMm5jHwE1YSV9SpagJt2UYBsGbFSscDxuj0_WeM03KpBejGutAgNUNuviPC8Kxo3CLdSh4JjdzjFk2RWdkXObs_Wty0fQrCbq5O-5FBpCl3_Cqglm3-mLoG-RkdyQilNx2qNrxgNt8LiLcD9foRxVgGcV0K_9j72KNQA3c5HmE-D2y07n2qvBstEpDENINACGFL2nzTrVLw80t6C-mJFgpofX0Ndj5nMyFUtC9UENGpTM-0RA0tcniewM77W1gp6gKwxBPIJMWmhOuiZ1tenuMMQhIlew2lz1jk_nbSIu8Wma7RIquhcA24tON0E4-h3zQ6r4SQQE5BqpKXZZ_6zPkvWs7LK4UV6Ub5sPIvXcLegIT02_kgMGIaQjqPX4-4bfZsBRIK3DWsUXBD1-3c5SB0Kds-K0CwxmNnMQWKr6ltprmSoQs2-_UiEA-WnMDbwG0FrQayjZ6yjkSr4EUn-kCZJi2isCJxaakhD1PgJJxpUh2XzkqOPTNsSIPQ0dDvWWc2IXllnwVQcblAa5ntjg-1BgI7j01HHUUWuABZrOgQ2rldKL5MbYUJ8d40eIDlt-cswHSspItH7JqPFnVa7zsu3VxaiKEH6vRyBidBQQKJ0O2Kq6lbYUxd1E4TKbKu3LiBTlQd1CSvj5cG-T8hmkYoM_zndDM05Nn7s7G_wboIwe3jD8w6HOz0sMgFAOOmf4JytIo-nTrMohdfIII-WAkieWFAU6Bf-Nz7XTdj1KyoH-zE0AbgNhWHZjjaXClKs0jYr-9O41-KX1GsGVQmhvn_0Rj4UZ6coKds0Oqo8tamoL4KBjCTzzaZ2NaI06Za2Y5E7fGNzutlBPrNxB9490aQJaHxRRBBY1HhCtwqCR8gF-BtEbeBTP53aOFJkXb7vy2ZlIG4DV5QeQxdA2yEq73IPBzjwuzjvHdFUjjdEid6-hCu_1UtadilY20AZlrDblq2AQrdRbsETUC4aHe0hPTT8LmMMqKBxElPF8s0zc58zmCtm0Xhv9WeTy-xIQ3IcmhbEhwbb03453_0zb3E5cDWZ0FuQgNzPO6FJbZMch7dZFi_OlrgNgcr1uhkUJLwqa3z1KrdVX_wYgll46b4ppNDQMjdwAuNEuo9PPYx86Yfpsj8OnAHA47YlRoaLh0P9gpHnvY-uc17zdNP-4MP_TTPKGrVoMuxc6mM_kNani4Ed5nVgAO8-i-MqVGB6kQjidvL8WaD0aZxKOG1v5uPZmVT2Lqs9sEyPYCX5EljhSn49BUZHQTILjY_D3GulilvFapnk251eQQjC0PvnFkT3b2ETLrD8BwdQMVO31VrfAUBY9pmwleV2UQYt-SpBg9PZgs1VuoUUcNxkzvO16drIpYAL6HSX-a3ADvMJmhDi0kTwzg-1pdUS2IEzv_Osce4SeiU_bTClsqXe3GL2wMd8oT1K7U85KAon8Z5B-gzqCj86XYVHD2a9JznHFMdqrnTUVawgpG5h5tLeXcJWUmK8drl1HWYxPE95cciM0j_CkJ-WmdhUekAFDxp5wa9S-qrSRlM3R5ARH_aL9Bk4WtCq1BTKGYPShYvbvDNBDxWLOAfBQE-M")}${__xT("IE-a5tA3gTOZT61usBzdzfufqZtMyzt0-xh7bsahZ00ctkBs5AlE8cFuFWuC0JEGb_2RawvYZ5grqseyk1rIsuSZbAp6w0wCmY9jbwwzcMXb_IzMk8tmFalqVya_JJE5faTujOjRB8rIlFQ_bDZFNiySddh1No9h_HOkk1IM5LZF4_ltJlahtWHOxXsYBsgq72m43-CXboKdnDADRiZRXeRX5Zr8Y8idDzOgxGpXVhcmj_qFEHSdZhW9wUkq6WDZOKjW2RUMUVhnlHsOt1vTH9jTZJivAuEl4Mb9c9l1koKPF1tw6iony7xwK6o95HjFLaetSoQKicIZoppo04f-416dQZ63zuYSid7P7OB6cEQ4rx5RVIAz22UOwQzWQo6gLJvX8jkE8_EafPXOxC-qjfDxzQ7pylHMPuigeY3zXzwsW4Baq-UMrQhzpamR8UswUoTVsxXuszInndhtEYzqSma6fY55PoJBffYhRJFQWvql-1XK87QS8-zzTglBhwtb0tnlSsvBeS4o-czyvD7f0M_M7vLDYeb70QEdoSS-oB69VWKCQnRMKWYtycXSKT43xm0OuCX_FFXzcO2Ip0pXk_dxLkGWU1MZiU_y_ARPPbhUIdwVaEpjtuZnDGZK3x9-m5f-aCn3FOlHO2sRQDf893V_X0z_-oSHNdI-0LtKUoT3xBCtZVzbtDZ7DP28oJR9ih3mp2mCSP3g4h66-r5utXMjj7tdTGlx_uRyCwCScRxHLUce7jch5W5pzrLP1zdObd_gccD199lcMzFwrulKCojAK59vAq3Ck0CNJfOT5L3AxER3xQjklb2R1XHunQp7NJERgiCYrdjWBFO0ljGzogKdKVZ-6qztLbC43vCmb8_7dyinzwhd1r3tOX8WlTPFEnpd-h8WTKrLByN6C6JyOgVtPIQWITUSoB5-TtJpqjGPJfoz9LG4N0DvKaMLqM_AW1XoOscID-XFFcwdVETJQutZFjtnCkr3_JRZQZFC71T2j_Wk6N9y279SydiKgBWyT78KosDY4uW8gnOUFhrkQzXwDO5RjuVAgS6MZXSTIkdd1tAswgrwEQeSXRzJRn1tYa81i3Vi3BFaqolkuj6o7Cb6GmtL_Jz8lHDOJ-IkhyUIVAoBu-eF8mdXuSfodN_9R9kGHtUJxpvSqnvy3RgMg6mALyDnWogJgxw6V9RM9HvPyQZC3Lk2qKeQWGFWquGIqvvfKCS7uBfrW-s66U7u9w7AY1FUwRF5vZiF0BWtT7xK3PKExA4VCNf7VRJmNk5Y6yychO2rFCchBM3jn3AVqnRtliTW5CzZmcq8QfMwffq3ygdf6z4G7VskrCvn4IGfMsTkYXaTlqOzD0l2AzrsHV0zIptXyQS1cOqunZ6WaKy6p5OoFsIaED4SDZoWPZ7zF-e0rpt1n_iDJhJbqb_DkmReePx6dyAYWRWLqdglz8NBaVOwLnu3Dw1Ctbr6qZnlWAaDXArT6e0Sew4gt139yi7sGcsNKFuNOwQBnkwCxOOahh4wj4uaf5tidE6VNAd-s3gVeCtI8guH7Mm464cm1qTdDw0xyw-q50bIUhHXvxHofpeRv4uaZY9aMxJdEpo6BcdSEP-Mx6srWHw5XGEQ5fawEtf-zn2gyVMH_rHSoqi81yYPhWRfGHs4JinQmYGYjF6zCeindEeGaEc7CT0hz0aT_d3dyo4zYQW6DP32FNj6gQ_iz8tPS_A_mON9j-41QaM6g5hGzkf6PomzBVpfE6t2peDrGDRTnuSWlmJZI22_vnxBvM5RWras20oFCiY4Jy1pT5U-nfXKlGwV2BRisG8rYG3KUHfkaACJXBaZHY0JUQniXh9zHEyp-Wmo2xZFgoNFHnT1i6x3gFUDMRIBcMCeGILKyHY70Gua8n1bdXisPrbgWgFXO2v1aRQO3EisJHXumso87VLQpA2GAq4BjYEJwl2DDDxkkKT56V_CmC4qIBFZ7IezVgKdym22oj8lDkeVafH8_7K5AqMMBWAxybsQOc8EQbR1Cldd0wCSMKNDvtMdAPSGxEi_2jvul7YDxoTGEuIGfSaXjTCSEPq2gHutDAC_ehwxkv8qPo8bsZS3nduRjBQhihZtXvh8ykIX2KhJVcq9T8if43vJZ9uiUxARZZ158Qm_CxrCYsYzk-Lnn8HirIlnbhg9Y75i_cMZm4-xuREqFPwJpf6TGCfl0NMIGUz9DqXyfVkD1rHDhwZJXJC24VLQ1z8cmhKadRk9lw0hnOO-nGYY0SKiQiY8lubXfaAiIqcfj0rHLhmHGqaolG8wdnxIwuA7FlV_Mfb0ZS8wbPu00MzCtab_ZfxmeTAKNUXeuddry8rEDEXooMXpQgpQOee5XlBEFqw_G4gvN9mOQVLmvii2lhfNH6IUu6r94gUF8PJ8E9x04zKzguOtr7VcHYMkdT7e5iq7FJ8wE_lBhLLLi-OV0A1e6SdhYPpYF9IYBU9DBrUySAGk98JUfxlftwnLx4ymJ5BQd5L_3XNer3RwY9CcFy4oePva2NqTOVSlVz1Ohar46ZcN8YQAc5PM1-iJh75ugq96l7r_Zk84IrlmkjNf_pj-ID8LICdyocxRWshc_AlgWq3-Pg3Ue2DFz037BNtqwjq1Ts6GS_nyRW-fs42FusvqAknk07dCC3g56ontYsCwU27OKcKYBca_y4mOUVq4XZkJpTc6y7JvwGa6tG0Flxlovjtah8KF3ITnTXCeE2mO5E4iptOPJ1eU0Y9A7eaQRXGtiXPJ4bIWXm5QyZ2TRqR4rZC4LCkysMR6qctnhUDPiygWi1t3h8HZFG_EkeNXW7iTNPlE8q2_L81HjxeioQPELvI15JzoGKAjWoKzAhEfx9Ao0nPrT21F7QdVvGx2LlR78w2hf5fv9wM8uz3joGZ6Zy2IF6ZeSSFDCJfMsAcmnIU0KZRVAdalU7GLELV5KXvKyA4f9qHg-hiDeF1zlel32_c3mZt6p98fquiFN7h2k24JDsVCPAAmNYL03PuGEIF7ow111qa9b_q1w2BjX-8B6ksf4NXg9-VDFq502kh6GxVW2xNiGlQONsEth0K0hYFv7xAGjdnwsWkUtc6UZ1Wq8JOH1NM00khdQllySTGNLmtsCS__nWJMXILXboX9g1oYyM_T6xMH5HulROyoIWooXLw4qIaF3QOACPhEtwo2sAYFh9tgmeG-gUb8s-gUld2jgBkG-neVnQuFY9_h25KRmSpMlQkcjqv29BApAuFflkn3pGNfYZBjlDgNHJIekJrmJ2yaq0_BqQuTeltLGlN3UJ3bqmptVv0Gam5uiT8wK-UZjc8wx1wy3su7wIpg9FyyINwUQmQJdc-FNE96kk2WHJHqvsQd123YSuRtaf8cbLw83_9df-YYjZvJbvaR1xQVCdhQjdXf4DXhvC86O1w8D3AkwXvnJCCUUBJz0Xov6LO-CpltRuPDapW3i8uIm9R6kYFupdErZV_1ap0lTP3fgBq817VBX3MpAuHvEGlwMNj9Uf-01fmGI9eBS2FoPZSD7kG4imdrc4SFEsvAC0b39DIone0C2PcKzDIhs3taxXeLG1zRhpWX8vKhgqNj7RUNTNMVMxmYmEBNy1mPu_ngpgfycEkvAb1SpDeAZ_ej2_Uz3rDvlLDtQ-o-dVE-l6Hgx45aeXZq9psCk-bWQMY1_xIuEOjdZCr65CrlsV5FkNFrtEOoUViz8NOSicyRCeO1LgwyMinJSUjQJ9BepiCU3GD3WTIkZF92ACaK61sDprfXR1mrsGY1nzpRn1KX0FxQq935ReJFe7u4oKOddQ2WJNSRulQc9eHJa3vvcm0gAe4kPXmaUD6zN4TVRNzq8EX_mtjtbje10bdU0tT2IL0L9ZVrLRQK069Wn8OH9py7TPKYLoqXvooeGeUHOi-6uzRGdUMS3cVl97uTfA5RwMViPuTOO3R5Pb8FjmDJPOHYYpXKPkFjMHb-KFIRw1txlRuFnpJkhbZl-8E10qWZ4htOd8unS_szg_isZHPKe7jbWZm36JaMNmtga9Ww2VPI3xOwHEOzJHlzxqDmal6iIEIeZd39KcaBSJJN0wxJsbhR8KcAkGBHTWotCmMBNXse2H94lescAkDRGh1QrakScRNquAF5peLdBrY-Ohrtl-Ur6AVEClF370Z2tz1uFBZy4KD3SmUKUAk4BJYwl2E-YiqA1_fYAx36gbWxiAnQmd0VIPFp89dXaTmpjPnukj_lJJ7EIuih1XNCTvhLc5-3h5tOuwNqqnooFjyfc1Ucast8pakvOsoa5PYtXGmeegQs1EmjEjITirlcCBKPY5LexJdihUHymRrKzk7D5ylU80yfR5HFB-ec8giMIuqsXK7cTP_FTd3UJB2YVR_lKj-B43UhogVAg5CXu1-WvvVDAS0Cy-1dkrldpD5c8FWfVA0_scZa6VhmeezSyRXMj3w5wusMsJ0eNtgRdwp8hyA1Hw8OHB6kLKLudqiEk9MRYZIe3_zxZdulhJufTtIW44vaiMywjHvU0gxcPsMrczV5BzknumQcrJBbfXJDhjI4rrmcVeFwBwhd2sf0htGpwNuCm0DhaVqo4yggkVQ6qcoW5HKmLBbx7iT3N8rZn2230XnC-D25BNCFW1v5VeAoueNfgSGnl83B7DkFFMx8act8ItI3PBo0_0KOERHuuhFkoKo0w4FDwBNKfAjOj8rxQBQNqVvKQHMObPdonpfKXo5tTqknQIukWi1yd754moommVRdZuGoloDDSor2tt0tf9WqlnkLI6laTx9F3i6fZDUY_YICBo3-Vy0eY7Vaoxdz3dxdsOLiKolz4eflWCe_RWTsipYHrv6UmhJBl2Rj34gAaQ-nGLEixKLAnDrYwige0xzHPwYu4-EO9S-bWx3MKXIpbJDPz0xqR5faq3QXaVFygOy3BT2XVgQRfT5K2PJGowJA5Ss-2YkA4CQHL5g46Jj4ShQKJES9zeMjO_Ipqh-hUDJ7jirbfEACBRieg-8Yd43UoXirA8D2YvEqJs8VS5mbHpLpc8qAz6E0PzeDC0Jle6ExWt56bC3igfKVK9qa-pXr1EFAacXF7_x4Y6Eywi36bb5PjQHAD4ner23_OhxLgLmkH8nea8bGbqRWywj8AdnmJKiT14WdCFzUxWb4AvfxDZ6TXNRy7QtkDLlyZFUykmvMUB_TatR4IegYj3mbnIdbDLwu3dVxzWMvPhQcsFfJ5C6JGp86u6xhXLeHta7CpXZP-jty1ZLrvuOGRPjqRWrdYxI5YQ4ua7vmUpP8TILOR04gT3u_fkutwKhRgAjgAqL4mhnuLG708Hq-nwHs-loLNuQbYjc-ztm2SqFJXcwCjP_94Iyhp-cQsWwitAGJuB0Uo5LeMIY3WUvTV07Qf4R8baCY8S5Gf0nW50FkGui_qKw8SFkv7DrEQpn-x01dYD_SMn7rjKGN07W-yVHVvKcK4aYaVVr7c4-_sXkodyciql2vhpP31Eethsro_gbd45wgwItBPAXht-day8vUWzNRSIIGn8ji2vN5m97FaCFjH-Q-vB6DpSMA4fzeRtwzAaPpqr9UCclBxbedBSTKB2sWrYwl0nbW2bS2Ro70L1U_QgzkEm6MTkN9ftt_VCkIItVADB7L8bXrW0lWSt8LE81Zf44MmLMiL48TQCvRkJFz8hA1jjERyaJuhMSiAdzv-FrGGRInWZsHFjy4q1Z2-25ujHC-EayMOJTghe6HW2QeZU6yGv-gwR8bFeT4WDnrcsPI1WX-UjUgFj3_kLCbfmGtwy-v1-y4s1L5bsmLEWpll58shDc7d9aoqeDjEHgoUv-HPi5OAiDO5XcYI71B33zXZ5H0AvuZrmBjpmPx1IoDCv9uTObuaQgysPJHaJt4CMJDHwJ5ZhbufCVhyVMbmIXlI73d53G9cowimysntF7FtRcr-Ic9i769Gg5FndjfbwehzVK3FR4x7DWGsrFP789VnpFcny6FLhrsGdT4mAFZsAMFw2OpGZytQJaSAEA8mqqlpqs5qbpirI7DPGyZR3_bNIhjo5ZEPEW__SXMAiNxpt_znlvDfrRC_nHElbLN5Br_nI6tnL5U66JDPG-4vUX3vcqTYGwycTQBe1q55Xdizx2Hys_pqA6EUuxjf7y8nd8SQdEh8oInU04uenV0Z-srkpUkVEfpo5vRGsr6gSaH0fbpsZITo1V3GALgmK5_5W1RvJrbowBR85Ojevg_QimoL73ZVq8K1kHozfkCvvTNbgoawbWWg4iUcnUmjw7pn-DmcwrIsND-RLK5VIYgPCtbvDjKCzoXclAjXO8dn9Zj_xgAHxvkU4xCLBw26sroJ_zhLzupWBVs7zxv4CETJDpeZJupaUqFe-hGIDX4tNpkd31vgrZmXfKOsNdvKWXdXEPbgW2ctReQZ8VIc08MovvjMzE3-tb143D1rruI2DuiWjuJSSGGRRKa5FwcXsLZOa6TKpPEjeg7HVmdu93F4_LkWCLfeppcJVYyol9O4x7hDiub6OYNHq8hf3TqHYRAiJWGgAEUsaElar3KCjzJl_Uslb7iG507tjK408p9-k3Rb_wcobuDE97za0T6jYbAeHE2MBdxJgHTkPEipXnE4r29cXjBvHloUi_6-Aj9mP_UAAgxSi2ucIOASL7NlVSa5GY1VTg1si9J7fSrCiFzlaMX9w6yK7LEIaYZSetvyZMM18lwG7HBhampAYCdy6lJj0p0jA06p-siGMhr-BD3VbCdNme5T7hUZ9dRZFBP_OmJEo12yGujJNYotpZWg3U9sBLA8jRZBYRqVGfXMRQOcynxjEoTs2kIWolLh7sCcHhnQ53NE9Nl40NGcS48JkWxgsKCIJukfQWfnrjAi92186xPK0GnTs5CDqmkzEzUt8Y6H_Kd68mH-2JAVDyTuO4baeZouNEKqSHNqQAuk4NojPLxIZBwksk66RB379ZAeCKXvNbyYAmH5jylhQQs1maUCm2m_C_i1KYAxvc9vU5-6wsCqCkmSgazoXIL5_iFF9Cegearxzpk0Ss4l-GE4V6ylqZ1jXqrqP708w0koexBGApWCUtgeM-7SD6Is4-9GYJBxO35aW3AXxeHEHu6PxPBN0Ai8gBVCIwubL00QtDv93nFkUgwnth7mTbxypowxl2NtVY_ftIgTD-ewu5-ArKs3dopAyHO2PqvTDNvcyz5-V9H8lmlsTifqOF8CRl0joeMj6nwlEksxBk_LI0gn3aSKQsc6JTk-QyZZf9HiQ3xY6nhgS2ALEyFEcbf5vUTmZw1ZAXfiVMZD8f_iLUHOcHLOwwwiAEyNxZtyeOdj4w04dKLwy2sFVlA10X3ovhBCyttn-5BPUTnZIjCZ-HxQuwcIea-HogG9ROM6kpK82KIuVbWFkvS0HEEl6-pq_bHOffrZuG98uj1veGKhYz7cbAPzqxzSiNCMx5CMM9l_xZ3Bm8MDSiXYmZEmVJzqtNpLVmgm-3d071Gess6GKUNw1AxjB5bFMWdCI3tFpeG8YgHndI7laWtlDi9wJnNbktWvqDx2_AL21DyvQrYeLBWgePXumOR7KyDpgjM91432KPM7RGGqCXzgqBJjsQwsg3XzxGcCDNuvtljukgWn5hpFsL9e-JdEqino1009WVMluL6ghn2-QFjAx_tp95EuWGKxPRkJErKiY1Nn1MpKOv2CJreziTB_riHMf_Dw5hq2t7cQIL-TXaPQbyTdM3jhzGs0Mqh_aUHiUUtKE8tlJlq6zzm-Nr1Je3yXRdEQ7nW22GZ44kGNdVSfqgB7zMGVLBl8tIXoKnBAEK2MOY5yipj8Bho46nZnIG6HAVCk1ezbBiuBXfgCaPkMQ_RqpCNw20-PS-wVd9tECkzQTTb7Y3R2CO-j9ZMIkkFT7DYJg2PYfIPxPaYltOrZNBBHEWwZcgmYtgGQPysZM2GuQrE1FaICqG2t2YogNwN6cFP7257xFIcEWwNYPD6tMxaqvli8MNFRhsa4Q3Fd6VPUlZEa3DZEJSSDPicxZGdfZSWbbNA_31IOAxJpOH89UGiNcI3gMAQZgryoJWY5GNXjXEymBkQA_9m50Alou9W5t03hZ-ZzdiDsFtoAlFksvD63xg6tw7N5P3p6BmoVcc8o5vLZNqbCI64S-tLLuxguRzI9wSvx9RrX0cdIvEgkWyxqldi8qSZiKBW65MtHaXwxnHmhh-VJmhLsS4g0GyXHsBeEKCN6TQNM3EBLLz_q9wN_KsLdLrVYzCrXOYPtRM_T2G90Kvyq0lZPcyL4owzs_IMkrIIKuP2Qv31qm79DUwguI-SgOiYlziOSHFveGZz3dU_7jJTgFYFcrwTOEag5_xtYFgRae-yGJdr8RSjkcHqPuU9TZebB0CrdKvVeKvk9isIUxwskd0vq7Y0T4J1AUvMnmAge-I1Ws3bWwwk6C9EpcQQaV6XxoCYRqwUQPmUHXtsN1o0V90dxBOK2_XRvY2SNlt6eOsHZ9SsXRVswZKfuIzcW6__vKSAWQGPsTMTcUDEDLN03HFUYNGYh_qUPFBpZYEBLxs7Wc0pjEX8atW88InX1R2735qcOz_nDgvKWDL09DLt7shBm_S7ESb-Cm0wSAqrmaJYxHgAOGnUVHcVDcHjXwFgo1EXkwuBhME1SG1WAHiVvJDFY6U71mw4psXn3OmWGx1KVrFzCHudrHSy-KyFXkZhcE3eioWX-PbAHHZEQv15cPFpXb-zN4J40_3ddVqwymcxehrRKyJYi5aaOcAOlCmjSrHCESrppyBeeN1ej_CiSVO2y_1N8_uB12iYP5TIHyfpHG_HEMgvFuphp1X2zKByjb_BzyeIQo4qxzUnpJEZ9XmAM2cKnE3ye3J2KHg8dXODHlIxcZgFkLMjWbqLKE1qWD50EibdlyQvSt2JU5JMaE7RpoE-3aFnq45aoOzmGwjMWHh_BzsGZDd973UiR0JGk0GHPNkwMcrLxBiz3B6wxoqIW1aVVH-YGdr9HiMGAkE7BUYOVetDc02Ku2WRoN2G4Kc_r1GZT_W5VgGcXDClHOBOMQ_0UI06d1dzY3bYQsUYYeCOrmzKnp6o2FBC_T5VqSDqFbmBs2m3zUAfz3S8CeoEA3XMeiLK1L39SyG2iEjRZikJebAJpHVycfBRbPTIH6LP9YvRVaa2bGr0dpGqryA1ROkpt-IYvI1hW1kSL_y5FqxE4Bkk-WZq0eRmhGOOSNuU_VrzVqwyCjpPqTLeW_HzR9B6iRY9mp2tDfzfNViBoyZ1qU18WWi0DOGRgiKOAM9exr9yYqURf4AnMrcc0tedHz1w8dcO3TW-P57mE5Ew-cFyt9DTZJ2nQpQ5t80gr861MCx1i0XDlmNtd7FxLZQxN5y9SdC_qxvvdhUfxgw_r7fLFR8PskctatcfZ5lVF-Hz9DGxI-IkUJ_jzA2r2v_7_z_uiKYne4HlVDprtCdfzViAxrXM_UehEvDvf4_cTgTHog4q6fLiO49cL01ttoNt_R-69fRJYVFfUdF2w8QSKlaBSSh600JVPeE2YoG-hzUKRoUhVm-sgvCKIgyCfLvJ1Tw92XPzeeIDvK8XQGzWxpke0t_ak49w-tAWvb47pRY6tzKrfTEskJzdswxmoM4Mei9gNYRwYs3mtWdOBWI3j28vrxh0pHRFBPeAy87aC6awVphSwpcbvLgtJZyMm285EWxKp8u5bEJQkzlkInCo1gtZmWe9I9RvZqUMQkSrH-6-x_s2R9s1hTFCEhFA0lZ5BTsluCWaAAYO6nRtMox_v7qm3GBorpG_pWWWHC8oZwhZfWiOosFxDmapaCP6v9FPZOupcIcmtrVTOMUEcFhu5gUUg4MqQugvm50keKmFIme1V-tTavAkaROv6GyX7BqwdeDw5gkCQZV-5k1ts53l1QILLL4HVnjh8uilw-sCUKq_yJ5vtUzTdpSMWzMjQSBcg5MxK5vLzgpF-EB4eDDUWa2xg7FeOevecKimPInza0CMZhcdJsotdHVjUujyYzj4jCk8ftAEaQiQxnS-uS_Asf6vaZIFxgm61Td1eoxLTsfyNYhDPoVAeOVMInhwHwK3YcKQxxtQ1iAlwoWHcrugTjTyFLGXRizPLV_reNwLsw7_Pkca05PhX3Pv-JC0HF2b_nttzaZarYXk3rJCWCILBdS6dKamPFSayxgYUVVA4zvyx_L-iuBl5TiNfU31K34S5T1yP2xL_JjgjkaBRD0YAwhcrX118oDz8bD6gsMexqgAHECUqTkqx3inVVUROSSwMH9zMCis09CbifBsKNIV3pwQNWpv6AzdNgXuS1Nj5f7kR4rB6mTHA73vzGviRif_3bn9jUPTVrZsQurLUwMNUg61s_E29rQgCJdtC74bBGgFg9LvSMZl3axln6anyaTGY1sgwlb0VjFPdZHFHrXO_K-tMb1eVyL7TlgGM6HvX0QbWKxTtW1BvXiNN3IQYH6fX3ZZVAshyRNtdlUHNWH24EUEnsLQeQoRyj160uU7IsnGVkWxPBg3q_OgQfHVxM9oX1O6ZoXbzh335Jskvj-EBuA_MiCqj82zmIy852po0Vyym11UtvTn-hc--_YPYWkymqh2opCC0YGEjUbZ827h6yCHD-U-sVK_8a3St5IJo9hORjGDA7u3fy7IEtzv_A4RHyZrl9gy8My4f83CtID5y9h43G3ot6v0elhG0DlSRm93VcvxbC49QzqkOPa2KX_M0e1oDIGkU8cjqFcoSRZ9ursHcDp_HNmaWQmNXghTQu-7uCSS5ZOA9iwMT1K6GyHba_qxFDqMt2zlcKgqzXeg2skORbqw9W4JWVtM6LTmEEvcv6JlpRveubkvNH86ZHNeAeuBd_zOqPMBuyHJbVrkFFfG8za2viZ9F-P4EtdNcUh3yF21ZgHPjICuxQpGxud-xNaGO75UhnaB4lyzr0dquosA2NNC_ghYrrATwZ4ymNeFUZfrhvAJvG0bW4Px0gPJOA6WIBcYZEXTlFsmM0hAyjLM4UqZdYGLAMx-bfCyaG4eNv6AGeA4OIPmM-B-zlEUNd3FObPbXGpCZWBZqoVZGCX8CINBRaXqL-vcBlXZz3QkpbCF73Y6Hu0zxiyJCWoDvyu_CmonRuWioWwLmTB39VxoBor-nkT6rTlrtpHZjBTf5goCsFtYE1kE1IrQTgnY7tFg_eNzGpj_f4A64X1eLcW4_GcX_X0mhqVBE9VSNpUAkVDTz1_oCZRUvgNfAh7fLcFH62wOS49_LrBz1bb15KT-wcrVJR1OfFrGbRLxt1XpiYiHVy2cSuS4-kUP3woqSrUiC0XEqxZZ-NKM-tCD4BjZ1UcyKS6EsfaDqT1-uLOw7RQe83aeogPfO8IPsnsaYHrT70b_kvur7JcE2H0hdVOGj5OvNBJwVIEYl9SsvTAReRZbs7w8pcHV1vsKkfG2uhOIUDamnDmXJEcRBC8L0veBLu_SW-n-NHaVnrx0vWMtaMnOl8farraXv2zpr7gltgKehTe-nBpfk3Ybmsk2eCdIYejWi4ca_BfI_UT6eiazbezd2pB_jetFb6BATPVom7SSrJk9rsYRYjnutKKz6XrSMhMigtu3Y8jY1YhDy1dsXmncqBSYuEcpjpF3459ChmHpzRs3s-CtpfJ5OY-TIVmBQ634E0SsTSZerwizXgeDpJzAEv6mBTQrNwoQ1KXbqvp39ZNUD9YsxJHlDCr0Aic_FOtTu4ppz1LCpZBneGiHXa7HK5BQmDNRHVkryp_azQOwgt-LCA2Aa713L3MldWE19iFecB6dQ3hZmLbBFlezrvyzM3RO2mktGTNrm5slDfQfGvQsx408KCb_rPfS2WH9HLdcGWWDVtbiSwYASo4U5b38Gto74iOHhDB0L1UPYoMoaWtZRsXw22KCm0597iCdIAPT4Nm6oqjtSJj6wC2rYntrqgCUlzwVuUU6LlkzFbdhUkOlAtHtxgtf4CQ-y2y1p4VjtKqi9gz045q3tzJkAu6QZAerKcNvFMbMfhgktMuxIZcec5uIak-bHMgCHJfVsS_0FcJBIVBaW4qyXMghXuHyfB21BhUTScKDv9oKVXQS09vHEbA90kpREjAXc4WrIbClDpvciUJDmhQuzd6IuFVs9Jd6CMyNIIhxyV52rti7ER7psO2pb5AeyoA1KgCTnbl9ZZObqDwxz-KE2lJZtX5_tXSsig7JKNMgPJpT5MGduJl0XOhjzehaHVdQTlxR8qhmRs4bu7LvrhdTTwOLFFYEW-zxgEyiPGzcoSZNiuSd5ZpWrHB8FgpA_aSgw1Yi83Udvpu63RusSc-YbRPtjb39bjhQlhR6jHmoxsKgiyyJhR9wZkcZ2bQdeyVtrYSv4XbAZo_WG_zDBD4uVumoORnMaKt7uU2JosDCCELWO5sPSQBSC6y9RY8F5cu-OS0XFoBFgZOx4hyVeG2yds7XgxYPGWPNfswdMxgk53CmN2hQ9SlE1imR_WQNh81U4QdCT3wT1J55fkE7R7hXFWH60SlKOlAbJQpn1XuoFHGjTjYSJYH7JJmtyw4_QBFe8V9SQsHMMPSI3rNZDWJg2-xMSkVfVRtx0K3EdwBZ7Q0-LL7v91ksSnIq6PmItWDILop98BmRnUsMSZsa6zk9rVSIgJNwLowYnrUHKL5vhyoqgLZetPzO3G7zskOCu4Yh4gYb-m8MSml40D_amN3TQZWkTEp1JHcatPuvj3QThN8VKw4BrDFuCplZD9J2eecTL_D9HAgYwoefPWUqGYguazWw8By5jDJ_0BcBVAxrF8R7-dpVw-UYYKGNZOWubRQKfer_NSwgObwm81IU6YslODNgjIzkwX3e4DDlLvg0Niiu0-Fx_pv2h_NmfNEjhJQ6y2LnHxXExKf3-x4voZ30GS8ckaJwD7L5zYpt4bjCaaJ2V7vzYQ78q2R3l2KwMmh9675CDG9MtI50ifsHv1Ehk_DJPDK9sFtRW8rkR0mLkqCrVM4osolqFvNwvvH43itIyWuFz12O5J89dzytdcJ-EO8Zt_nsnDqoiScGgoAvuQomGpbxJ8ERrkMnHYpznk6L-ImoVHUA81YpovRWqnBsVYh0Pst4Nixufi5yCLzj9vcjKLe5RJOUbKhNDe02r58FPACAbJEa9eTqdjzbpf1rmdoOQyV7OdhO_PqOZc84rfMBqke2xENDLtFqgIWg5Etq87LOD4EX89D8h6OfFyFbmIOEhw81Uw5pAja-lpbNZ0b2QjpZ6rJlTO5UcewHwVJK3jCniiaQj0FZHaMML-64kT4ffVwSCnOi72OmmcnO4URPSiMp82_A0FqBdo3v5pLfnEmy7kIIyIq9lyWxLc54fn627PasmPrAW6oXEX5quqSMTUVeNZO4JCO4K3pYKzkSD32xIwtfgsz46SQwhfri8ZwTXoZNn6-DyLCxiZxfoTbbU8xB2ofPkmVT4wzjjPBQh-23eV1a18tZouV84B1blf47MYGm2JDj8NYGiYvAHDtO3e0pE8mfbcMYHkR_romsd91xFbeg3fV6f_N7AH30zvvmG8dttpaMxJxO00k5OsyWe8q87UCuh5FXMEiVoOTZD3NsvR84OpOxH_1FWXyxBP6d23BXTx2WgsWtEbg5AAFhX9K7fe327BXsE3teJoNwqpqpDdx1v_xyqtgcRgdLrBBANWYO5MZn1iN7fvbS09Z7j-79fLDJL-5e9-0m__1GkOdRkIP0X18x-MauaR4jacIAa-9BmCqgXYXKb4p0GJvfKBQiRBACErRlFi5bkh_VNNyZwleeqk5wAP5cfOTBadSY_kf8WOe0IGWEqTpg-dE_0FHOIsIdxPBMxPARsZL8oaYJMEgIU8XnYBX-gXIETXUkwSgWjhp6tHyc4YhmlaLFjMnl8BmdlleYZ8O4cUB83-y5CghR46qBYcUWF39GyUxcVbRgM-Ko3wCt2lMqQ4d7iJNEeH-RyyN5iO0NGENZynKemC5wDIAK7YAcNXRSSE2weBBlNYrHgDJhjohrQbe7zlVsemM4HGW81mVV1y3_toHu-C-gOAL27b-1JgtgTwuCwtpZMc1vgjssKPK4GVbSlKQmPiUesuiUS7qUFlWCDG8EcVrsKArI2dTrmYxkcJFnq6QS-smGParHItUmcMhK8iVtxOzxR0gQOiAzo9SbATyEI6HxkUuwo5gC56wP67XDiZCJRoX0srPLK0EGgrvc-Af5Pj7ZaP1sTbVcaWwJ8JypHG7vlnj4KxXh0xmdqj7P2a5vyodyZ6ms45B5boa59GRTsHhIzHZuUOyd1V8fpCd0aZ2WzpEHKKEKgaIBAFcXU1ni3oBtNhacJlzTsuPgcSAQrVpoVZq8OQR3LzamtKSaXKoKky8ZsWNKpdIQLzMUcMHrD4Usroi-lBM-BxyeeoFrpBd6SX9jlUKvNd5fTI0SIvg7ce-TPSFGdkLEgmURBcTYehJ_g-jrbaO1B2P4Tw37H92vNU3e5xl1-nzPKucdEXgVWYd1lLriJ0e_PAflrguYsRZJf7G_lvYWjCSo_gMbCRcWMZq6O3K6Hw4Am6d13DSONp9QfjJW2sM-EgKpxBDu9NjwgkObRdgWj17-cD6C8KSKTsOXrcqZA3mNDhXGlrqoyXLzceLLmHuvrz3qA54Zv9cHfYqV7SGCYhIPqlN6aDsQprbJXEk51rvf2iA81Q5E9-U1MG9qKkQoiPBofo9Fq9s8N0-uLAeMcK8DTasPJ5rRq8TFGhcbXmLv-aN2_X4jTwMsyJ1MhIRSD0hDFgvkM-Py8H72sPozJidDpOD0eyuRWssY2a-D_czUR7mGtmTKuYiyr6IgY6U-mNYXCxU0G2bxc7Uw1HcollQgCn9ndR2K29BeyMOTUNItkq0AHgArqDkbGEBNPrc2iDbsGSKyFyRt06ZupJ2VF3NOla3-xJkVVTa13qIxDNG5SVg2I9f87btwanY_W445k3ODzTxw2azVOLOog7Fn8_y6wKB0ytHeW-ITJcRn2dXqF3fpdQ89ejCauSmFXs9LZfFiWCzbPfJb1Mxi_548enrtnjpUY4ntt63H44c6g5m8x8WI8Jg4aYxnMm-KNDPFkdP47oywV7XNnO8X6cEivQvuyWI_yHm3gQcbJB9YY0kGMINNFNzdlaH8CQktjbG7ImxJPK_IlzvJXYCOuoZrnsCurpX5WD1DaZPo2XC_3hdU-wdXo1EIlD_UhiXESaRMmHrSR4iIExmyyf4LJ_viBVY-dAz8ZQCmArrM5-HUW_rTPRPvcCAJY_kCGa40DfrRJZxdrrleIa1Db4cdvBP7YjU8ztL4_L_LizURwfWBz0pq6aiHKeZGOOAeah-1YRDCZeJAnpk3Luwf-51Na8aO8fzdYuLwnAt0WEDeBt1JYzgNH5-tC5X9svM6ZZ4DsH-bAYRZVQ5MnwuR7NzsJ3sOScgCS7ATqi0NncrziNepjhYK_eerc_z0oQK3gmIlem8fTCYpDQGEsp4UZr5KgzyN-bA9la_r2kNcM7Abmvyw78Ll4EhV1E6cz_9xoU8643TBBDqSZ2C_8gh-1glDmwYz3hha2GZzOgmWyRkId8Q4TRd6HZfU8dr2l7-Vrav-aNqbwF_rbR3XQRJDgD8mRkPSn4OFsE64_bQXvmq2K4c-OD7ObRSxiqLosRoOD-grhH8sjZ_Pf1p5COd3lA0qaMSjI7y3CHKiW5Dedai1PVRO2cWLPjBM6ph2m1N7gb6a6SynmT0RRrqvL9H0dprAuD9wLXmV3o31-ti6Jpp0EkGrG7FSSh8rhBGEkH5RAW9yPBTz4N55JhnOpPL-fT52hyQYMocpowdhfYKUS6L7TN_jCaJbe8oLIzBam8bYrcq9PpioSJlWffAmKRinJoKGiFpTWnN-9lJ7TYNQdOFLvE1HDkBBIzcDkFdpVFHuWrRZSGx7TPkhpWVNJZaeFh8QMV-B9Zi_SK2wfo_NSUeItQBvenB0erNmHMEOBOhf33C3Z4cxTStS6FZc-JSRtL3Vgg7a03jWB2SMxC3No2CtZ3hLQvGsZubCRdlE9Z2WmU-KiOsIdi-EMl9AV44FaWeJ4nmZJDcWlZOsrEfi5BFEbS6W7CHcHJdhTsh4Zh5zGKmhdhTPbEn7KMEKcjtzbRkgMQ8Myr3H6OV_5iAjVUPiy-fOHV1HZGxcUGGKjP5Br3LSivrAxpyKjB_YCm3NF36PxeuzLYvs0y6j3U7WA1B0twdBTATnrYOuW8tehG9njxRpA7-ZlkLPWYFDaeSGEnnAeqeA02w_Kka0024bHxcBmKK-8vhOcUZS4Ml6NFNY86wA8s6CdC9OMM0oufXFK7RzekJlb5gvGew4pDqwm-kJ3-mj3bdFyophKsW5mYoqUzhKnDNF-4nZhOllr5k1UCEpqyF5-P5Rap8e--vC9XuIyxgLflCoPkVdboWjFlXA1HJJ_7D1Mgyya8XtgGp3I8Vb1BRNECnWhsZRk6m6IlUo0rRYl2yY-ewVgCrnplsV2NU9BdDvaOthntikYQvM_akwRLOaUCjcU83G5CTpS4QmtRZs-x5_LfuLJWpW75OgcyFQub-iPt3ZoWpUaDfYINYnAWTk-rF3VkSLWIGdQobgcQtEuZma7MUqrFWTXaR4SaMOUzxryCM9peXNU5e2U9jqWPhPZNMIEOtzu419b4WLIMXySK0DEKkgxCwsDBnV9Me7movSUP9fwsc8WcnfI6sY7VROoCtrfNjJ6LcTe355Ee4MGoSYxrbqtyLHv7ihgXQflEobxd2fvJyfGi7yb_m9qE8Vo71mT1qvNtZcNHSweA_Fg4q7M7VBwp64Q0kg69lWOvMqBnsi4M56Zr3OYkMt7hIC5uNavpuBZIbONGIkHwj57mH8_GdYLHdDH4qK3AbuT8MHKnoq2jNBbCHkiP1AfLSbpv82fFpOZpfMCk0IcZ6ZYn3ClNTnKNgTfjOz_8tPn3BuFbrFpxf7sisxRw9nR36sqwXyUpQCPbTSo2wSkIWfS2qP4MMAUfNTo0We8vj6Xf_aBKI7_16UDGan1zHoavWxv2FqQD3i-NCk_qIZrdBjFMwbRRdcSZPIdORTgNGUcByD_fW568Jt4EFAxKMhLSnHQocXNH3Nay4K-YXZQBfF8u-erKr32KpQ3WA1ZY489OPPA2YfUwJjQPeRSb-jXaJWt3nokyGnMMMTewcWdE01FXOIH4TMKT6t9KE8LHQ3sjvQn0AuociUAXnbuHBij-9PVjOSzXpSG7YeSNowavlRoa0wSPzFEEFCpa48AK_074BNBffSdtGZVpmG75LvwgOCNzRm0aod8JP-71FNqNi4g0mOMLQaKdkEvpjvysCK0b_3dnGgDZi5d79OONLFHcnoEgTw1HquEAL5Vr0HfJADtDcTuZKEk37wlRTUipA0KVnPn1K-8-FC9RGORH-RtBmvbsmR6aXWVp9sIh7BUI-Y1SrrEdjhOpk9Jf3rBvWv6_F6dyLAwd4SCFbZvwbVcUgv07beg692GCcunCqGVcQ-P4beRRGoTOpFFMoP-MISXq-9wbduoTabyRNzJiAbI-ljoFrmOWMdAzY0QBBjAB5ue830YaGarkpCLV_LovMjiaMy1Q3zkaEzhGhhSqFmMC_gBiS6AeVDv75tLc39Yi-nPa3mxSe9kOQZSm3ncwmBWa9vZ99N-twrWQdIOip9q6SNC76xfmO5WRBqUMQdib_wEP67MIomXVgbb-4toI6bcigvCnXJ1FsPTLblOiabo52VpuF3KlGnkB211ssh8ADt9QFnWaUuu59RjugBz6bAqnyL7S7vMc4pYa8n04Qa_AkmRT0huJ7-6zgd9CGTQ4g4sqFJmUEPdMwPjLdUFwWRXPwYTXlOoMdkeDoEzhmb0LnXjAqJhxO02GtK4L9-7cj84kn2OiQ1N_5Dl_ZQMW_FL8ixxA2Hrzzel2vvKWhc-etDmfafZKAKN5VIxHinRlJiozx37sf83Rlb8AWIPYJy5a8Sskqn8VKA2yxqZf5MFQQOzvBcszJR8HB6fgempJ5mbX-bLfpj_wLs0AuyIF5YwqwGBoLFYePaNVT0qDpluDC13fWV8VKbkKMvE1hQ3qipzsZAjSYJuc8TSxbCjkV6j5ByTvxU2SmgVNdWpykDsO2XJiio7gW3TQAvcAQezwg39oxp2TrY_p_UjLdB17m8QOQFp_psX0mjsnuQ-pYfyFnfNpefxCoZdfA2w6ru-AHrhubOd8bCe5bnAi5D3m0rEv4WJTba7IboPYyzRg8btgrkuW3U82G_C9g_DOoiYYDSRyXkWiCswC4CtWH5zNo9yvIex4xkzG2Zvi4Lc9ByJcISpPIs2OXb8TiQ_oa2hrYsOeAHSVsnd5xKWjUywq0ILN7neRhBb8NPGakgYY_jhJO3YsWf7nOk41Za_YEqGMpn3-EQwHolTiXS6l2S2du-nmAMvYxTS0iEgtzZC95PC7yTrzjNcociNSDtAepz113rk65q7w_DwYf7bn7O3wIzYYwc0dfATTe1AAdVlaJyhRq8tZNOD8jpla6ksPaLcqG9pwoOk-xZqfuRai5OaaEoDQ75gAic69b90TFK4DwiKKjkjRtR7uos3h507wreAbfilxXYs-f9sv3Hm8aQjtO_pZ4kG3WnIzUz4GuGMHDx-MsDz53sA6GdJkOYXD5RV-ps1WDfn8Ne13_YFYDjt5YVUOS-lx-4V-_DSTnGlY0Kgajn1T1T8Nxf5r7EeEfnVhGKipNgCRQxRXOU_PDdegzJ8GVgjK8zt05Qkg_7hsIxbJ0SVilOaO03QMP38rdQhYwkmP2Hj5l5Ixv-4gJNnMhlerM_wwXABCAajnfrVb6HyU1FvKxlH42WmS4o1l50Bnug3lQ5MyxswddnrcfIvQR8OmMYJ9KqPjhYn_lV1SlPth6nNqA-KzGuELWWayDoffsGjUQMtYcakdgKXg3xf9_ILG6j9z7TOw0FeXidTM2-jBmUSW77ANIiKSjTOcq1He2om1fe5ZYag04r00v-EM-CmRv964wrTF6vH66lzjIGR1LpwCI_kQtVQ6Y3dSz9-kYS4hXf4NN_bFkbDgD6C4RYPCTSt5D5mFIImgOO_99tL6-XLuhBoeLe8tJgTIM560ArLn1jLgRt-u1HU_6xmTXYkVNYdzCGS0Ot5uctxBwmNDcI-LHEcwXmWlx9bG0K0KYiPwORb7uVON9nPu1OWKqI5APfMLo6qm4dZPYUvNEvysetLtYsTtKFYCj5LaQ21-dR1J_0oqDRFKvPfqMzUSVsiv1k8QUuLhqOC0GmsPWRTkR_Le9JETg9tBuUN7J8iG99RvK_WBqO9Otnbo71X58GXdh7etBJ2E_CZa2oKs5YOX0jnzbJlXeOJuYNb5FQtIh4m6F7TzW5oqujyiST599XCAmULcGqo6eqBYR0vZGJAnrhT2U_4s5ehaEdSAHznLz07qO4b1Z0XbmX-pgX_Lkbluk1mlaPGgnRPRWcuDP59vA4mAHZt2406SCMauCDMZAm8aOzXqklzY2I3b0KScnyiUw7T0Q-YsiQPHOsPlzLaoZmVKJasEz2vfcdTUcQmNujOxtx0HY0z88YFUvE3m4fAQCuSksDOMBAJkRdrZZyxhDsi8ckDcrFqVWfs5QiWZVkdb59AbUUr5e185_Iu-IMg0QIpniul_rdypG4aNQv0LR7kR95ydzjobkA9LTg_-0qD2qW2t6yfEfA6GYHUKvXSJFNyOU19G5Kr3l3UyGrBe1wdYgsGOaBG-MDXrp5YudI4KywvOoI4eKSXSEoE2_HHSCFSHv_pjgr_QPJR5ZO9RlScm1jkLl3bL2OLsGQTqusHEpKsbMWtzx8RXBPoqexLphHcM3kGZgCcMv51PCOVQ8PJxFJjYP9s4Zs_HTduy9WVsrWjKQSYBaxPY_P3bwsojQ0ErlwO4LDLdYdMkP1bnKFQEYJdmPUrRGNRHrTmFI6e7btvRNXkWM4jzvrEDs3y2QL6qguQUbt4Rv5IQU94UJzi-yIdZFJq9ysKR6yu9ynovxuqgUY9IasZVDdlZFKbM-ijvwtDTlBDx9Yz0uPzzqcGHNJPMjMbPIW-8AoUR_hJBcUM_xpGCLS45ms746hrJjL8_enARv35uO_dz-cb2QTrG2EKQ0GO7oYORAZ78v7ItmiOs1dqFK2OEfVKtZSfNELNeiahMEuahw1p-3AMM54cp0wdSUTm6yWtHfpBgCNur8N0XKBQ6u2RwPZMaavTLjY7fy1LqLVYWVTBUhOD6osEqALebgt1osCExWUgoE-lAAZUxaQ123vYwITZB4KSAJbuk819b_yqDWjcAJxsW1FPTi4N3fStOV8AiNzMLTDo_C0H1Kz4e3xUqOYWwTErInBmTCemDD96Zy3lzNGRll6b4Er9mpKhoc2CxqvP5_8i-Jf7HrRPeOldG8ZV3MVdHPrOvUJ4jPtiiZ_gcoYP_VsgR9agt6xYT2qLtpVYpDh6_WYA4Bc8t0ue6K4iuDU4X4WJ3U6RHPxG8j5sMs7YIi6-1tgm9TLMu2sbBfJNCgc-qijNAPwb6FGGZOcQtqSC--gSP7XSHqZHbz7A_fjtRap3m8pYCA_60aHqhZcHzMy12Sm6ctH3hho0T_ebS5n6P-ufRvaK_QxkaApOuNtX9p-XhiVrNXU_AiMjdEklv6Mf-5PJmCYyQPxiO5dnChkxfem3I_A7MS01iOonjigTnbZMNFb1l9RqgrHdeeCjWVaMXPOtLzqucpJ6lElWKl1Wq757moQggfyaI1uvn1zveadC4pELNuREqoXDdyJUpWg-XqXQjL7kE2_0RboGKVP9U4SI3n5JSDW3t9WA5Mezy0UcQWYtwYnuXaDnDB5DixSvSOOoInF-xG33NJRQP-YHzk4ik794Q1QOdracU4v0u5eJnuXK3tDcAF9PLxnIY_G0vC6rQygaYPpjt-cRx2g5EdpRHehuWkcP5FMOukyg0YzTdmT223Pb9xS_t4nnJPB5e18B4LHV9Hq_f412RqlSYerltp2fxcjRWD9xmTxS6cMDmyjaUdVWd-k-wQOMxwT8QJWuIcoQb17wSm7uWx8C62nOysT39xv9w5MRlsdWsIQ9GWd1n18XUT-pj2pnt_T3YodAFYqxPAFUZWiwNqjqGzwewiGCPhmQCfuiPV0bzzxvnZq630LqMCDN_wu2JENDc0PuLhJuuvtLGZWa34Fn6Cx-HW92oyEIvfofDz2TQ-r5gAghvBNFZYX-BEv5D1FMydwYBodWIozAJfeJ6nzoLHSDV3e5FwRas9gGUQwN6-RdbcjrJOrf5bXEJMGb1gvS6mF22AOSKbr46yteQgGxNirxTv-C_AmnWsRD5GBi-KIbUEFv6G9eVqz9Scu4NVXjgI62MdUClsF3_FP1VLIETHDiF4DYZ68ENSdbTU7c3wqETbq1tZccjSZVb59KXHkXMvqz5acYpaqyLxncw2LnA21w7Mxoqqhar9lTUsGblr3hMbWMnc77VZb9jcZS70ktc_G9OqA4sFQYH1NCWEO67RC-gD6hDuIyw9rCU-c6WB5qI1OS61NZsTUYZHKpeiYqjlcNiXYk_Npauaiub11Vs3avhB-p_UojiNmZoDXW7SbC98LPL3K0qjNubNl8HwGH_M21MlrOsPJUlDst6DjiwNHpy9jHIKQsx4yI9o1lKs8K-H90PRLU87q6hYKUGBQ4CYV_-tAMHcHiC1Qc75VRcqRQg98vXDsOd_TrK53UUsHiHXe4OVvUvXjw2drGzLmxLf349lV1BlaLBmKFu9321F2i8ay8RxTG_tBOB4A_Gxvp9vUyKHDCuacCu4yTdvbhE8VgXlYXh5j23tL2DcR9FpK2uOk-V7NwpmvWQNcpFp_7me5s4BS84dCjpN6yci_COvNQcxi6Pw7Pl5fAoiDCsTM0vM0WVkAoXrEgw8cCe5JlBIk7ZvDN3-Tjyvn7WfJZQ_sqBdc1leaiNN7vJgqVgcpqLO2QtBOAVxjec5fDVX_p-VD3oq-I8mqai6aVdV69JAVIGgxsO_QAvesvMXr5UMEjWcQv2sz8c_5vQl87JGyhE9w5I_oSWKoS1MDzw8j6H1xaqzpGEUlsthAkUyqlhnNvc6h0fFrigF00xd4KeyDWnZ-JzWWXwMbf0O_-gPOewSUDZtb151hP4L4pWgWL__ljCUVpQJ3rE7ALkJYXaCsylf0C8KyMkPjPcfmJMCBecRBm-D43tkkKNqDb2Rm2KXf817dYiRsHLKJ5JFFDU2FSfgmCFixhxibGolS-Rykc3eQjj0du7aOk6QOPXMT-2kX3g_XTTijlUZAvn0V-eBmeRiaFOAGO4_4c4hfDgrN0v1EC6-QtEOfnfPDTrtC0zs509whd8bv0diMxRUttxadg3PQBd3LoyfkN-HkN1iQcgxXp6sSHVIjOf1dA9fXDD3oZ8YKC1E2VpqLZCTCC6n4-uVxFp-hCVZ7fGeWblSqdIMJUIv7LHpb72EIg266HAsyC5A8o7Bf1Cl6t61iddcovEYXjxOrbodoUEn31LiFrkOUvk5OsYUHMEVsGMPrR2GDimfeIg_HU1i5QAN7Uhrgta6bfga2InCFkOGMl5jGZ5lY-50v5O14xEMy3cEA8aN8VGkQyeb8yT0rqq69cQ29ddkBY9WYqzhh4cWOs8vWt-FWzwL8pQcmVFwt5SyXLIU74FZ7dJd9XZpC1F_opEw07S4RAoG9nCLjSq-UPQBtwA2u-PRLU5Qbkgqh5zx0Ao-pv5UWkju_6dj5hTyedzu6hzw1-Oj5HSssBkO_RZsHsjnInkFd0RP7ey2XlidSHQOOOBUP3EGsUMcAm8lmHt-Z4tEba9BgV0gsReVpbogZ0w1YdIByx75uK9uTakWWnS__USF7yvcUUq3jikaCEqQALFdgo_UNxHuOy26ORWXIMKnPk2vJ285FgOKGtb9Dx02GJ2Gzre8zs6nOsZMi9vlKtLX8W2k8si8sy3ic1judTqZrYnizOaDEzj7be70yw7IakpYXhg9lcoDe2XQtw_SrM47KaP6HXd8zKMG1EX-z98UyjPNRMt0_RQGWgPuSPHtIkLumbT-poI5LeyELvfKbP1G8c1lYoEqLddjunrqTQPzZbUJHOj3Rd4XbK9o1ijNQTEYAy6bVZ0VBD8KjoCQyqC8-H60sO6VNkCq3Oh95zpOFHyXtxYGWdjRfrVvtt1clsIDxUPhX22Ljbm2HUWvLzHmym8MAG0Xjv-B0LMml3utCICh3r43q3_V_YZixEC6MC5vP2TrZz9sSODVRF_NDASQQg4onDocCg6soVuk4CCgpS_fsg_2Hcw0WUWlS7OFwENXbcGHgnglowthfUWtumQVa3ppo0_IIJOXXso8FaywBDye9u_itwj8k8JipnqpsKCnPEEcsuoZUJP3xRYclUlzipYKAuCze9PQsVVNrD494LsHgZ457oyyxQgE-TG-DKrviZkdXCaN8bTsbVBWwEM-2P7AKua7tWvkRv43sXvmgsE11reff7Lw-g75xNjowRYXfMZM8nYo-8Os7inHWOkGBjv9JftmRMbr3V9Yu63ir5DEfwAkxIzAwpuYDGwRXboCjaqEW7Qjk5HAE52vRTY9xppdouQQT8BkKZ5wt_QNK-FxHg_MV9-JTFTdnT3_kaR4tiHfJ5t9_x49u-gUxb6pmGSWiqJqz6VhEvQgM7UdIMjmxSTsTSxmZFb1ptE-IUxY9cEVJ3pWAs96wTjD2UEouJPWq42107Jpt6fz6oY5kFdbjGDsHFtuiULj4iFNX-pQZ3ViU4yfjNLMJMUMTTQXeizN-7aISqZvrSConqvl1C48XRC09YVGC5E40K85aDcbCXLq9SxGb9a6Rrxy9z2IFX6ZTQqN7FkRYSWnavPhOmgijC0kYfRvNOfwkMbgvAZwFXYo7dFHJRvOWLvs_0GGmR-DI_mvpsSTY8N3DdRKBQns9Q9qGCRLgKrdbzeKBLXh1Sy-6SWGz4EnAzAPU7ZPSibAFGZb3zbxx8sHZWw1BQ0XFqVstPSofywkAQCXqVDrqKAFg7NWlZRS-2Sxdm1VM9D9SVSooR4hz4SiWDEUKeScB5h6-miy1HnvFVQujqZBANyqI1exzBqW8P198lSJUUN9HG4lAH3gd8iyf4jjlY6DQJ2haj3F-TrXnX4IRXl4pTGC-rJqpvlYS1EeluB995eThehLsVDN3vt9sPzys4z33woC-TIA_hYbv5iS9_fAj4cjP_oEF5_zpdovD1Rcihcv4IuM-JDRpX5zA3qYpo8kBQLep0M3dR7tu1QUxCV8sYVFrOCRAQp7npvOxsHGBX9EbIUzaRBYkRjyxDyvDGFYC00kI3B4EXzXLJnMS7gYjM54PBhEP1mYLi_UEqgn2eHNzCeY7GtNIdTRtjkzvPPIAHy8CIC0966bgLIAb3d9wci-GOuK1kMbClO6r15SvCm8NrKMPpGUiIlccZT6akH-SAbhHFD8WKB_mw32smjDlNMoycidxIGcbmhEBrObISOglsU2BCriviIb7PWfOtj50o6xgR1Fv3pZN9N3xvSZieJM_Ax_o7tFoSDh-Pyn2HCKKDQXsXXljpQ_RIAFMit86cMCIyU8W0OUG7U9saglblwdhO-kbFkcXm5rvOO0tWKFKA2Qj0NMEj-NE7RN84GyiJ-_bLnq-En0I70sakFM_lqKsR8s5e8imnzbqyM_VwKZhHw1w_SLEkU99T_uquDbRCshG2jHsaJ1oVCDtEuNW2jb8wFonJ42Km08T1pdfYof2QWYJ6hHPJOF9x6TSxnd1qoUeUWnr4Ck46YX0l0JrPpnvG1wHll7gBNfCbFmY5RqIt8_aUUcCQbkPRKLC7HR0iv92jG00GuavMy-cPZQ6Rx7yA0cdrmEU_3r6f8jaZr69KLOEtwdG2sg-hWDy1YfgqUvyqxJ4ARA0zGOMkKlt8uo99KK5JbEa3jT_M3C3N0RpGwfBflW2RPW231TeSak0nXs2RhrAMAoIlQSH_UiPYO2aY_xGGlNVrTyUF1tv489Jqz5PUQMTnKbdrA2ITaeYmzyn8KzURcwpOHpq0D4_siZ92ym5ApLHGqh2f4r4-ESEkn5eaouQpt9yUiOFWShkvBgspUbAKHnbdPdojr6-Q77v2qXO24f9XWuPf3leWoTSbmlJKuFEHcnLGGpnsjMYMXFirkdgGNmSEKBYTXVWQKETYSeC56ocd2rt6S--vi0P94TAdLhA16cKxMn1EH61CYS7cCRFE6wUCMaKdORMLL8s9ITT4pwjwoECT3Otercd0-70L3bWMHT42JAI3j940d3Wxqzi5dUeQBPHx0bWWl0RxUCUY3_zP7eTxH0hbaxcqLmwYywzVtX6DUCmOMLNQk51J0DoT6A05otrtWXDTcMHjISMWmb-mWifGu9TNmKuxnz3iNSX1Rl6aSPMFDuikkbxj0FcED6Gbw5vclfpXn3qxQCr3jm7LCdA1Ms0iqdsxR-VdJiy7sr6vaWG3KWldNJ_J4c8zy43Abm4fwveKjlf1l5yct2ZyJr22OQ9MxpqtEckhpQqkvgYb4HOYlyxvt8Liq_7L5Iy-uWI6F17eooKqHE9350G2EbMtmhUjlTzJLgKn12vaYOSoUetFwiSuoKjmyYxHiuvdsgBYVVnairsSx73htRChhEJSymbPdsrqC0uod3GrwMO3Nn3D1Ys1StLs-bUGKB16B47Mm1IUGlFNV-uWgXaTZQtMlLKRc8T92oJ2tVkdX_i0kQ6ju_tvxVtbJA0gNTmjpfVrxbcN2bmKMXW6R1rGKCtDaTqZMsID836XhMb5i5uEv7YoQc7vyfSnKftHP0nuZRGg_Bt2vjPXwcDtxaQx0a6phMOC_hMW_07I3BOLMvUJWiw0AWYYczHFWRzM_oWHOG9jgzvcq7WnsP8A3jYEjK3WQ-0arOoAL8eAnqg2RFlxR8_6ZBiMunoTtLFy7pdrd23JuERJS0ryYhnFgl9V5ZscCqx-tTrQp7EeD4rLIZJwUr7iG9g94Y2qWvOmv2XCXFuZZSEn2pXL8nCDMorKqKrDl1fd6V4M2VRNRGgRXX2s7yAhQDzOT-LgAzb89GAmttII3FyhHcKkQT2S4LIZ_Gtk2-ae3DFiQTvc793HBPynuTeNN-YJJnTvjvMBdNybGVOaBqeBAu23bfEAzxa4NXck4YvNag-L8bzZyqHAN9rBotjs2L8vjLYjywsoZcaboIg9ss6w5b7mdNU3xR5GQUFrRtAyprnAuLsBNmTJDrWyajMwmVsuCf4FygVAHhF04FM2g3yUie9fiktbdygksfsgrJDvXJxImamI9QB5eDOW3oLJ05qCBBx1y0Snh62ARgi_B8kDhFz9UDAfYpnJ2OJJTVfvcHD-eBpvxdC_UyLY5Of2PjJPvdQLClF8MoILNZarfBZdneQPqxIeDHa19KLOPjxZAsZX9h3BM1ksVziVlnwi22cbLAEJwGRcX1j_77sgUuJ4kR0YqxLtrJCTgHEtaAY0aeSr0WxzwH94Lir6u8Qe2vJhcG2OK_CPdyIC6jLLBAOlquJSJnKtVPY1c9oTpbkJQ9vgvk8s_gyBQEY8YhQ--0e2RUAETCU26H3P313gZlHJrpfk8dRqnz54QeodCKjY7V2XY9h543B8Ntldw5A4b7wJ0gmIhH6Ai6sQw30SzTW7vh9ihJMrCWRitmoqHAMOF1LGU7W_o-uZ-Sv2SDjwIwkDjNPVOv6EjJ1RiOGWqdokg9BUuTGKKEKnOD3kz_l2RQNXPspnby-u9WLBfwBYQK79hSLznWnKS_YY8wFI5vVj_ZeQPHa6spo_nfu7zfw4c9KIzk00XqoI06MHajEcJw1UOByfuYaGS9SB6pbDiXkFo0eE6ODmnJgoHVZcAyKio2ynm11mkXiIUDrFMVHSnfvShImxsFsYSBRFgDjH80wk4NSSLoP9Hr9boa_Y6SsICI4Vjj-LFZPBdlh0_j9bQZP_wKrZtgm8orVEjc-kFrKcm97N7p2MdSrnNXm-bQvqr7HRP4478C5BUDxGxX-bREha1vZx5knTMUXoT87-vf7QHcsh8w_FdXdaOlzexz-IRgogUY-doXP0HVP3E5XsSDce0RcgtRgaYHIA5E2FMVSCBx9jYbLC3hNXEbt70QpSPtCW-3O9B52suxtau41g-nz5AgMfs4IttVnA9RStXFLsSGOUXd1d3w8uzpHDk0ireOYtr75RFjEamsnD9AwFYONTt_fngK6qU4rQyjmcUwVLiHcfrZtsOdeYkki8j7sAZrGf20AEecBPc6ZZvV0lMWmpbHoKi4_o5A3Kc-YfE4Gu2Qc8MpoDdZxRbQlZpu6WEYetb6FGSkwH87U8I8bqp62NGEasrcvLiJjPTiOE2POCmATPVxaimwGqyKm8F2HALu0bHgzOAa-DjmFYTwnvz1BvMJXlr41rUuJnIgG_FX0BP6BZPBjm_V-K63zX4V6mAhzw99V7ppxsiphBCPjhGgcfa-l_9W2tBDeOd5sbaxds4-SHPYOCxtEgR6HmZhzysYVflhO0MTiR9bTnLlSArJiE-wVObH3Oxgt8B5J25HQ5Vq94CwYW-6Zon2LhUMZBH0wLb8y-bCdxGOmQRoPhcqlbgTMMo8Ls9bQoBirxSOfv-ibnO_hkswmnu-3ulc0PQaGGb07gnQcfV0yFrIYWk-2PsFhsj00nhfYMGgl4djal-S4tK3-9bK5IzlD2awJ0xXz40IsfZ1iUooYNH1sugcLjIgjt3_bKRxohAdg7FmQjpgjJan74mfvt_h3BDBD-Ypnj-SSrl5JWVhQYAUmChGRuTYSdkfEP002Wv4Egl4oxFG4_qDhqf-T8BBOtWFllHPxWXCOLUe5SjB6oxN_dhFFBrufNdU3AIL6kZ8BwkofcLqSJBzJzO09iNJgSHaJRDBf_gdcjcJ3VN46JufbdA039tnozR_BoxwTmWnsQ5qtT4Z5cGuiZ8rXHhNxAhHEAQbYxV98RR_modRspEI3Uw9ZCVS5-r4KBzsdDiTpvprdhPxLifpr70Qawvu22ukaMSkmIiq3kSn-0rjX96jpap7yTPhqpYrOO3a8jQDpoWDbhzzMBXFCPZ2a1eIkx4APcfVg-S-nFaSOyigP5PAX2KissNZ5OX0TibnGPQVuIOj6RnpFDH9ixbPQWreR1Z8MAwhKj71TTNLyyXsDvgWoTWzmr17JMXunT4EzERHRd7a-amGwoad-5BTWW2JB6Gf_AWdleTdeXw8iRnCvsbbp5GeUkXxfvcsDtwAQ6VMaYHRvdCl6yAFqDg8AJPxw5y2drOZ-1OUKazUxK49GX-Bs66gcAibsm04coCR7-EKII3tvTpUlMeKp3hKIHy6nQwo8X-DB1LIGyvjrWwI-1Efdzvyf-jVxDOFRCTdqh9pxRqtYajWYTF7Ham5fIXJyh11mEyK4EnfP1yfDf68D8EEz8gmS0Q0Qc0PJ2IPTwwdyR_L3n53-pCbNM1qArxM0ESnVYRxemPsxUbBLwCqMaiOTFbIf1DdhbxBklFeZNXRXzynar5tSClm9Gn82B_RpRM1lNPAHHCLOhGtgEW_up8IbjsS1eeiW5GmSW5aumQI0OLnZ4dFyopwck4pImtLqLCLFvRDFjA8dzuBT1PFiaeyk40h8KuHpS8HNqr4YqhJrcp1QxkRK9HBqdneF4FlTDXO0iUKJ3h1mvKuRFXS0p0ZmOz6LFTtAn1neUUHxmrnJili4vFT5d40HFKXTJblV76Kf1y-k1Bigpaenxl3fAONiL7twCken-JoLfWZLRz")}`;
        $container.append(summaryHtml);
        showHealth($container[0], presetName);
        $('#close-var-init-tip').on('click', function () {
            localStorage.setItem('zero_hide_var_init_tip', 'true');
            $('#check-var-init-tip').remove();
        });
        $('#toggle-var-settings').on('click', function () {
            const $panel = $('#var-settings-panel');
            $panel.toggle();
            this.setAttribute('aria-expanded', String($panel[0].style.display !== 'none'));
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
                            <span style="font-size: 13px; font-weight: bold;">${escapeHtml(issue.name)}${__xT("bbquy607IpeRogaoW2FxQw-QF_n6zsk0g7gVVivwQge2WWnvx_SWcuA8RAtw4W8k0oqons9cu8oPv6mqM-KUaPXrZ-vE85B7-G4pkriJX9JdAMTnEqxx2kQbnlstW0Yz6NzmhD8uAUHtbx5HG6g6x2RTOv_YpAiPD3H_WFv-h01oaER-s1cQMVBe8rMhqSzryGSfNwmRi6W04Z_wuNc_UD-v7Z_2G_q5t9eBG63J_NjEoeYrEzRXGNqnxwNBX4anOuMxHy5le6NJ0KSOwebKrZgC1A6LF0KzIf2a0bXKz6gqXzQ37YI0vPd7-YeHySinyf7oEihABfDW7zDqcgasJBCihIBkF0V04bj4VeZiKEqaW2MZIu-Vtx7Ou49g2-xeMZAVngyP3MVMlLLytTkR7NEh_kloTam0RQuyA1XdbmNQ6U4xjalsebiBMAvHseDOPkHcT0exSUX-D0_xYPhjl4P1wvcR5ESg6qg1oSWEkNXK6r7d9wmy-f3_W2gauWMj2tn-Aguc6WK__46jI59zA88ZZSD7PkK0QuPdd6YHhGDULHmjSYma586J4h0oVIFzStesGODCpzWg6ZzFAZr8DTjxC4roGj1fM4hS9-XJd_penNPG2PKOZjSKQdk_PNohsOF5FJgapFKwwlygoufr2zAjx_pxg_6ovjHefalBCuLV6BG8g24dNHCPhQR084Jn8ZQiGa1Xp5z5dD-nNOVS0d5FQAytXu9czlYm4D9-uXq8l67v1AbETOocklDIPo4LQodwzcYvfbHX5M0nQu8ae66OcVmJWED972Xt8Pwdnr9rVWzT")}${glyph('M3 21l5-1 13-13-4-4L4 16z M14 6l4 4')}
                            </button>
                        </div>
                        <div style="font-size: 11px; color: var(--SmartThemeEmColor); line-height: 1.4;">
                            ${issue.errors.map(err => `${__xT("pBy_bCffITI2dQcynZ2")}${err}</div>`).join('')}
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
                const nameMatch = filter && name.toLowerCase().includes(lowerFilter);
                const contentMatch = filter && content.toLowerCase().includes(lowerFilter);
                if (filter && !nameMatch && !contentMatch)
                    return;
                const isChecked = selectedEntryNames.has(name);
                const row = $(`
                    <div class="check-entry-row" style="display: flex; flex-direction: column; gap: 4px; padding: 10px; background: rgba(255,255,255,0.03); border-radius: 8px; margin-bottom: 6px; font-size: 13px;">
                        <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
                            <label style="display: flex; align-items: center; gap: 8px; flex: 1; overflow: hidden; margin: 0; cursor: pointer; user-select: none;">
                                <input type="checkbox" class="entry-item-checkbox interactable" data-entry="${escapeHtml(name)}" style="cursor: pointer; accent-color: var(--SmartThemeQuoteColor);" ${isChecked ? 'checked' : ''}>
                                <span style="font-weight: bold; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">${escapeHtml(name)}${__xT("NaQyOwrPj1y1jsvK0SVRNAXjwHp-G9onFixarGVwH3vmz3ocrU-oqyoZjt8cFmySSSvUpI4lVR40QPFSuZxjzsZSO6gNLGaxvxSI4ps6KvrLSR-icqTHlf9pv0xYtST2OGb5_XylkudFQk07steZ2IjPf4YRCbrIEurA2yHTkEv6VIdgo1HwT1JTmddtVkbSo93hhq4_lepfaMtbqHg58jPJtaTnx6X1Z1cc14GHjzbCu-5RwPoCaugg9qLHtdI_rNMOrZ-n5SCNrwWxjxLLkYvzhVx5_SJGovjV6e6oLbE1G_jvKXQNZ2Ftmd95H5paPAjYKXKAIoqSFiif099mbzm7u3wJIILauciQlWP4AfEbd6xWIKaBtiXQzYpJ2uZWmfZYDq4GgicA-ZdKlc58QdANcKu4jq4qVcUkygicOl4SyTpKZduvVWs8IOjSOyC_KDnz5I1GtiXxhSkVS4-CNTzP9Iv19PjjogrgVQHnReONmKqz4O1IlpQJhE6hQnrJomfnp6A_91LFs-uWQDzyJuqrluonhDQHoQ8MkBRyT53ASjxdaapCZi5iP0Wgz6B3o6exkDG_pOPyBLraoBCLeil4-rb9gM04y3PIqXP2NvhpPUdk5HQOXoR8lAtDrDGw0JuQqLUWs_Oe8CarlAecRCTwGyqVshcTHXlHmhbWlRY8L9U_maM_Y4MfSkytlfiFjyr_CS_whWb-2MSSuR6HAyXlgxYVtyU41SiDkMDOUmhu26t6X94N5j2X1RjdM9Y6tRJNYkiZ_c5wyAlzIlYR8zbFkZFbhW6nAbXnGTRSM1dpCTSQBnhPKsn5Gmr")}${glyph('M3 21l5-1 13-13-4-4L4 16z M14 6l4 4')}</button>
                        </div>
                        ${filter && contentMatch ? `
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
            const health = document.createElement('details');
            health.className = 'zc-report';
            health.innerHTML = __xT("oLZKVs_H9V7pG78hGNEXpmZgRHsGdQ_wv58imBY5fI8Gb7fkE5P881k8xoFvuz");
            health.append($container[0].querySelector('.zc-health'));
            modes.replaceChildren(stats, $container[0].querySelector('.zero-check-tabs'), health, exempt);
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
            showHealth($container[0].closest('#zero-tab-check') || $container[0], targetPreset);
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
                                    <span style="font-size: 13px; font-weight: bold;">${escapeHtml(issue.name)}${__xT("pDwhzblf5Vo4UxoD64ZOPQTlLKbrrUP_QpFYw7ieBTfUhm6XrZP6P0mYadjaGZgKItX87yvJxTHaE1jIoStat2Md28j8Nyy7hi-foCVJxCt2WjCuQTX7csKBRj2prWZ53QpZRmJiwptoJZtvT47ismAZ6ZJoTA_-1RtiQtXJ0e-WJd8_PDdL2kO3-d3ozASCoskR3svANUbdPZKB2YfPzQ1igp7vlzLRADQaqB-zYvpKsO_14W44R_5t79q4VZoK8IVqa07iCqJy2yyh9dwSBi2fvEcD_7gF6VP4sxrhEhQzljt00dqDcPsRuLJHrVT3w-IZSWH43gcJBUpgA8UTQRuOgkKAP8ihkL-SsOfe-zwGHmy9lqE2nrUx_DTEVZvUrbwdDRqIG99B0nUklr3PFkLeehtCIACsO_e82SoVbxuGoyyl6assetTLndg2a7DAsaF1UrtwiKzQnPlsWrLbK_yYzQcG9q2Xu3Gj_4dQsrCrOQvvULsJHHsCnG8B_ZW3AHt95ZKVjF6CsPw3EQXFUN1wry6bxBZt54LwaT9ItTqJiKrGfQ5F7uJS-u27KsvvsTksGs5oYhIFy82kbMsQ25qJlzz5KcDN2UbuAa_SAM4giNK2PEwFjeiC8qy4b6dSWOQxqHcPZC53uZEm6CG4D3G6AgOtkhqaGiNmTXIEVlouzuy43Pipdb-hbQqyCgxMy7sh2IGMIYRQpRkR1cZhHNt9McslhZQ-eibQI49_wwZAQVF4XG3gLnspc9T9zr3G09RGDqxJmDZKQL9ntZlk2zHV0DIH86glQP4Ck5AnhXIr914T0BXO-Upf1xpmeWa5pioktjIEJNVoTzfCR44DfJjVPyB")}${glyph('M3 21l5-1 13-13-4-4L4 16z M14 6l4 4')}
                                    </button>
                                </div>
                                <div style="font-size: 11px; color: var(--SmartThemeEmColor); line-height: 1.4;">
                                    ${issue.errors.map(err => `${__xT("pBy_bCffITI2dQcynZ2")}${err}</div>`).join('')}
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
                        <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">${escapeHtml(name)}${__xT("3SeaPn2MpqYNY28dmAJEvd9Tblga5iG6WoPgsslr1mdr2Ygqzd8wZZXrx3YB9Pw9ClEnN5oq6bgWD7Ad5IM1yEu9KTMuIrUyL9CtBsjSiMmpGEbzCevgSrMQls7jCzeD44H3JHwAvcZdqK15thfFoCoI1nxcTu7EoYIv55SiCDAKgYx0rVX9t76ptOHvDnZuGdw14hXjsVPNx9uBFgrGetX84SD7eAw1efwo4GJ8z3P0HFAzmqC1KPlGYUrmGJ5pyAkcMs-qqwZwmEudtoR3RZiXYXZfl4jdk0Q3pMBWmNMg7KVSk6kw8UHXSNYrOP-MXxxvvrAX5heiZSPE0D02AP3FNtc3zYc-WNnYHmnMVCaVD4CpQ5O_cMyzmvSFyphqi2afH5PmkArO_55jH4YtnT1v_0DG_4ah3jTcjduUSezG0_c_g4Xda017fxhH8AHVq-2MJA0RXxFFa450M8ZURX9sWxzIAS4k-GyVgH3vLRmJhbLFjCVLjChqWSHaXgrxnvmJFoDYWvrMnmmUXkKAQT8Fd8Y00LSoBUJtD3JqHPp1QXBGMB9VeWP4KYgBz1xYrmreZk3r6lcg0HtMitwVy3nSs7ZYl-bZSxwgG9fpPcjRfIXzXAmSlv_pbF1u9f22P-ixFO6vNkf5PCiYSarXq9rqFCMS8_Z-lcWCkfcnk0nJWXleJS4fao1ARpE1cSH2CGiePnwg__To4kJeS885_bYlBrbfQ4EtI4E0MG9hnvVZMtLEAysofIRFwRToAhpUDBWw0LhL3ZUmbrhWRZqyVISvZek9IFm6aaERu_TFGgb5kIrxS_bpH_gp9p7TsCHRVtEt4qptZ89UvWwLHYLqITb63F2POPS4uwA7Jv3hJGSAfmJC_e541vPyLlMsVne_9A1PqThPt2qoqd3opHx-KwYF39AOQ-UP6CB9FauwKmt4ONWX8Z5kT8xiU1KiIIRyztUWVJujLENdLNnUixja0p6rwUJ6MsuSieQ74u0DeMHxZSlnrOwWnP34ykrMDqNTde2Q23S7CfYQB2Ap5TLdDJWfDI-wtc3i3E2h4jJ4FiklJDu1FVc2qUp8h0UE3IwhN3IAbN_CPzcD5jlYWlK5KtxWb4YITKTLZbl-I8g32hAzhs0a-TRtPB0DlEWzj0gmyAJzLdeEmDGD7Aw7qlQjIahptAigHdzVIOo-4H3cAPZvEDvmQtTY90C1o_SOBV0gpn3qQjXLB6MhSb-eZNO9lVAOScuWqje2X-3NqA5CT-OIDl4Ldio2fyfxS76I2mMVaNS8hQzzYhf-PojGZk10G_Jsuc9vRxsFlRqofJ2UXiZzNt2aKYFeajr6CboSlrf_X15lASGtC5ANki0KVBD3Ikizu_Gmd6-eoGvv3ci799cuFASq04uxANosKr7b52Glo1e0ymiLMBBcbZl0_8_ljcE-3Uf7XK8nIV5bi-myzV8ackplp3oWJPvCVoR9jrE-0_AdE_Yv4sJzlyLU0hpv5LjHl-wcOcsvGTDegNhcviAcyKwILl_goam3CZebRfSTeCr9uQRKAtIeLciNmDVudtxh9H3n3_mUZs32UtXOw_BIKem_WDNn9kIuG-oAG8uOwc7RN3VaII0jFr4TuVb_Q-KXQcNKtvk1ZP1ggfL0s_VsxR-zGwhD3iiRTghOlw-djqkSu8Y0yMUzCnp63Dvw8tYQN16KBiftEhmrwYU0Q6KSByixbXTRaCyUGGXpnjNGZp98Yio30Z9LR5aqZoEklKCB02431M9-tPct6BcQrzK5rxk_g1GIgSjLQiH5GktkhjTCHJcZFRKknMM_FVzkZhS0bU9AIQyURMyaU3gwwmbPA3a8IdKVuLm1BjKkQq194usheC0194NFU2xFY75faNZMEsSYZoIzb8UNfPR4nCv02JQ4DnjW5fWaInezsDK5nl_gxqgwVz3SoC7k3kg6odVoY64BuBIPDpsDtFisU2REyck7VBCy5FVytOi7P3-NRUWLUVRj-kCWUBjcCWzANP7ptrHL0deG_1ZDKl-SXgRQTBiwn3_Lgc71LAet6bYG4gZr2RiHXknAJZjj66sM0PEQcbOCfoTcW-22whf7irDdDxu-4xle1txMonJMNh2rxjZerTWJdt_SiApM1zncok5xKK-tQWxchRyactODuM_dRk7C-9qgNi5g3n9wVlcxZPcQGOpqfN5Aas75JSyytshjHjuU4RrxW3t7RF2biwYxs1UjTw8dRuNOq3Z_YW5_G1TBgwGtvn-oDKJ6rZ7TtQlQBwulMPNWgQLYnqsrdus5LIsh3QQjcv1IGX0VH1F4yEF3vAvvu1ZKdR161R2RfATxP7Xz-LzzMlb7JPIKmap60sd5ErtefeGI_Lx0T-YEuXACrN6m-TtPwC3uyuUkWfA8V8QJmQOaqxt_gLq8N3cNHoN-q2yUxKAHnnMl2BCqr-11mULKRTqpCGiWnjwukzwpu-kq6aAAhYxA8XDbRJ9By49h5B0aY-n-v9vWWSxKQYGJskJKpW4wAQANvVAKPsdzbbTjtu8uORpAJwlkEmjBnhOyMQZ3y92LorNdcU04VG6Hts4QcBFanah9RmNVK9fJ2chOzdzbrTa8xT9JpfLV-JtVuYRe5GpWZgXukn1_UjMq0JQusG8iIzHWgJhh-otItqiSeyalL2-6kjwxVs5K0CTVqi1uhmCkYOHL_rCOvB-nrbfxc0-12fGp8cdrmZFy6x2Tyburvj7_jo1Du9wsNQNTfsh_BouXtWrHEAT8nOTKpej1uY9SZAkGVBZ-mg5UjVgIIXVLiK3AwdOrUdLrlpZsLARzwIgZ-5tlpXNpQ69GB8ZaDUQ5OJk6K4q4oiT7bXu8FGDE6_0ncUw_YLnUNqb6HUyU3oOBBTce9e0gus1PM3ZSsfwsOe0wHFketWYm8fUkOQdVNJLkvqrvnQDexwMpgfFgPW8isIlZ9x4f4keEr15ehmlGF5g1s4r7R9_1thPCBCwbGIYNZwQslSWGOWpRUNbwpNlyzBP9chPx9ODEEHGTC9UVUyJdcAZk52zD2nB607_mXvK8jAon-bpHjFss0fnFT7y_0BigdyFUjoj8-D3KjQB4q_O2GvSPQpDjAkZf5eGMbICt0B6AF3ZJeoOtVNavwYaB7JI4cq08aPzs7wk1-W1YnH25kMEP9MtHkOdd8Y1OvWpU9MZAIVtCEnFmLjUb-8Q2-FLcZhY3d4lZn1SPl5qYbsWFM2J_ojd79IYlOhzxzcNXVaWSDTxXg8f4LnRLZKHv9RxM7gMAvxbedI0XuW2_Lx3gbUbiiXlGxr-f8PpNL5Wzrr6P0pVcAiehbD1EP4SfUTLt8rlMioAd96PsVhInWPdRRVZrJ0heOtscTJfBhozbSTARSUO6kbvDUs0s47oTwhvCN7M2SBTRwy3Or-v3uuFRMKLwSHRDXHwUajw5F9Ui3IFLm4b_cOTj-ZyOxogVeHHRFPy32D3jF_qgKe1V6E5TNnLEoouBxfGvdzAfscqpmrmS_X14iBpaJfMkXq_7KDCKPaJBPIAj8C5pYKvsm-EAwKMl8cdbLlXjQejT8hPkTaQHPHAyNATyjXyx2j9a0gk1JCyI4JjA1Y2nVd0KtFL_A4L8nEC7idhnyBWaKKH7XTXwAfre4G939m2_VWFeDb7Zpf-Qlzva3fUpEiuRS663GCXQE7Av4wK5G1iC7OcSICGafcMjYrB_aus52L3KYoOGt4GPLcBi4pEOu2QAvil1JQ9Y5-68_1Zp_jc5nI4kxa8IgyJqlHDX3aWPI1UOU7mhwWfREEpoiRNxv4vf4xy_3Br5Pt7Ebj32dEfcdIYOxWM-XjdU9a3w-hRjJLiik62wuKy2cxp439l952oQRrPMDtDwv0bsv-mISqAEX1SJ7hahfol-dugtyszdCqaGvP4-KiVguirYnO5r")}${glyph('M3 21l5-1 13-13-4-4L4 16z M14 6l4 4')}</button>
                        </div>
                    </div>
                `);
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
