import { T as __xT } from "../../textTable.js?v=1.2.0";
import { escapeHtml } from "../../shared/ui/text.js?v=1.2.0";
export function validateXml(text, customExemptions = []) {
    const errors = [];
    const stack = [];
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
}
export function mapXmlErrorsToEntries(errors, prompts) {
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
}
