"use client";

import { memo, useContext } from "react";
import { BaseEdge, Position, getSmoothStepPath, useStore, type EdgeProps } from "reactflow";
import { AnalogRuntimeContext } from "./runtime";

// Below this the wire is drawn as carrying no current.
const MIN_VISIBLE_CURRENT = 1e-6;

/** The middle of a wire joint as "x,y", or null for any other part. */
const useJoint = (id: string) =>
    useStore((state) => {
        const node = state.nodeInternals.get(id);
        if (node?.data.kind !== "junction") return null;
        const { x, y } = node.positionAbsolute ?? node.position;
        return `${x + 20},${y + 20}`;
    });

/**
 * The side of a joint that a wire leaves from. A part's wire arrives along its own
 * direction, so leaving across it gives a single corner.
 */
function facing(from: { x: number; y: number }, to: { x: number; y: number }, arriving?: Position): Position {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const vertical = arriving === Position.Top || arriving === Position.Bottom;
    if (arriving ? (vertical ? dx !== 0 : dy === 0) : Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? Position.Right : Position.Left;
    return dy >= 0 ? Position.Bottom : Position.Top;
}

function WireEdgeImpl({ id, source, target, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, selected }: EdgeProps) {
    const runtime = useContext(AnalogRuntimeContext);
    const current = runtime?.result.wireCurrents[id] ?? 0;

    // A joint has no side of its own: its wires leave toward the other end.
    const point = (joint: string | null, x: number, y: number) => {
        if (!joint) return { x, y };
        const [jx, jy] = joint.split(",").map(Number);
        return { x: jx, y: jy };
    };
    const sourceJoint = useJoint(source);
    const targetJoint = useJoint(target);
    const from = point(sourceJoint, sourceX, sourceY);
    const to = point(targetJoint, targetX, targetY);
    const [path] = getSmoothStepPath({
        sourceX: from.x,
        sourceY: from.y,
        sourcePosition: sourceJoint ? facing(from, to, targetJoint ? undefined : targetPosition) : sourcePosition,
        targetX: to.x,
        targetY: to.y,
        targetPosition: targetJoint ? facing(to, from, sourceJoint ? undefined : sourcePosition) : targetPosition,
        borderRadius: 0,
        offset: sourceJoint || targetJoint ? 0 : 16,
    });

    const magnitude = Math.abs(current);
    // Faster dashes for more current: about 2 s per cycle at 1 mA, 0.7 s at 1 A.
    const duration = Math.min(3, Math.max(0.25, 2.2 - 0.5 * Math.log10(magnitude * 1000)));

    return (
        <>
            <BaseEdge
                id={id}
                path={path}
                interactionWidth={18}
                style={{ stroke: selected ? "var(--primary)" : "var(--muted-foreground)", strokeWidth: selected ? 3 : 2 }}
            />
            {magnitude > MIN_VISIBLE_CURRENT && (
                <path
                    d={path}
                    fill="none"
                    className="circuit-flow pointer-events-none text-amber-500"
                    stroke="currentColor"
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeDasharray="4 10"
                    // Current runs from the wire's source terminal to its target when positive.
                    style={{ animationDuration: `${duration}s`, animationDirection: current > 0 ? "normal" : "reverse" }}
                />
            )}
        </>
    );
}

export const WireEdge = memo(WireEdgeImpl);
