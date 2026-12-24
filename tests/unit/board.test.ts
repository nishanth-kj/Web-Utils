import { describe, expect, it } from "vitest";
import { boardKey, copyParts, nextFreeId, pasteParts } from "@/lib/board/board";
import { record, redo, startHistory, undo } from "@/lib/board/history";

const doc = {
    parts: [{ id: "r1", x: 0, y: 0 }, { id: "r2", x: 100, y: 0 }, { id: "bat1", x: 0, y: 100 }],
    wires: [{ id: "w1", from: "r1:b", to: "r2:a" }, { id: "w2", from: "bat1:a", to: "r1:a" }],
};

describe("copy and paste", () => {
    it("copies only the wires between the chosen parts", () => {
        expect(copyParts(doc, new Set(["r1", "r2"]))).toEqual({ parts: doc.parts.slice(0, 2), wires: [doc.wires[0]] });
    });

    it("pastes under new ids, with the wires joined to the copies", () => {
        const { doc: next, added } = pasteParts(doc, copyParts(doc, new Set(["r1", "r2"])), { x: 40, y: 40 });
        expect(added).toEqual(["r3", "r4"]);
        expect(next.parts.slice(3)).toEqual([{ id: "r3", x: 40, y: 40 }, { id: "r4", x: 140, y: 40 }]);
        expect(next.wires.at(-1)).toEqual({ id: "w3", from: "r3:b", to: "r4:a" });
        expect(next.parts.slice(0, 3)).toEqual(doc.parts);
    });

    it("fills the first free number", () => {
        expect(nextFreeId("r", ["r1", "r3"])).toBe("r2");
    });
});

describe("history", () => {
    it("undoes, redoes, and drops the redo steps after a new change", () => {
        const two = record(record(startHistory("a"), "b"), "c");
        const back = undo(undo(two));
        expect(back.present).toBe("a");
        expect(redo(back).present).toBe("b");
        expect(redo(record(back, "d")).present).toBe("d");
        expect(undo(record(back, "d")).present).toBe("a");
    });

    it("ignores a change that changes nothing, and steps past either end", () => {
        const start = startHistory("a");
        expect(record(start, "a")).toBe(start);
        expect(undo(start)).toBe(start);
        expect(redo(start)).toBe(start);
    });

    it("sees the same board whatever order its fields are in", () => {
        expect(boardKey({ a: 1, b: { c: 2, d: 3 } })).toBe(boardKey({ b: { d: 3, c: 2 }, a: 1 }));
    });
});
