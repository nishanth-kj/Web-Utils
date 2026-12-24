import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/json-tools",
    title: "JSON, YAML & Data Converters",
    description: "Compare, flatten, query and convert JSON, XML, YAML, TOML and SQL data. Works in your browser.",
    keywords: [
        "json diff",
        "json minifier",
        "json validator",
        "json sort keys",
        "json flatten",
        "json unflatten",
        "json schema generator",
        "jsonpath tester",
        "json to csv",
        "json to sql",
    ],
    applicationCategory: "DeveloperApplication",
    featureList: [
        "JSON Diff",
        "JSON Minifier",
        "JSON Validator",
        "JSON Sort Keys",
        "JSON Flatten",
        "JSON Unflatten",
        "JSON Schema Generator",
        "Jsonpath Tester",
        "JSON To CSV",
        "JSON To SQL",
        "JSON To XML",
        "JSON String Escape",
        "JSON String Unescape",
        "Json5 To JSON",
        "Ndjson Converter",
        "YAML JSON Converter",
        "TOML JSON Converter",
        "Dotenv Ini Converter",
        "XML To JSON",
        "XML Validator",
        "Xpath Tester",
        "SQL Insert Generator",
        "SQL In Clause Generator",
        "GEOJSON Viewer",
        "GPX KML GEOJSON Converter",
        "Parquet Viewer",
        "Mock Data Generator",
        "Mock JSON Generator",
        "Mock CSV Generator",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
