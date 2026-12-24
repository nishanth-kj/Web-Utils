import { MarkdownToolsSuitePage } from "@/app/markdown-tools/_components/markdown-tools-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<MarkdownToolsSuitePage />}>
            <SuiteToolList suite={toolSuite("markdown-tools")} />
            <ToolHelp path="/markdown-tools" />
        </ToolPageShell>
    );
}
