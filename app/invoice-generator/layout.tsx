import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/invoice-generator",
    title: "Invoice & Business Document Maker",
    description: "Create invoices, quotes, receipts, purchase orders and other business documents to print or save as PDF. Works in your browser.",
    keywords: [
        "invoice generator",
        "proforma invoice",
        "quote generator",
        "credit note generator",
        "receipt generator",
        "simple bill generator",
        "purchase order generator",
        "packing slip generator",
        "timesheet to invoice",
        "expense report",
    ],
    applicationCategory: "BusinessApplication",
    featureList: [
        "Invoice Generator",
        "Proforma Invoice",
        "Quote Generator",
        "Credit Note Generator",
        "Receipt Generator",
        "Simple Bill Generator",
        "Purchase Order Generator",
        "Packing Slip Generator",
        "Timesheet To Invoice",
        "Expense Report",
        "Receipt Scanner",
        "Business Card Maker",
        "Email Signature Generator",
        "Signature Generator",
        "Nda Generator",
        "Privacy Policy Generator",
        "Swot Analysis",
        "Business Model Canvas",
        "Gantt Chart Maker",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
