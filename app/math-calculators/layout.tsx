import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/math-calculators",
    title: "Math Calculators",
    description: "Solve fractions, equations, matrices, statistics and geometry, with the steps or formula shown. Works in your browser.",
    keywords: [
        "basic calculator",
        "scientific calculator",
        "scientific calculator pro",
        "big number calculator",
        "fraction calculator",
        "ratio calculator",
        "proportion calculator",
        "percentage change calculator",
        "average calculator",
        "weighted average calculator",
    ],
    applicationCategory: "UtilitiesApplication",
    featureList: [
        "Basic Calculator",
        "Scientific Calculator",
        "Scientific Calculator Pro",
        "Big Number Calculator",
        "Fraction Calculator",
        "Ratio Calculator",
        "Proportion Calculator",
        "Percentage Change Calculator",
        "Average Calculator",
        "Weighted Average Calculator",
        "Exponent Root Calculator",
        "Logarithm Calculator",
        "Factorial Calculator",
        "Modulo Calculator",
        "Gcd Lcm Calculator",
        "Prime Checker",
        "Permutation Combination",
        "Probability Calculator",
        "Linear Equation Solver",
        "Quadratic Equation Solver",
        "Matrix Calculator",
        "Triangle Calculator",
        "Circle Calculator",
        "Shape Area Volume",
        "Rounding Calculator",
        "Significant Figures",
        "Scientific Notation",
        "Statistics Calculator",
        "Standard Deviation Calculator",
        "Percentile Calculator",
        "Frequency Counter",
        "Linear Regression Calculator",
        "Normal Distribution Calculator",
        "Final Grade Calculator",
        "Gpa Calculator",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
