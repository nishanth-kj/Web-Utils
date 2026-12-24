"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Download, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { ToolFrame } from "@/components/tool-kit/frame";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { downloadBytes } from "@/lib/download";
import { createUuids, formatUuid, MAX_UUIDS, type UuidFormat, type UuidVersion } from "@/lib/uuid";
import { cn } from "@/lib/utils";
import { useText } from "@/components/layout/page-text";

const AMOUNTS = [1, 5, 10, 50, 100];
const VERSIONS: Record<UuidVersion, string> = {
    v4: "Fully random. The usual choice when you just need a unique ID.",
    v7: "Starts with the current time, so new IDs sort after older ones. Good for database keys.",
};
const OPTIONS: [keyof UuidFormat, string][] = [["hyphens", "Hyphens"], ["uppercase", "Uppercase"], ["braces", "Braces { }"]];

export function UuidBatchGenerator() {
    const tx = useText();
    const [version, setVersion] = useState<UuidVersion>("v4");
    const [amount, setAmount] = useState("5");
    const [format, setFormat] = useState<UuidFormat>({ uppercase: false, hyphens: true, braces: false });
    // Made in the browser only: values baked into the page would be the same for everyone.
    const [values, setValues] = useState<string[]>([]);
    const [copied, setCopied] = useState<number | "all" | null>(null);

    const generate = (nextVersion = version, nextAmount = amount) => {
        setCopied(null);
        setValues(createUuids(nextVersion, Number(nextAmount)));
    };

    useEffect(() => {
        const timer = window.setTimeout(() => setValues(createUuids("v4", 5)), 0);
        return () => window.clearTimeout(timer);
    }, []);

    useEffect(() => {
        if (copied === null) return;
        const timer = window.setTimeout(() => setCopied(null), 1500);
        return () => window.clearTimeout(timer);
    }, [copied]);

    const list = values.map((value) => formatUuid(value, format));

    const copy = async (text: string, which: number | "all") => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(which);
        } catch {
            toast.error(tx("Your browser blocked copying. Select the text and copy it yourself."));
        }
    };

    return (
        <ToolFrame name="UUID Generator" description={tx("Create UUIDs one at a time or up to 1,000 at once.")}>
            <div className="space-y-6">
                <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                        <Label id="uuid-version">{tx("Version")}</Label>
                        <Tabs
                            value={version}
                            onValueChange={(next) => {
                                setVersion(next as UuidVersion);
                                generate(next as UuidVersion);
                            }}
                        >
                            <TabsList aria-labelledby="uuid-version" className="w-full">
                                <TabsTrigger value="v4">{tx("v4 · random")}</TabsTrigger>
                                <TabsTrigger value="v7">{tx("v7 · sortable")}</TabsTrigger>
                            </TabsList>
                        </Tabs>
                        <p className="text-xs text-muted-foreground">{tx(VERSIONS[version])}</p>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="uuid-amount">{tx("How many")}</Label>
                        <div className="flex gap-1.5">
                            <Input
                                id="uuid-amount"
                                type="number"
                                inputMode="numeric"
                                min={1}
                                max={MAX_UUIDS}
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                onBlur={() => setAmount(String(Math.max(1, Math.min(MAX_UUIDS, Math.floor(Number(amount)) || 1))))}
                                onKeyDown={(e) => e.key === "Enter" && generate()}
                                className="w-20 shrink-0 tabular-nums"
                            />
                            {AMOUNTS.map((n) => (
                                <Button
                                    key={n}
                                    type="button"
                                    variant="outline"
                                    aria-label={tx("Create {0}", n)}
                                    aria-pressed={amount === String(n)}
                                    className={cn("min-w-0 flex-1 px-0 tabular-nums", amount === String(n) && "border-primary bg-primary/10")}
                                    onClick={() => {
                                        setAmount(String(n));
                                        generate(version, String(n));
                                    }}
                                >
                                    {n}
                                </Button>
                            ))}
                        </div>
                        <p className="text-xs text-muted-foreground">{tx("Up to")}{" "}{MAX_UUIDS.toLocaleString("en")}{" "}{tx("at once.")}</p>
                    </div>
                </div>

                <div role="group" aria-label={tx("Format")} className="flex flex-wrap gap-x-6 gap-y-3">
                    {OPTIONS.map(([key, label]) => (
                        <Label key={key} className="cursor-pointer font-normal">
                            <Switch checked={format[key]} onCheckedChange={(on) => setFormat({ ...format, [key]: on })} />
                            {tx(label)}
                        </Label>
                    ))}
                </div>

                <div className="flex flex-wrap gap-2">
                    <Button type="button" onClick={() => generate()} className="max-sm:w-full">
                        <RefreshCw className="size-4" />{" "}{tx("Generate")}
                    </Button>
                    <Button type="button" variant="outline" className="max-sm:flex-1" disabled={!list.length} onClick={() => void copy(list.join("\n"), "all")}>
                        {copied === "all" ? <Check className="size-4" /> : <Copy className="size-4" />}
                        {copied === "all" ? tx("Copied") : list.length > 1 ? tx("Copy all {0}", list.length) : tx("Copy")}
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        className="max-sm:flex-1"
                        disabled={!list.length}
                        onClick={() => downloadBytes(new TextEncoder().encode(`${list.join("\n")}\n`), "uuids.txt", "text/plain")}
                    >
                        <Download className="size-4" />{" "}{tx("Download")}
                    </Button>
                </div>

                <ol aria-label={tx("Generated UUIDs")} className="max-h-[28rem] min-h-11 divide-y overflow-y-auto rounded-lg border bg-muted/20 custom-scrollbar">
                    {list.map((text, i) => (
                        <li key={values[i]} className="flex items-center gap-3 py-1 pl-3 pr-1.5 hover:bg-muted/50">
                            <span className="w-7 shrink-0 text-right text-xs tabular-nums text-muted-foreground" aria-hidden>{i + 1}</span>
                            <code className="min-w-0 flex-1 select-all break-all font-mono text-[13px] sm:text-sm">{text}</code>
                            <Button type="button" variant="ghost" size="icon" className="size-8 shrink-0 text-muted-foreground" aria-label={copied === i ? tx("Copied") : tx("Copy UUID {0}", i + 1)} onClick={() => void copy(text, i)}>
                                {copied === i ? <Check className="size-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="size-4" />}
                            </Button>
                        </li>
                    ))}
                </ol>
            </div>
        </ToolFrame>
    );
}
