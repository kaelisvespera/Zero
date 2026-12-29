import { T as __xT } from "../../textTable.js?v=1.2.0";
const knownMacros = new Set([
    'user', 'char', 'persona', 'time', 'date', 'idle_duration', 'lastMessage', 'model',
    'random', 'roll', 'newline', 'trim', 'input', 'lastUserMessage', 'lastCharMessage',
]);
export const trim = text => text.replace(/[ \t]+$/gm, '');
export const key = rule => String(rule.id || rule.scriptName);
export const title = entry => entry.name || entry.identifier;
export function scanEntries(prompts, scripts, treatUninitAsProblem = false, data = []) {
    const rules = new Set(scripts.map(key)), seen = new Map();
    for (const entry of prompts) {
        const text = String(entry.content || ''), name = title(entry);
        const add = (sub, issue = true) => data.push({ entry, name, sub, issue });
        if (text.trim()) {
            if (seen.has(text))
                add(__xT("-afYg2") + seen.get(text) + __xT("V9y7sb0r-o2FVZShA40"));
            else
                seen.set(text, name);
        }
        if (entry.bound_regex_ids?.some(id => !rules.has(String(id))))
            add(__xT("7NL3z_gTJ0mBiSwH64xP5BXj"));
        if (trim(text) !== text)
            add(__xT("QwmgkRwgkuiZ9zGXAyTK7TCcTvRzlyIacKr9tBJp6LxRyVSWM65FlJNJalMf6XI0"), false);
        const macros = new Set();
        for (const match of text.matchAll(/\{\{\s*([\p{L}_][\p{L}\p{N}_.-]*)\s*\}\}/gu)) {
            if (!knownMacros.has(match[1]))
                macros.add(match[1]);
        }
        if (macros.size)
            add(__xT("IpTb-5kg1EKsAZm2jBwuhK") + [...macros].join(__xT("hr3")), treatUninitAsProblem);
    }
    return data;
}
