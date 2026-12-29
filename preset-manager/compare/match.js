import { getPresetPrompts } from "../../platform/preset-api.js?v=1.2.0";
import { getBigrams, getStringSimilarityFromInfos } from "../../core/similarity.js?v=1.2.0";
import { prepareDiff } from "./prepare.js?v=1.2.0";
function hasPromptDifference(pA, pB, nameA, nameB) {
    if (!pA || !pB)
        return false;
    const contentDiff = (pA.content || '') !== (pB.content || '');
    const nameDiff = (pA.name || '') !== (pB.name || '');
    const roleDiff = (pA.role || 'system') !== (pB.role || 'system');
    const posDiff = (pA.injection_position ?? 0) !== (pB.injection_position ?? 0);
    const depthDiff = (pA.injection_depth ?? 4) !== (pB.injection_depth ?? 4);
    const orderDiff = (pA.injection_order ?? 100) !== (pB.injection_order ?? 100);
    const forbidDiff = (pA.forbid_overrides ?? false) !== (pB.forbid_overrides ?? false);
    return contentDiff || nameDiff || roleDiff || posDiff || depthDiff || orderDiff || forbidDiff;
}
export async function compareEntries(nameA, nameB, signal) {
    const promptsA = await getPresetPrompts(nameA);
    const promptsB = await getPresetPrompts(nameB);
    const links = JSON.parse(localStorage.getItem('zero_manual_links') || '{}');
    const keyPair = `${nameA}::${nameB}`;
    const pairLinks = links[keyPair] || {};
    const usedB = new Set();
    const allItems = [];
    const byIdentifier = new Map(promptsB.map(p => [p.identifier, p]));
    const mapBByName = new Map();
    promptsB.forEach(p => {
        const key = (p.name || p.identifier).trim();
        if (!mapBByName.has(key))
            mapBByName.set(key, p);
    });
    const reserved = new Set(Object.values(pairLinks).map(String));
    const unmatchedA = [];
    promptsA.forEach(pA => {
        const idA = pA.identifier;
        let pB = null;
        let type = '';
        if (pairLinks[idA]) {
            const idB = pairLinks[idA];
            pB = byIdentifier.get(idB);
            if (pB)
                type = 'manual';
        }
        if (!pB && !usedB.has(idA) && !reserved.has(String(idA)) && byIdentifier.has(idA)) {
            pB = byIdentifier.get(idA);
            type = 'matched';
        }
        if (!pB) {
            const key = (pA.name || pA.identifier).trim();
            if (mapBByName.has(key) && !reserved.has(String(mapBByName.get(key).identifier))) {
                pB = mapBByName.get(key);
                type = 'matched';
            }
        }
        if (pB) {
            usedB.add(pB.identifier);
            mapBByName.delete((pB.name || pB.identifier).trim());
            allItems.push({ idA: pA.identifier, idB: pB.identifier, name: (pA.name || pA.identifier), type: type, a: pA, b: pB });
        }
        else {
            unmatchedA.push(pA);
        }
    });
    const matchedAIds = new Set();
    let unmatchedB = promptsB.filter(p => !usedB.has(p.identifier));
    const similarityEnabled = localStorage.getItem('zero_contrast_similarity_enable') === 'true';
    const similarityThresholdVal = parseFloat(localStorage.getItem('zero_contrast_similarity_threshold') || '80') / 100.0;
    if (similarityEnabled && similarityThresholdVal > 0) {
        const aInfos = new Map();
        unmatchedA.forEach(p => {
            if (typeof p.content === 'string' && p.content.trim()) {
                aInfos.set(p.identifier, getBigrams(p.content));
            }
        });
        const bInfos = new Map();
        unmatchedB.forEach(p => {
            if (typeof p.content === 'string' && p.content.trim()) {
                bInfos.set(p.identifier, getBigrams(p.content));
            }
        });
        if (aInfos.size > 0 && bInfos.size > 0) {
            const unmatchedBSet = new Set(unmatchedB);
            let comparisonsCount = 0;
            for (const pA of unmatchedA) {
                const infoA = aInfos.get(pA.identifier);
                if (!infoA)
                    continue;
                let bestMatch = null;
                let highestScore = -1;
                for (const pB of unmatchedBSet) {
                    const infoB = bInfos.get(pB.identifier);
                    if (!infoB)
                        continue;
                    const b1 = infoA.cleanStr.length - 1;
                    const b2 = infoB.cleanStr.length - 1;
                    if (b1 <= 0 || b2 <= 0)
                        continue;
                    const maxPossible = (2.0 * Math.min(b1, b2)) / (b1 + b2);
                    if (maxPossible < similarityThresholdVal || maxPossible <= highestScore)
                        continue;
                    const score = getStringSimilarityFromInfos(infoA, infoB);
                    comparisonsCount++;
                    if (comparisonsCount % 300 === 0) {
                        await new Promise(resolve => setTimeout(resolve, 0));
                        if (signal?.aborted)
                            return;
                    }
                    if (score >= similarityThresholdVal && score > highestScore) {
                        highestScore = score;
                        bestMatch = pB;
                        if (score === 1.0) {
                            break;
                        }
                    }
                }
                if (bestMatch) {
                    allItems.push({
                        idA: pA.identifier,
                        idB: bestMatch.identifier,
                        name: (pA.name || pA.identifier),
                        type: 'matched',
                        a: pA,
                        b: bestMatch,
                        score: highestScore
                    });
                    usedB.add(bestMatch.identifier);
                    unmatchedBSet.delete(bestMatch);
                    matchedAIds.add(pA.identifier);
                }
            }
            unmatchedB = Array.from(unmatchedBSet);
        }
    }
    unmatchedA.forEach(pA => {
        if (!matchedAIds.has(pA.identifier)) {
            allItems.push({ idA: pA.identifier, idB: null, name: (pA.name || pA.identifier), type: 'onlyA', a: pA, b: null });
        }
    });
    unmatchedB.forEach(pB => {
        allItems.push({ idA: null, idB: pB.identifier, name: (pB.name || pB.identifier), type: 'onlyB', a: null, b: pB });
    });
    prepareDiff(allItems, nameA, nameB, hasPromptDifference);
    return { promptsA, promptsB, allItems };
}
export function pruneManualLinks(currentPresets) {
    const links = JSON.parse(localStorage.getItem('zero_manual_links') || '{}');
    const names = new Set(currentPresets);
    let changed = false;
    for (const key of Object.keys(links)) {
        const [pA, pB, extra] = key.split('::');
        if (extra != null)
            continue;
        if (!names.has(pA) || !names.has(pB)) {
            delete links[key];
            changed = true;
        }
    }
    if (changed)
        localStorage.setItem('zero_manual_links', JSON.stringify(links));
}
