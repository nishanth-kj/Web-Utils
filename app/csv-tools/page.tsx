import { CsvToolsSuitePage } from "@/app/csv-tools/_components/csv-tools-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<CsvToolsSuitePage />}>
            <SuiteToolList suite={toolSuite("csv-tools")} />
            <ToolHelp path="/csv-tools" />
        </ToolPageShell>
    );
}
