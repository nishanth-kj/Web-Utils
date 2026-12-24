import { PrivacyCheckersSuitePage } from "@/app/privacy-checkers/_components/privacy-checkers-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<PrivacyCheckersSuitePage />}>
            <SuiteToolList suite={toolSuite("privacy-checkers")} />
            <ToolHelp path="/privacy-checkers" />
        </ToolPageShell>
    );
}
