"use client";

import { useEffect, useState } from "react";
import { PREVIEW_SANDBOX_WITH_JS } from "@/lib/preview-document";
import { buildReactPreviewDocument, compileReactSource } from "@/lib/react-preview";
import { useText } from "@/components/layout/page-text";

/** Wait for a pause in typing before recompiling and reloading the frame. */
const COMPILE_DELAY_MS = 400;

interface ReactViewerProps {
    content: string;
}

/**
 * Renders the pasted React component live. It runs in a sandboxed frame with
 * no allow-same-origin, like the HTML preview, so pasted code cannot reach
 * this site's cookies, storage or DOM.
 */
export function ReactViewer({ content }: ReactViewerProps) {
    const tx = useText();
    const [srcDoc, setSrcDoc] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        const timer = window.setTimeout(async () => {
            let doc: string;
            try {
                doc = buildReactPreviewDocument({ code: await compileReactSource(content) });
            } catch (error) {
                doc = buildReactPreviewDocument({ error: error instanceof Error ? error.message : String(error) });
            }
            if (!cancelled) setSrcDoc(doc);
        }, COMPILE_DELAY_MS);
        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [content]);

    if (!content.trim()) {
        return (
            <div className="flex h-full items-center justify-center p-8 text-sm text-muted-foreground">
                {tx("Paste a React component to see it rendered here.")}
            </div>
        );
    }

    if (srcDoc === null) {
        return <div className="p-6 text-sm text-muted-foreground">{tx("Compiling…")}</div>;
    }

    return (
        <iframe
            srcDoc={srcDoc}
            title={tx("React component preview")}
            sandbox={PREVIEW_SANDBOX_WITH_JS}
            className="h-full min-h-[500px] w-full border-none bg-white"
        />
    );
}
