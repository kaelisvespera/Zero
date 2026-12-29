export async function zeroTranslate(text) {
    if (typeof window.translate !== 'function')
        return text;
    if (!text || text.trim() === '')
        return '';
    const targetLang = (window.SillyTavern?.getContext?.()?.extensionSettings?.translate?.target_language || 'zh-cn').toLowerCase();
    const parts = text.split(/(\n\n+)/);
    const translateIndices = [];
    const translateTexts = [];
    for (let i = 0; i < parts.length; i += 2) {
        const part = parts[i];
        if (part.trim() === '')
            continue;
        let needTranslate = true;
        if (targetLang.startsWith('zh')) {
            if (!/[a-zA-Z\u3040-\u30ff\uac00-\ud7af]/.test(part)) {
                needTranslate = false;
            }
        }
        else if (targetLang.startsWith('en')) {
            if (!/[\u4e00-\u9fa5\u3040-\u30ff\uac00-\ud7af]/.test(part)) {
                needTranslate = false;
            }
        }
        if (needTranslate) {
            translateIndices.push(i);
            translateTexts.push(part);
        }
    }
    if (translateTexts.length === 0) {
        return text;
    }
    try {
        const combinedText = translateTexts.join('\n\n=====\n\n');
        const translatedCombined = await window.translate(combinedText);
        if (translatedCombined) {
            const translatedParts = translatedCombined.split(/\n+={3,}\s*\n+/);
            if (translatedParts.length === translateTexts.length) {
                for (let k = 0; k < translateIndices.length; k++) {
                    parts[translateIndices[k]] = translatedParts[k].trim();
                }
                return parts.join('');
            }
            else {
                console.warn('[Zero] Batch translation parts length mismatch. Expected:', translateTexts.length, 'Got:', translatedParts.length, 'Falling back to individual translation.');
            }
        }
    }
    catch (e) {
        console.error('[Zero] Batch translation failed, falling back to individual translation:', e);
    }
    for (let k = 0; k < translateIndices.length; k++) {
        const idx = translateIndices[k];
        try {
            const singleTranslated = await window.translate(parts[idx]);
            if (singleTranslated) {
                parts[idx] = singleTranslated;
            }
        }
        catch (err) {
            console.error('[Zero] Paragraph translation fallback failed for index:', idx, err);
        }
    }
    return parts.join('');
}
