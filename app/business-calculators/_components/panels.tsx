"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "profit-margin-calculator": dynamic(() => import("./profit-margin-calculator").then((m) => m.ProfitMarginCalculatorPage), { loading }),
    "markup-calculator": dynamic(() => import("./markup-calculator").then((m) => m.MarkupCalculatorPage), { loading }),
    "break-even-calculator": dynamic(() => import("./break-even-calculator").then((m) => m.BreakEvenCalculatorPage), { loading }),
    "roi-calculator": dynamic(() => import("./roi-calculator").then((m) => m.RoiCalculatorPage), { loading }),
    "roas-calculator": dynamic(() => import("./roas-calculator").then((m) => m.RoasCalculatorPage), { loading }),
    "revenue-calculator": dynamic(() => import("./revenue-calculator").then((m) => m.RevenueCalculatorPage), { loading }),
    "saas-metrics-calculator": dynamic(() => import("./saas-metrics-calculator").then((m) => m.SaasMetricsCalculatorPage), { loading }),
    "cagr-calculator": dynamic(() => import("./cagr-calculator").then((m) => m.CagrCalculatorPage), { loading }),
    "npv-irr-calculator": dynamic(() => import("./npv-irr-calculator").then((m) => m.NpvIrrCalculatorPage), { loading }),
    "payback-period-calculator": dynamic(() => import("./payback-period-calculator").then((m) => m.PaybackPeriodCalculatorPage), { loading }),
    "cash-flow-forecast": dynamic(() => import("./cash-flow-forecast").then((m) => m.CashFlowForecastPage), { loading }),
    "depreciation-calculator": dynamic(() => import("./depreciation-calculator").then((m) => m.DepreciationCalculatorPage), { loading }),
    "commission-calculator": dynamic(() => import("./commission-calculator").then((m) => m.CommissionCalculatorPage), { loading }),
    "eoq-calculator": dynamic(() => import("./eoq-calculator").then((m) => m.EoqCalculatorPage), { loading }),
    "freelance-rate-calculator": dynamic(() => import("./freelance-rate-calculator").then((m) => m.FreelanceRateCalculatorPage), { loading }),
    "meeting-cost-calculator": dynamic(() => import("./meeting-cost-calculator").then((m) => m.MeetingCostCalculatorPage), { loading }),
    "conversion-rate-calculator": dynamic(() => import("./conversion-rate-calculator").then((m) => m.ConversionRateCalculatorPage), { loading }),
    "cpc-calculator": dynamic(() => import("./cpc-calculator").then((m) => m.CpcCalculatorPage), { loading }),
    "cpm-calculator": dynamic(() => import("./cpm-calculator").then((m) => m.CpmCalculatorPage), { loading }),
    "ctr-calculator": dynamic(() => import("./ctr-calculator").then((m) => m.CtrCalculatorPage), { loading }),
};
