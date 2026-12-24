import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/css-generators",
    title: "CSS Generators",
    description: "Build shadows, buttons, layouts, patterns and animations visually, then copy the CSS. Works in your browser.",
    keywords: [
        "box shadow generator",
        "text shadow generator",
        "border radius generator",
        "dashed border generator",
        "css button generator",
        "css loader generator",
        "css keyframes generator",
        "cubic bezier editor",
        "css grid generator",
        "flexbox playground",
    ],
    applicationCategory: "DesignApplication",
    featureList: [
        "Box Shadow Generator",
        "Text Shadow Generator",
        "Border Radius Generator",
        "Dashed Border Generator",
        "CSS Button Generator",
        "CSS Loader Generator",
        "CSS Keyframes Generator",
        "Cubic Bezier Editor",
        "CSS Grid Generator",
        "Flexbox Playground",
        "Clip Path Maker",
        "CSS Triangle Generator",
        "CSS Blob Generator",
        "CSS Pattern Generator",
        "CSS Noise Generator",
        "Gradient Text Generator",
        "Mesh Gradient Generator",
        "Glassmorphism Generator",
        "Neumorphism Generator",
        "Neo Brutalism Generator",
        "Scrollbar Styler",
        "CSS Clamp Generator",
        "Responsive Font Calculator",
        "Type Scale Generator",
        "Spacing Scale Generator",
        "Px Rem Em Converter",
        "Viewport Unit Calculator",
        "Grid Snap Calculator",
        "Golden Ratio Calculator",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
