/**
 * Ranked search that forgives typos: exact words first, then beginnings, parts of
 * words, and words that are a letter or two off. Names count more than descriptions.
 */

export interface SearchDocument<T> {
    value: T;
    name: string;
    /** Other names people may use for it. */
    keywords?: string;
    text?: string;
    /** Wins over others that fit about as well. */
    boost?: boolean;
}

interface Entry<T> {
    value: T;
    name: string;
    boost: number;
    /** The best weight each word has in this entry. */
    words: Map<string, number>;
}

export interface SearchIndex<T> {
    entries: Entry<T>[];
    vocabulary: string[];
}

const NAME = 1;
const KEYWORD = 0.7;
const TEXT = 0.35;

/** What people type on the left, what tools are called on the right. */
const SYNONYMS: Record<string, string[]> = {
    photo: ["image"], picture: ["image"], pic: ["image"], jpeg: ["jpg"], movie: ["video"], clip: ["video"], song: ["audio", "music"],
    shrink: ["compress", "resize"], reduce: ["compress"], smaller: ["compress"], combine: ["merge"], join: ["merge"], cut: ["trim", "split"],
    change: ["convert"], docx: ["word"], doc: ["word"], xls: ["excel"], xlsx: ["excel"], ppt: ["powerpoint"], colour: ["color"],
    pwd: ["password"], beautify: ["format"], prettify: ["format"], pretty: ["format"], sketch: ["draw"], paint: ["draw"], whiteboard: ["draw"],
    diff: ["compare"], guid: ["uuid"], timestamp: ["epoch"], notepad: ["text", "editor"], sign: ["signature"], esign: ["signature"],
};
const FILLER = new Set(["a", "an", "the", "to", "for", "of", "in", "my", "with", "and", "how", "i", "tool", "tools", "online", "free"]);

export function searchWords(text: string): string[] {
    return text
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .split(/[^\p{L}\p{M}\p{N}+#]+/u)
        .filter(Boolean);
}

export function createSearchIndex<T>(documents: readonly SearchDocument<T>[]): SearchIndex<T> {
    const vocabulary = new Set<string>();
    const entries = documents.map(({ value, name, keywords = "", text = "", boost }) => {
        const words = new Map<string, number>();
        const add = (source: string, weight: number) => {
            for (const word of searchWords(source)) {
                vocabulary.add(word);
                if (weight > (words.get(word) ?? 0)) words.set(word, weight);
            }
        };
        add(name, NAME);
        add(keywords, KEYWORD);
        add(text, TEXT);
        return { value, name: searchWords(name).join(""), boost: boost ? 0.15 : 0, words };
    });
    return { entries, vocabulary: [...vocabulary] };
}

/** Letters to add, drop, change or swap to turn one word into the other. Stops counting past `limit`. */
export function typoDistance(a: string, b: string, limit: number): number {
    if (Math.abs(a.length - b.length) > limit) return limit + 1;
    let before: number[] = [];
    let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        const row = [i];
        for (let j = 1; j <= b.length; j++) {
            row[j] = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
        }
        if (Math.min(...row) > limit) return limit + 1;
        before = previous;
        previous = row;
    }
    return previous[b.length];
}

/** How well a typed word fits a known one, from 0 to 1. */
function closeness(typed: string, word: string): number {
    if (typed === word) return 1;
    if (word.startsWith(typed)) return 0.75 + 0.2 * (typed.length / word.length);
    if (typed.length >= 4 && typed.startsWith(word) && word.length >= 4) return 0.7;
    if (typed.length >= 3 && word.includes(typed)) return 0.55;
    const limit = typed.length >= 7 ? 2 : typed.length >= 4 ? 1 : 0;
    // "jsn": too short to guess freely, but one missing letter is safe.
    if (typed.length === 3 && word.length === 4 && word[0] === typed[0] && typoDistance(typed, word, 1) === 1) return 0.5;
    if (!limit) return 0;
    const distance = typoDistance(typed, word, limit);
    if (distance <= limit) return 0.6 - distance * 0.1;
    // A typo in a word that is still being typed.
    if (word.length > typed.length && typoDistance(typed, word.slice(0, typed.length), 1) <= 1) return 0.4;
    return 0;
}

export function smartSearch<T>(index: SearchIndex<T>, query: string, limit = Infinity): T[] {
    const typed = searchWords(query);
    const meaningful = typed.filter((word) => !FILLER.has(word));
    const words = meaningful.length ? meaningful : typed;
    if (!words.length) return [];

    const fits = words.map((word) => {
        const scores = new Map<string, number>();
        for (const known of index.vocabulary) {
            let score = closeness(word, known);
            for (const synonym of SYNONYMS[word] ?? []) if (known === synonym || known.startsWith(synonym)) score = Math.max(score, 0.8);
            if (score) scores.set(known, score);
        }
        return scores;
    });
    const joined = words.join("");

    const ranked = index.entries.flatMap((entry, order) => {
        let total = 0;
        let found = 0;
        for (const scores of fits) {
            let best = 0;
            for (const [word, weight] of entry.words) best = Math.max(best, (scores.get(word) ?? 0) * weight);
            if (best) found++;
            total += best;
        }
        // "jsonformatter" for "JSON Formatter".
        const whole = joined.length >= 4 ? (entry.name === joined ? 1 : entry.name.startsWith(joined) ? 0.6 : entry.name.includes(joined) ? 0.4 : 0) : 0;
        if (whole) found = words.length;
        if (!found) return [];
        // Shorter names are the closer match when everything else is equal.
        const score = (total / words.length) * (found / words.length) ** 2 + whole + entry.boost - entry.name.length * 0.001;
        return [{ value: entry.value, score, complete: found === words.length, order }];
    });
    const complete = ranked.filter((hit) => hit.complete);
    const hits = (complete.length ? complete : ranked).sort((a, b) => b.score - a.score || a.order - b.order);
    const cutoff = (hits[0]?.score ?? 0) * 0.35;
    return hits.filter((hit) => hit.score >= cutoff).slice(0, limit).map((hit) => hit.value);
}
