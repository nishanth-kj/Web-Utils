"use client";

import { useId, useState } from "react";
import { Check, Copy, Download, Play } from "lucide-react";
import { ToolFrame } from "@/components/tool-kit/frame";
import { OptionSelect, type SelectOption } from "@/components/tool-kit/option-select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { downloadBytes } from "@/lib/download";
import { useSharedCode } from "./use-shared-code";

export interface CodeToolOption {
    id: string;
    label: string;
    defaultValue: string;
    options: SelectOption[];
}

/** Code in, options, a run button, and code out with copy and download. For tools that load a parser on first use. */
export function CodeTool({
    name,
    description,
    inputLabel,
    sample,
    options = [],
    action,
    run,
    note,
    filename,
}: {
    name: string;
    description: string;
    inputLabel: string;
    sample: string;
    options?: CodeToolOption[];
    action: string;
    run: (fields: Record<string, string>) => string | Promise<string>;
    note?: (input: string, output: string) => string;
    filename: string;
}) {
    const baseId = useId();
    const [code, setCode] = useSharedCode(sample);
    const [values, setValues] = useState(() => Object.fromEntries(options.map((option) => [option.id, option.defaultValue])));
    const [result, setResult] = useState<{ text: string; note: string } | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [copied, setCopied] = useState(false);

    const start = async () => {
        setError(null);
        setCopied(false);
        setBusy(true);
        try {
            const text = await run({ ...values, code });
            setResult({ text, note: note?.(code, text) ?? "" });
        } catch (caught) {
            setResult(null);
            setError(caught instanceof Error ? caught.message : "Could not process this code.");
        } finally {
            setBusy(false);
        }
    };

    const copy = async () => {
        if (!result) return;
        try {
            await navigator.clipboard.writeText(result.text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            setError("The browser blocked clipboard access. Select the output and copy it.");
        }
    };

    return (
        <ToolFrame name={name} description={description}>
            <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor={`${baseId}-input`}>{inputLabel}</Label>
                    <Textarea
                        id={`${baseId}-input`}
                        rows={10}
                        spellCheck={false}
                        className="min-h-48 font-mono text-sm"
                        value={code}
                        onChange={(event) => setCode(event.target.value)}
                    />
                </div>
                {options.length ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                        {options.map((option) => (
                            <div key={option.id} className="space-y-2">
                                <Label htmlFor={`${baseId}-${option.id}`}>{option.label}</Label>
                                <OptionSelect
                                    id={`${baseId}-${option.id}`}
                                    value={values[option.id]}
                                    onValueChange={(value) => setValues((current) => ({ ...current, [option.id]: value }))}
                                    options={option.options}
                                />
                            </div>
                        ))}
                    </div>
                ) : null}
                <div className="flex flex-wrap gap-2">
                    <Button type="button" disabled={busy} onClick={() => void start()}>
                        <Play className="size-4" aria-hidden />
                        {busy ? "Working…" : action}
                    </Button>
                    <Button type="button" variant="outline" disabled={!code} onClick={() => setCode("")}>
                        Clear
                    </Button>
                </div>
                {error ? (
                    <p role="alert" className="text-sm break-words text-destructive">
                        {error}
                    </p>
                ) : null}
                {result ? (
                    <div className="space-y-2" aria-live="polite">
                        <Label htmlFor={`${baseId}-output`}>Output</Label>
                        <Textarea id={`${baseId}-output`} readOnly rows={10} className="min-h-48 font-mono text-sm" value={result.text} />
                        {result.note ? <p className="text-xs text-muted-foreground">{result.note}</p> : null}
                        <div className="flex flex-wrap gap-2">
                            <Button type="button" variant="outline" size="sm" onClick={() => void copy()}>
                                {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                                {copied ? "Copied" : "Copy"}
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => downloadBytes(new TextEncoder().encode(result.text), filename, "text/plain;charset=utf-8")}
                            >
                                <Download className="size-4" aria-hidden />
                                Download
                            </Button>
                        </div>
                    </div>
                ) : null}
            </div>
        </ToolFrame>
    );
}
