"use client";

import { Suspense, useMemo, useState, type ComponentType } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { CenteredToolColumn } from "@/components/tool-kit/frame";
import { OptionSelect } from "@/components/tool-kit/option-select";
import { SuiteContext, type SuiteContextValue } from "@/components/tool-kit/suite-context";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { searchSuiteTools, suiteToolHref, type SuiteTool, type ToolSuite } from "@/lib/catalog/tool-suites";
import { cn } from "@/lib/utils";

export type SuitePanels = Record<string, ComponentType>;

function createTextStore(shared: boolean): SuiteContextValue {
    let text = "";
    return {
        readText: () => (shared ? text : ""),
        writeText: (next) => {
            text = next;
        },
    };
}

/** Several related tools on one page. `?tool=<id>` picks the open one, so each can be linked to. */
export function ToolSuitePage({ suite, panels }: { suite: ToolSuite; panels: SuitePanels }) {
    const [store] = useState(() => createTextStore(suite.sharesText));
    return (
        <SuiteContext.Provider value={store}>
            <Suspense fallback={<SuiteView suite={suite} panels={panels} active={suite.tools[0]} />}>
                <SuiteFromUrl suite={suite} panels={panels} />
            </Suspense>
        </SuiteContext.Provider>
    );
}

function SuiteFromUrl({ suite, panels }: { suite: ToolSuite; panels: SuitePanels }) {
    const id = useSearchParams().get("tool");
    const active = suite.tools.find((tool) => tool.id === id) ?? suite.tools[0];
    return <SuiteView suite={suite} panels={panels} active={active} />;
}

function SuiteView({ suite, panels, active }: { suite: ToolSuite; panels: SuitePanels; active: SuiteTool }) {
    const [query, setQuery] = useState("");
    const matches = useMemo(() => searchSuiteTools(suite, query), [suite, query]);
    const Panel = panels[active.id];
    const open = (id: string) => window.history.pushState(null, "", suiteToolHref(suite.slug, id));

    return (
        <CenteredToolColumn gridClassName="grid-cols-[minmax(0,1fr)_minmax(0,72rem)_minmax(0,1fr)]">
            <header className="space-y-2">
                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{suite.name}</h1>
                <p className="text-sm text-muted-foreground">{suite.description}</p>
            </header>
            <div className="grid min-w-0 gap-4 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-6">
                <div className="space-y-2 md:hidden">
                    <Label htmlFor={`${suite.slug}-tool`}>Tool</Label>
                    <OptionSelect
                        id={`${suite.slug}-tool`}
                        value={active.id}
                        onValueChange={open}
                        options={suite.tools.map((tool) => ({ value: tool.id, label: tool.name }))}
                    />
                </div>
                <nav aria-label={`${suite.name} list`} className="hidden space-y-3 md:block">
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            type="search"
                            value={query}
                            placeholder="Find a tool"
                            aria-label={`Search ${suite.name}`}
                            autoComplete="off"
                            className="pl-8"
                            onChange={(event) => setQuery(event.target.value)}
                        />
                    </div>
                    <ul className="space-y-0.5">
                        {matches.map((tool) => (
                            <li key={tool.id}>
                                <a
                                    href={suiteToolHref(suite.slug, tool.id)}
                                    aria-current={tool.id === active.id ? "page" : undefined}
                                    className={cn(
                                        "block rounded-md px-3 py-1.5 text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                        tool.id === active.id ? "bg-muted font-medium text-foreground" : "text-muted-foreground",
                                    )}
                                    onClick={(event) => {
                                        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                                        event.preventDefault();
                                        open(tool.id);
                                    }}
                                >
                                    {tool.name}
                                </a>
                            </li>
                        ))}
                    </ul>
                    {matches.length === 0 ? <p className="px-3 text-sm text-muted-foreground">No tool matches.</p> : null}
                </nav>
                <section aria-labelledby={`${suite.slug}-active`} className="min-w-0 space-y-4">
                    <div className="space-y-1">
                        <h2 id={`${suite.slug}-active`} className="text-lg font-semibold tracking-tight">
                            {active.name}
                        </h2>
                        <p className="text-sm text-muted-foreground">{active.description}</p>
                    </div>
                    <div
                        className={cn(
                            "min-w-0 overflow-hidden rounded-xl border bg-card shadow-sm",
                            active.fullHeight ? "h-[75vh] min-h-[560px]" : "p-4 sm:p-5 md:p-6",
                        )}
                    >
                        <Panel key={active.id} />
                    </div>
                </section>
            </div>
        </CenteredToolColumn>
    );
}
