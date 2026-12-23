import { describe, expect, it } from "vitest";
import { buildQueryString, cleanTrackingLinks, parseQueryString, removeUtm } from "@/lib/dev-codecs";
import { redirectRules, utmLink } from "@/lib/dev-helpers";
import { githubUrlParser } from "@/lib/tools/developer";

describe("link cleaning", () => {
    it("removes only the tracking parameters and keeps the rest byte for byte", () => {
        expect(removeUtm("https://e.com/?q=a%20b&utm_source=x&tag=1&tag=2")).toBe("https://e.com/?q=a%20b&tag=1&tag=2");
        expect(removeUtm("https://e.com/p?utm_source=x&UTM_Medium=y")).toBe("https://e.com/p");
        expect(removeUtm("https://e.com/?%75tm_source=x&a=1")).toBe("https://e.com/?a=1");
        expect(cleanTrackingLinks("https://e.com?gclid=1#top")).toBe("https://e.com#top");
        expect(cleanTrackingLinks("https://e.com/?a=1&amp;gclid=2&amp;b=3")).toBe("https://e.com/?a=1&amp;b=3");
    });

    it("does not touch hash routes, plain links or surrounding text", () => {
        expect(cleanTrackingLinks("https://e.com/#/item?id=5")).toBe("https://e.com/#/item?id=5");
        expect(removeUtm("https://e.com/#/item?id=5&utm_source=x")).toBe("https://e.com/#/item?id=5");
        expect(removeUtm("https://e.com/#utm_source=x&a=1")).toBe("https://e.com/#a=1");
        expect(removeUtm("See (https://e.com/?utm_source=x), then go.")).toBe("See (https://e.com/), then go.");
        expect(removeUtm("https://e.com/?gclid=1")).toBe("https://e.com/?gclid=1");
        expect(removeUtm("")).toBe("");
        expect(removeUtm("not a link")).toBe("not a link");
    });
});

describe("query strings", () => {
    const parse = (text: string) => JSON.parse(parseQueryString(text));

    it("groups repeated keys and decodes values", () => {
        expect(parse("?a=1&a=2&a=3&b=x+y&c=%26%3D&d")).toEqual({ a: ["1", "2", "3"], b: "x y", c: "&=", d: "" });
        expect(parse("a%5B%5D=1&a%5B%5D=2")).toEqual({ "a[]": ["1", "2"] });
        expect(parseQueryString(" ")).toBe("");
    });

    it("keeps keys that match built-in object names", () => {
        expect(parse("constructor=1&toString=2")).toEqual({ constructor: "1", toString: "2" });
        expect(parseQueryString("__proto__=1")).toContain('"__proto__": "1"');
    });

    it("accepts links without a scheme and ignores the fragment", () => {
        expect(parse("example.com/search?q=1&r=2")).toEqual({ q: "1", r: "2" });
        expect(parse("/search?q=1#top")).toEqual({ q: "1" });
        expect(parse("next=/a?b=1")).toEqual({ next: "/a?b=1" });
        expect(parse("#access_token=abc")).toEqual({ access_token: "abc" });
    });

    it("builds query strings", () => {
        expect(buildQueryString("q=a b\ntag=1\ntag=2", {})).toBe("q=a+b&tag=1&tag=2");
        expect(buildQueryString("q=a b+c", { spaces: "percent" })).toBe("q=a%20b%2Bc");
        expect(buildQueryString('{"a":[1,2],"b":null,"c":{"d":1}}', {})).toBe("a=1&a=2&b=&c=%7B%22d%22%3A1%7D");
        expect(buildQueryString("a=1", { base: "https://e.com/p#top" })).toBe("https://e.com/p?a=1#top");
        expect(buildQueryString("a=1", { base: "https://e.com/p?" })).toBe("https://e.com/p?a=1");
        expect(buildQueryString("a=1", { base: "https://e.com/p?x=1" })).toBe("https://e.com/p?x=1&a=1");
        expect(() => buildQueryString("{bad", {})).toThrow(/not valid/);
        expect(() => buildQueryString("[1,2]", {})).toThrow(/JSON object/);
    });
});

describe("UTM links and redirects", () => {
    it("only tags web addresses", () => {
        const fields = { source: "a", medium: "b", campaign: "c" };
        expect(utmLink({ ...fields, url: "https://e.com/?utm_source=old#x" })).toBe("https://e.com/?utm_source=a&utm_medium=b&utm_campaign=c#x");
        expect(() => utmLink({ ...fields, url: "localhost:3000/p" })).toThrow(/https/);
        expect(() => utmLink({ ...fields, url: "" })).toThrow(/https/);
    });

    it("keeps the chosen status in vercel.json and Next.js output", () => {
        const vercel = (code: string) => JSON.parse(redirectRules("/a /b", { format: "vercel", code })).redirects[0];
        expect(vercel("301")).toEqual({ source: "/a", destination: "/b", statusCode: 301 });
        expect(vercel("302")).toEqual({ source: "/a", destination: "/b", statusCode: 302 });
        expect(vercel("307")).toEqual({ source: "/a", destination: "/b", permanent: false });
        expect(vercel("308")).toEqual({ source: "/a", destination: "/b", permanent: true });
        expect(redirectRules("/a /b", { format: "next", code: "302" })).toContain('"statusCode": 302');
    });

    it("writes Cloudflare bulk redirects as CSV with a full source URL", () => {
        expect(redirectRules("https://e.com/a https://e.com/b", { format: "cloudflare", code: "301" })).toBe("https://e.com/a,https://e.com/b,301");
        expect(() => redirectRules("/a /b", { format: "cloudflare" })).toThrow(/Line 1.*full/);
    });

    it("rejects sources a server rule can never match and reports the real line", () => {
        expect(() => redirectRules("https://e.com/a /b", { format: "nginx" })).toThrow(/Line 1.*starts with \//);
        expect(() => redirectRules("# note\n\n/only", {})).toThrow(/Line 3/);
        expect(redirectRules("", {})).toBe("");
    });
});

describe("GitHub links", () => {
    it("drops .git, reads SSH remotes and keeps slashes in tag names", async () => {
        expect(await githubUrlParser("https://github.com/vercel/next.js.git")).toContain("repo: next.js\n");
        const ssh = await githubUrlParser("git@github.com:vercel/next.js.git");
        expect(ssh).toContain("owner: vercel\nrepo: next.js\n");
        expect(await githubUrlParser("https://github.com/o/r/releases/tag/pkg/v1.0")).toContain("tag: pkg/v1.0");
        await expect(githubUrlParser("https://gitlab.com/o/r")).rejects.toThrow(/Github URL/);
        await expect(githubUrlParser("")).rejects.toThrow();
    });
});
