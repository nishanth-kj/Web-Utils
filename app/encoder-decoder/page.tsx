import { EncoderDecoderPage } from "@/app/encoder-decoder/_components/encoder-decoder-page";
import { SuiteToolList } from "@/components/tool-kit/suite-tool-list";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { toolSuite } from "@/lib/catalog/tool-suites";

export default function Page() {
    return (
        <ToolPageShell toolSlot={<EncoderDecoderPage />}>
            <SuiteToolList suite={toolSuite("encoder-decoder")} />
            <ToolHelp path="/encoder-decoder" />
        </ToolPageShell>
    );
}
