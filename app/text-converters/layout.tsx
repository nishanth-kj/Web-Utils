import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/text-converters",
    title: "Text Encoding & Style Converters",
    description: "Turn text into bold, cursive or small letters, Morse code or braille, and fix hidden characters. Works in your browser.",
    keywords: [
        "fancy text generator",
        "bold text generator",
        "italic text generator",
        "cursive text generator",
        "small caps generator",
        "bubble text generator",
        "strikethrough text",
        "upside down text",
        "fancy to plain text",
        "ascii art banner",
    ],
    applicationCategory: "UtilitiesApplication",
    featureList: [
        "Fancy Text Generator",
        "Bold Text Generator",
        "Italic Text Generator",
        "Cursive Text Generator",
        "Small Caps Generator",
        "Bubble Text Generator",
        "Strikethrough Text",
        "Upside Down Text",
        "Fancy To Plain Text",
        "ASCII Art Banner",
        "ASCII Table",
        "Morse Code Translator",
        "Braille Translator",
        "Nato Phonetic Alphabet",
        "Rot13",
        "Classical Ciphers",
        "Transliterator",
        "Remove Diacritics",
        "Unicode Normalizer",
        "Smart Quotes To Straight",
        "Whitespace Visualizer",
        "Blank Character Copier",
        "Emoji Picker",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
