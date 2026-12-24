import { VideoToolsSuitePage } from "@/app/video-tools/_components/video-tools-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<VideoToolsSuitePage />}>
            <SuiteToolList suite={toolSuite("video-tools")} />
            <ToolHelp path="/video-tools" />
        </ToolPageShell>
    );
}
