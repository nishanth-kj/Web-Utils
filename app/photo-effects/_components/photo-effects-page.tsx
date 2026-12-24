"use client";

import { ToolSuitePage } from "@/components/tool-kit/tool-suite";
import { toolSuite } from "@/lib/catalog/tool-suites";
import { PANELS } from "./panels";

export function PhotoEffectsSuitePage() {
    return <ToolSuitePage suite={toolSuite("photo-effects")} panels={PANELS} />;
}
