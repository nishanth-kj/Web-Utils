import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/regex-tools",
    title: "Regex Tools",
    description: "Test, explain, extract and split text with JavaScript regular expressions, or start from a ready-made pattern. Free and private in your browser.",
    keywords: [
        "regex tester",
        "regex explainer",
        "match extractor",
        "regex splitter",
        "regex escape",
        "pattern library"
    ],
    applicationCategory: "DeveloperApplication",
    featureList: [
        "Regex Tester",
        "Regex Explainer",
        "Match Extractor",
        "Regex Splitter",
        "Regex Escape",
        "Pattern Library",
        "Runs entirely in your browser"
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
