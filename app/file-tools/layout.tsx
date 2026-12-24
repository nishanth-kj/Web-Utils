import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/file-tools",
    title: "File Viewer & Utility Tools",
    description: "Open unusual file types, compare and split files, check checksums and rename in bulk. Works in your browser.",
    keywords: [
        "file type detector",
        "file inspector",
        "file compare",
        "file checksum",
        "checksum file tool",
        "duplicate file finder",
        "file splitter joiner",
        "batch file rename",
        "dummy file generator",
        "folder overview",
    ],
    applicationCategory: "UtilitiesApplication",
    featureList: [
        "File Type Detector",
        "File Inspector",
        "File Compare",
        "File Checksum",
        "Checksum File Tool",
        "Duplicate File Finder",
        "File Splitter Joiner",
        "Batch File Rename",
        "Dummy File Generator",
        "Folder Overview",
        "Folder Size Analyzer",
        "Folder Tree Generator",
        "GZIP Tool",
        "Zip Browser",
        "HEX Viewer",
        "Text Encoding Converter",
        "Line Ending Converter",
        "Bom Remover",
        "MIME Type Lookup",
        "DOCX Viewer",
        "Odt Viewer",
        "Notebook Viewer",
        "Eml Viewer",
        "Outlook Msg Viewer",
        "VCF Contacts Converter",
        "ICS Calendar Tool",
        "Plist Viewer",
        "Torrent File Inspector",
        "Apk Inspector",
        "Pe Elf Inspector",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
