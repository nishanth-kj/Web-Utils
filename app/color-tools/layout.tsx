import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/color-tools",
    title: "Color Tools",
    description: "Convert, mix and check colors, and build palettes for websites and designs. Works in your browser.",
    keywords: [
        "color converter",
        "color mixer",
        "palette generator",
        "random color generator",
        "dark mode palette generator",
        "color gamut checker",
        "color blindness simulator",
        "color temperature converter",
        "css filter from color",
        "font pairing",
    ],
    applicationCategory: "DesignApplication",
    featureList: [
        "Color Converter",
        "Color Mixer",
        "Palette Generator",
        "Random Color Generator",
        "Dark Mode Palette Generator",
        "Color Gamut Checker",
        "Color Blindness Simulator",
        "Color Temperature Converter",
        "CSS Filter From Color",
        "Font Pairing",
        "Font Preview",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
