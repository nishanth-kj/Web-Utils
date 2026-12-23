"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "url-parser": dynamic(() => import("./url-parser").then((m) => m.UrlParserPage), { loading }),
    "query-string-parser": dynamic(() => import("./query-string-parser").then((m) => m.QueryStringParserPage), { loading }),
    "query-string-builder": dynamic(() => import("./query-string-builder").then((m) => m.QueryStringBuilderPage), { loading }),
    "utm-link-builder": dynamic(() => import("./utm-link-builder").then((m) => m.UtmLinkBuilderPage), { loading }),
    "utm-remover": dynamic(() => import("./utm-remover").then((m) => m.UtmRemoverPage), { loading }),
    "tracking-link-cleaner": dynamic(() => import("./tracking-link-cleaner").then((m) => m.TrackingLinkCleanerPage), { loading }),
    "redirect-rule-generator": dynamic(() => import("./redirect-rule-generator").then((m) => m.RedirectRuleGeneratorPage), { loading }),
    "github-url-parser": dynamic(() => import("./github-url-parser").then((m) => m.GithubUrlParserPage), { loading }),
};
