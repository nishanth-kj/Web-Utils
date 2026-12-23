import { describe, expect, it } from "vitest";
import * as C from "@/lib/dev-codecs";
import * as H from "@/lib/dev-helpers";
import { encodeHtmlEntities } from "@/lib/html-entities";
import { decodeHtmlEntities } from "@/lib/text-tools";

const bytes = (hex: string) => Uint8Array.from(hex.match(/../g) ?? [], (h) => parseInt(h, 16));

describe("Base64 and Base32 (RFC 4648 section 10)", () => {
    const vectors = [
        ["", "", ""],
        ["f", "Zg==", "MY======"],
        ["fo", "Zm8=", "MZXQ===="],
        ["foo", "Zm9v", "MZXW6==="],
        ["foob", "Zm9vYg==", "MZXW6YQ="],
        ["fooba", "Zm9vYmE=", "MZXW6YTB"],
        ["foobar", "Zm9vYmFy", "MZXW6YTBOI======"],
    ];
    it.each(vectors)("round-trips %j", (text, b64, b32) => {
        expect(C.base64Codec(text, { mode: "encode" })).toBe(b64);
        expect(C.base64Codec(b64, { mode: "decode" })).toBe(text);
        expect(C.base64Decode(b64.replace(/=/g, ""))).toBe(text);
        expect(C.base32Codec(text, {})).toBe(b32);
        expect(C.base32Codec(b32, { mode: "decode" })).toBe(text);
        expect(C.base32Codec(b32.toLowerCase().replace(/=/g, ""), { mode: "decode" })).toBe(text);
    });

    it("writes and reads URL-safe Base64, wrapped lines and data URLs", () => {
        expect(C.base64Codec("??>>", {})).toBe("Pz8+Pg==");
        expect(C.base64Codec("??>>", { alphabet: "url" })).toBe("Pz8-Pg");
        expect(C.base64Decode("Pz8-Pg")).toBe("??>>");
        expect(C.base64Decode("Zm9v\r\nYmFy")).toBe("foobar");
        expect(C.base64Decode("data:text/plain;base64,Zm9v")).toBe("foo");
    });

    it("explains bad input", () => {
        expect(C.base64Decode("Zm9v==")).toBe("foo");
        for (const bad of ["==", "Zm9v!", "Zg==Zg=="]) expect(() => C.base64Decode(bad), bad).toThrow(/not valid Base64/);
        expect(() => C.base64Decode("Zm9vY")).toThrow(/incomplete/);
        expect(() => C.base64Decode("/////w==")).toThrow(/UTF-8/);
        expect(() => C.base32Codec("MZXW68", { mode: "decode" })).toThrow(/"8"/);
        expect(() => C.base32Codec("MY=MY", { mode: "decode" })).toThrow(/"="/);
        for (const short of ["M", "MZX", "MZXW6Y"]) expect(() => C.base32Codec(short, { mode: "decode" }), short).toThrow(/incomplete/);
    });
});

describe("Base58 and Ascii85", () => {
    // Bitcoin Core: src/test/data/base58_encode_decode.json
    it.each([
        ["", ""],
        ["61", "2g"],
        ["626262", "a3gV"],
        ["636363", "aPEr"],
        ["73696d706c792061206c6f6e6720737472696e67", "2cFupjhnEsSn59qHXstmK2ffpLv2"],
        ["00eb15231dfceb60925886b67d065299925915aeb172c06647", "1NS17iag9jJgTHD1VXjvLCEnZuQ3rJDE9L"],
        ["572e4794", "3EFU7m"],
        ["10c8511e", "Rt5zm"],
        ["00000000000000000000", "1111111111"],
    ])("Base58 %s", (hex, encoded) => {
        expect(C.base58Encode(bytes(hex))).toBe(encoded);
        expect(C.base58Decode(encoded)).toEqual(bytes(hex));
    });

    it("round-trips long text in Base58", () => {
        const text = "héllo wörld ".repeat(1000);
        expect(C.base58Base85Codec(C.base58Base85Codec(text, {}), { mode: "decode" })).toBe(text);
    });

    it("Ascii85", () => {
        const run = (text: string, mode: string) => C.base58Base85Codec(text, { encoding: "ascii85", mode });
        expect(run("Man sure.", "encode")).toBe("9jqo^F*2M7/c");
        expect(run("<~9jqo^F*2M7/c~>", "decode")).toBe("Man sure.");
        expect(C.ascii85Encode(new Uint8Array(4))).toBe("z");
        expect(() => run("9jqo^F", "decode")).toThrow(/stray/);
        expect(() => run("9jq~o", "decode")).toThrow(/"~"/);
        expect(() => C.base58Base85Codec("0OIl", { mode: "decode" })).toThrow(/"0"/);
    });
});

describe("byte views", () => {
    // RFC 3629 section 7: A<NOT IDENTICAL TO><ALPHA>.
    const text = "A\u2262\u0391.";
    it("lists UTF-8 bytes", () => {
        expect(C.textToHex(text, {})).toBe("41 e2 89 a2 ce 91 2e");
        expect(C.hexToText("41 E2 89 A2 CE 91 2E")).toBe(text);
        expect(C.textToBinary("Hi", {})).toBe("01001000 01101001");
        expect(C.textToOctal("Hi", { separator: "comma" })).toBe("110, 151");
        expect(C.textToAsciiCodes("Hi€", {})).toBe("72 105 8364");
    });

    it("prefixes every hex byte, with or without a separator", () => {
        expect(C.textToHex("Jo", { prefix: "0x", separator: "none" })).toBe("0x4a0x6f");
        expect(C.textToHex("Jo", { prefix: "0x", case: "upper" })).toBe("0x4A 0x6F");
        expect(C.textToHex("Jo", { prefix: "\\x", separator: "none", case: "upper" })).toBe("\\x4A\\x6F");
        expect(C.hexToText("0x4a0x6f")).toBe("Jo");
    });

    it("explains bad hex", () => {
        expect(C.hexToText("")).toBe("");
        expect(() => C.hexToText("4g")).toThrow(/0-9 and A-F/);
        expect(() => C.hexToText("486")).toThrow(/even number/);
        expect(() => C.hexToText("ff")).toThrow(/UTF-8/);
    });
});

describe("URL encoding", () => {
    it("encodes one value or a whole URL", () => {
        const url = "https://example.com/a b?q=é&x=1#top";
        expect(C.urlCodec(url, {})).toBe("https%3A%2F%2Fexample.com%2Fa%20b%3Fq%3D%C3%A9%26x%3D1%23top");
        expect(C.urlCodec(url, { scope: "url" })).toBe("https://example.com/a%20b?q=%C3%A9&x=1#top");
        expect(C.urlCodec("a%20b+c", { mode: "decode" })).toBe("a b+c");
        expect(C.urlDecode("a%20b+c", { plus: "true" })).toBe("a b c");
        expect(() => C.urlCodec("100%", { mode: "decode" })).toThrow(/percent escape/);
        expect(() => C.urlCodec("\ud83d", {})).toThrow(/surrogate/);
    });
});

describe("HTML entities", () => {
    it("keeps the letter case of named entities", () => {
        expect(decodeHtmlEntities("&Eacute;&eacute; &Ouml;&ouml; &Omega;&omega; &Dagger;&dagger; &rArr;&rarr;")).toBe("Éé Öö Ωω ‡† ⇒→");
        expect(decodeHtmlEntities("&AMP;&LT; &unknown; &constructor;")).toBe("&< &unknown; &constructor;");
    });

    it("decodes every entity the encoder writes", () => {
        const text = Array.from({ length: 0x2700 - 0x20 }, (_, i) => String.fromCharCode(i + 0x20)).join("").replace(/[\x80-\x9f]/g, "");
        expect(decodeHtmlEntities(encodeHtmlEntities(text).text)).toBe(text);
    });

    it("reads &#128; to &#159; as browsers do", () => {
        expect(decodeHtmlEntities("&#128;&#146;&#x96;&#159;")).toBe("€’–Ÿ");
        expect(decodeHtmlEntities("&#0;&#xD800;&#99999999;")).toBe("\ufffd\ufffd\ufffd");
    });
});

describe("Punycode (RFC 3492 section 7.1)", () => {
    it.each([
        ["他们为什么不说中文", "ihqwcrb4cv8a8dqg056pqjye"],
        ["3年b組金八先生", "3b-ww4c5e180e575a65lsy2b"],
        ["そのスピードで", "d9juau41awczczp"],
    ])("%s", (unicode, ascii) => {
        expect(C.punycodeEncode(unicode)).toBe(ascii);
        expect(C.punycodeDecode(ascii)).toBe(unicode);
    });

    it("converts only the host of a URL or email address, line by line", () => {
        expect(C.punycodeConvert("münchen.de\nxn--bcher-kva.example", { mode: "auto" })).toBe("xn--mnchen-3ya.de\nbücher.example");
        expect(C.punycodeConvert("https://MÜNCHEN.de:8080/straße?q=ü", {})).toBe("https://xn--mnchen-3ya.de:8080/straße?q=ü");
        expect(C.punycodeConvert("info@bücher.example", {})).toBe("info@xn--bcher-kva.example");
        expect(C.punycodeConvert("bu\u0308cher.example", {})).toBe("xn--bcher-kva.example");
        expect(C.punycodeConvert("example.com", {})).toBe("example.com");
        expect(() => C.punycodeConvert("bücher und mehr", {})).toThrow(/spaces/);
        expect(() => C.punycodeConvert("xn--a_b", { mode: "decode" })).toThrow(/Punycode/);
    });
});

describe("escapes", () => {
    it("unescapes what it escaped, in every format", () => {
        const text = 'say "hi"\n\tit\'s `50%` \\ ${x} <b>&amp;</b> é😀';
        for (const format of ["json", "javascript", "html", "sql", "url", "csv"]) {
            const escaped = C.escapeString(text, { format });
            expect(C.escapeString(escaped, { format, mode: "unescape" }), format).toBe(text);
        }
    });

    it("unescapes JSON with or without its outer quotes", () => {
        expect(C.escapeString('say \\"hi\\"', { mode: "unescape" })).toBe('say "hi"');
        expect(C.escapeString('"a\\nb"', { mode: "unescape" })).toBe("a\nb");
        expect(() => C.escapeString('a\\q', { mode: "unescape" })).toThrow(/valid JSON string/);
    });

    it("joins continued JavaScript lines", () => {
        expect(C.escapeString("a\\\nb\\x41\\u{1F600}", { format: "javascript", mode: "unescape" })).toBe("abA😀");
    });

    it("round-trips every Unicode escape style", () => {
        const text = "é\n😀 b7";
        for (const style of ["js", "es6", "python", "html", "css"]) {
            const escaped = C.unicodeEscape(text, { style, all: "true" });
            expect(C.unicodeEscape(escaped, { mode: "unescape", style }), style).toBe(text);
        }
        expect(C.unicodeEscape("😀", { style: "js" })).toBe("\\uD83D\\uDE00");
        expect(C.unicodeEscape("😀", { style: "python" })).toBe("\\U0001F600");
        expect(C.unicodeEscape("\\u005Cu0041 U+1F600 &#128512;", { mode: "unescape" })).toBe("\\u0041 😀 😀");
        expect(() => C.unicodeEscape("\\u{110000}", { mode: "unescape" })).toThrow(/U\+10FFFF/);
    });

    it("says when the character list is cut off", () => {
        expect(C.inspectCharacters("€")).toBe("€\tU+20AC\tdec 8364\tUTF-8 E2 82 AC\tUTF-16 20AC\t&#8364;\tCurrency symbol");
        expect(C.inspectCharacters("a".repeat(501))).toMatch(/1 more/);
    });
});

describe("regex tools", () => {
    it("extracts groups and names a missing one", () => {
        const opts = { pattern: "(?<user>\\w+)@(\\w+)", flags: "g" };
        expect(H.regexExtract("a@b c@d", { ...opts, group: "user" })).toBe("a\nc");
        expect(H.regexExtract("a@b c@d", { ...opts, group: "2", join: "comma" })).toBe("b, d");
        expect(() => H.regexExtract("a@b", { ...opts, group: "3" })).toThrow(/2 capture groups/);
        expect(() => H.regexExtract("a@b", { ...opts, group: "host" })).toThrow(/no group named "host"/);
    });

    it("tests and splits", () => {
        expect(H.regexTest("a1 b22", { pattern: "\\d+" })).toMatch(/^2 matches\n\n#1 at 1: "1"\n\n#2 at 4: "22"$/);
        expect(H.regexTest("", { pattern: "x" })).toBe("No matches.");
        expect(() => H.regexTest("a", { pattern: "(" })).toThrow(/Invalid pattern/);
        expect(H.regexSplit("a, b;;c", { pattern: "[,;]", flags: "ii", trim: "true", empty: "true" })).toBe("a\nb\nc");
        expect(H.slashNote("/\\d+/g")).toMatch(/slash/);
        expect(H.slashNote("\\d+")).toBeUndefined();
    });

    it("explains control escapes, and what a quantifier repeats", () => {
        const rows = H.explainRegex("abc+\\r\\0\\cJ[^]").split("\n").map((row) => row.replace(/\s+/g, " "));
        expect(rows).toEqual([
            'ab the literal text "ab"',
            'c the literal text "c"',
            "+ one or more of the previous item",
            "\\r a carriage return",
            "\\0 a null character",
            "\\cJ the control character Ctrl+J",
            "[^] any character, including line breaks",
        ]);
        expect(() => H.explainRegex("a(")).toThrow(/Invalid pattern/);
    });

    it("lists patterns that match their own examples", () => {
        const items = H.regexLibrary("").split("\n\n");
        expect(items.length).toBeGreaterThan(20);
        for (const item of items) {
            const [name, pattern, ...rest] = item.split("\n").map((line) => line.replace(/^ {2}/, ""));
            const example = rest.at(-1)!.replace(/^e\.g\. /, "");
            expect(new RegExp(pattern, rest.length > 1 ? "u" : "").test(example), name).toBe(true);
        }
    });

    it("rejects a long bad URL without freezing", () => {
        const pattern = H.regexLibrary("url (http").split("\n")[1].trim();
        const start = performance.now();
        expect(new RegExp(pattern).test(`https://${"a.".repeat(40)} `)).toBe(false);
        expect(performance.now() - start).toBeLessThan(500);
        expect(new RegExp(pattern).test("https://example.com:8080/x")).toBe(true);
    });
});
