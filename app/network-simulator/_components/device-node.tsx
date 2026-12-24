"use client";

import { memo, useContext } from "react";
import { Handle, Position, type NodeProps } from "reactflow";
import { useText } from "@/components/layout/page-text";
import { DEVICES, deviceName } from "@/lib/network/devices";
import { cn } from "@/lib/utils";
import { DeviceIcon } from "./device-icon";
import { NetRuntimeContext, type DeviceData } from "./runtime";

/** Every device is the same size, so cables can run between the middles of their pictures. */
export const NODE_WIDTH = 120;
export const ICON_CENTRE = 32;

function DeviceNodeImpl({ id, data, selected }: NodeProps<DeviceData>) {
    const tx = useText();
    const { failedAt } = useContext(NetRuntimeContext);
    const addresses = DEVICES[data.kind].ports.map((port) => data.addresses[port]).filter(Boolean);
    return (
        <div className="relative flex w-30 flex-col items-center gap-1 text-center">
            <div
                className={cn(
                    "flex size-16 items-center justify-center rounded-2xl border bg-card shadow-sm",
                    selected && "border-primary ring-2 ring-primary/40",
                    failedAt === id && "border-destructive ring-2 ring-destructive/40",
                    data.off && "opacity-50",
                )}
                title={tx(DEVICES[data.kind].label)}
            >
                <DeviceIcon kind={data.kind} className="size-10" />
            </div>
            <Handle
                id="port"
                type="source"
                position={Position.Bottom}
                className="hover:scale-125"
                title={tx("Drag to another device to add a cable")}
                style={{ width: 14, height: 14, top: 58, bottom: "auto", left: "50%", transform: "translateX(-50%)", background: "var(--primary)", border: "2px solid var(--background)" }}
            />
            <div className="rounded-md bg-background/85 px-1.5 leading-tight">
                <p className="max-w-30 truncate text-xs font-semibold">{deviceName({ ...data, id, x: 0, y: 0 })}</p>
                {data.off ? <p className="text-[10px] text-muted-foreground">{tx("Off")}</p> : addresses.slice(0, 3).map((address) => <p key={address} className="font-mono text-[10px] text-muted-foreground">{address}</p>)}
            </div>
        </div>
    );
}

export const DeviceNode = memo(DeviceNodeImpl);
