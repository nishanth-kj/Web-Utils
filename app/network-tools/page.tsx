import { NetworkToolsPage } from "@/app/network-tools/_components/network-tools-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<NetworkToolsPage />}>
            <SuiteToolList suite={toolSuite("network-tools")} />
            <ToolHelp path="/network-tools" />
        </ToolPageShell>
    );
}
