import { GitDevopsToolsPage } from "@/app/git-devops-tools/_components/git-devops-tools-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<GitDevopsToolsPage />}>
            <SuiteToolList suite={toolSuite("git-devops-tools")} />
            <ToolHelp path="/git-devops-tools" />
        </ToolPageShell>
    );
}
