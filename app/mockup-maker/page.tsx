import { MockupMakerSuitePage } from "@/app/mockup-maker/_components/mockup-maker-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<MockupMakerSuitePage />}>
            <SuiteToolList suite={toolSuite("mockup-maker")} />
            <ToolHelp path="/mockup-maker" />
        </ToolPageShell>
    );
}
