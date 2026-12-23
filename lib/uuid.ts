import { uuidV4, uuidV7 } from "@/lib/random-tools";

export type UuidVersion = "v4" | "v7";

export interface UuidFormat {
    uppercase: boolean;
    hyphens: boolean;
    braces: boolean;
}

export const MAX_UUIDS = 1000;

/** A batch in creation order: version 7 values also sort in that order. */
export function createUuids(version: UuidVersion, count: number, now = Date.now()): string[] {
    const amount = Math.max(1, Math.min(MAX_UUIDS, Math.floor(count) || 1));
    return Array.from({ length: amount }, (_, i) => (version === "v7" ? uuidV7(now, i) : uuidV4()));
}

export function formatUuid(value: string, { uppercase, hyphens, braces }: UuidFormat): string {
    let text = hyphens ? value : value.replaceAll("-", "");
    if (uppercase) text = text.toUpperCase();
    return braces ? `{${text}}` : text;
}
