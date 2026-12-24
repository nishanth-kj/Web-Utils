import { ImageInspectorSuitePage } from "@/app/image-inspector/_components/image-inspector-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<ImageInspectorSuitePage />}>
            <SuiteToolList suite={toolSuite("image-inspector")} />
            <ToolHelp path="/image-inspector" />
        </ToolPageShell>
    );
}
