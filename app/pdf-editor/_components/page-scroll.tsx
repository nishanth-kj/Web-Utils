"use client";

import { useEffect, useRef } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist/types/src/display/api";
import { PageCanvas } from "./page-canvas";

/** Every page in one scrolling column. Pages draw as they come near. */
export function PageScroll({ doc, current, zoom, onView }: { doc: PDFDocumentProxy; current: number; zoom: number; onView: (index: number) => void }) {
    const list = useRef<HTMLOListElement>(null);
    /** The page the reader scrolled to, so following it does not scroll again. */
    const seen = useRef(-1);

    useEffect(() => {
        if (seen.current === current) return;
        seen.current = current;
        list.current?.children[current]?.scrollIntoView({ block: "start" });
    }, [current]);

    useEffect(() => {
        const items = [...(list.current?.children ?? [])];
        // A thin band across the middle of the view: the page crossing it is the current one.
        const observer = new IntersectionObserver(
            (entries) => {
                const hit = entries.find((entry) => entry.isIntersecting);
                if (!hit) return;
                const index = items.indexOf(hit.target);
                seen.current = index;
                onView(index);
            },
            { rootMargin: "-49% 0px -49% 0px" },
        );
        items.forEach((item) => observer.observe(item));
        return () => observer.disconnect();
    }, [doc, onView]);

    return (
        <ol ref={list} className="mx-auto space-y-6" style={{ width: `calc(min(100%, 48rem) * ${zoom})` }}>
            {Array.from({ length: doc.numPages }, (_, i) => (
                <li key={i} className="scroll-mt-4 shadow-md ring-1 ring-black/10">
                    <PageCanvas doc={doc} index={i} width={768 * Math.max(1, zoom)} label={`Page ${i + 1} preview`} />
                </li>
            ))}
        </ol>
    );
}
