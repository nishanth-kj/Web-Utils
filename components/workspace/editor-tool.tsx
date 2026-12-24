"use client";

import { TextEditor } from "@/components/editor/text-editor";
import { useText } from "@/components/layout/page-text";

export function EditorTool() {
    const tx = useText();
    return (
        <div className="flex w-full h-full overflow-hidden bg-background">
            <h1 className="sr-only">{tx("Online Text Editor")}</h1>
            <main className="flex-1 overflow-hidden relative">
                <TextEditor />
            </main>
        </div>
    );
}
