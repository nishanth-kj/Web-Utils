import { CodeFormatterPage } from "@/app/code-formatter/_components/code-formatter-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<CodeFormatterPage />}>
            <SuiteToolList suite={toolSuite("code-formatter")} />
            <ToolHelp path="/code-formatter" />
        </ToolPageShell>
    );
}
