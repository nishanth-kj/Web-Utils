import type { Tx } from "@/components/layout/page-text";
import type { NetProblem } from "@/lib/network/check";
import type { Failure, Hop, Outcome } from "@/lib/network/engine";

/** What a packet says, in words. */
export function hopText(tx: Tx, hop: Hop): string {
    switch (hop.message) {
        case "arp-request": return tx("Who has {0}?", hop.detail);
        case "arp-reply": return tx("I have {0}", hop.srcIp);
        case "echo-request": return tx("Ping to {0}", hop.dstIp);
        case "echo-reply": return tx("Reply from {0}", hop.srcIp);
        case "ttl-exceeded": return tx("TTL ran out at {0}", hop.srcIp);
        case "unreachable": return tx("{0} can't be reached", hop.detail);
        case "dns-query": return tx("What is the address of {0}?", hop.detail);
        case "dns-answer": return tx("The address is {0}", hop.detail);
        case "dns-missing": return tx("No address for {0}", hop.detail);
        case "tcp-syn": return tx("Connect to {0}", hop.dstIp);
        case "tcp-accept": return tx("Connection accepted");
        case "tcp-refused": return tx("Connection refused");
        case "http-get": return tx("Send me the page {0}", hop.detail);
        case "http-page": return tx("Here is the page");
        case "dhcp-discover": return tx("Can anyone give me an address?");
        case "dhcp-offer": return tx("You can use {0}", hop.detail);
        case "dhcp-request": return tx("I'll take {0}", hop.detail);
        case "dhcp-ack": return tx("{0} is yours", hop.detail);
    }
}

/** Why it didn't work, and what to look at. */
export function failureText(tx: Tx, failure: Failure, at: string, ip: string): string {
    switch (failure) {
        case "off": return tx("{0} is switched off.", at);
        case "no-cable": return tx("{0} isn't connected to anything.", at);
        case "no-address": return tx("{0} has no IP address. Give it one, or get one with DHCP.", at);
        case "bad-target": return tx("Enter an IP address such as 192.168.1.20, or a name such as example.com.");
        case "no-gateway": return tx("{0} is on another network, and {1} has no default gateway to send it to.", ip, at);
        case "gateway-elsewhere": return tx("The default gateway {0} isn't on the same network as {1}.", ip, at);
        case "no-arp": return tx("{0} asked who has {1}, and nobody answered. Check that address, and that the device is on and connected.", at, ip);
        case "no-route": return tx("{0} has no route to {1}. Add a route or a default gateway there.", at, ip);
        case "ttl": return tx("The packet went round in circles until its TTL ran out. Two routers are sending it back to each other.");
        case "no-reply": return tx("No answer came back from {0}.", ip);
        case "no-dns": return ip ? tx("{0} doesn't answer DNS questions.", ip) : tx("{0} has no DNS server set, so it can't look up names.", at);
        case "name-unknown": return tx("The DNS server doesn't know the name {0}.", ip);
        case "refused": return tx("{0} answered, but it has no web page to give.", ip);
        case "no-dhcp": return tx("No DHCP server answered on this network.");
        case "pool-empty": return tx("{0} has no free addresses left to give.", at);
        case "loop": return tx("The switches are cabled in a circle, so a broadcast goes round for ever. Remove one of the cables between them.");
    }
}

export function successText(tx: Tx, kind: "ping" | "trace" | "web" | "dhcp", from: string, target: string, outcome: Outcome): string {
    if (kind === "ping") return tx("{0} got a reply from {1}.", from, target);
    if (kind === "web") return tx("{0} opened {1}.", from, target);
    if (kind === "dhcp") return tx("{0} now has the address {1}.", from, outcome.lease?.address ?? "");
    return tx("{0} is {1} steps away.", target, outcome.path?.length ?? 0);
}

export function problemText(tx: Tx, problem: NetProblem, device: string): string {
    const detail = problem.detail ?? "";
    switch (problem.kind) {
        case "no-cable": return tx("{0} isn't connected to anything.", device);
        case "no-address": return tx("{0} has no IP address.", device);
        case "bad-address": return tx("{0}: {1} isn't an address like 192.168.1.10/24.", device, detail);
        case "reserved-address": return tx("{0}: {1} is reserved for the network itself.", device, detail);
        case "same-address": return tx("{0} and {1} both use {2}.", device, detail.split(" ")[1].toUpperCase(), detail.split(" ")[0]);
        case "bad-gateway": return tx("{0}: the gateway {1} isn't an IP address.", device, detail);
        case "gateway-elsewhere": return tx("The default gateway {0} isn't on the same network as {1}.", detail, device);
        case "bad-route": return tx("{0}: the route to {1} can't be used. Its next router must be on a network next to this one.", device, detail);
        case "ports-overlap": return tx("{0}: two ports are on the same network.", device);
        case "loop": return tx("{0} is part of a circle of switches.", device);
    }
}
