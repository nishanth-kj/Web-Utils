"use client";

import { useEffect, useState } from "react";
import { History as HistoryIcon, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/files";
import { deleteDocument, listDocuments, openElsewhere, type SavedDocument } from "@/lib/pdf/saved-work";

/** Documents left open last time. Ones open in another window are left out. */
export function SavedWorkList({ disabled, onRestore }: { disabled: boolean; onRestore: (documents: SavedDocument[]) => void }) {
    const [documents, setDocuments] = useState<SavedDocument[]>([]);

    useEffect(() => {
        let stale = false;
        void Promise.all([listDocuments(), openElsewhere()])
            .then(([all, isOpen]) => {
                if (!stale) setDocuments(all.filter((d) => !isOpen(d.id)));
            })
            // Private windows may block storage; there is nothing to restore then.
            .catch(() => undefined);
        return () => {
            stale = true;
        };
    }, []);

    if (!documents.length) return null;
    const discard = (list: SavedDocument[]) => {
        setDocuments((all) => all.filter((d) => !list.includes(d)));
        void Promise.all(list.map((d) => deleteDocument(d.id))).catch(() => undefined);
    };

    return (
        <section className="space-y-3 rounded-xl border bg-card p-4" aria-label="Unfinished documents">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-medium"><HistoryIcon className="size-4 text-muted-foreground" /> Continue where you left off</h2>
                {documents.length > 1 ? (
                    <div className="flex gap-1">
                        <Button type="button" size="sm" variant="ghost" onClick={() => discard(documents)}>Discard all</Button>
                        <Button type="button" size="sm" variant="outline" disabled={disabled} onClick={() => onRestore(documents)}>Open all</Button>
                    </div>
                ) : null}
            </div>
            <ul className="divide-y">
                {documents.map((d) => (
                    <li key={d.id} className="flex items-center gap-2 py-2 last:pb-0">
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm">{d.name}</p>
                            <p className="text-xs text-muted-foreground">{formatBytes(d.size)}, {new Date(d.savedAt).toLocaleString()}</p>
                        </div>
                        <Button type="button" size="sm" variant="secondary" disabled={disabled} onClick={() => onRestore([d])}>Open</Button>
                        <Button type="button" size="icon-sm" variant="ghost" aria-label={`Discard ${d.name}`} onClick={() => discard([d])}><Trash2 className="size-4" /></Button>
                    </li>
                ))}
            </ul>
        </section>
    );
}
