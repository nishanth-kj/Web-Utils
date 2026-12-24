"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "color-converter": dynamic(() => import("./color-converter").then((m) => m.ColorConverterPage), { loading }),
    "color-mixer": dynamic(() => import("./color-mixer").then((m) => m.ColorMixerPage), { loading }),
    "palette-generator": dynamic(() => import("./palette-generator").then((m) => m.PaletteGeneratorPage), { loading }),
    "random-color-generator": dynamic(() => import("./random-color-generator").then((m) => m.RandomColorGeneratorPage), { loading }),
    "dark-mode-palette-generator": dynamic(() => import("./dark-mode-palette-generator").then((m) => m.DarkModePaletteGeneratorPage), { loading }),
    "color-gamut-checker": dynamic(() => import("./color-gamut-checker").then((m) => m.ColorGamutCheckerPage), { loading }),
    "color-blindness-simulator": dynamic(() => import("./color-blindness-simulator").then((m) => m.ColorBlindnessSimulatorPage), { loading }),
    "color-temperature-converter": dynamic(() => import("./color-temperature-converter").then((m) => m.ColorTemperatureConverterPage), { loading }),
    "css-filter-from-color": dynamic(() => import("./css-filter-from-color").then((m) => m.CssFilterFromColorPage), { loading }),
    "font-pairing": dynamic(() => import("./font-pairing").then((m) => m.FontPairingPage), { loading }),
    "font-preview": dynamic(() => import("./font-preview").then((m) => m.FontPreviewPage), { loading }),
};
