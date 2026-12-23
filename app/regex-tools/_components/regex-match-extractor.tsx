"use client";

import { LiveTextTool, type LiveTextOption, type LiveTextResult } from "@/components/tool-kit/live-text-tool";
import { regexExtract, slashNote } from "@/lib/dev-helpers";

const OPTIONS: LiveTextOption[] = [
    {
        "id": "pattern",
        "label": "Pattern",
        "kind": "text",
        "defaultValue": "\\d+"
    },
    {
        "id": "flags",
        "label": "Flags",
        "kind": "text",
        "defaultValue": "g"
    },
    {
        "id": "group",
        "label": "Capture group",
        "kind": "text",
        "defaultValue": "",
        "hint": "Number or name. Empty means the whole match."
    },
    {
        "id": "unique",
        "label": "Unique only",
        "kind": "checkbox",
        "defaultValue": "false"
    },
    {
        "id": "join",
        "label": "List matches",
        "kind": "select",
        "defaultValue": "lines",
        "options": [
            {
                "value": "lines",
                "label": "One per line"
            },
            {
                "value": "comma",
                "label": "Comma-separated"
            }
        ]
    }
];

function compute(text: string, values: Record<string, string>): LiveTextResult {
    const result = regexExtract(text, values);
    return { kind: "text", text: result, note: slashNote(values.pattern) ?? (text && !result ? "No matches." : undefined) };
}

export function RegexMatchExtractorPage() {
    return (
        <LiveTextTool
            name="Regex Match Extractor"
            description="Extract every regex match or capture group from text."
            options={OPTIONS}
            compute={compute}
            filename="regex-match-extractor.txt"
        />
    );
}
