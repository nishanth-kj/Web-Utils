import { TextConvertersSuitePage } from "@/app/text-converters/_components/text-converters-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<TextConvertersSuitePage />}>
            <SuiteToolList suite={toolSuite("text-converters")} />
            <ToolHelp path="/text-converters" />
        </ToolPageShell>
    );
}
