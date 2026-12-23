import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/code-formatter",
    title: "Code Formatter & Converter",
    description: "Format, minify, check and convert HTML, CSS, JavaScript, TypeScript, SQL and GraphQL on one page. Free and private in your browser.",
    keywords: [
        "html formatter",
        "css formatter",
        "javascript formatter",
        "sql formatter",
        "graphql formatter",
        "html minifier",
        "css minifier",
        "javascript minifier",
        "sql minifier",
        "html validator",
        "html to jsx",
        "typescript to javascript",
        "json to typescript",
        "html table generator",
        "css specificity",
        "css playground"
    ],
    applicationCategory: "DeveloperApplication",
    featureList: [
        "HTML Formatter",
        "CSS Formatter",
        "JavaScript Formatter",
        "SQL Formatter",
        "GraphQL Formatter",
        "HTML Minifier",
        "CSS Minifier",
        "JavaScript Minifier",
        "Runs entirely in your browser"
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
