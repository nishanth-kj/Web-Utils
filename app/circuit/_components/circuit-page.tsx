"use client";

import dynamic from "next/dynamic";
import { useState, useSyncExternalStore } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AnalogSimulator } from "./analog/analog-simulator";
import { useText } from "@/components/layout/page-text";

// Loaded when the Logic tab is first opened.
const LogicSimulator = dynamic(() => import("./logic/logic-simulator").then((module) => module.LogicSimulator), { ssr: false });

type Mode = "analog" | "logic";
const MODE_KEY = "web-circuit-mode";

// The tab used last in this browser tab; #logic links straight to logic mode.
// Read as an external store so the prerendered page (always Analog) hydrates
// cleanly before switching.
const noSubscription = () => () => {};
const storedMode = (): Mode =>
    window.location.hash === "#logic" || sessionStorage.getItem(MODE_KEY) === "logic" ? "logic" : "analog";

export function CircuitPage() {
    const tx = useText();
    const initialMode = useSyncExternalStore(noSubscription, storedMode, () => "analog" as const);
    const [chosenMode, setChosenMode] = useState<Mode | null>(null);
    const mode = chosenMode ?? initialMode;

    const changeMode = (next: string) => {
        setChosenMode(next as Mode);
        sessionStorage.setItem(MODE_KEY, next);
    };

    const modes = (
        <Tabs value={mode} onValueChange={changeMode}>
            <TabsList className="h-9 bg-muted/50">
                <TabsTrigger value="analog" className="px-3 text-xs">{tx("Analog")}</TabsTrigger>
                <TabsTrigger value="logic" className="px-3 text-xs">{tx("Logic gates")}</TabsTrigger>
            </TabsList>
        </Tabs>
    );

    return (
        <>
            <h1 className="sr-only">{tx("Circuit Simulator")}</h1>
            {mode === "analog" ? <AnalogSimulator modes={modes} /> : <LogicSimulator modes={modes} />}
        </>
    );
}
