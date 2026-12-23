"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "regex-tester": dynamic(() => import("./regex-tester").then((m) => m.RegexTesterPage), { loading }),
    "regex-explainer": dynamic(() => import("./regex-explainer").then((m) => m.RegexExplainerPage), { loading }),
    "regex-match-extractor": dynamic(() => import("./regex-match-extractor").then((m) => m.RegexMatchExtractorPage), { loading }),
    "regex-splitter": dynamic(() => import("./regex-splitter").then((m) => m.RegexSplitterPage), { loading }),
    "regex-escape": dynamic(() => import("./regex-escape").then((m) => m.RegexEscapePage), { loading }),
    "regex-pattern-library": dynamic(() => import("./regex-pattern-library").then((m) => m.RegexPatternLibraryPage), { loading }),
};
