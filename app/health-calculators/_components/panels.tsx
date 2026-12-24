"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "bmi-calculator": dynamic(() => import("./bmi-calculator").then((m) => m.BmiCalculatorPage), { loading }),
    "body-fat-calculator": dynamic(() => import("./body-fat-calculator").then((m) => m.BodyFatCalculatorPage), { loading }),
    "calorie-calculator": dynamic(() => import("./calorie-calculator").then((m) => m.CalorieCalculatorPage), { loading }),
    "ideal-weight-calculator": dynamic(() => import("./ideal-weight-calculator").then((m) => m.IdealWeightCalculatorPage), { loading }),
    "running-pace-calculator": dynamic(() => import("./running-pace-calculator").then((m) => m.RunningPaceCalculatorPage), { loading }),
    "sleep-calculator": dynamic(() => import("./sleep-calculator").then((m) => m.SleepCalculatorPage), { loading }),
    "due-date-calculator": dynamic(() => import("./due-date-calculator").then((m) => m.DueDateCalculatorPage), { loading }),
};
