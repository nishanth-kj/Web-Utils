import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/business-calculators",
    title: "Business & Marketing Calculators",
    description: "Calculate margin, markup, break-even, ROI, cash flow and advertising costs. Works in your browser.",
    keywords: [
        "profit margin calculator",
        "markup calculator",
        "break even calculator",
        "roi calculator",
        "roas calculator",
        "revenue calculator",
        "saas metrics calculator",
        "cagr calculator",
        "npv irr calculator",
        "payback period calculator",
    ],
    applicationCategory: "BusinessApplication",
    featureList: [
        "Profit Margin Calculator",
        "Markup Calculator",
        "Break EVEN Calculator",
        "Roi Calculator",
        "Roas Calculator",
        "Revenue Calculator",
        "Saas Metrics Calculator",
        "Cagr Calculator",
        "Npv Irr Calculator",
        "Payback Period Calculator",
        "Cash Flow Forecast",
        "Depreciation Calculator",
        "Commission Calculator",
        "Eoq Calculator",
        "Freelance Rate Calculator",
        "Meeting Cost Calculator",
        "Conversion Rate Calculator",
        "Cpc Calculator",
        "Cpm Calculator",
        "Ctr Calculator",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
