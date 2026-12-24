import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/markdown-tools",
    title: "Markdown & HTML Text Tools",
    description: "Convert, format and check Markdown and HTML, build tables, and read text from Word and EPUB files. Works in your browser.",
    keywords: [
        "markdown editor",
        "markdown formatter",
        "markdown table generator",
        "markdown toc generator",
        "markdown link extractor",
        "markdown diff",
        "markdown to html",
        "html to markdown",
        "rich text to markdown",
        "strip html tags",
    ],
    applicationCategory: "UtilitiesApplication",
    featureList: [
        "Markdown Editor",
        "Markdown Formatter",
        "Markdown Table Generator",
        "Markdown Toc Generator",
        "Markdown Link Extractor",
        "Markdown Diff",
        "Markdown To HTML",
        "HTML To Markdown",
        "Rich Text To Markdown",
        "Strip HTML Tags",
        "DOCX To Markdown",
        "EPUB To Text",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
