"use client";

import { useEffect, useRef } from "react";
import { useText } from "@/components/layout/page-text";
import type { Hop } from "@/lib/network/engine";
import { cn } from "@/lib/utils";
import { hopText } from "./messages";
import { PROTOCOL_COLORS } from "./runtime";

/** Every packet so far, newest at the bottom. Choosing one shows that moment on the board. */
export function PacketLog({ hops, step, name, onStep }: { hops: Hop[]; step: number; name: (id: string) => string; onStep: (step: number) => void }) {
    const tx = useText();
    const current = useRef<HTMLTableRowElement>(null);
    useEffect(() => {
        current.current?.scrollIntoView({ block: "nearest" });
    }, [step]);
    const shown = hops.filter((hop) => hop.time <= step);
    const first = shown.findIndex((hop) => hop.time === step);

    if (!hops.length) return <p className="p-3 text-xs text-muted-foreground">{tx("Send something to see each packet here.")}</p>;
    return (
        // The same height from the first packet to the last, so the board stays fitted beside it.
        <div className="custom-scrollbar h-44 overflow-y-auto">
        <table className="w-full text-left text-[11px]">
            <thead className="sticky top-0 z-10 bg-card text-muted-foreground">
                <tr>{["Step", "From → to", "Type", "Message", "IP addresses", "MAC addresses", "TTL"].map((title, i) => <th key={title} scope="col" className={cn("whitespace-nowrap px-2 py-1.5 font-medium", i > 3 && "max-md:hidden")}>{tx(title)}</th>)}</tr>
            </thead>
            <tbody>
                {shown.map((hop, i) => (
                    <tr key={i} ref={i === first ? current : undefined} aria-current={hop.time === step || undefined} className={cn("cursor-pointer border-t hover:bg-accent", hop.time === step && "bg-primary/10")} onClick={() => onStep(hop.time)}>
                        <td className="px-2 py-1 tabular-nums"><button type="button" aria-label={tx("Show step {0}", hop.time + 1)}>{hop.time + 1}</button></td>
                        <td className="whitespace-nowrap px-2 py-1 font-medium">{name(hop.from)} → {name(hop.to)}</td>
                        <td className="px-2 py-1"><span className="rounded px-1 py-0.5 text-[10px] font-bold text-white" style={{ background: PROTOCOL_COLORS[hop.protocol] }}>{hop.protocol}</span></td>
                        <td className="px-2 py-1">{hopText(tx, hop)}</td>
                        <td className="whitespace-nowrap px-2 py-1 font-mono max-md:hidden">{hop.srcIp} → {hop.dstIp}</td>
                        <td className="whitespace-nowrap px-2 py-1 font-mono text-muted-foreground max-md:hidden">{hop.srcMac} → {hop.dstMac === "ff:ff:ff:ff:ff:ff" ? tx("everyone") : hop.dstMac}</td>
                        <td className="px-2 py-1 tabular-nums max-md:hidden">{hop.ttl ?? "–"}</td>
                    </tr>
                ))}
            </tbody>
        </table>
        </div>
    );
}
