import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/csv-tools",
    title: "CSV Tools",
    description: "Clean, sort, split, join and convert CSV files without a spreadsheet program. Works in your browser.",
    keywords: [
        "csv cleaner",
        "csv formatter",
        "csv validator",
        "csv analyzer",
        "csv sort filter",
        "csv duplicate rows",
        "csv missing values",
        "csv split column",
        "csv merge columns",
        "csv join",
    ],
    applicationCategory: "DeveloperApplication",
    featureList: [
        "CSV Cleaner",
        "CSV Formatter",
        "CSV Validator",
        "CSV Analyzer",
        "CSV Sort Filter",
        "CSV Duplicate Rows",
        "CSV Missing Values",
        "CSV Split Column",
        "CSV Merge Columns",
        "CSV Join",
        "CSV Diff",
        "CSV Pivot Table",
        "CSV Transpose",
        "CSV Splitter",
        "CSV Random Sample",
        "CSV Delimiter Converter",
        "CSV To SQL",
        "CSV To TSV",
        "TSV To CSV",
        "Table Format Converter",
        "HTML Table To CSV",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
