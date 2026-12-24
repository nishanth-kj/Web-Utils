import type { DeviceKind, NetDevice, NetDocument } from "./devices";
import type { Action } from "./engine";

export interface NetExample {
    id: string;
    label: string;
    description: string;
    doc: NetDocument;
    /** What to try first. */
    action: Action;
}

type Settings = Partial<Omit<NetDevice, "id" | "kind" | "x" | "y" | "addresses">> & { ip?: string; ports?: string[] };

const device = (id: string, kind: DeviceKind, x: number, y: number, { ip, ports, ...rest }: Settings = {}): NetDevice => ({
    id,
    kind,
    x,
    y,
    addresses: Object.fromEntries((ports ?? (ip ? [ip] : [])).map((address, i) => [`eth${i}`, address]).filter(([, address]) => address)),
    ...rest,
});
/** Links written as "pc1:eth0 sw1:p0". */
const links = (...pairs: string[]) =>
    pairs.map((pair, i) => {
        const [from, to] = pair.split(" ");
        return { id: `w${i + 1}`, from, to };
    });

export const NET_EXAMPLES: NetExample[] = [
    {
        id: "office",
        label: "Office network",
        description: "Four devices share one switch. The first ping shows ARP finding out who has the address.",
        doc: {
            parts: [
                device("sw1", "switch", 320, 180),
                device("pc1", "pc", 80, 40, { ip: "192.168.1.10/24" }),
                device("pc2", "pc", 80, 320, { ip: "192.168.1.11/24" }),
                device("laptop1", "laptop", 560, 40, { ip: "192.168.1.12/24" }),
                device("prn1", "printer", 560, 320, { ip: "192.168.1.20/24" }),
            ],
            wires: links("pc1:eth0 sw1:p0", "pc2:eth0 sw1:p1", "laptop1:eth0 sw1:p2", "prn1:eth0 sw1:p3"),
        },
        action: { kind: "ping", from: "pc1", target: "192.168.1.20" },
    },
    {
        id: "two-networks",
        label: "Two networks and a router",
        description: "The PCs are on different networks, so packets go to the router, their default gateway.",
        doc: {
            parts: [
                device("pc1", "pc", 40, 40, { ip: "192.168.1.10/24", gateway: "192.168.1.1" }),
                device("pc2", "pc", 40, 300, { ip: "192.168.1.11/24", gateway: "192.168.1.1" }),
                device("sw1", "switch", 220, 180),
                device("r1", "router", 420, 180, { ports: ["192.168.1.1/24", "10.0.0.1/24"] }),
                device("sw2", "switch", 620, 180),
                device("pc3", "pc", 800, 40, { ip: "10.0.0.10/24", gateway: "10.0.0.1" }),
                device("srv1", "server", 800, 300, { ip: "10.0.0.20/24", gateway: "10.0.0.1", web: true }),
            ],
            wires: links("pc1:eth0 sw1:p0", "pc2:eth0 sw1:p1", "sw1:p2 r1:eth0", "r1:eth1 sw2:p0", "sw2:p1 pc3:eth0", "sw2:p2 srv1:eth0"),
        },
        action: { kind: "ping", from: "pc1", target: "10.0.0.10" },
    },
    {
        id: "website",
        label: "Opening a website",
        description: "The laptop asks the DNS server for the address of example.com, connects, and gets the page.",
        doc: {
            parts: [
                device("laptop1", "laptop", 40, 60, { ip: "192.168.1.10/24", gateway: "192.168.1.1", dns: "10.0.0.53" }),
                device("ap1", "ap", 200, 180),
                device("r1", "router", 380, 180, { ports: ["192.168.1.1/24", "10.0.0.1/24"] }),
                device("sw1", "switch", 560, 180),
                device("srv1", "server", 740, 40, { ip: "10.0.0.53/24", gateway: "10.0.0.1", name: "DNS", names: [{ name: "example.com", ip: "10.0.0.80" }] }),
                device("srv2", "server", 740, 320, { ip: "10.0.0.80/24", gateway: "10.0.0.1", name: "Web", web: true }),
            ],
            wires: links("laptop1:eth0 ap1:p0", "ap1:p1 r1:eth0", "r1:eth1 sw1:p0", "sw1:p1 srv1:eth0", "sw1:p2 srv2:eth0"),
        },
        action: { kind: "web", from: "laptop1", target: "example.com" },
    },
    {
        id: "three-routers",
        label: "Three routers",
        description: "Static routes tell each router where the far networks are. Traceroute lists them in order.",
        doc: {
            parts: [
                device("pc1", "pc", 40, 180, { ip: "192.168.1.10/24", gateway: "192.168.1.1" }),
                device("r1", "router", 220, 180, { ports: ["192.168.1.1/24", "10.1.0.1/30"], routes: [{ to: "0.0.0.0/0", via: "10.1.0.2" }] }),
                device("r2", "router", 420, 60, {
                    ports: ["10.1.0.2/30", "10.2.0.1/30"],
                    routes: [{ to: "192.168.1.0/24", via: "10.1.0.1" }, { to: "192.168.2.0/24", via: "10.2.0.2" }],
                }),
                device("r3", "router", 620, 180, { ports: ["10.2.0.2/30", "192.168.2.1/24"], routes: [{ to: "0.0.0.0/0", via: "10.2.0.1" }] }),
                device("pc2", "pc", 800, 180, { ip: "192.168.2.10/24", gateway: "192.168.2.1" }),
            ],
            wires: links("pc1:eth0 r1:eth0", "r1:eth1 r2:eth0", "r2:eth1 r3:eth0", "r3:eth1 pc2:eth0"),
        },
        action: { kind: "trace", from: "pc1", target: "192.168.2.10" },
    },
    {
        id: "dhcp",
        label: "Automatic addresses (DHCP)",
        description: "The laptop has no address. It asks the whole network, and the router lends it one.",
        doc: {
            parts: [
                device("laptop1", "laptop", 80, 60),
                device("pc1", "pc", 80, 320),
                device("sw1", "switch", 320, 180),
                device("r1", "router", 560, 180, { ports: ["192.168.0.1/24"], dhcp: { start: "192.168.0.100", count: 50, gateway: "192.168.0.1", dns: "" } }),
            ],
            wires: links("laptop1:eth0 sw1:p0", "pc1:eth0 sw1:p1", "sw1:p2 r1:eth0"),
        },
        action: { kind: "dhcp", from: "laptop1" },
    },
    {
        id: "find-fault",
        label: "Find the fault",
        description: "PC1 can't reach the server, though every cable is in place. Send the ping, read why, and fix it.",
        doc: {
            parts: [
                device("pc1", "pc", 40, 180, { ip: "192.168.1.10/24", gateway: "192.168.1.254" }),
                device("sw1", "switch", 220, 180),
                device("r1", "router", 420, 180, { ports: ["192.168.1.1/24", "10.0.0.1/24"] }),
                device("srv1", "server", 620, 180, { ip: "10.0.0.20/24", gateway: "10.0.0.1", web: true }),
            ],
            wires: links("pc1:eth0 sw1:p0", "sw1:p1 r1:eth0", "r1:eth1 srv1:eth0"),
        },
        action: { kind: "ping", from: "pc1", target: "10.0.0.20" },
    },
];
