"use client";

import { ToolSuitePage } from "@/components/tool-kit/tool-suite";
import { toolSuite } from "@/lib/catalog/tool-suites";
import { PANELS } from "./panels";

export function MathCalculatorsSuitePage() {
    return <ToolSuitePage suite={toolSuite("math-calculators")} panels={PANELS} />;
}
