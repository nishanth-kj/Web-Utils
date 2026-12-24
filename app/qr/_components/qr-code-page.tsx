"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { AlertCircle, Check, Copy, Download, FileArchive } from "lucide-react";
import { toast } from "sonner";
import { ToolFrame } from "@/components/tool-kit/frame";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { downloadBytes } from "@/lib/download";
import { createQrCode, QR_QUIET_ZONE, qrByteCapacity, qrMatrixToPath, qrMatrixToSvg, splitForQr, MAX_QR_VERSION, type QrCode, type QrLevel } from "@/lib/qr-code";
import { cn } from "@/lib/utils";
import { useText } from "@/components/layout/page-text";

type ContentType = "text" | "email" | "phone" | "wifi";
type Amount = "one" | "lines" | "split";

const TYPES: [ContentType, string][] = [["text", "Text / URL"], ["email", "Email"], ["phone", "Phone"], ["wifi", "Wi-Fi"]];
const AMOUNTS: [Amount, string, string][] = [
    ["one", "One code", "Everything goes in a single code."],
    ["lines", "One per line", "Each line becomes its own code, for lists of links, names or serial numbers."],
    ["split", "Split long text", "Cuts the text across several codes. Scan them in order and join the text."],
];
const LEVELS: [QrLevel, string][] = [["L", "Low (7%), holds the most"], ["M", "Medium (15%)"], ["Q", "High (25%)"], ["H", "Highest (30%), holds the least"]];
const SIZES = [256, 512, 1024, 2048, 4096];
const MAX_CODES = 200;
/** About version 20: past this, phones need a big, sharp code to read it. */
const DENSE_VERSION = 20;
/** Small enough for any phone to read from a screen. */
const SPLIT_BYTES = 600;

const select = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";
const escapeWifi = (value: string) => value.replace(/([\\;,:"])/g, "\\$1");

interface MadeCode extends QrCode {
    value: string;
}

function QrPreview({ code, foreground, background, className }: { code: QrCode; foreground: string; background: string; className?: string }) {
    const tx = useText();
    const size = code.matrix.length + QR_QUIET_ZONE * 2;
    const path = useMemo(() => qrMatrixToPath(code.matrix), [code.matrix]);
    return (
        <svg viewBox={`0 0 ${size} ${size}`} className={cn("block h-auto w-full rounded", className)} role="img" aria-label={tx("QR code")} shapeRendering="crispEdges">
            <rect width="100%" height="100%" fill={background} />
            <path d={path} fill={foreground} />
        </svg>
    );
}

/** Whole pixels per module, so edges stay sharp. A dense code can come out larger than asked. */
async function toPng(code: QrCode, size: number, foreground: string, background: string): Promise<Uint8Array> {
    const modules = code.matrix.length + QR_QUIET_ZONE * 2;
    const scale = Math.max(1, Math.floor(size / modules));
    const side = Math.max(size, modules * scale);
    const canvas = document.createElement("canvas");
    canvas.width = side;
    canvas.height = side;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not create the picture.");
    context.fillStyle = background;
    context.fillRect(0, 0, side, side);
    context.fillStyle = foreground;
    const offset = Math.floor((side - modules * scale) / 2) + QR_QUIET_ZONE * scale;
    code.matrix.forEach((row, y) => row.forEach((dark, x) => dark && context.fillRect(offset + x * scale, offset + y * scale, scale, scale)));
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("Your browser could not create a picture this large. Choose a smaller size.");
    return new Uint8Array(await blob.arrayBuffer());
}

export function QrCodePage() {
    const tx = useText();
    const [contentType, setContentType] = useState<ContentType>("text");
    const [text, setText] = useState("https://webutils.site");
    const [amount, setAmount] = useState<Amount>("one");
    const [email, setEmail] = useState({ address: "", subject: "" });
    const [phone, setPhone] = useState("");
    const [wifi, setWifi] = useState({ name: "", password: "", security: "WPA", hidden: false });
    const [level, setLevel] = useState<QrLevel>("M");
    const [foreground, setForeground] = useState("#000000");
    const [background, setBackground] = useState("#ffffff");
    const [size, setSize] = useState(1024);
    const [copied, setCopied] = useState(false);
    const [busy, setBusy] = useState(false);

    const several = contentType === "text" && amount !== "one";
    const payload = useMemo(() => {
        if (contentType === "email") return email.address.trim() && `mailto:${email.address.trim()}${email.subject ? `?subject=${encodeURIComponent(email.subject)}` : ""}`;
        if (contentType === "phone") return phone.trim() && `tel:${phone.trim()}`;
        if (contentType === "wifi") {
            return wifi.name && `WIFI:T:${wifi.security};S:${escapeWifi(wifi.name)};P:${wifi.security === "nopass" ? "" : escapeWifi(wifi.password)};H:${wifi.hidden};;`;
        }
        return text.trim();
    }, [contentType, email, phone, wifi, text]);

    // A full-size code takes a moment to work out, so typing goes first.
    const input = useDeferredValue(useMemo(() => ({ payload, level, amount: several ? amount : "one" }), [payload, level, several, amount]));
    const { codes, error, total } = useMemo((): { codes: MadeCode[]; error: string | null; total: number } => {
        if (!input.payload) return { codes: [], error: null, total: 0 };
        const values =
            input.amount === "lines" ? input.payload.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
            : input.amount === "split" ? splitForQr(input.payload, SPLIT_BYTES)
            : [input.payload];
        try {
            return { codes: values.slice(0, MAX_CODES).map((value) => ({ value, ...createQrCode(value, { level: input.level }) })), error: null, total: values.length };
        } catch (e) {
            return { codes: [], error: e instanceof Error ? e.message : "This QR code could not be made.", total: values.length };
        }
    }, [input]);

    const bytes = useMemo(() => new TextEncoder().encode(payload).length, [payload]);
    const limit = qrByteCapacity(MAX_QR_VERSION, level);
    const single = !several ? codes[0] : undefined;

    const save = async (format: "png" | "svg") => {
        setBusy(true);
        try {
            const file = async (code: QrCode) =>
                format === "png" ? toPng(code, size, foreground, background) : new TextEncoder().encode(qrMatrixToSvg(code.matrix, foreground, background));
            if (codes.length === 1) {
                downloadBytes(await file(codes[0]), `qr-code.${format}`, format === "png" ? "image/png" : "image/svg+xml");
                return;
            }
            const { zipSync } = await import("fflate");
            const digits = String(codes.length).length;
            const files: Record<string, Uint8Array> = {};
            for (const [i, code] of codes.entries()) files[`qr-${String(i + 1).padStart(digits, "0")}.${format}`] = await file(code);
            downloadBytes(zipSync(files, { level: format === "png" ? 0 : 6 }), `qr-codes-${format}.zip`, "application/zip");
        } catch (e) {
            toast.error(e instanceof Error ? tx(e.message) : tx("The download failed."));
        } finally {
            setBusy(false);
        }
    };

    const copyContent = async () => {
        try {
            await navigator.clipboard.writeText(payload);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
        } catch {
            toast.error(tx("Your browser blocked copying."));
        }
    };

    return (
        <ToolFrame name="QR Code Generator" description={tx("Links, long text, Wi-Fi and whole lists. Up to 2,953 characters in one code, or 200 codes at once.")}>
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
                <div className="space-y-5">
                    <div role="group" aria-label={tx("What the code holds")} className="flex flex-wrap gap-2">
                        {TYPES.map(([id, label]) => (
                            <Button key={id} type="button" size="sm" variant={contentType === id ? "default" : "outline"} aria-pressed={contentType === id} onClick={() => setContentType(id)}>{tx(label)}</Button>
                        ))}
                    </div>

                    {contentType === "text" ? (
                        <>
                            <div className="space-y-2">
                                <Label htmlFor="qr-value">{tx("Text or URL")}</Label>
                                <Textarea id="qr-value" value={text} onChange={(e) => setText(e.target.value)} placeholder={amount === "lines" ? "https://example.com/1\nhttps://example.com/2" : "https://example.com"} className="max-h-96 min-h-36 font-mono text-sm" spellCheck={false} />
                                <p className={cn("text-xs tabular-nums text-muted-foreground", amount === "one" && error && "text-destructive")}>
                                    {amount === "one"
                                        ? tx("{0} of {1} bytes", bytes.toLocaleString("en"), limit.toLocaleString("en"))
                                        : `${total.toLocaleString("en")} ${total === 1 ? "code" : "codes"}${total > MAX_CODES ? `, the first ${MAX_CODES} are made` : ""}`}
                                </p>
                            </div>
                            <div className="space-y-2">
                                <Label id="qr-amount">{tx("How many codes")}</Label>
                                <div role="group" aria-labelledby="qr-amount" className="grid grid-cols-3 gap-2">
                                    {AMOUNTS.map(([id, label]) => (
                                        <Button key={id} type="button" variant="outline" aria-pressed={amount === id} className={cn("h-auto min-h-10 whitespace-normal px-2 py-2", amount === id && "border-primary bg-primary/10")} onClick={() => setAmount(id)}>{tx(label)}</Button>
                                    ))}
                                </div>
                                <p className="text-xs text-muted-foreground">{tx(AMOUNTS.find(([id]) => id === amount)?.[2])}</p>
                            </div>
                        </>
                    ) : null}
                    {contentType === "email" ? (
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2"><Label htmlFor="qr-email">{tx("Email address")}</Label><Input id="qr-email" type="email" value={email.address} onChange={(e) => setEmail({ ...email, address: e.target.value })} placeholder="name@example.com" /></div>
                            <div className="space-y-2"><Label htmlFor="qr-subject">{tx("Subject (optional)")}</Label><Input id="qr-subject" value={email.subject} onChange={(e) => setEmail({ ...email, subject: e.target.value })} placeholder={tx("Hello")} /></div>
                        </div>
                    ) : null}
                    {contentType === "phone" ? (
                        <div className="space-y-2"><Label htmlFor="qr-phone">{tx("Phone number")}</Label><Input id="qr-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" /></div>
                    ) : null}
                    {contentType === "wifi" ? (
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2 sm:col-span-2"><Label htmlFor="qr-wifi-name">{tx("Network name (SSID)")}</Label><Input id="qr-wifi-name" value={wifi.name} onChange={(e) => setWifi({ ...wifi, name: e.target.value })} placeholder={tx("My Wi-Fi")} /></div>
                            <div className="space-y-2"><Label htmlFor="qr-wifi-password">{tx("Password")}</Label><Input id="qr-wifi-password" type="password" autoComplete="off" disabled={wifi.security === "nopass"} value={wifi.password} onChange={(e) => setWifi({ ...wifi, password: e.target.value })} /></div>
                            <div className="space-y-2">
                                <Label htmlFor="qr-wifi-security">{tx("Security")}</Label>
                                <select id="qr-wifi-security" value={wifi.security} onChange={(e) => setWifi({ ...wifi, security: e.target.value })} className={select}>
                                    <option value="WPA">{tx("WPA / WPA2 / WPA3")}</option>
                                    <option value="WEP">{tx("WEP")}</option>
                                    <option value="nopass">{tx("No password")}</option>
                                </select>
                            </div>
                            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={wifi.hidden} onChange={(e) => setWifi({ ...wifi, hidden: e.target.checked })} />{" "}{tx("Hidden network")}</label>
                        </div>
                    ) : null}

                    <div className="grid gap-4 border-t pt-5 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="qr-level">{tx("Damage it can survive")}</Label>
                            <select id="qr-level" value={level} onChange={(e) => setLevel(e.target.value as QrLevel)} className={select}>
                                {LEVELS.map(([id, label]) => <option key={id} value={id}>{tx(label)}</option>)}
                            </select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="qr-size">{tx("PNG size")}</Label>
                            <select id="qr-size" value={size} onChange={(e) => setSize(Number(e.target.value))} className={select}>
                                {SIZES.map((option) => <option key={option} value={option}>{option} × {option} px</option>)}
                            </select>
                        </div>
                        {([["qr-foreground", "Code color", foreground, setForeground], ["qr-background", "Background color", background, setBackground]] as const).map(([id, label, color, setColor]) => (
                            <div key={id} className="space-y-2">
                                <Label htmlFor={id}>{tx(label)}</Label>
                                <div className="flex h-10 items-center gap-3 rounded-md border px-3">
                                    <input id={id} type="color" value={color} onChange={(e) => setColor(e.target.value)} className="size-6 cursor-pointer border-0 bg-transparent p-0" />
                                    <span className="font-mono text-xs text-muted-foreground">{color}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="space-y-4 lg:sticky lg:top-4 lg:self-start">
                    {error ? (
                        <div role="alert" className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
                            <p className="flex items-start gap-2 text-destructive"><AlertCircle className="mt-0.5 size-4 shrink-0" />{tx(error)}</p>
                            {contentType === "text" && amount === "one" ? <Button type="button" size="sm" variant="outline" onClick={() => setAmount("split")}>{tx("Split into several codes")}</Button> : null}
                        </div>
                    ) : single ? (
                        <div className="rounded-xl border bg-muted/20 p-3"><QrPreview code={single} foreground={foreground} background={background} /></div>
                    ) : codes.length ? (
                        <ol aria-label={tx("QR codes")} className="grid max-h-[32rem] grid-cols-2 gap-3 overflow-y-auto rounded-xl border bg-muted/20 p-3 custom-scrollbar">
                            {codes.map((code, i) => (
                                <li key={i} className="min-w-0 space-y-1">
                                    <QrPreview code={code} foreground={foreground} background={background} />
                                    <p className="truncate text-xs text-muted-foreground" title={code.value.slice(0, 200)}>{i + 1}. {code.value.slice(0, 60)}</p>
                                </li>
                            ))}
                        </ol>
                    ) : (
                        <div className="grid aspect-square place-items-center rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{tx("Fill in the details to see your QR code.")}</div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                        <Button type="button" onClick={() => void save("png")} disabled={!codes.length || busy}>{codes.length > 1 ? <FileArchive className="size-4" /> : <Download className="size-4" />}{" "}{tx("PNG")}{codes.length > 1 ? tx(" (ZIP)") : ""}</Button>
                        <Button type="button" variant="outline" onClick={() => void save("svg")} disabled={!codes.length || busy}>{codes.length > 1 ? <FileArchive className="size-4" /> : <Download className="size-4" />}{" "}{tx("SVG")}{codes.length > 1 ? tx(" (ZIP)") : ""}</Button>
                    </div>
                    <Button type="button" variant="ghost" className="w-full" onClick={() => void copyContent()} disabled={!codes.length}>
                        {copied ? <Check className="size-4 text-emerald-500" /> : <Copy className="size-4" />} {copied ? tx("Copied") : tx("Copy content")}
                    </Button>
                    {single ? (
                        <p className="text-center text-xs text-muted-foreground">
                            {single.matrix.length} × {single.matrix.length}{" "}{tx("squares.")}
                            {single.version > DENSE_VERSION ? tx(" This much data makes a dense code: print it large, or split it into several codes for easy scanning.") : ""}
                        </p>
                    ) : null}
                </div>
            </div>
        </ToolFrame>
    );
}
