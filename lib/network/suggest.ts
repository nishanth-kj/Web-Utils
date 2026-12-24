import { partOf } from "@/lib/board/board";
import { hasAddresses, roleOf, type NetDevice, type NetDocument } from "./devices";
import { formatIp, isHostAddress, networkOf, parseCidr } from "./ip";

export interface Suggestion {
    address: string;
    gateway: string;
    dns: string;
}

/** Devices with addresses that a host can reach without going through a router, with the port that faces it. */
function neighbours(doc: NetDocument, id: string): { device: NetDevice; port: string }[] {
    const devices = new Map(doc.parts.map((part) => [part.id, part]));
    const found: { device: NetDevice; port: string }[] = [];
    const seen = new Set([id]);
    const queue = [id];
    while (queue.length) {
        const current = queue.shift()!;
        for (const wire of doc.wires) {
            const far = partOf(wire.from) === current ? wire.to : partOf(wire.to) === current ? wire.from : null;
            const device = far && devices.get(partOf(far));
            if (!far || !device || seen.has(device.id)) continue;
            seen.add(device.id);
            if (hasAddresses(device)) found.push({ device, port: far.slice(far.indexOf(":") + 1) });
            else queue.push(device.id);
        }
    }
    return found;
}

/** A free address that fits the network a host is plugged into, with that network's gateway and DNS server. */
export function suggestAddress(doc: NetDocument, id: string): Suggestion {
    const near = neighbours(doc, id);
    const router = near.find(({ device, port }) => roleOf(device) === "router" && parseCidr(device.addresses[port]));
    const peer = near.find(({ device, port }) => roleOf(device) === "host" && parseCidr(device.addresses[port]));
    const model = router ?? peer;
    const base = (model && parseCidr(model.device.addresses[model.port])) ?? { ip: parseCidr("192.168.1.0/24")!.ip, prefix: 24 };
    const used = new Set(doc.parts.filter((part) => part.id !== id).flatMap((part) => Object.values(part.addresses).map((text) => parseCidr(text)?.ip)));
    const network = networkOf(base.ip, base.prefix);
    const last = network + 2 ** (32 - base.prefix);
    // From .10 up, as people usually do, then whatever is left lower down.
    const from = last - network > 32 ? network + 10 : network;
    let free: number | undefined;
    for (let ip = from; ip < last && free === undefined; ip++) if (!used.has(ip) && isHostAddress(ip, base.prefix)) free = ip;
    for (let ip = network; ip < from && free === undefined; ip++) if (!used.has(ip) && isHostAddress(ip, base.prefix)) free = ip;
    const gateway = router ? formatIp(parseCidr(router.device.addresses[router.port])!.ip) : (peer?.device.gateway ?? "");
    const dns = near.find(({ device }) => device.dns)?.device.dns ?? "";
    return { address: free === undefined ? "" : `${formatIp(free)}/${base.prefix}`, gateway, dns };
}
