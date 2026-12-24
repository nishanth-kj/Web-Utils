import type { BoardDocument, BoardPart, BoardWire } from "@/lib/board/board";

export type DeviceKind = "pc" | "laptop" | "server" | "printer" | "switch" | "hub" | "ap" | "router";

export interface DeviceDef {
    label: string;
    /** Start of its id: pc1, sw1… */
    prefix: string;
    ports: string[];
    /** Has its own IP address and starts or answers traffic. */
    role: "host" | "switch" | "hub" | "router";
}

const ports = (name: string, count: number) => Array.from({ length: count }, (_, i) => `${name}${i}`);

export const DEVICES: Record<DeviceKind, DeviceDef> = {
    pc: { label: "PC", prefix: "pc", ports: ["eth0"], role: "host" },
    laptop: { label: "Laptop", prefix: "laptop", ports: ["eth0"], role: "host" },
    server: { label: "Server", prefix: "srv", ports: ["eth0"], role: "host" },
    printer: { label: "Printer", prefix: "prn", ports: ["eth0"], role: "host" },
    switch: { label: "Network switch", prefix: "sw", ports: ports("p", 24), role: "switch" },
    hub: { label: "Hub", prefix: "hub", ports: ports("p", 8), role: "hub" },
    ap: { label: "Wi-Fi access point", prefix: "ap", ports: ports("p", 24), role: "switch" },
    router: { label: "Router", prefix: "r", ports: ports("eth", 6), role: "router" },
};

export const DEVICE_GROUPS: { label: string; kinds: DeviceKind[] }[] = [
    { label: "End devices", kinds: ["pc", "laptop", "server", "printer"] },
    { label: "Network devices", kinds: ["switch", "router", "ap", "hub"] },
];

export interface Route {
    /** "10.0.2.0/24" */
    to: string;
    via: string;
}

export interface DhcpPool {
    /** First address handed out, and how many. */
    start: string;
    count: number;
    gateway: string;
    dns: string;
}

export interface NetDevice extends BoardPart {
    kind: DeviceKind;
    /** Shown under the device; its id when empty. */
    name?: string;
    off?: boolean;
    /** Address of each port that has one, as "192.168.1.10/24". */
    addresses: Record<string, string>;
    gateway?: string;
    dns?: string;
    routes?: Route[];
    dhcp?: DhcpPool;
    /** Servers: a web page, and names this server can look up. */
    web?: boolean;
    names?: { name: string; ip: string }[];
}

export type NetDocument = BoardDocument<NetDevice>;
export type { BoardWire as Link };

export const roleOf = (device: NetDevice) => DEVICES[device.kind].role;
export const hasAddresses = (device: NetDevice) => roleOf(device) === "host" || roleOf(device) === "router";
export const deviceName = (device: NetDevice) => device.name?.trim() || device.id.toUpperCase();

/** The first port with no cable, or null when all are taken. */
export function freePort(device: NetDevice, links: BoardWire[]): string | null {
    const used = new Set(links.flatMap((link) => [link.from, link.to]));
    return DEVICES[device.kind].ports.find((port) => !used.has(`${device.id}:${port}`)) ?? null;
}

const text = (value: unknown, limit = 64) => (typeof value === "string" ? value.slice(0, limit) : "");
const list = (value: unknown): Record<string, unknown>[] =>
    Array.isArray(value) ? value.slice(0, 64).filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object") : [];

/** Checks a saved network, dropping links that don't fit. Throws when it isn't one. */
export function parseNetwork(input: unknown): NetDocument {
    const doc = input as { parts?: unknown; wires?: unknown } | null;
    if (!doc || typeof doc !== "object" || !Array.isArray(doc.parts) || !Array.isArray(doc.wires)) throw new Error("The file doesn't contain a network.");
    const ids = new Set<string>();
    const parts = doc.parts.map((raw: unknown): NetDevice => {
        const part = (raw ?? {}) as Record<string, unknown>;
        const id = text(part.id);
        const kind = part.kind as DeviceKind;
        if (!/^[\w-]+$/.test(id) || ids.has(id) || !Object.hasOwn(DEVICES, String(kind)) || !Number.isFinite(part.x) || !Number.isFinite(part.y)) {
            throw new Error("The file has a device that can't be read.");
        }
        ids.add(id);
        const addresses = (part.addresses && typeof part.addresses === "object" ? part.addresses : {}) as Record<string, unknown>;
        const pool = part.dhcp as Record<string, unknown> | undefined;
        return {
            id,
            kind,
            x: part.x as number,
            y: part.y as number,
            ...(text(part.name) && { name: text(part.name, 24) }),
            ...(part.off === true && { off: true }),
            addresses: Object.fromEntries(DEVICES[kind].ports.filter((port) => text(addresses[port])).map((port) => [port, text(addresses[port])])),
            ...(text(part.gateway) && { gateway: text(part.gateway) }),
            ...(text(part.dns) && { dns: text(part.dns) }),
            ...(list(part.routes).length && { routes: list(part.routes).map((route) => ({ to: text(route.to), via: text(route.via) })) }),
            ...(pool && typeof pool === "object" && { dhcp: { start: text(pool.start), count: Math.min(250, Math.max(1, Number(pool.count) || 1)), gateway: text(pool.gateway), dns: text(pool.dns) } }),
            ...(part.web === true && { web: true }),
            ...(list(part.names).length && { names: list(part.names).map((entry) => ({ name: text(entry.name), ip: text(entry.ip) })) }),
        };
    });
    const known = new Set(parts.flatMap((part) => DEVICES[part.kind].ports.map((port) => `${part.id}:${port}`)));
    const used = new Set<string>();
    const wires: BoardWire[] = [];
    for (const raw of doc.wires as unknown[]) {
        const { id, from, to } = (raw ?? {}) as Record<string, unknown>;
        const [a, b] = [text(from, 80), text(to, 80)];
        if (!known.has(a) || !known.has(b) || used.has(a) || used.has(b) || a.split(":")[0] === b.split(":")[0]) continue;
        used.add(a);
        used.add(b);
        wires.push({ id: text(id) || `w${wires.length + 1}`, from: a, to: b });
    }
    return { parts, wires };
}
