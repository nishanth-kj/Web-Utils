"use client";

import React, { useState } from "react";
import { RotateCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
    AC_DEFAULT_FREQUENCY,
    AC_MAX_FREQUENCY,
    AC_MIN_FREQUENCY,
    LED_COLORS,
    LED_MAX_CURRENT,
    PART_DEFS,
    type LedColor,
} from "@/lib/circuit/analog/parts";
import { DEFAULT_TIME_PER_DIV, TIME_PER_DIV_OPTIONS, VOLTS_PER_DIV_OPTIONS } from "@/lib/circuit/analog/scope";
import type { PartReading } from "@/lib/circuit/analog/solver";
import { formatSI, parseSI } from "@/lib/circuit/units";
import type { PartNodeData } from "./runtime";
import { useText } from "@/components/layout/page-text";

interface PropertiesPanelProps {
    part?: { id: string; data: PartNodeData; reading?: PartReading };
    wire?: { id: string; current: number };
    onUpdate: (patch: Partial<PartNodeData>) => void;
    onRotate: () => void;
    onDelete: () => void;
    onReplaceFuse: (id: string) => void;
}

const VALUE_LABELS: Partial<Record<PartNodeData["kind"], string>> = {
    battery: "Voltage",
    capacitor: "Capacitance",
    zener: "Breakdown voltage",
    ac: "Peak voltage",
    inductor: "Inductance",
    fuse: "Rating",
};

export function PropertiesPanel({ part, wire, onUpdate, onRotate, onDelete, onReplaceFuse }: PropertiesPanelProps) {
    const tx = useText();
    if (wire && !part) {
        return (
            <div className="space-y-3 p-4">
                <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{tx("Wire")}</h2>
                <Readout label={tx("Current")} value={formatSI(Math.abs(wire.current), "A")} />
                <Button variant="outline" size="sm" className="w-full gap-1.5" onClick={onDelete}>
                    <Trash2 className="size-3.5" />{" "}{tx("Delete wire")}
                </Button>
            </div>
        );
    }

    if (!part) {
        return (
            <div className="space-y-3 p-4 text-xs leading-relaxed text-muted-foreground">
                <h2 className="text-xs font-bold uppercase tracking-widest">{tx("How to use")}</h2>
                <ul className="list-disc space-y-1.5 pl-4">
                    <li>{tx("Add parts from the palette, then drag between the dots on their ends to connect wires.")}</li>
                    <li>{tx("Select a part to change its value, rotate it, or delete it. Values accept 4.7k, 100µ, 2.2M.")}</li>
                    <li>{tx("Click a switch to flip it.")}</li>
                    <li>{tx("Run, Pause and Stop control the simulation: pause freezes the readings, stop switches everything off.")}</li>
                    <li>{tx("Moving dashes show current and its direction; faster means more current.")}</li>
                    <li>{tx("Press Delete or Backspace to remove the selection.")}</li>
                </ul>
            </div>
        );
    }

    const def = PART_DEFS[part.data.kind];
    const reading = part.reading;
    const isBattery = part.data.kind === "battery" || part.data.kind === "ac";

    return (
        <div className="space-y-4 p-4">
            <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{tx(def.label)}</h2>
                <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="size-7" onClick={onRotate} aria-label={tx("Rotate part")} title={tx("Rotate (R)")}>
                        <RotateCw className="size-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="size-7 text-destructive" onClick={onDelete} aria-label={tx("Delete part")} title={tx("Delete")}>
                        <Trash2 className="size-3.5" />
                    </Button>
                </div>
            </div>

            {(part.data.kind === "npn" || part.data.kind === "pnp") && (
                <ValueEditor
                    key={`${part.id}:${part.data.value}`}
                    label={tx("Current gain (β / hFE)")}
                    value={part.data.value}
                    unit=""
                    min={def.min}
                    max={def.max}
                    onCommit={(value) => onUpdate({ value: Math.round(value) })}
                />
            )}

            {def.unit && (
                <ValueEditor
                    key={`${part.id}:${part.data.value}`}
                    label={tx(VALUE_LABELS[part.data.kind]) ?? tx("Resistance")}
                    value={part.data.value}
                    unit={def.unit}
                    min={def.min}
                    max={def.max}
                    onCommit={(value) => onUpdate({ value })}
                />
            )}

            {part.data.kind === "led" && (
                <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-muted-foreground" htmlFor="led-color">{tx("Colour")}</label>
                    <Select value={part.data.color ?? "red"} onValueChange={(color) => onUpdate({ color: color as LedColor })}>
                        <SelectTrigger id="led-color" className="h-8 text-xs">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {(Object.keys(LED_COLORS) as LedColor[]).map((color) => (
                                <SelectItem key={color} value={color} className="text-xs capitalize">
                                    {color} ({LED_COLORS[color].forwardVoltage} V)
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <p className="text-[11px] text-muted-foreground">{tx("Max")}{" "}{formatSI(LED_MAX_CURRENT, "A")}{tx(". Connect the anode (left) toward +.")}</p>
                </div>
            )}

            {part.data.kind === "ac" && (
                <ValueEditor
                    key={`${part.id}:f:${part.data.frequency}`}
                    id="ac-frequency"
                    label={tx("Frequency")}
                    value={part.data.frequency ?? AC_DEFAULT_FREQUENCY}
                    unit="Hz"
                    min={AC_MIN_FREQUENCY}
                    max={AC_MAX_FREQUENCY}
                    onCommit={(frequency) => onUpdate({ frequency })}
                />
            )}

            {part.data.kind === "oscilloscope" && (
                <div className="space-y-3">
                    <div className="space-y-1.5">
                        <label className="text-[11px] font-semibold text-muted-foreground" htmlFor="scope-time">{tx("Time / division")}</label>
                        <Select value={String(part.data.timePerDiv ?? DEFAULT_TIME_PER_DIV)} onValueChange={(value) => onUpdate({ timePerDiv: Number(value) })}>
                            <SelectTrigger id="scope-time" className="h-8 text-xs">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {TIME_PER_DIV_OPTIONS.map((option) => (
                                    <SelectItem key={option} value={String(option)} className="text-xs">
                                        {formatSI(option, "s")}{tx("/div")}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-[11px] font-semibold text-muted-foreground" htmlFor="scope-volts">{tx("Volts / division")}</label>
                        <Select
                            value={part.data.voltsPerDiv === undefined ? "auto" : String(part.data.voltsPerDiv)}
                            onValueChange={(value) => onUpdate({ voltsPerDiv: value === "auto" ? undefined : Number(value) })}
                        >
                            <SelectTrigger id="scope-volts" className="h-8 text-xs">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="auto" className="text-xs">{tx("Automatic")}</SelectItem>
                                {VOLTS_PER_DIV_OPTIONS.map((option) => (
                                    <SelectItem key={option} value={String(option)} className="text-xs">
                                        {formatSI(option, "V")}{tx("/div")}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                        {tx("Wire channel A (yellow) and B (cyan) to the points to measure; both read against ground (or the source's − terminal).")}
                    </p>
                </div>
            )}

            {part.data.kind === "potentiometer" && (
                <div className="space-y-2">
                    <div className="flex items-baseline justify-between">
                        <label className="text-[11px] font-semibold text-muted-foreground" id="pot-position">{tx("Wiper position")}</label>
                        <span className="font-mono text-xs tabular-nums">{Math.round((part.data.position ?? 0.5) * 100)}%</span>
                    </div>
                    <Slider
                        aria-labelledby="pot-position"
                        min={0}
                        max={100}
                        step={1}
                        value={[Math.round((part.data.position ?? 0.5) * 100)]}
                        onValueChange={([value]) => onUpdate({ position: value / 100 })}
                    />
                    <p className="text-[11px] text-muted-foreground">{tx("0% puts the wiper at end a, 100% at end b. Use it as a dimmer by wiring one end and the wiper.")}</p>
                </div>
            )}

            {part.data.kind === "fuse" && reading?.blown && (
                <div className="space-y-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">
                    <p>{tx("Blown: the current went over")}{" "}{formatSI(part.data.value, "A")}.</p>
                    <Button variant="outline" size="sm" className="w-full" onClick={() => onReplaceFuse(part.id)}>
                        {tx("Replace fuse")}
                    </Button>
                </div>
            )}

            {part.data.kind === "button" && (
                <p className="text-[11px] text-muted-foreground">{tx("Press and hold the button on the canvas (or focus it and hold Space) to close it.")}</p>
            )}

            {part.data.kind === "switch" && (
                <Button variant="outline" size="sm" className="w-full" onClick={() => onUpdate({ closed: !part.data.closed })}>
                    {part.data.closed ? tx("Open switch") : tx("Close switch")}
                </Button>
            )}

            {reading && (part.data.kind === "npn" || part.data.kind === "pnp") && (
                <div className="space-y-1.5 rounded-lg border bg-muted/30 p-3">
                    <Readout label={tx("State")} value={reading.transistorState ?? "cutoff"} />
                    <Readout label={tx("Collector current")} value={formatSI(Math.abs(reading.current), "A")} />
                    <Readout label={tx("Base current")} value={formatSI(Math.abs(reading.baseCurrent ?? 0), "A")} />
                    <Readout label={tx("V(CE)")} value={formatSI(Math.abs(reading.voltage), "V")} />
                </div>
            )}

            {reading && part.data.kind !== "ground" && part.data.kind !== "oscilloscope" && part.data.kind !== "npn" && part.data.kind !== "pnp" && (
                <div className="space-y-1.5 rounded-lg border bg-muted/30 p-3">
                    <Readout label={isBattery ? tx("Terminal voltage") : tx("Voltage")} value={formatSI(Math.abs(reading.voltage), "V")} />
                    <Readout label={isBattery ? tx("Delivers") : tx("Current")} value={formatSI(Math.abs(reading.current), "A")} />
                    <Readout label={isBattery ? tx("Power out") : tx("Power")} value={formatSI(Math.abs(reading.power), "W")} />
                    {part.data.kind === "led" && <Readout label={tx("State")} value={reading.on ? "on" : "off"} />}
                </div>
            )}
        </div>
    );
}

function Readout({ label, value }: { label: string; value: string }) {
    const tx = useText();
    return (
        <div className="flex items-baseline justify-between gap-3 text-xs">
            <span className="text-muted-foreground">{tx(label)}</span>
            <span className="font-mono font-semibold tabular-nums">{value}</span>
        </div>
    );
}

function ValueEditor({
    id = "part-value",
    label,
    value,
    unit,
    min,
    max,
    onCommit,
}: {
    id?: string;
    label: string;
    value: number;
    unit: string;
    min?: number;
    max?: number;
    onCommit: (value: number) => void;
}) {
    const tx = useText();
    const [draft, setDraft] = useState(formatSI(value, unit, 4));
    const [error, setError] = useState<string | null>(null);

    const commit = () => {
        const parsed = parseSI(draft);
        if (parsed === null) {
            setError("Enter a number, optionally with a prefix such as k, m or µ.");
            return;
        }
        if ((min !== undefined && parsed < min) || (max !== undefined && parsed > max)) {
            setError(`Use a value between ${formatSI(min ?? 0, unit)} and ${formatSI(max ?? Infinity, unit)}.`);
            return;
        }
        setError(null);
        onCommit(parsed);
    };

    return (
        <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-muted-foreground" htmlFor={id}>{tx(label)}</label>
            <Input
                id={id}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onBlur={commit}
                onKeyDown={(event) => {
                    if (event.key === "Enter") commit();
                }}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
                className="h-8 font-mono text-xs"
            />
            {error && (
                <p id={`${id}-error`} className="text-[11px] text-destructive">
                    {tx(error)}
                </p>
            )}
        </div>
    );
}
