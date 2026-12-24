"use client";

import { ToolSuitePage } from "@/components/tool-kit/tool-suite";
import { toolSuite } from "@/lib/catalog/tool-suites";
import { PANELS } from "./panels";

export function CssGeneratorsSuitePage() {
    return <ToolSuitePage suite={toolSuite("css-generators")} panels={PANELS} />;
}
