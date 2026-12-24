/** An IPv4 address as a number, or null when the text isn't one. */
export function parseIp(text: string | undefined): number | null {
    const parts = (text ?? "").trim().split(".");
    if (parts.length !== 4) return null;
    let value = 0;
    for (const part of parts) {
        if (!/^\d{1,3}$/.test(part) || Number(part) > 255) return null;
        value = value * 256 + Number(part);
    }
    return value;
}

export const formatIp = (value: number) => [24, 16, 8, 0].map((shift) => (value >>> shift) & 255).join(".");

const mask = (prefix: number) => (prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0);

/** First address of the network an address belongs to. */
export const networkOf = (ip: number, prefix: number) => (ip & mask(prefix)) >>> 0;
export const sameNetwork = (a: number, b: number, prefix: number) => networkOf(a, prefix) === networkOf(b, prefix);
export const formatMask = (prefix: number) => formatIp(mask(prefix));

/** "192.168.1.10/24" as its address and prefix length, or null. */
export function parseCidr(text: string | undefined): { ip: number; prefix: number } | null {
    const [address, length, extra] = (text ?? "").trim().split("/");
    const ip = parseIp(address);
    if (ip === null || extra !== undefined || !/^\d{1,2}$/.test(length ?? "") || Number(length) > 32) return null;
    return { ip, prefix: Number(length) };
}

/** Whether a host may use the address: not the network's own or broadcast address. */
export function isHostAddress(ip: number, prefix: number): boolean {
    if (prefix >= 31) return true;
    const network = networkOf(ip, prefix);
    return ip !== network && ip !== (network | ~mask(prefix)) >>> 0;
}
