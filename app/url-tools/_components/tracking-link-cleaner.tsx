"use client";

import { LiveTextTool, type LiveTextOption, type LiveTextResult } from "@/components/tool-kit/live-text-tool";
import { cleanTrackingLinks, removeUtm } from "@/lib/dev-codecs";

type Scope = "all" | "utm";

const optionsFor = (scope: Scope): LiveTextOption[] => [
    {
        id: "scope",
        label: "Remove",
        kind: "select",
        defaultValue: scope,
        options: [
            { value: "all", label: "All known tracking" },
            { value: "utm", label: "Only utm_ tags" },
        ],
    },
];

const OPTIONS: Record<Scope, LiveTextOption[]> = { all: optionsFor("all"), utm: optionsFor("utm") };

function compute(text: string, values: Record<string, string>): LiveTextResult {
    return { kind: "text", text: values.scope === "utm" ? removeUtm(text) : cleanTrackingLinks(text) };
}

/** The link cleaner. UTM Remover is the same tool with "Only utm_ tags" already chosen. */
export function LinkCleaner({ scope }: { scope: Scope }) {
    return (
        <LiveTextTool
            name={scope === "utm" ? "UTM Remover" : "Tracking Link Cleaner"}
            description={
                scope === "utm"
                    ? "Strip utm_source, utm_medium and other UTM parameters from links."
                    : "Remove UTM, fbclid, gclid and other tracking parameters from links."
            }
            options={OPTIONS[scope]}
            compute={compute}
            placeholder="https://example.com/?utm_source=news&id=7"
            filename="clean-links.txt"
        />
    );
}

export function TrackingLinkCleanerPage() {
    return <LinkCleaner scope="all" />;
}
