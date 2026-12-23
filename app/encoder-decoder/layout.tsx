import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/encoder-decoder",
    title: "Encoder & Decoder",
    description: "Encode and decode Base64, Base32, Base58, URLs, HTML entities and Punycode, or view text as Unicode, hex, binary or octal. Free and private in your browser.",
    keywords: [
        "base64 encode & decode",
        "base64 decoder",
        "base32",
        "base58 & base85",
        "url encode & decode",
        "url decoder",
        "html entity encoder",
        "html entity decoder",
        "punycode",
        "string escaper",
        "unicode escapes",
        "unicode code points",
        "unicode inspector",
        "text to hex",
        "hex to text",
        "text to binary",
        "text to octal",
        "text to ascii codes"
    ],
    applicationCategory: "DeveloperApplication",
    featureList: [
        "Base64 Encode & Decode",
        "Base64 Decoder",
        "Base32",
        "Base58 & Base85",
        "URL Encode & Decode",
        "URL Decoder",
        "HTML Entity Encoder",
        "HTML Entity Decoder",
        "Runs entirely in your browser"
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
