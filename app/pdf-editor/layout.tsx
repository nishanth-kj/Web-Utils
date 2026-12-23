import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/pdf-editor",
    title: "PDF Editor",
    description: "Edit, merge, split, convert, compress, sign, redact and protect PDFs in one editor. Free and private: files never leave your browser.",
    keywords: [
        "pdf editor",
        "merge pdf",
        "split pdf",
        "compress pdf",
        "sign pdf",
        "pdf to word",
        "pdf to jpg",
        "jpg to pdf",
        "word to pdf",
        "protect pdf",
        "redact pdf",
        "organize pdf pages",
        "no upload pdf",
        "free online tool",
    ],
    applicationCategory: "UtilitiesApplication",
    featureList: [
        "Reorder, rotate, delete and extract pages",
        "Merge PDFs, images and documents",
        "Add text, images, signatures and page numbers",
        "Compress, OCR, redact and password-protect",
        "Convert to and from Word, images, HTML and text",
        "Files never leave your device",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
