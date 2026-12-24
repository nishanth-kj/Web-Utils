import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/mockup-maker",
    title: "Mockup & Screenshot Maker",
    description: "Put screenshots in browser, phone, laptop and window frames, and make icons and placeholder images.",
    keywords: [
        "screenshot studio",
        "browser mockup",
        "laptop mockup",
        "phone mockup",
        "mac window frame",
        "windows window frame",
        "app icon generator",
        "favicon generator",
        "text favicon",
        "placeholder image generator",
    ],
    applicationCategory: "MultimediaApplication",
    featureList: [
        "Screenshot Studio",
        "Browser Mockup",
        "Laptop Mockup",
        "Phone Mockup",
        "MAC Window Frame",
        "Windows Window Frame",
        "App Icon Generator",
        "Favicon Generator",
        "Text Favicon",
        "Placeholder Image Generator",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
