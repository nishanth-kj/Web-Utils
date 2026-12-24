"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useViewport, useReactFlow } from "reactflow";
import { toast } from "sonner";
import {
    BookOpen, ClipboardPaste, Copy, CopyPlus, EllipsisVertical, FolderOpen, ImageDown, Keyboard, Maximize, Minus, Plus, Redo2, Save, Shapes, SlidersHorizontal, Trash2, Undo2,
    type LucideIcon,
} from "lucide-react";
import { useText } from "@/components/layout/page-text";
import { SiteButtons, SiteMenuButton } from "@/components/layout/site-buttons";
import { CanvasButton, PANEL } from "@/components/tool-kit/canvas-button";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { BoardActions } from "@/hooks/use-board";
import { cn } from "@/lib/utils";
import { PartsPanel, boardDropHandlers, type PaletteGroup } from "./parts-panel";

export interface BoardExample {
    id: string;
    label: string;
    description: string;
}

export interface BoardView {
    /** Name for its button in the bottom bar. */
    label: string;
    icon: LucideIcon;
    open: boolean;
    onToggle: () => void;
    /** As wide as its content rather than the whole column. */
    narrow?: boolean;
    /** Left out when the view shows in the footer instead. */
    content?: ReactNode;
}

interface BoardShellProps {
    board: BoardActions;
    empty: boolean;
    /** Shown when the board is empty. */
    emptyText: string;
    palette: PaletteGroup[];
    onAdd: (kind: string, at?: { x: number; y: number }) => void;
    examples: BoardExample[];
    onExample: (id: string) => void;
    onOpen: (file: File) => void;
    onSave: () => void;
    onClear: () => void;
    fileName: string;
    /** Centre of the top row: mode tabs, run and stop. */
    controls: ReactNode;
    alerts?: ReactNode;
    /** The selected part or wire. */
    details?: ReactNode;
    /** Panels opened from the bottom bar, on the right. */
    views?: BoardView[];
    /** Across the bottom, above the bar. */
    footer?: ReactNode;
    /** Keys beyond the usual editing ones, and how the shortcuts dialog lists them. */
    keys?: Record<string, () => void>;
    keyHelp?: [string, string][];
    children: ReactNode;
}

const EDITING_KEYS: [string, string][] = [
    ["Undo / Redo", "Ctrl Z / Ctrl Shift Z"],
    ["Copy, cut, paste", "Ctrl C / X / V"],
    ["Duplicate", "Ctrl D"],
    ["Select everything", "Ctrl A"],
    ["Select several", "Shift + drag"],
    ["Delete", "Delete"],
    ["Show everything", "Shift 1"],
    ["Open / Save", "Ctrl O / Ctrl S"],
];

/** Full-size canvas with floating panels, shared by the circuit and network simulators. */
export function BoardShell(props: BoardShellProps) {
    const { board, empty, palette, onAdd, examples, onExample, onSave, onClear, fileName, details, views = [], keys, keyHelp = [] } = props;
    const tx = useText();
    const { zoom } = useViewport();
    const { zoomIn, zoomOut, zoomTo } = useReactFlow();
    const input = useRef<HTMLInputElement>(null);
    const [help, setHelp] = useState(false);
    // On a phone the panels share one spot, so only one is open at a time.
    const [phonePanel, setPhonePanel] = useState<"parts" | "details" | null>(null);

    const picture = async () => {
        try {
            const url = await board.picture();
            if (!url) return;
            const link = document.createElement("a");
            link.href = url;
            link.download = `${fileName}.png`;
            link.click();
        } catch {
            toast.error(tx("The picture couldn't be made"), { description: tx("Try again, or save the file instead.") });
        }
    };

    const shortcuts = useRef<(event: KeyboardEvent) => void>(() => {});
    useEffect(() => {
        shortcuts.current = (event) => {
            const target = event.target as HTMLElement;
            if (event.defaultPrevented || target.closest?.("input, textarea, select, [contenteditable], [role=dialog], [role=menu], [role=listbox]")) return;
            const key = event.key.toLowerCase();
            const run = (action: () => void) => {
                event.preventDefault();
                action();
            };
            if (event.ctrlKey || event.metaKey) {
                if (key === "z") run(event.shiftKey ? board.redo : board.undo);
                else if (key === "y") run(board.redo);
                else if (key === "a") run(() => board.select("all"));
                else if (key === "d") run(board.duplicate);
                else if (key === "v") run(board.paste);
                else if (key === "s") run(onSave);
                else if (key === "o") run(() => input.current?.click());
                // Copying text from a panel still works.
                else if (key === "c" && !window.getSelection()?.toString()) run(board.copy);
                else if (key === "x") run(board.cut);
                return;
            }
            if (event.altKey) return;
            if (event.shiftKey && event.code === "Digit1") run(board.fit);
            else if (event.key === "?") run(() => setHelp(true));
            else if (key === "escape") board.select([]);
            else if (keys?.[key] && !(key === " " && target.closest?.("button, a, [role=tab]"))) run(keys[key]);
        };
    });
    useEffect(() => {
        const listener = (event: KeyboardEvent) => shortcuts.current(event);
        window.addEventListener("keydown", listener);
        return () => window.removeEventListener("keydown", listener);
    }, []);

    const item = (Icon: LucideIcon, label: string, onSelect: () => void, shortcut?: string, disabled = false) => (
        <DropdownMenuItem onSelect={onSelect} disabled={disabled}>
            <Icon className="size-4" /> {tx(label)}
            {shortcut ? <DropdownMenuShortcut>{shortcut}</DropdownMenuShortcut> : null}
        </DropdownMenuItem>
    );
    const openViews = views.filter((view) => view.open && view.content);

    return (
        <div className="relative h-full w-full overflow-hidden bg-background">
            <div ref={board.canvasRef} className="absolute inset-0" {...boardDropHandlers(onAdd)}>{props.children}</div>

            {empty ? (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
                    <p className="text-xl font-medium text-muted-foreground">{tx(props.emptyText)}</p>
                    <p className="max-w-sm text-sm text-muted-foreground">{tx("Your board is saved in this browser as you work. Nothing is uploaded.")}</p>
                    <Button type="button" variant="outline" size="sm" className="pointer-events-auto" onClick={() => onExample(examples[0].id)}>{tx("Start with an example")}</Button>
                </div>
            ) : null}

            <div className="pointer-events-none absolute inset-x-2 top-2 z-20 grid grid-cols-[auto_1fr] items-start gap-2 md:inset-x-3 md:top-3 xl:grid-cols-[1fr_auto_1fr]">
                <div className="pointer-events-auto flex w-fit gap-1.5">
                    <SiteMenuButton className={cn(PANEL, "size-10.5")} />
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button type="button" variant="ghost" size="icon" aria-label={tx("Menu")} className={cn(PANEL, "size-10.5 shrink-0")}><EllipsisVertical className="size-4.5" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-64" onCloseAutoFocus={(event) => event.preventDefault()}>
                            {item(FolderOpen, "Open…", () => input.current?.click(), "Ctrl O")}
                            {item(Save, "Save file", onSave, "Ctrl S", empty)}
                            {item(ImageDown, "Download PNG", () => void picture(), undefined, empty)}
                            <DropdownMenuSeparator />
                            {item(Copy, "Copy", () => board.copy(), "Ctrl C", empty)}
                            {item(ClipboardPaste, "Paste", board.paste, "Ctrl V")}
                            {item(CopyPlus, "Duplicate", board.duplicate, "Ctrl D", empty)}
                            {item(Maximize, "Show everything", board.fit, "Shift 1", empty)}
                            {item(Keyboard, "Keyboard shortcuts", () => setHelp(true), "?")}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onSelect={onClear} disabled={empty}><Trash2 className="size-4" />{" "}{tx("Clear the board")}</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button type="button" variant="ghost" aria-label={tx("Examples")} className={cn(PANEL, "h-10.5 gap-1.5 px-3 text-xs")}>
                                <BookOpen className="size-4" /><span className="hidden sm:inline">{tx("Examples")}</span>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="max-h-[70vh] w-80 max-w-[90vw] overflow-y-auto" onCloseAutoFocus={(event) => event.preventDefault()}>
                            {examples.map((example) => (
                                <DropdownMenuItem key={example.id} onSelect={() => onExample(example.id)} className="flex-col items-start gap-0.5">
                                    <span className="text-xs font-semibold">{tx(example.label)}</span>
                                    <span className="text-[11px] text-muted-foreground">{tx(example.description)}</span>
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
                <div className="pointer-events-auto w-fit justify-self-end xl:order-last"><SiteButtons floating /></div>
                <div className="col-span-2 flex min-w-0 flex-col items-center gap-1.5 xl:col-span-1">
                    <div className={cn(PANEL, "pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1 p-1")}>{props.controls}</div>
                    <div className="pointer-events-auto max-w-md space-y-1.5 empty:hidden">{props.alerts}</div>
                </div>
            </div>

            <div className={cn(PANEL, "absolute bottom-16 left-3 top-18 z-10 flex w-52 flex-col overflow-hidden md:max-xl:top-32 max-md:left-2 max-md:right-2 max-md:top-auto max-md:h-[45%] max-md:w-auto", phonePanel !== "parts" && "max-md:hidden")}>
                <PartsPanel groups={palette} onAdd={(kind) => { onAdd(kind); setPhonePanel(null); }} />
            </div>

            {details || openViews.length ? (
                <div className={cn("pointer-events-none absolute bottom-16 right-3 top-18 z-10 flex w-64 flex-col gap-2 md:max-xl:top-32 max-md:left-2 max-md:right-2 max-md:top-auto max-md:max-h-[50%] max-md:w-auto", phonePanel === "parts" && "max-md:hidden")}>
                    {details ? <aside aria-label={tx("Selected part")} className={cn(PANEL, "custom-scrollbar pointer-events-auto max-h-full min-h-0 shrink overflow-y-auto", phonePanel !== "details" && "max-md:hidden")}>{details}</aside> : null}
                    {openViews.map((view) => (
                        <section key={view.label} aria-label={tx(view.label)} className={cn(PANEL, "custom-scrollbar pointer-events-auto max-h-full min-h-0 shrink overflow-y-auto", view.narrow && "w-fit max-w-full self-end", phonePanel === "details" && "max-md:hidden")}>{view.content}</section>
                    ))}
                </div>
            ) : null}

            {props.footer ? <div data-board-footer className={cn(PANEL, "custom-scrollbar absolute bottom-16 left-58 right-3 z-10 max-h-56 overflow-y-auto max-md:left-2 max-md:right-2")}>{props.footer}</div> : null}

            <div className="absolute bottom-3 left-2 right-2 z-20 flex flex-wrap items-center gap-1.5 md:left-3 md:gap-2">
                <div className={cn(PANEL, "p-1 md:hidden")}>
                    <CanvasButton side="top" label={tx("Parts")} active={phonePanel === "parts"} onClick={() => setPhonePanel(phonePanel === "parts" ? null : "parts")}><Shapes className="size-4" /></CanvasButton>
                </div>
                <div className={cn(PANEL, "flex items-center p-1")}>
                    <CanvasButton side="top" label={tx("Undo")} shortcut="Ctrl Z" disabled={!board.canUndo} onClick={board.undo}><Undo2 className="size-4" /></CanvasButton>
                    <CanvasButton side="top" label={tx("Redo")} shortcut="Ctrl Shift Z" disabled={!board.canRedo} onClick={board.redo}><Redo2 className="size-4" /></CanvasButton>
                </div>
                <div className={cn(PANEL, "flex items-center p-1 max-sm:hidden")}>
                    <CanvasButton side="top" label={tx("Zoom out")} onClick={() => zoomOut()}><Minus className="size-4" /></CanvasButton>
                    <Button type="button" variant="ghost" aria-label={tx("Zoom {0}%. Set to 100%", Math.round(zoom * 100))} className="h-9 w-14 rounded-lg px-0 text-xs tabular-nums" onClick={() => zoomTo(1)}>{Math.round(zoom * 100)}%</Button>
                    <CanvasButton side="top" label={tx("Zoom in")} onClick={() => zoomIn()}><Plus className="size-4" /></CanvasButton>
                </div>
                <div className={cn(PANEL, "flex items-center p-1")}>
                    <CanvasButton side="top" label={tx("Show everything")} shortcut="Shift 1" onClick={board.fit}><Maximize className="size-4" /></CanvasButton>
                    {views.map((view) => (
                        <CanvasButton key={view.label} side="top" label={tx(view.label)} active={view.open} onClick={() => { view.onToggle(); setPhonePanel(null); }}><view.icon className="size-4" /></CanvasButton>
                    ))}
                </div>
                {details ? (
                    <div className={cn(PANEL, "flex items-center p-1")}>
                        <span className="md:hidden">
                            <CanvasButton side="top" label={tx("Selected part")} active={phonePanel === "details"} onClick={() => setPhonePanel(phonePanel === "details" ? null : "details")}><SlidersHorizontal className="size-4" /></CanvasButton>
                        </span>
                        <CanvasButton side="top" label={tx("Delete")} shortcut="Delete" className="text-destructive" onClick={board.remove}><Trash2 className="size-4" /></CanvasButton>
                    </div>
                ) : null}
            </div>

            <input
                ref={input}
                type="file"
                accept=".json,application/json"
                hidden
                onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) props.onOpen(file);
                }}
            />

            <Dialog open={help} onOpenChange={setHelp}>
                <DialogContent className="max-h-[85vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{tx("Keyboard shortcuts")}</DialogTitle>
                        <DialogDescription>{tx("On a Mac, use Cmd in place of Ctrl.")}</DialogDescription>
                    </DialogHeader>
                    <dl className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1.5 text-sm">
                        {[...keyHelp, ...EDITING_KEYS].map(([name, combo]) => (
                            <div key={name} className="contents">
                                <dt>{tx(name)}</dt>
                                <dd className="text-right font-mono text-xs text-muted-foreground">{tx(combo)}</dd>
                            </div>
                        ))}
                    </dl>
                </DialogContent>
            </Dialog>
        </div>
    );
}
