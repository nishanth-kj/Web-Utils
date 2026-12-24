import { BusinessCalculatorsSuitePage } from "@/app/business-calculators/_components/business-calculators-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<BusinessCalculatorsSuitePage />}>
            <SuiteToolList suite={toolSuite("business-calculators")} />
            <ToolHelp path="/business-calculators" />
        </ToolPageShell>
    );
}
