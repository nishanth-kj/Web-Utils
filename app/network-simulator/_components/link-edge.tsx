"use client";

import { memo, useContext, type CSSProperties } from "react";
import { BaseEdge, useStore, type EdgeProps } from "reactflow";
import { ICON_CENTRE, NODE_WIDTH } from "./device-node";
import { NetRuntimeContext, PROTOCOL_COLORS } from "./runtime";

const useCentre = (id: string) =>
    useStore((state) => {
        const node = state.nodeInternals.get(id);
        const { x, y } = node?.positionAbsolute ?? node?.position ?? { x: 0, y: 0 };
        return `${x + NODE_WIDTH / 2},${y + ICON_CENTRE},${node?.data.kind === "ap" ? 1 : 0}`;
    });

function LinkEdgeImpl({ id, source, target, selected }: EdgeProps) {
    const { moving, step, stepMs, paused, off } = useContext(NetRuntimeContext);
    const [ax, ay, aWireless] = useCentre(source).split(",").map(Number);
    const [bx, by, bWireless] = useCentre(target).split(",").map(Number);
    const dead = off.has(source) || off.has(target);
    const packets = moving.get(id) ?? [];

    return (
        <>
            <BaseEdge
                id={id}
                path={`M${ax} ${ay}L${bx} ${by}`}
                interactionWidth={18}
                style={{
                    stroke: selected ? "var(--primary)" : "var(--muted-foreground)",
                    strokeWidth: selected ? 3.5 : 2,
                    opacity: dead ? 0.35 : 1,
                    // Wi-Fi has no cable to draw.
                    ...((aWireless || bWireless) && { strokeDasharray: "2 7", strokeLinecap: "round" as const }),
                }}
            />
            {packets.map((hop, i) => {
                const [x1, y1, x2, y2] = hop.from === source ? [ax, ay, bx, by] : [bx, by, ax, ay];
                return (
                    <g
                        key={`${step} ${i}`}
                        className="net-packet pointer-events-none"
                        style={{ "--x1": `${x1}px`, "--y1": `${y1}px`, "--x2": `${x2}px`, "--y2": `${y2}px`, "--mx": `${(x1 + x2) / 2}px`, "--my": `${(y1 + y2) / 2}px`, animationDuration: `${stepMs}ms`, animationPlayState: paused ? "paused" : "running" } as CSSProperties}
                    >
                        <rect x={-19} y={-9} width={38} height={18} rx={5} fill={PROTOCOL_COLORS[hop.protocol]} stroke="var(--background)" strokeWidth={2} />
                        <text textAnchor="middle" y={3.5} fontSize={10} fontWeight={700} fill="#fff">{hop.protocol}</text>
                    </g>
                );
            })}
        </>
    );
}

export const LinkEdge = memo(LinkEdgeImpl);
