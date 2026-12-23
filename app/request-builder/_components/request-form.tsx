"use client";

import { createContext, useContext, useId, useMemo, useState, type ReactNode } from "react";
import { Check, Copy, Download } from "lucide-react";
import { ToolFrame } from "@/components/tool-kit/frame";
import { OptionSelect } from "@/components/tool-kit/option-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { downloadBytes } from "@/lib/download";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"].map((method) => ({ value: method, label: method }));

const FIRST_REQUEST = {
    method: "GET",
    url: "https://api.example.com/items",
    headers: "Accept: application/json",
    body: "",
    curl: "curl -X POST https://api.example.com/items -H 'Content-Type: application/json' -d '{\"name\":\"pen\"}'",
    target: "fetch",
};

type RequestFields = typeof FIRST_REQUEST;

const RequestContext = createContext<{
    fields: RequestFields;
    setField: (id: keyof RequestFields, value: string) => void;
} | null>(null);

/** Holds what the user typed above the panels, so opening another generator keeps the request. */
export function RequestProvider({ children }: { children: ReactNode }) {
    const [fields, setFields] = useState(FIRST_REQUEST);
    const value = useMemo(
        () => ({
            fields,
            setField: (id: keyof RequestFields, next: string) => setFields((current) => ({ ...current, [id]: next })),
        }),
        [fields],
    );
    return <RequestContext.Provider value={value}>{children}</RequestContext.Provider>;
}

export function useRequestFields() {
    const context = useContext(RequestContext);
    if (!context) throw new Error("useRequestFields needs a RequestProvider above it.");
    return context;
}

/** Runs `build` on the current fields; bad input becomes a message instead of code. */
export function GeneratedCode({ build, filename }: { build: () => string; filename: string }) {
    const id = useId();
    const [copied, setCopied] = useState(false);
    let code = "";
    let error = "";
    try {
        code = build();
    } catch (caught) {
        error = caught instanceof Error ? caught.message : "Could not generate code for this request.";
    }

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            setCopied(false);
        }
    };

    return (
        <div className="space-y-2">
            {error ? (
                <p role="alert" className="text-sm break-words text-destructive">
                    {error}
                </p>
            ) : (
                <>
                    <Label htmlFor={id}>Generated code</Label>
                    <Textarea id={id} readOnly spellCheck={false} rows={12} className="font-mono text-sm" value={code} />
                </>
            )}
            <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" disabled={!code} onClick={() => void copy()}>
                    {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                    {copied ? "Copied" : "Copy"}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!code}
                    onClick={() => downloadBytes(new TextEncoder().encode(code), filename, "text/plain;charset=utf-8")}
                >
                    <Download className="size-4" aria-hidden />
                    Download
                </Button>
            </div>
        </div>
    );
}

/** The request form with the code that `generate` writes for it, updated as the user types. */
export function RequestGenerator({
    name,
    description,
    generate,
    filename,
}: {
    name: string;
    description: string;
    generate: (fields: Record<string, string>) => string;
    filename: string;
}) {
    const id = useId();
    const { fields, setField } = useRequestFields();
    return (
        <ToolFrame name={name} description={description}>
            <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-[8rem_minmax(0,1fr)]">
                    <div className="space-y-2">
                        <Label htmlFor={`${id}-method`}>Method</Label>
                        <OptionSelect id={`${id}-method`} value={fields.method} onValueChange={(value) => setField("method", value)} options={METHODS} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor={`${id}-url`}>URL</Label>
                        <Input
                            id={`${id}-url`}
                            inputMode="url"
                            autoComplete="off"
                            spellCheck={false}
                            placeholder="https://api.example.com/items"
                            value={fields.url}
                            onChange={(event) => setField("url", event.target.value)}
                        />
                    </div>
                </div>
                <div className="space-y-2">
                    <Label htmlFor={`${id}-headers`}>Headers</Label>
                    <Textarea
                        id={`${id}-headers`}
                        rows={3}
                        spellCheck={false}
                        className="font-mono text-sm"
                        placeholder={"Accept: application/json\nAuthorization: Bearer token"}
                        aria-describedby={`${id}-headers-hint`}
                        value={fields.headers}
                        onChange={(event) => setField("headers", event.target.value)}
                    />
                    <p id={`${id}-headers-hint`} className="text-xs text-muted-foreground">
                        One header per line, written as Name: value.
                    </p>
                </div>
                <div className="space-y-2">
                    <Label htmlFor={`${id}-body`}>Body (optional)</Label>
                    <Textarea
                        id={`${id}-body`}
                        rows={4}
                        spellCheck={false}
                        className="font-mono text-sm"
                        placeholder={'{"name": "pen"}'}
                        value={fields.body}
                        onChange={(event) => setField("body", event.target.value)}
                    />
                </div>
                <GeneratedCode build={() => generate(fields)} filename={filename} />
            </div>
        </ToolFrame>
    );
}
