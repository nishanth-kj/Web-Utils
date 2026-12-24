import { cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { ToolHelp, ToolSeoSection } from "@/components/tool-kit/tool-seo-section";
import { TOOLS } from "@/lib/constants/tools";
import { localizedToolName, type Locale } from "@/lib/i18n";
import { SITE_ORIGIN, isLocalizedPath, pathForLocale } from "@/lib/i18n/locale-url";
import type { PageText } from "@/lib/i18n/page-text";
import { TOOL_SEO_CONTENT, type ToolSeoContent } from "@/lib/seo/tool-seo-content";

function translateHelp(content: ToolSeoContent, locale: Locale, text: PageText): ToolSeoContent {
    const all = (list: string[]) => list.map((item) => text(item));
    const tool = TOOLS.find((entry) => entry.href === content.pagePath);
    return {
        ...content,
        pagePath: pathForLocale(locale, content.pagePath),
        toolName: localizedToolName(locale, tool?.name ?? content.toolName),
        what: text(content.what),
        steps: all(content.steps),
        examples: content.examples?.map((example) => ({ title: text(example.title), body: text(example.body) })),
        limits: content.limits && all(content.limits),
        errors: content.errors.map((error) => ({ title: text(error.title), description: text(error.description) })),
        faqs: content.faqs.map((faq) => ({ question: text(faq.question), answer: text(faq.answer) })),
        privacy: content.privacy && text(content.privacy),
    };
}

/** Structured data: translates its text and points its URLs at the translated page. */
function translateJson(value: unknown, locale: Locale, text: PageText): unknown {
    if (Array.isArray(value)) return value.map((item) => translateJson(item, locale, text));
    if (typeof value === "object" && value !== null) {
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, translateJson(item, locale, text)]));
    }
    if (typeof value !== "string") return value;
    if (value.startsWith(`${SITE_ORIGIN}/`)) return SITE_ORIGIN + pathForLocale(locale, value.slice(SITE_ORIGIN.length));
    return text(value);
}

/**
 * Translates the text a page's own markup holds, before React renders it:
 * the English page is written once and every language reuses it. Components
 * with controls translate themselves through useText().
 */
export function translatePage(node: ReactNode, locale: Locale, text: PageText): ReactNode {
    if (typeof node === "string") {
        const [, before, words, after] = /^(\s*)([\s\S]*?)(\s*)$/.exec(node) as RegExpExecArray;
        return before + text(words) + after;
    }
    if (Array.isArray(node)) return node.map((child) => translatePage(child, locale, text));
    if (!isValidElement(node)) return node;

    const element = node as ReactElement<Record<string, unknown>>;
    if (element.type === ToolHelp) {
        const { path, adsenseOnly } = element.props as { path: string; adsenseOnly?: boolean };
        const content = TOOL_SEO_CONTENT[path];
        return content ? (
            <ToolSeoSection key={element.key} {...translateHelp(content, locale, text)} adsenseOnly={adsenseOnly} locale={locale} text={text} />
        ) : null;
    }

    const props: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(element.props)) {
        if (name === "children") continue;
        if (name === "href" && typeof value === "string" && isLocalizedPath(value)) props[name] = pathForLocale(locale, value);
        else if (name === "dangerouslySetInnerHTML" && element.props.type === "application/ld+json") {
            props[name] = { __html: JSON.stringify(translateJson(JSON.parse((value as { __html: string }).__html), locale, text)) };
        } else if (name === "toolSlot") props[name] = translatePage(value as ReactNode, locale, text);
    }
    const children = element.props.children as ReactNode;
    if (children === undefined || typeof children === "function") return cloneElement(element, props);
    // Spread, so React keeps treating them as fixed children that need no keys.
    return Array.isArray(children)
        ? cloneElement(element, props, ...children.map((child) => translatePage(child, locale, text)))
        : cloneElement(element, props, translatePage(children, locale, text));
}
