"use client";

import { typescriptToJavascript } from "@/lib/code-tools";
import { CodeTool, type CodeToolOption } from "./code-tool";

const SAMPLE = "interface User { name: string }\nexport const greet = (u: User): string => `Hi ${u.name}`;";

const OPTIONS: CodeToolOption[] = [
    {
        id: "jsx",
        label: "Contains JSX",
        defaultValue: "no",
        options: [
            { value: "no", label: "No" },
            { value: "yes", label: "Yes (TSX)" },
        ],
    },
    {
        id: "format",
        label: "Format output",
        defaultValue: "yes",
        options: [
            { value: "yes", label: "Yes" },
            { value: "no", label: "No" },
        ],
    },
];

export function TypescriptToJavascriptPage() {
    return (
        <CodeTool
            name="Typescript To Javascript"
            description="Strip TypeScript types and get plain JavaScript."
            inputLabel="TypeScript"
            sample={SAMPLE}
            options={OPTIONS}
            action="Convert to JavaScript"
            run={typescriptToJavascript}
            filename="converted.js"
        />
    );
}
