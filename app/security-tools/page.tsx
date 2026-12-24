import { SecurityToolsSuitePage } from "@/app/security-tools/_components/security-tools-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<SecurityToolsSuitePage />}>
            <SuiteToolList suite={toolSuite("security-tools")} />
            <ToolHelp path="/security-tools" />
        </ToolPageShell>
    );
}
