import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/network-tools",
    title: "Network & HTTP Tools",
    description: "Calculate IPv4 and IPv6 subnets, turn IP ranges into CIDR blocks, convert addresses, and look up ports, HTTP headers and status codes.",
    keywords: [
        "subnet calculator",
        "subnet splitter",
        "ip range to cidr",
        "ip address converter",
        "ipv6 calculator",
        "random ip & mac",
        "http status codes",
        "http headers",
        "common ports",
        "user agent parser",
        "browser info"
    ],
    applicationCategory: "DeveloperApplication",
    featureList: [
        "Subnet Calculator",
        "Subnet Splitter",
        "IP Range to CIDR",
        "IP Address Converter",
        "IPv6 Calculator",
        "Random IP & MAC",
        "HTTP Status Codes",
        "HTTP Headers",
        "Runs entirely in your browser"
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
