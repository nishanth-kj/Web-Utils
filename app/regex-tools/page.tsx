import { RegexToolsPage } from "@/app/regex-tools/_components/regex-tools-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<RegexToolsPage />}>
            <SuiteToolList suite={toolSuite("regex-tools")} />
            <ToolHelp path="/regex-tools" />
        </ToolPageShell>
    );
}
