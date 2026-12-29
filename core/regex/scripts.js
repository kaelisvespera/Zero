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
