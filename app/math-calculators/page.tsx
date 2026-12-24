import { MathCalculatorsSuitePage } from "@/app/math-calculators/_components/math-calculators-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<MathCalculatorsSuitePage />}>
            <SuiteToolList suite={toolSuite("math-calculators")} />
            <ToolHelp path="/math-calculators" />
        </ToolPageShell>
    );
}
