"use client";

import { formatJavascript } from "@/lib/code-tools";
import { CodeTool, type CodeToolOption } from "./code-tool";

const SAMPLE = "const a={b:1,c:[1,2,3]};function f(x){return x*2}";

const OPTIONS: CodeToolOption[] = [
    {
        id: "parser",
        label: "Language",
        defaultValue: "babel",
        options: [
            { value: "babel", label: "JavaScript" },
            { value: "typescript", label: "TypeScript" },
        ],
    },
    {
        id: "indent",
        label: "Indent",
        defaultValue: "4",
        options: [
            { value: "2", label: "2 spaces" },
            { value: "4", label: "4 spaces" },
            { value: "tab", label: "Tabs" },
        ],
    },
    {
        id: "quotes",
        label: "Quotes",
        defaultValue: "double",
        options: [
            { value: "double", label: "Double" },
            { value: "single", label: "Single" },
        ],
    },
    {
        id: "semi",
        label: "Semicolons",
        defaultValue: "yes",
        options: [
            { value: "yes", label: "Yes" },
            { value: "no", label: "No" },
        ],
    },
];

export function JavascriptFormatterPage() {
    return (
        <CodeTool
            name="Javascript Formatter"
            description="Format JavaScript and TypeScript with Prettier."
            inputLabel="Code"
            sample={SAMPLE}
            options={OPTIONS}
            action="Format code"
            run={formatJavascript}
            filename="formatted.js"
        />
    );
}
