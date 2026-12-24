import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/marketing-tools",
    title: "SEO & Social Text Tools",
    description: "Preview search results and link cards, write tags and sitemaps, and check headlines and captions. Works in your browser.",
    keywords: [
        "meta tag generator",
        "serp snippet preview",
        "open graph preview",
        "schema markup generator",
        "robots.txt generator",
        "sitemap xml generator",
        "rss feed viewer",
        "keyword density checker",
        "headline analyzer",
        "email subject tester",
    ],
    applicationCategory: "UtilitiesApplication",
    featureList: [
        "Meta Tag Generator",
        "Serp Snippet Preview",
        "Open Graph Preview",
        "Schema Markup Generator",
        "Robots.txt Generator",
        "Sitemap XML Generator",
        "RSS Feed Viewer",
        "Keyword Density Checker",
        "Headline Analyzer",
        "Email Subject Tester",
        "Social Character Counter",
        "Thread Splitter",
        "Caption Formatter",
        "Hashtag Formatter",
        "Hashtag Suggester",
        "Youtube Chapters Formatter",
        "Link In Bio Builder",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
