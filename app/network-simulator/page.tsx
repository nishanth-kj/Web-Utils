import { NetworkSimulator } from "@/app/network-simulator/_components/network-simulator";
import { ToolPageShell } from "@/components/tool-kit/tool-page-shell";
import { ToolHelp } from "@/components/tool-kit/tool-seo-section";

export default function Page() {
    return (
        <ToolPageShell
            toolSlot={
                <>
                    <h1 className="sr-only">Online Network Simulator</h1>
                    <NetworkSimulator />
                </>
            }
        >
            <ToolHelp path="/network-simulator" />
        </ToolPageShell>
    );
}
