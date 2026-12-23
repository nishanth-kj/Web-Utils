import { describe, expect, it } from "vitest";
import { createQrCode, generateQrMatrix, QR_LEVELS, qrByteCapacity, qrMatrixToSvg, splitForQr } from "@/lib/qr-code";

/** Reads the grid itself. ZXing's search for the code in a picture misses some perfect ones. */
async function read(matrix: boolean[][]): Promise<string> {
    const { BinaryBitmap, DecodeHintType, HybridBinarizer, QRCodeReader, RGBLuminanceSource } = await import("@zxing/library");
    const scale = 3;
    const size = (matrix.length + 8) * scale;
    const light = new Uint8ClampedArray(size * size).fill(255);
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) if (matrix[Math.floor(y / scale) - 4]?.[Math.floor(x / scale) - 4]) light[y * size + x] = 0;
    }
    const bitmap = new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(light, size, size)));
    return new QRCodeReader().decode(bitmap, new Map([[DecodeHintType.PURE_BARCODE, true]])).getText();
}

const text = (length: number) => Array.from({ length }, (_, i) => "abcdefghij klmnopqrstuvwxyz,é".charAt((i * 7) % 28)).join("");

describe("QR code generator", () => {
    it("picks the smallest version that fits", () => {
        expect(createQrCode("https://example.com")).toMatchObject({ version: 2, level: "L" });
        expect(generateQrMatrix("https://example.com")).toHaveLength(25);
        expect(generateQrMatrix("a".repeat(40))).toHaveLength(29);
        // Digits and capitals take less room.
        expect(createQrCode("1".repeat(41)).version).toBe(1);
        expect(createQrCode("A".repeat(25)).version).toBe(1);
    });

    it("holds as much as the standard allows", () => {
        expect(QR_LEVELS.map((level) => qrByteCapacity(40, level))).toEqual([2953, 2331, 1663, 1273]);
        expect(createQrCode("9".repeat(7089)).version).toBe(40);
        expect(createQrCode("Z".repeat(4296)).version).toBe(40);
        expect(createQrCode("z".repeat(2953)).version).toBe(40);
        expect(() => generateQrMatrix("z".repeat(2954))).toThrow(/2953 UTF-8 bytes/);
        expect(() => generateQrMatrix("")).toThrow(/Enter some text/);
        expect(() => generateQrMatrix("a".repeat(107), { maxVersion: 5 })).toThrow(/106 UTF-8 bytes/);
    });

    it("reads back at every version and level", async () => {
        for (let version = 1; version <= 40; version++) {
            for (const level of QR_LEVELS) {
                const value = text(qrByteCapacity(version, level));
                const code = createQrCode(value, { level });
                expect(code.version, `version ${version}`).toBe(version);
                expect(await read(code.matrix), `version ${version} ${level}`).toBe(value);
            }
        }
    }, 60_000);

    it("reads back digits, capitals and other scripts", async () => {
        for (const level of QR_LEVELS) {
            for (const value of ["0012345678", "HELLO WORLD-42", "नमस्ते 👋", "https://webutils.site/?q=1"]) {
                expect(await read(createQrCode(value, { level }).matrix), `${level} ${value}`).toBe(value);
            }
        }
    });

    it("splits long text without breaking characters", () => {
        const value = "नमस्ते👋".repeat(300);
        const parts = splitForQr(value, 500);
        expect(parts.join("")).toBe(value);
        expect(parts.every((part) => new TextEncoder().encode(part).length <= 500)).toBe(true);
        expect(splitForQr("", 500)).toEqual([]);
    });

    it("exports an SVG with a quiet zone", () => {
        const svg = qrMatrixToSvg(generateQrMatrix("hello"));
        expect(svg).toContain("<svg");
        expect(svg).toContain('viewBox="0 0 29 29"');
        expect(svg).toContain('fill="#000000"');
    });
});
