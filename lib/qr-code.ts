/**
 * QR code encoder for the whole standard: versions 1 to 40, four error correction
 * levels, and the number, uppercase and byte modes.
 */

export type QrLevel = "L" | "M" | "Q" | "H";
export const QR_LEVELS: readonly QrLevel[] = ["L", "M", "Q", "H"];

export const MAX_QR_VERSION = 40;
/** Light modules around the code. Scanners need them to find it. */
export const QR_QUIET_ZONE = 4;

// Index 0 is version 1.
const ECC_PER_BLOCK: Record<QrLevel, number[]> = {
    L: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    M: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
    Q: [13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    H: [17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
};
const BLOCKS: Record<QrLevel, number[]> = {
    L: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    M: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
    Q: [1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
    H: [1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
};
const LEVEL_BITS: Record<QrLevel, number> = { L: 1, M: 0, Q: 3, H: 2 };

/** Modules left for data and error correction once the fixed patterns are drawn. */
function rawModules(version: number): number {
    let count = (16 * version + 128) * version + 64;
    if (version >= 2) {
        const alignments = Math.floor(version / 7) + 2;
        count -= (25 * alignments - 10) * alignments - 55;
        if (version >= 7) count -= 36;
    }
    return count;
}

function dataCodewords(version: number, level: QrLevel): number {
    return Math.floor(rawModules(version) / 8) - ECC_PER_BLOCK[level][version - 1] * BLOCKS[level][version - 1];
}

type Mode = "numeric" | "alphanumeric" | "byte";
const ALPHANUMERIC = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
const MODE_BITS: Record<Mode, number> = { numeric: 1, alphanumeric: 2, byte: 4 };
const COUNT_BITS: Record<Mode, [number, number, number]> = { numeric: [10, 12, 14], alphanumeric: [9, 11, 13], byte: [8, 16, 16] };
const countBits = (mode: Mode, version: number) => COUNT_BITS[mode][version < 10 ? 0 : version < 27 ? 1 : 2];

function modeFor(value: string): Mode {
    if (/^\d+$/.test(value)) return "numeric";
    return /^[0-9A-Z $%*+\-./:]+$/.test(value) ? "alphanumeric" : "byte";
}

/** Most UTF-8 bytes a version holds. Text made only of digits or capitals fits more. */
export function qrByteCapacity(version: number, level: QrLevel = "L"): number {
    return Math.floor((dataCodewords(version, level) * 8 - 4 - countBits("byte", version)) / 8);
}

function pushBits(bits: number[], value: number, length: number): void {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
}

function encodeText(value: string, mode: Mode): { bits: number[]; count: number } {
    const bits: number[] = [];
    if (mode === "numeric") {
        for (let i = 0; i < value.length; i += 3) {
            const part = value.slice(i, i + 3);
            pushBits(bits, Number(part), part.length * 3 + 1);
        }
        return { bits, count: value.length };
    }
    if (mode === "alphanumeric") {
        for (let i = 0; i < value.length; i += 2) {
            const first = ALPHANUMERIC.indexOf(value[i]);
            if (i + 1 < value.length) pushBits(bits, first * 45 + ALPHANUMERIC.indexOf(value[i + 1]), 11);
            else pushBits(bits, first, 6);
        }
        return { bits, count: value.length };
    }
    const bytes = new TextEncoder().encode(value);
    for (const byte of bytes) pushBits(bits, byte, 8);
    return { bits, count: bytes.length };
}

function multiply(a: number, b: number): number {
    let result = 0;
    for (; b > 0; b >>>= 1) {
        if (b & 1) result ^= a;
        a <<= 1;
        if (a & 0x100) a ^= 0x11d;
    }
    return result;
}

function generatorFor(degree: number): number[] {
    let generator = [1];
    let root = 1;
    for (let i = 0; i < degree; i++) {
        const next = new Array<number>(generator.length + 1).fill(0);
        generator.forEach((value, j) => {
            next[j] ^= value;
            next[j + 1] ^= multiply(value, root);
        });
        generator = next;
        root = multiply(root, 2);
    }
    return generator.slice(1);
}

function errorCorrection(data: number[], generator: number[]): number[] {
    const remainder = new Array<number>(generator.length).fill(0);
    for (const byte of data) {
        const factor = byte ^ remainder.shift()!;
        remainder.push(0);
        if (factor) generator.forEach((value, i) => (remainder[i] ^= multiply(value, factor)));
    }
    return remainder;
}

/** Splits the data into blocks, adds error correction to each, and interleaves them. */
function interleave(data: number[], version: number, level: QrLevel): number[] {
    const count = BLOCKS[level][version - 1];
    const ecc = ECC_PER_BLOCK[level][version - 1];
    const generator = generatorFor(ecc);
    const short = Math.floor(data.length / count);
    const longBlocks = data.length % count;
    const blocks: number[][] = [];
    for (let i = 0, at = 0; i < count; i++) {
        const length = short + (i >= count - longBlocks ? 1 : 0);
        blocks.push(data.slice(at, at + length));
        at += length;
    }
    const corrections = blocks.map((block) => errorCorrection(block, generator));
    const result: number[] = [];
    for (let i = 0; i <= short; i++) for (const block of blocks) if (i < block.length) result.push(block[i]);
    for (let i = 0; i < ecc; i++) for (const block of corrections) result.push(block[i]);
    return result;
}

function alignmentCenters(version: number): number[] {
    if (version === 1) return [];
    const count = Math.floor(version / 7) + 2;
    const step = Math.floor((version * 8 + count * 3 + 5) / (count * 4 - 4)) * 2;
    const centers = [6];
    for (let i = 0; i < count - 1; i++) centers.splice(1, 0, version * 4 + 10 - i * step);
    return centers;
}

const MASKS: ((x: number, y: number) => boolean)[] = [
    (x, y) => (x + y) % 2 === 0,
    (_, y) => y % 2 === 0,
    (x) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** The standard's score for how hard a pattern is to scan. Lower is better. */
function penalty(matrix: boolean[][]): number {
    const size = matrix.length;
    let score = 0;
    let dark = 0;
    const line = (at: (i: number) => boolean) => {
        let run = 0;
        let history = 0;
        for (let i = 0; i < size; i++) {
            run = i > 0 && at(i) === at(i - 1) ? run + 1 : 1;
            if (run === 5) score += 3;
            else if (run > 5) score += 1;
            history = ((history << 1) | (at(i) ? 1 : 0)) & 0x7ff;
            // A finder-like pattern (1011101) with four light modules on one side.
            if (i >= 10 && (history === 0x5d0 || history === 0x05d)) score += 40;
        }
    };
    for (let i = 0; i < size; i++) {
        line((x) => matrix[i][x]);
        line((y) => matrix[y][i]);
        for (let x = 0; x < size; x++) {
            const value = matrix[i][x];
            if (value) dark++;
            if (i > 0 && x > 0 && value === matrix[i - 1][x] && value === matrix[i][x - 1] && value === matrix[i - 1][x - 1]) score += 3;
        }
    }
    return score + Math.floor(Math.abs((dark * 20) / (size * size) - 10)) * 10;
}

function drawFormat(set: (x: number, y: number, dark: boolean) => void, size: number, level: QrLevel, mask: number): void {
    const data = (LEVEL_BITS[level] << 3) | mask;
    let remainder = data;
    for (let i = 0; i < 10; i++) remainder = (remainder << 1) ^ ((remainder >>> 9) * 0x537);
    const bits = ((data << 10) | remainder) ^ 0x5412;
    const bit = (i: number) => ((bits >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
}

export interface QrCode {
    matrix: boolean[][];
    version: number;
    level: QrLevel;
}

export function createQrCode(value: string, options: { level?: QrLevel; maxVersion?: number } = {}): QrCode {
    if (!value) throw new Error("Enter some text to generate a QR code.");
    const level = options.level ?? "L";
    const maxVersion = Math.min(MAX_QR_VERSION, Math.max(1, Math.floor(options.maxVersion ?? MAX_QR_VERSION)));
    const mode = modeFor(value);
    const { bits: content, count } = encodeText(value, mode);
    let version = 1;
    while (version <= maxVersion && 4 + countBits(mode, version) + content.length > dataCodewords(version, level) * 8) version++;
    if (version > maxVersion) {
        const limit = qrByteCapacity(maxVersion, level);
        throw new Error(`This is ${new TextEncoder().encode(value).length} UTF-8 bytes. One QR code at this setting holds up to ${limit} UTF-8 bytes.`);
    }

    const capacity = dataCodewords(version, level);
    const bits: number[] = [];
    pushBits(bits, MODE_BITS[mode], 4);
    pushBits(bits, count, countBits(mode, version));
    for (const bit of content) bits.push(bit);
    pushBits(bits, 0, Math.min(4, capacity * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    const data: number[] = [];
    for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((byte, bit) => (byte << 1) | bit, 0));
    for (let pad = 0xec; data.length < capacity; pad ^= 0xec ^ 0x11) data.push(pad);

    const size = 17 + version * 4;
    const matrix = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
    const fixed = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
    const set = (x: number, y: number, dark: boolean) => {
        if (x < 0 || y < 0 || x >= size || y >= size) return;
        matrix[y][x] = dark;
        fixed[y][x] = true;
    };

    for (let i = 0; i < size; i++) {
        set(6, i, i % 2 === 0);
        set(i, 6, i % 2 === 0);
    }
    for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
        for (let dy = -4; dy <= 4; dy++) {
            for (let dx = -4; dx <= 4; dx++) {
                const distance = Math.max(Math.abs(dx), Math.abs(dy));
                set(cx + dx, cy + dy, distance !== 2 && distance !== 4);
            }
        }
    }
    const centers = alignmentCenters(version);
    const last = centers.length - 1;
    centers.forEach((cx, i) =>
        centers.forEach((cy, j) => {
            if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
            for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }),
    );
    drawFormat(set, size, level, 0);
    if (version >= 7) {
        let remainder = version;
        for (let i = 0; i < 12; i++) remainder = (remainder << 1) ^ ((remainder >>> 11) * 0x1f25);
        const versionBits = (version << 12) | remainder;
        for (let i = 0; i < 18; i++) {
            const dark = ((versionBits >>> i) & 1) === 1;
            const a = size - 11 + (i % 3);
            const b = Math.floor(i / 3);
            set(a, b, dark);
            set(b, a, dark);
        }
    }

    const codewords = interleave(data, version, level);
    let at = 0;
    for (let right = size - 1, upward = true; right >= 1; right -= 2, upward = !upward) {
        if (right === 6) right = 5;
        for (let step = 0; step < size; step++) {
            const y = upward ? size - 1 - step : step;
            for (const x of [right, right - 1]) {
                if (fixed[y][x]) continue;
                matrix[y][x] = (((codewords[at >>> 3] ?? 0) >>> (7 - (at & 7))) & 1) === 1;
                at++;
            }
        }
    }

    const masked = (mask: number) => {
        const copy = matrix.map((row, y) => row.map((dark, x) => dark !== (!fixed[y][x] && MASKS[mask](x, y))));
        drawFormat((x, y, dark) => (copy[y][x] = dark), size, level, mask);
        return copy;
    };
    let best = masked(0);
    let bestScore = penalty(best);
    for (let mask = 1; mask < 8; mask++) {
        const candidate = masked(mask);
        const score = penalty(candidate);
        if (score < bestScore) [best, bestScore] = [candidate, score];
    }
    return { matrix: best, version, level };
}

export function generateQrMatrix(value: string, options: { level?: QrLevel; maxVersion?: number } = {}): boolean[][] {
    return createQrCode(value, options).matrix;
}

/**
 * Cuts text into parts of at most `maxBytes` UTF-8 bytes, never inside a character.
 * Joining the parts gives the text back.
 */
export function splitForQr(text: string, maxBytes: number): string[] {
    const encoder = new TextEncoder();
    const parts: string[] = [];
    let part = "";
    let bytes = 0;
    for (const char of text) {
        const length = encoder.encode(char).length;
        if (part && bytes + length > maxBytes) {
            parts.push(part);
            part = "";
            bytes = 0;
        }
        part += char;
        bytes += length;
    }
    if (part) parts.push(part);
    return parts;
}

/** Each row's dark modules as horizontal bars, so large codes stay small files. */
export function qrMatrixToPath(matrix: boolean[][]): string {
    let path = "";
    matrix.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
            if (!row[x]) continue;
            const start = x;
            while (row[x + 1]) x++;
            const width = x - start + 1;
            path += `M${start + QR_QUIET_ZONE} ${y + QR_QUIET_ZONE}h${width}v1h-${width}z`;
        }
    });
    return path;
}

export function qrMatrixToSvg(matrix: boolean[][], foreground = "#000000", background = "#ffffff"): string {
    const size = matrix.length + QR_QUIET_ZONE * 2;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${background}"/><path d="${qrMatrixToPath(matrix)}" fill="${foreground}"/></svg>`;
}
