const VOID_TAGS: Set<string> = new Set([
    "area", "base", "br", "col", "embed", "hr", "img", "input", "link",
    "meta", "param", "source", "track", "wbr",
]);

export interface HtmlValidationIssue {
    line: number;
    col: number;
    message: string;
}

/** Everything that starts with "<". Script, style, textarea and title content is text, so tags inside it do not count. */
const MARKUP = new RegExp(
    [
        String.raw`<!--[\s\S]*?(?:-->|$)`,
        String.raw`<\?[\s\S]*?(?:\?>|$)`,
        String.raw`<![^>]*>`,
        String.raw`</(?<close>[a-zA-Z][a-zA-Z0-9:-]*)\s*>`,
        String.raw`<(?<raw>script|style|textarea|title)(?![\w:-])(?:"[^"]*"|'[^']*'|[^'">])*>[\s\S]*?(?:</\k<raw>\s*>|(?<rawOpen>$))`,
        String.raw`<(?<open>[a-zA-Z][a-zA-Z0-9:-]*)(?:"[^"]*"|'[^']*'|[^'">])*>`,
        String.raw`</?(?<cut>[a-zA-Z][a-zA-Z0-9:-]*)`,
    ].join("|"),
    "gi",
);

export function validateHtmlIssues(text: string): HtmlValidationIssue[] {
    const issues: HtmlValidationIssue[] = [];

    if (!text.trim()) {
        return [{ line: 1, col: 1, message: "No HTML input provided." }];
    }

    const markup = text.replace(/<!--[\s\S]*?(?:-->|$)/g, "");
    if (!/^\s*<!DOCTYPE\s+html\b/i.test(markup)) {
        issues.push({ line: 1, col: 1, message: "Consider adding a DOCTYPE declaration." });
    }
    for (const tag of ["html", "head", "body"]) {
        if (!new RegExp(`<${tag}(?![\\w-])`, "i").test(markup)) {
            issues.push({ line: 1, col: 1, message: `Missing <${tag}> tag.` });
        }
    }

    // Matches come in order, so the position is counted on from the last one.
    let line = 1;
    let lineStart = 0;
    let counted = 0;
    const position = (index: number) => {
        for (; counted < index; counted++) {
            if (text[counted] === "\n") {
                line++;
                lineStart = counted + 1;
            }
        }
        return { line, col: index - lineStart + 1 };
    };

    const tagStack: { name: string; line: number; col: number }[] = [];
    for (const match of text.matchAll(MARKUP)) {
        const { close, raw, rawOpen, open, cut } = match.groups ?? {};
        const at = position(match.index);
        if (close) {
            const name = close.toLowerCase();
            const top = tagStack[tagStack.length - 1];
            if (!top) {
                issues.push({ ...at, message: `Unexpected closing tag </${name}>` });
            } else if (top.name === name) {
                tagStack.pop();
            } else {
                issues.push({ ...at, message: `Closing tag </${name}> does not match <${top.name}>` });
                // When an outer tag is closed, everything left open inside it is unclosed; carry on after it.
                const opener = tagStack.findLastIndex((tag) => tag.name === name);
                if (opener >= 0) {
                    for (const tag of tagStack.splice(opener).slice(1).reverse()) {
                        issues.push({ line: tag.line, col: tag.col, message: `Unclosed tag <${tag.name}>` });
                    }
                }
            }
        } else if (raw) {
            if (rawOpen !== undefined) issues.push({ ...at, message: `Unclosed tag <${raw.toLowerCase()}>` });
        } else if (open) {
            const name = open.toLowerCase();
            if (!VOID_TAGS.has(name) && !/\/\s*>$/.test(match[0])) tagStack.push({ name, ...at });
        } else if (cut) {
            issues.push({ ...at, message: `Tag <${cut.toLowerCase()}> has no closing ">", or a quote inside it is not closed.` });
        }
    }

    for (const tag of tagStack.reverse()) {
        issues.push({ line: tag.line, col: tag.col, message: `Unclosed tag <${tag.name}>` });
    }

    return issues;
}

export function validateHtml(text: string): string {
    if (!text.trim()) {
        return "Error: No HTML input provided.";
    }

    const issues = validateHtmlIssues(text);
    if (issues.length === 0) {
        return "HTML is valid.";
    }
    return issues.map((issue) => `${issue.line}:${issue.col}: ${issue.message}`).join("\n");
}
