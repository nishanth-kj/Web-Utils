/** Unfinished documents and signatures kept in this browser, in IndexedDB. Nothing here leaves the device. */

import type { Mark } from "@/lib/pdf/markup";
import type { TextEdit, TextItem, TextStyle } from "@/lib/pdf/page-edits";

/** Marks and words on the page that are not written into the PDF yet. */
export interface PendingWork {
    items: TextItem[];
    style: TextStyle;
    edits: TextEdit[];
    marks: Mark[];
}

export interface SavedDocument {
    id: string;
    name: string;
    size: number;
    savedAt: number;
    /** True once the document differs from the file that was opened. */
    edited: boolean;
    page: number;
    pending: PendingWork;
}

export interface SavedSignature {
    id: string;
    /** A transparent PNG. */
    png: Uint8Array<ArrayBuffer>;
    savedAt: number;
}

const NAME = "pdf-editor";
/** Documents nobody came back to are removed after a week. */
export const KEEP_MS = 7 * 24 * 60 * 60 * 1000;
export const MAX_SIGNATURES = 10;

const settled = <T>(request: IDBRequest<T>): Promise<T> =>
    new Promise((done, fail) => {
        request.onsuccess = () => done(request.result);
        request.onerror = () => fail(request.error);
    });

function open(): Promise<IDBDatabase> {
    const request = indexedDB.open(NAME, 1);
    // The bytes sit in their own store, so listing documents does not read every file.
    request.onupgradeneeded = () => {
        for (const store of ["documents", "bytes", "signatures"]) request.result.createObjectStore(store);
    };
    return settled(request);
}

/** Run one transaction and wait until it is safely stored. */
async function transact<T>(stores: string[], mode: IDBTransactionMode, task: (tx: IDBTransaction) => Promise<T> | T): Promise<T> {
    const db = await open();
    try {
        const tx = db.transaction(stores, mode);
        const finished = new Promise<void>((done, fail) => {
            tx.oncomplete = () => done();
            tx.onabort = tx.onerror = () => fail(tx.error ?? new Error("The browser could not save this."));
        });
        // Marked as handled here; the wait below still reports it.
        finished.catch(() => undefined);
        const value = await task(tx);
        await finished;
        return value;
    } finally {
        db.close();
    }
}

/** Save a document. Pass `bytes` only when they changed since the last save. */
export function saveDocument(document: SavedDocument, bytes?: Uint8Array): Promise<void> {
    return transact(["documents", "bytes"], "readwrite", (tx) => {
        tx.objectStore("documents").put(document, document.id);
        if (bytes) tx.objectStore("bytes").put(bytes, document.id);
    });
}

export function deleteDocument(id: string): Promise<void> {
    return transact(["documents", "bytes"], "readwrite", (tx) => {
        tx.objectStore("documents").delete(id);
        tx.objectStore("bytes").delete(id);
    });
}

/** Saved documents, newest first. Old ones are deleted on the way. */
export async function listDocuments(now = Date.now()): Promise<SavedDocument[]> {
    const all = await transact(["documents"], "readonly", (tx) => settled<SavedDocument[]>(tx.objectStore("documents").getAll()));
    const old = all.filter((d) => now - d.savedAt > KEEP_MS);
    for (const { id } of old) await deleteDocument(id);
    return all.filter((d) => !old.includes(d)).sort((a, b) => b.savedAt - a.savedAt);
}

export async function documentBytes(id: string): Promise<Uint8Array> {
    const bytes = await transact(["bytes"], "readonly", (tx) => settled<Uint8Array | undefined>(tx.objectStore("bytes").get(id)));
    if (!bytes) throw new Error("This document is no longer saved in this browser.");
    return bytes;
}

export async function listSignatures(): Promise<SavedSignature[]> {
    const all = await transact(["signatures"], "readonly", (tx) => settled<SavedSignature[]>(tx.objectStore("signatures").getAll()));
    return all.sort((a, b) => b.savedAt - a.savedAt);
}

export async function saveSignature(png: Uint8Array<ArrayBuffer>, now = Date.now()): Promise<SavedSignature> {
    if ((await listSignatures()).length >= MAX_SIGNATURES) throw new Error(`You can keep ${MAX_SIGNATURES} signatures. Delete one first.`);
    const signature = { id: crypto.randomUUID(), png, savedAt: now };
    await transact(["signatures"], "readwrite", (tx) => void tx.objectStore("signatures").put(signature, signature.id));
    return signature;
}

export function deleteSignature(id: string): Promise<void> {
    return transact(["signatures"], "readwrite", (tx) => void tx.objectStore("signatures").delete(id));
}

/** Delete every saved document and signature. */
export function clearSavedWork(): Promise<void> {
    const stores = ["documents", "bytes", "signatures"];
    return transact(stores, "readwrite", (tx) => stores.forEach((store) => tx.objectStore(store).clear()));
}

/* ---------- one editor per document ---------- */

const lockName = (id: string) => `pdf-editor:${id}`;

/** Mark a document as open in this window, so another window does not offer to restore it. Returns the release. */
export function holdDocument(id: string): () => void {
    if (typeof navigator === "undefined" || !navigator.locks) return () => undefined;
    let release: () => void = () => undefined;
    const held = new Promise<void>((done) => (release = done));
    void navigator.locks.request(lockName(id), () => held).catch(() => undefined);
    return release;
}

export async function openElsewhere(): Promise<(id: string) => boolean> {
    const held = typeof navigator !== "undefined" && navigator.locks ? ((await navigator.locks.query()).held ?? []) : [];
    const names = new Set(held.map((lock) => lock.name));
    return (id) => names.has(lockName(id));
}
