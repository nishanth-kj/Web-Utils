import { RequestBuilderPage } from "@/app/request-builder/_components/request-builder-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<RequestBuilderPage />}>
            <SuiteToolList suite={toolSuite("request-builder")} />
            <ToolHelp path="/request-builder" />
        </ToolPageShell>
    );
}
