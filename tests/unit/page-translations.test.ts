import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { Children, isValidElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import AboutPage from "@/app/about/page";
import ContactPage from "@/app/contact/page";
import FAQPage from "@/app/faq/page";
import PrivacyPage from "@/app/privacy/page";
import TermsPage from "@/app/terms/page";
import { LISTED_TOOLS } from "@/lib/constants/tools";
import { INDEXABLE_PATHS, INDEXED_LOCALES } from "@/lib/i18n/locale-url";
import { FULLY_TRANSLATED_LOCALES } from "@/lib/i18n/page-text";
import type { PhraseMap } from "@/lib/i18n/phrases";
import { TOOL_SEO_CONTENT } from "@/lib/seo/tool-seo-content";
import es from "@/lang/text/es.json";
import hi from "@/lang/text/hi.json";

type Text = { ui: Record<string, PhraseMap>; pages: PhraseMap; tools: PhraseMap };
const TEXT: Record<string, Text> = { es, hi };

/** Names, codes, keys and units that read the same in every language. */
const SAME_EVERYWHERE =
    /^(?:[^a-z]*|KB|MB|GB|Hz|fps|bin|\(ZIP\)|JavaScript|Python|BarcodeDetector|ZXing|Accept|IMG|V\(CE\)|\/div(?: ·)?|test-file|signature\.b64|WPA \/ WPA2 \/ WPA3|Comic Sans MS|America\/New_York|Array\[\{0\}\]|Object\{\{0\}\}|(?:(?:Ctrl|Shift|Alt|Esc|Space|Backspace|Digit1|[^a-z ]+) ?)+)$/;

function sourceFiles(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory() ? sourceFiles(join(dir, entry.name)) : entry.name.endsWith(".tsx") ? [join(dir, entry.name)] : [],
    );
}

/** Every phrase written as tx("…"). */
function writtenPhrases(): string[] {
    const phrases = new Set<string>();
    for (const file of [...sourceFiles("app"), ...sourceFiles("components")]) {
        for (const [, literal] of readFileSync(file, "utf8").matchAll(/\btx\(("(?:[^"\\]|\\.)*")/g)) phrases.add(JSON.parse(literal) as string);
    }
    return [...phrases];
}

function helpPhrases(): string[] {
    return INDEXABLE_PATHS.flatMap((path) => {
        const help = TOOL_SEO_CONTENT[path];
        if (!help) return [];
        return [
            help.what,
            ...help.steps,
            ...(help.examples ?? []).flatMap((example) => [example.title, example.body]),
            ...(help.limits ?? []),
            ...help.errors.flatMap((error) => [error.title, error.description]),
            ...help.faqs.flatMap((faq) => [faq.question, faq.answer]),
            ...(help.privacy ? [help.privacy] : []),
        ];
    });
}

function infoPhrases(): string[] {
    const found: string[] = [];
    const walk = (node: ReactNode) =>
        Children.forEach(node, (child) => {
            if (typeof child === "string") {
                const words = child.trim();
                if (/[a-z]{2}/i.test(words) && !/^\S+@\S+$|^[a-z]+\.info$/.test(words)) found.push(words);
            } else if (isValidElement(child)) walk((child.props as { children?: ReactNode }).children);
        });
    [AboutPage, ContactPage, FAQPage, PrivacyPage, TermsPage].forEach((Page) => walk(Page()));
    return found;
}

const placeholders = (text: string) => (text.match(/\{\d+\}/g) ?? []).sort().join();

describe("languages open to search engines", () => {
    it("are translated in full", () => {
        expect([...INDEXED_LOCALES].filter((locale) => locale !== "en").sort()).toEqual([...FULLY_TRANSLATED_LOCALES].sort());
    });

    it.each(FULLY_TRANSLATED_LOCALES)("%s has the text of every control, help section and information page", (locale) => {
        const text = TEXT[locale];
        const ui = new Set(Object.values(text.ui).flatMap((phrases) => Object.keys(phrases)));
        expect(writtenPhrases().filter((phrase) => !SAME_EVERYWHERE.test(phrase.trim()) && !ui.has(phrase))).toEqual([]);
        expect(helpPhrases().filter((phrase) => !text.pages[phrase])).toEqual([]);
        expect(infoPhrases().filter((phrase) => !text.pages[phrase])).toEqual([]);
        expect(LISTED_TOOLS.map((tool) => tool.description).filter((phrase) => !text.tools[phrase])).toEqual([]);
    });

    it.each(FULLY_TRANSLATED_LOCALES)("%s keeps the numbered placeholders", (locale) => {
        const text = TEXT[locale];
        const all = [...Object.values(text.ui), text.pages].flatMap((phrases) => Object.entries(phrases));
        // The privacy line leaves the tool name out in these languages.
        const wrong = all.filter(([english, translated]) => placeholders(english) !== placeholders(translated) && !english.startsWith("Your data stays"));
        expect(wrong).toEqual([]);
    });
});

describe("translated pages", () => {
    it("are plain markup on the server, so their text can be translated before rendering", () => {
        const clientPages = INDEXABLE_PATHS.filter((path) => path !== "/").filter((path) => {
            const file = join("app", path.slice(1), "page.tsx");
            return existsSync(file) && /^\s*["']use client/.test(readFileSync(file, "utf8"));
        });
        expect(clientPages).toEqual([]);
    });
});
