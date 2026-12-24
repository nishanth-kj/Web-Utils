"use client";

import { ToolSuitePage } from "@/components/tool-kit/tool-suite";
import { toolSuite } from "@/lib/catalog/tool-suites";
import { PANELS } from "./panels";

export function LetterCaseToolsSuitePage() {
    return <ToolSuitePage suite={toolSuite("letter-case-tools")} panels={PANELS} />;
}
