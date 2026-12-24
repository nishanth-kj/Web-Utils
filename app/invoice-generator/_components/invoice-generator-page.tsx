"use client";

import { ToolSuitePage } from "@/components/tool-kit/tool-suite";
import { toolSuite } from "@/lib/catalog/tool-suites";
import { PANELS } from "./panels";

export function InvoiceGeneratorSuitePage() {
    return <ToolSuitePage suite={toolSuite("invoice-generator")} panels={PANELS} />;
}
