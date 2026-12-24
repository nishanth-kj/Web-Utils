"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "number-base-converter": dynamic(() => import("./number-base-converter").then((m) => m.NumberBaseConverterPage), { loading }),
    "bitwise-calculator": dynamic(() => import("./bitwise-calculator").then((m) => m.BitwiseCalculatorPage), { loading }),
    "roman-numeral-converter": dynamic(() => import("./roman-numeral-converter").then((m) => m.RomanNumeralConverterPage), { loading }),
    "number-to-words": dynamic(() => import("./number-to-words").then((m) => m.NumberToWordsPage), { loading }),
    "random-number-generator": dynamic(() => import("./random-number-generator").then((m) => m.RandomNumberGeneratorPage), { loading }),
    "random-picker": dynamic(() => import("./random-picker").then((m) => m.RandomPickerPage), { loading }),
    "random-name-generator": dynamic(() => import("./random-name-generator").then((m) => m.RandomNameGeneratorPage), { loading }),
    "random-team-generator": dynamic(() => import("./random-team-generator").then((m) => m.RandomTeamGeneratorPage), { loading }),
    "dice-roller": dynamic(() => import("./dice-roller").then((m) => m.DiceRollerPage), { loading }),
    "ohms-law": dynamic(() => import("./ohms-law").then((m) => m.OhmsLawPage), { loading }),
    "speed-distance-time": dynamic(() => import("./speed-distance-time").then((m) => m.SpeedDistanceTimePage), { loading }),
};
