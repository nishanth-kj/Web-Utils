"use client";

import type { ReactNode } from "react";
import {
    AlignCenter, AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal, AlignEndVertical, AlignHorizontalSpaceAround, AlignLeft,
    AlignRight, AlignStartHorizontal, AlignStartVertical, AlignVerticalSpaceAround, ArrowDown, ArrowDownToLine, ArrowUp, ArrowUpToLine, Copy,
    Group, Lock, LockOpen, Pipette, Trash2, Ungroup,
} from "lucide-react";
import { Slider } from "@/components/ui/slider";
import type { DrawEditor } from "@/lib/draw/editor";
import { isLinear, isShape, type DrawStyle } from "@/lib/draw/elements";
import { INK, type Theme } from "@/lib/draw/render";
import { cn } from "@/lib/utils";
import { CanvasButton, PANEL } from "@/components/tool-kit/canvas-button";
import { useDrawState } from "./use-draw-state";
import { useText } from "@/components/layout/page-text";

const STROKES = [["ink", "Black or white"], ["#e03131", "Red"], ["#2f9e44", "Green"], ["#1971c2", "Blue"], ["#f08c00", "Orange"], ["#9c36b5", "Purple"]] as const;
const FILLS = [["none", "No fill"], ["#ffc9c9", "Light red"], ["#b2f2bb", "Light green"], ["#a5d8ff", "Light blue"], ["#ffec99", "Light yellow"], ["#eebefa", "Light purple"]] as const;

function Section({ title, className, first, children }: { title: string; className?: string; first?: boolean; children: ReactNode }) {
    const tx = useText();
    return (
        <div role="group" aria-label={tx(title)} className={cn("shrink-0 space-y-1.5", first && "order-first")}>
            <p className="text-xs font-medium text-muted-foreground">{tx(title)}</p>
            <div className={cn("flex flex-wrap items-center gap-1", className)}>{children}</div>
        </div>
    );
}

function Choice({ active, label, onClick, children }: { active: boolean; label: string; onClick: () => void; children: ReactNode }) {
    const tx = useText();
    return (
        <button
            type="button"
            aria-label={tx(label)}
            title={tx(label)}
            aria-pressed={active}
            onClick={onClick}
            className={cn(
                "flex h-8 min-w-8 items-center justify-center rounded-md border px-1.5 text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                active ? "border-primary bg-primary/10 text-foreground" : "bg-background text-muted-foreground hover:bg-muted",
            )}
        >
            {children}
        </button>
    );
}

function Colours({ value, options, custom, theme, onPick }: {
    value: string;
    options: readonly (readonly [string, string])[];
    custom: string;
    theme: Theme;
    onPick: (colour: string) => void;
}) {
    const tx = useText();
    const known = options.some(([colour]) => colour === value);
    return (
        <>
            {options.map(([colour, name]) => (
                <button
                    key={colour}
                    type="button"
                    aria-label={name}
                    title={name}
                    aria-pressed={value === colour}
                    onClick={() => onPick(colour)}
                    className={cn(
                        "size-6.5 rounded-md border outline-none ring-offset-1 ring-offset-card focus-visible:ring-2 focus-visible:ring-ring",
                        value === colour && "ring-2 ring-primary",
                        colour === "none" && "bg-[linear-gradient(135deg,transparent_46%,#e03131_46%,#e03131_54%,transparent_54%)]",
                    )}
                    style={colour === "none" ? undefined : { backgroundColor: colour === "ink" ? INK[theme] : colour }}
                />
            ))}
            <label
                title={tx("Choose any colour")}
                className={cn("relative flex size-6.5 cursor-pointer items-center justify-center rounded-md border focus-within:ring-2 focus-within:ring-ring", !known && "ring-2 ring-primary")}
                style={known ? undefined : { backgroundColor: value }}
            >
                <Pipette className="size-3.5 text-muted-foreground" />
                <input
                    type="color"
                    aria-label={tx("Choose any colour")}
                    value={/^#[0-9a-f]{6}$/i.test(value) ? value : custom}
                    onChange={(e) => onPick(e.target.value)}
                    className="absolute inset-0 cursor-pointer opacity-0"
                />
            </label>
        </>
    );
}

const Stroke = ({ width = 2, dash }: { width?: number; dash?: string }) => (
    <svg viewBox="0 0 24 12" className="h-3 w-6" aria-hidden>
        <path d="M2 6H22" stroke="currentColor" strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" />
    </svg>
);
const Path = ({ d, end }: { d: string; end?: ReactNode }) => (
    <svg viewBox="0 0 24 16" className="h-4 w-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={d} />
        {end}
    </svg>
);
const HEADS: Record<DrawStyle["endHead"], [string, ReactNode]> = {
    none: ["None", <Path key="n" d="M3 8H21" />],
    arrow: ["Arrow", <Path key="a" d="M3 8H21M15 3L21 8L15 13" />],
    triangle: ["Filled arrow", <Path key="t" d="M3 8H14" end={<path d="M14 3L21 8L14 13Z" fill="currentColor" />} />],
    dot: ["Dot", <Path key="d" d="M3 8H15" end={<circle cx="18" cy="8" r="3" fill="currentColor" />} />],
};

/** Whether there is anything to style: something selected, or a drawing tool in hand. */
export function useHasStyle(editor: DrawEditor) {
    const { selected, tool } = useDrawState(editor);
    return selected.length > 0 || !["select", "lasso", "hand", "eraser"].includes(tool);
}

export function StylePanel({ editor, theme, className }: { editor: DrawEditor; theme: Theme; className?: string }) {
    const tx = useText();
    const { tool, selected } = useDrawState(editor);
    const chosen = editor.selection();
    const style = editor.activeStyle();
    const some = (test: (type: string) => boolean) => (chosen.length ? chosen.some((el) => test(el.type)) : test(tool));
    const shapes = some((type) => ["rectangle", "diamond", "ellipse"].includes(type));
    const linear = chosen.length ? chosen.some(isLinear) : tool === "arrow" || tool === "line";
    const inked = shapes || linear || some((type) => type === "pen");
    const text = chosen.length ? chosen.some((el) => el.type === "text" || (isShape(el) && el.text)) : tool === "text";
    const set = (patch: Partial<DrawStyle>) => editor.setStyle(patch);
    const locked = chosen.length > 0 && chosen.every((el) => el.locked);

    return (
        <aside aria-label={tx("Style")} className={cn(PANEL, "flex w-60 flex-col gap-3.5 overflow-y-auto p-3 custom-scrollbar", className)}>
            {inked || text ? (
                <Section title={text && !inked ? tx("Text colour") : tx("Colour")}>
                    <Colours value={style.stroke} options={STROKES} custom="#1971c2" theme={theme} onPick={(stroke) => set({ stroke })} />
                </Section>
            ) : null}
            {shapes ? (
                <Section title={tx("Fill")}>
                    <Colours value={style.fill} options={FILLS} custom="#a5d8ff" theme={theme} onPick={(fill) => set({ fill })} />
                    {style.fill !== "none" ? (
                        <div className="mt-1 flex w-full gap-1">
                            <Choice label={tx("Solid fill")} active={style.fillStyle === "solid"} onClick={() => set({ fillStyle: "solid" })}>{tx("Solid")}</Choice>
                            <Choice label={tx("Striped fill")} active={style.fillStyle === "hachure"} onClick={() => set({ fillStyle: "hachure" })}>{tx("Stripes")}</Choice>
                        </div>
                    ) : null}
                </Section>
            ) : null}
            {inked ? (
                <Section title={tx("Line")}>
                    {([[1, "Thin"], [2, "Medium"], [4, "Thick"], [8, "Extra thick"]] as const).map(([width, name]) => (
                        <Choice key={width} label={name} active={style.strokeWidth === width} onClick={() => set({ strokeWidth: width })}>
                            <Stroke width={width * 0.9} />
                        </Choice>
                    ))}
                    <span className="basis-full" />
                    {([["solid", "Solid line"], ["dashed", "Dashed line", "4 4"], ["dotted", "Dotted line", "0.1 4"]] as const).map(([kind, name, dash]) => (
                        <Choice key={kind} label={name} active={style.strokeStyle === kind} onClick={() => set({ strokeStyle: kind })}>
                            <Stroke dash={dash} />
                        </Choice>
                    ))}
                </Section>
            ) : null}
            {shapes || linear ? (
                <Section title={tx("Look")}>
                    {([[0, "Clean"], [1, "Sketch"], [2.5, "Rough"]] as const).map(([roughness, name]) => (
                        <Choice key={name} label={name} active={style.roughness === roughness} onClick={() => set({ roughness })}>{name}</Choice>
                    ))}
                    {some((type) => type === "rectangle") ? (
                        <Choice label={tx("Rounded corners")} active={style.rounded} onClick={() => set({ rounded: !style.rounded })}>
                            <Path d="M6 14V8Q6 3 11 3H18" />
                        </Choice>
                    ) : null}
                </Section>
            ) : null}
            {linear ? (
                <>
                    <Section title={tx("Path")}>
                        <Choice label={tx("Straight")} active={style.route === "straight"} onClick={() => set({ route: "straight" })}><Path d="M3 14L21 2" /></Choice>
                        <Choice label={tx("Curved")} active={style.route === "curved"} onClick={() => set({ route: "curved" })}><Path d="M3 14C12 14 12 2 21 2" /></Choice>
                        <Choice label={tx("Right angles")} active={style.route === "elbow"} onClick={() => set({ route: "elbow" })}><Path d="M3 14H12V2H21" /></Choice>
                    </Section>
                    {(["startHead", "endHead"] as const).map((end) => (
                        <Section key={end} title={end === "startHead" ? tx("Start") : tx("End")}>
                            {(Object.keys(HEADS) as DrawStyle["endHead"][]).map((head) => (
                                <Choice key={head} label={tx(HEADS[head][0])} active={style[end] === head} onClick={() => set({ [end]: head })}>
                                    <span className={end === "startHead" ? "-scale-x-100" : undefined}>{tx(HEADS[head][1])}</span>
                                </Choice>
                            ))}
                        </Section>
                    ))}
                </>
            ) : null}
            {text ? (
                <Section title={tx("Text")}>
                    {([[14, "S", "Small"], [20, "M", "Medium"], [28, "L", "Large"], [44, "XL", "Extra large"]] as const).map(([fontSize, short, name]) => (
                        <Choice key={short} label={tx("{0} text", name)} active={Math.round(style.fontSize) === fontSize} onClick={() => set({ fontSize })}>{short}</Choice>
                    ))}
                    <span className="basis-full" />
                    {([["left", "Align left", AlignLeft], ["center", "Align centre", AlignCenter], ["right", "Align right", AlignRight]] as const).map(([align, name, Icon]) => (
                        <Choice key={align} label={name} active={style.align === align} onClick={() => set({ align })}><Icon className="size-4" /></Choice>
                    ))}
                    <span className="basis-full" />
                    {([["hand", "Handwriting"], ["sans", "Normal"], ["mono", "Code"]] as const).map(([font, name]) => (
                        <Choice key={font} label={tx("{0} font", name)} active={style.font === font} onClick={() => set({ font })}>{name}</Choice>
                    ))}
                </Section>
            ) : null}
            <Section title={tx("Opacity {0}%", Math.round(style.opacity))}>
                <Slider aria-label={tx("Opacity")} min={10} max={100} step={5} value={[style.opacity]} onValueChange={([opacity]) => set({ opacity })} className="py-1.5" />
            </Section>
            {selected.length ? (
                <Section title={selected.length > 1 ? tx("{0} selected", selected.length) : tx("Arrange")} className="gap-0.5" first={selected.length > 1}>
                    {selected.length > 1 ? (
                        <>
                            <CanvasButton className="size-7" label={tx("Align left edges")} onClick={() => editor.align("left")}><AlignStartVertical className="size-4" /></CanvasButton>
                            <CanvasButton className="size-7" label={tx("Align centres")} onClick={() => editor.align("center")}><AlignCenterVertical className="size-4" /></CanvasButton>
                            <CanvasButton className="size-7" label={tx("Align right edges")} onClick={() => editor.align("right")}><AlignEndVertical className="size-4" /></CanvasButton>
                            <CanvasButton className="size-7" label={tx("Align tops")} onClick={() => editor.align("top")}><AlignStartHorizontal className="size-4" /></CanvasButton>
                            <CanvasButton className="size-7" label={tx("Align middles")} onClick={() => editor.align("middle")}><AlignCenterHorizontal className="size-4" /></CanvasButton>
                            <CanvasButton className="size-7" label={tx("Align bottoms")} onClick={() => editor.align("bottom")}><AlignEndHorizontal className="size-4" /></CanvasButton>
                            {selected.length > 2 ? (
                                <>
                                    <CanvasButton className="size-7" label={tx("Space out across")} onClick={() => editor.distribute("x")}><AlignHorizontalSpaceAround className="size-4" /></CanvasButton>
                                    <CanvasButton className="size-7" label={tx("Space out down")} onClick={() => editor.distribute("y")}><AlignVerticalSpaceAround className="size-4" /></CanvasButton>
                                </>
                            ) : null}
                            <CanvasButton className="size-7" label={tx("Group")} shortcut="Ctrl G" onClick={editor.group}><Group className="size-4" /></CanvasButton>
                        </>
                    ) : null}
                    {chosen.some((el) => el.group) ? (
                        <CanvasButton className="size-7" label={tx("Ungroup")} shortcut="Ctrl Shift G" onClick={editor.ungroup}><Ungroup className="size-4" /></CanvasButton>
                    ) : null}
                    <CanvasButton className="size-7" label={tx("Send to back")} shortcut="Shift [" onClick={() => editor.arrange("back")}><ArrowDownToLine className="size-4" /></CanvasButton>
                    <CanvasButton className="size-7" label={tx("Send backward")} shortcut="[" onClick={() => editor.arrange("backward")}><ArrowDown className="size-4" /></CanvasButton>
                    <CanvasButton className="size-7" label={tx("Bring forward")} shortcut="]" onClick={() => editor.arrange("forward")}><ArrowUp className="size-4" /></CanvasButton>
                    <CanvasButton className="size-7" label={tx("Bring to front")} shortcut="Shift ]" onClick={() => editor.arrange("front")}><ArrowUpToLine className="size-4" /></CanvasButton>
                    <CanvasButton className="size-7" label={locked ? tx("Unlock") : tx("Lock")} active={locked} onClick={editor.toggleLock}>
                        {locked ? <Lock className="size-4" /> : <LockOpen className="size-4" />}
                    </CanvasButton>
                    <CanvasButton className="size-7" label={tx("Duplicate")} shortcut="Ctrl D" onClick={editor.duplicate}><Copy className="size-4" /></CanvasButton>
                    <CanvasButton className="size-7 text-destructive hover:text-destructive" label={tx("Delete")} shortcut="Delete" disabled={locked} onClick={() => editor.remove()}>
                        <Trash2 className="size-4" />
                    </CanvasButton>
                </Section>
            ) : null}
        </aside>
    );
}
