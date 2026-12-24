"use client";

import { AlertTriangle, CheckCircle2, Copy } from "lucide-react";
import { toast } from "sonner";
import { useText, type Tx } from "@/components/layout/page-text";
import { Button } from "@/components/ui/button";
import { measuredParts, type BoardProblem } from "@/lib/circuit/analog/check";
import { PART_DEFS, type AnalogPart } from "@/lib/circuit/analog/parts";
import type { SolveResult } from "@/lib/circuit/analog/solver";
import { formatSI } from "@/lib/circuit/units";

function problemText(tx: Tx, problem: BoardProblem) {
    if (problem.kind === "no-source") return tx("There is no battery or AC source, so nothing can flow.");
    const part = problem.part.toUpperCase();
    if (problem.kind === "unconnected") return tx("{0} is not wired to anything.", part);
    if (problem.kind === "loose") return tx("{0} has an end with no wire.", part);
    return tx("{0} delivers no current: look for an open switch or a diode the wrong way round.", part);
}

/** The solved board: what is wired wrong, then every part's voltage, current and power. */
export function ResultsPanel({ parts, result, problems, onSelect }: { parts: AnalogPart[]; result: SolveResult; problems: BoardProblem[]; onSelect: (id: string) => void }) {
    const tx = useText();
    const rows = measuredParts(parts).map((part) => {
        const reading = result.readings[part.id];
        return {
            id: part.id,
            name: tx(PART_DEFS[part.kind].label),
            values: [formatSI(reading?.voltage ?? 0, "V"), formatSI(reading?.current ?? 0, "A"), formatSI(Math.abs(reading?.power ?? 0), "W")],
        };
    });

    const copy = async () => {
        const table = [["Part", "Voltage", "Current", "Power"].map((title) => tx(title)), ...rows.map((row) => [row.id.toUpperCase(), ...row.values])];
        try {
            await navigator.clipboard.writeText(table.map((row) => row.join("\t")).join("\n"));
            toast.success(tx("Results copied"));
        } catch {
            toast.error(tx("Copying was blocked by the browser"));
        }
    };

    return (
        <div className="space-y-3 p-3">
            <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold">{tx("Results")}</h2>
                <Button variant="ghost" size="icon" className="size-7" onClick={() => void copy()} disabled={!rows.length} aria-label={tx("Copy results")} title={tx("Copy results")}><Copy className="size-3.5" /></Button>
            </div>
            {problems.length ? (
                <ul className="space-y-1">
                    {problems.map((problem) => (
                        <li key={`${problem.kind}${"part" in problem ? problem.part : ""}`}>
                            <button
                                type="button"
                                disabled={!("part" in problem)}
                                onClick={() => "part" in problem && onSelect(problem.part)}
                                className="flex w-full gap-1.5 rounded-md px-1 py-1 text-left text-[11px] leading-snug text-amber-700 enabled:hover:bg-accent dark:text-amber-400"
                            >
                                <AlertTriangle className="mt-px size-3.5 shrink-0" />
                                {problemText(tx, problem)}
                            </button>
                        </li>
                    ))}
                </ul>
            ) : rows.length ? (
                <p className="flex gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400"><CheckCircle2 className="size-3.5 shrink-0" />{tx("Every part is wired.")}</p>
            ) : null}
            {rows.length ? (
                <table className="w-full text-[11px] tabular-nums">
                    <thead className="text-muted-foreground">
                        <tr>{["Part", "Voltage", "Current", "Power"].map((title, i) => <th key={title} scope="col" className={i ? "py-1 text-right font-medium" : "py-1 text-left font-medium"}>{tx(title)}</th>)}</tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => (
                            <tr key={row.id} className="border-t">
                                <th scope="row" className="py-1 text-left font-semibold"><button type="button" title={row.name} className="hover:underline" onClick={() => onSelect(row.id)}>{row.id.toUpperCase()}</button></th>
                                {row.values.map((value, i) => <td key={i} className="py-1 pl-1 text-right">{value}</td>)}
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : (
                <p className="text-xs text-muted-foreground">{tx("Add parts to see their voltage, current and power.")}</p>
            )}
        </div>
    );
}
