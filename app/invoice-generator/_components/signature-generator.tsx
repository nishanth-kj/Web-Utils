"use client";

import { useEffect, useRef, useState } from "react";
import { ToolFrame } from "@/components/tool-kit/frame";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { downloadBytes } from "@/lib/download";
import { OptionSelect } from "@/components/tool-kit/option-select";
import { drawName, SIGNATURE_FONTS, trimmedPng } from "@/lib/signature";

export function SignatureGeneratorPage() {
    const canvas = useRef<HTMLCanvasElement>(null);
    const [mode, setMode] = useState<"draw" | "type">("draw");
    const [color, setColor] = useState("#1e3a8a");
    const [width, setWidth] = useState(3);
    const [name, setName] = useState("Alex Morgan");
    const [font, setFont] = useState(SIGNATURE_FONTS[0]);
    const [empty, setEmpty] = useState(true);
    const last = useRef<{ x: number; y: number } | null>(null);

    const clear = () => {
        const c = canvas.current!;
        c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
        setEmpty(true);
    };

    useEffect(() => {
        if (mode !== "type") return;
        const c = canvas.current!;
        drawName(c, name, font, color);
        if (!name.trim()) return setEmpty(true);
        setEmpty(false);
    }, [mode, name, font, color]);

    const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const r = e.currentTarget.getBoundingClientRect();
        return { x: ((e.clientX - r.left) / r.width) * e.currentTarget.width, y: ((e.clientY - r.top) / r.height) * e.currentTarget.height };
    };

    const exportPng = async () => {
        const png = await trimmedPng(canvas.current!);
        if (png) downloadBytes(new Uint8Array(await png.arrayBuffer()), "signature.png", "image/png");
    };

    return (
        <ToolFrame name="Signature Generator" description="Draw or type your signature and download it as a transparent PNG for documents and PDFs.">
            <div className="space-y-4">
                <div className="flex flex-wrap items-end gap-3">
                    <div className="flex gap-1" role="group" aria-label="Mode">
                        <Button type="button" size="sm" variant={mode === "draw" ? "default" : "outline"} onClick={() => (setMode("draw"), clear())}>
                            Draw
                        </Button>
                        <Button type="button" size="sm" variant={mode === "type" ? "default" : "outline"} onClick={() => setMode("type")}>
                            Type
                        </Button>
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="sg-color">Ink</Label>
                        <input id="sg-color" type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 w-12 rounded border" />
                    </div>
                    {mode === "draw" ? (
                        <div className="space-y-1">
                            <Label htmlFor="sg-w">Pen {width}px</Label>
                            <input id="sg-w" type="range" min={1} max={10} value={width} onChange={(e) => setWidth(Number(e.target.value))} />
                        </div>
                    ) : (
                        <>
                            <div className="space-y-1">
                                <Label htmlFor="sg-name">Name</Label>
                                <input id="sg-name" className="rounded-md border bg-background p-2 text-sm" value={name} onChange={(e) => setName(e.target.value)} />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="sg-font">Style</Label>
                                <OptionSelect id={"sg-font"} value={font} onValueChange={(v) => setFont(v)} options={SIGNATURE_FONTS.map((f, i) => ({ value: f, label: `Style ${i + 1}` }))} />
                            </div>
                        </>
                    )}
                </div>
                <canvas
                    ref={canvas}
                    width={1200}
                    height={360}
                    aria-label={mode === "draw" ? "Signature pad: draw with your mouse, pen or finger" : "Typed signature preview"}
                    className="h-auto w-full touch-none rounded-md border bg-white [background-image:linear-gradient(transparent_75%,#e5e7eb_75%,#e5e7eb_76%,transparent_76%)]"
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
                        ctx.lineWidth = width * (0.7 + 0.6 * (e.pressure || 0.5));
                        ctx.beginPath();
                        ctx.moveTo(last.current.x, last.current.y);
                        ctx.lineTo(p.x, p.y);
                        ctx.stroke();
                        last.current = p;
                        setEmpty(false);
                    }}
                    onPointerUp={() => (last.current = null)}
                />
                <div className="flex gap-2">
                    <Button type="button" onClick={exportPng} disabled={empty}>
                        Download PNG
                    </Button>
                    <Button type="button" variant="outline" onClick={() => (mode === "type" ? setName("") : clear())}>
                        Clear
                    </Button>
                </div>
                <p className="text-xs text-muted-foreground">The PNG has a transparent background and is cropped to the signature. Place it on a document with Sign in the PDF Editor.</p>
            </div>
        </ToolFrame>
    );
}
