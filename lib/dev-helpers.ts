/**
 * DOM-free developer helpers: regular expressions, user agents, cron, semver
 * ranges, CSS specificity, IPv4 subnets, HTTP snippet generators and simple
 * formatters. Each function returns text or stat rows and throws an Error
 * that says what to fix.
 */
import { parseCsv } from "@/lib/csv";
import { CSS_LITERALS, jsonAsCode, mapOutsideBrackets, maskLiterals, maskSql, splitTopLevelCommas } from "@/lib/source-literals";
import type { StatRow } from "@/lib/text-stats";


type Opts = Record<string, string>;
const lines = (text: string) => text.split(/\r?\n/);

// ---------------------------------------------------------------- Regex

export function buildRegex(pattern: string, flags: string): RegExp {
    if (!pattern) throw new Error("Enter a regular expression pattern.");
    const clean = [...new Set(flags.replace(/[^dgimsuyv]/g, ""))].join("");
    try {
        return new RegExp(pattern, clean.includes("g") ? clean : `${clean}g`);
    } catch (error) {
        throw new Error(`Invalid pattern: ${(error as Error).message.replace(/^Invalid regular expression: /, "")}`);
    }
}

/** A note for people who paste a /pattern/ with its slashes into the pattern field. */
export function slashNote(pattern: string): string | undefined {
    return /^\/.+\/[a-z]*$/.test(pattern.trim()) ? "The pattern starts and ends with a slash, so the slashes must match too. Remove them and put flags in the Flags field." : undefined;
}

function matchesOf(text: string, re: RegExp, limit = 5000): RegExpMatchArray[] {
    const out: RegExpMatchArray[] = [];
    for (const m of text.matchAll(re)) {
        out.push(m);
        if (out.length >= limit) break;
    }
    return out;
}

export function regexTest(text: string, opts: Opts): string {
    const re = buildRegex(opts.pattern ?? "", opts.flags ?? "g");
    const found = matchesOf(text, re);
    if (!found.length) return "No matches.";
    const out = [`${found.length}${found.length >= 5000 ? "+" : ""} match${found.length === 1 ? "" : "es"}`];
    found.slice(0, 500).forEach((m, i) => {
        out.push(`\n#${i + 1} at ${m.index}: ${JSON.stringify(m[0])}`);
        m.slice(1).forEach((g, gi) => out.push(`   group ${gi + 1}: ${g === undefined ? "(not matched)" : JSON.stringify(g)}`));
        for (const [name, value] of Object.entries(m.groups ?? {})) out.push(`   ${name}: ${value === undefined ? "(not matched)" : JSON.stringify(value)}`);
    });
    if (found.length > 500) out.push(`\n…and ${found.length - 500} more.`);
    return out.join("\n");
}

export function regexExtract(text: string, opts: Opts): string {
    const re = buildRegex(opts.pattern ?? "", opts.flags ?? "g");
    const group = (opts.group ?? "").trim();
    if (group && text) {
        // An empty alternative always matches, which shows the groups the pattern has.
        const groups = new RegExp(`${re.source}|`, re.flags.replace(/[gy]/g, "")).exec("")!;
        if (/^\d+$/.test(group)) {
            if (Number(group) >= groups.length) throw new Error(`The pattern has ${groups.length - 1} capture group${groups.length === 2 ? "" : "s"}, so there is no group ${group}.`);
        } else if (!groups.groups || !(group in groups.groups)) throw new Error(`The pattern has no group named "${group}".`);
    }
    let values = matchesOf(text, re, 100000).map((m) => {
        if (!group || group === "0") return m[0];
        if (/^\d+$/.test(group)) return m[Number(group)] ?? "";
        return m.groups?.[group] ?? "";
    });
    if (opts.unique === "true") values = [...new Set(values)];
    return values.join(opts.join === "comma" ? ", " : "\n");
}

export function regexSplit(text: string, opts: Opts): string {
    const pattern = opts.pattern ?? "";
    if (!pattern) throw new Error("Enter a pattern to split on.");
    let re: RegExp;
    try {
        re = new RegExp(pattern, [...new Set((opts.flags ?? "").replace(/[^imsuv]/g, ""))].join(""));
    } catch (error) {
        throw new Error(`Invalid pattern: ${(error as Error).message.replace(/^Invalid regular expression: /, "")}`);
    }
    let parts = text.split(re).filter((p) => p !== undefined);
    if (opts.trim === "true") parts = parts.map((p) => p.trim());
    if (opts.empty === "true") parts = parts.filter((p) => p !== "");
    return parts.join("\n");
}

const TOKEN_HELP: [RegExp, (m: string) => string][] = [
    [/^\\d/, () => "a digit (0-9)"], [/^\\D/, () => "any character that is not a digit"], [/^\\w/, () => "a word character (letter, digit or _)"],
    [/^\\W/, () => "a non-word character"], [/^\\s/, () => "a whitespace character"], [/^\\S/, () => "a non-whitespace character"],
    [/^\\b/, () => "a word boundary"], [/^\\B/, () => "a position that is not a word boundary"], [/^\\n/, () => "a line feed"], [/^\\t/, () => "a tab"],
    [/^\\r/, () => "a carriage return"], [/^\\f/, () => "a form feed"], [/^\\v/, () => "a vertical tab"], [/^\\0/, () => "a null character"],
    [/^\\c[A-Za-z]/, (m) => `the control character Ctrl+${m[2].toUpperCase()}`],
    [/^\\u\{[0-9a-fA-F]+\}|^\\u[0-9a-fA-F]{4}/, (m) => `the character ${m}`], [/^\\x[0-9a-fA-F]{2}/, (m) => `the character ${m}`],
    [/^\\p\{[^}]+\}/, (m) => `a character with Unicode property ${m.slice(3, -1)}`], [/^\\P\{[^}]+\}/, (m) => `a character without Unicode property ${m.slice(3, -1)}`],
    [/^\\k<[^>]+>/, (m) => `the text matched by group "${m.slice(3, -1)}"`], [/^\\[1-9]\d*/, (m) => `the text matched by group ${m.slice(1)}`],
    [/^\\./, (m) => `a literal "${m[1]}"`], [/^\[\^\]/, () => "any character, including line breaks"], [/^\[\]/, () => "nothing (an empty set never matches)"], [/^\[\^?(?:\\.|[^\]\\])*\]/, (m) => (m[1] === "^" ? `any character except ${m.slice(2, -1)}` : `one of ${m.slice(1, -1)}`)],
    [/^\(\?<([A-Za-z_]\w*)>/, (m) => `start of capture group "${m.slice(3, -1)}"`], [/^\(\?:/, () => "start of a non-capturing group"],
    [/^\(\?[ims]*(?:-[ims]+)?:/, (m) => `start of a non-capturing group with changed flags (${m.slice(2, -1)})`],
    [/^\(\?=/, () => "start of a lookahead (must be followed by)"], [/^\(\?!/, () => "start of a negative lookahead (must not be followed by)"],
    [/^\(\?<=/, () => "start of a lookbehind (must be preceded by)"], [/^\(\?<!/, () => "start of a negative lookbehind (must not be preceded by)"],
    [/^\(/, () => "start of a capture group"], [/^\)/, () => "end of group"], [/^\|/, () => "OR (either side may match)"],
    [/^\^/, () => "start of the string (or line with the m flag)"], [/^\$/, () => "end of the string (or line with the m flag)"], [/^\./, () => "any character except a line break"],
    [/^\{\d+(,\d*)?\}\??/, (m) => { const [a, b] = m.replace(/[{}?]/g, "").split(","); return `repeat the previous item ${b === undefined ? `exactly ${a}` : b === "" ? `${a} or more` : `${a} to ${b}`} times${m.endsWith("?") ? " (as few as possible)" : ""}`; }],
    [/^[*+?]\??/, (m) => `${{ "*": "zero or more", "+": "one or more", "?": "optional (zero or one)" }[m[0]]} of the previous item${m.length > 1 ? " (as few as possible)" : ""}`],
];

export function explainRegex(text: string): string {
    let pattern = text.trim();
    if (!pattern) return "";
    let flags = "";
    const literal = /^\/([\s\S]+)\/([a-z]*)$/.exec(pattern);
    if (literal) [pattern, flags] = [literal[1], literal[2]];
    try {
        new RegExp(pattern, flags);
    } catch (error) {
        throw new Error(`Invalid pattern: ${(error as Error).message.replace(/^Invalid regular expression: /, "")}`);
    }
    const out: string[] = [];
    let depth = 0;
    let rest = pattern;
    while (rest) {
        let matched = false;
        for (const [re, describe] of TOKEN_HELP) {
            const m = re.exec(rest);
            if (!m) continue;
            if (m[0] === ")") depth = Math.max(0, depth - 1);
            out.push(`${"  ".repeat(depth)}${m[0].padEnd(12)} ${describe(m[0])}`);
            if (m[0].startsWith("(")) depth++;
            rest = rest.slice(m[0].length);
            matched = true;
            break;
        }
        if (!matched) {
            let lit = /^[^\\[\](){}|^$.*+?]+/.exec(rest)?.[0] ?? rest[0];
            // In "abc+" the + repeats only the c, so give the last character its own line.
            const chars = [...lit];
            if (chars.length > 1 && /^(?:[*+?]|\{\d+(?:,\d*)?\})/.test(rest.slice(lit.length))) lit = chars.slice(0, -1).join("");
            out.push(`${"  ".repeat(depth)}${lit.padEnd(12)} the literal text "${lit}"`);
            rest = rest.slice(lit.length);
        }
    }
    const flagNames: Record<string, string> = { g: "global (find all matches)", i: "ignore case", m: "multiline (^ and $ match at line breaks)", s: "dotAll (. matches line breaks)", u: "Unicode", y: "sticky", d: "match indices", v: "Unicode sets" };
    if (flags) out.push("", `Flags: ${[...flags].map((f) => flagNames[f] ?? f).join(", ")}`);
    return out.join("\n");
}

const PATTERNS: [string, string, string][] = [
    ["Email address", "^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$", "name@example.com"],
    ["URL (http/https)", "^https?:\\/\\/[\\w-]+(?:\\.[\\w-]+)+(?::\\d{1,5})?(?:[\\/?#][^\\s]*)?$", "https://example.com/path?q=1"],
    ["IPv4 address", "^(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)$", "192.168.1.10"],
    ["IPv6 address (full)", "^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$", "2001:0db8:0000:0000:0000:ff00:0042:8329"],
    ["Hex colour (color)", "^#(?:[0-9a-fA-F]{3}){1,2}$", "#1e90ff"],
    ["Date (YYYY-MM-DD)", "^\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])$", "2025-03-14"],
    ["Time (24-hour HH:MM)", "^(?:[01]\\d|2[0-3]):[0-5]\\d$", "23:59"],
    ["ISO 8601 date-time", "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}(?::\\d{2}(?:\\.\\d+)?)?(?:Z|[+-]\\d{2}:\\d{2})$", "2025-03-14T12:30:00Z"],
    ["UUID", "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$", "123e4567-e89b-42d3-a456-426614174000"],
    ["Slug", "^[a-z0-9]+(?:-[a-z0-9]+)*$", "my-blog-post"],
    ["Username (3-16, letters, digits, _ -)", "^[A-Za-z0-9_-]{3,16}$", "dev_user-1"],
    ["Strong password (8+, upper, lower, digit, symbol)", "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^\\w\\s]).{8,}$", "Str0ng!Pass"],
    ["Phone (E.164)", "^\\+[1-9]\\d{6,14}$", "+14155552671"],
    ["US ZIP code", "^\\d{5}(?:-\\d{4})?$", "94103-1234"],
    ["UK postcode", "^[A-Z]{1,2}\\d[A-Z\\d]? ?\\d[A-Z]{2}$", "SW1A 1AA"],
    ["Credit card (digits only)", "^\\d{13,19}$", "4111111111111111"],
    ["Semantic version", "^v?(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-[\\w.-]+)?(?:\\+[\\w.-]+)?$", "1.4.2-beta.1"],
    ["Integer", "^-?\\d+$", "-42"],
    ["Decimal number", "^-?\\d+(?:\\.\\d+)?$", "3.14"],
    ["Whitespace at line ends", "[ \\t]+$", "text   "],
    ["Duplicate consecutive words", "\\b(\\w+)\\s+\\1\\b", "the the"],
    ["HTML tag", "<\\/?[a-zA-Z][^>]*>", "<div class=\"x\">"],
    ["MAC address", "^(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}$", "00:1A:2B:3C:4D:5E"],
    ["Domain name", "^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\\.)+[a-zA-Z]{2,}$", "sub.example.co.uk"],
    ["Hashtag", "#[\\p{L}\\p{N}_]+", "#webdev"],
    ["JWT", "^[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]*$", "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2ln"],
];

export function regexLibrary(text: string): string {
    const q = text.trim().toLowerCase();
    const found = PATTERNS.filter(([name, pattern]) => !q || name.toLowerCase().includes(q) || pattern.toLowerCase().includes(q));
    if (!found.length) return `No pattern matches "${text.trim()}".`;
    return found.map(([name, pattern, example]) => `${name}\n  ${pattern}${pattern.includes("\\p{") ? "\n  flag: u" : ""}\n  e.g. ${example}`).join("\n\n");
}

// ---------------------------------------------------------------- User agent

export function parseUserAgent(text: string): StatRow[] {
    const ua = text.trim();
    if (!ua) return [];
    const v = (re: RegExp) => re.exec(ua)?.[1]?.replace(/_/g, ".");
    let browser = "Unknown";
    let version: string | undefined;
    const checks: [string, RegExp][] = [
        ["Edge", /Edg(?:e|A|iOS)?\/([\d.]+)/], ["Opera", /(?:OPR|Opera)\/([\d.]+)/], ["Samsung Internet", /SamsungBrowser\/([\d.]+)/],
        ["Vivaldi", /Vivaldi\/([\d.]+)/], ["Yandex", /YaBrowser\/([\d.]+)/], ["Firefox", /(?:Firefox|FxiOS)\/([\d.]+)/],
        ["Chrome", /(?:Chrome|CriOS)\/([\d.]+)/], ["Safari", /Version\/([\d.]+).*Safari/], ["Internet Explorer", /(?:MSIE |rv:)([\d.]+)\) like Gecko|MSIE ([\d.]+)/],
    ];
    for (const [name, re] of checks) {
        const m = re.exec(ua);
        if (m) {
            browser = name;
            version = m[1] ?? m[2];
            break;
        }
    }
    let os = "Unknown";
    if (/Windows NT 10/.test(ua)) os = "Windows 10/11";
    else if (/Windows NT 6\.3/.test(ua)) os = "Windows 8.1";
    else if (/Windows NT 6\.1/.test(ua)) os = "Windows 7";
    else if (/Windows/.test(ua)) os = "Windows";
    else if (/iPhone|iPad|iPod/.test(ua)) os = `iOS ${v(/OS ([\d_]+)/) ?? ""}`.trim();
    else if (/Mac OS X/.test(ua)) os = `macOS ${v(/Mac OS X ([\d_.]+)/) ?? ""}`.trim();
    else if (/Android/.test(ua)) os = `Android ${v(/Android ([\d.]+)/) ?? ""}`.trim();
    else if (/CrOS/.test(ua)) os = "ChromeOS";
    else if (/Linux/.test(ua)) os = "Linux";
    const bot = /bot|crawl|spider|slurp|facebookexternalhit|embedly|preview|curl|wget|python-requests|httpclient|postman/i.test(ua);
    const device = bot ? "Bot / crawler" : /iPad|Tablet|Tab\b/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua)) ? "Tablet" : /Mobi|iPhone|iPod|Android/.test(ua) ? "Mobile" : "Desktop";
    const engine = /Gecko\/\d/.test(ua) && /Firefox/.test(ua) ? "Gecko" : /AppleWebKit/.test(ua) ? (/Edge\/\d/.test(ua) ? "EdgeHTML" : /Chrome/.test(ua) ? "Blink" : "WebKit") : /Trident/.test(ua) ? "Trident" : "Unknown";
    return [
        { label: "Browser", value: `${browser}${version ? ` ${version}` : ""}`, primary: true },
        { label: "Operating system", value: os, primary: true },
        { label: "Device type", value: device },
        { label: "Rendering engine", value: engine },
        { label: "Bot", value: bot ? `yes (${/([\w-]*(?:bot|crawl|spider)[\w-]*)/i.exec(ua)?.[1] ?? "automated client"})` : "no" },
    ];
}

// ---------------------------------------------------------------- Cron

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MACROS: Record<string, string> = { "@yearly": "0 0 1 1 *", "@annually": "0 0 1 1 *", "@monthly": "0 0 1 * *", "@weekly": "0 0 * * 0", "@daily": "0 0 * * *", "@midnight": "0 0 * * *", "@hourly": "0 * * * *" };

function cronField(raw: string, min: number, max: number, label: string, names?: string[]): Set<number> {
    const out = new Set<number>();
    const isWeekday = label === "day of week";
    const val = (s: string) => {
        const idx = names?.indexOf(s.slice(0, 3)) ?? -1;
        const n = idx >= 0 ? idx + (min === 1 ? 1 : 0) : /^\d+$/.test(s) ? Number(s) : NaN;
        if (!Number.isInteger(n) || n < min || n > max + (isWeekday ? 1 : 0)) throw new Error(`"${s}" is not a valid value for the ${label} field; it is out of range (${min}-${max}).`);
        return n;
    };
    for (const part of raw.toLowerCase().split(",")) {
        const m = /^([^/-]+)(?:-([^/-]+))?(?:\/(\d+))?$/.exec(part);
        if (!m) throw new Error(`"${part}" is not valid in the ${label} field. Use a number, a range such as 1-5, a list or a step such as */15.`);
        const step = m[3] === undefined ? 1 : Number(m[3]);
        if (step < 1) throw new Error(`Bad step "${m[3]}" in the ${label} field.`);
        let lo: number, hi: number;
        if (m[1] === "*" || m[1] === "?") [lo, hi] = [min, max];
        else {
            lo = val(m[1]);
            hi = m[2] !== undefined ? val(m[2]) : m[3] === undefined ? lo : max;
            // Sunday closes a range such as fri-sun, so count it as 7 there.
            if (isWeekday && m[2] !== undefined && hi === 0 && lo > 0) hi = 7;
        }
        if (lo > hi) throw new Error(`Range ${part} in the ${label} field runs backwards.`);
        for (let i = lo; i <= hi; i += step) out.add(isWeekday ? i % 7 : i);
    }
    return out;
}

/** "9-17/4" becomes "9 to 17 every 4 hours"; numbers are shown by name when names are given. */
function describeValues(raw: string, unit: string, names?: string[], first = 0): string {
    const show = (s: string) => (names ? (/^\d+$/.test(s) ? names[(Number(s) - first) % names.length] : names.find((n) => n.slice(0, 3).toLowerCase() === s.slice(0, 3).toLowerCase()) ?? s) : s);
    return raw
        .split(",")
        .map((part) => {
            const [range, step] = part.split("/");
            const every = step === undefined || step === "1" ? "" : `every ${step} ${unit}s`;
            if (range === "*" || range === "?") return every || `every ${unit}`;
            const span = range.split("-").map(show).join(" to ");
            return [step !== undefined && !range.includes("-") ? `${span} onwards` : span, every].filter(Boolean).join(" ");
        })
        .join(", ");
}

function describeField(raw: string, unit: string): string {
    const text = describeValues(raw, unit);
    return text.startsWith("every") ? text : `${unit} ${text}`;
}

/** Eight years always holds a 29 February, so a date missed for that long never comes. */
const CRON_SEARCH_DAYS = 366 * 8;

export function explainCron(text: string, now = new Date()): string {
    let expr = text.trim();
    if (!expr) return "";
    if (/^@reboot$/i.test(expr)) throw new Error("@reboot runs once when the system starts, so it has no schedule to list.");
    expr = MACROS[expr.toLowerCase()] ?? expr;
    const parts = expr.split(/\s+/);
    const withSeconds = parts.length === 6;
    if (withSeconds) cronField(parts.shift()!, 0, 59, "second");
    if (parts.length !== 5) throw new Error("A cron expression has 5 fields: minute hour day-of-month month day-of-week (e.g. */15 9-17 * * 1-5).");
    const [mi, ho, dom, mo, dow] = parts;
    const minutes = cronField(mi, 0, 59, "minute");
    const hours = cronField(ho, 0, 23, "hour");
    const days = cronField(dom, 1, 31, "day of month");
    const months = cronField(mo, 1, 12, "month", MONTHS);
    const weekdays = cronField(dow, 0, 6, "day of week", DAYS);
    // cron runs on either day field when both are restricted; a field that starts with * is not.
    const open = (field: string) => /^[*?]/.test(field);
    const eitherDay = !open(dom) && !open(dow);

    let when: string;
    if (/^\d+$/.test(mi) && /^\d+$/.test(ho)) when = `At ${ho.padStart(2, "0")}:${mi.padStart(2, "0")}`;
    else {
        const minute = describeField(mi, "minute");
        when = `${minute[0].toUpperCase()}${minute.slice(1)}, ${describeField(ho, "hour")}`;
    }
    const every = (field: string) => /^[*?](\/1)?$/.test(field);
    const dayText: string[] = [];
    if (!every(dom)) {
        const text = describeValues(dom, "day");
        dayText.push(open(dom) ? `on ${text.replace(/^every (\d+) days$/, "every $1 days of the month")}` : `on day ${text} of the month`);
    }
    if (!every(dow)) dayText.push(`on ${describeValues(dow, "day", DAY_NAMES)}`);
    const extra = [dayText.join(eitherDay ? " or " : " and "), every(mo) ? "" : `in ${describeValues(mo, "month", MONTH_NAMES, 1)}`].filter(Boolean);

    const runs: string[] = [];
    const hourList = [...hours].sort((a, b) => a - b);
    const minuteList = [...minutes].sort((a, b) => a - b);
    for (let i = 0; i < CRON_SEARCH_DAYS && runs.length < 5; i++) {
        const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
        const [inDays, inWeekdays] = [days.has(day.getDate()), weekdays.has(day.getDay())];
        if (!months.has(day.getMonth() + 1) || !(eitherDay ? inDays || inWeekdays : inDays && inWeekdays)) continue;
        for (const h of hourList) {
            for (const m of minuteList) {
                const t = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
                // A time skipped by a clock change comes back with a different hour.
                if (runs.length >= 5 || t <= now || t.getHours() !== h) continue;
                runs.push(t.toLocaleString("en-US", { weekday: "short", year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }));
            }
        }
    }
    return [
        `${[when, ...extra].join(" ")}.`,
        ...(withSeconds ? ["The first of the 6 fields was read as seconds and is not used for the run times."] : []),
        "",
        "Next runs (your local time):",
        ...(runs.length ? runs.map((r) => `  ${r}`) : ["  never: no date matches these fields"]),
    ].join("\n");
}

// ---------------------------------------------------------------- Semver ranges

type Ver = [number, number, number, string[]];

function parseVer(raw: string): Ver {
    const m = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(raw.trim());
    if (!m) throw new Error(`"${raw.trim()}" is not a version like 1.2.3.`);
    return [Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0), m[4] ? m[4].split(".") : []];
}

export function compareVersions(a: Ver, b: Ver): number {
    for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return (a[i] as number) < (b[i] as number) ? -1 : 1;
    const [pa, pb] = [a[3], b[3]];
    if (!pa.length || !pb.length) return pa.length === pb.length ? 0 : pa.length ? -1 : 1;
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        if (pa[i] === undefined) return -1;
        if (pb[i] === undefined) return 1;
        const [na, nb] = [/^\d+$/.test(pa[i]), /^\d+$/.test(pb[i])];
        if (na && nb && Number(pa[i]) !== Number(pb[i])) return Number(pa[i]) < Number(pb[i]) ? -1 : 1;
        if (na !== nb) return na ? -1 : 1;
        if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1;
    }
    return 0;
}

/** A version with missing or wildcard parts, as npm ranges allow: 1, 1.x, 1.2.*. */
function parsePartial(raw: string): { base: Ver; parts: 0 | 1 | 2 | 3 } {
    const m = /^v?(\d+|[xX*])(?:\.(\d+|[xX*]))?(?:\.(\d+|[xX*]))?(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(raw);
    if (!m) throw new Error(`"${raw}" is not a valid range part.`);
    const nums = [m[1], m[2], m[3]].map((s) => (s === undefined || /^[xX*]$/.test(s) ? null : Number(s)));
    const parts = (nums.includes(null) ? nums.indexOf(null) : 3) as 0 | 1 | 2 | 3;
    const at = (i: number) => (i < parts ? nums[i]! : 0);
    return { base: [at(0), at(1), at(2), parts === 3 && m[4] ? m[4].split(".") : []], parts };
}

/** First version after everything a partial covers: 1.2 gives 1.3.0, 1 gives 2.0.0. */
const afterPartial = ({ base, parts }: { base: Ver; parts: number }): Ver => (parts === 1 ? [base[0] + 1, 0, 0, []] : [base[0], base[1] + 1, 0, []]);

function satisfiesComparator(v: Ver, comp: string): boolean {
    const m = /^(\^|~|>=|<=|>|<|=)?(.+)$/.exec(comp);
    if (!m) throw new Error(`"${comp}" is not a valid range part.`);
    const op = m[1] ?? "=";
    const partial = parsePartial(m[2]);
    const { base, parts } = partial;
    if (parts === 0) return op !== ">" && op !== "<";
    const cmp = compareVersions(v, base);
    // An upper bound also shuts out its own pre-releases: ^1.2.3 stops before 2.0.0-alpha.
    const below = (upper: Ver) => compareVersions([v[0], v[1], v[2], []], upper) < 0;
    const [major, minor, patch] = base;
    if (op === "^") {
        const upper: Ver = major > 0 || parts === 1 ? [major + 1, 0, 0, []] : minor > 0 || parts === 2 ? [0, minor + 1, 0, []] : [0, 0, patch + 1, []];
        return cmp >= 0 && below(upper);
    }
    if (op === "~") return cmp >= 0 && below(afterPartial(partial));
    if (op === ">=") return cmp >= 0;
    if (op === "<") return cmp < 0;
    if (parts < 3) {
        const inside = below(afterPartial(partial));
        return op === ">" ? !inside : op === "<=" ? inside : cmp >= 0 && inside;
    }
    return op === ">" ? cmp > 0 : op === "<=" ? cmp <= 0 : cmp === 0;
}

export function satisfiesRange(version: string, range: string): boolean {
    const v = parseVer(version);
    return range.split("||").some((set) => {
        const hyphen = /^\s*(\S+)\s+-\s+(\S+)\s*$/.exec(set);
        const comps = hyphen ? [`>=${hyphen[1]}`, `<=${hyphen[2]}`] : set.trim().replace(/(>=|<=|>|<|=|\^|~)\s+/g, "$1").split(/\s+/).filter(Boolean);
        if (!comps.every((c) => satisfiesComparator(v, c))) return false;
        if (!v[3].length) return true;
        // npm lets a pre-release match only when the range names a pre-release of the same version.
        return comps.some((c) => {
            const { base } = parsePartial(c.replace(/^[\^~<>=]+/, ""));
            return base[3].length > 0 && base[0] === v[0] && base[1] === v[1] && base[2] === v[2];
        });
    });
}

export function semverCalc(text: string, opts: Opts): string {
    const versions = lines(text).map((l) => l.trim()).filter(Boolean);
    if (!versions.length) return "";
    const parsed = versions.map((s) => ({ s, v: parseVer(s) }));
    const range = (opts.range ?? "").trim();
    const out: string[] = [];
    const sorted = [...parsed].sort((a, b) => compareVersions(a.v, b.v) * (opts.order === "desc" ? -1 : 1));
    out.push(`Sorted (${opts.order === "desc" ? "newest" : "oldest"} first):`, ...sorted.map((p) => `  ${p.s}`));
    if (parsed.length === 2) {
        const c = compareVersions(parsed[0].v, parsed[1].v);
        out.push("", `${parsed[0].s} ${c < 0 ? "<" : c > 0 ? ">" : "="} ${parsed[1].s}`);
    }
    if (range) {
        const ok = parsed.filter((p) => satisfiesRange(p.s, range));
        out.push("", `Satisfy "${range}": ${ok.length ? ok.map((p) => p.s).join(", ") : "none"}`);
        const best = [...ok].sort((a, b) => compareVersions(b.v, a.v))[0];
        if (best) out.push(`Highest match: ${best.s}`);
    }
    return out.join("\n");
}

/// ---------------------------------------------------------------- CSS specificity

type Specificity = [ids: number, classes: number, types: number];

const compareSpecificity = (x: Specificity, y: Specificity) => y[0] - x[0] || y[1] - x[1] || y[2] - x[2];

/** Selectors of every style rule; at-rules and @keyframes steps are left out. */
function selectorsFromCss(code: string): string[] {
    const selectors: string[] = [];
    const parents: string[] = [];
    let prelude = "";
    for (const ch of code) {
        if (ch === "{") {
            const text = prelude.trim();
            if (!text.startsWith("@") && !/^@[\w-]*keyframes/i.test(parents[parents.length - 1] ?? "")) selectors.push(text);
            parents.push(text);
            prelude = "";
        } else if (ch === "}" || ch === ";") {
            if (ch === "}") parents.pop();
            prelude = "";
        } else prelude += ch;
    }
    return selectors;
}

const SELECTOR_NAME = /[\w\u0080-\uFFFF-]*/y;

/** Scores one selector whose strings and escapes are already masked. */
function selectorSpecificity(selector: string): Specificity {
    const total: Specificity = [0, 0, 0];
    let i = 0;
    const readName = () => {
        SELECTOR_NAME.lastIndex = i;
        const name = SELECTOR_NAME.exec(selector)?.[0] ?? "";
        i += name.length;
        return name;
    };
    const readBlock = (open: string, close: string) => {
        const start = i + 1;
        let depth = 0;
        for (; i < selector.length; i++) {
            if (selector[i] === open) depth++;
            else if (selector[i] === close && --depth === 0) break;
        }
        return selector.slice(start, i++);
    };
    const addHighest = (list: string) => {
        const best = splitTopLevelCommas(list).map((part) => selectorSpecificity(part.trim())).sort(compareSpecificity)[0];
        for (let n = 0; n < 3; n++) total[n] += best[n];
    };
    while (i < selector.length) {
        const ch = selector[i];
        if (ch === "#" || ch === ".") {
            i++;
            readName();
            total[ch === "#" ? 0 : 1]++;
        } else if (ch === "[") {
            readBlock("[", "]");
            total[1]++;
        } else if (ch === ":") {
            const element = selector[i + 1] === ":";
            i += element ? 2 : 1;
            const name = readName().toLowerCase();
            const args = selector[i] === "(" ? readBlock("(", ")") : "";
            if (element || ["before", "after", "first-line", "first-letter"].includes(name)) {
                total[2]++;
                if (name === "slotted") addHighest(args);
            } else if (["is", "not", "has", "matches"].includes(name)) addHighest(args);
            else if (name !== "where") {
                total[1]++;
                const of = /^nth-(?:last-)?child$/.test(name) ? /\sof\s+([\s\S]+)$/i.exec(args)?.[1] : /^host(?:-context)?$/.test(name) ? args : "";
                if (of) addHighest(of);
            }
        } else if (/[a-zA-Z_\u0080-\uFFFF-]/.test(ch)) {
            readName();
            // In svg|a only the part after the namespace counts.
            if (selector[i] !== "|" || selector[i + 1] === "|") total[2]++;
        } else i++;
    }
    return total;
}

export function cssSpecificity(text: string): string {
    const { code, restore } = maskLiterals(text, CSS_LITERALS, (literal) => (literal.startsWith("/*") ? "" : { keep: literal }));
    const blocks = code.includes("{") ? selectorsFromCss(code) : code.split(/(?<!,)[ \t]*\r?\n/);
    return blocks
        .flatMap(splitTopLevelCommas)
        .map((selector) => selector.trim().replace(/\s+/g, " "))
        .filter(Boolean)
        .map((selector) => ({ selector, score: selectorSpecificity(selector) }))
        .sort((x, y) => compareSpecificity(x.score, y.score))
        .map(({ selector, score }) => `(${score.join(", ")})  ${restore(selector)}`)
        .join("\n");
}

// ---------------------------------------------------------------- IPv4 subnets

function ipToInt(ip: string): number {
    const parts = ip.split(".");
    if (parts.length !== 4 || parts.some((p) => !/^\d{1,3}$/.test(p) || Number(p) > 255)) throw new Error(`"${ip}" is not a valid IPv4 address.`);
    return parts.reduce((n, p) => n * 256 + Number(p), 0);
}

const intToIp = (n: number) => [24, 16, 8, 0].map((s) => Math.floor(n / 2 ** s) % 256).join(".");

function parseCidr(text: string): { ip: number; prefix: number } {
    const m = /^\s*([\d.]+)\s*(?:\/\s*(\d{1,2})|\s+([\d.]+))?\s*$/.exec(text);
    if (!m) throw new Error("Enter an IPv4 network like 192.168.1.0/24 or 10.0.0.1 255.255.255.0.");
    const ip = ipToInt(m[1]);
    let prefix = 32;
    if (m[2] !== undefined) prefix = Number(m[2]);
    else if (m[3]) {
        const mask = ipToInt(m[3]);
        const bits = mask.toString(2).padStart(32, "0");
        if (!/^1*0*$/.test(bits)) throw new Error("That subnet mask is not contiguous.");
        prefix = bits.indexOf("0") < 0 ? 32 : bits.indexOf("0");
    }
    if (prefix > 32) throw new Error("The prefix length must be from 0 to 32.");
    return { ip, prefix };
}

const IPV4_KINDS: [string, number, string][] = [
    ["0.0.0.0", 8, "This network"], ["10.0.0.0", 8, "Private (RFC 1918)"], ["100.64.0.0", 10, "Carrier-grade NAT"], ["127.0.0.0", 8, "Loopback"],
    ["169.254.0.0", 16, "Link-local"], ["172.16.0.0", 12, "Private (RFC 1918)"], ["192.0.2.0", 24, "Documentation"], ["192.168.0.0", 16, "Private (RFC 1918)"],
    ["198.18.0.0", 15, "Benchmarking"], ["198.51.100.0", 24, "Documentation"], ["203.0.113.0", 24, "Documentation"], ["224.0.0.0", 4, "Multicast"],
    ["255.255.255.255", 32, "Limited broadcast"], ["240.0.0.0", 4, "Reserved"],
];

/** Names the special range a block sits in; a block that only overlaps one is mixed. */
function ipv4Kind(first: number, last: number): string {
    for (const [base, prefix, label] of IPV4_KINDS) {
        const lo = ipToInt(base);
        const hi = lo + 2 ** (32 - prefix) - 1;
        if (first >= lo && last <= hi) return label;
        if (first <= hi && last >= lo && label !== "Limited broadcast") return "Mixed (includes special ranges)";
    }
    return "Public";
}

export function subnetInfo(text: string): StatRow[] {
    if (!text.trim()) return [];
    const { ip, prefix } = parseCidr(text);
    const size = 2 ** (32 - prefix);
    const network = Math.floor(ip / size) * size;
    const broadcast = network + size - 1;
    const mask = 2 ** 32 - size;
    const usable = prefix >= 31 ? size : size - 2;
    const first = prefix >= 31 ? network : network + 1;
    const last = prefix >= 31 ? broadcast : broadcast - 1;
    const kind = ipv4Kind(network, broadcast);
    return [
        { label: "Network", value: `${intToIp(network)}/${prefix}`, primary: true },
        { label: "Usable hosts", value: usable.toLocaleString("en-US"), primary: true },
        { label: "Host range", value: `${intToIp(first)} – ${intToIp(last)}` },
        { label: "Broadcast", value: prefix >= 31 ? "none (/31 and /32)" : intToIp(broadcast) },
        { label: "Subnet mask", value: intToIp(mask) },
        { label: "Wildcard mask", value: intToIp(2 ** 32 - 1 - mask) },
        { label: "Total addresses", value: size.toLocaleString("en-US") },
        { label: "Address type", value: kind },
        { label: "Binary mask", value: mask.toString(2).padStart(32, "0").replace(/(.{8})(?=.)/g, "$1 ") },
    ];
}

export function splitSubnet(text: string, opts: Opts): string {
    if (!text.trim()) return "";
    const { ip, prefix } = parseCidr(text);
    const next = Number(opts.prefix || prefix + 2);
    if (!Number.isInteger(next) || next < prefix || next > 32) throw new Error(`The new prefix must be from /${prefix} to /32.`);
    const count = 2 ** (next - prefix);
    if (count > 4096) throw new Error(`That makes ${count.toLocaleString("en-US")} subnets; choose a prefix that gives 4,096 or fewer.`);
    const size = 2 ** (32 - next);
    const base = Math.floor(ip / 2 ** (32 - prefix)) * 2 ** (32 - prefix);
    const usable = next >= 31 ? size : size - 2;
    const out = [`${count} subnet${count === 1 ? "" : "s"} of /${next} (${usable.toLocaleString("en-US")} usable host${usable === 1 ? "" : "s"} each):`, ""];
    for (let i = 0; i < count; i++) {
        const net = base + i * size;
        out.push(`${`${intToIp(net)}/${next}`.padEnd(20)}${next >= 31 ? `${intToIp(net)} – ${intToIp(net + size - 1)}` : `${intToIp(net + 1)} – ${intToIp(net + size - 2)}`}`);
    }
    return out.join("\n");
}

// ---------------------------------------------------------------- Token estimate

export function estimateTokens(text: string): StatRow[] {
    const chars = [...text].length;
    const words = (text.match(/\S+/g) ?? []).length;
    const cjk = (text.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu) ?? []).length;
    const latinChars = chars - cjk;
    const estimate = Math.ceil(latinChars / 4 + cjk * 1.2);
    const byWords = Math.ceil(words * 1.33 + cjk * 0.9);
    const mid = Math.round((estimate + byWords) / 2);
    return [
        { label: "Estimated tokens", value: `≈ ${mid.toLocaleString("en-US")}`, primary: true },
        { label: "Range", value: `${Math.min(estimate, byWords).toLocaleString("en-US")} – ${Math.max(estimate, byWords).toLocaleString("en-US")}` },
        { label: "Characters", value: chars.toLocaleString("en-US") },
        { label: "Words", value: words.toLocaleString("en-US") },
        { label: "Share of a 128K context", value: `${((mid / 128000) * 100).toFixed(2)}%` },
        { label: "Share of a 200K context", value: `${((mid / 200000) * 100).toFixed(2)}%` },
    ];
}

// ---------------------------------------------------------------- docker run to compose

function shellSplit(cmd: string): string[] {
    const out: string[] = [];
    let cur = "";
    let quote = "";
    let any = false;
    for (let i = 0; i < cmd.length; i++) {
        const ch = cmd[i];
        if (quote) {
            if (ch === quote) quote = "";
            else if (ch === "\\" && quote === '"' && i + 1 < cmd.length) cur += cmd[++i];
            else cur += ch;
        } else if (ch === "'" || ch === '"') {
            quote = ch;
            any = true;
        } else if (ch === "\\" && cmd[i + 1] === "\n") i++;
        else if (ch === "\\" && i + 1 < cmd.length) cur += cmd[++i];
        else if (/\s/.test(ch)) {
            if (cur || any) out.push(cur);
            cur = "";
            any = false;
        } else cur += ch;
    }
    if (quote) throw new Error("The command has an unclosed quote.");
    if (cur || any) out.push(cur);
    return out;
}

/** Quotes a YAML string unless it is plainly safe. 22:22 needs quotes: YAML 1.1 reads it as a base-60 number. */
const yq = (s: string) => (/^[\w./][\w./:@-]*$/.test(s) && !s.endsWith(":") && !/^(true|false|yes|no|on|off|y|n|null|\d+(:[0-5]?\d)*)$/i.test(s) ? s : JSON.stringify(s));

/** --mount type=bind,source=/a,target=/b as a long-form compose volume, or null when a part has no equivalent. */
function mountToVolume(spec: string): string | null {
    const names: Record<string, string> = { type: "type", source: "source", src: "source", target: "target", destination: "target", dst: "target", readonly: "read_only", ro: "read_only" };
    const out: Record<string, string> = { type: "volume" };
    for (const pair of spec.split(",")) {
        const [key, ...rest] = pair.split("=");
        const name = names[key];
        if (!name) return null;
        out[name] = rest.length ? rest.join("=") : "true";
    }
    if (!out.target) return null;
    return Object.entries(out).map(([k, v]) => `${k}: ${v === "true" ? v : yq(v)}`).join("\n        ");
}

/** docker run flags that take no value and have no compose setting. Any other unknown flag takes one. */
const DOCKER_SWITCHES = new Set(["-P", "--publish-all", "--no-healthcheck", "--oom-kill-disable", "--sig-proxy", "--disable-content-trust", "-q", "--quiet", "--help"]);

export function dockerRunToCompose(text: string): string {
    const args = shellSplit(text.trim().replace(/[\\`^]\r?\n/g, " "));
    if (!args.length) return "";
    let i = 0;
    if (args[i] === "sudo") i++;
    if (args[i] === "docker") i++;
    if (args[i] === "container") i++;
    if (args[i] !== "run") throw new Error("Paste a command that starts with docker run.");
    i++;
    const svc: Record<string, string[] | string> = {};
    const list = (k: string, v: string) => ((svc[k] as string[] | undefined) ?? (svc[k] = [] as string[]) as string[]).push(v);
    const mounts: string[] = [];
    const skipped: string[] = [];
    const namedVolumes = new Set<string>();
    const network = (v: string) => (/^(host|bridge|none|container:.+)$/.test(v) ? (svc.network_mode = v) : list("networks", v));
    const volume = (v: string) => {
        const path = v.replace(/^(\$\(pwd\)|\$\{?PWD\}?)/i, ".");
        if (/^\w[\w.-]+:/.test(path)) namedVolumes.add(path.slice(0, path.indexOf(":")));
        list("volumes", path);
    };
    const mount = (v: string) => {
        const entry = mountToVolume(v.replace(/(\$\(pwd\)|\$\{?PWD\}?)/i, "."));
        if (!entry) return skipped.push("--mount", v);
        mounts.push(entry);
        const source = /^type: volume$/m.test(entry) && /^\s*source: (.+)$/m.exec(entry)?.[1];
        if (source) namedVolumes.add(source);
    };
    const valueFlags: Record<string, (v: string) => void> = {
        "-p": (v) => list("ports", v), "--publish": (v) => list("ports", v), "-v": volume, "--volume": volume,
        "-e": (v) => list("environment", v), "--env": (v) => list("environment", v), "--env-file": (v) => list("env_file", v),
        "--name": (v) => (svc.container_name = v), "--restart": (v) => (svc.restart = v), "--network": network, "--net": network,
        "-w": (v) => (svc.working_dir = v), "--workdir": (v) => (svc.working_dir = v), "-u": (v) => (svc.user = v), "--user": (v) => (svc.user = v),
        "--hostname": (v) => (svc.hostname = v), "-h": (v) => (svc.hostname = v), "--entrypoint": (v) => (svc.entrypoint = v), "-l": (v) => list("labels", v), "--label": (v) => list("labels", v),
        "--add-host": (v) => list("extra_hosts", v), "--cap-add": (v) => list("cap_add", v), "--cap-drop": (v) => list("cap_drop", v), "--device": (v) => list("devices", v),
        "--dns": (v) => list("dns", v), "--memory": (v) => (svc.mem_limit = v), "-m": (v) => (svc.mem_limit = v), "--cpus": (v) => (svc.cpus = v), "--shm-size": (v) => (svc.shm_size = v),
        "--platform": (v) => (svc.platform = v), "--pull": (v) => (svc.pull_policy = v), "--log-driver": (v) => (svc.logging = v), "--mount": mount,
    };
    const boolFlags: Record<string, () => void> = { "-d": () => {}, "--detach": () => {}, "--rm": () => {}, "-it": () => ((svc.stdin_open = "true"), (svc.tty = "true")), "-i": () => (svc.stdin_open = "true"), "--interactive": () => (svc.stdin_open = "true"), "-t": () => (svc.tty = "true"), "--tty": () => (svc.tty = "true"), "--privileged": () => (svc.privileged = "true"), "--init": () => (svc.init = "true"), "--read-only": () => (svc.read_only = "true") };
    for (; i < args.length; i++) {
        const a = args[i];
        if (!a.startsWith("-")) break;
        const [flag, inline] = a.includes("=") && a.startsWith("--") ? [a.slice(0, a.indexOf("=")), a.slice(a.indexOf("=") + 1)] : [a, undefined];
        if (valueFlags[flag]) valueFlags[flag](inline ?? args[++i] ?? "");
        else if (boolFlags[flag]) boolFlags[flag]();
        else if (/^-[ditr]+$/.test(flag)) [...flag.slice(1)].forEach((f) => boolFlags[`-${f}`]?.());
        else if (!a.startsWith("--") && valueFlags[a.slice(0, 2)]) valueFlags[a.slice(0, 2)](a.slice(2).replace(/^=/, ""));
        else {
            skipped.push(a);
            if (inline === undefined && !DOCKER_SWITCHES.has(a) && i + 1 < args.length) skipped.push(args[++i]);
        }
    }
    const image = args[i];
    if (!image) throw new Error("No image name found after the options.");
    const command = args.slice(i + 1);
    const name = (typeof svc.container_name === "string" ? svc.container_name : image.split("/").pop()!.split(/[:@]/)[0]).replace(/[^\w.-]/g, "_");
    const out = ["services:", `  ${name}:`, `    image: ${yq(image)}`];
    const order = ["container_name", "hostname", "platform", "restart", "user", "working_dir", "entrypoint", "privileged", "init", "read_only", "stdin_open", "tty", "mem_limit", "cpus", "shm_size", "pull_policy", "network_mode", "ports", "volumes", "environment", "env_file", "networks", "labels", "extra_hosts", "cap_add", "cap_drop", "devices", "dns"];
    for (const key of order) {
        const v = svc[key];
        if (key === "volumes") {
            const entries = [...((v as string[] | undefined) ?? []).map(yq), ...mounts];
            if (entries.length) out.push("    volumes:", ...entries.map((x) => `      - ${x}`));
            continue;
        }
        if (v === undefined) continue;
        if (Array.isArray(v) && key !== "volumes") out.push(`    ${key}:`, ...v.map((x) => `      - ${yq(x)}`));
        else if (!Array.isArray(v)) out.push(`    ${key}: ${v === "true" ? "true" : yq(v)}`);
    }
    if (svc.logging) out.push("    logging:", `      driver: ${yq(svc.logging as string)}`);
    if (command.length) out.push(`    command: ${JSON.stringify(command)}`);
    if (namedVolumes.size) out.push("", "volumes:", ...[...namedVolumes].map((n) => `  ${n}:`));
    const nets = svc.networks as string[] | undefined;
    if (nets?.length) out.push("", "networks:", ...nets.map((n) => `  ${n}:\n    external: true`));
    if (skipped.length) out.push("", `# Not converted: ${skipped.join(" ")}`);
    return out.join("\n");
}

/// ---------------------------------------------------------------- HTTP snippets

export interface HttpRequestSpec {
    method: string;
    url: string;
    headers: [string, string][];
    body: string;
}

/** The type a body is sent as when no Content-Type header is given. */
function guessContentType(body: string): string {
    try {
        JSON.parse(body);
        return "application/json";
    } catch {
        return /^[^\s=&]+=[^\s&]*(?:&[^\s=&]+=[^\s&]*)*$/.test(body.trim()) ? "application/x-www-form-urlencoded" : "text/plain";
    }
}

export function parseHttpFields(fields: Record<string, string>): HttpRequestSpec {
    const url = (fields.url ?? "").trim().replace(/\s/g, "%20");
    if (!url) throw new Error("Enter a URL.");
    let protocol = "";
    try {
        protocol = new URL(url).protocol;
    } catch {
        /* reported below */
    }
    if (protocol !== "http:" && protocol !== "https:") throw new Error("The URL is not valid. Include the scheme, e.g. https://api.example.com/items.");
    const headerText = (fields.headers ?? "").trim();
    const headers = headerText
        // One header per line. A single line may also hold several, separated with ";".
        .split(/[\r\n]/.test(headerText) ? /[\r\n]+/ : /;(?=\s*[\w-]+\s*:)/)
        .map((h) => h.trim())
        .filter(Boolean)
        .map((h) => {
            const idx = h.indexOf(":");
            const name = h.slice(0, idx).trim();
            if (idx <= 0 || !/^[\w!#$%&'*+.^`|~-]+$/.test(name)) throw new Error(`Header "${h}" must look like Name: value.`);
            return [name, h.slice(idx + 1).trim()] as [string, string];
        });
    const method = (fields.method || "GET").toUpperCase();
    const body = (fields.body ?? "").trim() ? fields.body : "";
    if (body && method === "HEAD") throw new Error("A HEAD request has no body. Clear the body or choose another method.");
    if (body && !headers.some(([k]) => k.toLowerCase() === "content-type")) headers.push(["Content-Type", guessContentType(body)]);
    return { method, url, headers, body };
}

/** Headers for an object literal, which cannot repeat a name: repeated values are joined. */
export function headerRecord(headers: [string, string][]): Record<string, string> {
    const merged = new Map<string, [string, string]>();
    for (const [name, value] of headers) {
        const key = name.toLowerCase();
        const seen = merged.get(key);
        merged.set(key, seen ? [seen[0], `${seen[1]}${key === "cookie" ? "; " : ", "}${value}`] : [name, value]);
    }
    return Object.fromEntries(merged.values());
}

/** A single-quoted word for bash, zsh and sh: only the quote itself needs care inside it. */
const shq = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;

export function curlCommand(fields: Record<string, string>): string {
    const r = parseHttpFields(fields);
    const parts = ["curl"];
    // -X HEAD would wait for a body that never comes.
    if (r.method === "HEAD") parts.push("--head");
    else if (r.method !== "GET" || r.body) parts.push(`-X ${r.method}`);
    // curl expands [1-3] and {a,b} in URLs unless told not to.
    if (/[[\]{}]/.test(r.url)) parts.push("--globoff");
    parts.push(shq(r.url));
    for (const [k, v] of r.headers) parts.push(`-H ${shq(v ? `${k}: ${v}` : `${k};`)}`);
    if (r.body) parts.push(`--data-raw ${shq(r.body)}`);
    return parts.join(" \\\n  ");
}

export function httpieCommand(fields: Record<string, string>): string {
    const r = parseHttpFields(fields);
    const parts = ["http", r.method, shq(r.url)];
    // "Name:=x" and "Name:@x" mean JSON and file fields, so a leading = or @ is escaped. "Name;" sends an empty header.
    for (const [k, v] of r.headers) parts.push(shq(v ? `${k}:${v.replace(/^[=@]/, "\\$&")}` : `${k};`));
    if (r.body) parts.push(`--raw=${shq(r.body)}`);
    return parts.join(" ");
}

const indentBlock = (code: string, pad: string) => code.replace(/\n/g, `\n${pad}`);

export function axiosSnippet(fields: Record<string, string>): string {
    const r = parseHttpFields(fields);
    const headers = headerRecord(r.headers);
    const type = Object.entries(headers).find(([k]) => k.toLowerCase() === "content-type")?.[1] ?? "";
    const lines = [`    method: ${JSON.stringify(r.method.toLowerCase())},`, `    url: ${JSON.stringify(r.url)},`];
    if (r.headers.length) lines.push(`    headers: ${indentBlock(JSON.stringify(headers, null, 4), "    ")},`);
    // Axios would turn an object into form fields if the type is not JSON.
    const json = /json/i.test(type) ? jsonAsCode(r.body) : null;
    if (r.body) lines.push(`    data: ${json ? indentBlock(json, "    ") : JSON.stringify(r.body)},`);
    return `import axios from "axios";

const response = await axios({
${lines.join("\n")}
});

console.log(response.status, response.data);`;
}

/** A single-quoted JavaScript string literal for any text (quotes, backslashes and line breaks escaped). */
function jsString(value: string): string {
    return `'${JSON.stringify(value).slice(1, -1).replace(/\\"/g, '"').replace(/'/g, "\\'")}'`;
}

/**
 * fetch() code for a request. A JSON body is sent with JSON.stringify so the
 * request carries JSON (a bare object literal would be sent as
 * "[object Object]"); any other body is sent as a string.
 */
export function buildFetchCode(url: string, method: string, headers: Record<string, string>, body: string): string {
    const out = [`fetch(${jsString(url)}, {`, `  method: ${jsString(method)},`];
    const entries = Object.entries(headers);
    if (entries.length > 0) {
        out.push("  headers: {");
        for (const [key, value] of entries) out.push(`    ${jsString(key)}: ${jsString(value)},`);
        out.push("  },");
    }
    if (body.trim()) {
        const json = /^\s*[[{]/.test(body) ? jsonAsCode(body) : null;
        out.push(json ? `  body: JSON.stringify(${JSON.stringify(JSON.parse(json), null, 2).replace(/\n/g, "\n  ")}),` : `  body: ${jsString(body)},`);
    }
    out.push("})");
    if (method === "HEAD") out.push(".then(response => console.log(response.status, Object.fromEntries(response.headers)))");
    else out.push(".then(response => response.json())", ".then(data => console.log(data))");
    out.push(".catch(error => console.error('Error:', error))");
    return out.join("\n");
}

export function fetchSnippet(fields: Record<string, string>): string {
    const r = parseHttpFields(fields);
    if (r.body && r.method === "GET") throw new Error("fetch() cannot send a body with GET. Choose another method or clear the body.");
    return buildFetchCode(r.url, r.method, headerRecord(r.headers), r.body);
}

// ---------------------------------------------------------------- HTML table / formatters

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function htmlTable(text: string, opts: Opts): string {
    if (!text.trim()) return "";
    // Only blank lines are trimmed: a leading tab is an empty first cell.
    const source = text.replace(/^(?:[ \t]*\r?\n)+|\s*$/g, "");
    const first = source.split(/\r?\n/, 1)[0];
    const delim = first.includes("\t") ? "\t" : first.includes(";") && !first.includes(",") ? ";" : ",";
    const rows = parseCsv(source, delim).filter((r) => r.some((c) => c.trim()));
    const width = rows.reduce((max, row) => Math.max(max, row.length), 0);
    for (const row of rows) while (row.length < width) row.push("");
    const header = opts.header !== "false";
    const cls = (opts.className ?? "").trim();
    const out = [`<table${cls ? ` class="${esc(cls)}"` : ""}>`];
    if (opts.caption?.trim()) out.push(`  <caption>${esc(opts.caption.trim())}</caption>`);
    if (header && rows.length) out.push("  <thead>", `    <tr>${rows[0].map((c) => `<th scope="col">${esc(c)}</th>`).join("")}</tr>`, "  </thead>");
    out.push("  <tbody>", ...rows.slice(header ? 1 : 0).map((r) => `    <tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`), "  </tbody>", "</table>");
    return out.join("\n");
}

export function formatCss(text: string, opts: Opts): string {
    const indent = opts.indent === "tab" ? "\t" : " ".repeat(Number(opts.indent || 4));
    const { code, literals, restore } = maskLiterals(text, CSS_LITERALS, (literal) =>
        literal.startsWith("/*") && opts.comments === "false" ? " " : { keep: literal },
    );
    if (/["']/.test(code)) throw new Error("The CSS has an unclosed string.");
    let out = "";
    let depth = 0;
    let brackets = 0;
    let buf = "";
    let newLine = true;
    const pad = () => indent.repeat(depth);
    const flush = () => {
        const t = buf.trim().replace(/\s+/g, " ");
        buf = "";
        return t;
    };
    const declaration = (t: string) => (depth > 0 ? t.replace(/^([\w-]+)\s*:\s*/, "$1: ") : t);
    const selector = (t: string) =>
        t.startsWith("@")
            ? t
            : splitTopLevelCommas(t)
                  .map((part) => mapOutsideBrackets(part, (s) => s.replace(/\s*([>~+])\s*/g, " $1 ")).trim())
                  .join(`,\n${pad()}`);
    for (let i = 0; i < code.length; i++) {
        const ch = code[i];
        if (ch === "\uE000") {
            const end = code.indexOf("\uE001", i);
            const literal = literals[Number(code.slice(i + 1, end))];
            const marker = code.slice(i, end + 1);
            i = end;
            if (!literal.startsWith("/*") || buf.trim()) {
                buf += marker;
                newLine = false;
            }
            // A comment after a declaration stays on its line; one on its own line keeps its own.
            else if (!newLine && out.endsWith("\n")) out = `${out.trimEnd()} ${marker}\n`;
            else {
                out += `${pad()}${marker}\n`;
                newLine = false;
            }
            continue;
        }
        if (ch === "\n") newLine = true;
        else if (!/\s/.test(ch)) newLine = false;
        if (ch === "(" || ch === "[") brackets++;
        else if (ch === ")" || ch === "]") brackets = Math.max(0, brackets - 1);
        if (ch === "{" || ch === "}") brackets = 0;
        if (ch === "{") {
            const t = flush();
            out += `${pad()}${t ? `${selector(t)} ` : ""}{\n`;
            depth++;
        } else if (ch === "}") {
            if (depth === 0) throw new Error("The CSS has a } without a matching {.");
            const t = flush();
            if (t) out += `${pad()}${declaration(t)};\n`;
            depth--;
            out += `${pad()}}\n${depth === 0 ? "\n" : ""}`;
        } else if (ch === ";" && brackets === 0) {
            const t = flush();
            if (t) out += `${pad()}${declaration(t)};\n`;
        } else buf += ch;
    }
    if (depth) throw new Error("The CSS has an unclosed { block.");
    return restore((out + flush()).trim());
}

const SQL_CLAUSES = ["SELECT", "FROM", "WHERE", "GROUP BY", "ORDER BY", "HAVING", "LIMIT", "OFFSET", "UNION ALL", "UNION", "EXCEPT", "INTERSECT", "INSERT INTO", "VALUES", "UPDATE", "SET", "DELETE FROM", "RETURNING", "WITH", "LEFT OUTER JOIN", "RIGHT OUTER JOIN", "FULL OUTER JOIN", "LEFT JOIN", "RIGHT JOIN", "INNER JOIN", "FULL JOIN", "CROSS JOIN", "JOIN", "ON DUPLICATE KEY UPDATE"];
const SQL_KEYWORDS = new Set("SELECT FROM WHERE AND OR NOT IN IS NULL AS ON JOIN LEFT RIGHT INNER OUTER FULL CROSS GROUP BY ORDER HAVING LIMIT OFFSET UNION ALL EXCEPT INTERSECT DISTINCT INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE ALTER DROP INDEX PRIMARY KEY FOREIGN REFERENCES CASE WHEN THEN ELSE END LIKE BETWEEN EXISTS ASC DESC WITH RETURNING DEFAULT DUPLICATE CASCADE".split(" "));
const SQL_FUNCTIONS = new Set(["COUNT", "SUM", "AVG", "MIN", "MAX", "COALESCE", "CAST"]);
const SQL_CLAUSE_AT = new RegExp(`(?:${SQL_CLAUSES.map((k) => k.replace(/ /g, "\\s+")).join("|")})(?![\\w$])`, "iy");
const SQL_TOKEN = /\s+|\uE000\d+\uE001|[\p{L}_@#$][\p{L}\p{N}_@#$]*|[(),;.]|[^\s\p{L}_@#$(),;.\uE000]+/uy;

/** Words that turn the clause word after them into part of the same phrase, as in "ON DELETE SET NULL". */
const SQL_NOT_A_CLAUSE: Record<string, RegExp> = {
    UPDATE: /^(?:ON|FOR|DO|KEY)$/,
    SET: /^(?:DELETE|UPDATE)$/,
    FROM: /^DISTINCT$/,
    VALUES: /[=<>+*/-]$/,
};

export function formatSql(text: string, opts: Opts): string {
    if (!text.trim()) return "";
    const setCase = (word: string) => (opts.case === "keep" ? word : opts.case === "lower" ? word.toLowerCase() : word.toUpperCase());
    const indent = " ".repeat(Number(opts.indent || 4));
    const { code, literals, restore } = maskSql(text, (literal) => ({ keep: literal.trimEnd() }));

    const out: string[] = [];
    let line = "";
    let lineLevel = 0;
    let base = 0;
    let inClause = false;
    let previous = "";
    let caseDepth = 0;
    let between = false;
    let createTable = false;
    let afterComment = false;
    let sawNewline = false;
    /** Open brackets: an "inline" one stays on its line, a "block" one holds a subquery or column list. */
    const open: { block: boolean; base: number; inClause: boolean; caseDepth: number }[] = [];

    const breakLine = (level: number) => {
        if (line.trim()) out.push(indent.repeat(lineLevel) + line.trimEnd());
        line = "";
        lineLevel = level;
        afterComment = false;
    };
    const itemLevel = () => base + (inClause ? 1 : 0);

    for (let i = 0; i < code.length; ) {
        const spaced = /\s/.test(code[i - 1] ?? "");
        const inline = open.length > 0 && !open[open.length - 1].block;
        const add = (token: string, glue = false) => {
            if (afterComment) breakLine(itemLevel());
            line += (spaced && !glue && line && !line.endsWith("(") ? " " : "") + token;
        };

        SQL_CLAUSE_AT.lastIndex = i;
        const clause = inline || code[i - 1] === "." ? null : SQL_CLAUSE_AT.exec(code);
        if (clause) {
            const name = clause[0].replace(/\s+/g, " ");
            const key = name.toUpperCase();
            const startsStatement = previous === "" || previous === ";" || previous === "(";
            if (!SQL_NOT_A_CLAUSE[key]?.test(previous) && (key !== "WITH" || startsStatement)) {
                breakLine(base);
                line = setCase(name);
                breakLine(base + 1);
                inClause = true;
                between = false;
                createTable = false;
                sawNewline = false;
                previous = key.split(" ").pop() ?? key;
                i += clause[0].length;
                continue;
            }
        }

        SQL_TOKEN.lastIndex = i;
        const token = SQL_TOKEN.exec(code)?.[0] ?? code[i];
        i += token.length;
        if (!token.trim()) {
            sawNewline = token.includes("\n");
            continue;
        }
        const ownLine = sawNewline;
        sawNewline = false;
        const upper = token.toUpperCase();

        if (token.startsWith("\uE000")) {
            const literal = literals[Number(token.slice(1, -1))];
            const lineComment = literal.startsWith("--") || literal.startsWith("#");
            const comment = lineComment || literal.startsWith("/*");
            if (comment && ownLine) breakLine(itemLevel());
            // A comment after "a," belongs to that line, which has already ended.
            if (lineComment && !ownLine && !line && out.length) out[out.length - 1] += ` ${token}`;
            else add(token);
            if (lineComment && line) afterComment = true;
            if (!comment) previous = token;
            continue;
        }
        if (token === "(") {
            SQL_CLAUSE_AT.lastIndex = i + (/^\s*/.exec(code.slice(i))?.[0].length ?? 0);
            const query = /^(?:SELECT|WITH)$/i.test(SQL_CLAUSE_AT.exec(code)?.[0] ?? "");
            const block = query || (createTable && open.length === 0);
            add("(");
            open.push({ block, base, inClause, caseDepth });
            caseDepth = 0;
            if (block) {
                base = lineLevel + 1;
                inClause = false;
                breakLine(base);
                createTable = false;
            }
        } else if (token === ")") {
            const scope = open.pop();
            if (scope?.block) breakLine(base - 1);
            else if (afterComment) breakLine(itemLevel());
            if (scope) ({ base, inClause, caseDepth } = scope);
            line = `${line.trimEnd()})`;
        } else if (token === ",") {
            if (afterComment) breakLine(itemLevel());
            line = `${line.trimEnd()},`;
            if (!inline) breakLine(itemLevel());
            else if (!/\s/.test(code[i] ?? "")) line += " ";
        } else if (token === ";") {
            if (afterComment) breakLine(itemLevel());
            line = `${line.trimEnd()};`;
            if (line === ";" && out.length) {
                out[out.length - 1] += ";";
                line = "";
            }
            open.length = 0;
            base = 0;
            inClause = false;
            caseDepth = 0;
            createTable = false;
            breakLine(0);
            out.push("");
        } else {
            if ((upper === "AND" || upper === "OR") && previous !== ".") {
                if (upper === "AND" && between) between = false;
                else if (!inline && caseDepth === 0) breakLine(itemLevel());
            } else if (upper === "BETWEEN") between = true;
            else if (upper === "CASE") caseDepth++;
            else if (upper === "END") caseDepth = Math.max(0, caseDepth - 1);
            else if (upper === "TABLE" && previous === "CREATE") createTable = true;
            const known = previous !== "." && (SQL_KEYWORDS.has(upper) || (SQL_FUNCTIONS.has(upper) && /^\s*\(/.test(code.slice(i, i + 40))));
            add(known ? setCase(token) : token, token === ".");
        }
        if (token !== "TEMPORARY") previous = upper;
    }
    breakLine(0);
    return restore(out.join("\n").trim());
}

// ---------------------------------------------------------------- Redirect rules

export function redirectRules(text: string, opts: Opts): string {
    const code = opts.code || "301";
    const format = opts.format || "nginx";
    const rules = lines(text).flatMap((raw, i) => {
        const l = raw.trim();
        if (!l || l.startsWith("#")) return [];
        const parts = l.split(/\s*(?:->|=>|,|\t|\s)\s*/).filter(Boolean);
        if (parts.length < 2) throw new Error(`Line ${i + 1} needs a source and a destination, e.g. /old-page /new-page.`);
        const [from, to] = parts;
        if (format === "cloudflare") {
            if (!/^(https?:\/\/)?[^/\s]+\.[^/\s]+/i.test(from)) throw new Error(`Line ${i + 1}: Cloudflare bulk redirects need a full source URL, e.g. https://example.com/old-page.`);
        } else if (!from.startsWith("/") && format !== "netlify") throw new Error(`Line ${i + 1}: the source must be a path that starts with /, e.g. /old-page.`);
        return [{ from, to }];
    });
    if (!rules.length) return "";
    // "permanent" means 308 or 307 on both platforms; 301 and 302 have to be set as statusCode.
    const jsonRules = rules.map((r) => ({ source: r.from, destination: r.to, ...(code === "301" || code === "302" ? { statusCode: Number(code) } : { permanent: code === "308" }) }));
    if (format === "apache") return rules.map((r) => `Redirect ${code} ${r.from} ${r.to}`).join("\n");
    if (format === "netlify") return rules.map((r) => `${r.from}  ${r.to}  ${code}`).join("\n");
    if (format === "vercel") return JSON.stringify({ redirects: jsonRules }, null, 2);
    if (format === "cloudflare") return rules.map((r) => `${r.from},${r.to},${code}`).join("\n");
    if (format === "next") return `async redirects() {\n    return ${JSON.stringify(jsonRules, null, 4).replace(/\n/g, "\n    ")};\n}`;
    return rules.map((r) => `location = ${r.from} {\n    return ${code} ${r.to};\n}`).join("\n\n");
}

// ---------------------------------------------------------------- Form-based builders

export function conventionalCommit(fields: Record<string, string>): string {
    const type = (fields.type || "feat").trim();
    const description = (fields.description ?? "").trim();
    if (!/^[a-z]+$/.test(type)) throw new Error("Type must be a lowercase word such as feat, fix or docs.");
    if (!description) throw new Error("Enter a short description.");
    const scope = (fields.scope ?? "").trim();
    if (scope && !/^[\w./-]+$/.test(scope)) throw new Error("Scope can contain letters, digits, ., / and - only.");
    const breaking = fields.breaking === "yes";
    let header = `${type}${scope ? `(${scope})` : ""}${breaking ? "!" : ""}: ${description.replace(/\.$/, "")}`;
    if (fields.lower !== "no") header = header.replace(/: (\p{Lu})(?=\p{Ll})/u, (m, c: string) => `: ${c.toLowerCase()}`);
    const out = [header];
    const body = (fields.body ?? "").trim();
    if (body) out.push("", body);
    const footers: string[] = [];
    if (breaking && (fields.breakingNote ?? "").trim()) footers.push(`BREAKING CHANGE: ${fields.breakingNote.trim()}`);
    const issues = (fields.issues ?? "").split(/[,\s]+/).filter(Boolean);
    if (issues.length) footers.push(`Closes ${issues.map((n) => (n.startsWith("#") ? n : `#${n}`)).join(", ")}`);
    if (footers.length) out.push("", ...footers);
    if (header.length > 72) out.push("", `# Note: the header is ${header.length} characters; 72 or fewer is recommended.`);
    return out.join("\n");
}

export function utmLink(fields: Record<string, string>): string {
    const base = (fields.url ?? "").trim();
    let url: URL;
    try {
        url = new URL(base);
    } catch {
        throw new Error("Enter the full landing page URL, including https://.");
    }
    if (!/^https?:$/.test(url.protocol)) throw new Error("Enter a web address that starts with https:// or http://.");
    const keys: [string, string][] = [["source", "utm_source"], ["medium", "utm_medium"], ["campaign", "utm_campaign"], ["term", "utm_term"], ["content", "utm_content"], ["id", "utm_id"]];
    for (const [field] of keys.slice(0, 3)) if (!(fields[field] ?? "").trim()) throw new Error(`utm_${field} is required.`);
    for (const [field, param] of keys) {
        const value = (fields[field] ?? "").trim();
        if (value) url.searchParams.set(param, fields.lowercase === "no" ? value : value.toLowerCase().replace(/\s+/g, "_"));
    }
    return url.toString();
}

export function readme(fields: Record<string, string>): string {
    const name = (fields.name ?? "").trim();
    if (!name) throw new Error("Enter a project name.");
    const s = (k: string) => (fields[k] ?? "").trim();
    const repo = s("repo").replace(/^https?:\/\/(www\.)?github\.com\//i, "").replace(/(\.git)?\/?$/, "");
    if (repo && !/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error("Enter the GitHub repo as owner/name, or leave it empty.");
    const license = s("license") || "MIT";
    const out = [`# ${name}`, ""];
    if (repo) out.push(`![License](https://img.shields.io/github/license/${repo}) ![Stars](https://img.shields.io/github/stars/${repo})`, "");
    if (s("description")) out.push(s("description"), "");
    const features = s("features").split(/\r?\n|;/).map((f) => f.trim()).filter(Boolean);
    if (features.length) out.push("## Features", "", ...features.map((f) => `- ${f}`), "");
    out.push("## Installation", "", "```bash", s("install") || (repo ? `git clone https://github.com/${repo}.git\ncd ${repo.split("/")[1]}\nnpm install` : "npm install"), "```", "");
    out.push("## Usage", "", "```bash", s("usage") || "npm start", "```", "");
    out.push("## Contributing", "", "Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.", "");
    out.push("## License", "", `${license}${s("author") ? ` © ${s("author")}` : ""}`);
    return out.join("\n");
}
