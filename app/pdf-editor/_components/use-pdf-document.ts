import { useEffect, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist/types/src/display/api";

interface Loaded {
    id: string;
    bytes: Uint8Array;
    doc?: PDFDocumentProxy;
    error?: string;
}

/**
 * Opens the bytes with pdf.js for previews. While a new version of the same document (`id`) loads, the previous one stays
 * on screen with `ready` false, so edits do not blank the page.
 */
export function usePdfDocument(id: string, bytes: Uint8Array | null): { doc?: PDFDocumentProxy; error?: string; ready: boolean } {
    const [loaded, setLoaded] = useState<Loaded | null>(null);

    useEffect(() => {
        if (!bytes) return;
        let stale = false;
        void (async () => {
            try {
                const { openPdf } = await import("@/lib/pdf/render");
                const doc = await openPdf(bytes);
                if (stale) void doc.loadingTask.destroy();
                else setLoaded({ id, bytes, doc });
            } catch (caught) {
                if (!stale) setLoaded({ id, bytes, error: caught instanceof Error ? caught.message : "This PDF could not be previewed." });
            }
        })();
        return () => {
            stale = true;
        };
    }, [id, bytes]);

    // Close a document once another has replaced it.
    useEffect(() => () => void loaded?.doc?.loadingTask.destroy(), [loaded]);

    if (!bytes || loaded?.id !== id) return { ready: false };
    return { doc: loaded.doc, error: loaded.error, ready: loaded.bytes === bytes };
}
