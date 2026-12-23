import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/crypto",
    title: "UUID Generator",
    description: "Generate secure v4 and v7 UUIDs, one or a thousand at a time. Free online developer tool for cryptographic identifiers.",
    keywords: ["uuid generator", "guid generator", "crypto tools", "random string", "developer tools"],
    applicationCategory: "DeveloperApplication",
    featureList: [
        "Generate random v4 and time-sortable v7 UUIDs",
        "Up to 1,000 at once, to copy or download",
        "Runs entirely in your browser",
        "Nothing is uploaded",
        "Free, no signup",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
