"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "curl-generator": dynamic(() => import("./curl-generator").then((m) => m.CurlGeneratorPage), { loading }),
    "curl-converter": dynamic(() => import("./curl-converter").then((m) => m.CurlConverterPage), { loading }),
    "fetch-code-generator": dynamic(() => import("./fetch-code-generator").then((m) => m.FetchCodeGeneratorPage), { loading }),
    "axios-code-generator": dynamic(() => import("./axios-code-generator").then((m) => m.AxiosCodeGeneratorPage), { loading }),
    "httpie-command-generator": dynamic(() => import("./httpie-command-generator").then((m) => m.HttpieCommandGeneratorPage), { loading }),
};
