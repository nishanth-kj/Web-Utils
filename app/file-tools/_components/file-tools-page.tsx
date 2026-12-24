"use client";

import { ToolSuitePage } from "@/components/tool-kit/tool-suite";
import { toolSuite } from "@/lib/catalog/tool-suites";
import { PANELS } from "./panels";

export function FileToolsSuitePage() {
    return <ToolSuitePage suite={toolSuite("file-tools")} panels={PANELS} />;
}
