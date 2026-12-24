import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/image-converter",
    title: "Image Converter, Compressor & Resizer",
    description: "Convert, compress, resize, crop, rotate and batch-process images on one page. Nothing is uploaded. Works in your browser.",
    keywords: [
        "image converter",
        "image compressor",
        "image resizer",
        "compress image to size",
        "image cropper",
        "circle crop",
        "rounded corners",
        "make image square",
        "image rotator",
        "image flipper",
    ],
    applicationCategory: "MultimediaApplication",
    featureList: [
        "Image Converter",
        "Image Compressor",
        "Image Resizer",
        "Compress Image To Size",
        "Image Cropper",
        "Circle Crop",
        "Rounded Corners",
        "Make Image Square",
        "Image Rotator",
        "Image Flipper",
        "HEIC To JPG",
        "HEIC To PNG",
        "HEIC To WEBP",
        "SVG To PNG",
        "SVG To JPG",
        "SVG To WEBP",
        "TIFF To PNG",
        "PNG To ICO",
        "Image To ICO",
        "JPG To GIF",
        "PNG To GIF",
        "Image To BASE64",
        "BASE64 To Image",
        "Image Dimensions",
        "Image DPI Changer",
        "Web Image Optimizer",
        "Batch Image Compressor",
        "Batch Image Converter",
        "Batch Image Resizer",
        "Batch Image Rotate",
        "Batch Image Transform",
        "Batch Crop To Ratio",
        "Batch Image Processor",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
