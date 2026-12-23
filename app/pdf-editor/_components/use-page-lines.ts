import { useEffect, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist/types/src/display/api";
import type { PageLine } from "@/lib/pdf/page-text";

export type VisibleLine = PageLine & { background: string; ink: string };

const NONE: VisibleLine[] = [];

/** Visible text lines on one page, read only while a tool needs them. */
export function usePageLines(doc: PDFDocumentProxy | undefined, page: number, enabled: boolean): VisibleLine[] {
    const [found, setFound] = useState<{ doc: PDFDocumentProxy; page: number; lines: VisibleLine[] } | null>(null);

    useEffect(() => {
        if (!doc || !enabled) return;
        let stale = false;
        void (async () => {
            const { readVisibleLines } = await import("@/lib/pdf/render");
            const lines = await readVisibleLines(doc, page);
            if (!stale) setFound({ doc, page, lines });
        })().catch(() => {
            if (!stale) setFound({ doc, page, lines: NONE });
        });
        return () => {
            stale = true;
        };
    }, [doc, page, enabled]);

    return enabled && found?.doc === doc && found?.page === page ? found.lines : NONE;
}
