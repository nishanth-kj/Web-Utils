import type { ReactNode } from "react";
import type { DeviceKind } from "@/lib/network/devices";

const SHAPES: Record<DeviceKind, ReactNode> = {
    pc: <><rect x="5" y="7" width="38" height="25" rx="2.5" /><path d="M24 32v7M15 40h18" /></>,
    laptop: <><rect x="9" y="9" width="30" height="21" rx="2.5" /><path d="M4 37h40l-4-7H8z" /></>,
    server: <><rect x="11" y="5" width="26" height="11" rx="2" /><rect x="11" y="18.500" width="26" height="11" rx="2" /><rect x="11" y="32" width="26" height="11" rx="2" /><path d="M16 10.500h.1M16 24h.1M16 37.500h.1M24 10.500h8M24 24h8M24 37.500h8" /></>,
    printer: <><path d="M14 17V6h20v11M14 33H8a3 3 0 0 1-3-3v-10a3 3 0 0 1 3-3h32a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-6" /><rect x="14" y="27" width="20" height="15" rx="1.500" /></>,
    switch: <><rect x="4" y="13" width="40" height="22" rx="3" /><path d="M12 20h20l-4-3.500M36 28H16l4 3.500" /></>,
    hub: <><rect x="4" y="15" width="40" height="18" rx="3" /><path d="M11 24h.1M17.500 24h.1M24 24h.1M30.500 24h.1M37 24h.1" /></>,
    ap: <><rect x="8" y="31" width="32" height="10" rx="3" /><path d="M24 31v-7M17 20a10 10 0 0 1 14 0M11.500 14a18 18 0 0 1 25 0" /></>,
    router: <><circle cx="24" cy="24" r="19" /><path d="M24 20V9l-3.500 3.500M24 9l3.500 3.500M24 28v11l-3.500-3.500M24 39l3.500-3.500M9 24h11l-3.500-3.500M20 24l-3.500 3.500M39 24H28l3.500-3.500M28 24l3.500 3.500" /></>,
};

export function DeviceIcon({ kind, className }: { kind: DeviceKind; className?: string }) {
    return (
        <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {SHAPES[kind]}
        </svg>
    );
}
