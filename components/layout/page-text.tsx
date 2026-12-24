"use client";

import { createContext, useCallback, useContext } from "react";
import { fillText, type PhraseMap } from "@/lib/i18n/phrases";

export type Tx = <T>(text: T, ...values: unknown[]) => T;

const english: Tx = (text, ...values) => (typeof text === "string" ? (fillText(text, values) as typeof text) : text);

const PageTextContext = createContext<Tx>(english);

/** Gives the tool on a translated page its phrases. English pages have no provider and load nothing. */
export function PageTextProvider({ phrases, children }: { phrases: PhraseMap; children: React.ReactNode }) {
    const tx = useCallback(<T,>(text: T, ...values: unknown[]): T => (typeof text === "string" ? (fillText(phrases[text] ?? text, values) as T) : text), [phrases]);
    return <PageTextContext.Provider value={tx}>{children}</PageTextContext.Provider>;
}

/**
 * Translates the English text written in a component: `tx("Copy")`, `tx("{0} of {1} bytes", used, limit)`.
 * Text without a translation, and values that are not text, come back unchanged.
 */
export function useText(): Tx {
    return useContext(PageTextContext);
}
