"use client";

import { ToolSuitePage } from "@/components/tool-kit/tool-suite";
import { toolSuite } from "@/lib/catalog/tool-suites";
import { PANELS } from "./panels";

export function MarketingToolsSuitePage() {
    return <ToolSuitePage suite={toolSuite("marketing-tools")} panels={PANELS} />;
}
