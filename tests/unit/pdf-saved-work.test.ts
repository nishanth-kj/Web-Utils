import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { clearSavedWork, deleteDocument, deleteSignature, documentBytes, KEEP_MS, listDocuments, listSignatures, MAX_SIGNATURES, saveDocument, saveSignature, type SavedDocument } from "@/lib/pdf/saved-work";

const saved = (id: string, savedAt: number, over: Partial<SavedDocument> = {}): SavedDocument => ({
    id, name: `${id}.pdf`, size: 3, savedAt, edited: true, page: 0,
    pending: { items: [], edits: [], marks: [], style: { font: "sans", size: 12, color: "#000000" } }, ...over,
});

describe("saved work", () => {
    it("keeps documents newest first and removes old ones with their bytes", async () => {
        const now = 10 * KEEP_MS;
        await saveDocument(saved("a", now - 5), new Uint8Array([1, 2, 3]));
        await saveDocument(saved("b", now), new Uint8Array([4]));
        await saveDocument(saved("old", now - KEEP_MS - 1), new Uint8Array([9]));
        expect((await listDocuments(now)).map((d) => d.id)).toEqual(["b", "a"]);
        expect([...(await documentBytes("a"))]).toEqual([1, 2, 3]);
        await expect(documentBytes("old")).rejects.toThrow(/no longer saved/);
    });

    it("updates the details without sending the bytes again", async () => {
        await saveDocument(saved("c", 1), new Uint8Array([7]));
        await saveDocument(saved("c", 2, { page: 4, name: "renamed.pdf" }));
        expect((await listDocuments(2)).find((d) => d.id === "c")).toMatchObject({ page: 4, name: "renamed.pdf" });
        expect([...(await documentBytes("c"))]).toEqual([7]);
        await deleteDocument("c");
        await expect(documentBytes("c")).rejects.toThrow();
    });

    it("saves signatures up to a limit and deletes them", async () => {
        for (let i = 0; i < MAX_SIGNATURES; i++) await saveSignature(new Uint8Array([i]), i);
        await expect(saveSignature(new Uint8Array([99]))).rejects.toThrow(/Delete one first/);
        const [newest] = await listSignatures();
        expect([...newest.png]).toEqual([MAX_SIGNATURES - 1]);
        await deleteSignature(newest.id);
        expect(await listSignatures()).toHaveLength(MAX_SIGNATURES - 1);
    });

    it("clears everything on a reset", async () => {
        await saveDocument(saved("d", Date.now()), new Uint8Array([1]));
        await clearSavedWork();
        expect([await listDocuments(), await listSignatures()]).toEqual([[], []]);
        await expect(documentBytes("d")).rejects.toThrow();
    });
});
