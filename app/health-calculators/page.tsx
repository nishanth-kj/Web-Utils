import { HealthCalculatorsSuitePage } from "@/app/health-calculators/_components/health-calculators-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<HealthCalculatorsSuitePage />}>
            <SuiteToolList suite={toolSuite("health-calculators")} />
            <ToolHelp path="/health-calculators" />
        </ToolPageShell>
    );
}
