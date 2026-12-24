import { NumberToolsSuitePage } from "@/app/number-tools/_components/number-tools-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<NumberToolsSuitePage />}>
            <SuiteToolList suite={toolSuite("number-tools")} />
            <ToolHelp path="/number-tools" />
        </ToolPageShell>
    );
}
