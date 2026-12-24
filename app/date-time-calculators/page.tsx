import { DateTimeCalculatorsSuitePage } from "@/app/date-time-calculators/_components/date-time-calculators-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<DateTimeCalculatorsSuitePage />}>
            <SuiteToolList suite={toolSuite("date-time-calculators")} />
            <ToolHelp path="/date-time-calculators" />
        </ToolPageShell>
    );
}
