import { describe, expect, it } from "vitest";
import { searchOperations } from "@/lib/pdf/operation-search";
import { PDF_OPERATIONS } from "@/lib/pdf/operations";

const ids = (query: string) => searchOperations(query).map((op) => op.id);

describe("PDF tool search", () => {
    it("lists everything until something is typed", () => {
        expect(ids("  ")).toHaveLength(PDF_OPERATIONS.length);
        expect(ids("pdf")).toHaveLength(PDF_OPERATIONS.length);
    });

    it.each([["merge", "merge"], ["combine pdf", "merge"], ["pdf to word", "to-docx"], ["rotate", "pages"], ["password", "protect"], ["avery", "labels"], ["smaller", "compress"], ["jpg", "image"]])("puts the right tool first for %s", (query, id) => {
        expect(ids(query)[0]).toBe(id);
    });

    it("shows only tools that match every word", () => {
        expect(ids("sign")).toEqual(["sign"]);
        expect(ids("compress size")).toEqual(["compress-to-size", "compress"]);
        expect(ids("zebra")).toEqual([]);
    });
});
