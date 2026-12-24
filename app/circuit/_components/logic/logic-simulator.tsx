"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import ReactFlow, { Background, ConnectionLineType, ReactFlowProvider, addEdge, type Connection, type Edge, type Node } from "reactflow";
import "reactflow/dist/style.css";
import { toast } from "sonner";
import { Activity, AlertTriangle, Table2 } from "lucide-react";
import { BoardShell } from "@/components/board/board-shell";
import { useText } from "@/components/layout/page-text";
import { GRID, useBoard } from "@/hooks/use-board";
import { nextFreeId } from "@/lib/board/board";
import { downloadJson } from "@/lib/board/download";
import { CIRCUIT_FILE_VERSION } from "@/lib/circuit/analog/document";
import {
    FLIP_FLOP_KINDS,
    GATE_KINDS,
    LOGIC_EXAMPLES,
    PINS,
    POWERED_OFF,
    isFlipFlop,
    isGate,
    isIndicator,
    isInput,
    parseLogicDocument,
    simulateLogic,
    truthTable,
    type LogicDocument,
    type LogicKind,
    type LogicPart,
    type PlacedLogicPart,
    type LogicResult,
    type LogicWire,
} from "@/lib/circuit/logic/logic";
import { SimulationControls, SimulationNotice, type SimStatus } from "../simulation-controls";
import { SelectionPanel, TruthTablePanel } from "./logic-panel";
import { GateSymbol, LOGIC_NODE_TYPES } from "./logic-nodes";
import { LogicRuntimeContext, type LogicNodeData } from "./logic-runtime";
import { SignalEdge } from "./signal-edge";
import { TimingDiagram, type TimingSample, type TimingSignal } from "./timing-diagram";

const EDGE_TYPES = { signal: SignalEdge };
const STORAGE_KEY = "web-circuit-logic";
const PALETTE_GROUPS: { label: string; kinds: LogicKind[] }[] = [
    { label: "Inputs", kinds: ["switch", "button", "clock"] },
    { label: "Gates", kinds: GATE_KINDS },
    { label: "Flip-flops", kinds: FLIP_FLOP_KINDS },
    { label: "Outputs", kinds: ["led", "probe", "seg7"] },
];
const PART_NAMES: Partial<Record<LogicKind, string>> = {
    switch: "Switch",
    button: "Push button",
    clock: "Clock",
    led: "LED",
    probe: "Logic probe",
    seg7: "7-segment",
    dff: "D flip-flop",
    jkff: "JK flip-flop",
    tff: "T flip-flop",
};
const PALETTE_BADGES: Partial<Record<LogicKind, string>> = {
    switch: "IN",
    button: "BTN",
    clock: "CLK",
    led: "LED",
    probe: "1/0",
    seg7: "8.",
    dff: "D",
    jkff: "JK",
    tff: "T",
};
const PALETTE = PALETTE_GROUPS.map((group) => ({
    label: group.label,
    items: group.kinds.map((kind) => ({
        kind,
        name: isGate(kind) ? kind.toUpperCase() : (PART_NAMES[kind] ?? kind),
        symbol: isGate(kind) ? <GateSymbol kind={kind} size={34} /> : <span className="rounded border px-1.5 py-0.5 text-[10px] font-bold">{PALETTE_BADGES[kind]}</span>,
    })),
}));
// Seconds of history the timing diagram shows (it keeps twice that).
const TIMING_WINDOW = 10;

type LogicNodeT = Node<LogicNodeData>;

const nodeType = (kind: LogicKind) => (isGate(kind) ? "gate" : isFlipFlop(kind) ? "flipflop" : kind);

function toFlow(doc: LogicDocument): { nodes: LogicNodeT[]; edges: Edge[] } {
    return {
        nodes: doc.parts.map(({ id, x, y, kind, on, period, label }) => ({
            id,
            type: nodeType(kind),
            position: { x, y },
            data: { kind, ...(on !== undefined && { on }), ...(period !== undefined && { period }), ...(label !== undefined && { label }) },
        })),
        edges: doc.wires.map(({ id, from, to }) => {
            const [source, sourceHandle] = from.split(":");
            const [target, targetHandle] = to.split(":");
            return { id, type: "signal", source, sourceHandle, target, targetHandle };
        }),
    };
}

function toDocument(nodes: LogicNodeT[], edges: Edge[]): LogicDocument {
    return {
        parts: nodes.map((node) => ({ id: node.id, x: Math.round(node.position.x), y: Math.round(node.position.y), ...node.data })),
        wires: edges.map((edge) => ({ id: edge.id, from: `${edge.source}:${edge.sourceHandle}`, to: `${edge.target}:${edge.targetHandle}` })),
    };
}

function toModel(nodes: LogicNodeT[], edges: Edge[]): { parts: LogicPart[]; wires: LogicWire[] } {
    const { parts, wires } = toDocument(nodes, edges);
    return { parts: parts.map(({ id, kind, on, period, label }) => ({ id, kind, on, period, label })), wires };
}

function newPartData(kind: LogicKind, nodes: LogicNodeT[]): LogicNodeData {
    const labels = new Set(nodes.map((node) => node.data.label));
    const firstFree = (candidates: string[]) => candidates.find((label) => !labels.has(label));
    const numbered = (prefix: string) => firstFree(Array.from({ length: 50 }, (_, i) => `${prefix}${i + 1}`));
    if (kind === "switch" || kind === "button") return { kind, on: false, label: firstFree([..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"]) ?? "IN" };
    if (kind === "led") return { kind, label: numbered("Y") };
    if (kind === "probe") return { kind, label: numbered("P") };
    if (kind === "seg7") return { kind, label: numbered("DISP") };
    if (isFlipFlop(kind)) return { kind, label: numbered("FF") };
    if (kind === "clock") return { kind, period: 1, label: firstFree(["CLK", "CLK2", "CLK3", "CLK4"]) ?? "CLK" };
    return { kind };
}

const idPrefix = (kind: LogicKind) => (kind === "switch" ? "sw" : kind === "clock" ? "clk" : kind);

// A push button is only on while pressed, so that is neither saved nor undone.
const settled = (part: PlacedLogicPart): PlacedLogicPart => (part.kind === "button" ? { ...part, on: false } : part);

export function LogicSimulator({ modes }: { modes: ReactNode }) {
    return (
        <ReactFlowProvider>
            <LogicSimulatorInner modes={modes} />
        </ReactFlowProvider>
    );
}

function LogicSimulatorInner({ modes }: { modes: ReactNode }) {
    const tx = useText();
    const resetRef = useRef<() => void>(() => {});
    const board = useBoard<LogicNodeData, PlacedLogicPart, LogicWire>({
        storageKey: STORAGE_KEY,
        initial: LOGIC_EXAMPLES[1].circuit,
        parse: parseLogicDocument,
        toFlow,
        toDocument,
        settled,
        onLoad: useCallback(() => resetRef.current(), []),
        fitPadding: 0.4,
    });
    const { nodes, edges, setNodes, setEdges, load } = board;
    const [showTable, setShowTable] = useState(true);

    // --- Simulation
    const modelKey = useMemo(() => JSON.stringify(toModel(nodes, edges)), [nodes, edges]);
    const model = useMemo(() => JSON.parse(modelKey) as { parts: LogicPart[]; wires: LogicWire[] }, [modelKey]);
    const clockKey = JSON.stringify(model.parts.filter((part) => part.kind === "clock").map((part) => [part.id, part.period ?? 1]));

    const [status, setStatus] = useState<SimStatus>("running");

    // Clock time only advances while running, so pausing holds every clock.
    const [clockValues, setClockValues] = useState<Record<string, boolean>>({});
    const [showTiming, setShowTiming] = useState(false);
    const [timing, setTiming] = useState<TimingSample[]>([]);
    const [timingNow, setTimingNow] = useState(0);
    const clockTime = useRef(0);
    useEffect(() => {
        const clocks = JSON.parse(clockKey) as [string, number][];
        if (status !== "running") return;
        let last = performance.now();
        const timer = window.setInterval(() => {
            const now = performance.now();
            clockTime.current += (now - last) / 1000;
            last = now;
            if (showTiming) setTimingNow(clockTime.current);
            if (clocks.length === 0) return;
            const next = Object.fromEntries(clocks.map(([id, period]) => [id, Math.floor(clockTime.current / (period / 2)) % 2 === 1]));
            setClockValues((previous) => (clocks.every(([id]) => previous[id] === next[id]) ? previous : next));
        }, 50);
        return () => window.clearInterval(timer);
    }, [clockKey, status, showTiming]);

    // Each update settles from the previous outputs, so latches keep state.
    // Nothing is recomputed while paused; stopped shows everything off.
    const [result, setResult] = useState<LogicResult>(() => simulateLogic(model.parts, model.wires));
    useEffect(() => {
        if (status !== "running") return;
        setResult((previous) => simulateLogic(model.parts, model.wires, clockValues, previous));
    }, [model, clockValues, status]);

    // Logic analyzer: a sample of every traced signal each time the result changes.
    useEffect(() => {
        if (status !== "running") return;
        const values: Record<string, boolean> = { ...result.outputs };
        for (const [id, value] of Object.entries(result.leds)) values[`led:${id}`] = value;
        const time = clockTime.current;
        setTiming((samples) => [...samples.filter((sample) => sample.time >= time - TIMING_WINDOW * 2), { time, values }]);
    }, [result, status]);
    const timingSignals = useMemo<TimingSignal[]>(
        () =>
            model.parts.flatMap((part) => {
                const label = part.label || part.id.toUpperCase();
                if (isInput(part.kind)) return [{ key: `${part.id}:out`, label }];
                if (isFlipFlop(part.kind)) return [{ key: `${part.id}:out`, label: `${label}.Q` }];
                if (isIndicator(part.kind)) return [{ key: `led:${part.id}`, label }];
                return [];
            }),
        [model]
    );
    const shownResult = status === "stopped" ? POWERED_OFF : result;

    const runSimulation = () => setStatus("running");
    const pauseSimulation = () => setStatus((current) => (current === "running" ? "paused" : current));
    // Stop is "power off": clocks reset and latches forget.
    const stopSimulation = () => {
        clockTime.current = 0;
        setClockValues({});
        setResult(POWERED_OFF);
        setTiming([]);
        setTimingNow(0);
        setStatus("stopped");
    };

    const table = useMemo(() => truthTable(model.parts, model.wires), [model]);
    const currentInputs = model.parts.filter((part) => part.kind === "switch" || part.kind === "button").map((part) => Boolean(part.on));

    // --- Editing
    useEffect(() => {
        // A new circuit starts powered up fresh: part ids get reused between
        // circuits, so old flip-flop memory and traces must not carry over.
        resetRef.current = () => {
            setResult(POWERED_OFF);
            setTiming([]);
        };
    }, []);

    const updatePart = useCallback(
        (id: string, patch: Partial<LogicNodeData>) => {
            setNodes((current) =>
                current.map((node) =>
                    node.id === id ? { ...node, type: nodeType(patch.kind ?? node.data.kind), data: { ...node.data, ...patch } } : node
                )
            );
            // A NOT gate has a single input.
            // Single-input gates (NOT, buffer) drop the wire on their second input.
            if (patch.kind && PINS[patch.kind].inputs.length === 1) {
                setEdges((current) => current.filter((edge) => !(edge.target === id && edge.targetHandle === "in1")));
            }
        },
        [setNodes, setEdges]
    );

    const toggleSwitch = useCallback(
        (id: string) => setNodes((current) => current.map((node) => (node.id === id ? { ...node, data: { ...node.data, on: !node.data.on } } : node))),
        [setNodes]
    );

    const addPart = (kind: string, at?: { x: number; y: number }) => {
        const part = kind as LogicKind;
        const position = board.place(80, at);
        setNodes((current) => [
            ...current.map((node) => (node.selected ? { ...node, selected: false } : node)),
            { id: nextFreeId(idPrefix(part), current.map((node) => node.id)), type: nodeType(part), position, selected: true, data: newPartData(part, current) },
        ]);
    };

    // An input takes one wire; connecting a new one replaces the old.
    const onConnect = useCallback(
        (connection: Connection) => {
            if (!connection.source || !connection.target || !connection.targetHandle) return;
            setEdges((current) =>
                addEdge(
                    { ...connection, id: `w-${crypto.randomUUID().slice(0, 8)}`, type: "signal" },
                    current.filter((edge) => !(edge.target === connection.target && edge.targetHandle === connection.targetHandle))
                )
            );
        },
        [setEdges]
    );

    const clearCircuit = () => {
        const previous = board.doc;
        load({ parts: [], wires: [] });
        toast(tx("Circuit cleared"), { action: { label: tx("Undo"), onClick: () => load(previous) } });
    };

    const openCircuit = async (file: File) => {
        try {
            const json = JSON.parse(await file.text());
            if (json?.mode === "analog") throw new Error("This is an analog circuit. Open it from the Analog tab.");
            load(parseLogicDocument(json));
            toast.success(tx("Opened {0}", file.name));
        } catch (error) {
            toast.error(tx("Couldn't open that file"), { description: error instanceof Error ? tx(error.message) : String(error) });
        }
    };

    const setPressed = useCallback(
        (id: string, pressed: boolean) => setNodes((current) => current.map((node) => (node.id === id ? { ...node, data: { ...node.data, on: pressed } } : node))),
        [setNodes]
    );

    const runtime = useMemo(() => ({ result: shownResult, toggleSwitch, setPressed }), [shownResult, toggleSwitch, setPressed]);
    const chosen = nodes.filter((node) => node.selected);
    const selectedNode = chosen.length === 1 ? chosen[0] : undefined;
    const selectedEdge = edges.find((edge) => edge.selected);

    return (
        <LogicRuntimeContext.Provider value={runtime}>
            <BoardShell
                board={board}
                empty={!nodes.length}
                emptyText="Add a part and wire it up"
                palette={PALETTE}
                onAdd={addPart}
                examples={LOGIC_EXAMPLES}
                onExample={(id) => load(LOGIC_EXAMPLES.find((example) => example.id === id)!.circuit)}
                onOpen={(file) => void openCircuit(file)}
                onSave={() => downloadJson({ version: CIRCUIT_FILE_VERSION, mode: "logic", ...board.doc }, "logic-circuit.json")}
                onClear={clearCircuit}
                fileName="logic-circuit"
                keys={{ " ": () => (status === "running" ? pauseSimulation() : runSimulation()) }}
                keyHelp={[["Run or pause", "Space"]]}
                controls={
                    <>
                        {modes}
                        <SimulationControls status={status} onRun={runSimulation} onPause={pauseSimulation} onStop={stopSimulation} />
                    </>
                }
                alerts={
                    <>
                        {!shownResult.stable && (
                            <p role="alert" className="flex gap-2 rounded-xl border border-destructive/40 bg-background/95 px-3 py-2 text-xs text-destructive shadow-sm backdrop-blur">
                                <AlertTriangle className="size-4 shrink-0" />
                                {tx("This circuit oscillates: a feedback loop never settles (for example a NOT gate wired to its own input).")}
                            </p>
                        )}
                        <SimulationNotice status={status} />
                    </>
                }
                details={
                    selectedNode || (selectedEdge && !chosen.length) ? (
                        <SelectionPanel
                            part={
                                selectedNode && {
                                    id: selectedNode.id,
                                    data: selectedNode.data,
                                    value: isIndicator(selectedNode.data.kind)
                                        ? Boolean(shownResult.leds[selectedNode.id])
                                        : Boolean(shownResult.outputs[`${selectedNode.id}:out`]),
                                    display: shownResult.displays[selectedNode.id],
                                }
                            }
                            wire={selectedEdge && { id: selectedEdge.id, value: Boolean(shownResult.wires[selectedEdge.id]) }}
                            onUpdate={(patch) => selectedNode && updatePart(selectedNode.id, patch)}
                            onDelete={board.remove}
                        />
                    ) : null
                }
                views={[
                    { label: "Truth table", icon: Table2, narrow: !("reason" in table), open: showTable, onToggle: () => setShowTable(!showTable), content: <TruthTablePanel table={table} currentInputs={currentInputs} /> },
                    {
                        label: "Timing diagram",
                        icon: Activity,
                        open: showTiming,
                        onToggle: () => {
                            setTimingNow(clockTime.current);
                            setShowTiming(!showTiming);
                        },
                    },
                ]}
                footer={showTiming ? <TimingDiagram signals={timingSignals} samples={timing} now={timingNow} window={TIMING_WINDOW} /> : null}
            >
                <ReactFlow
                    nodes={nodes}
                    edges={edges}
                    onNodesChange={board.handleNodesChange}
                    onEdgesChange={board.onEdgesChange}
                    onConnect={onConnect}
                    nodeTypes={LOGIC_NODE_TYPES}
                    edgeTypes={EDGE_TYPES}
                    connectionLineType={ConnectionLineType.SmoothStep}
                    connectionRadius={26}
                    defaultEdgeOptions={{ type: "signal" }}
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
        </LogicRuntimeContext.Provider>
    );
}
