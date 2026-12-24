"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "uppercase": dynamic(() => import("./uppercase").then((m) => m.UppercasePage), { loading }),
    "lowercase": dynamic(() => import("./lowercase").then((m) => m.LowercasePage), { loading }),
    "title-case": dynamic(() => import("./title-case").then((m) => m.TitleCasePage), { loading }),
    "sentence-case": dynamic(() => import("./sentence-case").then((m) => m.SentenceCasePage), { loading }),
    "camel-case": dynamic(() => import("./camel-case").then((m) => m.CamelCasePage), { loading }),
    "pascal-case": dynamic(() => import("./pascal-case").then((m) => m.PascalCasePage), { loading }),
    "snake-case": dynamic(() => import("./snake-case").then((m) => m.SnakeCasePage), { loading }),
    "kebab-case": dynamic(() => import("./kebab-case").then((m) => m.KebabCasePage), { loading }),
    "constant-case": dynamic(() => import("./constant-case").then((m) => m.ConstantCasePage), { loading }),
    "dot-case": dynamic(() => import("./dot-case").then((m) => m.DotCasePage), { loading }),
    "path-case": dynamic(() => import("./path-case").then((m) => m.PathCasePage), { loading }),
};
