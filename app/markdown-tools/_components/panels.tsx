"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "markdown-editor": dynamic(() => import("./markdown-editor").then((m) => m.MarkdownEditorPage), { loading }),
    "markdown-formatter": dynamic(() => import("./markdown-formatter").then((m) => m.MarkdownFormatterPage), { loading }),
    "markdown-table-generator": dynamic(() => import("./markdown-table-generator").then((m) => m.MarkdownTableGeneratorPage), { loading }),
    "markdown-toc-generator": dynamic(() => import("./markdown-toc-generator").then((m) => m.MarkdownTocGeneratorPage), { loading }),
    "markdown-link-extractor": dynamic(() => import("./markdown-link-extractor").then((m) => m.MarkdownLinkExtractorPage), { loading }),
    "markdown-diff": dynamic(() => import("./markdown-diff").then((m) => m.MarkdownDiffPage), { loading }),
    "markdown-to-html": dynamic(() => import("./markdown-to-html").then((m) => m.MarkdownToHtmlPage), { loading }),
    "html-to-markdown": dynamic(() => import("./html-to-markdown").then((m) => m.HtmlToMarkdownPage), { loading }),
    "rich-text-to-markdown": dynamic(() => import("./rich-text-to-markdown").then((m) => m.RichTextToMarkdownPage), { loading }),
    "strip-html-tags": dynamic(() => import("./strip-html-tags").then((m) => m.StripHtmlTagsPage), { loading }),
    "docx-to-markdown": dynamic(() => import("./docx-to-markdown").then((m) => m.DocxToMarkdownPage), { loading }),
    "epub-to-text": dynamic(() => import("./epub-to-text").then((m) => m.EpubToTextPage), { loading }),
};
