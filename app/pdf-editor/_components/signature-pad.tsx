"use client";

import { useEffect, useRef, useState } from "react";
import { BookmarkPlus, Trash2 } from "lucide-react";
import { OptionSelect } from "@/components/tool-kit/option-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deleteSignature, listSignatures, saveSignature, type SavedSignature } from "@/lib/pdf/saved-work";
import { cn } from "@/lib/utils";
import { drawName, SIGNATURE_FONTS, trimmedPng } from "@/lib/signature";

type Kept = SavedSignature & { url: string };
const withUrl = (s: SavedSignature): Kept => ({ ...s, url: `data:image/png;base64,${btoa(Array.from(s.png, (b) => String.fromCharCode(b)).join(""))}` });

/** Draw, type or reuse a signature; every change hands the editor a transparent PNG. */
export function SignaturePad({ current, onChange }: { current?: File; onChange: (files: File[]) => void }) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const last = useRef<{ x: number; y: number } | null>(null);
    const [mode, setMode] = useState<"draw" | "type">("draw");
    const [color, setColor] = useState("#1e3a8a");
    const [name, setName] = useState("");
    const [font, setFont] = useState(SIGNATURE_FONTS[0]);
    const [kept, setKept] = useState<Kept[]>([]);
    const [used, setUsed] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const send = useRef(onChange);
    useEffect(() => {
        send.current = onChange;
    });

    useEffect(() => {
        let stale = false;
        void listSignatures()
            .then((all) => {
                if (!stale) setKept(all.map(withUrl));
            })
            .catch(() => undefined);
        return () => {
            stale = true;
        };
    }, []);

    const reuse = (signature: Kept) => {
        setUsed(signature.id);
        send.current([new File([signature.png], "signature.png", { type: "image/png" })]);
    };
    const keep = async () => {
        if (!current) return;
        setError(null);
        try {
            const signature = withUrl(await saveSignature(new Uint8Array(await current.arrayBuffer())));
            setKept((all) => [signature, ...all]);
            setUsed(signature.id);
        } catch (caught) {
            setError(caught instanceof Error ? caught.message : "This browser could not save the signature.");
        }
    };
    const remove = async (id: string) => {
        setKept((all) => all.filter((s) => s.id !== id));
        await deleteSignature(id).catch(() => undefined);
    };

    const share = async () => {
        setUsed(null);
        const png = canvas.current ? await trimmedPng(canvas.current) : null;
        send.current(png ? [new File([png], "signature.png", { type: "image/png" })] : []);
    };

    useEffect(() => {
        if (mode !== "type" || !canvas.current) return;
        drawName(canvas.current, name, font, color);
        void share();
    }, [mode, name, font, color]);

    const clear = () => {
        const c = canvas.current;
        c?.getContext("2d")?.clearRect(0, 0, c.width, c.height);
        setUsed(null);
        send.current([]);
    };
    const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const r = e.currentTarget.getBoundingClientRect();
        return { x: ((e.clientX - r.left) / r.width) * e.currentTarget.width, y: ((e.clientY - r.top) / r.height) * e.currentTarget.height };
    };

    return (
        <div className="space-y-3">
            {kept.length ? (
                <ul className="grid grid-cols-2 gap-2" aria-label="Saved signatures">
                    {kept.map((signature, i) => (
                        <li key={signature.id} className="relative">
                            <button type="button" aria-label={`Use saved signature ${i + 1}`} aria-pressed={used === signature.id} onClick={() => reuse(signature)} className={cn("grid h-16 w-full place-items-center rounded-lg border bg-white p-2 outline-none focus-visible:ring-2 focus-visible:ring-ring", used === signature.id && "ring-2 ring-foreground")}>
                                {/* eslint-disable-next-line @next/next/no-img-element -- a small in-memory PNG */}
                                <img src={signature.url} alt="" className="max-h-full max-w-full object-contain" />
                            </button>
                            <Button type="button" size="icon-sm" variant="secondary" className="absolute right-1 top-1 size-6" aria-label={`Delete saved signature ${i + 1}`} onClick={() => void remove(signature.id)}><Trash2 className="size-3.5" /></Button>
                        </li>
                    ))}
                </ul>
            ) : null}
            <div className="flex items-center gap-1" role="group" aria-label="Signature type">
                <Button type="button" size="sm" variant={mode === "draw" ? "secondary" : "ghost"} aria-pressed={mode === "draw"} onClick={() => (setMode("draw"), clear())}>Draw</Button>
                <Button type="button" size="sm" variant={mode === "type" ? "secondary" : "ghost"} aria-pressed={mode === "type"} onClick={() => setMode("type")}>Type</Button>
                <Input type="color" aria-label="Ink colour" className="ml-auto h-8 w-12 p-1" value={color} onChange={(e) => setColor(e.target.value)} />
                <Button type="button" size="sm" variant="ghost" onClick={() => (setName(""), clear())}>Clear</Button>
            </div>
            <canvas
                ref={canvas}
                width={1000}
                height={360}
                aria-label={mode === "draw" ? "Draw your signature here" : "Typed signature preview"}
                className="h-auto w-full touch-none rounded-lg border bg-white"
                onPointerDown={(e) => {
                    if (mode !== "draw") return;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    last.current = point(e);
                }}
                onPointerMove={(e) => {
                    if (mode !== "draw" || !last.current) return;
                    const p = point(e);
                    const ctx = e.currentTarget.getContext("2d")!;
                    ctx.strokeStyle = color;
                    ctx.lineCap = ctx.lineJoin = "round";
                    ctx.lineWidth = 8 * (0.7 + 0.6 * (e.pressure || 0.5));
                    ctx.beginPath();
                    ctx.moveTo(last.current.x, last.current.y);
                    ctx.lineTo(p.x, p.y);
                    ctx.stroke();
                    last.current = p;
                }}
                onPointerUp={() => {
                    if (!last.current) return;
                    last.current = null;
                    void share();
                }}
            />
            {mode === "type" ? (
                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                        <Label htmlFor="pdf-sign-name">Your name</Label>
                        <Input id="pdf-sign-name" value={name} autoComplete="off" onChange={(e) => setName(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="pdf-sign-style">Style</Label>
                        <OptionSelect id="pdf-sign-style" value={font} onValueChange={setFont} options={SIGNATURE_FONTS.map((value, i) => ({ value, label: `Style ${i + 1}` }))} />
                    </div>
                </div>
            ) : null}
            {current?.type === "image/png" && !used ? (
                <Button type="button" size="sm" variant="outline" onClick={() => void keep()}><BookmarkPlus className="size-4" /> Save for next time</Button>
            ) : null}
            {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
            {kept.length ? <p className="text-xs leading-relaxed text-muted-foreground">Saved signatures stay in this browser. Delete them on a shared computer.</p> : null}
        </div>
    );
}
