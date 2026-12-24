import { PhotoEffectsSuitePage } from "@/app/photo-effects/_components/photo-effects-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<PhotoEffectsSuitePage />}>
            <SuiteToolList suite={toolSuite("photo-effects")} />
            <ToolHelp path="/photo-effects" />
        </ToolPageShell>
    );
}
