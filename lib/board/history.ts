/** Undo history over boards stored as text (see boardKey). */
export interface History {
    past: string[];
    present: string;
    future: string[];
}

const LIMIT = 100;

export const startHistory = (present: string): History => ({ past: [], present, future: [] });

export function record(history: History, next: string): History {
    if (next === history.present) return history;
    return { past: [...history.past, history.present].slice(-LIMIT), present: next, future: [] };
}

export function undo(history: History): History {
    const previous = history.past.at(-1);
    if (previous === undefined) return history;
    return { past: history.past.slice(0, -1), present: previous, future: [history.present, ...history.future] };
}

export function redo(history: History): History {
    const [next, ...future] = history.future;
    if (next === undefined) return history;
    return { past: [...history.past, history.present], present: next, future };
}
