import { AudioAnalyzerSuitePage } from "@/app/audio-analyzer/_components/audio-analyzer-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<AudioAnalyzerSuitePage />}>
            <SuiteToolList suite={toolSuite("audio-analyzer")} />
            <ToolHelp path="/audio-analyzer" />
        </ToolPageShell>
    );
}
