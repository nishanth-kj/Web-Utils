"use client";

import { htmlToJsx } from "@/lib/tools/developer";
import { CodeTool } from "./code-tool";

async function run({ code }: Record<string, string>): Promise<string> {
    if (!code.trim()) throw new Error("Paste some HTML.");
    return htmlToJsx(code);
}

export function HtmlToJsxPage() {
    return (
        <CodeTool
            name="HTML To Jsx"
            description="Convert HTML into JSX for a React component."
            inputLabel="HTML"
            sample={'<label for="email" class="field" style="font-size: 14px">Email</label>\n<input id="email" type="email" tabindex="1" disabled="">'}
            action="Convert to JSX"
            run={run}
            filename="component.jsx"
        />
    );
}
