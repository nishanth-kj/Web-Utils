"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import ReactFlow, { Background, ConnectionLineType, ConnectionMode, ReactFlowProvider, addEdge, useReactFlow, type Connection, type Edge, type Node, type OnConnectStartParams } from "reactflow";
import "reactflow/dist/style.css";
import { toast } from "sonner";
import { AlertTriangle, Table2 } from "lucide-react";
import { BoardShell } from "@/components/board/board-shell";
import { useText } from "@/components/layout/page-text";
import { GRID, snap, useBoard } from "@/hooks/use-board";
import { nextFreeId } from "@/lib/board/board";
import { downloadJson } from "@/lib/board/download";
import { checkBoard } from "@/lib/circuit/analog/check";
import { ANALOG_EXAMPLES, CIRCUIT_FILE_VERSION, parseCircuitDocument, type CircuitDocument, type PlacedPart } from "@/lib/circuit/analog/document";
import { AC_DEFAULT_FREQUENCY, PALETTE_GROUPS, PART_DEFS, TIME_DEPENDENT, type AnalogKind, type AnalogPart, type Rotation, type Wire } from "@/lib/circuit/analog/parts";
import { DEFAULT_TIME_PER_DIV, ScopeBuffer } from "@/lib/circuit/analog/scope";
import { SHORT_CIRCUIT_CURRENT, initialSimState, solveCircuit, timeStep, type SolveResult } from "@/lib/circuit/analog/solver";
import { formatSI } from "@/lib/circuit/units";
import { cn } from "@/lib/utils";
import { SimulationControls, SimulationNotice, type SimStatus } from "../simulation-controls";
import { PartNode } from "./part-node";
import { PartSymbol } from "./part-symbol";
import { PropertiesPanel } from "./properties-panel";
import { ResultsPanel } from "./results-panel";
import { AnalogRuntimeContext, type PartNodeData } from "./runtime";
import { WireEdge } from "./wire-edge";

const NODE_TYPES = { part: PartNode };
const EDGE_TYPES = { wire: WireEdge };
const STORAGE_KEY = "web-circuit-analog";
// Time the solver may use per screen frame. A big board then runs in slow motion instead of freezing the page.
const FRAME_BUDGET_MS = 9;
// Readings on screen are redrawn 20 times a second: easier to read, and light on big boards.
const REDRAW_MS = 50;
const EMPTY_RESULT: SolveResult = solveCircuit([], [], initialSimState(), 1e-3);
const JOINT_SIZE = GRID * 2;
const PALETTE = PALETTE_GROUPS.map((group) => ({
    label: group.label,
    items: group.kinds.map((kind) => ({ kind, name: PART_DEFS[kind].label, symbol: <PartSymbol kind={kind} size={34} closed /> })),
}));

type PartNodeT = Node<PartNodeData>;

interface CircuitModel {
    parts: AnalogPart[];
    wires: Wire[];
}

function toFlow(doc: CircuitDocument): { nodes: PartNodeT[]; edges: Edge[] } {
    return {
        nodes: doc.parts.map(({ id, x, y, kind, value, rotation, closed, color, position, frequency, timePerDiv, voltsPerDiv }) => ({
            id,
            type: "part",
            position: { x, y },
            // Only the dot of a joint takes clicks, so it never covers the wires around it.
            ...(kind === "junction" && { style: { pointerEvents: "none" as const } }),
            data: {
                kind,
                value,
                rotation,
                ...(closed !== undefined && { closed }),
                ...(color && { color }),
                ...(position !== undefined && { position }),
                ...(frequency !== undefined && { frequency }),
                ...(timePerDiv !== undefined && { timePerDiv }),
                ...(voltsPerDiv !== undefined && { voltsPerDiv }),
            },
        })),
        edges: doc.wires.map(({ id, from, to }) => {
            const [source, sourceHandle] = from.split(":");
            const [target, targetHandle] = to.split(":");
            return { id, type: "wire", source, sourceHandle, target, targetHandle };
        }),
    };
}

function toDocument(nodes: PartNodeT[], edges: Edge[]): CircuitDocument {
    return {
        parts: nodes.map((node) => ({ id: node.id, x: Math.round(node.position.x), y: Math.round(node.position.y), ...node.data })),
        wires: edges.map((edge) => ({ id: edge.id, from: `${edge.source}:${edge.sourceHandle}`, to: `${edge.target}:${edge.targetHandle}` })),
    };
}

// Only what affects the electrical result; dragging a part doesn't change it.
function toModel(nodes: PartNodeT[], edges: Edge[]): CircuitModel {
    const { parts, wires } = toDocument(nodes, edges);
    return {
        parts: parts.map(({ id, kind, value, closed, color, position, frequency }) => ({ id, kind, value, closed, color, position, frequency })),
        wires,
    };
}

// A push button is only held while pressed, so that is neither saved nor undone.
const settled = (part: PlacedPart): PlacedPart => (part.kind === "button" ? { ...part, closed: false } : part);

export function AnalogSimulator({ modes }: { modes: ReactNode }) {
    return (
        <ReactFlowProvider>
            <AnalogSimulatorInner modes={modes} />
        </ReactFlowProvider>
    );
}

function AnalogSimulatorInner({ modes }: { modes: ReactNode }) {
    const tx = useText();
    const { screenToFlowPosition } = useReactFlow();
    const resetRef = useRef<() => void>(() => {});
    const board = useBoard<PartNodeData, PlacedPart, Wire>({
        storageKey: STORAGE_KEY,
        initial: ANALOG_EXAMPLES[0].circuit,
        parse: parseCircuitDocument,
        toFlow,
        toDocument,
        settled,
        onLoad: useCallback(() => resetRef.current(), []),
        // Part labels sit outside the parts' own boxes.
        fitPadding: 0.45,
    });
    const { nodes, edges, setNodes, setEdges, load } = board;
    const [showResults, setShowResults] = useState(false);

    // --- Simulation
    const circuitKey = useMemo(() => JSON.stringify(toModel(nodes, edges)), [nodes, edges]);
    const model = useMemo(() => JSON.parse(circuitKey) as CircuitModel, [circuitKey]);
    // Capacitors and inductors store energy, AC sources and scopes follow the
    // clock, and fuses stay blown: those circuits are stepped in real time.
    // Anything else has no memory and is solved once per change.
    const stateful = model.parts.some((part) => TIME_DEPENDENT.includes(part.kind));

    // Without memory, solve once per change.
    const staticResult = useMemo(
        () => (stateful ? null : solveCircuit(model.parts, model.wires, initialSimState(), timeStep(model.parts))),
        [model, stateful]
    );

    // With capacitors, step simulated time in real time while running.
    const simState = useRef(initialSimState());
    const simTime = useRef(0);
    // One sample per step for each oscilloscope; 12 000 steps at 1 ms covers the
    // widest screen (1 s/div × 10 divisions) with room to spare.
    const [scopeBuffers] = useState(() => new Map<string, ScopeBuffer>());
    const [status, setStatus] = useState<SimStatus>("running");
    const [resetCount, setResetCount] = useState(0);
    const [dynamic, setDynamic] = useState<{ result: SolveResult; time: number } | null>(null);
    // What the canvas shows while paused: the readings at the moment of pausing.
    const [frozen, setFrozen] = useState<SolveResult>(EMPTY_RESULT);

    useEffect(() => {
        if (!stateful || status !== "running") return;
        let frame = 0;
        let last = performance.now();
        let drawn = 0;
        const dt = timeStep(model.parts);
        const tick = (now: number) => {
            const steps = Math.max(1, Math.round(Math.min((now - last) / 1000, 0.05) / dt));
            const deadline = performance.now() + FRAME_BUDGET_MS;
            last = now;
            let result = EMPTY_RESULT;
            const scopes = model.parts.filter((part) => part.kind === "oscilloscope");
            for (let i = 0; i < steps && (i === 0 || performance.now() < deadline); i++) {
                simTime.current += dt;
                result = solveCircuit(model.parts, model.wires, simState.current, dt, simTime.current);
                simState.current = result.state;
                for (const scope of scopes) {
                    if (!scopeBuffers.has(scope.id)) scopeBuffers.set(scope.id, new ScopeBuffer(12_000));
                    scopeBuffers
                        .get(scope.id)!
                        .push(simTime.current, result.terminalVoltages[`${scope.id}:a`] ?? 0, result.terminalVoltages[`${scope.id}:b`] ?? 0);
                }
            }
            if (now - drawn >= REDRAW_MS) {
                drawn = now;
                setDynamic({ result, time: simTime.current });
            }
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [model, stateful, status, resetCount, scopeBuffers]);

    const liveResult = staticResult ?? dynamic?.result ?? EMPTY_RESULT;
    const result = status === "running" ? liveResult : status === "paused" ? frozen : EMPTY_RESULT;

    const resetSimulation = useCallback(() => {
        simState.current = initialSimState();
        simTime.current = 0;
        scopeBuffers.forEach((buffer) => buffer.clear());
        setDynamic(null);
        setResetCount((count) => count + 1);
    }, [scopeBuffers]);

    const runSimulation = () => {
        if (status === "stopped") resetSimulation();
        setStatus("running");
    };
    const pauseSimulation = () => {
        if (status !== "running") return;
        setFrozen(liveResult);
        setStatus("paused");
    };
    // Stop is "power off": no readings, capacitors discharged, clock at 0.
    const stopSimulation = () => {
        resetSimulation();
        setStatus("stopped");
    };

    // --- Editing
    useEffect(() => {
        resetRef.current = () => {
            resetSimulation();
            // Frozen readings belong to the previous circuit.
            setStatus((current) => (current === "paused" ? "running" : current));
        };
    }, [resetSimulation]);

    const updatePart = useCallback(
        (id: string, patch: Partial<PartNodeData>) =>
            setNodes((current) => current.map((node) => (node.id === id ? { ...node, data: { ...node.data, ...patch } } : node))),
        [setNodes]
    );

    const toggleSwitch = useCallback(
        (id: string) =>
            setNodes((current) =>
                current.map((node) => (node.id === id ? { ...node, data: { ...node.data, closed: !node.data.closed } } : node))
            ),
        [setNodes]
    );

    const rotateSelected = useCallback(
        () =>
            setNodes((current) =>
                current.map((node) =>
                    node.selected ? { ...node, data: { ...node.data, rotation: ((node.data.rotation + 90) % 360) as Rotation } } : node
                )
            ),
        [setNodes]
    );

    const newPart = (kind: AnalogKind, position: { x: number; y: number }): PartNodeT => ({
        id: nextFreeId(PART_DEFS[kind].prefix, nodes.map((node) => node.id)),
        type: "part",
        position,
        ...(kind === "junction" && { style: { pointerEvents: "none" as const } }),
        selected: kind !== "junction",
        data: {
            kind,
            value: PART_DEFS[kind].defaultValue,
            rotation: 0,
            ...(kind === "switch" && { closed: true }),
            ...(kind === "button" && { closed: false }),
            ...(kind === "led" && { color: "red" as const }),
            ...(kind === "potentiometer" && { position: 0.5 }),
            ...(kind === "ac" && { frequency: AC_DEFAULT_FREQUENCY }),
            ...(kind === "oscilloscope" && { timePerDiv: DEFAULT_TIME_PER_DIV }),
        },
    });

    const addPart = (kind: string, at?: { x: number; y: number }) => {
        const part = newPart(kind as AnalogKind, board.place(kind === "junction" ? JOINT_SIZE : 80, at));
        setNodes((current) => [...current.map((node) => (node.selected ? { ...node, selected: false } : node)), part]);
    };

    const wireBetween = (from: { source: string; sourceHandle?: string | null }, to: { target: string; targetHandle?: string | null }): Edge => ({
        id: `w-${crypto.randomUUID().slice(0, 8)}`,
        type: "wire",
        source: from.source,
        sourceHandle: from.sourceHandle,
        target: to.target,
        targetHandle: to.targetHandle,
    });

    const onConnect = (connection: Connection) => {
        const { source, target, sourceHandle, targetHandle } = connection;
        pulling.current = null;
        if (!source || !target || (source === target && sourceHandle === targetHandle)) return;
        // Already joined, in either direction.
        const same = (edge: Edge) =>
            (edge.source === source && edge.sourceHandle === sourceHandle && edge.target === target && edge.targetHandle === targetHandle) ||
            (edge.source === target && edge.sourceHandle === targetHandle && edge.target === source && edge.targetHandle === sourceHandle);
        setEdges((current) => (current.some(same) ? current : addEdge(wireBetween({ source, sourceHandle }, { target, targetHandle }), current)));
    };

    /** Puts a joint on a wire, and optionally wires a terminal to it. */
    const splitWire = (id: string, at: { x: number; y: number }, terminal?: OnConnectStartParams) => {
        const wire = edges.find((edge) => edge.id === id);
        if (!wire) return;
        const point = screenToFlowPosition(at);
        const joint = newPart("junction", { x: snap(point.x) - GRID, y: snap(point.y) - GRID });
        const end = { target: joint.id, targetHandle: "a" };
        setNodes((current) => [...current, joint]);
        setEdges((current) => [
            ...current.filter((edge) => edge.id !== id),
            wireBetween(wire, end),
            wireBetween({ source: joint.id, sourceHandle: "a" }, wire),
            ...(terminal?.nodeId ? [wireBetween({ source: terminal.nodeId, sourceHandle: terminal.handleId }, end)] : []),
        ]);
    };

    // A new wire can end on another wire: a joint is added where it lands.
    const pulling = useRef<OnConnectStartParams | null>(null);
    const onConnectEnd = (event: MouseEvent | TouchEvent) => {
        const terminal = pulling.current;
        pulling.current = null;
        if (!terminal?.nodeId) return;
        const at = "changedTouches" in event ? event.changedTouches[0] : event;
        const under = document.elementsFromPoint(at.clientX, at.clientY).map((element) => element.closest(".react-flow__edge")?.getAttribute("data-testid"));
        const wireId = under.find((testId) => testId)?.replace("rf__edge-", "");
        const wire = edges.find((edge) => edge.id === wireId);
        if (wire && wire.source !== terminal.nodeId && wire.target !== terminal.nodeId) splitWire(wire.id, { x: at.clientX, y: at.clientY }, terminal);
    };

    const clearCircuit = () => {
        const previous = board.doc;
        load({ parts: [], wires: [] });
        toast(tx("Circuit cleared"), { action: { label: tx("Undo"), onClick: () => load(previous) } });
    };

    const saveCircuit = () => {
        downloadJson({ version: CIRCUIT_FILE_VERSION, mode: "analog", ...board.doc }, "circuit.json");
    };

    const openCircuit = async (file: File) => {
        try {
            const json = JSON.parse(await file.text());
            if (json?.mode === "logic") throw new Error("This is a logic circuit. Open it from the Logic tab.");
            load(parseCircuitDocument(json));
            toast.success(tx("Opened {0}", file.name));
        } catch (error) {
            toast.error(tx("Couldn't open that file"), { description: error instanceof Error ? tx(error.message) : String(error) });
        }
    };

    const replaceFuse = useCallback((id: string) => {
        const blownFuses = { ...simState.current.blownFuses };
        delete blownFuses[id];
        simState.current = { ...simState.current, blownFuses };
    }, []);

    const runtime = useMemo(
        () => ({ result, toggleSwitch, updatePart, scopes: scopeBuffers }),
        [result, toggleSwitch, updatePart, scopeBuffers]
    );
    const chosen = nodes.filter((node) => node.selected);
    const selectedNode = chosen.length === 1 ? chosen[0] : undefined;
    const selectedEdge = edges.find((edge) => edge.selected);
    const batteryCurrent = Math.max(0, ...model.parts.filter((p) => p.kind === "battery" || p.kind === "ac").map((p) => Math.abs(result.readings[p.id]?.current ?? 0)));

    const problems = useMemo(() => (status === "stopped" ? [] : checkBoard(model.parts, model.wires, result)), [model, result, status]);
    const warning = "flex gap-2 rounded-xl border border-destructive/40 bg-background/95 px-3 py-2 text-xs text-destructive shadow-sm backdrop-blur";

    return (
        <AnalogRuntimeContext.Provider value={runtime}>
            <BoardShell
                board={board}
                empty={!nodes.length}
                emptyText="Add a part and wire it up"
                palette={PALETTE}
                onAdd={addPart}
                examples={ANALOG_EXAMPLES}
                onExample={(id) => load(ANALOG_EXAMPLES.find((example) => example.id === id)!.circuit)}
                onOpen={(file) => void openCircuit(file)}
                onSave={saveCircuit}
                onClear={clearCircuit}
                fileName="circuit"
                keys={{ r: rotateSelected, " ": () => (status === "running" ? pauseSimulation() : runSimulation()) }}
                keyHelp={[
                    ["Rotate", "R"],
                    ["Run or pause", "Space"],
                    ["Join a wire to another wire", "Drop it on the wire"],
                    ["Bend a wire", "Double-click it, then drag the joint"],
                ]}
                controls={
                    <>
                        {modes}
                        <SimulationControls
                            status={status}
                            onRun={runSimulation}
                            onPause={pauseSimulation}
                            onStop={stopSimulation}
                            detail={stateful ? `t = ${(dynamic?.time ?? 0).toFixed(1)} s` : undefined}
                        />
                    </>
                }
                alerts={
                    <>
                        {result.shortCircuit && (
                            <p role="alert" className={warning}>
                                <AlertTriangle className="size-4 shrink-0" />
                                <span>{tx("Short circuit: {0} is flowing from the source (over {1} A). Put a load such as a resistor in the loop.", formatSI(batteryCurrent, "A"), SHORT_CIRCUIT_CURRENT)}</span>
                            </p>
                        )}
                        {result.overloadedLeds.length > 0 && (
                            <p role="alert" className={warning}>
                                <AlertTriangle className="size-4 shrink-0" />
                                <span>{tx("Too much current for {0}. Add a resistor in series (about 330 Ω for 9 V).", result.overloadedLeds.map((id) => id.toUpperCase()).join(", "))}</span>
                            </p>
                        )}
                        <SimulationNotice status={status} />
                    </>
                }
                details={
                    selectedNode || (selectedEdge && !chosen.length) ? (
                        <PropertiesPanel
                            part={selectedNode && { id: selectedNode.id, data: selectedNode.data, reading: result.readings[selectedNode.id] }}
                            wire={selectedEdge && { id: selectedEdge.id, current: result.wireCurrents[selectedEdge.id] ?? 0, voltage: result.terminalVoltages[`${selectedEdge.source}:${selectedEdge.sourceHandle}`] ?? 0 }}
                            onUpdate={(patch) => selectedNode && updatePart(selectedNode.id, patch)}
                            onRotate={rotateSelected}
                            onDelete={board.remove}
                            onReplaceFuse={replaceFuse}
                        />
                    ) : null
                }
                views={[
                    {
                        label: "Results",
                        icon: Table2,
                        open: showResults,
                        onToggle: () => setShowResults(!showResults),
                        content: <ResultsPanel parts={model.parts} result={result} problems={problems} onSelect={(id) => board.select([id])} />,
                    },
                ]}
            >
                <ReactFlow
                    nodes={nodes}
                    edges={edges}
                    onNodesChange={board.handleNodesChange}
                    onEdgesChange={board.onEdgesChange}
                    onConnect={onConnect}
                    onConnectStart={(_, params) => {
                        pulling.current = params;
                    }}
                    onConnectEnd={onConnectEnd}
                    onEdgeDoubleClick={(event, edge) => splitWire(edge.id, { x: event.clientX, y: event.clientY })}
                    nodeTypes={NODE_TYPES}
                    edgeTypes={EDGE_TYPES}
                    connectionMode={ConnectionMode.Loose}
                    connectionLineType={ConnectionLineType.Step}
                    connectionRadius={26}
                    zoomOnDoubleClick={false}
                    snapToGrid
                    snapGrid={[GRID, GRID]}
                    deleteKeyCode={["Backspace", "Delete"]}
                    onInit={board.onInit}
                    minZoom={0.1}
                    maxZoom={3}
                    proOptions={{ hideAttribution: true }}
                    className={cn("bg-transparent", status === "paused" && "circuit-paused")}
                >
                    <Background gap={GRID} size={1} />
                </ReactFlow>
            </BoardShell>
        </AnalogRuntimeContext.Provider>
    );
}
