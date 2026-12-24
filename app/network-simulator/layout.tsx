import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/network-simulator",
    title: "Network Simulator",
    description: "Build a network with PCs, switches, routers and servers in your browser, send pings and web requests, and watch each packet travel.",
    keywords: ["network simulator", "online network simulator", "packet simulator", "ping simulator", "subnetting practice", "routing simulator", "network topology", "learn networking"],
    applicationCategory: "EducationalApplication",
    featureList: [
        "PCs, laptops, servers, printers, switches, hubs, routers and Wi-Fi access points",
        "Ping, traceroute, DNS, web requests and DHCP",
        "Every packet shown moving along its cable, with addresses and TTL",
        "Plain explanations of why a packet didn't arrive",
        "Example networks, including one with a fault to find",
        "Runs entirely in your browser",
        "Free, no signup",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
