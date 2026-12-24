import { MarketingToolsSuitePage } from "@/app/marketing-tools/_components/marketing-tools-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<MarketingToolsSuitePage />}>
            <SuiteToolList suite={toolSuite("marketing-tools")} />
            <ToolHelp path="/marketing-tools" />
        </ToolPageShell>
    );
}
