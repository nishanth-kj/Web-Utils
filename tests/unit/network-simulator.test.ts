import { describe, expect, it } from "vitest";
import { checkNetwork } from "@/lib/network/check";
import { freePort, parseNetwork, type NetDocument } from "@/lib/network/devices";
import { macOf, nothingLearned, routingTable, runNetwork, type Action } from "@/lib/network/engine";
import { NET_EXAMPLES } from "@/lib/network/examples";
import { formatIp, isHostAddress, networkOf, parseCidr, parseIp } from "@/lib/network/ip";
import { suggestAddress } from "@/lib/network/suggest";

const example = (id: string): NetDocument => structuredClone(NET_EXAMPLES.find((item) => item.id === id)!.doc);
const part = (doc: NetDocument, id: string) => doc.parts.find((item) => item.id === id)!;
const run = (doc: NetDocument, action: Action, learned = nothingLearned()) => runNetwork(doc, learned, action);
const ping = (doc: NetDocument, from: string, target: string) => run(doc, { kind: "ping", from, target });

describe("addresses", () => {
    it("reads and writes them", () => {
        expect(formatIp(parseIp("192.168.1.10")!)).toBe("192.168.1.10");
        expect(formatIp(parseIp("255.255.255.255")!)).toBe("255.255.255.255");
        for (const bad of ["", "1.2.3", "1.2.3.256", "1.2.3.4.5", "a.b.c.d", undefined]) expect(parseIp(bad)).toBeNull();
        for (const bad of ["1.2.3.4", "1.2.3.4/33", "1.2.3.4/", "1.2.3.4/24/1"]) expect(parseCidr(bad)).toBeNull();
    });

    it("finds a network and its reserved addresses", () => {
        expect(formatIp(networkOf(parseIp("10.1.2.200")!, 25))).toBe("10.1.2.128");
        expect(networkOf(parseIp("10.1.2.3")!, 0)).toBe(0);
        expect(isHostAddress(parseIp("10.0.0.0")!, 24)).toBe(false);
        expect(isHostAddress(parseIp("10.0.0.255")!, 24)).toBe(false);
        expect(isHostAddress(parseIp("10.0.0.254")!, 24)).toBe(true);
    });
});

describe("one network", () => {
    it("asks who has the address, then pings", () => {
        const { hops, outcome, learned } = ping(example("office"), "pc1", "192.168.1.20");
        expect(outcome.ok).toBe(true);
        // The question goes to everyone; the answer and the ping only where they belong.
        expect(hops.filter((hop) => hop.message === "arp-request")).toHaveLength(4);
        expect(hops.filter((hop) => hop.message === "arp-reply").map((hop) => hop.to)).toEqual(["sw1", "pc1"]);
        expect(hops.filter((hop) => hop.protocol === "ICMP").map((hop) => `${hop.from}>${hop.to}`)).toEqual(["pc1>sw1", "sw1>prn1", "prn1>sw1", "sw1>pc1"]);
        expect(learned.arp.pc1["192.168.1.20"]).toBe(macOf("prn1", "eth0"));
        expect(learned.ports.sw1[macOf("pc1", "eth0")]).toBe("p0");
    });

    it("skips the question the second time", () => {
        const doc = example("office");
        const first = ping(doc, "pc1", "192.168.1.20");
        const second = run(doc, { kind: "ping", from: "pc1", target: "192.168.1.20" }, first.learned);
        expect(second.hops.map((hop) => hop.protocol)).toEqual(["ICMP", "ICMP", "ICMP", "ICMP"]);
    });

    it("sends everything everywhere through a hub", () => {
        const doc = example("office");
        part(doc, "sw1").kind = "hub";
        const { hops, outcome } = ping(doc, "pc1", "192.168.1.20");
        expect(outcome.ok).toBe(true);
        expect(hops.filter((hop) => hop.message === "echo-request" && hop.from === "sw1")).toHaveLength(3);
    });

    it("explains what is missing", () => {
        const doc = example("office");
        expect(ping(doc, "pc1", "192.168.1.99").outcome).toMatchObject({ ok: false, failure: "no-arp", at: "pc1", ip: "192.168.1.99" });
        expect(ping(doc, "pc1", "8.8.8.8").outcome).toMatchObject({ failure: "no-gateway" });
        expect(ping(doc, "pc1", "not an address").outcome).toMatchObject({ failure: "bad-target" });
        expect(ping(doc, "pc1", "example.com").outcome).toMatchObject({ failure: "no-dns" });
        part(doc, "prn1").off = true;
        expect(ping(doc, "pc1", "192.168.1.20").outcome).toMatchObject({ failure: "no-arp" });
        part(doc, "pc1").addresses = {};
        expect(ping(doc, "pc1", "192.168.1.20").outcome).toMatchObject({ failure: "no-address" });
        doc.wires = doc.wires.filter((wire) => !wire.from.startsWith("pc2"));
        expect(ping(doc, "pc2", "192.168.1.20").outcome).toMatchObject({ failure: "no-cable" });
        part(doc, "pc2").off = true;
        expect(ping(doc, "pc2", "192.168.1.20").outcome).toMatchObject({ failure: "off" });
    });

    it("stops a broadcast storm and names the cause", () => {
        const doc = example("office");
        doc.parts.push({ id: "sw2", kind: "switch", x: 0, y: 0, addresses: {} });
        doc.wires.push({ id: "x1", from: "sw1:p10", to: "sw2:p0" }, { id: "x2", from: "sw1:p11", to: "sw2:p1" });
        expect(ping(doc, "pc1", "192.168.1.99").outcome).toMatchObject({ ok: false, failure: "loop" });
        expect(checkNetwork(doc)).toContainEqual({ kind: "loop", device: "sw1" });
    });
});

describe("routers", () => {
    it("carry packets between networks, counting down the TTL and changing MAC addresses", () => {
        const { hops, outcome } = ping(example("two-networks"), "pc1", "10.0.0.10");
        expect(outcome.ok).toBe(true);
        const requests = hops.filter((hop) => hop.message === "echo-request");
        expect(requests.map((hop) => hop.to)).toEqual(["sw1", "r1", "sw2", "pc3"]);
        expect(requests.map((hop) => hop.ttl)).toEqual([64, 64, 63, 63]);
        expect(requests[0].dstMac).toBe(macOf("r1", "eth0"));
        expect(requests[2].srcMac).toBe(macOf("r1", "eth1"));
        expect(new Set(requests.map((hop) => hop.dstIp))).toEqual(new Set(["10.0.0.10"]));
    });

    it("keep ARP questions inside their own network", () => {
        const { hops } = ping(example("two-networks"), "pc1", "192.168.1.11");
        expect(hops.some((hop) => ["sw2", "pc3", "srv1"].includes(hop.to))).toBe(false);
    });

    it("are listed in order by traceroute", () => {
        const { outcome } = run(example("three-routers"), { kind: "trace", from: "pc1", target: "192.168.2.10" });
        expect(outcome).toMatchObject({ ok: true, path: ["192.168.1.1", "10.1.0.2", "10.2.0.2", "192.168.2.10"] });
    });

    it("prefer the most exact route", () => {
        const doc = example("three-routers");
        expect(routingTable(part(doc, "r2")).map((route) => `${formatIp(route.to)}/${route.prefix}`)).toEqual(["10.1.0.0/30", "10.2.0.0/30", "192.168.1.0/24", "192.168.2.0/24"]);
    });

    it("say when they have no route, on the way there or back", () => {
        const doc = example("three-routers");
        part(doc, "r2").routes = [{ to: "192.168.1.0/24", via: "10.1.0.1" }];
        expect(ping(doc, "pc1", "192.168.2.10").outcome).toMatchObject({ failure: "no-route", at: "r2" });
        part(doc, "r2").routes = [{ to: "192.168.2.0/24", via: "10.2.0.2" }];
        expect(ping(doc, "pc1", "192.168.2.10").outcome).toMatchObject({ failure: "no-route", at: "r2", ip: "192.168.1.10" });
    });

    it("end a routing loop when the TTL runs out", () => {
        const doc = example("three-routers");
        part(doc, "r2").routes = [{ to: "0.0.0.0/0", via: "10.1.0.1" }];
        expect(ping(doc, "pc1", "192.168.2.10").outcome).toMatchObject({ ok: false, failure: "ttl" });
    });

    it("notice a host that can't answer because it has no gateway", () => {
        const doc = example("two-networks");
        delete part(doc, "pc3").gateway;
        expect(ping(doc, "pc1", "10.0.0.10").outcome).toMatchObject({ failure: "no-route", at: "pc3" });
    });
});

describe("services", () => {
    it("open a website by name: DNS, connection, page", () => {
        const { hops, outcome } = run(example("website"), { kind: "web", from: "laptop1", target: "example.com" });
        expect(outcome.ok).toBe(true);
        const steps = [...new Set(hops.map((hop) => hop.message))].filter((message) => !message.startsWith("arp"));
        expect(steps).toEqual(["dns-query", "dns-answer", "tcp-syn", "tcp-accept", "http-get", "http-page"]);
    });

    it("report unknown names, refused connections and missing DNS servers", () => {
        const doc = example("website");
        expect(run(doc, { kind: "web", from: "laptop1", target: "nowhere.test" }).outcome).toMatchObject({ failure: "name-unknown", ip: "nowhere.test" });
        part(doc, "srv2").web = false;
        expect(run(doc, { kind: "web", from: "laptop1", target: "example.com" }).outcome).toMatchObject({ failure: "refused" });
        delete part(doc, "srv1").names;
        expect(run(doc, { kind: "web", from: "laptop1", target: "example.com" }).outcome).toMatchObject({ ok: false, failure: "no-dns" });
    });

    it("lend addresses that aren't in use", () => {
        const doc = example("dhcp");
        const first = run(doc, { kind: "dhcp", from: "laptop1" });
        expect(first.outcome.lease).toEqual({ address: "192.168.0.100/24", gateway: "192.168.0.1", dns: "" });
        part(doc, "laptop1").addresses = { eth0: first.outcome.lease!.address };
        expect(run(doc, { kind: "dhcp", from: "pc1" }).outcome.lease?.address).toBe("192.168.0.101/24");
        part(doc, "r1").dhcp!.count = 1;
        expect(run(doc, { kind: "dhcp", from: "pc1" }).outcome).toMatchObject({ failure: "pool-empty" });
        delete part(doc, "r1").dhcp;
        expect(run(doc, { kind: "dhcp", from: "pc1" }).outcome).toMatchObject({ failure: "no-dhcp" });
    });
});

describe("examples", () => {
    it.each(NET_EXAMPLES)("$label opens and behaves as described", ({ id, doc, action }) => {
        expect(parseNetwork(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
        const { outcome } = run(doc, action);
        if (id === "find-fault") expect(outcome).toMatchObject({ ok: false, failure: "no-arp", ip: "192.168.1.254" });
        else expect(outcome.ok).toBe(true);
        const expected = id === "dhcp" ? ["no-address", "no-address"] : [];
        expect(checkNetwork(doc).map((problem) => problem.kind)).toEqual(expected);
    });
});

describe("checkNetwork", () => {
    it("finds wrong settings", () => {
        const doc = example("two-networks");
        part(doc, "pc2").addresses.eth0 = "192.168.1.10/24";
        part(doc, "pc3").gateway = "192.168.1.1";
        part(doc, "srv1").addresses.eth0 = "10.0.0.255/24";
        part(doc, "r1").routes = [{ to: "172.16.0.0/16", via: "172.16.0.1" }];
        expect(checkNetwork(doc)).toEqual([
            { kind: "same-address", device: "pc2", detail: "192.168.1.10 pc1" },
            { kind: "bad-route", device: "r1", detail: "172.16.0.0/16" },
            { kind: "gateway-elsewhere", device: "pc3", detail: "192.168.1.1" },
            { kind: "reserved-address", device: "srv1", detail: "10.0.0.255/24" },
        ]);
    });
});

describe("setting up", () => {
    it("suggests a free address that works straight away", () => {
        const doc = example("two-networks");
        doc.parts.push({ id: "pc9", kind: "pc", x: 0, y: 0, addresses: {} });
        doc.wires.push({ id: "n", from: "pc9:eth0", to: "sw1:p9" });
        const { address, gateway } = suggestAddress(doc, "pc9");
        expect([address, gateway]).toEqual(["192.168.1.12/24", "192.168.1.1"]);
        Object.assign(part(doc, "pc9"), { addresses: { eth0: address }, gateway });
        expect(ping(doc, "pc9", "10.0.0.20").outcome.ok).toBe(true);
    });

    it("hands out free ports until none are left", () => {
        const doc = example("office");
        expect(freePort(part(doc, "pc1"), doc.wires)).toBeNull();
        expect(freePort(part(doc, "sw1"), doc.wires)).toBe("p4");
    });

    it("refuses files that aren't a network, and drops links that don't fit", () => {
        for (const bad of [null, [], { parts: [] }, { parts: [{ id: "x", kind: "toaster", x: 0, y: 0 }], wires: [] }]) expect(() => parseNetwork(bad)).toThrow();
        const doc = example("office");
        doc.wires.push({ id: "bad", from: "pc1:eth0", to: "sw1:p9" }, { id: "gone", from: "pc7:eth0", to: "sw1:p8" });
        expect(parseNetwork(doc).wires).toHaveLength(4);
    });
});
