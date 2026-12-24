import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/passport-photo-maker",
    title: "Passport Photo Maker",
    description: "Crop a photo to passport and visa sizes such as 35×45 mm or 2×2 in, and get a 6×4 inch print sheet. Your photo is not uploaded. Works in your browser.",
    keywords: [
        "passport photo maker",
        "passport",
        "photo",
        "maker",
        "image tool",
        "online image editor",
        "browser image converter",
        "no upload",
        "free online tool",
        "client-side",
        "privacy first",
        "no signup",
        "web utils",
    ],
    applicationCategory: "MultimediaApplication",
    featureList: [
        "Make passport and visa photos at the right size, with a 6×4 print sheet",
        "Runs entirely in your browser",
        "Inputs never leave your device",
        "Free, no signup"
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
