import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/unit-converter",
    title: "Unit Converter",
    description: "Convert length, weight, temperature, area, volume, speed, data size and more, all in one place. Works in your browser.",
    keywords: [
        "unit converter",
        "length converter",
        "weight converter",
        "temperature converter",
        "area converter",
        "volume converter",
        "speed converter",
        "data size converter",
        "cooking converter",
        "shoe size converter",
    ],
    applicationCategory: "UtilitiesApplication",
    featureList: [
        "Unit Converter",
        "Length Converter",
        "Weight Converter",
        "Temperature Converter",
        "Area Converter",
        "Volume Converter",
        "Speed Converter",
        "Data Size Converter",
        "Cooking Converter",
        "Shoe Size Converter",
        "Resolution Calculator",
        "Aspect Ratio Calculator",
        "DPI Print Size Calculator",
        "Fuel Cost Calculator",
        "Electricity Cost Calculator",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
