import { T as __xT } from "../textTable.js?v=1.1.28";
import { glyph } from "./catalog.js?v=1.1.28";
import { touchChoices } from "./touch-picker.js?v=1.1.28";
import { HistoryManager, getStringSimilarity } from "../qr-snapshot/state.js?v=1.1.28";
import { escapeHtml, savePresetWithoutRegexToast, showVariableRenameModal } from "./utils.js?v=1.1.28";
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
    refreshResultsInPlace(presetName) {
        window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName } }));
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
    escapeRegExp(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
};
