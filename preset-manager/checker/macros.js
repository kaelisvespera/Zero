export function getRecommendedInitPrompt(prompts) {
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
}
export function getSmartInsertContent(content, varName, isGlobal, actionType, enableGlobal = false) {
    const isSet = actionType === 'set' || actionType === true;
    const isAdd = actionType === 'add';
    const isWrite = isSet || isAdd;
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
}
export function escapeRegExp(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
