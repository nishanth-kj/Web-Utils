import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/finance-calculators",
    title: "Finance Calculators",
    description: "Work out loans, mortgages, savings, investments, tax, tips and salary, with clear breakdowns. Works in your browser.",
    keywords: [
        "loan calculator",
        "emi calculator",
        "mortgage calculator",
        "compound interest calculator",
        "simple interest calculator",
        "savings goal calculator",
        "sip calculator",
        "inflation calculator",
        "rule of 72",
        "net worth calculator",
    ],
    applicationCategory: "BusinessApplication",
    featureList: [
        "Loan Calculator",
        "Emi Calculator",
        "Mortgage Calculator",
        "Compound Interest Calculator",
        "Simple Interest Calculator",
        "Savings Goal Calculator",
        "Sip Calculator",
        "Inflation Calculator",
        "Rule Of 72",
        "Net Worth Calculator",
        "Salary Converter",
        "Tip Calculator",
        "Split Bill Calculator",
        "Discount Calculator",
        "VAT Sales Tax Calculator",
        "Unit Price Comparison",
        "Currency Formatter",
        "Amount In Words",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
