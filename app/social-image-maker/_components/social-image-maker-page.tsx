"use client";

import { ToolSuitePage } from "@/components/tool-kit/tool-suite";
import { toolSuite } from "@/lib/catalog/tool-suites";
import { PANELS } from "./panels";

export function SocialImageMakerSuitePage() {
    return <ToolSuitePage suite={toolSuite("social-image-maker")} panels={PANELS} />;
}
