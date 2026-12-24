import { describe, expect, it } from "vitest";
import { checkBoard, measuredParts } from "@/lib/circuit/analog/check";
import { ANALOG_EXAMPLES, parseCircuitDocument, type CircuitDocument } from "@/lib/circuit/analog/document";
import type { AnalogPart, Wire } from "@/lib/circuit/analog/parts";
import { initialSimState, solveCircuit, timeStep, type SolveResult } from "@/lib/circuit/analog/solver";

const example = (id: string): CircuitDocument => structuredClone(ANALOG_EXAMPLES.find((item) => item.id === id)!.circuit);
const wire = (id: string, from: string, to: string): Wire => ({ id, from, to });
const solve = (doc: { parts: AnalogPart[]; wires: Wire[] }) => solveCircuit(doc.parts, doc.wires, initialSimState(), 1e-3);

function run(doc: CircuitDocument, seconds: number, each: (result: SolveResult, time: number) => void) {
    const dt = timeStep(doc.parts);
    let state = initialSimState();
    for (let time = dt; time <= seconds; time += dt) {
        const result = solveCircuit(doc.parts, doc.wires, state, dt, time);
        state = result.state;
        each(result, time);
    }
}

describe("wire joints", () => {
    it("share current between branches by Kirchhoff's law", () => {
        const doc = {
            parts: [
                { id: "bat1", kind: "battery", value: 12 },
                { id: "j1", kind: "junction", value: 0 },
                { id: "j2", kind: "junction", value: 0 },
                { id: "r1", kind: "resistor", value: 1000 },
                { id: "r2", kind: "resistor", value: 3000 },
            ] as AnalogPart[],
            wires: [
                wire("in", "bat1:a", "j1:a"), wire("a", "j1:a", "r1:a"), wire("b", "j1:a", "r2:a"),
                wire("c", "r1:b", "j2:a"), wire("d", "r2:b", "j2:a"), wire("out", "j2:a", "bat1:b"),
            ],
        };
        const { wireCurrents } = solve(doc);
        expect(wireCurrents.a).toBeCloseTo(0.012, 5);
        expect(wireCurrents.b).toBeCloseTo(0.004, 5);
        expect(wireCurrents.in).toBeCloseTo(0.016, 5);
        expect(wireCurrents.out).toBeCloseTo(0.016, 5);
    });
});

describe("board examples", () => {
    it.each(ANALOG_EXAMPLES)("$label is a valid, fully wired board", ({ circuit }) => {
        expect(parseCircuitDocument(circuit).wires).toHaveLength(circuit.wires.length);
        const problems = checkBoard(circuit.parts, circuit.wires, solve(circuit));
        expect(problems.filter((problem) => problem.kind !== "no-current")).toEqual([]);
    });

    it("balances the Wheatstone bridge, and moves when a resistor changes", () => {
        const doc = example("wheatstone");
        expect(solve(doc).readings.vm1.voltage).toBeCloseTo(0, 3);
        doc.parts.find((part) => part.id === "r4")!.value = 3000;
        // 10 V × (2/3 − 3/5)
        expect(solve(doc).readings.vm1.voltage).toBeCloseTo(0.6667, 3);
    });

    it("rectifies and smooths AC into DC, two diode drops below the peak", () => {
        let low = Infinity;
        let high = -Infinity;
        run(example("bridge-rectifier"), 1, ({ readings }, time) => {
            if (time < 0.5) return;
            low = Math.min(low, readings.r1.voltage);
            high = Math.max(high, readings.r1.voltage);
        });
        expect(high).toBeGreaterThan(8.3);
        expect(high).toBeLessThan(8.7);
        expect(low).toBeGreaterThan(7.6);
    }, 20_000);

    it("keeps the blinker's LEDs taking turns", () => {
        const order: string[] = [];
        run(example("blinker"), 1.5, ({ readings }) => {
            const [one, two] = [readings.led1.current > 0.005, readings.led2.current > 0.005];
            if (one === two) return;
            const lit = one ? "led1" : "led2";
            if (order.at(-1) !== lit) order.push(lit);
        });
        expect(order.length).toBeGreaterThanOrEqual(4);
    }, 20_000);
});

describe("timeStep", () => {
    const lamp = (frequency: number): CircuitDocument => {
        const doc = example("ac-lamp");
        doc.parts[0].frequency = frequency;
        return doc;
    };

    it("follows a fast AC source instead of sampling it at the same point every cycle", () => {
        let peak = 0;
        run(lamp(1000), 0.003, ({ readings }) => (peak = Math.max(peak, readings.lamp1.voltage)));
        expect(peak).toBeCloseTo(9, 1);
    });

    it("stays at 1 ms for slow circuits", () => {
        expect(timeStep(lamp(1).parts)).toBe(1e-3);
        expect(timeStep([])).toBe(1e-3);
    });
});

describe("checkBoard", () => {
    const problems = (parts: AnalogPart[], wires: Wire[]) => checkBoard(parts, wires, solve({ parts, wires }));
    const battery: AnalogPart = { id: "bat1", kind: "battery", value: 9 };
    const lamp: AnalogPart = { id: "lamp1", kind: "bulb", value: 100 };

    it("says nothing about an empty board or a working one", () => {
        expect(problems([], [])).toEqual([]);
        expect(problems([battery, lamp], [wire("a", "bat1:a", "lamp1:a"), wire("b", "lamp1:b", "bat1:b")])).toEqual([]);
    });

    it("finds missing sources, loose ends and parts left out", () => {
        expect(problems([lamp], [])).toEqual([{ kind: "no-source" }, { kind: "unconnected", part: "lamp1" }]);
        expect(problems([battery, lamp], [wire("a", "bat1:a", "lamp1:a")])).toEqual([
            { kind: "loose", part: "bat1", terminals: 1 },
            { kind: "loose", part: "lamp1", terminals: 1 },
        ]);
    });

    it("points at a battery stopped by a backwards diode", () => {
        const diode: AnalogPart = { id: "d1", kind: "diode", value: 0 };
        const wires = [wire("a", "bat1:a", "d1:b"), wire("b", "d1:a", "lamp1:a"), wire("c", "lamp1:b", "bat1:b")];
        expect(problems([battery, diode, lamp], wires)).toEqual([{ kind: "no-current", part: "bat1" }]);
    });

    it("lists parts in reading order without joints and ground", () => {
        const parts = ["r10", "r2", "j1"].map((id): AnalogPart => ({ id, kind: id === "j1" ? "junction" : "resistor", value: 1 }));
        expect(measuredParts(parts).map((part) => part.id)).toEqual(["r2", "r10"]);
    });
});
