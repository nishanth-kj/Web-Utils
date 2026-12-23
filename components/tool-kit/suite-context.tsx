"use client";

import { createContext, useContext } from "react";

export interface SuiteContextValue {
    /** Text carried from one tool to the next, so switching tools keeps the input. */
    readText: () => string;
    writeText: (text: string) => void;
}

/** Set while a tool renders as a panel inside a ToolSuite instead of on its own page. */
export const SuiteContext = createContext<SuiteContextValue | null>(null);

export function useSuite(): SuiteContextValue | null {
    return useContext(SuiteContext);
}
