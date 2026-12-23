import { deleteDocument, holdDocument, saveDocument, type PendingWork } from "@/lib/pdf/saved-work";

/** Versions of one open document. */
export interface History {
    id: string;
    name: string;
    versions: Uint8Array[];
    at: number;
    /** It already differed from its file when this history began, as a restored document does. */
    edited: boolean;
    /** Opened with a password, so it is never written to the browser's storage unprotected. */
    secret: boolean;
}

/** Everything a tab needs to come back as it was. */
export interface EditorSnapshot {
    history: History | null;
    tool: string | null | undefined;
    page: number;
    zoom: number;
    values: Record<string, Record<string, string>>;
    pending: PendingWork;
}

export const hasPending = ({ items, edits, marks }: PendingWork) => items.some((item) => item.text.trim()) || edits.length > 0 || marks.length > 0;
export const hasChanges = (s: EditorSnapshot) => Boolean(s.history && (s.history.edited || s.history.at > 0 || hasPending(s.pending)));

const SAVE_AFTER_MS = 800;

/** Holds the state of every tab and keeps open documents saved in this browser. */
export class WorkspaceStore {
    private tabs = new Map<string, EditorSnapshot>();
    private timers = new Map<string, number>();
    private storedBytes = new Map<string, Uint8Array>();
    private locks = new Map<string, () => void>();
    private failed = new Set<string>();

    /** `onFailure` is told when saving starts or stops failing. */
    constructor(private onFailure: (failing: boolean) => void) {}

    get(tab: string): EditorSnapshot | undefined {
        return this.tabs.get(tab);
    }

    put(tab: string, snapshot: EditorSnapshot) {
        this.tabs.set(tab, snapshot);
        const { history } = snapshot;
        if (!history) return;
        if (!this.locks.has(history.id)) this.locks.set(history.id, holdDocument(history.id));
        if (history.secret) return;
        window.clearTimeout(this.timers.get(tab));
        this.timers.set(tab, window.setTimeout(() => void this.save(tab), SAVE_AFTER_MS));
    }

    private async save(tab: string) {
        window.clearTimeout(this.timers.get(tab));
        this.timers.delete(tab);
        const snapshot = this.tabs.get(tab);
        const history = snapshot?.history;
        if (!snapshot || !history || history.secret) return;
        const bytes = history.versions[history.at];
        const changed = this.storedBytes.get(history.id) !== bytes;
        try {
            await saveDocument({ id: history.id, name: history.name, size: bytes.length, savedAt: Date.now(), edited: history.edited || history.at > 0, page: snapshot.page, pending: snapshot.pending }, changed ? bytes : undefined);
            this.storedBytes.set(history.id, bytes);
            this.failed.delete(history.id);
            // Closed while the save was running.
            if (!this.tabs.has(tab)) await this.forget(history.id);
        } catch {
            this.failed.add(history.id);
        }
        this.onFailure(this.failed.size > 0);
    }

    private async forget(id: string) {
        this.storedBytes.delete(id);
        this.failed.delete(id);
        await deleteDocument(id).catch(() => undefined);
        this.locks.get(id)?.();
        this.locks.delete(id);
    }

    close(tab: string) {
        const id = this.tabs.get(tab)?.history?.id;
        window.clearTimeout(this.timers.get(tab));
        this.timers.delete(tab);
        this.tabs.delete(tab);
        if (id) void this.forget(id).then(() => this.onFailure(this.failed.size > 0));
    }

    /** Save now whatever is still waiting, for when the page is about to go away. */
    flush() {
        for (const tab of [...this.timers.keys()]) void this.save(tab);
    }

    /** True when leaving now would lose changes. */
    atRisk(): boolean {
        return [...this.tabs].some(([tab, s]) => hasChanges(s) && (s.history!.secret || this.failed.has(s.history!.id) || this.timers.has(tab)));
    }

    dispose() {
        this.flush();
        this.locks.forEach((release) => release());
        this.locks.clear();
    }
}
