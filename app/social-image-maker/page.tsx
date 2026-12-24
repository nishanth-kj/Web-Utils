import { SocialImageMakerSuitePage } from "@/app/social-image-maker/_components/social-image-maker-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<SocialImageMakerSuitePage />}>
            <SuiteToolList suite={toolSuite("social-image-maker")} />
            <ToolHelp path="/social-image-maker" />
        </ToolPageShell>
    );
}
