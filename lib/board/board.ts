/** What a board (circuit, logic or network) is made of: placed parts and the wires between their terminals. */
export interface BoardPart {
    id: string;
    x: number;
    y: number;
}

export interface BoardWire {
    id: string;
    /** Terminal references, "<partId>:<terminal>". */
    from: string;
    to: string;
}

export interface BoardDocument<P extends BoardPart, W extends BoardWire = BoardWire> {
    parts: P[];
    wires: W[];
}

export const partOf = (terminal: string) => terminal.slice(0, terminal.indexOf(":"));

/** First free id for a prefix: r1, r2… */
export function nextFreeId(prefix: string, used: Iterable<string>): string {
    const taken = new Set(used);
    let n = 1;
    while (taken.has(`${prefix}${n}`)) n++;
    return `${prefix}${n}`;
}

/** Some of a board: the chosen parts and only the wires that run between them. */
export function copyParts<P extends BoardPart, W extends BoardWire>(doc: BoardDocument<P, W>, ids: ReadonlySet<string>): BoardDocument<P, W> {
    return {
        parts: doc.parts.filter((part) => ids.has(part.id)),
        wires: doc.wires.filter((wire) => ids.has(partOf(wire.from)) && ids.has(partOf(wire.to))),
    };
}

/** Adds a copy under new ids, moved by `by`. Returns the new board and the ids of the added parts. */
export function pasteParts<P extends BoardPart, W extends BoardWire>(
    doc: BoardDocument<P, W>,
    copied: BoardDocument<P, W>,
    by: { x: number; y: number },
): { doc: BoardDocument<P, W>; added: string[] } {
    const used = new Set(doc.parts.map((part) => part.id));
    const wireIds = new Set(doc.wires.map((wire) => wire.id));
    const renamed = new Map<string, string>();
    const parts = copied.parts.map((part) => {
        const id = nextFreeId(part.id.replace(/\d+$/, "") || "part", used);
        used.add(id);
        renamed.set(part.id, id);
        return { ...part, id, x: part.x + by.x, y: part.y + by.y };
    });
    const move = (terminal: string) => `${renamed.get(partOf(terminal))}${terminal.slice(terminal.indexOf(":"))}`;
    const wires = copied.wires.map((wire) => {
        const id = nextFreeId("w", wireIds);
        wireIds.add(id);
        return { ...wire, id, from: move(wire.from), to: move(wire.to) };
    });
    return { doc: { parts: [...doc.parts, ...parts], wires: [...doc.wires, ...wires] }, added: parts.map((part) => part.id) };
}

/** The same text for the same board, whatever order its fields were set in. */
export function boardKey(doc: unknown): string {
    return JSON.stringify(doc, (_, value: unknown) =>
        value && typeof value === "object" && !Array.isArray(value)
            ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)))
            : value,
    );
}
