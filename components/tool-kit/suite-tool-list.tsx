import type { ToolSuite } from "@/lib/catalog/tool-suites";
import { suiteToolHref } from "@/lib/catalog/tool-suites";

/** Every tool in a suite with what it does, rendered on the server so search engines can read it. */
export function SuiteToolList({ suite }: { suite: ToolSuite }) {
    return (
        <section className="mx-auto w-full max-w-6xl space-y-4 px-4 pt-12 sm:px-6">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">Every tool on this page</h2>
            <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                {suite.tools.map((tool) => (
                    <div key={tool.id}>
                        <dt className="text-sm font-medium">
                            <a href={suiteToolHref(suite.slug, tool.id)} className="text-foreground hover:text-primary hover:underline">
                                {tool.name}
                            </a>
                        </dt>
                        <dd className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{tool.description}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}
