"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "loan-calculator": dynamic(() => import("./loan-calculator").then((m) => m.LoanCalculatorPage), { loading }),
    "emi-calculator": dynamic(() => import("./emi-calculator").then((m) => m.EmiCalculatorPage), { loading }),
    "mortgage-calculator": dynamic(() => import("./mortgage-calculator").then((m) => m.MortgageCalculatorPage), { loading }),
    "compound-interest-calculator": dynamic(() => import("./compound-interest-calculator").then((m) => m.CompoundInterestCalculatorPage), { loading }),
    "simple-interest-calculator": dynamic(() => import("./simple-interest-calculator").then((m) => m.SimpleInterestCalculatorPage), { loading }),
    "savings-goal-calculator": dynamic(() => import("./savings-goal-calculator").then((m) => m.SavingsGoalCalculatorPage), { loading }),
    "sip-calculator": dynamic(() => import("./sip-calculator").then((m) => m.SipCalculatorPage), { loading }),
    "inflation-calculator": dynamic(() => import("./inflation-calculator").then((m) => m.InflationCalculatorPage), { loading }),
    "rule-of-72": dynamic(() => import("./rule-of-72").then((m) => m.RuleOf72Page), { loading }),
    "net-worth-calculator": dynamic(() => import("./net-worth-calculator").then((m) => m.NetWorthCalculatorPage), { loading }),
    "salary-converter": dynamic(() => import("./salary-converter").then((m) => m.SalaryConverterPage), { loading }),
    "tip-calculator": dynamic(() => import("./tip-calculator").then((m) => m.TipCalculatorPage), { loading }),
    "split-bill-calculator": dynamic(() => import("./split-bill-calculator").then((m) => m.SplitBillCalculatorPage), { loading }),
    "discount-calculator": dynamic(() => import("./discount-calculator").then((m) => m.DiscountCalculatorPage), { loading }),
    "vat-sales-tax-calculator": dynamic(() => import("./vat-sales-tax-calculator").then((m) => m.VatSalesTaxCalculatorPage), { loading }),
    "unit-price-comparison": dynamic(() => import("./unit-price-comparison").then((m) => m.UnitPriceComparisonPage), { loading }),
    "currency-formatter": dynamic(() => import("./currency-formatter").then((m) => m.CurrencyFormatterPage), { loading }),
    "amount-in-words": dynamic(() => import("./amount-in-words").then((m) => m.AmountInWordsPage), { loading }),
};
