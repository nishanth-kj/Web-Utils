import type { Locale } from "@/lib/i18n";
import { fillText, type PhraseMap } from "@/lib/i18n/phrases";
import es from "@/lang/text/es.json";
import hi from "@/lang/text/hi.json";

/**
 * Everything written on a page, translated, from lang/text/<locale>.json.
 * `ui` is the text of each tool's controls by route ("shared" is used by several),
 * `pages` the help and information pages, `tools` the tool descriptions.
 * Used only while building pages. Never import this from a client component:
 * every visitor would download the text of all pages.
 */
type LocaleText = { ui: Record<string, PhraseMap>; pages: PhraseMap; tools: PhraseMap };

const TEXT: Partial<Record<Locale, LocaleText>> = { es, hi };

/** Languages whose pages are translated in full. Only these may be in INDEXED_LOCALES. */
export const FULLY_TRANSLATED_LOCALES = Object.keys(TEXT) as Locale[];

/** Phrases for the controls on one page: what several pages share, plus its own. Null if the language isn't translated. */
export function uiPhrases(locale: Locale, path: string): PhraseMap | null {
    const text = TEXT[locale];
    if (!text) return null;
    if (path === "/") return text.tools;
    return { ...text.ui.shared, ...text.ui[path.slice(1)] };
}

export type PageText = (english: string, ...values: unknown[]) => string;

/** Translates help, information pages, tool names and descriptions. Null if the language isn't translated. */
export function pageText(locale: Locale): PageText | null {
    const text = TEXT[locale];
    if (!text) return null;
    return (english, ...values) => fillText(text.pages[english] ?? text.tools[english] ?? english, values);
}

