"use client";

import { createElement, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Combine, Download, Files, FileText, Maximize, Printer, Redo2, ScrollText, ShieldCheck, Undo2, ZoomIn, ZoomOut } from "lucide-react";
import { FileDropZone } from "@/components/tool-kit/file-drop-zone";
import { OptionSelect } from "@/components/tool-kit/option-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { downloadBytes } from "@/lib/download";
import { formatBytes } from "@/lib/files";
import { DEFAULT_OPEN_OPTIONS, OPEN_ACCEPT, type OpenOptions } from "@/lib/pdf/open";
import { defaultFields, pdfOperation, type PdfFile, type PdfOperation, type PdfResult } from "@/lib/pdf/operations";
import type { Mark } from "@/lib/pdf/markup";
import type { PagePlan, TextEdit, TextItem, TextStyle } from "@/lib/pdf/page-edits";
import { canBatch } from "@/lib/pdf/batch";
import type { SavedDocument } from "@/lib/pdf/saved-work";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { EditTextLayer, EditTextPanel } from "./edit-text";
import { MarkupLayer, type MarkStyle, type MarkTool } from "./markup-layer";
import { firstMarkTool, MarkupPanel } from "./markup-panel";
import { PageCanvas } from "./page-canvas";
import { PagesPanel } from "./pages-panel";
import { PageScroll } from "./page-scroll";
import { PageStrip } from "./page-strip";
import { ReadAloudPanel } from "./read-aloud-panel";
import { SavedWorkList } from "./saved-work-list";
import { SignaturePad } from "./signature-pad";
import { TextLayer } from "./text-layer";
import { TextPanel } from "./text-panel";
import { ToolBrowser } from "./tool-browser";
import { ToolForm } from "./tool-form";
import { toolIcon } from "./tool-icons";
import { usePageLines, type VisibleLine } from "./use-page-lines";
import { usePdfDocument } from "./use-pdf-document";
import { hasPending, type EditorSnapshot, type History } from "./workspace-store";

const PDF = "application/pdf";
/** Older versions are dropped so long sessions do not hold every copy in memory. */
const MAX_VERSIONS = 15;

const MARK_TOOLS = ["markup", "notes", "make-form"];
/** Tools that draw on the page, so it is shown on its own. */
const PAGE_TOOLS = ["text", "edit-text", ...MARK_TOOLS];
const MARK_STYLES: Partial<Record<MarkTool, MarkStyle>> = {
    highlight: { color: "#facc15", width: 1, opacity: 0.5 },
    cover: { color: "#ffffff", width: 1, opacity: 1 },
    note: { color: "#facc15", width: 1, opacity: 1 },
};
const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3];

const stem = (name: string) => name.replace(/\.[^.]+$/, "") || "document";
const errorText = (caught: unknown) => (caught instanceof Error ? caught.message : "Something went wrong. Try again.");
const toPdfFile = async (file: File): Promise<PdfFile> => ({ name: file.name, type: file.type, bytes: new Uint8Array(await file.arrayBuffer()) });

const noSubscribe = () => () => undefined;
const toolFromUrl = () => new URLSearchParams(window.location.search).get("tool");

/** One document with its tools, or the start screen while nothing is open. */
export function DocumentEditor({
    initial,
    files: waiting,
    linked,
    onSnapshot,
    onBusy,
    onSeparate,
    onRestore,
    onBatch,
}: {
    initial?: EditorSnapshot;
    /** Files to open straight away. */
    files?: File[];
    /** Start with the tool named in the address. */
    linked: boolean;
    onSnapshot: (snapshot: EditorSnapshot) => void;
    onBusy: (busy: boolean) => void;
    onSeparate: (files: File[]) => void;
    onRestore: (documents: SavedDocument[]) => void;
    onBatch: (tool: string | null) => void;
}) {
    const linkedTool = useSyncExternalStore(noSubscribe, toolFromUrl, () => null);
    const [chosenTool, setChosenTool] = useState<string | null | undefined>(initial ? initial.tool : linked ? undefined : null);
    const op = pdfOperation(chosenTool === undefined ? linkedTool : chosenTool);

    const [history, setHistory] = useState<History | null>(initial?.history ?? null);
    const [values, setValues] = useState<Record<string, Record<string, string>>>(initial?.values ?? {});
    const [extra, setExtra] = useState<File[]>([]);
    const [busy, setBusy] = useState(false);
    const running = useRef(false);
    const [error, setError] = useState<string | null>(null);
    const [result, setResult] = useState<PdfResult | null>(null);
    const [locked, setLocked] = useState<{ files: PdfFile[]; message: string } | null>(null);
    const [password, setPassword] = useState("");
    const [options, setOptions] = useState<OpenOptions>(DEFAULT_OPEN_OPTIONS);
    const [separate, setSeparate] = useState(false);
    const [zoom, setZoom] = useState(initial?.zoom ?? 1);
    const addInput = useRef<HTMLInputElement>(null);
    const [page, setPage] = useState(initial?.page ?? 0);
    const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
    const [pageSize, setPageSize] = useState({ width: 595, height: 842 });
    const [items, setItems] = useState<TextItem[]>(initial?.pending.items ?? []);
    const [style, setStyle] = useState<TextStyle>(initial?.pending.style ?? { font: "sans", size: 14, color: "#000000" });
    const [edits, setEdits] = useState<TextEdit[]>(initial?.pending.edits ?? []);
    const [activeEdit, setActiveEdit] = useState<string | null>(null);
    const [marks, setMarks] = useState<Mark[]>(initial?.pending.marks ?? []);
    const [activeMark, setActiveMark] = useState<string | null>(null);
    const [markTool, setMarkTool] = useState<MarkTool>("highlight");
    const [markStyles, setMarkStyles] = useState(MARK_STYLES);
    const [scrolling, setScrolling] = useState(false);
    const shell = useRef<HTMLDivElement>(null);
    const markSet = op && MARK_TOOLS.includes(op.id) ? op.id : null;
    // A deep link opens a set without a click, so fall back to that set's first tool.
    const tool = markSet && markSet !== "markup" && markTool === "highlight" ? firstMarkTool(markSet) : markTool;
    const marked = marks.find((m) => m.id === activeMark);
    const markStyle: MarkStyle = tool === "select" && marked ? marked : (markStyles[tool] ?? { color: "#ef4444", width: 2, opacity: 1 });
    const pending = hasPending({ items, style, edits, marks });

    const bytes = history?.versions[history.at] ?? null;
    const { doc, error: previewError, ready } = usePdfDocument(history?.id ?? "", bytes);
    // Page actions wait for the preview, so they never act on an outdated page count.
    const blocked = busy || !ready;
    const current = doc ? Math.min(page, doc.numPages - 1) : 0;

    useEffect(() => {
        onSnapshot({ history, tool: chosenTool, page, zoom, values, pending: { items, style, edits, marks } });
    }, [onSnapshot, history, chosenTool, page, zoom, values, items, style, edits, marks]);
    useEffect(() => {
        onBusy(busy);
        return () => onBusy(false);
    }, [onBusy, busy]);

    const lines = usePageLines(ready ? doc : undefined, current, op?.id === "edit-text" || markSet === "markup");

    const onPageSize = useCallback((size: { width: number; height: number }) => setPageSize(size), []);

    const work = async (task: () => Promise<void>) => {
        if (running.current) return;
        running.current = true;
        setBusy(true);
        setError(null);
        setResult(null);
        try {
            await task();
        } catch (caught) {
            setError(errorText(caught));
        } finally {
            running.current = false;
            setBusy(false);
        }
    };

    const clearPending = () => {
        setItems([]);
        setEdits([]);
        setActiveEdit(null);
        setMarks([]);
        setActiveMark(null);
    };

    /** The document with everything still waiting on the page written into it. */
    const settle = async (): Promise<Uint8Array | null> => {
        if (!bytes || !pending) return bytes;
        let next = bytes;
        if (edits.length) next = await (await import("@/lib/pdf/page-edits")).replaceText(next, edits);
        if (items.some((item) => item.text.trim())) next = await (await import("@/lib/pdf/page-edits")).placeText(next, items, style);
        if (marks.length) next = await (await import("@/lib/pdf/markup")).applyMarks(next, marks);
        commit(next);
        return next;
    };

    const start = (name: string, next: Uint8Array, secret = false) => {
        setHistory({ id: crypto.randomUUID(), name, versions: [next], at: 0, edited: false, secret });
        setPage(0);
        setSelected(new Set());
        clearPending();
        setExtra([]);
    };

    /** Make `next` the open document and keep the previous one for undo. */
    const commit = (next: Uint8Array, select: number[] = []) => {
        setHistory((h) => {
            if (!h) return h;
            const versions = [...h.versions.slice(0, h.at + 1), next].slice(-MAX_VERSIONS);
            return { ...h, versions, at: versions.length - 1 };
        });
        setSelected(new Set(select));
        clearPending();
    };

    const step = (by: -1 | 1) => {
        // Undo takes back the newest unapplied mark before it touches the document.
        if (by < 0 && pending) {
            if (marks.length) setMarks(marks.slice(0, -1));
            else if (edits.length) setEdits(edits.slice(0, -1));
            else setItems(items.slice(0, -1));
            return;
        }
        setHistory((h) => (h ? { ...h, at: Math.max(0, Math.min(h.versions.length - 1, h.at + by)) } : h));
        setSelected(new Set());
        clearPending();
        setResult(null);
        setError(null);
    };

    const undoRedo = useRef<(by: -1 | 1) => void>(() => undefined);
    useEffect(() => {
        undoRedo.current = (by) => {
            if (history && !busy) step(by);
        };
    });
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement;
            const key = e.key.toLowerCase();
            if (!(e.ctrlKey || e.metaKey) || (key !== "z" && key !== "y") || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
            e.preventDefault();
            undoRedo.current(key === "y" || e.shiftKey ? 1 : -1);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    const openInputs = (inputs: PdfFile[], withPassword = "") =>
        work(async () => {
            const { openAsPdf, PasswordNeededError } = await import("@/lib/pdf/open");
            try {
                const opened = await openAsPdf(inputs, options, withPassword);
                start(inputs.length === 1 ? inputs[0].name : "combined.pdf", opened.bytes, Boolean(withPassword));
                setLocked(null);
                if (opened.notes.length) setResult({ text: opened.notes.join("\n") });
            } catch (caught) {
                if (!(caught instanceof PasswordNeededError)) throw caught;
                setLocked({ files: inputs, message: caught.message });
            }
            setPassword("");
        });

    const openFiles = async (files: File[]) => {
        if (separate && files.length > 1) return onSeparate(files);
        try {
            await openInputs(await Promise.all(files.map(toPdfFile)));
        } catch (caught) {
            setError(errorText(caught));
        }
    };

    const opening = useRef(false);
    useEffect(() => {
        if (!waiting?.length || initial?.history || opening.current) return;
        opening.current = true;
        void openFiles(waiting);
    });

    const choose = (next: PdfOperation | null) => {
        if (pending) void work(async () => void (await settle()));
        if (next && MARK_TOOLS.includes(next.id)) setMarkTool(firstMarkTool(next.id));
        setActiveMark(null);
        setChosenTool(next?.id ?? null);
        setExtra([]);
        if (pending) return;
        setError(null);
        setResult(null);
    };

    const runOperation = (target: PdfOperation, fields: Record<string, string>) =>
        work(async () => {
            if (!target.run || (!bytes && !target.standalone)) return;
            const inputs: PdfFile[] = bytes && history ? [{ name: `${stem(history.name)}.pdf`, type: PDF, bytes }] : [];
            const output = await target.run([...inputs, ...(await Promise.all(extra.map(toPdfFile)))], fields);
            const changed = target.kind === "edit" && output.files?.length === 1 && output.files[0].mime === PDF ? output.files[0] : null;
            if (!changed) {
                setResult(output.text || output.files?.length ? output : { text: "Done." });
                return;
            }
            if (bytes) commit(changed.bytes);
            else start(changed.name, changed.bytes);
            setResult({ text: output.text || "Done." });
        });

    /** Merge from the toolbar: add the chosen files after the last page. */
    const addFiles = (files: File[]) =>
        work(async () => {
            const merge = pdfOperation("merge");
            const base = await settle();
            if (!merge?.run || !base || !history || !files.length) return;
            const output = await merge.run([{ name: `${stem(history.name)}.pdf`, type: PDF, bytes: base }, ...(await Promise.all(files.map(toPdfFile)))], defaultFields(merge));
            if (output.files?.[0]) commit(output.files[0].bytes);
            setResult({ text: output.text || `Added ${files.length === 1 ? files[0].name : `${files.length} files`} after the last page.` });
        });

    const arrange = (plan: PagePlan[], message: string, select?: number[]) =>
        work(async () => {
            if (!bytes) return;
            const { arrangePages } = await import("@/lib/pdf/page-edits");
            commit(await arrangePages(bytes, plan), select);
            setResult({ text: message });
        });

    const move = (from: number, to: number) => {
        if (!doc) return;
        const order = Array.from({ length: doc.numPages }, (_, i) => i);
        order.splice(to, 0, ...order.splice(from, 1));
        setPage(to);
        void arrange(order.map((index) => ({ index, rotate: 0 })), `Moved page ${from + 1} to ${to + 1}.`);
    };

    const extract = (separate: boolean) =>
        work(async () => {
            if (!bytes || !history) return;
            const { extractPages } = await import("@/lib/pdf/more");
            const spec = [...selected].map((i) => i + 1).join(",");
            setResult(await extractPages([{ name: history.name.replace(/(\.[^.]+)?$/, ".pdf"), type: PDF, bytes }], { pages: spec, separate: separate ? "yes" : "one" }));
        });

    const addText = (x: number, y: number) => setItems((list) => [...list, { id: crypto.randomUUID(), page: current, x, y, text: "Text" }]);

    const apply = (message: string) =>
        work(async () => {
            await settle();
            setResult({ text: message });
        });

    const download = () =>
        work(async () => {
            const final = await settle();
            if (final && history) downloadBytes(final, `${stem(history.name)}${history.edited || history.at > 0 || pending ? "-edited" : ""}.pdf`, PDF);
        });

    const print = () =>
        work(async () => {
            const final = await settle();
            if (!final) return;
            const url = URL.createObjectURL(new Blob([final as BlobPart], { type: PDF }));
            const frame = document.createElement("iframe");
            frame.style.cssText = "position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0";
            frame.title = "Print";
            frame.onload = () => {
                try {
                    frame.contentWindow?.focus();
                    frame.contentWindow?.print();
                } catch {
                    // Browsers without a built-in PDF viewer cannot print from a frame.
                    window.open(url, "_blank", "noopener");
                }
            };
            frame.src = url;
            document.body.append(frame);
            // The dialog reads the file while it is open, so it is kept until long after.
            window.setTimeout(() => {
                frame.remove();
                URL.revokeObjectURL(url);
            }, 600_000);
        });

    const pickLine = ({ background, ink, ...line }: VisibleLine, id: string) => {
        setActiveEdit(id);
        setEdits((all) => (all.some((e) => e.id === id) ? all : [...all, { ...line, id, page: current, original: line.text, background, style: { font: line.font, bold: line.bold, italic: line.italic, size: line.size, color: ink } }]));
    };
    const changeMark = (mark: Mark) => setMarks((all) => all.map((m) => (m.id === mark.id ? mark : m)));
    const removeMark = (id: string) => setMarks((all) => all.filter((m) => m.id !== id));

    const form = op?.run ? (
        <ToolForm
            key={op.id}
            op={op}
            values={values[op.id] ?? defaultFields(op)}
            extra={extra}
            busy={history ? blocked : busy}
            onValues={(next) => setValues((all) => ({ ...all, [op.id]: next }))}
            onExtra={setExtra}
            onRun={() => void runOperation(op, values[op.id] ?? defaultFields(op))}
        />
    ) : null;

    const messages = (
        <div aria-live="polite" className="space-y-3">
            {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
            {result?.files?.length ? (
                <ul className="space-y-2">
                    {result.files.map((file, i) => (
                        <li key={`${file.name}-${i}`}>
                            <Button type="button" variant="outline" className="h-auto w-full justify-start whitespace-normal text-left" onClick={() => downloadBytes(file.bytes, file.name, file.mime)}>
                                <Download className="size-4 shrink-0" />
                                <span className="min-w-0 break-all">{file.name}</span>
                                <span className="ml-auto shrink-0 text-xs text-muted-foreground">{formatBytes(file.bytes.length)}</span>
                            </Button>
                        </li>
                    ))}
                </ul>
            ) : null}
            {result?.text ? (
                result.text.length > 160 || result.text.includes("\n") ? (
                    <Textarea readOnly rows={12} value={result.text} aria-label="Result" className="font-mono text-xs" />
                ) : (
                    <p className="text-sm text-muted-foreground">{result.text}</p>
                )
            ) : null}
        </div>
    );

    if (!bytes || !history) {
        const standalone = op?.standalone ? op : null;
        return (
            <div className="h-full overflow-y-auto custom-scrollbar">
            <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6 lg:py-12">
                <header className="flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-2">
                        <h1 className="text-3xl font-semibold tracking-tight">{op ? op.name : "PDF Editor"}</h1>
                        <p className="text-muted-foreground">{standalone ? standalone.description : op ? `${op.description} Open a file to start.` : "Edit, merge, convert, sign and protect PDFs in one place."}</p>
                    </div>
                    <p className="flex items-center gap-2 text-sm text-muted-foreground"><ShieldCheck className="size-4" /> Files stay on this device</p>
                </header>
                {locked ? (
                    <form
                        className="max-w-md space-y-3 rounded-xl border bg-card p-5"
                        onSubmit={(e) => {
                            e.preventDefault();
                            void openInputs(locked.files, password);
                        }}
                    >
                        <Label htmlFor="pdf-password" aria-live="polite">{locked.message}</Label>
                        <Input id="pdf-password" type="password" autoComplete="off" autoFocus value={password} placeholder="Password" onChange={(e) => setPassword(e.target.value)} />
                        <div className="flex gap-2">
                            <Button type="submit" disabled={busy || !password}>{busy ? "Opening…" : "Unlock and open"}</Button>
                            <Button type="button" variant="ghost" onClick={() => setLocked(null)}>Cancel</Button>
                        </div>
                    </form>
                ) : standalone ? (
                    <div className="max-w-md space-y-4">
                        <Button type="button" variant="ghost" size="sm" className="-ml-2" onClick={() => choose(null)}><ArrowLeft className="size-4" /> Open a file instead</Button>
                        {form}
                    </div>
                ) : (
                    <div id="pdf-open" className="space-y-4">
                        {op ? <Button type="button" variant="ghost" size="sm" className="-ml-2 -mt-4" onClick={() => choose(null)}><ArrowLeft className="size-4" /> All tools</Button> : null}
                        <FileDropZone
                            accept={OPEN_ACCEPT}
                            multiple
                            className="max-w-none"
                            label={busy ? "Opening…" : "Drop files here, or click to choose"}
                            description="PDF, PNG, JPG, WebP, SVG, HEIC, Word, PowerPoint, HTML, Markdown, text, CSV or Excel. Several files are joined into one PDF."
                            chooseLabel="Choose files"
                            onFile={() => undefined}
                            onFiles={(files) => void openFiles(files)}
                        />
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                            <Switch id="open-separate" checked={separate} onCheckedChange={setSeparate} />
                            <Label htmlFor="open-separate" className="font-normal text-muted-foreground">Open several files in separate tabs instead of joining them</Label>
                            {!op || canBatch(op) ? <Button type="button" size="sm" variant="outline" className="ml-auto" disabled={busy} onClick={() => onBatch(op?.id ?? null)}><Files className="size-4" /> {op ? "Run on many files" : "Change many files at once"}</Button> : null}
                        </div>
                        <details className="text-sm">
                            <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">Options for files that are not PDFs</summary>
                            <div className="mt-4 grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
                                <div className="space-y-2">
                                    <Label htmlFor="open-paper">Paper for documents</Label>
                                    <OptionSelect id="open-paper" value={options.paper} options={[{ value: "a4", label: "A4" }, { value: "letter", label: "Letter" }]} onValueChange={(v) => setOptions({ ...options, paper: v as OpenOptions["paper"] })} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="open-orientation">Orientation (Word and HTML)</Label>
                                    <OptionSelect id="open-orientation" value={options.orientation} options={[{ value: "portrait", label: "Portrait" }, { value: "landscape", label: "Landscape" }]} onValueChange={(v) => setOptions({ ...options, orientation: v as OpenOptions["orientation"] })} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="open-margin">Margin in points (Word and HTML)</Label>
                                    <Input id="open-margin" type="number" min={0} max={200} value={options.margin} onChange={(e) => setOptions({ ...options, margin: e.target.value })} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="open-image">Image pages</Label>
                                    <OptionSelect id="open-image" value={options.imagePage} options={[{ value: "image", label: "Same size as the image" }, { value: "a4", label: "Fit on A4" }]} onValueChange={(v) => setOptions({ ...options, imagePage: v as OpenOptions["imagePage"] })} />
                                </div>
                            </div>
                        </details>
                    </div>
                )}
                {messages}
                {locked || standalone ? null : <SavedWorkList disabled={busy} onRestore={onRestore} />}
                {locked || standalone ? null : (
                    <ToolBrowser
                        wide
                        onChoose={(next) => {
                            choose(next);
                            document.getElementById("pdf-open")?.scrollIntoView({ block: "center" });
                        }}
                    />
                )}
            </div>
            </div>
        );
    }

    const zoomAt = ZOOMS.indexOf(zoom);

    return (
        <div ref={shell} className="flex min-h-full flex-col bg-background lg:h-full">
            <h1 className="sr-only">PDF Editor</h1>
            <div className="sticky top-0 z-20 flex flex-wrap items-center gap-2 border-b bg-background px-4 py-2.5">
                <FileText className="hidden size-4 shrink-0 text-muted-foreground sm:block" />
                <p className="min-w-0 flex-1 basis-40 truncate text-sm font-medium">
                    {history.name}
                    <span className="ml-2 font-normal text-muted-foreground">
                        {doc ? `${doc.numPages} page${doc.numPages === 1 ? "" : "s"} · ` : ""}{formatBytes(bytes.length)}
                    </span>
                </p>
                <Button type="button" size="icon" variant="ghost" aria-label="Undo" disabled={busy || (history.at === 0 && !pending)} onClick={() => step(-1)}><Undo2 className="size-4" /></Button>
                <Button type="button" size="icon" variant="ghost" aria-label="Redo" disabled={busy || history.at === history.versions.length - 1} onClick={() => step(1)}><Redo2 className="size-4" /></Button>
                <input
                    ref={addInput}
                    type="file"
                    multiple
                    hidden
                    accept={OPEN_ACCEPT}
                    aria-label="Files to merge"
                    onChange={(e) => {
                        const files = [...(e.target.files ?? [])];
                        e.target.value = "";
                        void addFiles(files);
                    }}
                />
                <Button type="button" size="icon-sm" variant="ghost" aria-label="Print" title="Print" disabled={blocked} onClick={() => void print()}><Printer className="size-4" /></Button>
                <Button type="button" size="sm" variant="outline" disabled={blocked} onClick={() => addInput.current?.click()}>
                    <Combine className="size-4" /> Merge
                </Button>
                <Button type="button" size="sm" disabled={busy} onClick={() => void download()}>
                    <Download className="size-4" /> Download
                </Button>
            </div>

            <div className="grid min-h-0 flex-1 lg:grid-cols-[10rem_minmax(0,1fr)_22rem]">
                <aside className="custom-scrollbar min-h-0 overflow-auto border-b lg:border-b-0 lg:border-r" aria-label="Page thumbnails">
                    {doc ? (
                        <PageStrip
                            doc={doc}
                            current={current}
                            selected={selected}
                            disabled={blocked}
                            onView={setPage}
                            onToggle={(i) =>
                                setSelected((old) => {
                                    const next = new Set(old);
                                    if (!next.delete(i)) next.add(i);
                                    return next;
                                })
                            }
                            onMove={move}
                        />
                    ) : null}
                </aside>

                <section className="relative flex min-h-0 flex-col bg-muted/50" aria-label="Page preview" aria-busy={blocked}>
                    <div className="custom-scrollbar min-h-0 flex-1 overflow-auto p-4 lg:p-8">
                    {previewError ? <p className="text-sm text-destructive" role="alert">{previewError}</p> : null}
                    {doc && scrolling && !(op && PAGE_TOOLS.includes(op.id)) ? (
                        <PageScroll doc={doc} current={current} zoom={zoom} onView={setPage} />
                    ) : doc ? (
                            <div className="relative mx-auto shadow-md ring-1 ring-black/10" style={{ width: `calc(min(100%, 48rem) * ${zoom})` }}>
                                <PageCanvas doc={doc} index={current} width={768 * Math.max(1, zoom)} label={`Page ${current + 1} preview`} onPageSize={onPageSize} />
                                {op?.id === "text" ? (
                                    <TextLayer
                                        items={items}
                                        page={current}
                                        pageWidth={pageSize.width}
                                        style={style}
                                        onPlace={addText}
                                        onMove={(id, x, y) => setItems((list) => list.map((item) => (item.id === id ? { ...item, x, y } : item)))}
                                    />
                                ) : null}
                                {op?.id === "edit-text" ? <EditTextLayer lines={lines} edits={edits} page={current} pageWidth={pageSize.width} active={activeEdit} onPick={pickLine} /> : null}
                                {markSet ? (
                                    <MarkupLayer
                                        marks={marks}
                                        page={current}
                                        size={pageSize}
                                        lines={lines}
                                        tool={tool}
                                        style={markStyle}
                                        selected={activeMark}
                                        onAdd={(mark) => {
                                            setMarks((all) => [...all, mark]);
                                            setActiveMark(mark.id);
                                        }}
                                        onChange={changeMark}
                                        onSelect={setActiveMark}
                                        onRemove={removeMark}
                                    />
                                ) : null}
                            </div>
                    ) : previewError ? null : (
                        <p className="p-6 text-center text-sm text-muted-foreground">Opening the document…</p>
                    )}
                    </div>
                    {doc ? (
                        <div className="flex h-11 shrink-0 items-center justify-center gap-1 border-t bg-background text-sm text-muted-foreground">
                            <Button type="button" size="icon-sm" variant="ghost" aria-label="Previous page" disabled={current === 0} onClick={() => setPage(current - 1)}><ChevronLeft className="size-4" /></Button>
                            <span className="min-w-14 text-center tabular-nums">{current + 1} / {doc.numPages}</span>
                            <Button type="button" size="icon-sm" variant="ghost" aria-label="Next page" disabled={current >= doc.numPages - 1} onClick={() => setPage(current + 1)}><ChevronRight className="size-4" /></Button>
                            <span className="mx-2 h-4 w-px bg-border" />
                            <Button type="button" size="icon-sm" variant="ghost" aria-label="Zoom out" disabled={zoomAt === 0} onClick={() => setZoom(ZOOMS[zoomAt - 1])}><ZoomOut className="size-4" /></Button>
                            <Button type="button" size="sm" variant="ghost" className="min-w-14 px-2 tabular-nums" aria-label="Reset zoom" onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</Button>
                            <Button type="button" size="icon-sm" variant="ghost" aria-label="Zoom in" disabled={zoomAt === ZOOMS.length - 1} onClick={() => setZoom(ZOOMS[zoomAt + 1])}><ZoomIn className="size-4" /></Button>
                            <span className="mx-2 h-4 w-px bg-border" />
                            <Button type="button" size="icon-sm" variant="ghost" aria-label="Scroll through all pages" title="Scroll through all pages" aria-pressed={scrolling} className={cn(scrolling && "bg-accent text-foreground")} onClick={() => setScrolling(!scrolling)}><ScrollText className="size-4" /></Button>
                            <Button type="button" size="icon-sm" variant="ghost" aria-label="Full screen" title="Full screen" onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : shell.current?.requestFullscreen())}><Maximize className="size-4" /></Button>
                        </div>
                    ) : null}
                </section>

                <aside className="custom-scrollbar min-h-0 border-t px-4 pb-6 lg:overflow-y-auto lg:border-l lg:border-t-0" aria-label="Tools">
                    {op ? (
                        <div className="space-y-5 pt-3">
                            <div className="space-y-3">
                                <Button type="button" size="sm" variant="ghost" className="-ml-2" onClick={() => choose(null)}><ArrowLeft className="size-4" /> All tools</Button>
                                <div className="flex items-start gap-3">
                                    <span className="grid size-10 shrink-0 place-items-center rounded-lg border bg-card">{createElement(toolIcon(op.id), { className: "size-5", "aria-hidden": true })}</span>
                                    <div className="min-w-0">
                                        <h2 className="font-semibold leading-tight">{op.name}</h2>
                                        <p className="mt-1 text-sm text-muted-foreground">{op.description}</p>
                                    </div>
                                </div>
                            </div>
                            {op.id === "pages" && doc ? (
                                <PagesPanel count={doc.numPages} selected={selected} busy={blocked} onSelect={(list) => setSelected(new Set(list))} onArrange={(...args) => void arrange(...args)} onExtract={(separate) => void extract(separate)} />
                            ) : null}
                            {op.id === "text" ? (
                                <TextPanel items={items} style={style} page={current} busy={blocked} onItems={setItems} onStyle={setStyle} onAdd={() => addText(10, 10)} onApply={() => void apply("Text added.")} />
                            ) : null}
                            {op.id === "edit-text" ? (
                                <EditTextPanel edits={edits} active={activeEdit} found={ready ? lines.length : null} busy={blocked} onChange={(next) => setEdits((all) => all.map((e) => (e.id === next.id ? next : e)))} onRevert={(id) => setEdits((all) => all.filter((e) => e.id !== id))} onPick={(id) => { setPage(edits.find((e) => e.id === id)?.page ?? current); setActiveEdit(id); }} onApply={() => void apply("Text changed.")} />
                            ) : null}
                            {markSet ? (
                                <MarkupPanel
                                    set={markSet}
                                    tool={tool}
                                    style={markStyle}
                                    marks={marks}
                                    selected={activeMark}
                                    busy={blocked}
                                    onTool={(next) => {
                                        setMarkTool(next);
                                        setActiveMark(null);
                                    }}
                                    onStyle={(change) => (tool === "select" && marked ? changeMark({ ...marked, ...change }) : setMarkStyles((all) => ({ ...all, [tool]: { ...markStyle, ...change } })))}
                                    onChange={changeMark}
                                    onSelect={setActiveMark}
                                    onRemove={removeMark}
                                    onApply={() => void apply("Added to the PDF.")}
                                />
                            ) : null}
                            {op.id === "sign" ? <SignaturePad current={extra[0]} onChange={setExtra} /> : null}
                            {op.id === "read-aloud" ? <ReadAloudPanel key={history.at} bytes={bytes} /> : null}
                            {form}
                            {messages}
                        </div>
                    ) : (
                        <div className="pt-4">
                            {error || result ? <div className="mb-4">{messages}</div> : null}
                            <ToolBrowser onChoose={choose} />
                        </div>
                    )}
                </aside>
            </div>
        </div>
    );
}
