import { createContext } from "react";
import type { NetDevice } from "@/lib/network/devices";
import type { Hop, Protocol } from "@/lib/network/engine";

export type DeviceData = Omit<NetDevice, "id" | "x" | "y">;

/** What is happening on the board right now. Shared by context so a packet moving doesn't rebuild the nodes. */
export interface NetRuntime {
    /** Packets crossing each link during the current step, by link id. */
    moving: ReadonlyMap<string, Hop[]>;
    /** Changes each step, so that every packet's animation starts again. */
    step: number;
    stepMs: number;
    paused: boolean;
    /** Devices to point out: where the last packet failed, and the two ends of the run. */
    failedAt?: string;
    off: ReadonlySet<string>;
}

export const NetRuntimeContext = createContext<NetRuntime>({ moving: new Map(), step: 0, stepMs: 700, paused: false, off: new Set() });

export const PROTOCOL_COLORS: Record<Protocol, string> = {
    ARP: "#f59e0b",
    ICMP: "#0ea5e9",
    DNS: "#a855f7",
    TCP: "#64748b",
    HTTP: "#10b981",
    DHCP: "#ec4899",
};
