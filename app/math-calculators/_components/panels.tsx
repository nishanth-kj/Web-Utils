"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "basic-calculator": dynamic(() => import("./basic-calculator").then((m) => m.BasicCalculatorPage), { loading }),
    "scientific-calculator": dynamic(() => import("./scientific-calculator").then((m) => m.ScientificCalculatorPage), { loading }),
    "scientific-calculator-pro": dynamic(() => import("./scientific-calculator-pro").then((m) => m.ScientificCalculatorProPage), { loading }),
    "big-number-calculator": dynamic(() => import("./big-number-calculator").then((m) => m.BigNumberCalculatorPage), { loading }),
    "fraction-calculator": dynamic(() => import("./fraction-calculator").then((m) => m.FractionCalculatorPage), { loading }),
    "ratio-calculator": dynamic(() => import("./ratio-calculator").then((m) => m.RatioCalculatorPage), { loading }),
    "proportion-calculator": dynamic(() => import("./proportion-calculator").then((m) => m.ProportionCalculatorPage), { loading }),
    "percentage-change-calculator": dynamic(() => import("./percentage-change-calculator").then((m) => m.PercentageChangeCalculatorPage), { loading }),
    "average-calculator": dynamic(() => import("./average-calculator").then((m) => m.AverageCalculatorPage), { loading }),
    "weighted-average-calculator": dynamic(() => import("./weighted-average-calculator").then((m) => m.WeightedAverageCalculatorPage), { loading }),
    "exponent-root-calculator": dynamic(() => import("./exponent-root-calculator").then((m) => m.ExponentRootCalculatorPage), { loading }),
    "logarithm-calculator": dynamic(() => import("./logarithm-calculator").then((m) => m.LogarithmCalculatorPage), { loading }),
    "factorial-calculator": dynamic(() => import("./factorial-calculator").then((m) => m.FactorialCalculatorPage), { loading }),
    "modulo-calculator": dynamic(() => import("./modulo-calculator").then((m) => m.ModuloCalculatorPage), { loading }),
    "gcd-lcm-calculator": dynamic(() => import("./gcd-lcm-calculator").then((m) => m.GcdLcmCalculatorPage), { loading }),
    "prime-checker": dynamic(() => import("./prime-checker").then((m) => m.PrimeCheckerPage), { loading }),
    "permutation-combination": dynamic(() => import("./permutation-combination").then((m) => m.PermutationCombinationPage), { loading }),
    "probability-calculator": dynamic(() => import("./probability-calculator").then((m) => m.ProbabilityCalculatorPage), { loading }),
    "linear-equation-solver": dynamic(() => import("./linear-equation-solver").then((m) => m.LinearEquationSolverPage), { loading }),
    "quadratic-equation-solver": dynamic(() => import("./quadratic-equation-solver").then((m) => m.QuadraticEquationSolverPage), { loading }),
    "matrix-calculator": dynamic(() => import("./matrix-calculator").then((m) => m.MatrixCalculatorPage), { loading }),
    "triangle-calculator": dynamic(() => import("./triangle-calculator").then((m) => m.TriangleCalculatorPage), { loading }),
    "circle-calculator": dynamic(() => import("./circle-calculator").then((m) => m.CircleCalculatorPage), { loading }),
    "shape-area-volume": dynamic(() => import("./shape-area-volume").then((m) => m.ShapeAreaVolumePage), { loading }),
    "rounding-calculator": dynamic(() => import("./rounding-calculator").then((m) => m.RoundingCalculatorPage), { loading }),
    "significant-figures": dynamic(() => import("./significant-figures").then((m) => m.SignificantFiguresPage), { loading }),
    "scientific-notation": dynamic(() => import("./scientific-notation").then((m) => m.ScientificNotationPage), { loading }),
    "statistics-calculator": dynamic(() => import("./statistics-calculator").then((m) => m.StatisticsCalculatorPage), { loading }),
    "standard-deviation-calculator": dynamic(() => import("./standard-deviation-calculator").then((m) => m.StandardDeviationCalculatorPage), { loading }),
    "percentile-calculator": dynamic(() => import("./percentile-calculator").then((m) => m.PercentileCalculatorPage), { loading }),
    "frequency-counter": dynamic(() => import("./frequency-counter").then((m) => m.FrequencyCounterPage), { loading }),
    "linear-regression-calculator": dynamic(() => import("./linear-regression-calculator").then((m) => m.LinearRegressionCalculatorPage), { loading }),
    "normal-distribution-calculator": dynamic(() => import("./normal-distribution-calculator").then((m) => m.NormalDistributionCalculatorPage), { loading }),
    "final-grade-calculator": dynamic(() => import("./final-grade-calculator").then((m) => m.FinalGradeCalculatorPage), { loading }),
    "gpa-calculator": dynamic(() => import("./gpa-calculator").then((m) => m.GpaCalculatorPage), { loading }),
};
