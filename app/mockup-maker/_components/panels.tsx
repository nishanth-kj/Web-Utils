"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "screenshot-studio": dynamic(() => import("./screenshot-studio").then((m) => m.ScreenshotStudioPage), { loading }),
    "browser-mockup": dynamic(() => import("./browser-mockup").then((m) => m.BrowserMockupPage), { loading }),
    "laptop-mockup": dynamic(() => import("./laptop-mockup").then((m) => m.LaptopMockupPage), { loading }),
    "phone-mockup": dynamic(() => import("./phone-mockup").then((m) => m.PhoneMockupPage), { loading }),
    "mac-window-frame": dynamic(() => import("./mac-window-frame").then((m) => m.MacWindowFramePage), { loading }),
    "windows-window-frame": dynamic(() => import("./windows-window-frame").then((m) => m.WindowsWindowFramePage), { loading }),
    "app-icon-generator": dynamic(() => import("./app-icon-generator").then((m) => m.AppIconGeneratorPage), { loading }),
    "favicon-generator": dynamic(() => import("./favicon-generator").then((m) => m.FaviconGeneratorPage), { loading }),
    "text-favicon": dynamic(() => import("./text-favicon").then((m) => m.TextFaviconPage), { loading }),
    "placeholder-image-generator": dynamic(() => import("./placeholder-image-generator").then((m) => m.PlaceholderImageGeneratorPage), { loading }),
};
