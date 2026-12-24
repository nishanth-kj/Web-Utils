import { partOf } from "@/lib/board/board";
import { DEVICES, hasAddresses, roleOf, type NetDevice, type NetDocument, type Route } from "./devices";
import { formatIp, isHostAddress, networkOf, parseCidr, parseIp, sameNetwork } from "./ip";

// Frames move one cable per tick. Hosts, routers and switches behave as the
// real ones do: ARP before IP, switches learn addresses from what they see,
// routers pick the longest matching route and count down the TTL.

export type Protocol = "ARP" | "ICMP" | "DNS" | "TCP" | "HTTP" | "DHCP";

/** What a packet says. The page turns these into sentences. */
export type Message =
    | "arp-request" | "arp-reply" | "echo-request" | "echo-reply" | "ttl-exceeded" | "unreachable"
    | "dns-query" | "dns-answer" | "dns-missing" | "tcp-syn" | "tcp-accept" | "tcp-refused" | "http-get" | "http-page"
    | "dhcp-discover" | "dhcp-offer" | "dhcp-request" | "dhcp-ack";

export interface Hop {
    time: number;
    link: string;
    from: string;
    to: string;
    protocol: Protocol;
    message: Message;
    /** Looked-up name or address, where the message has one. */
    detail: string;
    srcIp: string;
    dstIp: string;
    srcMac: string;
    dstMac: string;
    ttl?: number;
}

export type Failure =
    | "off" | "no-cable" | "no-address" | "bad-target" | "no-gateway" | "gateway-elsewhere" | "no-arp" | "no-route" | "ttl" | "no-reply"
    | "no-dns" | "name-unknown" | "refused" | "no-dhcp" | "pool-empty" | "loop";

export interface Outcome {
    ok: boolean;
    failure?: Failure;
    /** The device where it went wrong, and the address involved. */
    at?: string;
    ip?: string;
    /** Traceroute: the address that answered at each step; null when none did. */
    path?: (string | null)[];
    /** DHCP: the settings handed out. */
    lease?: { address: string; gateway: string; dns: string };
    /** Ticks from first to last packet. */
    ticks: number;
}

/** What devices have learned: who has which IP address, and which port leads to which MAC address. */
export interface Learned {
    arp: Record<string, Record<string, string>>;
    ports: Record<string, Record<string, string>>;
}

export type Action =
    | { kind: "ping" | "trace" | "web"; from: string; target: string }
    | { kind: "dhcp"; from: string };

export const nothingLearned = (): Learned => ({ arp: {}, ports: {} });

const BROADCAST = "ff:ff:ff:ff:ff:ff";
const MAX_TTL = 16;
/** Far more than any working network needs. */
const MAX_HOPS = 4000;

/** A stable made-up hardware address for a port. */
export function macOf(device: string, port: string): string {
    let hash = 2166136261;
    for (const char of `${device}:${port}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
    return ["02", "00", ...[24, 16, 8, 0].map((shift) => ((hash >>> shift) & 255).toString(16).padStart(2, "0"))].join(":");
}

interface Packet {
    protocol: Protocol;
    message: Message;
    src: number;
    dst: number;
    ttl: number;
    detail: string;
    /** Links a reply or error to the request it answers. */
    exchange: number;
}

interface Frame {
    id: number;
    src: string;
    dst: string;
    /** ARP frames have no IP packet inside; src and dst hold the two addresses asked about. */
    packet: Packet;
}

interface Port {
    device: NetDevice;
    port: string;
    ip: number | null;
    prefix: number;
    mac: string;
}

export interface RouteEntry {
    to: number;
    prefix: number;
    via: number | null;
    port: string;
}

function portsOf(device: NetDevice): Port[] {
    return DEVICES[device.kind].ports.map((port) => {
        const address = parseCidr(device.addresses[port]);
        return { device, port, ip: address?.ip ?? null, prefix: address?.prefix ?? 0, mac: macOf(device.id, port) };
    });
}

/** The routing table: networks on its own ports, then static routes and the default gateway. */
export function routingTable(device: NetDevice): RouteEntry[] {
    const own = portsOf(device).filter((port) => port.ip !== null);
    const direct = own.map((port): RouteEntry => ({ to: networkOf(port.ip!, port.prefix), prefix: port.prefix, via: null, port: port.port }));
    const routes: Route[] = [...(device.routes ?? []), ...(device.gateway ? [{ to: "0.0.0.0/0", via: device.gateway }] : [])];
    const others = routes.flatMap((route): RouteEntry[] => {
        const to = parseCidr(route.to);
        const via = parseIp(route.via);
        const out = via === null ? undefined : own.find((port) => sameNetwork(port.ip!, via, port.prefix));
        return to && via !== null && out ? [{ to: networkOf(to.ip, to.prefix), prefix: to.prefix, via, port: out.port }] : [];
    });
    return [...direct, ...others].sort((a, b) => b.prefix - a.prefix);
}

const lookup = (device: NetDevice, ip: number) => routingTable(device).find((route) => sameNetwork(route.to, ip, route.prefix));

/** Runs one action on the network and reports every packet that crossed a cable. */
export function runNetwork(doc: NetDocument, learned: Learned, action: Action): { hops: Hop[]; outcome: Outcome; learned: Learned } {
    const devices = new Map(doc.parts.map((part) => [part.id, part]));
    const ends = new Map<string, { link: string; to: string }>();
    for (const wire of doc.wires) {
        ends.set(wire.from, { link: wire.id, to: wire.to });
        ends.set(wire.to, { link: wire.id, to: wire.from });
    }
    const arp = structuredClone(learned.arp);
    const macs = structuredClone(learned.ports);
    const hops: Hop[] = [];
    const queue: { time: number; terminal: string; frame: Frame }[] = [];
    const waiting: { device: NetDevice; port: Port; nextHop: number; packet: Packet }[] = [];
    const flooded = new Set<string>();
    let now = 0;
    let nextId = 1;
    let looped = false;
    /** What reached the device that started the exchange, and the last thing that went wrong on the way. */
    let received: Packet | null = null;
    let trouble: { failure: Failure; at: string; ip?: string } | null = null;

    const origin = devices.get(action.from)!;

    const transmit = (device: NetDevice, port: string, frame: Frame) => {
        const end = ends.get(`${device.id}:${port}`);
        const other = end && devices.get(partOf(end.to));
        if (!end || !other || other.off || device.off) return;
        if (hops.length >= MAX_HOPS) {
            looped = true;
            return;
        }
        const { packet } = frame;
        hops.push({
            time: now, link: end.link, from: device.id, to: other.id, protocol: packet.protocol, message: packet.message, detail: packet.detail,
            srcIp: formatIp(packet.src), dstIp: formatIp(packet.dst), srcMac: frame.src, dstMac: frame.dst, ...(packet.protocol !== "ARP" && { ttl: packet.ttl }),
        });
        queue.push({ time: now + 1, terminal: end.to, frame });
    };
    const flood = (device: NetDevice, except: string, frame: Frame) => {
        for (const port of DEVICES[device.kind].ports) if (port !== except) transmit(device, port, frame);
    };

    /** Sends a packet towards its destination, asking for the next device's MAC address when it isn't known. */
    const send = (device: NetDevice, packet: Packet): Failure | null => {
        const route = lookup(device, packet.dst);
        if (!route) return "no-route";
        const port = portsOf(device).find((candidate) => candidate.port === route.port)!;
        const nextHop = route.via ?? packet.dst;
        const mac = arp[device.id]?.[formatIp(nextHop)];
        if (mac) {
            transmit(device, port.port, { id: nextId++, src: port.mac, dst: mac, packet });
            return null;
        }
        const asked = waiting.some((item) => item.device === device && item.nextHop === nextHop);
        waiting.push({ device, port, nextHop, packet });
        if (!asked) {
            const question: Packet = { protocol: "ARP", message: "arp-request", src: port.ip!, dst: nextHop, ttl: 0, detail: formatIp(nextHop), exchange: packet.exchange };
            transmit(device, port.port, { id: nextId++, src: port.mac, dst: BROADCAST, packet: question });
        }
        return null;
    };

    const answer = (device: NetDevice, to: Packet, reply: Pick<Packet, "protocol" | "message"> & Partial<Packet>) => {
        const failure = send(device, { src: to.dst, dst: to.src, ttl: 64, detail: "", exchange: to.exchange, ...reply });
        if (failure) trouble = { failure, at: device.id, ip: formatIp(to.src) };
    };
    /** Tells the sender why a router dropped its packet. Errors about errors are never sent. */
    const complain = (router: NetDevice, packet: Packet, message: "ttl-exceeded" | "unreachable") => {
        if (packet.message === "ttl-exceeded" || packet.message === "unreachable") return;
        const route = lookup(router, packet.src);
        const own = portsOf(router).find((port) => port.port === route?.port)?.ip;
        if (own != null) send(router, { protocol: "ICMP", message, src: own, dst: packet.src, ttl: 64, detail: formatIp(packet.dst), exchange: packet.exchange });
    };

    const deliver = (device: NetDevice, packet: Packet) => {
        if (device === origin) {
            received = packet;
            return;
        }
        switch (packet.message) {
            case "echo-request":
                return answer(device, packet, { protocol: "ICMP", message: "echo-reply" });
            case "dns-query": {
                if (!device.names) return complain(device, packet, "unreachable");
                const found = device.names.find((entry) => entry.name.trim().toLowerCase() === packet.detail.toLowerCase() && parseIp(entry.ip) !== null);
                return answer(device, packet, { protocol: "DNS", message: found ? "dns-answer" : "dns-missing", detail: found ? found.ip.trim() : packet.detail });
            }
            case "tcp-syn":
                return answer(device, packet, { protocol: "TCP", message: device.web ? "tcp-accept" : "tcp-refused" });
            case "http-get":
                return answer(device, packet, { protocol: "HTTP", message: "http-page" });
        }
    };

    const receive = (device: NetDevice, portName: string, frame: Frame) => {
        const role = roleOf(device);
        if (role === "hub" || role === "switch") {
            const key = `${device.id} ${frame.id}`;
            const known = role === "switch" && frame.dst !== BROADCAST ? macs[device.id]?.[frame.dst] : undefined;
            if (role === "switch") (macs[device.id] ??= {})[frame.src] = portName;
            if (known) {
                if (known !== portName) transmit(device, known, frame);
                return;
            }
            // The same flooded frame coming round again means the cables form a circle.
            if (flooded.has(key)) {
                looped = true;
                return;
            }
            flooded.add(key);
            return flood(device, portName, frame);
        }

        const port = portsOf(device).find((candidate) => candidate.port === portName)!;
        const { packet } = frame;
        if (packet.protocol === "DHCP") return;
        if (packet.protocol === "ARP") {
            if (port.ip === null || packet.dst !== port.ip) return;
            (arp[device.id] ??= {})[formatIp(packet.src)] = frame.src;
            if (packet.message === "arp-request") {
                const reply: Packet = { ...packet, message: "arp-reply", src: port.ip, dst: packet.src, detail: port.mac };
                return transmit(device, portName, { id: nextId++, src: port.mac, dst: frame.src, packet: reply });
            }
            for (let i = waiting.length - 1; i >= 0; i--) {
                const item = waiting[i];
                if (item.device !== device || item.nextHop !== packet.src) continue;
                waiting.splice(i, 1);
                transmit(device, item.port.port, { id: nextId++, src: item.port.mac, dst: frame.src, packet: item.packet });
            }
            return;
        }
        if (frame.dst !== port.mac) return;
        if (portsOf(device).some((own) => own.ip === packet.dst)) return deliver(device, packet);
        if (role !== "router") return;
        if (packet.ttl <= 1) {
            trouble = { failure: "ttl", at: device.id };
            return complain(device, packet, "ttl-exceeded");
        }
        if (send(device, { ...packet, ttl: packet.ttl - 1 })) {
            trouble = { failure: "no-route", at: device.id, ip: formatIp(packet.dst) };
            complain(device, packet, "unreachable");
        }
    };

    /** Lets the network run until nothing is moving. */
    const settle = () => {
        for (;;) {
            while (queue.length && !(looped && hops.length >= MAX_HOPS)) {
                const { time, terminal, frame } = queue.shift()!;
                now = time;
                const device = devices.get(partOf(terminal));
                if (device && !device.off) receive(device, terminal.slice(terminal.indexOf(":") + 1), frame);
            }
            // Whoever is still waiting for an ARP answer gives up.
            const [unanswered] = waiting.splice(0, 1);
            if (!unanswered) return;
            const { device, nextHop, packet } = unanswered;
            trouble = { failure: "no-arp", at: device.id, ip: formatIp(nextHop) };
            if (device !== origin && roleOf(device) === "router") complain(device, packet, "unreachable");
        }
    };

    /** One request and what came back for it. */
    const exchange = (dst: number, request: Pick<Packet, "protocol" | "message"> & Partial<Packet>): Packet | null => {
        received = null;
        trouble = null;
        const id = nextId++;
        const src = portsOf(origin).find((port) => port.port === lookup(origin, dst)?.port)?.ip ?? 0;
        const failure = send(origin, { src, dst, ttl: 64, detail: "", exchange: id, ...request });
        if (failure) trouble = { failure, at: origin.id, ip: formatIp(dst) };
        settle();
        // Set inside the callbacks above, which the compiler can't follow.
        const answerPacket = received as Packet | null;
        return answerPacket?.exchange === id ? answerPacket : null;
    };

    const finish = (outcome: Omit<Outcome, "ticks">) => ({
        hops,
        outcome: { ...(looped && !outcome.ok ? { ...outcome, failure: "loop" as const } : outcome), ticks: now },
        learned: { arp, ports: macs },
    });
    const fail = (failure: Failure, at?: string, ip?: string) => finish({ ok: false, failure, at, ip });
    const failFromTrouble = (dst: number) => {
        const cause = trouble as { failure: Failure; at: string; ip?: string } | null;
        return cause ? fail(cause.failure, cause.at, cause.ip) : fail("no-reply", undefined, formatIp(dst));
    };

    if (origin.off) return fail("off", origin.id);
    const cabled = DEVICES[origin.kind].ports.some((port) => ends.has(`${origin.id}:${port}`));

    if (action.kind === "dhcp") {
        if (!cabled) return fail("no-cable", origin.id);
        return runDhcp();
    }

    const own = portsOf(origin).filter((port) => port.ip !== null);
    if (!own.length) return fail("no-address", origin.id);

    // --- Where to: an address, or a name to look up first
    let target = parseIp(action.target);
    if (target !== null && own.some((port) => port.ip === target)) return finish({ ok: true, path: [formatIp(target)] });
    if (!cabled) return fail("no-cable", origin.id);

    /** Problems a host can see before sending anything. */
    const unreachable = (dst: number): ReturnType<typeof fail> | null => {
        if (lookup(origin, dst)) return null;
        if (roleOf(origin) === "router") return fail("no-route", origin.id, formatIp(dst));
        const gateway = parseIp(origin.gateway);
        return gateway === null ? fail("no-gateway", origin.id, formatIp(dst)) : fail("gateway-elsewhere", origin.id, formatIp(gateway));
    };

    if (target === null) {
        const name = action.target.trim();
        if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*$/i.test(name) || /^[\d.]+$/.test(name)) return fail("bad-target", origin.id);
        const dns = parseIp(origin.dns);
        if (dns === null) return fail("no-dns", origin.id);
        const blocked = unreachable(dns);
        if (blocked) return blocked;
        const reply = exchange(dns, { protocol: "DNS", message: "dns-query", detail: name });
        if (reply?.message === "dns-missing") return fail("name-unknown", undefined, name);
        if (reply?.message !== "dns-answer") return reply ? fail("no-dns", origin.id, formatIp(dns)) : failFromTrouble(dns);
        target = parseIp(reply.detail)!;
        if (own.some((port) => port.ip === target)) return finish({ ok: true, path: [formatIp(target)] });
    }
    const blocked = unreachable(target);
    if (blocked) return blocked;

    if (action.kind === "ping") {
        const reply = exchange(target, { protocol: "ICMP", message: "echo-request" });
        return reply?.message === "echo-reply" ? finish({ ok: true }) : failFromTrouble(target);
    }

    if (action.kind === "trace") {
        const path: (string | null)[] = [];
        for (let ttl = 1; ttl <= MAX_TTL; ttl++) {
            const reply = exchange(target, { protocol: "ICMP", message: "echo-request", ttl });
            path.push(reply ? formatIp(reply.src) : null);
            if (reply?.message === "echo-reply") return finish({ ok: true, path });
            if (reply?.message !== "ttl-exceeded") return { ...failFromTrouble(target), outcome: { ...failFromTrouble(target).outcome, path } };
        }
        return finish({ ok: false, failure: "ttl", path });
    }

    const accepted = exchange(target, { protocol: "TCP", message: "tcp-syn" });
    if (accepted?.message === "tcp-refused") return fail("refused", undefined, formatIp(target));
    if (accepted?.message !== "tcp-accept") return failFromTrouble(target);
    const page = exchange(target, { protocol: "HTTP", message: "http-get", detail: action.target.trim() });
    return page?.message === "http-page" ? finish({ ok: true }) : failFromTrouble(target);

    // --- DHCP is all broadcasts, before the device has an address of its own.
    function runDhcp() {
        const port = portsOf(origin)[0];
        const say = (from: NetDevice, out: Port, message: Message, detail: string) => {
            const heard = new Map<string, Port>();
            const packet: Packet = { protocol: "DHCP", message, src: from === origin ? 0 : out.ip!, dst: 0xffffffff, ttl: 64, detail, exchange: 0 };
            transmit(from, out.port, { id: nextId++, src: out.mac, dst: BROADCAST, packet });
            while (queue.length && !(looped && hops.length >= MAX_HOPS)) {
                const { time, terminal, frame } = queue.shift()!;
                now = time;
                const device = devices.get(partOf(terminal));
                if (!device || device.off) continue;
                const portName = terminal.slice(terminal.indexOf(":") + 1);
                if (hasAddresses(device)) heard.set(device.id, portsOf(device).find((candidate) => candidate.port === portName)!);
                else receive(device, portName, frame);
            }
            return heard;
        };
        const servers = [...say(origin, port, "dhcp-discover", "").values()].filter((heard) => heard.device.dhcp && heard.ip !== null);
        if (!servers.length) return fail("no-dhcp", origin.id);
        const taken = new Set(doc.parts.filter((part) => part !== origin).flatMap((part) => portsOf(part).map((item) => item.ip)));
        for (const server of servers) {
            const pool = server.device.dhcp!;
            const start = parseIp(pool.start);
            if (start === null) continue;
            const free = Array.from({ length: pool.count }, (_, i) => start + i).find(
                (ip) => !taken.has(ip) && sameNetwork(ip, server.ip!, server.prefix) && isHostAddress(ip, server.prefix),
            );
            if (free === undefined) continue;
            const address = formatIp(free);
            say(server.device, server, "dhcp-offer", address);
            say(origin, port, "dhcp-request", address);
            say(server.device, server, "dhcp-ack", address);
            return finish({ ok: true, lease: { address: `${address}/${server.prefix}`, gateway: pool.gateway.trim(), dns: pool.dns.trim() } });
        }
        return fail("pool-empty", servers[0].device.id);
    }
}
