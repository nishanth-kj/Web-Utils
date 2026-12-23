"use client";

import { ToolSuitePage } from "@/components/tool-kit/tool-suite";
import { toolSuite } from "@/lib/catalog/tool-suites";
import { PANELS } from "./panels";
import { RequestProvider } from "./request-form";

export function RequestBuilderPage() {
    return (
        <RequestProvider>
            <ToolSuitePage suite={toolSuite("request-builder")} panels={PANELS} />
        </RequestProvider>
    );
}
