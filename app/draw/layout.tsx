import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/draw",
    title: "Diagram & Drawing Tool",
    description: "Draw flowcharts, architecture diagrams and whiteboards in your browser. Connect shapes, write labels, sketch freehand and export PNG or SVG.",
    keywords: ["drawing tool", "whiteboarding", "diagramming", "developer diagrams", "flowcharts", "architecture diagrams", "system design", "sketch"],
    applicationCategory: "DeveloperApplication",
    featureList: [
        "Draw flowcharts, architecture diagrams and whiteboards",
        "Arrows that stay connected when you move shapes",
        "Lasso selection, corner resizing, rotation, groups and layers",
        "Export to PNG or SVG, or save a file to edit later",
        "Works with mouse, pen and touch",
        "Runs entirely in your browser",
        "Nothing is uploaded",
        "Free, no signup",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
