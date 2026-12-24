"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { Patrick_Hand } from "next/font/google";
import { Layers, Minus, Palette, Plus, Redo2, Undo2 } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { SiteButtons, SiteMenuButton } from "@/components/layout/site-buttons";
import { Button } from "@/components/ui/button";
import {
    ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuShortcut, ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { DrawEditor, type Tool } from "@/lib/draw/editor";
import { isShape, type DrawElement, type DrawFont, type Point } from "@/lib/draw/elements";
import { exampleDrawing } from "@/lib/draw/example";
import { drawingToPng, drawingToSvgFile, readPicture } from "@/lib/draw/export";
import { parseDrawing, serializeDrawing } from "@/lib/draw/file";
import { PAPER, type FontFamilies, type Theme } from "@/lib/draw/render";
import { loadSavedDrawing, saveDrawing } from "@/lib/draw/saved-drawing";
import type { Measure } from "@/lib/draw/text";
import { cn } from "@/lib/utils";
import { CanvasButton, PANEL } from "@/components/tool-kit/canvas-button";
import { DrawCanvas } from "./draw-canvas";
import { DrawMenu } from "./draw-menu";
import { LayersPanel } from "./layers-panel";
import { ShortcutsDialog } from "./shortcuts-dialog";
import { StylePanel, useHasStyle } from "./style-panel";
import { Toolbar, TOOLS } from "./toolbar";
import { useDrawState } from "./use-draw-state";
import { useText, type Tx } from "@/components/layout/page-text";

const handwriting = Patrick_Hand({ weight: "400", subsets: ["latin"], preload: false, fallback: ["Comic Sans MS", "cursive"] });

const FONTS: FontFamilies = {
    hand: handwriting.style.fontFamily,
    sans: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif",
    mono: "ui-monospace, 'Cascadia Mono', Menlo, Consolas, monospace",
};

function createMeasure(): Measure {
    const ctx = document.createElement("canvas").getContext("2d")!;
    // Measured large and scaled down: small sizes are rounded differently by each browser.
    return (text: string, fontSize: number, font: DrawFont) => {
        ctx.font = `100px ${FONTS[font]}`;
        return (ctx.measureText(text).width * fontSize) / 100;
    };
}

function download(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const showProblem = (tx: Tx, error: unknown) => toast.error(tx(error instanceof Error ? error.message : "Something went wrong. Try again."));

const typing = (target: EventTarget | null) =>
    target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || !!target.closest('[role="dialog"],[role="menu"]'));

/** Opens the last drawing, then shows the editor. */
export function DrawPage() {
    const [ready, setReady] = useState<{ editor: DrawEditor; measure: Measure } | null>(null);

    useEffect(() => {
        let gone = false;
        void (async () => {
            // Text is measured when the drawing opens, so the font has to be there first.
            await Promise.race([document.fonts.load(`20px ${FONTS.hand}`).catch(() => undefined), new Promise((done) => setTimeout(done, 2000))]);
            const saved = await loadSavedDrawing().then((json) => (json ? parseDrawing(json) : []), () => []).catch(() => []);
            if (gone) return;
            const measure = createMeasure();
            setReady({ measure, editor: new DrawEditor(measure, saved) });
        })();
        return () => {
            gone = true;
        };
    }, []);

    return ready ? <DrawWorkspace editor={ready.editor} measure={ready.measure} /> : <div className="h-full w-full bg-background" aria-busy="true" />;
}

function DrawWorkspace({ editor, measure }: { editor: DrawEditor; measure: Measure }) {
    const tx = useText();
    const { resolvedTheme } = useTheme();
    const theme: Theme = resolvedTheme === "dark" ? "dark" : "light";
    const state = useDrawState(editor);
    const hasStyle = useHasStyle(editor);
    const [styleOpen, setStyleOpen] = useState(false);
    const [layersOpen, setLayersOpen] = useState(false);
    const [help, setHelp] = useState(false);
    const pointer = useRef<Point | null>(null);
    const spaceHeld = useRef(false);
    const copied = useRef<DrawElement[]>([]);
    const openInput = useRef<HTMLInputElement>(null);
    const pictureInput = useRef<HTMLInputElement>(null);

    /* ---------- saving ---------- */

    useEffect(() => {
        let last = editor.getState().elements;
        let timer = 0;
        let warned = false;
        const save = () => {
            window.clearTimeout(timer);
            timer = 0;
            last = editor.getState().elements;
            saveDrawing(serializeDrawing(last)).catch(() => {
                if (!warned) toast.warning(tx("This browser can't keep your drawing. Save it as a file before you leave."));
                warned = true;
            });
        };
        const stop = editor.subscribe(() => {
            if (editor.busy || editor.getState().elements === last) return;
            window.clearTimeout(timer);
            timer = window.setTimeout(save, 400);
        });
        const flush = () => void (timer && save());
        window.addEventListener("pagehide", flush);
        document.addEventListener("visibilitychange", flush);
        return () => {
            stop();
            flush();
            window.removeEventListener("pagehide", flush);
            document.removeEventListener("visibilitychange", flush);
        };
    }, [editor, tx]);

    useEffect(() => {
        // The canvas has measured itself by now.
        if (editor.getState().elements.length) editor.fit();
    }, [editor]);

    /* ---------- files and clipboard ---------- */

    const where = useCallback(() => (pointer.current ? editor.toWorld(pointer.current) : editor.middleOfView()), [editor]);

    const addPictures = useCallback(async (files: Iterable<File>, at: Point) => {
        for (const file of files) {
            try {
                const { src, width, height } = await readPicture(file);
                editor.insertImage(src, width, height, at);
            } catch (error) {
                showProblem(tx, error);
            }
        }
    }, [editor, tx]);

    const openFile = useCallback(async (file: File) => {
        try {
            const elements = parseDrawing(await file.text());
            const replaced = editor.getState().elements.length > 0;
            editor.load(elements);
            toast.success(tx("Opened {0}", file.name), replaced ? { description: tx("Undo brings your previous drawing back.") } : undefined);
        } catch (error) {
            showProblem(tx, error);
        }
    }, [editor, tx]);

    const actions = useMemo(() => {
        const options = { theme, fonts: FONTS, measure };
        const drawn = () => {
            editor.finishText();
            return editor.getState().elements;
        };
        const png = (background: boolean) =>
            drawingToPng(drawn(), { ...options, background }).then((blob) => download(blob, "drawing.png")).catch((error) => showProblem(tx, error));
        const copyPicture = async (elements: DrawElement[]) => {
            try {
                if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") throw new Error("This browser can't copy pictures. Download the PNG instead.");
                // Passed as a promise: Safari only allows copying straight from the click.
                await navigator.clipboard.write([new ClipboardItem({ "image/png": drawingToPng(elements, { ...options, background: true }) })]);
                toast.success(tx("Copied as a picture"));
            } catch (error) {
                showProblem(tx, error);
            }
        };
        return {
            open: () => openInput.current?.click(),
            save: () => {
                const elements = drawn();
                if (elements.length) download(new Blob([serializeDrawing(elements, 1)], { type: "application/json" }), "drawing.json");
            },
            png: () => void png(true),
            clearPng: () => void png(false),
            svg: () => void drawingToSvgFile(drawn(), { ...options, background: false }).then((svg) => download(new Blob([svg], { type: "image/svg+xml" }), "drawing.svg")).catch((error) => showProblem(tx, error)),
            copyPng: () => void copyPicture(drawn()),
            copySelectionPng: () => void copyPicture(editor.selection()),
            clear: () => {
                editor.clear();
                toast(tx("Canvas cleared"), { action: { label: "Undo", onClick: editor.undo } });
            },
            help: () => setHelp(true),
        };
    }, [editor, measure, theme, tx]);

    const copy = useCallback(() => {
        copied.current = editor.selection();
        return serializeDrawing(copied.current);
    }, [editor]);

    useEffect(() => {
        const onCopy = (e: ClipboardEvent) => {
            if (typing(e.target) || !editor.getState().selected.length || window.getSelection()?.toString()) return;
            e.preventDefault();
            e.clipboardData?.setData("text/plain", copy());
            if (e.type === "cut") editor.remove();
        };
        const onPaste = (e: ClipboardEvent) => {
            if (typing(e.target) || !e.clipboardData) return;
            const pictures = Array.from(e.clipboardData.files).filter((file) => file.type.startsWith("image/"));
            const text = e.clipboardData.getData("text/plain");
            if (!pictures.length && !text.trim()) return;
            e.preventDefault();
            if (pictures.length) return void addPictures(pictures, where());
            try {
                editor.paste(parseDrawing(text), where());
            } catch {
                editor.insertText(text.trim(), where());
            }
        };
        document.addEventListener("copy", onCopy);
        document.addEventListener("cut", onCopy);
        document.addEventListener("paste", onPaste);
        return () => {
            document.removeEventListener("copy", onCopy);
            document.removeEventListener("cut", onCopy);
            document.removeEventListener("paste", onPaste);
        };
    }, [editor, copy, addPictures, where]);

    /* ---------- keyboard ---------- */

    useEffect(() => {
        const keys = new Map<string, Tool>(TOOLS.flatMap((item) => [[item.key, item.tool] as const, ...(item.digit ? [[item.digit, item.tool] as const] : [])]));
        const control = (e: KeyboardEvent, key: string): (() => void) | undefined => {
            if (e.altKey) return undefined;
            if (key === "z") return e.shiftKey ? editor.redo : editor.undo;
            if (key === "e") return e.shiftKey ? actions.png : undefined;
            if (key === "g") return e.shiftKey ? editor.ungroup : editor.group;
            if (key === "=" || key === "+") return () => editor.zoomBy(1.25);
            if (e.shiftKey) return undefined;
            return {
                y: editor.redo, a: editor.selectAll, d: editor.duplicate, s: actions.save, o: actions.open,
                "-": () => editor.zoomBy(0.8), "0": () => editor.zoomTo(1),
            }[key];
        };
        const plain = (e: KeyboardEvent, key: string): (() => void) | undefined => {
            const { selected } = editor.getState();
            const far = e.shiftKey ? 20 : 2;
            if (e.code === "Digit1" && e.shiftKey) return () => editor.fit();
            if (e.key === "?") return actions.help;
            if (key === "escape") return () => {
                if (editor.cancel()) return;
                if (editor.getState().tool !== "select") editor.setTool("select");
                else editor.select([]);
            };
            if (key === "9") return () => pictureInput.current?.click();
            if (selected.length) {
                const act = {
                    delete: () => editor.remove(), backspace: () => editor.remove(),
                    arrowleft: () => editor.nudge(-far, 0), arrowright: () => editor.nudge(far, 0),
                    arrowup: () => editor.nudge(0, -far), arrowdown: () => editor.nudge(0, far),
                    enter: () => selected.length === 1 && editor.editText(selected[0]),
                    "[": () => editor.arrange("backward"), "]": () => editor.arrange("forward"),
                    "{": () => editor.arrange("back"), "}": () => editor.arrange("front"),
                }[key];
                // A focused button keeps its own Enter key.
                if (act && !(key === "enter" && e.target instanceof HTMLButtonElement)) return act;
            }
            const tool = e.shiftKey ? undefined : keys.get(key);
            return tool && (() => editor.setTool(tool));
        };
        const onKeyDown = (e: KeyboardEvent) => {
            if (typing(e.target) || e.defaultPrevented) return;
            if (e.code === "Space") {
                if (e.target instanceof HTMLButtonElement) return;
                spaceHeld.current = true;
                e.preventDefault();
                return;
            }
            const key = e.key.toLowerCase();
            const act = e.ctrlKey || e.metaKey ? control(e, key) : e.altKey ? undefined : plain(e, key);
            if (!act) return;
            e.preventDefault();
            act();
        };
        const onKeyUp = (e: KeyboardEvent) => {
            if (e.code === "Space") spaceHeld.current = false;
        };
        const release = () => void (spaceHeld.current = false);
        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
        window.addEventListener("blur", release);
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
            window.removeEventListener("blur", release);
        };
    }, [editor, actions]);

    const onDrop = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        const files = Array.from(e.dataTransfer.files);
        const r = e.currentTarget.getBoundingClientRect();
        const at = editor.toWorld({ x: e.clientX - r.left, y: e.clientY - r.top });
        const drawing = files.find((file) => /\.json$/i.test(file.name));
        if (drawing) void openFile(drawing);
        else if (files.length) void addPictures(files, at);
    };

    const chosen = editor.selection();
    const single = chosen.length === 1 ? chosen[0] : null;
    const locked = chosen.length > 0 && chosen.every((el) => el.locked);
    const hint = TOOLS.find((item) => item.tool === state.tool)!.hint;
    const empty = !state.elements.length;

    return (
        <div
            className="relative h-full w-full overflow-hidden"
            style={{ backgroundColor: PAPER[theme] }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={onDrop}
        >
            <ContextMenu>
                <ContextMenuTrigger
                    asChild
                    onContextMenu={(e) => {
                        editor.cancel();
                        const r = e.currentTarget.getBoundingClientRect();
                        pointer.current = { x: e.clientX - r.left, y: e.clientY - r.top };
                        const hit = editor.elementAt(pointer.current);
                        if (!hit) editor.select([]);
                        else if (!editor.getState().selected.includes(hit.id)) {
                            editor.setTool("select");
                            editor.select([hit.id]);
                        }
                    }}
                >
                    <div className="absolute inset-0">
                        <DrawCanvas editor={editor} theme={theme} fonts={FONTS} measure={measure} pointerRef={pointer} spaceHeldRef={spaceHeld} />
                    </div>
                </ContextMenuTrigger>
                <ContextMenuContent className="w-56" onCloseAutoFocus={(e) => e.preventDefault()}>
                    {chosen.length ? (
                        <>
                            {single && (isShape(single) || single.type === "text") && !locked ? (
                                // After the menu has closed, or it would take the focus from the text box.
                                <ContextMenuItem onSelect={() => window.setTimeout(() => editor.editText(single.id), 50)}>
                                    {tx("Edit text")}<ContextMenuShortcut>{tx("Enter")}</ContextMenuShortcut>
                                </ContextMenuItem>
                            ) : null}
                            <ContextMenuItem onSelect={() => void navigator.clipboard?.writeText(copy()).catch(() => undefined)}>
                                {tx("Copy")}<ContextMenuShortcut>{tx("Ctrl C")}</ContextMenuShortcut>
                            </ContextMenuItem>
                            <ContextMenuItem onSelect={actions.copySelectionPng}>{tx("Copy as picture")}</ContextMenuItem>
                            <ContextMenuItem onSelect={editor.duplicate}>{tx("Duplicate")}<ContextMenuShortcut>{tx("Ctrl D")}</ContextMenuShortcut></ContextMenuItem>
                            <ContextMenuSeparator />
                            <ContextMenuItem onSelect={() => editor.arrange("front")}>{tx("Bring to front")}<ContextMenuShortcut>{tx("Shift ]")}</ContextMenuShortcut></ContextMenuItem>
                            <ContextMenuItem onSelect={() => editor.arrange("back")}>{tx("Send to back")}<ContextMenuShortcut>{tx("Shift [")}</ContextMenuShortcut></ContextMenuItem>
                            {chosen.length > 1 ? <ContextMenuItem onSelect={editor.group}>{tx("Group")}<ContextMenuShortcut>{tx("Ctrl G")}</ContextMenuShortcut></ContextMenuItem> : null}
                            {chosen.some((el) => el.group) ? <ContextMenuItem onSelect={editor.ungroup}>{tx("Ungroup")}</ContextMenuItem> : null}
                            <ContextMenuItem onSelect={editor.toggleLock}>{locked ? tx("Unlock") : tx("Lock")}</ContextMenuItem>
                            <ContextMenuSeparator />
                            <ContextMenuItem variant="destructive" disabled={locked} onSelect={() => editor.remove()}>
                                {tx("Delete")}<ContextMenuShortcut>{tx("Delete")}</ContextMenuShortcut>
                            </ContextMenuItem>
                        </>
                    ) : (
                        <>
                            <ContextMenuItem
                                onSelect={() => {
                                    const at = where();
                                    if (copied.current.length) return editor.paste(copied.current, at);
                                    toast(tx("Nothing copied here yet"), { description: tx("To paste from another program, press Ctrl V.") });
                                }}
                            >
                                {tx("Paste")}<ContextMenuShortcut>{tx("Ctrl V")}</ContextMenuShortcut>
                            </ContextMenuItem>
                            <ContextMenuItem disabled={empty} onSelect={editor.selectAll}>{tx("Select everything")}<ContextMenuShortcut>{tx("Ctrl A")}</ContextMenuShortcut></ContextMenuItem>
                            <ContextMenuItem disabled={empty} onSelect={() => editor.fit()}>{tx("Show everything")}<ContextMenuShortcut>{tx("Shift 1")}</ContextMenuShortcut></ContextMenuItem>
                            <ContextMenuItem onSelect={editor.toggleGrid}>{state.grid ? tx("Turn off grid") : tx("Snap to grid")}</ContextMenuItem>
                        </>
                    )}
                </ContextMenuContent>
            </ContextMenu>

            {empty && !editor.busy ? (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 pt-10 text-center">
                    <p className="text-2xl text-muted-foreground" style={{ fontFamily: FONTS.hand }}>{tx("Pick a tool and draw anywhere")}</p>
                    <p className="max-w-sm text-sm text-muted-foreground">{tx("Your drawing is saved in this browser as you work. Nothing is uploaded.")}</p>
                    <div className="pointer-events-auto flex gap-2">
                        <Button type="button" variant="outline" size="sm" onClick={() => editor.load(exampleDrawing())}>{tx("Start with an example")}</Button>
                        <Button type="button" variant="ghost" size="sm" onClick={actions.open}>{tx("Open a drawing")}</Button>
                    </div>
                </div>
            ) : null}

            {/* One row where everything fits; otherwise the tools move to a second row. */}
            <div className="pointer-events-none absolute inset-x-2 top-2 z-20 grid grid-cols-[auto_1fr] items-start gap-2 md:inset-x-3 md:top-3 xl:grid-cols-[1fr_auto_1fr]">
                <div className="pointer-events-auto flex w-fit gap-1.5">
                    <SiteMenuButton className={cn(PANEL, "size-10.5")} />
                    <DrawMenu editor={editor} actions={actions} />
                </div>
                <div className="pointer-events-auto w-fit justify-self-end xl:order-last"><SiteButtons floating /></div>
                <div className="col-span-2 flex min-w-0 flex-col items-center gap-1.5 xl:col-span-1">
                    <div className="pointer-events-auto max-w-full"><Toolbar editor={editor} onPicture={() => pictureInput.current?.click()} /></div>
                    <p className="hidden rounded-md px-2 text-center text-xs text-muted-foreground md:block">{tx(hint)}</p>
                </div>
            </div>

            {hasStyle ? (
                <StylePanel
                    editor={editor}
                    theme={theme}
                    className={cn("absolute left-3 top-18 z-10 max-h-[calc(100%-8.5rem)] md:max-xl:top-34 md:max-xl:max-h-[calc(100%-12.5rem)] max-md:bottom-16 max-md:left-2 max-md:top-auto max-md:max-h-[55%] max-md:w-64", !styleOpen && "max-md:hidden")}
                />
            ) : null}

            {layersOpen ? (
                <LayersPanel
                    editor={editor}
                    theme={theme}
                    // At the top: the floating ad uses the bottom right corner.
                    className="absolute right-3 top-18 z-10 max-h-[min(24rem,50%)] md:max-xl:top-34 max-md:bottom-16 max-md:right-2 max-md:top-auto max-md:max-h-[45%]"
                    onClose={() => setLayersOpen(false)}
                />
            ) : null}

            <div className="absolute bottom-3 left-2 z-20 flex items-center gap-2 md:left-3">
                <div className={cn(PANEL, "flex items-center p-1")}>
                    <CanvasButton side="top" label={tx("Undo")} shortcut="Ctrl Z" disabled={!state.canUndo} onClick={editor.undo}><Undo2 className="size-4" /></CanvasButton>
                    <CanvasButton side="top" label={tx("Redo")} shortcut="Ctrl Shift Z" disabled={!state.canRedo} onClick={editor.redo}><Redo2 className="size-4" /></CanvasButton>
                </div>
                <div className={cn(PANEL, "flex items-center p-1")}>
                    <CanvasButton side="top" label={tx("Zoom out")} shortcut="Ctrl −" onClick={() => editor.zoomBy(0.8)}><Minus className="size-4" /></CanvasButton>
                    <Button type="button" variant="ghost" aria-label={tx("Zoom {0}%. Set to 100%", Math.round(state.view.zoom * 100))} className="h-9 w-14 rounded-lg px-0 text-xs tabular-nums" onClick={() => editor.zoomTo(1)}>
                        {Math.round(state.view.zoom * 100)}%
                    </Button>
                    <CanvasButton side="top" label={tx("Zoom in")} shortcut="Ctrl +" onClick={() => editor.zoomBy(1.25)}><Plus className="size-4" /></CanvasButton>
                </div>
                <div className={cn(PANEL, "p-1")}>
                    <CanvasButton
                        side="top"
                        label={tx("Layers")}
                        active={layersOpen}
                        onClick={() => {
                            setLayersOpen(!layersOpen);
                            // On a phone the two panels share one spot.
                            setStyleOpen(false);
                        }}
                    >
                        <Layers className="size-4" />
                    </CanvasButton>
                </div>
                {hasStyle ? (
                    <div className={cn(PANEL, "p-1 md:hidden")}>
                        <CanvasButton
                            side="top"
                            label={tx("Style")}
                            active={styleOpen}
                            onClick={() => {
                                setStyleOpen(!styleOpen);
                                setLayersOpen(false);
                            }}
                        ><Palette className="size-4" /></CanvasButton>
                    </div>
                ) : null}
            </div>

            <input
                ref={openInput}
                type="file"
                accept=".json,application/json"
                hidden
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void openFile(file);
                }}
            />
            <input
                ref={pictureInput}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    e.target.value = "";
                    void addPictures(files, editor.middleOfView());
                }}
            />
            <ShortcutsDialog open={help} onOpenChange={setHelp} />
        </div>
    );
}
