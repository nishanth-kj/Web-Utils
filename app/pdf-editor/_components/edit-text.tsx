"use client";

import { Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { TextEdit, TextStyle } from "@/lib/pdf/page-edits";
import { cn } from "@/lib/utils";
import { fontCss, TextStyleFields } from "./text-style-fields";
import type { VisibleLine } from "./use-page-lines";

/** Outlines every line on the page so it can be clicked and changed. */
export function EditTextLayer({ lines, edits, page, pageWidth, active, onPick }: { lines: VisibleLine[]; edits: TextEdit[]; page: number; pageWidth: number; active: string | null; onPick: (line: VisibleLine, id: string) => void }) {
    return (
        <div data-edit-text-layer="" className="absolute inset-0 overflow-hidden" style={{ containerType: "inline-size" }}>
            {lines.map((line, i) => {
                const id = `${page}-${i}`;
                const edit = edits.find((e) => e.id === id);
                return (
                    <button
                        key={id}
                        type="button"
                        aria-label={`Edit "${edit?.text ?? line.text}"`}
                        onClick={() => onPick(line, id)}
                        className={cn("absolute cursor-text whitespace-pre text-left outline-1 outline-dashed outline-blue-500/40 hover:bg-blue-500/10 hover:outline-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600", active === id && "outline-2 outline-solid outline-blue-600")}
                        style={{ left: `${line.x}%`, top: `${line.y}%`, width: edit ? undefined : `${line.w}%`, minWidth: `${line.w}%`, height: `${line.h}%`, ...(edit ? { backgroundColor: edit.background, lineHeight: 1.2, ...fontCss(edit.style, pageWidth) } : {}) }}
                    >
                        {edit ? edit.text : null}
                    </button>
                );
            })}
        </div>
    );
}

export function EditTextPanel({ edits, active, found, busy, onChange, onRevert, onPick, onApply }: { edits: TextEdit[]; active: string | null; found: number | null; busy: boolean; onChange: (edit: TextEdit) => void; onRevert: (id: string) => void; onPick: (id: string) => void; onApply: () => void }) {
    const edit = edits.find((e) => e.id === active);
    return (
        <div className="space-y-5">
            {edit ? (
                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="pdf-edit-text">Text</Label>
                        <Textarea id="pdf-edit-text" key={edit.id} autoFocus rows={3} value={edit.text} onChange={(e) => onChange({ ...edit, text: e.target.value })} />
                    </div>
                    <TextStyleFields style={edit.style} onStyle={(style: TextStyle) => onChange({ ...edit, style })} />
                    <div className="flex gap-2">
                        <Button type="button" size="sm" variant="outline" onClick={() => onChange({ ...edit, text: "" })}><Trash2 className="size-4" /> Remove line</Button>
                        <Button type="button" size="sm" variant="ghost" onClick={() => onRevert(edit.id)}><Undo2 className="size-4" /> Revert</Button>
                    </div>
                </div>
            ) : (
                <p className="text-sm text-muted-foreground">{found === 0 ? "No editable text on this page. If it is a scan, run OCR first or use Add text." : "Click any outlined line on the page."}</p>
            )}
            {edits.length > 1 ? (
                <ul className="space-y-1">
                    {edits.map((e) => (
                        <li key={e.id}><button type="button" onClick={() => onPick(e.id)} className={cn("w-full truncate rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring", e.id === active && "bg-accent")}><span className="text-muted-foreground">Page {e.page + 1}</span> {e.text || "(removed)"}</button></li>
                    ))}
                </ul>
            ) : null}
            <Button type="button" className="w-full" disabled={busy || !edits.length} onClick={onApply}>Apply changes</Button>
            <p className="text-xs leading-relaxed text-muted-foreground">New words use the closest built-in font. The old words are covered, not erased, so use Redact for private information.</p>
        </div>
    );
}
