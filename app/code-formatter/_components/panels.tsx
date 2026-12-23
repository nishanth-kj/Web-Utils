"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "html-formatter": dynamic(() => import("./html-formatter").then((m) => m.HtmlFormatterPage), { loading }),
    "css-formatter": dynamic(() => import("./css-formatter").then((m) => m.CssFormatterPage), { loading }),
    "javascript-formatter": dynamic(() => import("./javascript-formatter").then((m) => m.JavascriptFormatterPage), { loading }),
    "sql-formatter": dynamic(() => import("./sql-formatter").then((m) => m.SqlFormatterPage), { loading }),
    "graphql-formatter": dynamic(() => import("./graphql-formatter").then((m) => m.GraphqlFormatterPage), { loading }),
    "html-minifier": dynamic(() => import("./html-minifier").then((m) => m.HtmlMinifierPage), { loading }),
    "css-minifier": dynamic(() => import("./css-minifier").then((m) => m.CssMinifierPage), { loading }),
    "javascript-minifier": dynamic(() => import("./javascript-minifier").then((m) => m.JavascriptMinifierPage), { loading }),
    "sql-minifier": dynamic(() => import("./sql-minifier").then((m) => m.SqlMinifierPage), { loading }),
    "html-validator": dynamic(() => import("./html-validator").then((m) => m.HtmlValidatorPage), { loading }),
    "html-to-jsx": dynamic(() => import("./html-to-jsx").then((m) => m.HtmlToJsxPage), { loading }),
    "typescript-to-javascript": dynamic(() => import("./typescript-to-javascript").then((m) => m.TypescriptToJavascriptPage), { loading }),
    "json-to-typescript": dynamic(() => import("./json-to-typescript").then((m) => m.JsonToTypescriptPage), { loading }),
    "html-table-generator": dynamic(() => import("./html-table-generator").then((m) => m.HtmlTableGeneratorPage), { loading }),
    "css-specificity-calculator": dynamic(() => import("./css-specificity-calculator").then((m) => m.CssSpecificityCalculatorPage), { loading }),
    "css-playground": dynamic(() => import("./css-playground").then((m) => m.CssPlaygroundPage), { loading }),
};
