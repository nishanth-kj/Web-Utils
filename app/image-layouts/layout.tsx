import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/image-layouts",
    title: "Image Collage, Split & Text Tools",
    description: "Join, split, frame and label pictures: collages, contact sheets, watermarks, captions and memes. Works in your browser.",
    keywords: [
        "photo collage maker",
        "stitch images horizontal",
        "stitch screenshots vertical",
        "image splitter",
        "split image in half",
        "poster splitter",
        "contact sheet",
        "image overlay",
        "image watermark",
        "add text to image",
    ],
    applicationCategory: "MultimediaApplication",
    featureList: [
        "Photo Collage Maker",
        "Stitch Images Horizontal",
        "Stitch Screenshots Vertical",
        "Image Splitter",
        "Split Image In Half",
        "Poster Splitter",
        "Contact Sheet",
        "Image Overlay",
        "Image Watermark",
        "Add Text To Image",
        "Add Caption To Image",
        "Add Logo To Image",
        "Meme Generator",
        "Image Border Frame",
        "Polaroid Frame Maker",
        "Sprite Sheet Generator",
        "Images To GIF",
        "GIF Maker",
        "GIF Speed Changer",
        "GIF Resizer Optimizer",
        "GIF Frame Extractor",
        "Add Text To GIF",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
