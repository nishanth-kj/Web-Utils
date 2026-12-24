import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/video-tools",
    title: "Video Converter & Editor Tools",
    description: "Convert, crop, trim, join and resize videos, or save frames and thumbnails from them. Works in your browser.",
    keywords: [
        "video converter",
        "mov to mp4",
        "mp4 to webm",
        "webm to mp4",
        "trim video",
        "crop video",
        "resize video",
        "rotate flip video",
        "video speed changer",
        "video merger",
    ],
    applicationCategory: "MultimediaApplication",
    featureList: [
        "Video Converter",
        "MOV To MP4",
        "MP4 To Webm",
        "Webm To MP4",
        "Trim Video",
        "Crop Video",
        "Resize Video",
        "Rotate Flip Video",
        "Video Speed Changer",
        "Video Merger",
        "Video Looper",
        "Mute Video",
        "Video Volume Booster",
        "Add Text To Video",
        "Images To Video",
        "Audiogram Video Maker",
        "Video Frame Extractor",
        "Video Thumbnail Grid",
        "Video Metadata",
        "Webcam Recorder",
        "Webcam Photo",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
