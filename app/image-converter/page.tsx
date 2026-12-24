import { ImageConverterSuitePage } from "@/app/image-converter/_components/image-converter-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<ImageConverterSuitePage />}>
            <SuiteToolList suite={toolSuite("image-converter")} />
            <ToolHelp path="/image-converter" />
        </ToolPageShell>
    );
}
