"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "fancy-text-generator": dynamic(() => import("./fancy-text-generator").then((m) => m.FancyTextGeneratorPage), { loading }),
    "bold-text-generator": dynamic(() => import("./bold-text-generator").then((m) => m.BoldTextGeneratorPage), { loading }),
    "italic-text-generator": dynamic(() => import("./italic-text-generator").then((m) => m.ItalicTextGeneratorPage), { loading }),
    "cursive-text-generator": dynamic(() => import("./cursive-text-generator").then((m) => m.CursiveTextGeneratorPage), { loading }),
    "small-caps-generator": dynamic(() => import("./small-caps-generator").then((m) => m.SmallCapsGeneratorPage), { loading }),
    "bubble-text-generator": dynamic(() => import("./bubble-text-generator").then((m) => m.BubbleTextGeneratorPage), { loading }),
    "strikethrough-text": dynamic(() => import("./strikethrough-text").then((m) => m.StrikethroughTextPage), { loading }),
    "upside-down-text": dynamic(() => import("./upside-down-text").then((m) => m.UpsideDownTextPage), { loading }),
    "fancy-to-plain-text": dynamic(() => import("./fancy-to-plain-text").then((m) => m.FancyToPlainTextPage), { loading }),
    "ascii-art-banner": dynamic(() => import("./ascii-art-banner").then((m) => m.AsciiArtBannerPage), { loading }),
    "ascii-table": dynamic(() => import("./ascii-table").then((m) => m.AsciiTablePage), { loading }),
    "morse-code-translator": dynamic(() => import("./morse-code-translator").then((m) => m.MorseCodeTranslatorPage), { loading }),
    "braille-translator": dynamic(() => import("./braille-translator").then((m) => m.BrailleTranslatorPage), { loading }),
    "nato-phonetic-alphabet": dynamic(() => import("./nato-phonetic-alphabet").then((m) => m.NatoPhoneticAlphabetPage), { loading }),
    "rot13": dynamic(() => import("./rot13").then((m) => m.Rot13Page), { loading }),
    "classical-ciphers": dynamic(() => import("./classical-ciphers").then((m) => m.ClassicalCiphersPage), { loading }),
    "transliterator": dynamic(() => import("./transliterator").then((m) => m.TransliteratorPage), { loading }),
    "remove-diacritics": dynamic(() => import("./remove-diacritics").then((m) => m.RemoveDiacriticsPage), { loading }),
    "unicode-normalizer": dynamic(() => import("./unicode-normalizer").then((m) => m.UnicodeNormalizerPage), { loading }),
    "smart-quotes-to-straight": dynamic(() => import("./smart-quotes-to-straight").then((m) => m.SmartQuotesToStraightPage), { loading }),
    "whitespace-visualizer": dynamic(() => import("./whitespace-visualizer").then((m) => m.WhitespaceVisualizerPage), { loading }),
    "blank-character-copier": dynamic(() => import("./blank-character-copier").then((m) => m.BlankCharacterCopierPage), { loading }),
    "emoji-picker": dynamic(() => import("./emoji-picker").then((m) => m.EmojiPickerPage), { loading }),
};
