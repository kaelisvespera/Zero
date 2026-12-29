import { getStringSimilarity } from "../../core/similarity.js?v=1.2.0";
import { validateXml, mapXmlErrorsToEntries } from "./xml.js?v=1.2.0";
import { scanVariables, editSimilarity } from "./scan.js?v=1.2.0";
import { getRecommendedInitPrompt, getSmartInsertContent, escapeRegExp } from "./macros.js?v=1.2.0";
import { checkLogs } from "./logs.js?v=1.2.0";
import { buildVariableRow } from "./variable-row.js?v=1.2.0";
import { batchAutoInjectVars } from "./variable-actions.js?v=1.2.0";
export const Checker = {
    performCheck(prompts) {
        const errors = this.validateXml(prompts.map(p => p.content || '').join('\n'));
        const xml = errors.length ? this.mapXmlErrorsToEntries(errors, prompts) : [];
        const strict = localStorage.getItem('zero_check_treat_uninit_as_problem') === 'true';
        const { variables, allVars } = scanVariables(prompts, strict);
        return { xml, variables, allVars, prompts };
    },
    validateXml(text) {
        const exemptions = JSON.parse(localStorage.getItem('zero_xml_exemptions') || '[]');
        return validateXml(text, exemptions);
    },
    mapXmlErrorsToEntries,
    refreshResultsInPlace(presetName) {
        window.dispatchEvent(new CustomEvent('zero-content-updated', { detail: { presetName } }));
    },
    ...checkLogs,
    buildVariableRow,
    getRecommendedInitPrompt,
    getSmartInsertContent(content, varName, isGlobal, actionType) {
        const enableGlobal = localStorage.getItem('zero_enable_global_vars') === 'true';
        return getSmartInsertContent(content, varName, isGlobal, actionType, enableGlobal);
    },
    batchAutoInjectVars,
    calculateSimilarity(a, b) {
        if (!a || !b)
            return 0;
        if (a === b)
            return 1;
        return Math.max(getStringSimilarity(a, b), editSimilarity(a, b));
    },
    openEditor(presetName, itemName, identifier, itemIndex) {
        const event = new CustomEvent('zero-open-editor', {
            detail: { presetName, itemName, identifier, itemIndex }
        });
        window.dispatchEvent(event);
    },
    escapeRegExp,
};
