import { describe, expect, it } from "vitest";
import { commonPorts } from "@/lib/dev-codecs";
import { parseUserAgent, splitSubnet, subnetInfo } from "@/lib/dev-helpers";
import { lookupStatusCode } from "@/lib/http-status-codes";
import { convertIpAddress } from "@/lib/ip-address-converter";
import { formatIpv6, parseIpv6 } from "@/lib/ipv6";
import { generateRandomAddresses } from "@/lib/random-tools";
import { ipRangeToCidr } from "@/lib/tools/developer";

const row = (rows: { label: string; value: string }[], label: string) => rows.find((r) => r.label === label)?.value;

describe("IPv4 subnets", () => {
    it("handles /0, /31, /32 and the top of the address space", () => {
        const all = subnetInfo("10.1.2.3/0");
        expect(row(all, "Network")).toBe("0.0.0.0/0");
        expect(row(all, "Broadcast")).toBe("255.255.255.255");
        expect(row(all, "Subnet mask")).toBe("0.0.0.0");
        expect(row(all, "Wildcard mask")).toBe("255.255.255.255");
        expect(row(all, "Total addresses")).toBe("4,294,967,296");
        const pair = subnetInfo("192.0.2.5/31");
        expect(row(pair, "Host range")).toBe("192.0.2.4 – 192.0.2.5");
        expect(row(pair, "Usable hosts")).toBe("2");
        const top = subnetInfo("255.255.255.255/32");
        expect(row(top, "Network")).toBe("255.255.255.255/32");
        expect(row(top, "Usable hosts")).toBe("1");
        expect(row(subnetInfo("10.0.0.1 0.0.0.0"), "Network")).toBe("0.0.0.0/0");
        expect(subnetInfo("")).toEqual([]);
        expect(() => subnetInfo("10.0.0.0/33")).toThrow(/0 to 32/);
        expect(() => subnetInfo("10.0.0.0 255.0.255.0")).toThrow(/contiguous/);
    });

    it("names special ranges and does not call mixed blocks public", () => {
        const type = (text: string) => row(subnetInfo(text), "Address type");
        expect(type("172.31.255.0/24")).toBe("Private (RFC 1918)");
        expect(type("172.32.0.0/24")).toBe("Public");
        expect(type("8.8.8.0/24")).toBe("Public");
        expect(type("255.255.255.255/32")).toBe("Limited broadcast");
        expect(type("240.0.0.0/8")).toBe("Reserved");
        expect(type("203.0.113.0/24")).toBe("Documentation");
        expect(type("0.0.0.0/0")).toMatch(/^Mixed/);
        expect(type("192.168.1.1/8")).toMatch(/^Mixed/);
    });

    it("splits networks at both ends of the prefix range", () => {
        expect(splitSubnet("192.0.2.0/30", { prefix: "32" }).split("\n").slice(2).map((l) => l.split(" ")[0])).toEqual(["192.0.2.0/32", "192.0.2.1/32", "192.0.2.2/32", "192.0.2.3/32"]);
        expect(splitSubnet("255.255.255.255/0", { prefix: "1" })).toContain("128.0.0.0/1");
        expect(() => splitSubnet("10.0.0.0/8", { prefix: "7" })).toThrow(/\/8 to \/32/);
        expect(() => splitSubnet("10.0.0.0/8", { prefix: "32" })).toThrow(/4,096/);
    });

    it("covers the whole IPv4 space with one block", () => {
        expect(ipRangeToCidr("0.0.0.0-255.255.255.255")).toBe("0.0.0.0/0");
        expect(ipRangeToCidr("255.255.255.255-255.255.255.255")).toBe("255.255.255.255/32");
        expect(ipRangeToCidr("10.0.0.5-10.0.0.20")).toBe("10.0.0.5/32\n10.0.0.6/31\n10.0.0.8/29\n10.0.0.16/30\n10.0.0.20/32");
    });
});

describe("IPv6 text form (RFC 5952)", () => {
    it.each([
        ["2001:db8:0:0:1:0:0:1", "2001:db8::1:0:0:1"],
        ["2001:db8:0:1:1:1:1:1", "2001:db8:0:1:1:1:1:1"],
        ["2001:0:0:1:0:0:0:1", "2001:0:0:1::1"],
        ["2001:DB8::ABCD", "2001:db8::abcd"],
        ["0:0:0:0:0:0:0:0", "::"],
        ["1:0:0:0:0:0:0:0", "1::"],
        ["1:2:3:4:5:6:7::", "1:2:3:4:5:6:7:0"],
        ["::ffff:192.0.2.128", "::ffff:c000:280"],
    ])("formats %s", (input, expected) => {
        expect(formatIpv6(parseIpv6(input))).toBe(expected);
    });

    it.each(["1::2::3", "1:2:3:4:5:6:7:8:9", "12345::", ":::", "1:2:3", "::1%eth0"])("rejects %s", (input) => {
        expect(() => parseIpv6(input)).toThrow();
    });

    it("converts the highest IPv4 address", () => {
        const result = convertIpAddress("255.255.255.255");
        expect(row(result.fields, "Decimal (uint32)")).toBe("4294967295");
        expect(row(result.fields, "Reverse DNS (PTR)")).toBe("255.255.255.255.in-addr.arpa");
    });
});

describe("lookups", () => {
    it("names 425 Too Early (RFC 8470)", () => {
        expect(lookupStatusCode("425")?.description).toBe("Too Early");
        expect(lookupStatusCode("999")).toBeNull();
    });

    it("finds ports by number, name and protocol", () => {
        expect(commonPorts("5432")).toContain("PostgreSQL");
        expect(commonPorts("redis")).toContain("6379");
        expect(commonPorts("zzz")).toMatch(/No common port/);
    });

    it("reports WebKit for iOS browsers and EdgeHTML for old Edge", () => {
        const engine = (ua: string) => row(parseUserAgent(ua), "Rendering engine");
        expect(engine("Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.6099.119 Mobile/15E148 Safari/604.1")).toBe("WebKit");
        expect(engine("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")).toBe("Blink");
        expect(engine("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/70.0.3538.102 Safari/537.36 Edge/18.19042")).toBe("EdgeHTML");
        expect(engine("Mozilla/5.0 (Windows NT 6.1; Trident/7.0; rv:11.0) like Gecko")).toBe("Trident");
    });

    it("keeps documentation and benchmark ranges out of public IPv4", () => {
        const all = generateRandomAddresses({ type: "ipv4", count: "1000" }).split("\n");
        expect(all).toHaveLength(1000);
        for (const ip of all) expect(row(convertIpAddress(ip).fields, "Address scope"), ip).toBe("Public / Global unicast");
        for (const mac of generateRandomAddresses({ type: "mac", count: "50" }).split("\n")) expect(parseInt(mac.slice(0, 2), 16) & 3).toBe(2);
        for (const ip of generateRandomAddresses({ type: "ipv6", count: "50" }).split("\n")) expect(ip).toMatch(/^[23][0-9a-f]{3}:/);
    });
});
