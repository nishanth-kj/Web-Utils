import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/photo-effects",
    title: "Photo Effects & Filters",
    description: "Apply filters, fix color and light, and turn photos into sketches, pixel art or ASCII art. Works in your browser.",
    keywords: [
        "image filters",
        "image effects",
        "grayscale image",
        "sepia filter",
        "invert colors",
        "blur image",
        "sharpen image",
        "image denoise",
        "auto white balance",
        "gamma correction",
    ],
    applicationCategory: "MultimediaApplication",
    featureList: [
        "Image Filters",
        "Image Effects",
        "Grayscale Image",
        "Sepia Filter",
        "Invert Colors",
        "Blur Image",
        "Sharpen Image",
        "Image Denoise",
        "Auto White Balance",
        "Gamma Correction",
        "Hue Shift",
        "Levels Curves Editor",
        "Lut Color Grading",
        "Colorize Image",
        "Duotone Effect",
        "Posterize Image",
        "Solarize Image",
        "Threshold Image",
        "Image Dithering",
        "Halftone Effect",
        "Emboss Effect",
        "Edge Detection",
        "Photo To Sketch",
        "Pixel Art Effect",
        "Image To ASCII",
        "Film Grain",
        "Vignette Effect",
        "Image To SVG Tracer",
        "Replace Color",
        "Remove Solid Background",
        "Remove White Background",
        "Chroma Key Remover",
        "Add Background To Image",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
