"use client";

import { useId, useState, type ReactNode } from "react";
import { Plus, Trash2, Wand2, X } from "lucide-react";
import { useText } from "@/components/layout/page-text";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { DEVICES, deviceName, hasAddresses, roleOf, type NetDevice, type NetDocument } from "@/lib/network/devices";
import { macOf, routingTable, type Learned } from "@/lib/network/engine";
import { formatIp, formatMask, parseCidr, parseIp } from "@/lib/network/ip";
import { cn } from "@/lib/utils";

interface DevicePanelProps {
    device: NetDevice;
    doc: NetDocument;
    learned: Learned;
    onUpdate: (patch: Partial<NetDevice>) => void;
    onDelete: () => void;
    onSuggest: () => void;
    onDhcp: () => void;
}

/** A text box that keeps what is typed until it is left, so an address isn't checked half-written. */
function Field({ label, value, placeholder, hint, valid, onCommit }: { label: string; value: string; placeholder?: string; hint?: string; valid?: (text: string) => boolean; onCommit: (value: string) => void }) {
    const id = useId();
    const [draft, setDraft] = useState<string | null>(null);
    const text = draft ?? value;
    const wrong = Boolean(text.trim()) && valid !== undefined && !valid(text);
    const commit = () => {
        if (draft !== null && draft.trim() !== value) onCommit(draft.trim());
        setDraft(null);
    };
    return (
        <div className="space-y-1">
            <label htmlFor={id} className="text-[11px] font-medium text-muted-foreground">{label}</label>
            <Input id={id} value={text} placeholder={placeholder} aria-invalid={wrong || undefined} spellCheck={false} autoCapitalize="off" className="h-8 font-mono text-xs" onChange={(event) => setDraft(event.target.value)} onBlur={commit} onKeyDown={(event) => event.key === "Enter" && commit()} />
            {hint ? <p className="text-[10px] text-muted-foreground">{hint}</p> : null}
        </div>
    );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
    const id = useId();
    return (
        <div className="flex items-center justify-between gap-2">
            <label htmlFor={id} className="text-xs font-medium">{label}</label>
            <Switch id={id} checked={checked} onCheckedChange={onChange} />
        </div>
    );
}

function Table({ title, head, rows, empty }: { title: string; head: string[]; rows: ReactNode[][]; empty: string }) {
    return (
        <div>
            <h3 className="pb-1 text-[11px] font-semibold">{title}</h3>
            {rows.length ? (
                <table className="w-full text-[10px]">
                    <thead className="text-left text-muted-foreground"><tr>{head.map((name) => <th key={name} scope="col" className="pb-0.5 font-medium">{name}</th>)}</tr></thead>
                    <tbody className="font-mono">{rows.map((row, i) => <tr key={i} className="border-t">{row.map((cell, j) => <td key={j} className="py-0.5 pr-1">{cell}</td>)}</tr>)}</tbody>
                </table>
            ) : (
                <p className="text-[10px] text-muted-foreground">{empty}</p>
            )}
        </div>
    );
}

const isAddress = (text: string) => parseCidr(text) !== null;
const isIp = (text: string) => parseIp(text) !== null;

export function DevicePanel({ device, doc, learned, onUpdate, onDelete, onSuggest, onDhcp }: DevicePanelProps) {
    const tx = useText();
    const role = roleOf(device);
    const { ports, label } = DEVICES[device.kind];
    const facing = (port: string) => {
        const terminal = `${device.id}:${port}`;
        const wire = doc.wires.find((item) => item.from === terminal || item.to === terminal);
        const far = wire && doc.parts.find((part) => (wire.from === terminal ? wire.to : wire.from).startsWith(`${part.id}:`));
        return far ? deviceName(far) : null;
    };
    const setAddress = (port: string, value: string) => {
        const others = Object.entries(device.addresses).filter(([name]) => name !== port);
        onUpdate({ addresses: Object.fromEntries(value ? [...others, [port, value]] : others) });
    };
    const mask = (port: string) => {
        const address = parseCidr(device.addresses[port]);
        return address ? tx("Mask {0}", formatMask(address.prefix)) : undefined;
    };
    const routes = device.routes ?? [];
    const names = device.names ?? [];
    const pool = device.dhcp;
    const listed = role === "router" ? ports.filter((port, i) => i < 2 || facing(port) || device.addresses[port]) : ports.slice(0, 1);

    return (
        <div className="space-y-3 p-3">
            <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold">{tx(label)}</h2>
                <Button variant="ghost" size="icon" className="size-7 text-destructive" onClick={onDelete} aria-label={tx("Delete device")} title={tx("Delete device")}><Trash2 className="size-3.5" /></Button>
            </div>
            <Field key={`${device.id} name`} label={tx("Name")} value={device.name ?? ""} placeholder={device.id.toUpperCase()} onCommit={(name) => onUpdate({ name: name.slice(0, 24) || undefined })} />
            <Toggle label={tx("Switched on")} checked={!device.off} onChange={(on) => onUpdate({ off: on ? undefined : true })} />

            {hasAddresses(device) ? (
                <>
                    {listed.map((port) => (
                        <Field
                            key={`${device.id} ${port}`}
                            label={role === "router" ? (facing(port) ? tx("Port {0}, to {1}", port, facing(port)!) : tx("Port {0}, unused", port)) : tx("IP address")}
                            value={device.addresses[port] ?? ""}
                            placeholder="192.168.1.10/24"
                            hint={mask(port)}
                            valid={isAddress}
                            onCommit={(value) => setAddress(port, value)}
                        />
                    ))}
                    {role === "host" ? (
                        <>
                            <div className="grid grid-cols-2 gap-1.5">
                                <Button type="button" variant="outline" size="sm" className="h-auto min-h-8 whitespace-normal px-2 text-[11px]" onClick={onSuggest}><Wand2 className="size-3.5" />{tx("Fill in")}</Button>
                                <Button type="button" variant="outline" size="sm" className="h-auto min-h-8 whitespace-normal px-2 text-[11px]" onClick={onDhcp}>{tx("Use DHCP")}</Button>
                            </div>
                            <Field key={`${device.id} gw`} label={tx("Default gateway")} value={device.gateway ?? ""} placeholder="192.168.1.1" valid={isIp} onCommit={(gateway) => onUpdate({ gateway: gateway || undefined })} />
                            <Field key={`${device.id} dns`} label={tx("DNS server")} value={device.dns ?? ""} placeholder="10.0.0.53" valid={isIp} onCommit={(dns) => onUpdate({ dns: dns || undefined })} />
                        </>
                    ) : (
                        <div className="space-y-1.5">
                            <h3 className="text-[11px] font-semibold">{tx("Static routes")}</h3>
                            {routes.map((route, i) => (
                                <div key={i} className="flex items-end gap-1">
                                    <Field key={`${device.id} to${i}`} label={tx("To network")} value={route.to} placeholder="10.0.0.0/24" valid={isAddress} onCommit={(to) => onUpdate({ routes: routes.map((item, k) => (k === i ? { ...item, to } : item)) })} />
                                    <Field key={`${device.id} via${i}`} label={tx("Via router")} value={route.via} placeholder="10.1.0.2" valid={isIp} onCommit={(via) => onUpdate({ routes: routes.map((item, k) => (k === i ? { ...item, via } : item)) })} />
                                    <Button type="button" variant="ghost" size="icon" className="size-8 shrink-0" aria-label={tx("Remove route")} onClick={() => onUpdate({ routes: routes.filter((_, k) => k !== i) })}><X className="size-3.5" /></Button>
                                </div>
                            ))}
                            <Button type="button" variant="outline" size="sm" className="h-7 w-full text-[11px]" onClick={() => onUpdate({ routes: [...routes, { to: "", via: "" }] })}><Plus className="size-3.5" />{tx("Add a route")}</Button>
                        </div>
                    )}
                </>
            ) : (
                <p className="text-[11px] text-muted-foreground">
                    {role === "hub" ? tx("Repeats everything it hears to every other port.") : tx("Learns which device is on each port, then sends packets only where they belong.")}
                </p>
            )}

            {device.kind === "server" ? (
                <>
                    <Toggle label={tx("Web server")} checked={Boolean(device.web)} onChange={(web) => onUpdate({ web: web || undefined })} />
                    <Toggle label={tx("DNS server")} checked={Boolean(device.names)} onChange={(on) => onUpdate({ names: on ? [{ name: "example.com", ip: "" }] : undefined })} />
                    {device.names ? (
                        <div className="space-y-1.5">
                            {names.map((entry, i) => (
                                <div key={i} className="flex items-end gap-1">
                                    <Field key={`${device.id} n${i}`} label={tx("Name")} value={entry.name} placeholder="example.com" onCommit={(name) => onUpdate({ names: names.map((item, k) => (k === i ? { ...item, name } : item)) })} />
                                    <Field key={`${device.id} a${i}`} label={tx("Address")} value={entry.ip} placeholder="10.0.0.80" valid={isIp} onCommit={(ip) => onUpdate({ names: names.map((item, k) => (k === i ? { ...item, ip } : item)) })} />
                                    <Button type="button" variant="ghost" size="icon" className="size-8 shrink-0" aria-label={tx("Remove name")} onClick={() => onUpdate({ names: names.filter((_, k) => k !== i) })}><X className="size-3.5" /></Button>
                                </div>
                            ))}
                            <Button type="button" variant="outline" size="sm" className="h-7 w-full text-[11px]" onClick={() => onUpdate({ names: [...names, { name: "", ip: "" }] })}><Plus className="size-3.5" />{tx("Add a name")}</Button>
                        </div>
                    ) : null}
                </>
            ) : null}

            {device.kind === "server" || role === "router" ? (
                <>
                    <Toggle
                        label={tx("DHCP server")}
                        checked={Boolean(pool)}
                        onChange={(on) => {
                            const own = ports.map((port) => parseCidr(device.addresses[port])).find(Boolean);
                            const base = own ? own.ip - (own.ip % 256) : parseIp("192.168.1.0")!;
                            onUpdate({ dhcp: on ? { start: formatIp(base + 100), count: 50, gateway: role === "router" && own ? formatIp(own.ip) : (device.gateway ?? ""), dns: device.dns ?? "" } : undefined });
                        }}
                    />
                    {pool ? (
                        <div className="grid grid-cols-2 gap-1.5">
                            <Field key={`${device.id} d1`} label={tx("First address")} value={pool.start} valid={isIp} onCommit={(start) => onUpdate({ dhcp: { ...pool, start } })} />
                            <Field key={`${device.id} d2`} label={tx("How many")} value={String(pool.count)} valid={(text) => /^\d+$/.test(text) && +text > 0 && +text <= 250} onCommit={(count) => onUpdate({ dhcp: { ...pool, count: Math.min(250, Math.max(1, Math.round(Number(count)) || 1)) } })} />
                            <Field key={`${device.id} d3`} label={tx("Gateway")} value={pool.gateway} valid={isIp} onCommit={(gateway) => onUpdate({ dhcp: { ...pool, gateway } })} />
                            <Field key={`${device.id} d4`} label={tx("DNS server")} value={pool.dns} valid={isIp} onCommit={(dns) => onUpdate({ dhcp: { ...pool, dns } })} />
                        </div>
                    ) : null}
                </>
            ) : null}

            <div className={cn("space-y-3 border-t pt-3", role === "hub" && "hidden")}>
                {role === "switch" ? (
                    <Table
                        title={tx("MAC address table")}
                        head={[tx("MAC address"), tx("Device")]}
                        rows={Object.entries(learned.ports[device.id] ?? {}).map(([mac, port]) => [mac, facing(port) ?? port])}
                        empty={tx("Nothing learned yet. Send a ping through it.")}
                    />
                ) : null}
                {hasAddresses(device) ? (
                    <>
                        {role === "router" ? (
                            <Table
                                title={tx("Routing table")}
                                head={[tx("Network"), tx("Next")]}
                                rows={routingTable(device).map((route) => [`${formatIp(route.to)}/${route.prefix}`, route.via === null ? tx("direct, {0}", route.port) : formatIp(route.via)])}
                                empty={tx("Give its ports addresses first.")}
                            />
                        ) : null}
                        <Table
                            title={tx("ARP table")}
                            head={[tx("IP address"), tx("MAC address")]}
                            rows={Object.entries(learned.arp[device.id] ?? {})}
                            empty={tx("Nothing learned yet.")}
                        />
                        {role === "host" ? <p className="font-mono text-[10px] text-muted-foreground">MAC {macOf(device.id, "eth0")}</p> : null}
                    </>
                ) : null}
            </div>
        </div>
    );
}
