"use client";

import { ToolSuitePage } from "@/components/tool-kit/tool-suite";
import { toolSuite } from "@/lib/catalog/tool-suites";
import { PANELS } from "./panels";

export function GitDevopsToolsPage() {
    return <ToolSuitePage suite={toolSuite("git-devops-tools")} panels={PANELS} />;
}
