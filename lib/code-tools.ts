/** Code conversion helpers: cURL to code, TypeScript to JavaScript, minify and format JavaScript. */

import { headerRecord } from "@/lib/dev-helpers";
import { jsonAsCode } from "@/lib/source-literals";

type Fields = Record<string, string>;

export interface CurlRequest {
    url: string;
    method: string;
    headers: [string, string][];
    body: string | null;
    user: string | null;
}

const ANSI_ESCAPES: Record<string, string> = { n: "\n", t: "\t", r: "\r", a: "\x07", b: "\b", e: "\x1b", E: "\x1b", f: "\f", v: "\v" };

/** Decodes the inside of a bash $'...' string, which browsers use when they copy a request with quotes in it. */
function ansiC(text: string): string {
    return text.replace(/\\(?:u([\da-fA-F]{1,4})|U([\da-fA-F]{1,8})|x([\da-fA-F]{1,2})|([0-7]{1,3})|([\s\S]))/g, (_, u, long, hex, octal, char: string) => {
        if (char !== undefined) return ANSI_ESCAPES[char] ?? (/[\\'"?]/.test(char) ? char : `\\${char}`);
        const code = octal ? parseInt(octal, 8) : parseInt(u ?? long ?? hex, 16);
        return code > 0x10ffff ? "\ufffd" : String.fromCodePoint(code);
    });
}

/** Split a shell command line as bash does: quotes, $'...', backslashes and line continuations. */
export function shellSplit(cmd: string): string[] {
    const out: string[] = [];
    let cur = "", quote: string | null = null, has = false;
    // Windows cmd escapes with ^, and "Copy as cURL (cmd)" puts one before every quote.
    const s = cmd.includes('^"') ? cmd.replace(/\^\r?\n/g, " ").replace(/\^([\s\S])/g, "$1") : cmd.replace(/\^\r?\n/g, " ");
    for (let i = 0; i < s.length; i++) {
        const c = s[i];
        const continued = c === "\\" ? /^\\\r?\n/.exec(s.slice(i, i + 3))?.[0].length ?? 0 : 0;
        if (quote) {
            if (c === quote) quote = null;
            else if (quote === '"' && continued) i += continued - 1;
            else if (quote === '"' && c === "\\" && /[$`"\\]/.test(s[i + 1] ?? "")) cur += s[++i];
            else cur += c;
        } else if (c === "$" && s[i + 1] === "'") {
            const literal = /^\$'([^'\\]*(?:\\[\s\S][^'\\]*)*)'/.exec(s.slice(i));
            if (!literal) throw new Error("A quote is not closed in the command.");
            cur += ansiC(literal[1]);
            has = true;
            i += literal[0].length - 1;
        } else if (c === "'" || c === '"') {
            quote = c;
            has = true;
        } else if (c === "\\" && !continued && i + 1 < s.length) cur += s[++i];
        else if (continued || /\s/.test(c)) {
            if (cur || has) out.push(cur);
            cur = "";
            has = false;
            if (continued) i += continued - 1;
        } else cur += c;
    }
    if (quote) throw new Error("A quote is not closed in the command.");
    if (cur || has) out.push(cur);
    return out;
}

/** Short options that take a value, mapped to the long option that does the same. Others that take a value map to "". */
const SHORT_WITH_VALUE: Record<string, string> = {
    X: "--request", H: "--header", d: "--data", u: "--user", A: "--user-agent", e: "--referer", b: "--cookie", F: "--form", T: "--upload-file", r: "--range",
    c: "", C: "", D: "", E: "", K: "", m: "", o: "", P: "", Q: "", t: "", U: "", w: "", x: "", y: "", Y: "", z: "",
};

/** Long options whose value has no effect on the request that is generated. */
const IGNORED_WITH_VALUE = new Set(
    "alt-svc aws-sigv4 cacert capath cert cert-type ciphers config connect-timeout connect-to continue-at cookie-jar crlfile curves dns-servers dump-header expect100-timeout hsts interface keepalive-time key key-type limit-rate local-port max-filesize max-redirs max-time netrc-file noproxy output output-dir parallel-max pass pinnedpubkey preproxy proto proto-default proto-redir proxy proxy-header proxy-user rate resolve retry retry-delay retry-max-time socks4 socks4a socks5 socks5-hostname speed-limit speed-time stderr time-cond tls-max tls13-ciphers trace trace-ascii unix-socket write-out"
        .split(" ")
        .map((name) => `--${name}`),
);

const utf8Base64 = (text: string) => btoa(String.fromCharCode(...new TextEncoder().encode(text)));

export function parseCurl(cmd: string): CurlRequest {
    if (!cmd.trim()) throw new Error("Paste a cURL command.");
    let args = shellSplit(cmd.trim().replace(/^\$\s+/, ""));
    if (!/^curl(?:\.exe)?$/.test(args[0])) throw new Error("The command must start with curl.");
    const end = args.findIndex((arg) => ["|", "||", "&&", ";", ">", ">>"].includes(arg));
    if (end > 0) args = args.slice(0, end);
    const req: CurlRequest = { url: "", method: "", headers: [], body: null, user: null };
    const data: string[] = [];
    const query: string[] = [];
    let get = false, head = false, json = "", bearer = "";

    const inlineOnly = (name: string, value: string) => {
        if (value.startsWith("@")) throw new Error(`${name} ${value} reads the body from a file. Paste the file's contents in its place.`);
        return value;
    };
    const apply = (name: string, value: () => string): void => {
        switch (name) {
            case "--request": req.method = value().toUpperCase(); break;
            case "--header": {
                const h = value();
                const k = h.indexOf(":");
                // "Name:" removes a default header and "Name;" sends an empty one.
                if (k > 0 && h.slice(k + 1).trim()) req.headers.push([h.slice(0, k).trim(), h.slice(k + 1).trim()]);
                else if (k < 0 && h.endsWith(";")) req.headers.push([h.slice(0, -1).trim(), ""]);
                break;
            }
            case "--data": case "--data-binary": case "--data-ascii": data.push(inlineOnly(name, value())); break;
            case "--data-raw": data.push(value()); break;
            case "--data-urlencode": case "--url-query": {
                const v = value();
                const k = v.indexOf("=");
                if (k < 0 && v.includes("@")) throw new Error(`${name} ${v} reads from a file. Paste the file's contents in its place.`);
                const encoded = k > 0 ? `${v.slice(0, k)}=${encodeURIComponent(v.slice(k + 1))}` : encodeURIComponent(v.slice(k + 1));
                (name === "--url-query" ? query : data).push(encoded);
                break;
            }
            case "--json": json += inlineOnly(name, value()); break;
            case "--user": req.user = value(); break;
            case "--oauth2-bearer": bearer = value(); break;
            case "--user-agent": req.headers.push(["User-Agent", value()]); break;
            case "--referer": req.headers.push(["Referer", value().replace(/;auto$/, "")]); break;
            case "--range": req.headers.push(["Range", `bytes=${value()}`]); break;
            case "--cookie": {
                const v = value();
                // Without "=" the value is the name of a cookie file.
                if (v.includes("=")) req.headers.push(["Cookie", v]);
                break;
            }
            case "--get": get = true; break;
            case "--head": head = true; break;
            case "--url": req.url = value(); break;
            case "--form": case "--form-string": throw new Error("Multipart -F forms are not supported; use -d for the body.");
            case "--upload-file": throw new Error("File uploads with -T are not supported; use -d for the body.");
            default: if (IGNORED_WITH_VALUE.has(name)) value();
        }
    };

    for (let i = 1; i < args.length; i++) {
        const a = args[i];
        const next = () => {
            if (i + 1 >= args.length) throw new Error(`${a} needs a value.`);
            return args[++i];
        };
        if (a.startsWith("--")) apply(a, next);
        else if (a.startsWith("-") && a.length > 1) {
            // Short options can be joined (-sSL) and carry their value (-XPOST).
            for (let j = 1; j < a.length; j++) {
                const long = SHORT_WITH_VALUE[a[j]];
                if (long === undefined) {
                    if (a[j] === "G") get = true;
                    else if (a[j] === "I") head = true;
                    continue;
                }
                const rest = a.slice(j + 1);
                const value = rest ? () => rest : next;
                if (long) apply(long, value);
                else value();
                break;
            }
        } else if (!req.url) req.url = a;
    }
    if (!req.url) throw new Error("No URL found in the command.");
    if (!/^https?:\/\//i.test(req.url)) req.url = `http://${req.url}`;
    const hasHeader = (name: string) => req.headers.some(([k]) => k.toLowerCase() === name);
    if (json) {
        data.push(json);
        for (const name of ["Content-Type", "Accept"]) if (!hasHeader(name.toLowerCase())) req.headers.push([name, "application/json"]);
    }
    if (get) query.push(...data);
    else if (data.length) {
        req.body = data.join("&");
        if (!hasHeader("content-type")) req.headers.push(["Content-Type", "application/x-www-form-urlencoded"]);
    }
    if (query.length) {
        const [address, hash] = req.url.split(/(?=#)/);
        req.url = `${address}${address.includes("?") ? "&" : "?"}${query.join("&")}${hash ?? ""}`;
    }
    req.method ||= head ? "HEAD" : req.body !== null ? "POST" : "GET";
    if (!hasHeader("authorization")) {
        if (bearer) req.headers.push(["Authorization", `Bearer ${bearer}`]);
        else if (req.user) req.headers.push(["Authorization", `Basic ${utf8Base64(req.user.includes(":") ? req.user : `${req.user}:`)}`]);
    }
    return req;
}

const js = (s: string) => JSON.stringify(s);
/** JSON escapes are valid in Python and Go strings too. */
const py = js;
/** A single-quoted PHP string: "$name" inside double quotes would be read as a variable. */
const php = (s: string) => `'${s.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
const indented = (code: string) => code.replace(/\n/g, "\n    ");

export function curlToCode(fields: Fields): string {
    const r = parseCurl(fields.curl ?? fields.text ?? "");
    const target = fields.target || "fetch";
    const headers = headerRecord(r.headers);
    const header = (name: string) => Object.entries(headers).find(([k]) => k.toLowerCase() === name)?.[1] ?? "";
    // Null when the body is not JSON, so it is sent as the text it is.
    const json = r.body !== null && /json/i.test(header("content-type")) ? jsonAsCode(r.body) : null;
    if (target === "fetch") {
        const opts: string[] = [];
        if (r.method !== "GET") opts.push(`    method: ${js(r.method)},`);
        if (r.headers.length) opts.push(`    headers: ${indented(JSON.stringify(headers, null, 4))},`);
        if (r.body !== null) opts.push(`    body: ${json ? `JSON.stringify(${indented(json)})` : js(r.body)},`);
        const note = r.body !== null && /^(?:GET|HEAD)$/.test(r.method) ? `// fetch() rejects a body with ${r.method}. Send this request with axios or another client.\n` : "";
        const read = r.method === "HEAD" ? "console.log(response.status, Object.fromEntries(response.headers));" : `const data = await response.${json || /json/i.test(header("accept")) ? "json" : "text"}();\nconsole.log(data);`;
        return `${note}const response = await fetch(${js(r.url)}${opts.length ? `, {\n${opts.join("\n")}\n}` : ""});\n${read}`;
    }
    if (target === "axios") {
        const lines = [`    method: ${js(r.method.toLowerCase())},`, `    url: ${js(r.url)},`];
        if (r.headers.length) lines.push(`    headers: ${indented(JSON.stringify(headers, null, 4))},`);
        if (r.body !== null) lines.push(`    data: ${json ? indented(json) : js(r.body)},`);
        return `import axios from "axios";\n\nconst response = await axios({\n${lines.join("\n")}\n});\nconsole.log(response.data);`;
    }
    if (target === "python") {
        const lines = [`import requests`];
        const args = [py(r.url)];
        if (r.headers.length) {
            lines.push("", `headers = {\n${Object.entries(headers).map(([k, v]) => `    ${py(k)}: ${py(v)},`).join("\n")}\n}`);
            args.push("headers=headers");
        }
        if (r.body !== null) {
            // requests encodes a str body as Latin-1, so other text is encoded here.
            const raw = /[^\x00-\x7f]/.test(r.body) ? `${py(r.body)}.encode("utf-8")` : py(r.body);
            lines.push("", json ? `json_data = ${pyLiteral(json)}` : `data = ${raw}`);
            args.push(json ? "json=json_data" : "data=data");
        }
        const method = r.method.toLowerCase();
        const call = ["get", "post", "put", "patch", "delete", "head"].includes(method) ? `requests.${method}(` : `requests.request(${py(r.method)}, `;
        lines.push("", `response = ${call}${args.join(", ")})`, "print(response.status_code)", "print(response.text)");
        return lines.join("\n");
    }
    if (target === "go") {
        const lines = [`package main`, ``, `import (`, `\t"fmt"`, `\t"io"`, `\t"net/http"`, ...(r.body !== null ? [`\t"strings"`] : []), `)`, ``, `func main() {`];
        lines.push(`\treq, err := http.NewRequest(${js(r.method)}, ${js(r.url)}, ${r.body !== null ? `strings.NewReader(${js(r.body)})` : "nil"})`, `\tif err != nil {`, `\t\tpanic(err)`, `\t}`);
        // Go ignores a Host header and reads req.Host instead.
        for (const [k, v] of Object.entries(headers)) lines.push(k.toLowerCase() === "host" ? `\treq.Host = ${js(v)}` : `\treq.Header.Set(${js(k)}, ${js(v)})`);
        lines.push(`\tresp, err := http.DefaultClient.Do(req)`, `\tif err != nil {`, `\t\tpanic(err)`, `\t}`, `\tdefer resp.Body.Close()`, `\tbody, err := io.ReadAll(resp.Body)`, `\tif err != nil {`, `\t\tpanic(err)`, `\t}`, `\tfmt.Println(string(body))`, `}`);
        return lines.join("\n");
    }
    if (target === "php") {
        const lines = [`<?php`, `$ch = curl_init(${php(r.url)});`, `curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);`];
        // With CUSTOMREQUEST alone, a HEAD request waits for a body that never comes.
        lines.push(r.method === "HEAD" ? `curl_setopt($ch, CURLOPT_NOBODY, true);` : `curl_setopt($ch, CURLOPT_CUSTOMREQUEST, ${php(r.method)});`);
        if (r.headers.length) lines.push(`curl_setopt($ch, CURLOPT_HTTPHEADER, [\n${r.headers.map(([k, v]) => `    ${php(v ? `${k}: ${v}` : `${k};`)},`).join("\n")}\n]);`);
        if (r.body !== null) lines.push(`curl_setopt($ch, CURLOPT_POSTFIELDS, ${php(r.body)});`);
        lines.push(`$response = curl_exec($ch);`, `curl_close($ch);`, `echo $response;`);
        return lines.join("\n");
    }
    throw new Error("Choose an output language.");
}

/** JSON as a Python literal; true, false and null inside strings are left alone. */
function pyLiteral(json: string): string {
    const names: Record<string, string> = { true: "True", false: "False", null: "None" };
    return json.replace(/"[^"\\]*(?:\\[\s\S][^"\\]*)*"|\b(?:true|false|null)\b/g, (part) => names[part] ?? part);
}

type Babel = { transform: (code: string, opts: Record<string, unknown>) => { code?: string | null } };

/** First line of a parser message, without the made-up file name. */
const firstLine = (error: unknown) => (error as Error).message.split("\n")[0].replace(/^\/?input\.\w+: /, "");

async function babel(): Promise<Babel> {
    return (await import("@babel/standalone")) as unknown as Babel;
}

export async function typescriptToJavascript(fields: Fields): Promise<string> {
    const code = fields.code ?? fields.text ?? "";
    if (!code.trim()) throw new Error("Paste TypeScript code.");
    const jsx = fields.jsx === "yes";
    const { transform } = await babel();
    try {
        const out = transform(code, {
            filename: jsx ? "input.tsx" : "input.ts",
            presets: [["typescript", { onlyRemoveTypeImports: true }]],
            parserOpts: { plugins: jsx ? ["jsx"] : [] },
            retainLines: false,
            comments: true,
            babelrc: false,
            configFile: false,
        }).code ?? "";
        return fields.format === "no" ? out : await formatJavascript({ code: out });
    } catch (e) {
        throw new Error(`Could not convert: ${firstLine(e)}`);
    }
}

export async function minifyJavascript(fields: Fields): Promise<string> {
    const code = fields.code ?? fields.text ?? "";
    if (!code.trim()) throw new Error("Paste JavaScript code.");
    const { transform } = await babel();
    try {
        return transform(code, { filename: "input.js", minified: true, compact: true, comments: fields.comments === "keep" ? true : false, babelrc: false, configFile: false, presets: [], sourceType: "unambiguous" }).code ?? "";
    } catch (e) {
        throw new Error(`Could not parse: ${firstLine(e)}`);
    }
}

export async function formatJavascript(fields: Fields): Promise<string> {
    const code = fields.code ?? fields.text ?? "";
    if (!code.trim()) throw new Error("Paste JavaScript code.");
    const [prettier, babelPlugin, estree] = await Promise.all([import("prettier/standalone"), import("prettier/plugins/babel"), import("prettier/plugins/estree")]);
    try {
        return await prettier.format(code, {
            parser: fields.parser === "typescript" ? "babel-ts" : "babel",
            plugins: [babelPlugin, estree],
            tabWidth: Number(fields.indent) || 4,
            useTabs: fields.indent === "tab",
            semi: fields.semi !== "no",
            singleQuote: fields.quotes === "single",
            printWidth: Number(fields.width) || 100,
        });
    } catch (e) {
        throw new Error(`Could not format: ${firstLine(e)}`);
    }
}
