import { JsonToolsSuitePage } from "@/app/json-tools/_components/json-tools-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<JsonToolsSuitePage />}>
            <SuiteToolList suite={toolSuite("json-tools")} />
            <ToolHelp path="/json-tools" />
        </ToolPageShell>
    );
}
