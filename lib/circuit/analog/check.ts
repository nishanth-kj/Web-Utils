import { PART_DEFS, type AnalogPart, type Wire } from "./parts";
import type { SolveResult } from "./solver";

export type BoardProblem =
    | { kind: "no-source" }
    | { kind: "loose"; part: string; terminals: number }
    | { kind: "unconnected"; part: string }
    | { kind: "no-current"; part: string };

const SOURCES = ["battery", "ac"];
/** Fine with no wires on some terminals: a joint or ground is only a point, a scope may use one channel. */
const MAY_BE_OPEN = ["junction", "ground", "oscilloscope", "potentiometer"];

/** Wiring mistakes a person would look for on a real bench. */
export function checkBoard(parts: AnalogPart[], wires: Wire[], result: SolveResult): BoardProblem[] {
    if (!parts.length) return [];
    const wired = new Set(wires.flatMap((wire) => [wire.from, wire.to]));
    const problems: BoardProblem[] = [];
    if (!parts.some((part) => SOURCES.includes(part.kind))) problems.push({ kind: "no-source" });
    for (const part of parts) {
        const { terminals } = PART_DEFS[part.kind];
        const open = terminals.filter((terminal) => !wired.has(`${part.id}:${terminal}`)).length;
        if (open === terminals.length) problems.push({ kind: "unconnected", part: part.id });
        else if (open && !MAY_BE_OPEN.includes(part.kind)) problems.push({ kind: "loose", part: part.id, terminals: open });
    }
    // Everything is wired, yet a battery delivers nothing: a switch is open or a diode is backwards.
    if (!problems.length) {
        for (const part of parts) {
            if (part.kind === "battery" && part.value > 0 && Math.abs(result.readings[part.id]?.current ?? 0) < 1e-9) problems.push({ kind: "no-current", part: part.id });
        }
    }
    return problems;
}

/** Parts with a reading worth listing, in the order R1, R2, R10. */
export function measuredParts<P extends AnalogPart>(parts: P[]): P[] {
    return parts
        .filter((part) => part.kind !== "junction" && part.kind !== "ground" && part.kind !== "oscilloscope")
        .sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));
}
