"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "convert-units": dynamic(() => import("./convert-units").then((m) => m.UnitConverterPage), { loading }),
    "length-converter": dynamic(() => import("./length-converter").then((m) => m.LengthConverterPage), { loading }),
    "weight-converter": dynamic(() => import("./weight-converter").then((m) => m.WeightConverterPage), { loading }),
    "temperature-converter": dynamic(() => import("./temperature-converter").then((m) => m.TemperatureConverterPage), { loading }),
    "area-converter": dynamic(() => import("./area-converter").then((m) => m.AreaConverterPage), { loading }),
    "volume-converter": dynamic(() => import("./volume-converter").then((m) => m.VolumeConverterPage), { loading }),
    "speed-converter": dynamic(() => import("./speed-converter").then((m) => m.SpeedConverterPage), { loading }),
    "data-size-converter": dynamic(() => import("./data-size-converter").then((m) => m.DataSizeConverterPage), { loading }),
    "cooking-converter": dynamic(() => import("./cooking-converter").then((m) => m.CookingConverterPage), { loading }),
    "shoe-size-converter": dynamic(() => import("./shoe-size-converter").then((m) => m.ShoeSizeConverterPage), { loading }),
    "resolution-calculator": dynamic(() => import("./resolution-calculator").then((m) => m.ResolutionCalculatorPage), { loading }),
    "aspect-ratio-calculator": dynamic(() => import("./aspect-ratio-calculator").then((m) => m.AspectRatioCalculatorPage), { loading }),
    "dpi-print-size-calculator": dynamic(() => import("./dpi-print-size-calculator").then((m) => m.DpiPrintSizeCalculatorPage), { loading }),
    "fuel-cost-calculator": dynamic(() => import("./fuel-cost-calculator").then((m) => m.FuelCostCalculatorPage), { loading }),
    "electricity-cost-calculator": dynamic(() => import("./electricity-cost-calculator").then((m) => m.ElectricityCostCalculatorPage), { loading }),
};
