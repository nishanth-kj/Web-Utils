import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/privacy-checkers",
    title: "Security & Privacy Checkers",
    description: "Check links, email headers and security headers, and hide or remove private details. Works in your browser.",
    keywords: [
        "suspicious url analyzer",
        "email header analyzer",
        "security headers analyzer",
        "csp generator",
        "homoglyph detector",
        "browser fingerprint viewer",
        "text redactor",
        "office metadata remover",
        "keyboard event inspector",
        "ai token counter",
    ],
    applicationCategory: "SecurityApplication",
    featureList: [
        "Suspicious URL Analyzer",
        "Email Header Analyzer",
        "Security Headers Analyzer",
        "Csp Generator",
        "Homoglyph Detector",
        "Browser Fingerprint Viewer",
        "Text Redactor",
        "Office Metadata Remover",
        "Keyboard Event Inspector",
        "AI Token Counter",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
