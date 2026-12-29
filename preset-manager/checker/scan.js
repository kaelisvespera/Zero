function readValue(content, start) {
    let depth = 1;
    for (let i = start; i < content.length - 1; i++) {
        if (content[i] === '{' && content[i + 1] === '{') {
            depth++;
            i++;
        }
        else if (content[i] === '}' && content[i + 1] === '}') {
            if (--depth === 0)
                return content.slice(start, i).trim();
            i++;
        }
    }
    return '...';
}
export function scanVariables(prompts, treatUninitAsProblem = false) {
    const globalNames = new Set();
    const varMap = new Map();
    const results = { variables: [], allVars: [] };
    const patterns = [
        ['get', /\{\{get(global)?var::([^{}:\s]+)/gi],
        ['set', /\{\{set(global)?var::([^{}:\s]+)::/gi],
        ['add', /\{\{add(global)?var::([^{}:\s]+)::/gi],
    ];
    prompts.forEach((entry, idx) => {
        const content = entry.content || '';
        const label = entry.name || entry.identifier || ('Entry ' + (idx + 1));
        for (const [type, pattern] of patterns) {
            let match;
            while ((match = pattern.exec(content)) !== null) {
                const name = match[2].trim();
                if (match[1])
                    globalNames.add(name);
                if (!varMap.has(name))
                    varMap.set(name, { init: [], set: [], add: [], get: [] });
                const data = varMap.get(name);
                if (type === 'get') {
                    data.get.push({ entry, name: label });
                    continue;
                }
                const value = readValue(content, pattern.lastIndex);
                if (type === 'set' && !value)
                    data.init.push({ entry, name: label });
                else
                    data[type].push({ entry, name: label, value: value || '...' });
            }
        }
    });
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
}
export function editSimilarity(first, second) {
    let a = first.toLowerCase(), b = second.toLowerCase();
    if (a.length > b.length)
        [a, b] = [b, a];
    if (!b.length)
        return 0;
    const row = Array.from({ length: a.length + 1 }, (_, i) => i);
    for (let j = 1; j <= b.length; j++) {
        let diagonal = row[0];
        row[0] = j;
        for (let i = 1; i <= a.length; i++) {
            const above = row[i];
            row[i] = Math.min(row[i - 1] + 1, above + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
            diagonal = above;
        }
    }
    return (b.length - row[a.length]) / b.length;
}
