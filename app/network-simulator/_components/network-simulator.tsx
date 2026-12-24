"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import ReactFlow, { Background, ConnectionMode, ReactFlowProvider, type Connection, type Edge, type Node } from "reactflow";
import "reactflow/dist/style.css";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, ListChecks, Pause, Play, ScrollText, Send, SkipForward, Trash2, X } from "lucide-react";
import { BoardShell } from "@/components/board/board-shell";
import { useText } from "@/components/layout/page-text";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GRID, useBoard } from "@/hooks/use-board";
import { nextFreeId } from "@/lib/board/board";
import { downloadJson } from "@/lib/board/download";
import { checkNetwork } from "@/lib/network/check";
import { DEVICES, DEVICE_GROUPS, deviceName, freePort, hasAddresses, parseNetwork, roleOf, type DeviceKind, type Link, type NetDevice, type NetDocument } from "@/lib/network/devices";
import { nothingLearned, runNetwork, type Action, type Hop, type Learned, type Outcome } from "@/lib/network/engine";
import { NET_EXAMPLES } from "@/lib/network/examples";
import { parseCidr } from "@/lib/network/ip";
import { suggestAddress } from "@/lib/network/suggest";
import { DeviceIcon } from "./device-icon";
import { DeviceNode, NODE_WIDTH } from "./device-node";
import { DevicePanel } from "./device-panel";
import { LinkEdge } from "./link-edge";
import { failureText, problemText, successText } from "./messages";
import { PacketLog } from "./packet-log";
import { NetRuntimeContext, type DeviceData, type NetRuntime } from "./runtime";

const NODE_TYPES = { device: DeviceNode };
const EDGE_TYPES = { link: LinkEdge };
const PALETTE = DEVICE_GROUPS.map((group) => ({
    label: group.label,
    items: group.kinds.map((kind) => ({ kind, name: DEVICES[kind].label, symbol: <DeviceIcon kind={kind} className="size-8" /> })),
}));
const ACTIONS: { kind: Action["kind"]; label: string }[] = [
    { kind: "ping", label: "Ping" },
    { kind: "trace", label: "Traceroute" },
    { kind: "web", label: "Open web page" },
    { kind: "dhcp", label: "Get address (DHCP)" },
];
const SPEEDS = [
    { ms: 1500, label: "Slow" },
    { ms: 700, label: "Normal" },
    { ms: 220, label: "Fast" },
];
const NO_MOVES: ReadonlyMap<string, Hop[]> = new Map();

type DeviceNodeT = Node<DeviceData>;
interface LinkEnds {
    from: string;
    to: string;
}

function toFlow(doc: NetDocument): { nodes: DeviceNodeT[]; edges: Edge<LinkEnds>[] } {
    return {
        nodes: doc.parts.map(({ id, x, y, ...data }) => ({ id, type: "device", position: { x, y }, data })),
        edges: doc.wires.map(({ id, from, to }) => ({ id, type: "link", source: from.split(":")[0], target: to.split(":")[0], sourceHandle: "port", targetHandle: "port", data: { from, to } })),
    };
}

const toDocument = (nodes: DeviceNodeT[], edges: Edge<LinkEnds>[]): NetDocument => ({
    parts: nodes.map((node) => ({ ...node.data, id: node.id, x: Math.round(node.position.x), y: Math.round(node.position.y) })),
    wires: edges.map((edge) => ({ id: edge.id, from: edge.data!.from, to: edge.data!.to })),
});

interface Run {
    action: Action;
    hops: Hop[];
    outcome: Outcome;
    learned: Learned;
    /** Steps to play: one past the last packet. */
    length: number;
}

export function NetworkSimulator() {
    return (
        <ReactFlowProvider>
            <Simulator />
        </ReactFlowProvider>
    );
}

function Simulator() {
    const tx = useText();
    const resetRef = useRef<() => void>(() => {});
    const board = useBoard<DeviceData, NetDevice, Link>({
        storageKey: "web-network-simulator",
        initial: NET_EXAMPLES[1].doc,
        parse: parseNetwork,
        toFlow,
        toDocument,
        onLoad: useCallback(() => resetRef.current(), []),
        fitPadding: 0.25,
    });
    const { nodes, edges, setNodes, setEdges, load, doc } = board;
    const devices = useMemo(() => new Map(doc.parts.map((part) => [part.id, part])), [doc]);
    const name = (id: string) => (devices.has(id) ? deviceName(devices.get(id)!) : id.toUpperCase());

    // --- What to send
    const listId = useId();
    const [kind, setKind] = useState<Action["kind"]>(NET_EXAMPLES[1].action.kind);
    const [chosenFrom, setFrom] = useState(NET_EXAMPLES[1].action.from);
    const [target, setTarget] = useState("target" in NET_EXAMPLES[1].action ? NET_EXAMPLES[1].action.target : "");
    const senders = doc.parts.filter((part) => (kind === "dhcp" ? roleOf(part) === "host" : hasAddresses(part)));
    const from = senders.some((part) => part.id === chosenFrom) ? chosenFrom : (senders[0]?.id ?? "");
    const targets = [
        ...doc.parts.flatMap((part) => Object.values(part.addresses).flatMap((address) => (parseCidr(address) ? [{ value: address.split("/")[0], label: deviceName(part) }] : []))),
        ...doc.parts.flatMap((part) => (part.names ?? []).filter((entry) => entry.name).map((entry) => ({ value: entry.name, label: deviceName(part) }))),
    ];

    // --- Playing back what was sent
    const [run, setRun] = useState<Run | null>(null);
    const [step, setStep] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [speed, setSpeed] = useState(700);
    const [showLog, setShowLog] = useState(true);
    const [showChecks, setShowChecks] = useState(false);
    const finished = run !== null && step >= run.length;

    // Learned addresses last until a device or cable changes, as if it was all switched off and on again.
    const setup = useMemo(() => JSON.stringify([doc.parts.map((part) => ({ ...part, x: 0, y: 0, name: "" })), doc.wires]), [doc]);
    const [memory, setMemory] = useState<{ setup: string; learned: Learned }>({ setup: "", learned: nothingLearned() });
    const learned = memory.setup === setup ? memory.learned : nothingLearned();

    const updateDevice = (id: string, patch: Partial<NetDevice>) =>
        setNodes((current) => current.map((node) => {
            if (node.id !== id) return node;
            const data = { ...node.data, ...patch } as Record<string, unknown>;
            for (const key of Object.keys(data)) if (data[key] === undefined) delete data[key];
            return { ...node, data: data as unknown as DeviceData };
        }));

    const finish = (done: Run) => {
        setStep(done.length);
        setPlaying(false);
        const { lease } = done.outcome;
        if (lease) updateDevice(done.action.from, { addresses: { eth0: lease.address }, gateway: lease.gateway || undefined, dns: lease.dns || undefined });
        else setMemory({ setup, learned: done.learned });
    };
    const finishRef = useRef(finish);
    useEffect(() => {
        finishRef.current = finish;
    });
    useEffect(() => {
        if (!run || !playing) return;
        const timer = window.setTimeout(() => (step + 1 >= run.length ? finishRef.current(run) : setStep(step + 1)), speed);
        return () => window.clearTimeout(timer);
    }, [run, playing, step, speed]);

    const start = (action: Action) => {
        const { hops, outcome, learned: after } = runNetwork(doc, learned, action);
        const next: Run = { action, hops, outcome, learned: after, length: hops.length ? hops[hops.length - 1].time + 1 : 0 };
        setRun(next);
        if (next.length) {
            setStep(0);
            setPlaying(true);
        } else finish(next);
    };
    const send = () => {
        if (!from) return;
        start(kind === "dhcp" ? { kind, from } : { kind, from, target: target.trim() });
    };
    const clearRun = () => {
        setRun(null);
        setPlaying(false);
        setStep(0);
    };
    useEffect(() => {
        resetRef.current = clearRun;
    });
    // The log covers the bottom of the board, so make room for it when it opens.
    const logOpen = showLog && run !== null;
    const { fit } = board;
    useEffect(() => {
        if (logOpen) fit();
    }, [logOpen, fit]);
    const togglePlay = () => {
        if (!run || finished) send();
        else setPlaying(!playing);
    };

    // --- Editing
    const addDevice = (added: string, at?: { x: number; y: number }) => {
        const position = board.place(NODE_WIDTH, at);
        setNodes((current) => [
            ...current.map((node) => (node.selected ? { ...node, selected: false } : node)),
            { id: nextFreeId(DEVICES[added as DeviceKind].prefix, current.map((node) => node.id)), type: "device", position, selected: true, data: { kind: added as DeviceKind, addresses: {} } },
        ]);
    };
    const onConnect = ({ source, target: other }: Connection) => {
        if (!source || !other || source === other) return;
        const ports = [source, other].map((id) => freePort(devices.get(id)!, doc.wires));
        const full = [source, other].find((_, i) => ports[i] === null);
        if (full) {
            toast.error(tx("{0} has no free port", name(full)), { description: tx("Remove its cable first, or connect both devices to a switch.") });
            return;
        }
        const ends = { from: `${source}:${ports[0]}`, to: `${other}:${ports[1]}` };
        setEdges((current) => [...current, { id: `w-${crypto.randomUUID().slice(0, 8)}`, type: "link", source, target: other, sourceHandle: "port", targetHandle: "port", data: ends }]);
    };
    const loadExample = (id: string) => {
        const example = NET_EXAMPLES.find((item) => item.id === id)!;
        load(example.doc);
        setKind(example.action.kind);
        setFrom(example.action.from);
        if ("target" in example.action) setTarget(example.action.target);
    };
    const clearBoard = () => {
        const previous = doc;
        load({ parts: [], wires: [] });
        toast(tx("Network cleared"), { action: { label: tx("Undo"), onClick: () => load(previous) } });
    };
    const openFile = async (file: File) => {
        try {
            load(parseNetwork(JSON.parse(await file.text())));
        } catch (error) {
            toast.error(tx("Couldn't open that file"), { description: error instanceof SyntaxError ? tx("It isn't a network saved from this page.") : tx((error as Error).message) });
        }
    };

    const chosen = nodes.filter((node) => node.selected);
    const device = chosen.length === 1 ? devices.get(chosen[0].id) : undefined;
    const link = chosen.length ? undefined : edges.find((edge) => edge.selected);
    const problems = useMemo(() => checkNetwork(doc), [doc]);

    const failedAt = finished && !run.outcome.ok ? run.outcome.at : undefined;
    const runtime = useMemo((): NetRuntime => {
        const moving = new Map<string, Hop[]>();
        for (const hop of run?.hops ?? []) if (hop.time === step) moving.set(hop.link, [...(moving.get(hop.link) ?? []), hop]);
        return { moving: moving.size ? moving : NO_MOVES, step, stepMs: speed, paused: !playing, failedAt, off: new Set(doc.parts.filter((part) => part.off).map((part) => part.id)) };
    }, [run, step, speed, playing, failedAt, doc.parts]);

    const select = "h-8 min-w-0 rounded-md border bg-background px-2 text-xs focus-visible:outline-2 focus-visible:outline-ring";
    const outcome = finished ? run.outcome : null;

    return (
        <NetRuntimeContext.Provider value={runtime}>
            <BoardShell
                board={board}
                empty={!nodes.length}
                emptyText="Add devices and connect them"
                palette={PALETTE}
                onAdd={addDevice}
                examples={NET_EXAMPLES}
                onExample={loadExample}
                onOpen={(file) => void openFile(file)}
                onSave={() => downloadJson({ version: 1, ...doc }, "network.json")}
                onClear={clearBoard}
                fileName="network"
                keys={{ " ": togglePlay }}
                keyHelp={[
                    ["Send, pause or continue", "Space"],
                    ["Connect two devices", "Drag from the dot under one to the other"],
                ]}
                controls={
                    <form
                        className="flex flex-wrap items-center justify-center gap-1"
                        onSubmit={(event) => {
                            event.preventDefault();
                            send();
                        }}
                    >
                        <select className={select} aria-label={tx("What to send")} value={kind} onChange={(event) => setKind(event.target.value as Action["kind"])}>
                            {ACTIONS.map((item) => <option key={item.kind} value={item.kind}>{tx(item.label)}</option>)}
                        </select>
                        <select className={`${select} max-w-28`} aria-label={tx("From")} value={from} onChange={(event) => setFrom(event.target.value)} disabled={!senders.length}>
                            {senders.map((part) => <option key={part.id} value={part.id}>{deviceName(part)}</option>)}
                        </select>
                        {kind === "dhcp" ? null : (
                            <>
                                <Input list={listId} value={target} onChange={(event) => setTarget(event.target.value)} placeholder="192.168.1.20" aria-label={tx("To address or name")} spellCheck={false} autoCapitalize="off" className="h-8 w-32 font-mono text-xs" />
                                <datalist id={listId}>{targets.map((item, i) => <option key={i} value={item.value}>{item.label}</option>)}</datalist>
                            </>
                        )}
                        <Button type="submit" size="sm" className="h-8 gap-1.5 text-xs" disabled={!from}><Send className="size-3.5" />{tx("Send")}</Button>
                        <Button type="button" variant="ghost" size="icon" className="size-8" disabled={!run || finished} onClick={() => setPlaying(!playing)} aria-label={playing ? tx("Pause") : tx("Continue")} title={playing ? tx("Pause") : tx("Continue")}>{playing ? <Pause className="size-4" /> : <Play className="size-4" />}</Button>
                        <Button type="button" variant="ghost" size="icon" className="size-8" disabled={!run || finished} onClick={() => run && finish(run)} aria-label={tx("Skip to the result")} title={tx("Skip to the result")}><SkipForward className="size-4" /></Button>
                        <select className={select} aria-label={tx("Speed")} value={speed} onChange={(event) => setSpeed(Number(event.target.value))}>
                            {SPEEDS.map((item) => <option key={item.ms} value={item.ms}>{tx(item.label)}</option>)}
                        </select>
                    </form>
                }
                alerts={
                    outcome && run ? (
                        <div role="status" className={`flex items-start gap-2 rounded-xl border bg-background/95 px-3 py-2 text-xs shadow-sm backdrop-blur ${outcome.ok ? "border-emerald-500/40" : "border-destructive/40"}`}>
                            {outcome.ok ? <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" /> : <AlertTriangle className="size-4 shrink-0 text-destructive" />}
                            <div className="min-w-0">
                                <p>{outcome.ok ? successText(tx, run.action.kind, name(run.action.from), "target" in run.action ? run.action.target : "", outcome) : failureText(tx, outcome.failure!, outcome.at ? name(outcome.at) : "", outcome.ip ?? "")}</p>
                                {run.action.kind === "trace" && outcome.path ? (
                                    <ol className="mt-1 list-decimal pl-5 font-mono text-[11px]">{outcome.path.map((address, i) => <li key={i}>{address ?? tx("no answer")}</li>)}</ol>
                                ) : null}
                            </div>
                            <button type="button" className="shrink-0 rounded p-0.5 hover:bg-accent" aria-label={tx("Close")} onClick={clearRun}><X className="size-3.5" /></button>
                        </div>
                    ) : null
                }
                details={
                    device ? (
                        <DevicePanel
                            key={device.id}
                            device={device}
                            doc={doc}
                            learned={learned}
                            onUpdate={(patch) => updateDevice(device.id, patch)}
                            onDelete={board.remove}
                            onSuggest={() => {
                                const { address, gateway, dns } = suggestAddress(doc, device.id);
                                updateDevice(device.id, { addresses: address ? { eth0: address } : {}, gateway: gateway || undefined, dns: dns || undefined });
                            }}
                            onDhcp={() => start({ kind: "dhcp", from: device.id })}
                        />
                    ) : link ? (
                        <div className="space-y-3 p-3">
                            <h2 className="text-xs font-semibold">{tx("Cable")}</h2>
                            <p className="text-xs">{[link.data!.from, link.data!.to].map((end: string) => `${name(end.split(":")[0])} (${end.split(":")[1]})`).join(" – ")}</p>
                            <Button variant="outline" size="sm" className="w-full gap-1.5" onClick={board.remove}><Trash2 className="size-3.5" />{tx("Delete cable")}</Button>
                        </div>
                    ) : null
                }
                views={[
                    {
                        label: "Check settings",
                        icon: ListChecks,
                        open: showChecks,
                        onToggle: () => setShowChecks(!showChecks),
                        content: (
                            <div className="space-y-2 p-3">
                                <h2 className="text-xs font-semibold">{tx("Check settings")}</h2>
                                {problems.length ? (
                                    <ul className="space-y-1">
                                        {problems.map((problem, i) => (
                                            <li key={i}>
                                                <button type="button" onClick={() => board.select([problem.device])} className="flex w-full gap-1.5 rounded-md px-1 py-1 text-left text-[11px] leading-snug text-amber-700 hover:bg-accent dark:text-amber-400">
                                                    <AlertTriangle className="mt-px size-3.5 shrink-0" />{problemText(tx, problem, name(problem.device))}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="flex gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400"><CheckCircle2 className="size-3.5 shrink-0" />{tx("No mistakes found in the addresses or cables.")}</p>
                                )}
                            </div>
                        ),
                    },
                    { label: "Packet log", icon: ScrollText, open: showLog, onToggle: () => setShowLog(!showLog) },
                ]}
                footer={
                    logOpen ? (
                        <PacketLog
                            hops={run.hops}
                            step={step}
                            name={name}
                            onStep={(next) => {
                                setPlaying(false);
                                setStep(next);
                            }}
                        />
                    ) : null
                }
            >
                <ReactFlow
                    nodes={nodes}
                    edges={edges}
                    onNodesChange={board.handleNodesChange}
                    onEdgesChange={board.onEdgesChange}
                    onConnect={onConnect}
                    nodeTypes={NODE_TYPES}
                    edgeTypes={EDGE_TYPES}
                    connectionMode={ConnectionMode.Loose}
                    connectionRadius={60}
                    snapToGrid
                    snapGrid={[GRID, GRID]}
                    deleteKeyCode={["Backspace", "Delete"]}
                    onInit={board.onInit}
                    minZoom={0.1}
                    maxZoom={3}
                    proOptions={{ hideAttribution: true }}
                    className="bg-transparent"
                >
                    <Background gap={GRID} size={1} />
                </ReactFlow>
            </BoardShell>
        </NetRuntimeContext.Provider>
    );
}
