import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/social-image-maker",
    title: "Social Media Image Maker",
    description: "Make posts, stories, covers and thumbnails at the right size for each social network. Works in your browser.",
    keywords: [
        "social image maker",
        "instagram post image",
        "instagram story image",
        "instagram carousel splitter",
        "facebook cover image",
        "linkedin post image",
        "linkedin banner image",
        "x post image",
        "x header image",
        "youtube thumbnail image",
    ],
    applicationCategory: "UtilitiesApplication",
    featureList: [
        "Social Image Maker",
        "Instagram Post Image",
        "Instagram Story Image",
        "Instagram Carousel Splitter",
        "Facebook Cover Image",
        "Linkedin Post Image",
        "Linkedin Banner Image",
        "X Post Image",
        "X Header Image",
        "Youtube Thumbnail Image",
        "Youtube Banner Image",
        "Pinterest Pin Image",
        "Open Graph Image Maker",
        "Quote Card Maker",
        "Profile Picture Maker",
        "Social Image Resizer",
        "Social Image Size Guide",
        "Short Video Safe Zones",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
