"use client";

import { minifyJavascript } from "@/lib/code-tools";
import { CodeTool, type CodeToolOption } from "./code-tool";

const SAMPLE = "// add two numbers\nfunction add(a, b) {\n    return a + b;\n}";

const OPTIONS: CodeToolOption[] = [
    {
        id: "comments",
        label: "Comments",
        defaultValue: "remove",
        options: [
            { value: "remove", label: "Remove" },
            { value: "keep", label: "Keep" },
        ],
    },
];

function savings(input: string, output: string): string {
    const percent = (((input.length - output.length) / input.length) * 100).toFixed(1);
    return `${input.length.toLocaleString("en-US")} → ${output.length.toLocaleString("en-US")} characters (${percent}% smaller). Variable names are kept.`;
}

export function JavascriptMinifierPage() {
    return (
        <CodeTool
            name="Javascript Minifier"
            description="Remove whitespace and comments from JavaScript."
            inputLabel="JavaScript"
            sample={SAMPLE}
            options={OPTIONS}
            action="Minify"
            run={minifyJavascript}
            note={savings}
            filename="script.min.js"
        />
    );
}
