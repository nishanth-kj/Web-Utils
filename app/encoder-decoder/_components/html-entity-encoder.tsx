"use client";

import { isOn, LiveTextTool, type LiveTextOption, type LiveTextResult } from "@/components/tool-kit/live-text-tool";
import { encodeHtmlEntities, HTML_ENTITY_REFERENCE_ROWS, type HtmlEntityFormat, type HtmlEntityScope } from "@/lib/html-entities";

const OPTIONS: LiveTextOption[] = [
    {
        id: "format",
        label: "Entity format",
        kind: "select",
        defaultValue: "named",
        options: [
            { value: "named", label: "Named (&copy;)" },
            { value: "decimal", label: "Decimal (&#169;)" },
            { value: "hex", label: "Hex (&#xA9;)" },
        ],
    },
    {
        id: "scope",
        label: "Characters to encode",
        kind: "select",
        defaultValue: "non-ascii",
        options: [
            { value: "non-ascii", label: "HTML and non-ASCII" },
            { value: "special", label: "HTML only (< > & \" ')" },
            { value: "all", label: "Every character" },
        ],
    },
    { id: "quotes", label: "Encode quotes (\" and ')", kind: "checkbox", defaultValue: "true" },
    { id: "preserve", label: "Keep entities already in the text", kind: "checkbox", defaultValue: "false" },
];

function compute(text: string, values: Record<string, string>): LiveTextResult {
    if (!text) return { kind: "text", text: "" };
    const result = encodeHtmlEntities(text, {
        format: values.format as HtmlEntityFormat,
        scope: values.scope as HtmlEntityScope,
        encodeQuotes: isOn(values, "quotes"),
        preserveExistingEntities: isOn(values, "preserve"),
    });
    const kept = result.preservedCount ? `, ${result.preservedCount} existing kept` : "";
    return { kind: "text", text: result.text, note: `${result.encodedCount} encoded, ${result.unchangedCount} unchanged${kept}.` };
}

export function HtmlEntityEncoderPage() {
    return (
        <div className="space-y-6">
            <LiveTextTool
                name="HTML Entity Encoder"
                description="Convert HTML syntax, quotes and symbols to HTML entities."
                options={OPTIONS}
                compute={compute}
                filename="encoded-entities.txt"
                placeholder="<p>Tom & Jerry © 2026</p>"
            />
            <section className="space-y-2 border-t pt-5">
                <h3 className="text-sm font-semibold">Common HTML entities</h3>
                <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full min-w-[440px] border-collapse text-sm">
                        <thead>
                            <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                                {["Char", "Name", "Named", "Decimal", "Hex"].map((heading) => (
                                    <th key={heading} scope="col" className="px-3 py-2 font-medium">
                                        {heading}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {HTML_ENTITY_REFERENCE_ROWS.map((row) => (
                                <tr key={row.named} className="border-b last:border-0">
                                    <td className="px-3 py-1.5 font-mono font-semibold">{row.char}</td>
                                    <td className="px-3 py-1.5 text-muted-foreground">{row.label}</td>
                                    <td className="px-3 py-1.5 font-mono">{row.named}</td>
                                    <td className="px-3 py-1.5 font-mono">{row.decimal}</td>
                                    <td className="px-3 py-1.5 font-mono">{row.hex}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}
