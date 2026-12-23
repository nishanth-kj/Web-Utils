"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist/types/src/display/api";

/** One rendered page. It draws only once it is near the visible area. */
export function PageCanvas({
    doc,
    index,
    width,
    label,
    onPageSize,
}: {
    doc: PDFDocumentProxy;
    index: number;
    /** Pixel width to render at; CSS scales the canvas to its container. */
    width: number;
    label: string;
    /** Displayed page size in points. */
    onPageSize?: (size: { width: number; height: number }) => void;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [near, setNear] = useState(false);
    const [ratio, setRatio] = useState(1.414);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                setNear(true);
                observer.disconnect();
            },
            { rootMargin: "300px" },
        );
        observer.observe(canvas);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (!near) return;
        let stale = false;
        let task: { cancel: () => void; promise: Promise<unknown> } | undefined;
        void (async () => {
            try {
                const page = await doc.getPage(index + 1);
                const canvas = canvasRef.current;
                if (stale || !canvas) return;
                const base = page.getViewport({ scale: 1 });
                const density = Math.min(2, window.devicePixelRatio || 1);
                const viewport = page.getViewport({ scale: (width * density) / base.width });
                // Drawn off screen and swapped in, so the old picture stays until the new one is complete.
                const sheet = document.createElement("canvas");
                sheet.width = Math.ceil(viewport.width);
                sheet.height = Math.ceil(viewport.height);
                task = page.render({ canvas: sheet, viewport });
                await task.promise;
                if (stale) return;
                canvas.width = sheet.width;
                canvas.height = sheet.height;
                canvas.getContext("2d")?.drawImage(sheet, 0, 0);
                setRatio(base.height / base.width);
                onPageSize?.({ width: base.width, height: base.height });
                setFailed(false);
            } catch {
                if (!stale) setFailed(true);
            }
        })();
        return () => {
            stale = true;
            task?.cancel();
        };
    }, [doc, index, width, near, onPageSize]);

    return (
        <>
            <canvas ref={canvasRef} role="img" aria-label={label} className="block w-full bg-white" style={{ aspectRatio: `1 / ${ratio}` }} />
            {failed ? <p className="p-2 text-xs text-destructive">This page could not be drawn.</p> : null}
        </>
    );
}
