import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/text-tools",
    title: "Text Cleaner & Line Tools",
    description: "Clean, sort, find, replace, compare and count text, or pull out emails, links and numbers. Works in your browser.",
    keywords: [
        "text cleaner",
        "find and replace",
        "remove duplicate lines",
        "remove empty lines",
        "remove extra spaces",
        "trim whitespace",
        "sort lines",
        "reverse lines",
        "shuffle lines",
        "join split lines",
    ],
    applicationCategory: "UtilitiesApplication",
    featureList: [
        "Text Cleaner",
        "Find And Replace",
        "Remove Duplicate Lines",
        "Remove Empty Lines",
        "Remove Extra Spaces",
        "Trim Whitespace",
        "Sort Lines",
        "Reverse Lines",
        "Shuffle Lines",
        "Join Split Lines",
        "Line Numbers",
        "Line Break Formatter",
        "Word Wrap",
        "Add Prefix Suffix",
        "Text Repeater",
        "Reverse Text",
        "Text Diff",
        "Text Analyzer",
        "Character Counter",
        "Line Counter",
        "Sentence Counter",
        "Paragraph Counter",
        "Reading Time Calculator",
        "LETTER Frequency",
        "Duplicate Word Finder",
        "Repeated Phrase Finder",
        "Palindrome Checker",
        "Extract Emails",
        "Extract Urls",
        "Extract Numbers",
        "Extract Phone Numbers",
        "Extract Hashtags",
        "Extract Mentions",
        "Email List Cleaner",
        "Mail Merge",
        "Lorem Ipsum Generator",
        "Slug Generator",
        "Word Cloud Generator",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
