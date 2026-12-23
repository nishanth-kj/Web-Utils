"use client";

import { SuiteContext, type SuiteContextValue } from "@/components/tool-kit/suite-context";

const OWN_TEXT: SuiteContextValue = { readText: () => "", writeText: () => {} };

/** For panels whose input is a pattern or a search, not the sample text the other regex tools share. */
export function SeparateInput({ children }: { children: React.ReactNode }) {
    return <SuiteContext.Provider value={OWN_TEXT}>{children}</SuiteContext.Provider>;
}
