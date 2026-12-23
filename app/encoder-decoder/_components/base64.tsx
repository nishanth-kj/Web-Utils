"use client";

import { LiveTextTool, type LiveTextOption, type LiveTextResult } from "@/components/tool-kit/live-text-tool";
import { base64Codec } from "@/lib/dev-codecs";

const OPTIONS: LiveTextOption[] = [
    {
        id: "mode",
        label: "Mode",
        kind: "select",
        defaultValue: "encode",
        options: [
            { value: "encode", label: "Encode" },
            { value: "decode", label: "Decode" },
        ],
    },
    {
        id: "alphabet",
        label: "Encode as",
        kind: "select",
        defaultValue: "standard",
        options: [
            { value: "standard", label: "Standard (+ / =)" },
            { value: "url", label: "URL-safe (- _, no =)" },
        ],
        hint: "Decoding reads both.",
    },
];

function compute(text: string, values: Record<string, string>): LiveTextResult {
    return { kind: "text", text: base64Codec(text, values) };
}

export function Base64Page() {
    return (
        <LiveTextTool
            name="Base64 Encode & Decode"
            description="Encode text to Base64 or decode Base64 to text."
            options={OPTIONS}
            compute={compute}
            filename="base64.txt"
        />
    );
}
