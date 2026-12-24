import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/svg-tools",
    title: "SVG & Pattern Tools",
    description: "Optimize and edit SVG files, draw blobs, waves and patterns, and make pixel art. Works in your browser.",
    keywords: [
        "svg optimizer",
        "svg inspector",
        "svg path editor",
        "svg sprite builder",
        "svg to react component",
        "svg blob generator",
        "svg wave generator",
        "pattern generator",
        "noise texture generator",
        "background generator",
    ],
    applicationCategory: "DesignApplication",
    featureList: [
        "SVG Optimizer",
        "SVG Inspector",
        "SVG Path Editor",
        "SVG Sprite Builder",
        "SVG To React Component",
        "SVG Blob Generator",
        "SVG Wave Generator",
        "Pattern Generator",
        "Noise Texture Generator",
        "Background Generator",
        "Pixel Art Editor",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
