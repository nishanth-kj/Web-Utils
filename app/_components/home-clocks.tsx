"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Check, ChevronDown, Clock, Copy, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/layout/locale-provider";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { allTimeZones, MAX_EXTRA_CLOCKS, parseWorldClocks, WORLD_CLOCKS_KEY, zoneCity, zoneOffset, type WorldClocks } from "@/lib/world-clocks";

const PILL = "inline-flex h-7 items-center rounded-full border border-border/70 bg-background text-xs text-foreground";

/** The Unix timestamp, the time in a zone of the visitor's choice, and any clocks they added. */
export function HomeClocks() {
    const { t, locale } = useI18n();
    const [now, setNow] = useState<number | null>(null);
    const [clocks, setClocks] = useState<WorldClocks>({ main: null, extra: [] });

    // The time and the saved zones are only known in the browser.
    useEffect(() => {
        let saved: string | null = null;
        try {
            saved = localStorage.getItem(WORLD_CLOCKS_KEY);
        } catch {
            // Storage is blocked: show local time.
        }
        setClocks(parseWorldClocks(saved));
        const tick = () => setNow(Date.now());
        tick();
        const timer = window.setInterval(tick, 1000);
        return () => window.clearInterval(timer);
    }, []);

    const save = (next: WorldClocks) => {
        setClocks(next);
        try {
            localStorage.setItem(WORLD_CLOCKS_KEY, JSON.stringify(next));
        } catch {
            // Storage is blocked: the choice lasts until the page closes.
        }
    };

    const formats = useMemo(() => {
        const make = (zone: string | null) => {
            const timeZone = zone ?? undefined;
            return {
                time: new Intl.DateTimeFormat(locale, { timeZone, hour: "numeric", minute: "2-digit", second: "2-digit" }),
                full: new Intl.DateTimeFormat(locale, { timeZone, dateStyle: "full", timeStyle: "long" }),
            };
        };
        return { main: make(clocks.main), extra: clocks.extra.map(make) };
    }, [locale, clocks]);

    const epoch = now === null ? null : Math.floor(now / 1000);
    const zoneName = (zone: string | null) => (zone ? zoneCity(zone) : t("home.localTime"));

    return (
        <div className="flex flex-wrap items-center gap-2">
            <button
                type="button"
                title={t("home.copyEpoch")}
                onClick={() => {
                    if (epoch === null) return;
                    void navigator.clipboard.writeText(String(epoch)).then(() => toast.success(t("home.copiedEpoch")));
                }}
                className={`${PILL} gap-2 px-2.5 font-mono transition-colors hover:bg-accent`}
            >
                <span className="size-1.5 rounded-full bg-emerald-500" />
                <span className="tabular-nums">{epoch ?? "—"}</span>
                <Copy className="size-3 text-muted-foreground" />
            </button>
            {now === null ? null : (
                <>
                    <ZonePicker selected={clocks.main} allowLocal onSelect={(main) => save({ ...clocks, main })}>
                        <button type="button" title={`${formats.main.full.format(now)} · ${t("home.timeZone")}`} className={`${PILL} gap-1.5 px-2.5 transition-colors hover:bg-accent`}>
                            <Clock className="size-3 text-muted-foreground" />
                            <span className="font-medium tabular-nums">{formats.main.time.format(now)}</span>
                            <span className="text-muted-foreground">{zoneName(clocks.main)}</span>
                            <ChevronDown className="size-3 text-muted-foreground" />
                        </button>
                    </ZonePicker>
                    {clocks.extra.map((zone, i) => (
                        <span key={zone} title={formats.extra[i].full.format(now)} className={`${PILL} gap-1.5 pl-2.5 pr-1`}>
                            <span className="font-medium tabular-nums">{formats.extra[i].time.format(now)}</span>
                            <span className="text-muted-foreground">{zoneCity(zone)}</span>
                            <button
                                type="button"
                                aria-label={`${t("home.removeClock")}: ${zoneCity(zone)}`}
                                onClick={() => save({ ...clocks, extra: clocks.extra.filter((other) => other !== zone) })}
                                className="grid size-5 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
                            >
                                <X className="size-3" />
                            </button>
                        </span>
                    ))}
                    {clocks.extra.length < MAX_EXTRA_CLOCKS ? (
                        <ZonePicker onSelect={(zone) => zone && save({ ...clocks, extra: [...clocks.extra.filter((other) => other !== zone), zone] })}>
                            <button type="button" title={t("home.addClock")} aria-label={t("home.addClock")} className={`${PILL} w-7 justify-center text-muted-foreground transition-colors hover:bg-accent hover:text-foreground`}>
                                <Plus className="size-3.5" />
                            </button>
                        </ZonePicker>
                    ) : null}
                </>
            )}
        </div>
    );
}

function ZonePicker({ selected, allowLocal = false, onSelect, children }: { selected?: string | null; allowLocal?: boolean; onSelect: (zone: string | null) => void; children: ReactNode }) {
    const { t } = useI18n();
    const [open, setOpen] = useState(false);
    const choose = (zone: string | null) => {
        setOpen(false);
        onSelect(zone);
    };
    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>{children}</PopoverTrigger>
            <PopoverContent align="start" className="w-72 p-0">
                {open ? <ZoneList selected={selected} allowLocal={allowLocal} label={t("home.timeZone")} local={t("home.localTime")} empty={t("command.empty")} choose={choose} /> : null}
            </PopoverContent>
        </Popover>
    );
}

function ZoneList({ selected, allowLocal, label, local, empty, choose }: { selected?: string | null; allowLocal: boolean; label: string; local: string; empty: string; choose: (zone: string | null) => void }) {
    const [zones] = useState(() => allTimeZones().map((zone) => ({ zone, offset: zoneOffset(zone, Date.now()) })));
    return (
        <Command>
            <CommandInput placeholder={label} aria-label={label} />
            <CommandList>
                <CommandEmpty>{empty}</CommandEmpty>
                <CommandGroup>
                    {allowLocal ? (
                        <CommandItem value={`local ${local}`} onSelect={() => choose(null)}>
                            {local}
                            {selected === null ? <Check className="ml-auto size-4" /> : null}
                        </CommandItem>
                    ) : null}
                    {zones.map(({ zone, offset }) => (
                        <CommandItem key={zone} value={`${zone.replaceAll("_", " ")} ${offset}`} onSelect={() => choose(zone)}>
                            <span className="truncate">{zone.replaceAll("_", " ")}</span>
                            <span className="ml-auto shrink-0 text-xs tabular-nums text-muted-foreground">{offset}</span>
                            {selected === zone ? <Check className="size-4" /> : null}
                        </CommandItem>
                    ))}
                </CommandGroup>
            </CommandList>
        </Command>
    );
}
