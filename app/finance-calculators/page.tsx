import { FinanceCalculatorsSuitePage } from "@/app/finance-calculators/_components/finance-calculators-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<FinanceCalculatorsSuitePage />}>
            <SuiteToolList suite={toolSuite("finance-calculators")} />
            <ToolHelp path="/finance-calculators" />
        </ToolPageShell>
    );
}
