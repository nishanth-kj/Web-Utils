import { ColorToolsSuitePage } from "@/app/color-tools/_components/color-tools-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<ColorToolsSuitePage />}>
            <SuiteToolList suite={toolSuite("color-tools")} />
            <ToolHelp path="/color-tools" />
        </ToolPageShell>
    );
}
