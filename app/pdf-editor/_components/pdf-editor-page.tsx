"use client";

import { useCallback, useEffect, useState } from "react";
import { FileText, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { documentBytes, type SavedDocument } from "@/lib/pdf/saved-work";
import { cn } from "@/lib/utils";
import { BatchScreen } from "./batch-screen";
import { DocumentEditor } from "./document-editor";
import { hasChanges, WorkspaceStore, type EditorSnapshot } from "./workspace-store";

interface Tab {
    id: string;
    name: string | null;
    changed: boolean;
    /** Opened when the tab is first shown. */
    files?: File[];
    /** A list of files going through one tool, rather than a document. */
    batch?: { tool: string | null };
}

/** The tool that shows work still waiting on the page. */
const toolFor = ({ items, edits, marks }: SavedDocument["pending"]) => (marks.length ? "markup" : edits.length ? "edit-text" : items.length ? "text" : null);

const FIRST = "first";
const blankTab = (files?: File[]): Tab => ({ id: crypto.randomUUID(), name: files?.[0]?.name ?? null, changed: false, files });

/** The PDF editor: one tab per document. Only the tab in front is drawn; the store keeps the others as they were. */
export function PdfEditorPage() {
    const [saveFailed, setSaveFailed] = useState(false);
    const [store] = useState(() => new WorkspaceStore(setSaveFailed));
    const [tabs, setTabs] = useState<Tab[]>([{ id: FIRST, name: null, changed: false }]);
    const [active, setActive] = useState(FIRST);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const front = tabs.find((t) => t.id === active) ?? tabs[0];

    useEffect(() => {
        const hide = () => {
            if (document.visibilityState === "hidden") store.flush();
        };
        const leave = (e: BeforeUnloadEvent) => {
            if (!store.atRisk()) return;
            store.flush();
            e.preventDefault();
        };
        document.addEventListener("visibilitychange", hide);
        window.addEventListener("beforeunload", leave);
        return () => {
            document.removeEventListener("visibilitychange", hide);
            window.removeEventListener("beforeunload", leave);
            store.dispose();
        };
    }, [store]);

    const onSnapshot = useCallback(
        (snapshot: EditorSnapshot) => {
            store.put(front.id, snapshot);
            const name = snapshot.history?.name, changed = hasChanges(snapshot);
            if (name) setTabs((all) => (all.some((t) => t.id === front.id && (t.name !== name || t.changed !== changed)) ? all.map((t) => (t.id === front.id ? { ...t, name, changed } : t)) : all));
        },
        [store, front.id],
    );

    /** Add tabs next to the one in front. A tab with nothing open is replaced. */
    const insert = (added: Tab[]) => {
        const keep = Boolean(front.batch || store.get(front.id)?.history);
        if (!keep) store.close(front.id);
        setTabs((all) => all.flatMap((t) => (t.id === front.id ? (keep ? [t, ...added] : added) : [t])));
        setActive(added[0].id);
        setError(null);
    };

    const close = (tab: Tab) => {
        if (tab.batch && !window.confirm("Close this batch? Results you have not downloaded will be lost.")) return;
        if (tab.changed && !window.confirm(`Close ${tab.name}? Changes you have not downloaded will be lost.`)) return;
        store.close(tab.id);
        const rest = tabs.filter((t) => t.id !== tab.id);
        const next = rest.length ? rest : [blankTab()];
        setTabs(next);
        if (tab.id === front.id) setActive(next[Math.min(tabs.indexOf(tab), next.length - 1)].id);
    };

    const restore = async (documents: SavedDocument[]) => {
        setBusy(true);
        const added: Tab[] = [];
        for (const d of documents) {
            try {
                const tab: Tab = { ...blankTab(), name: d.name, changed: d.edited };
                store.put(tab.id, { history: { id: d.id, name: d.name, versions: [await documentBytes(d.id)], at: 0, edited: d.edited, secret: false }, tool: toolFor(d.pending), page: d.page, zoom: 1, values: {}, pending: d.pending });
                added.push(tab);
            } catch (caught) {
                setError(caught instanceof Error ? caught.message : "This document could not be restored.");
            }
        }
        setBusy(false);
        if (added.length) insert(added);
    };

    const blank = tabs.length === 1 && !front.name;

    return (
        <div className="flex min-h-full flex-col lg:h-full">
            {blank ? null : (
                <div className="flex shrink-0 items-center gap-1 border-b bg-background px-2 pt-1.5">
                    <div className="custom-scrollbar flex min-w-0 gap-1 overflow-x-auto" role="tablist" aria-label="Open documents">
                        {tabs.map((tab) => (
                            <div key={tab.id} className={cn("group flex max-w-56 shrink-0 items-center rounded-t-md border border-b-0 border-transparent text-sm text-muted-foreground", tab.id === front.id && "border-border bg-card text-foreground")}>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={tab.id === front.id}
                                    disabled={busy}
                                    title={tab.name ?? "New tab"}
                                    onClick={() => setActive(tab.id)}
                                    onAuxClick={(e) => {
                                        if (e.button === 1 && !busy) close(tab);
                                    }}
                                    className="flex min-w-0 items-center gap-2 rounded-md py-1.5 pl-3 pr-1 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                                >
                                    <FileText className="size-3.5 shrink-0" />
                                    <span className="truncate">{tab.name ?? "New tab"}</span>
                                    {tab.changed ? <span className="size-1.5 shrink-0 rounded-full bg-foreground" role="img" aria-label="Has changes" /> : null}
                                </button>
                                <Button type="button" size="icon-sm" variant="ghost" className="mr-1 size-6 shrink-0" aria-label={`Close ${tab.name ?? "new tab"}`} disabled={busy} onClick={() => close(tab)}><X className="size-3.5" /></Button>
                            </div>
                        ))}
                    </div>
                    <Button type="button" size="icon-sm" variant="ghost" aria-label="Open another" title="Open another" disabled={busy || !front.name} onClick={() => insert([blankTab()])}><Plus className="size-4" /></Button>
                </div>
            )}
            {saveFailed || error ? (
                <p className="border-b bg-card px-4 py-2 text-sm" role="alert">{error ?? "This browser has no room to keep your work after a reload. Download it before you leave."}</p>
            ) : null}
            {/* Batches stay mounted, so they carry on while another tab is in front. */}
            {tabs.map((tab) => (tab.batch ? <div key={tab.id} className="min-h-0 flex-1" hidden={tab.id !== front.id}><BatchScreen tool={tab.batch.tool} /></div> : null))}
            {front.batch ? null : <div className="min-h-0 flex-1">
                <DocumentEditor
                    key={front.id}
                    initial={store.get(front.id)}
                    files={front.files}
                    linked={front.id === FIRST}
                    onSnapshot={onSnapshot}
                    onBusy={setBusy}
                    onSeparate={(files) => insert(files.map((file) => blankTab([file])))}
                    onRestore={(documents) => void restore(documents)}
                    onBatch={(tool) => insert([{ ...blankTab(), name: "Many files", batch: { tool } }])}
                />
            </div>}
        </div>
    );
}
