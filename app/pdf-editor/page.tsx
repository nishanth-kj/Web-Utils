import { PdfEditorPage } from "@/app/pdf-editor/_components/pdf-editor-page";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { catalogMetadata } from "@/lib/catalog";

export const metadata = catalogMetadata("pdf-editor");

export default function Page() {
    return (
        <ToolPageShell toolSlot={<PdfEditorPage />}>
            <ToolHelp path="/pdf-editor" adsenseOnly />
        </ToolPageShell>
    );
}
