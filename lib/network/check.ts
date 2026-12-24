import { partOf } from "@/lib/board/board";
import { DEVICES, hasAddresses, type NetDocument } from "./devices";
import { formatIp, isHostAddress, networkOf, parseCidr, parseIp, sameNetwork } from "./ip";

export type NetProblem = {
    kind: "no-cable" | "no-address" | "bad-address" | "reserved-address" | "same-address" | "bad-gateway" | "gateway-elsewhere" | "bad-route" | "ports-overlap" | "loop";
    device: string;
    detail?: string;
};

/** Mistakes in the settings and cabling that can be seen without sending anything. */
export function checkNetwork(doc: NetDocument): NetProblem[] {
    const problems: NetProblem[] = [];
    const cabled = new Set(doc.wires.flatMap((wire) => [wire.from, wire.to]));
    const owners = new Map<number, string>();

    for (const device of doc.parts) {
        const add = (kind: NetProblem["kind"], detail?: string) => problems.push({ kind, device: device.id, ...(detail && { detail }) });
        const { ports } = DEVICES[device.kind];
        if (!ports.some((port) => cabled.has(`${device.id}:${port}`))) add("no-cable");
        if (!hasAddresses(device)) continue;

        const own: { ip: number; prefix: number }[] = [];
        for (const port of ports) {
            const text = device.addresses[port];
            if (!text) continue;
            const address = parseCidr(text);
            if (!address) add("bad-address", text);
            else if (!isHostAddress(address.ip, address.prefix)) add("reserved-address", text);
            else {
                const owner = owners.get(address.ip);
                if (owner) add("same-address", `${formatIp(address.ip)} ${owner}`);
                else owners.set(address.ip, device.id);
                if (own.some((other) => sameNetwork(other.ip, address.ip, Math.min(other.prefix, address.prefix)))) add("ports-overlap", text);
                own.push(address);
            }
        }
        if (!own.length) {
            if (!ports.some((port) => device.addresses[port])) add("no-address");
            continue;
        }
        const near = (ip: number) => own.some((address) => sameNetwork(address.ip, ip, address.prefix));
        if (device.gateway) {
            const gateway = parseIp(device.gateway);
            if (gateway === null) add("bad-gateway", device.gateway);
            else if (!near(gateway)) add("gateway-elsewhere", device.gateway);
        }
        for (const route of device.routes ?? []) {
            const to = parseCidr(route.to);
            const via = parseIp(route.via);
            if (!to || via === null || !near(via) || networkOf(to.ip, to.prefix) !== to.ip) add("bad-route", route.to);
        }
    }

    // Two ways between the same switches: a broadcast would circle for ever.
    const parent = new Map(doc.parts.map((part) => [part.id, part.id]));
    const find = (id: string): string => (parent.get(id) === id ? id : find(parent.get(id)!));
    const devices = new Map(doc.parts.map((part) => [part.id, part]));
    for (const wire of doc.wires) {
        const [a, b] = [partOf(wire.from), partOf(wire.to)];
        if (hasAddresses(devices.get(a)!) || hasAddresses(devices.get(b)!) || devices.get(a)!.off || devices.get(b)!.off) continue;
        if (find(a) === find(b)) problems.push({ kind: "loop", device: a });
        else parent.set(find(a), find(b));
    }
    return problems;
}
