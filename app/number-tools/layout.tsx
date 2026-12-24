import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/number-tools",
    title: "Number & Random Generators",
    description: "Convert number bases and Roman numerals, pick random names and numbers, or roll dice. Works in your browser.",
    keywords: [
        "number base converter",
        "bitwise calculator",
        "roman numeral converter",
        "number to words",
        "random number generator",
        "random picker",
        "random name generator",
        "random team generator",
        "dice roller",
        "ohms law",
    ],
    applicationCategory: "UtilitiesApplication",
    featureList: [
        "Number Base Converter",
        "Bitwise Calculator",
        "Roman Numeral Converter",
        "Number To Words",
        "Random Number Generator",
        "Random Picker",
        "Random Name Generator",
        "Random Team Generator",
        "Dice Roller",
        "Ohms Law",
        "Speed Distance Time",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
