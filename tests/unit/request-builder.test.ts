import { describe, expect, it } from "vitest";
import { curlToCode, parseCurl, shellSplit } from "@/lib/code-tools";
import { axiosSnippet, curlCommand, fetchSnippet, httpieCommand } from "@/lib/dev-helpers";

const TRICKY = {
    method: "POST",
    url: "https://x.dev/a?ids[]=1&q=it's",
    headers: "X-Note: it's $HOME `id`\nCookie: a=1; b=2",
    body: '{"a":"it\'s $HOME `id` \\"q\\" \\n",\n "n":true}',
};

describe("request generators", () => {
    it("quotes $, backticks, quotes and line breaks so the shell passes them on", () => {
        for (const command of [curlCommand(TRICKY), httpieCommand(TRICKY)]) {
            const words = shellSplit(command);
            expect(words).toContain(TRICKY.url);
            expect(words.some((word) => word.endsWith(TRICKY.body))).toBe(true);
            expect(words.some((word) => /^X-Note: ?it's \$HOME `id`$/.test(word))).toBe(true);
        }
        expect(parseCurl(curlCommand(TRICKY))).toMatchObject({ method: "POST", url: TRICKY.url, body: TRICKY.body });
    });
    it("stops curl from expanding brackets in the URL", () => {
        expect(curlCommand(TRICKY)).toContain("--globoff");
        expect(curlCommand({ url: "https://x.dev" })).toBe("curl \\\n  'https://x.dev'");
    });
    it("sends HEAD without waiting for a body", () => {
        expect(curlCommand({ url: "https://x.dev", method: "HEAD" })).toBe("curl \\\n  --head \\\n  'https://x.dev'");
        expect(() => curlCommand({ url: "https://x.dev", method: "HEAD", body: "x" })).toThrow(/no body/);
        expect(fetchSnippet({ url: "https://x.dev", method: "HEAD" })).toContain("response.status");
    });
    it("escapes HTTPie header values that start with a separator", () => {
        expect(httpieCommand({ url: "https://x.dev", headers: "X-A: =1\nX-B:" })).toBe("http GET 'https://x.dev' 'X-A:\\=1' 'X-B;'");
    });
    it("adds the same content type for every client", () => {
        const form = { url: "https://x.dev", method: "POST", body: "a=1&b=2" };
        for (const make of [curlCommand, httpieCommand, axiosSnippet, fetchSnippet]) {
            expect(make(form)).toContain("application/x-www-form-urlencoded");
            expect(make({ ...form, body: "hi there" })).toContain("text/plain");
        }
    });
    it("keeps numbers JavaScript cannot hold as text", () => {
        expect(axiosSnippet({ url: "https://x.dev", method: "POST", body: '{"id":12345678901234567890}' })).toContain('data: "{\\"id\\":12345678901234567890}"');
    });
    it("joins repeated headers in object literals", () => {
        expect(fetchSnippet({ url: "https://x.dev", headers: "Accept: a/b\naccept: c/d" })).toContain("'Accept': 'a/b, c/d'");
    });
    it("rejects bad input", () => {
        expect(() => curlCommand({ url: "" })).toThrow(/Enter a URL/);
        expect(() => curlCommand({ url: "localhost:3000/a" })).toThrow(/not valid/);
        expect(() => fetchSnippet({ url: "https://x.dev", headers: "nope" })).toThrow(/Name: value/);
        expect(() => fetchSnippet({ url: "https://x.dev", body: "x" })).toThrow(/body with GET/);
    });
});

describe("cURL parsing", () => {
    it("reads joined short options", () => {
        expect(parseCurl(`curl -sXPUT a.io -H'X: y' -d'{"a":1}'`)).toMatchObject({ method: "PUT", url: "http://a.io", body: '{"a":1}', headers: [["X", "y"], ["Content-Type", "application/x-www-form-urlencoded"]] });
    });
    it("does not take the value of an option for the URL", () => {
        expect(parseCurl("curl --cacert x.pem -o out https://a.io/x | jq -e .")).toMatchObject({ url: "https://a.io/x", headers: [] });
    });
    it("follows bash quoting", () => {
        expect(parseCurl(String.raw`curl a.io --data-raw $'it\'s \u0021'`).body).toBe("it's !");
        expect(parseCurl(String.raw`curl a.io -d "{\"a\":\"l\n\"}"`).body).toBe('{"a":"l\\n"}');
        expect(parseCurl("curl a.io -d 'a\\\nb'").body).toBe("a\\\nb");
    });
    it("reads commands copied for Windows cmd", () => {
        expect(parseCurl('curl ^"https://a.io/?a=1^&b=2^" ^\n -H ^"x: y^" --data-raw ^"^{^\\^"a^\\^":1^}^"')).toMatchObject({ url: "https://a.io/?a=1&b=2", body: '{"a":1}' });
    });
    it("says when a body comes from a file", () => {
        expect(() => parseCurl("curl -d @body.json a.io")).toThrow(/from a file/);
    });
});

describe("cURL conversion", () => {
    const json = (body: string) => `curl https://a.io -H 'content-type: application/json' -d '${body}'`;
    it("does not change words inside Python strings", () => {
        const code = curlToCode({ curl: json('{"a":"true or null","b":true,"c":null}'), target: "python" });
        expect(code).toContain('"a": "true or null"');
        expect(code).toContain('"b": True');
        expect(code).toContain('"c": None');
    });
    it("stops PHP from reading $name as a variable", () => {
        expect(curlToCode({ curl: json('{"p":"$price"}'), target: "php" })).toContain(`CURLOPT_POSTFIELDS, '{"p":"$price"}'`);
    });
    it("sends a broken JSON body as it is, not encoded twice", () => {
        expect(curlToCode({ curl: json("{bad"), target: "fetch" })).toContain('body: "{bad"');
        expect(curlToCode({ curl: json("{bad"), target: "python" })).toContain("data=data");
    });
});
