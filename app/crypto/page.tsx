import { UuidBatchGenerator } from "@/components/tools/crypto";
import type { Metadata } from "next";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";
import { metadataAlternates } from "@/lib/i18n/locale-url";

export const metadata: Metadata = {
  title: "UUID Generator",
  description: "Generate secure v4 and v7 UUIDs, one or a thousand at a time. Free online developer tool for cryptographic identifiers.",
  keywords: ["uuid generator", "guid generator", "crypto tools", "random string", "developer tools"],
  alternates: metadataAlternates("/crypto"),
};

export default function Page() {
    return <ToolPageShell toolSlot={<UuidBatchGenerator />}>
            <ToolHelp path="/crypto" />
        </ToolPageShell>;
}
