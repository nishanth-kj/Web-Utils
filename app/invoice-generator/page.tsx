import { InvoiceGeneratorSuitePage } from "@/app/invoice-generator/_components/invoice-generator-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<InvoiceGeneratorSuitePage />}>
            <SuiteToolList suite={toolSuite("invoice-generator")} />
            <ToolHelp path="/invoice-generator" />
        </ToolPageShell>
    );
}
