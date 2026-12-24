"use client";

import { ToolSuitePage } from "@/components/tool-kit/tool-suite";
import { toolSuite } from "@/lib/catalog/tool-suites";
import { PANELS } from "./panels";

export function UnitConverterSuitePage() {
    return <ToolSuitePage suite={toolSuite("unit-converter")} panels={PANELS} />;
}
