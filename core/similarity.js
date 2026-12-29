const bigramCache = new Map();
export function getBigrams(str) {
    let cached = bigramCache.get(str);
    if (cached)
        return cached;
    const cleanStr = str.replace(/\s+/g, '');
    const bigrams = new Map();
    for (let i = 0; i < cleanStr.length - 1; i++) {
        const bigram = cleanStr.substr(i, 2);
        bigrams.set(bigram, (bigrams.get(bigram) || 0) + 1);
    }
    const result = { cleanStr, bigrams };
    bigramCache.set(str, result);
    if (bigramCache.size > 2000) {
        const firstKey = bigramCache.keys().next().value;
        bigramCache.delete(firstKey);
    }
    return result;
}
export function getStringSimilarityFromInfos(info1, info2) {
    if (info1.cleanStr === info2.cleanStr)
        return 1.0;
    if (info1.cleanStr.length < 2 || info2.cleanStr.length < 2)
        return 0;
    let intersection = 0;
    const map1 = info1.bigrams;
    const map2 = info2.bigrams;
    if (map1.size < map2.size) {
        for (const [bigram, count1] of map1.entries()) {
            const count2 = map2.get(bigram);
            if (count2 > 0) {
                intersection += count1 < count2 ? count1 : count2;
            }
        }
    }
    else {
        for (const [bigram, count2] of map2.entries()) {
            const count1 = map1.get(bigram);
            if (count1 > 0) {
                intersection += count1 < count2 ? count1 : count2;
            }
        }
    }
    return (2.0 * intersection) / (info1.cleanStr.length + info2.cleanStr.length - 2);
}
export function getStringSimilarity(str1, str2) {
    if (!str1 || !str2)
        return 0;
    if (str1 === str2)
        return 1.0;
    const info1 = getBigrams(str1);
    const info2 = getBigrams(str2);
    return getStringSimilarityFromInfos(info1, info2);
}
