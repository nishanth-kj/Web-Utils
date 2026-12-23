/** The unfinished drawing, kept in this browser so a reload or a closed tab loses nothing. */
const NAME = "draw";
const STORE = "drawing";
const KEY = "current";

function run<T>(mode: IDBTransactionMode, task: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    return new Promise((done, fail) => {
        const request = indexedDB.open(NAME, 1);
        request.onupgradeneeded = () => request.result.createObjectStore(STORE);
        request.onerror = () => fail(request.error);
        request.onsuccess = () => {
            const db = request.result;
            const tx = db.transaction(STORE, mode);
            const result = task(tx.objectStore(STORE));
            tx.oncomplete = () => {
                db.close();
                done(result.result);
            };
            tx.onabort = () => {
                db.close();
                fail(tx.error ?? new Error("The browser could not save this."));
            };
        };
    });
}

export const saveDrawing = (json: string) => run("readwrite", (store) => store.put(json, KEY)).then(() => undefined);
export const loadSavedDrawing = () => run<string | undefined>("readonly", (store) => store.get(KEY));
export const clearSavedDrawing = () => run("readwrite", (store) => store.delete(KEY));
