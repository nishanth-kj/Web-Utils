import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/url-tools",
    title: "URL Tools",
    description: "Take links apart, build query strings and UTM campaign URLs, remove tracking parameters, and write redirect rules for six platforms.",
    keywords: [
        "url parser",
        "query string parser",
        "query string builder",
        "utm link builder",
        "utm remover",
        "tracking link cleaner",
        "redirect rules",
        "github url parser"
    ],
    applicationCategory: "DeveloperApplication",
    featureList: [
        "URL Parser",
        "Query String Parser",
        "Query String Builder",
        "UTM Link Builder",
        "UTM Remover",
        "Tracking Link Cleaner",
        "Redirect Rules",
        "GitHub URL Parser",
        "Runs entirely in your browser"
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
