import { LetterCaseToolsSuitePage } from "@/app/letter-case-tools/_components/letter-case-tools-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<LetterCaseToolsSuitePage />}>
            <SuiteToolList suite={toolSuite("letter-case-tools")} />
            <ToolHelp path="/letter-case-tools" />
        </ToolPageShell>
    );
}
