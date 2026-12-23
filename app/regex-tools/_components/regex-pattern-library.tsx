"use client";

import { SeparateInput } from "@/app/regex-tools/_components/separate-input";
import { LiveTextTool, type LiveTextOption, type LiveTextResult } from "@/components/tool-kit/live-text-tool";
import { regexLibrary } from "@/lib/dev-helpers";

const OPTIONS: LiveTextOption[] = [];

function compute(text: string): LiveTextResult {
    return { kind: "text", text: regexLibrary(text) };
}

export function RegexPatternLibraryPage() {
    return (
        <SeparateInput>
            <LiveTextTool
                name="Regex Pattern Library"
                description="Browse ready-made regular expressions for emails, URLs, dates, IPs and more."
                options={OPTIONS}
                compute={compute}
                filename="regex-pattern-library.txt"
                placeholder="Type a name to filter the list, for example email or date"
            />
        </SeparateInput>
    );
}
