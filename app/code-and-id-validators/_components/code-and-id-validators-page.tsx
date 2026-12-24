"use client";

import { ToolSuitePage } from "@/components/tool-kit/tool-suite";
import { toolSuite } from "@/lib/catalog/tool-suites";
import { PANELS } from "./panels";

export function CodeAndIdValidatorsSuitePage() {
    return <ToolSuitePage suite={toolSuite("code-and-id-validators")} panels={PANELS} />;
}
