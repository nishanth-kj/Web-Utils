import { CodeAndIdValidatorsSuitePage } from "@/app/code-and-id-validators/_components/code-and-id-validators-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<CodeAndIdValidatorsSuitePage />}>
            <SuiteToolList suite={toolSuite("code-and-id-validators")} />
            <ToolHelp path="/code-and-id-validators" />
        </ToolPageShell>
    );
}
