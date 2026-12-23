"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, CircleAlert, Download, LoaderCircle, X } from "lucide-react";
import { FileDropZone } from "@/components/tool-kit/file-drop-zone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { downloadBytes } from "@/lib/download";
import { formatBytes } from "@/lib/files";
import { canBatch, runOnFile, zipResults, type BatchRow } from "@/lib/pdf/batch";
import { OPEN_ACCEPT } from "@/lib/pdf/open";
import { defaultFields, pdfOperation, type PdfFile } from "@/lib/pdf/operations";
import { SignaturePad } from "./signature-pad";
import { ToolBrowser } from "./tool-browser";
import { ToolForm } from "./tool-form";

interface Item {
    id: string;
    file: File;
    row?: BatchRow;
}

const read = async (file: File): Promise<PdfFile> => ({ name: file.name, type: file.type, bytes: new Uint8Array(await file.arrayBuffer()) });

/** One tool over many files. Results are offered together as a ZIP. */
export function BatchScreen({ tool }: { tool: string | null }) {
    const [items, setItems] = useState<Item[]>([]);
    const [op, setOp] = useState(() => {
        const first = pdfOperation(tool);
        return first && canBatch(first) ? first : null;
    });
    const [values, setValues] = useState<Record<string, string>>(() => (op ? defaultFields(op) : {}));
    const [extra, setExtra] = useState<File[]>([]);
    const [password, setPassword] = useState("");
    const [working, setWorking] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const stop = useRef(false);

    useEffect(() => {
        stop.current = false;
        return () => {
            stop.current = true;
        };
    }, []);
    useEffect(() => {
        if (!working) return;
        const warn = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [working]);

    const clearRows = () => setItems((all) => all.map(({ id, file }) => ({ id, file })));

    const run = async () => {
        if (!op || working || !items.length) return;
        stop.current = false;
        setError(null);
        clearRows();
        setWorking(items[0].id);
        try {
            const shared = await Promise.all(extra.map(read));
            for (const { id, file } of items) {
                if (stop.current) break;
                setWorking(id);
                // Tools may take over the bytes they are given, so each file gets its own copy.
                const row = await runOnFile(op, await read(file), values, shared.map((f) => ({ ...f, bytes: f.bytes.slice() })), password);
                setItems((all) => all.map((item) => (item.id === id ? { ...item, row } : item)));
            }
        } catch (caught) {
            setError(caught instanceof Error ? caught.message : "A file could not be read.");
        } finally {
            setWorking(null);
        }
    };

    const rows = items.flatMap((item) => (item.row ? [item.row] : []));
    const results = rows.flatMap((row) => row.files);
    const failed = rows.filter((row) => !row.ok).length;
    const save = async () => {
        if (results.length === 1) downloadBytes(results[0].bytes, results[0].name, results[0].mime);
        else downloadBytes(await zipResults(results), `${op?.id ?? "batch"}-results.zip`, "application/zip");
    };

    return (
        <div className="h-full overflow-y-auto custom-scrollbar">
            <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
                <section className="space-y-4" aria-label="Files">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Many files at once</h1>
                        <p className="mt-1 text-sm text-muted-foreground">Add files, choose one tool, and download the results together. The originals are not changed.</p>
                    </div>
                    <FileDropZone
                        accept={OPEN_ACCEPT}
                        multiple
                        className="max-w-none"
                        label="Add files"
                        description="PDFs, images and documents. Drop here or click to choose."
                        onFile={() => undefined}
                        onFiles={(files) => {
                            if (!working) setItems((all) => [...all, ...files.map((file) => ({ id: crypto.randomUUID(), file }))]);
                        }}
                    />
                    {items.length ? (
                        <ul className="divide-y rounded-xl border bg-card" aria-label="Files to process">
                            {items.map(({ id, file, row }) => (
                                <li key={id} className="flex items-start gap-3 px-4 py-2.5">
                                    <span className="mt-0.5 grid size-4 shrink-0 place-items-center">
                                        {working === id ? <LoaderCircle className="size-4 animate-spin" aria-label="Working" /> : row?.ok ? <Check className="size-4" aria-label="Done" /> : row ? <CircleAlert className="size-4 text-destructive" aria-label="Failed" /> : null}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm">{file.name}</p>
                                        <p className={row && !row.ok ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>{row ? row.message : formatBytes(file.size)}</p>
                                    </div>
                                    <Button type="button" size="icon-sm" variant="ghost" aria-label={`Remove ${file.name}`} disabled={Boolean(working)} onClick={() => setItems((all) => all.filter((item) => item.id !== id))}><X className="size-4" /></Button>
                                </li>
                            ))}
                        </ul>
                    ) : null}
                    <div aria-live="polite" className="space-y-3">
                        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
                        {working ? (
                            <div className="flex items-center gap-3">
                                <p className="text-sm text-muted-foreground">{rows.length} of {items.length} finished</p>
                                <Button type="button" size="sm" variant="outline" onClick={() => (stop.current = true)}>Stop after this file</Button>
                            </div>
                        ) : rows.length ? (
                            <div className="flex flex-wrap items-center gap-3">
                                {results.length ? <Button type="button" onClick={() => void save()}><Download className="size-4" /> {results.length === 1 ? "Download the result" : `Download ${results.length} results`}</Button> : null}
                                <p className="text-sm text-muted-foreground">{rows.length - failed} finished{failed ? `, ${failed} failed` : ""}{rows.length < items.length ? `, ${items.length - rows.length} not started` : ""}.</p>
                            </div>
                        ) : null}
                    </div>
                </section>
                <aside className="space-y-4" aria-label="Tool for every file">
                    {op ? (
                        <>
                            <Button type="button" size="sm" variant="ghost" className="-ml-2" disabled={Boolean(working)} onClick={() => { setOp(null); setExtra([]); clearRows(); }}><ArrowLeft className="size-4" /> All tools</Button>
                            <div>
                                <h2 className="font-semibold leading-tight">{op.name}</h2>
                                <p className="mt-1 text-sm text-muted-foreground">{op.description}</p>
                            </div>
                            {op.id === "sign" ? <SignaturePad current={extra[0]} onChange={setExtra} /> : null}
                            <div className="space-y-2">
                                <Label htmlFor="batch-password">Password, if the files need one</Label>
                                <Input id="batch-password" type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} />
                            </div>
                            <ToolForm
                                op={op}
                                values={values}
                                extra={extra}
                                busy={Boolean(working)}
                                disabled={!items.length}
                                submitLabel={items.length ? `Run on ${items.length} ${items.length === 1 ? "file" : "files"}` : "Add files first"}
                                onValues={setValues}
                                onExtra={setExtra}
                                onRun={() => void run()}
                            />
                        </>
                    ) : (
                        <ToolBrowser
                            only={canBatch}
                            onChoose={(next) => {
                                setOp(next);
                                setValues(defaultFields(next));
                            }}
                        />
                    )}
                </aside>
            </div>
        </div>
    );
}
