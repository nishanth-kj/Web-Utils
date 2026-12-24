import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/health-calculators",
    title: "Health & Fitness Calculators",
    description: "Estimate BMI, body fat, daily calories, ideal weight and running pace. For information only. Works in your browser.",
    keywords: [
        "bmi calculator",
        "body fat calculator",
        "calorie calculator",
        "ideal weight calculator",
        "running pace calculator",
        "sleep calculator",
        "due date calculator",
    ],
    applicationCategory: "UtilitiesApplication",
    featureList: [
        "BMI Calculator",
        "Body Fat Calculator",
        "Calorie Calculator",
        "Ideal Weight Calculator",
        "Running Pace Calculator",
        "Sleep Calculator",
        "Due Date Calculator",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
