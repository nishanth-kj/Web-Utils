"use client";

import { LiveTextTool, type LiveTextOption, type LiveTextResult } from "@/components/tool-kit/live-text-tool";
import { urlCodec } from "@/lib/dev-codecs";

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
        id: "scope",
        label: "Encode as",
        kind: "select",
        defaultValue: "value",
        options: [
            { value: "value", label: "One value" },
            { value: "url", label: "Whole URL" },
        ],
        hint: "Whole URL keeps : / ? & = and # as they are.",
    },
];

function compute(text: string, values: Record<string, string>): LiveTextResult {
    return { kind: "text", text: urlCodec(text, values) };
}

export function UrlEncoderPage() {
    return (
        <LiveTextTool
            name="URL Encode & Decode"
            description="Percent-encode text for a URL or decode it."
            options={OPTIONS}
            compute={compute}
            filename="url-encoded.txt"
        />
    );
}
