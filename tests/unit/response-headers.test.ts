import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** Path pattern -> its header lines, from public/_headers. */
const rules = new Map<string, string[]>();
let current: string[] = [];
for (const line of readFileSync(join(process.cwd(), "public/_headers"), "utf8").split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    if (/^\s/.test(line)) current.push(line.trim());
    else rules.set(line, (current = []));
}

describe("public/_headers", () => {
    it("caches only fingerprinted files for good", () => {
        const immutable = [...rules].filter(([, headers]) => headers.some((header) => header.includes("immutable"))).map(([path]) => path);
        expect(immutable).toEqual(["/_next/static/*"]);
    });

    it("sends the security headers on every page", () => {
        expect(rules.get("/*")).toEqual(expect.arrayContaining(["X-Content-Type-Options: nosniff", "X-Frame-Options: SAMEORIGIN"]));
    });
});
