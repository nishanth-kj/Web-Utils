import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/request-builder",
    title: "HTTP Request Code Generator",
    description: "Write cURL, fetch, Axios or HTTPie code for an HTTP request, or convert a cURL command to another language. Free and private in your browser.",
    keywords: [
        "curl generator",
        "curl converter",
        "fetch code",
        "axios code",
        "httpie command"
    ],
    applicationCategory: "DeveloperApplication",
    featureList: [
        "cURL Generator",
        "cURL Converter",
        "Fetch Code",
        "Axios Code",
        "HTTPie Command",
        "Runs entirely in your browser"
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
