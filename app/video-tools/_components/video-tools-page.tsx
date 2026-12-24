"use client";

import { ToolSuitePage } from "@/components/tool-kit/tool-suite";
import { toolSuite } from "@/lib/catalog/tool-suites";
import { PANELS } from "./panels";

export function VideoToolsSuitePage() {
    return <ToolSuitePage suite={toolSuite("video-tools")} panels={PANELS} />;
}
