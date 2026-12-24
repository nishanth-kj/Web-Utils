import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/letter-case-tools",
    title: "Letter Case Tools",
    description: "Change text to one letter case at a time, from UPPERCASE to snake_case. Works in your browser.",
    keywords: [
        "uppercase",
        "lowercase",
        "title case",
        "sentence case",
        "camel case",
        "pascal case",
        "snake case",
        "kebab case",
        "constant case",
        "dot case",
    ],
    applicationCategory: "UtilitiesApplication",
    featureList: [
        "Uppercase",
        "Lowercase",
        "Title Case",
        "Sentence Case",
        "Camel Case",
        "Pascal Case",
        "Snake Case",
        "Kebab Case",
        "Constant Case",
        "Dot Case",
        "Path Case",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
