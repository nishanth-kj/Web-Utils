import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/image-inspector",
    title: "Image Inspector & Metadata Tools",
    description: "View an image's details, colors and camera data, or remove hidden information before you share it. Works in your browser.",
    keywords: [
        "image viewer",
        "image metadata viewer",
        "exif viewer",
        "exif editor",
        "exif remover",
        "strip image metadata",
        "image compare",
        "image histogram",
        "image color picker",
        "dominant color extractor",
    ],
    applicationCategory: "MultimediaApplication",
    featureList: [
        "Image Viewer",
        "Image Metadata Viewer",
        "EXIF Viewer",
        "EXIF Editor",
        "EXIF Remover",
        "Strip Image Metadata",
        "Image Compare",
        "Image Histogram",
        "Image Color Picker",
        "Dominant Color Extractor",
        "Palette From Image",
        "Image Color Blindness Preview",
        "Image Steganography",
        "Signature Extractor",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
