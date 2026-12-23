/**
 * Protects strings, comments and similar literals while a formatter or
 * minifier rewrites the code around them. Each literal is swapped for a short
 * marker made of private-use characters, then put back unchanged.
 */

const OPEN = "\uE000";
const CLOSE = "\uE001";
const MARKER = /\uE000(\d+)\uE001/g;

export interface MaskedSource {
    code: string;
    literals: string[];
    restore: (text: string) => string;
}

/** `handle` returns replacement code, or `{ keep }` for text that must survive as written. */
export function maskLiterals(
    source: string,
    pattern: RegExp,
    handle: (literal: string, before: string, after: string) => string | { keep: string },
): MaskedSource {
    const literals: string[] = [];
    let code = "";
    let last = 0;
    for (const match of source.matchAll(pattern)) {
        const end = match.index + match[0].length;
        code += source.slice(last, match.index);
        const result = handle(match[0], source[match.index - 1] ?? "", source[end] ?? "");
        if (typeof result === "string") code += result;
        else {
            code += `${OPEN}${literals.length}${CLOSE}`;
            literals.push(result.keep);
        }
        last = end;
    }
    code += source.slice(last);
    return { code, literals, restore: (text) => text.replace(MARKER, (_, index: string) => literals[Number(index)]) };
}

/** Escapes, comments, quoted strings and unquoted url(...) values. */
export const CSS_LITERALS =
    /\/\*[\s\S]*?(?:\*\/|$)|\\[\s\S]|"[^"\\]*(?:\\[\s\S][^"\\]*)*"|'[^'\\]*(?:\\[\s\S][^'\\]*)*'|(?<![\w-])url\(\s*(?!["'\s])[^)\\]*(?:\\[\s\S][^)\\]*)*\)/gi;

const sqlPattern = (single: string, double: string) =>
    new RegExp(
        [
            "--[^\\n]*",
            "(?<!\\S)#(?=[ \\t\\r\\n])[^\\n]*",
            "\\/\\*[\\s\\S]*?(?:\\*\\/|$)",
            single,
            double,
            "`[^`]*`",
            "\\[[A-Za-z_][^\\]\\n'\"]*\\]",
            "(?<![\\w$])\\$([A-Za-z_]\\w*)?\\$[\\s\\S]*?\\$\\1\\$",
        ].join("|"),
        "g",
    );

const SQL_STANDARD = sqlPattern("'[^']*(?:''[^']*)*'", '"[^"]*(?:""[^"]*)*"');
const SQL_BACKSLASH = sqlPattern("'[^'\\\\]*(?:(?:\\\\[\\s\\S]|'')[^'\\\\]*)*'", '"[^"\\\\]*(?:(?:\\\\[\\s\\S]|"")[^"\\\\]*)*"');

/**
 * Masks SQL literals. Standard SQL treats a backslash in a string as plain
 * text; MySQL uses it as an escape, so that reading is tried when the standard
 * one leaves a quote open.
 */
export function maskSql(source: string, handle: Parameters<typeof maskLiterals>[2]): MaskedSource {
    for (const pattern of [SQL_STANDARD, SQL_BACKSLASH]) {
        const masked = maskLiterals(source, pattern, handle);
        if (!/['"`]/.test(masked.code)) return masked;
    }
    throw new Error("The SQL has a quote that is not closed.");
}

/** Applies `fn` to the parts of `code` that are not inside (...) or [...]. */
export function mapOutsideBrackets(code: string, fn: (part: string) => string): string {
    let out = "";
    let part = "";
    let depth = 0;
    for (const ch of code) {
        if (ch === "(" || ch === "[") {
            if (depth === 0) {
                out += fn(part);
                part = "";
            }
            depth++;
            part += ch;
        } else if ((ch === ")" || ch === "]") && depth > 0) {
            part += ch;
            depth--;
            if (depth === 0) {
                out += part;
                part = "";
            }
        } else part += ch;
    }
    return out + (depth === 0 ? fn(part) : part);
}

/** Splits on commas that are not inside (...) or [...]. */
export function splitTopLevelCommas(code: string): string[] {
    return mapOutsideBrackets(code, (part) => part.replace(/,/g, "\u0000")).split("\u0000");
}

/**
 * Re-indented JSON that can be pasted into code as an object literal, or null
 * when the text is not JSON or would change (integers too large for a number).
 */
export function jsonAsCode(body: string): string | null {
    let value: unknown;
    try {
        value = JSON.parse(body);
    } catch {
        return null;
    }
    const withoutStrings = body.replace(/"[^"\\]*(?:\\[\s\S][^"\\]*)*"/g, "");
    if (/\d{16,}/.test(withoutStrings) || body.includes('"__proto__"')) return null;
    return JSON.stringify(value, null, 4);
}
