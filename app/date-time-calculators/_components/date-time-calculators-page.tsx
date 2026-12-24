"use client";

import { ToolSuitePage } from "@/components/tool-kit/tool-suite";
import { toolSuite } from "@/lib/catalog/tool-suites";
import { PANELS } from "./panels";

export function DateTimeCalculatorsSuitePage() {
    return <ToolSuitePage suite={toolSuite("date-time-calculators")} panels={PANELS} />;
}
