"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getNodesBounds, getViewportForBounds, useEdgesState, useNodesState, useReactFlow, type Edge, type Node, type NodeChange } from "reactflow";
import { boardKey, copyParts, pasteParts, type BoardDocument, type BoardPart, type BoardWire } from "@/lib/board/board";
import { record, redo as redoStep, startHistory, undo as undoStep, type History } from "@/lib/board/history";

export const GRID = 20;
export const snap = (value: number) => Math.round(value / GRID) * GRID;

interface BoardOptions<D, P extends BoardPart, W extends BoardWire> {
    storageKey: string;
    initial: BoardDocument<P, W>;
    /** Checks a saved or opened board, or throws. */
    parse: (input: unknown) => BoardDocument<P, W>;
    toFlow: (doc: BoardDocument<P, W>) => { nodes: Node<D>[]; edges: Edge[] };
    toDocument: (nodes: Node<D>[], edges: Edge[]) => BoardDocument<P, W>;
    /** Drops what shouldn't be saved or undone, such as a push button being held. */
    settled?: (part: P) => P;
    /** A different board was loaded: forget simulation memory. */
    onLoad?: () => void;
    fitPadding?: number;
}

/** How much of each edge the floating panels cover. */
function panelSpace(canvas: HTMLElement) {
    const footer = canvas.parentElement?.querySelector<HTMLElement>("[data-board-footer]")?.offsetHeight ?? 0;
    const sides = canvas.clientWidth >= 768 ? { left: 224, right: 268, top: 72 } : { left: 0, right: 0, top: 112 };
    return { ...sides, bottom: 64 + footer };
}

/** The editing side of a board: parts, wires, undo, copy and paste, saving in the browser and picture export. */
export function useBoard<D, P extends BoardPart, W extends BoardWire = BoardWire>(options: BoardOptions<D, P, W>) {
    const { storageKey, initial, parse, toFlow, toDocument, settled, onLoad, fitPadding = 0.3 } = options;
    const start = useMemo(() => toFlow(initial), [initial, toFlow]);
    const [nodes, setNodes, onNodesChange] = useNodesState<D>(start.nodes);
    const [edges, setEdges, onEdgesChange] = useEdgesState(start.edges);
    const { getNodes, setViewport, screenToFlowPosition } = useReactFlow();
    const canvasRef = useRef<HTMLDivElement>(null);
    /** Shows the whole board in the space the floating panels leave free. False when its parts have no size yet. */
    const fitBoard = useCallback(
        (duration = 0) => {
            const canvas = canvasRef.current;
            const all = getNodes().filter((node) => node.width && node.height);
            if (!canvas || !all.length || all.length < getNodes().length) return false;
            const space = panelSpace(canvas);
            const view = getViewportForBounds(getNodesBounds(all), canvas.clientWidth - space.left, canvas.clientHeight - space.top - space.bottom, 0.1, 1.5, fitPadding);
            setViewport({ x: view.x + space.left, y: view.y + space.top, zoom: view.zoom }, { duration });
            return true;
        },
        [getNodes, setViewport, fitPadding],
    );

    // Fit once newly loaded parts have been measured: right after setNodes the bounds are
    // still the previous board's. The timer covers parts that kept their ids and sizes.
    const fitPending = useRef(false);
    const fitLoaded = useCallback(() => {
        if (fitPending.current && fitBoard()) fitPending.current = false;
    }, [fitBoard]);
    const requestFit = useCallback(() => {
        fitPending.current = true;
        window.setTimeout(fitLoaded, 200);
    }, [fitLoaded]);
    const handleNodesChange = useCallback(
        (changes: NodeChange[]) => {
            onNodesChange(changes);
            if (fitPending.current && changes.some((change) => change.type === "dimensions")) requestAnimationFrame(fitLoaded);
        },
        [onNodesChange, fitLoaded],
    );

    const doc = useMemo(() => {
        const full = toDocument(nodes, edges);
        return settled ? { ...full, parts: full.parts.map(settled) } : full;
    }, [nodes, edges, toDocument, settled]);
    const key = useMemo(() => boardKey(doc), [doc]);

    const show = useCallback(
        (next: BoardDocument<P, W>, selected: string[] = []) => {
            const flow = toFlow(next);
            const chosen = new Set(selected);
            setNodes(chosen.size ? flow.nodes.map((node) => ({ ...node, selected: chosen.has(node.id) })) : flow.nodes);
            setEdges(flow.edges);
        },
        [toFlow, setNodes, setEdges],
    );

    // --- Undo: one step per settled change; a drag counts once, when it ends.
    const [history, setHistory] = useState<History>(() => startHistory(key));
    const dragging = nodes.some((node) => node.dragging);
    useEffect(() => {
        if (dragging) return;
        const timer = window.setTimeout(() => setHistory((current) => record(current, key)), 200);
        return () => window.clearTimeout(timer);
    }, [key, dragging]);
    const step = useCallback(
        (move: (history: History) => History) => {
            const next = move(record(history, key));
            setHistory(next);
            if (next.present !== key) show(JSON.parse(next.present) as BoardDocument<P, W>);
        },
        [history, key, show],
    );
    const undo = useCallback(() => step(undoStep), [step]);
    const redo = useCallback(() => step(redoStep), [step]);

    const load = useCallback(
        (next: BoardDocument<P, W>) => {
            show(next);
            onLoad?.();
            requestFit();
        },
        [show, onLoad, requestFit],
    );

    // --- Saved in this browser
    const restored = useRef(false);
    useEffect(() => {
        if (restored.current) return;
        restored.current = true;
        try {
            const saved = localStorage.getItem(storageKey) ?? sessionStorage.getItem(storageKey);
            if (!saved) return;
            const next = parse(JSON.parse(saved));
            show(next);
            setHistory(startHistory(boardKey(settled ? { ...next, parts: next.parts.map(settled) } : next)));
            requestFit();
        } catch {
            // Unreadable or blocked storage: keep the starting board.
        }
    }, [storageKey, parse, show, settled, requestFit]);
    useEffect(() => {
        const timer = window.setTimeout(() => {
            try {
                localStorage.setItem(storageKey, key);
            } catch {
                // Storage full or blocked: the board still works.
            }
        }, 400);
        return () => window.clearTimeout(timer);
    }, [storageKey, key]);

    // --- Selection
    const copied = useRef<BoardDocument<P, W> | null>(null);
    const pastes = useRef(0);
    const selectedIds = useMemo(() => new Set(nodes.filter((node) => node.selected).map((node) => node.id)), [nodes]);
    const copy = useCallback(() => {
        if (!selectedIds.size) return false;
        copied.current = copyParts(doc, selectedIds);
        pastes.current = 0;
        return true;
    }, [doc, selectedIds]);
    const pasteDocument = useCallback(
        (part: BoardDocument<P, W>, distance: number) => {
            const next = pasteParts(doc, part, { x: distance, y: distance });
            show(next.doc, next.added);
        },
        [doc, show],
    );
    const paste = useCallback(() => {
        if (copied.current) pasteDocument(copied.current, GRID * 2 * ++pastes.current);
    }, [pasteDocument]);
    const duplicate = useCallback(() => {
        if (selectedIds.size) pasteDocument(copyParts(doc, selectedIds), GRID * 2);
    }, [doc, selectedIds, pasteDocument]);
    const remove = useCallback(() => {
        setNodes((current) => current.filter((node) => !node.selected));
        setEdges((current) => current.filter((edge) => !edge.selected && !selectedIds.has(edge.source) && !selectedIds.has(edge.target)));
    }, [selectedIds, setNodes, setEdges]);
    const cut = useCallback(() => {
        if (copy()) remove();
    }, [copy, remove]);
    const select = useCallback(
        (ids: "all" | string[]) => {
            setNodes((current) => current.map((node) => ({ ...node, selected: ids === "all" || ids.includes(node.id) })));
            setEdges((current) => current.map((edge) => (edge.selected ? { ...edge, selected: false } : edge)));
        },
        [setNodes, setEdges],
    );

    /** Where a new part goes: under the pointer, or a free spot near the middle of the view. */
    const place = useCallback(
        (size: number, at?: { x: number; y: number }) => {
            const centred = (point: { x: number; y: number }) => ({ x: snap(point.x - size / 2), y: snap(point.y - size / 2) });
            const canvas = canvasRef.current;
            if (at) return centred(screenToFlowPosition(at));
            if (!canvas) return { x: 0, y: 0 };
            // The free spot nearest the middle of what can be seen, or just outside it when that is full.
            const rect = canvas.getBoundingClientRect();
            const space = panelSpace(canvas);
            const min = screenToFlowPosition({ x: rect.left + space.left, y: rect.top + space.top });
            const max = screenToFlowPosition({ x: rect.right - space.right, y: rect.bottom - space.bottom });
            const middle = centred({ x: (min.x + max.x) / 2, y: (min.y + max.y) / 2 });
            const taken = (x: number, y: number) => nodes.some((node) => Math.abs(node.position.x - x) < size && Math.abs(node.position.y - y) < size);
            const seen = (x: number, y: number) => x >= min.x && y >= min.y && x + size <= max.x && y + size <= max.y;
            const reach = 20;
            const spots: { x: number; y: number; cost: number }[] = [];
            for (let i = -reach; i <= reach; i++) {
                for (let j = -reach; j <= reach; j++) {
                    const x = middle.x + i * GRID * 2;
                    const y = middle.y + j * GRID * 2;
                    if (!taken(x, y)) spots.push({ x, y, cost: Math.hypot(i, j) + (seen(x, y) ? 0 : 1000) });
                }
            }
            if (!spots.length) return { x: Math.max(...nodes.map((node) => node.position.x)) + size + GRID, y: middle.y };
            const best = spots.reduce((a, b) => (b.cost < a.cost ? b : a));
            return { x: best.x, y: best.y };
        },
        [nodes, screenToFlowPosition],
    );

    /** The whole board as a PNG, without the dots used for wiring. */
    const picture = useCallback(async () => {
        const viewport = canvasRef.current?.querySelector<HTMLElement>(".react-flow__viewport");
        if (!viewport || !nodes.length) return null;
        const { toPng } = await import("html-to-image");
        const bounds = getNodesBounds(nodes);
        const margin = 100;
        const width = Math.ceil(bounds.width + margin * 2);
        const height = Math.ceil(bounds.height + margin * 2);
        return toPng(viewport, {
            backgroundColor: getComputedStyle(document.body).backgroundColor,
            width,
            height,
            pixelRatio: Math.min(2, 8000 / Math.max(width, height)),
            style: { width: `${width}px`, height: `${height}px`, transform: `translate(${margin - bounds.x}px, ${margin - bounds.y}px) scale(1)` },
            filter: (element) => !(element instanceof Element && element.classList.contains("react-flow__handle")),
        });
    }, [nodes]);

    return {
        nodes, edges, setNodes, setEdges, handleNodesChange, onEdgesChange, canvasRef, doc, selectedIds,
        canUndo: history.past.length > 0 || key !== history.present,
        canRedo: history.future.length > 0 && key === history.present,
        undo, redo, load, copy, cut, paste, duplicate, remove, select, place, picture,
        fit: useCallback(() => void fitBoard(200), [fitBoard]),
        /** Once the canvas is ready. */
        onInit: requestFit,
    };
}

/** The parts of a board that its toolbar, menu and shortcuts use. */
export type BoardActions = Pick<
    ReturnType<typeof useBoard>,
    "canUndo" | "canRedo" | "undo" | "redo" | "copy" | "cut" | "paste" | "duplicate" | "remove" | "fit" | "picture" | "canvasRef"
> & { select: (ids: "all" | string[]) => void };
