import { UnitConverterSuitePage } from "@/app/unit-converter/_components/unit-converter-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<UnitConverterSuitePage />}>
            <SuiteToolList suite={toolSuite("unit-converter")} />
            <ToolHelp path="/unit-converter" />
        </ToolPageShell>
    );
}
