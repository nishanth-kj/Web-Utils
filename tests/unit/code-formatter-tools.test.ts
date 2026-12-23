import { describe, expect, it } from "vitest";
import { minifyJavascript, typescriptToJavascript } from "@/lib/code-tools";
import { jsonToTypescript, minifyCss, minifyHtml, minifySql } from "@/lib/dev-codecs";
import { cssSpecificity, formatCss, formatSql, htmlTable } from "@/lib/dev-helpers";
import { formatGraphql, summarizeGraphql } from "@/lib/graphql-formatter";
import { validateHtml } from "@/lib/html-validator";
import { htmlFormatter, htmlToJsx } from "@/lib/tools/developer";

describe("minifyCss", () => {
    it("removes a comment that contains an apostrophe", () => {
        expect(minifyCss("/* don't */ a { color: red; } /* it's */")).toBe("a{color:red}");
    });
    it("leaves strings, urls and escaped selectors alone", () => {
        expect(minifyCss(`a { content: "a  /* x */ \\" b"; background: url( img/a-0.5  b.png ) }`)).toBe(`a{content:"a  /* x */ \\" b";background:url( img/a-0.5  b.png )}`);
        expect(minifyCss(`q::before { content: '\\'';  color: red }`)).toBe(`q::before{content:'\\'';color:red}`);
        expect(minifyCss(".md\\:flex { margin: 0 }")).toBe(".md\\:flex{margin:0}");
    });
    it("keeps units on zero where they matter", () => {
        expect(minifyCss("a { margin: 0px 0.5em; width: calc(0px + 1em); --gap: 0px; }")).toBe("a{margin:0 .5em;width:calc(0px + 1em);--gap:0px}");
    });
    it("keeps values apart when only a comment separates them", () => {
        expect(minifyCss("a{margin:1px/**/2px}")).toBe("a{margin:1px 2px}");
    });
    it("tells a descendant pseudo-class from a declaration", () => {
        expect(minifyCss("a :hover { color :red }")).toBe("a :hover{color:red}");
    });
    it("returns nothing for empty input", () => expect(minifyCss("")).toBe(""));
});

describe("minifySql", () => {
    it("ignores quotes inside comments", () => {
        expect(minifySql("-- don't\nSELECT 1 /* it's */ FROM t")).toBe("SELECT 1 FROM t");
    });
    it("keeps strings, dollar quotes and optimizer hints", () => {
        expect(minifySql("SELECT 'it''s  -- x' , $$ a  b $$")).toBe("SELECT 'it''s  -- x',$$ a  b $$");
        expect(minifySql("SELECT 'it\\'s   ok' , 2")).toBe("SELECT 'it\\'s   ok',2");
        expect(minifySql("SELECT /*+ INDEX(t) */ a FROM t")).toBe("SELECT /*+ INDEX(t) */ a FROM t");
    });
    it("does not join words around a comment", () => {
        expect(minifySql("SELECT/* x */a FROM t")).toBe("SELECT a FROM t");
    });
    it("never lets a # comment swallow the next line", () => {
        expect(minifySql("SELECT 1 # note\nFROM t")).toMatch(/# note\n\s*FROM t$/);
    });
    it("reports an open quote", () => expect(() => minifySql("SELECT 'a")).toThrow(/not closed/));
});

describe("minifyHtml", () => {
    it("keeps the space between inline tags", () => {
        expect(minifyHtml("<p>\n  Hi <b>a</b>\n <i>b</i>\n</p>\n<p>c</p>", {})).toBe("<p>Hi <b>a</b> <i>b</i></p><p>c</p>");
    });
    it("keeps attribute values, pre, script and conditional comments", () => {
        expect(minifyHtml('<a title="a   >  b">x</a>', {})).toBe('<a title="a   >  b">x</a>');
        expect(minifyHtml("<div> <pre>\n a  b</pre> <script>\nif (a < b) {}\n</script></div>", {})).toBe("<div><pre>\n a  b</pre><script>\nif (a < b) {}\n</script></div>");
        expect(minifyHtml("<!--[if IE]><p>x</p><![endif]--><!-- c -->", {})).toBe("<!--[if IE]><p>x</p><![endif]-->");
    });
    it("does not move a slash into an unquoted value", () => {
        expect(minifyHtml("<img src=a.png />", {})).toBe("<img src=a.png />");
    });
});

describe("minifyJavascript", () => {
    it("keeps strings, templates and regular expressions and returns only code", async () => {
        const code = "const a = `x  ${ b }  // no`; const r = /\\/\\* '\"/g; // c\nconst s = 'it\\'s  /* */';";
        expect(await minifyJavascript({ code })).toBe("const a=`x  ${b}  // no`;const r=/\\/\\* '\"/g;const s=\"it's  /* */\";");
    });
});

describe("typescriptToJavascript", () => {
    it("reads JSX when asked", async () => {
        expect(await typescriptToJavascript({ code: "const A = (p: P) => <b>{p.x}</b>;", jsx: "yes" })).toBe("const A = (p) => <b>{p.x}</b>;\n");
    });
});

describe("formatCss", () => {
    it("copes with punctuation in comments, urls and strings", () => {
        expect(formatCss(`/* don't; { */a{background:url(data:image/png;base64,AA==);content:"a,  b;{"}`, { indent: "2" })).toBe(
            `/* don't; { */\na {\n  background: url(data:image/png;base64,AA==);\n  content: "a,  b;{";\n}`,
        );
    });
    it("splits selector lists but not the arguments of :is()", () => {
        expect(formatCss("a>b,c:is(d,e){color:red;/* why */}", { indent: "2" })).toBe("a > b,\nc:is(d,e) {\n  color: red; /* why */\n}");
    });
    it("reports unbalanced braces", () => {
        expect(() => formatCss("a{b:c}}", {})).toThrow(/without a matching/);
        expect(() => formatCss("a{b:c", {})).toThrow(/unclosed \{/);
    });
});

describe("formatSql", () => {
    it("keeps code after a line comment outside the comment", () => {
        expect(formatSql("select a -- don't\nfrom t", {})).toBe("SELECT\n    a -- don't\nFROM\n    t");
        expect(formatSql("-- x, y and z\nselect 1", {})).toBe("-- x, y and z\nSELECT\n    1");
    });
    it("keeps function arguments and BETWEEN on one line", () => {
        expect(formatSql("select coalesce(a, b) from t where x between 1 and 2", { indent: "2" })).toBe("SELECT\n  COALESCE(a, b)\nFROM\n  t\nWHERE\n  x BETWEEN 1 AND 2");
    });
    it("indents subqueries", () => {
        expect(formatSql("select * from (select 1) x", { indent: "2" })).toBe("SELECT\n  *\nFROM\n  (\n    SELECT\n      1\n  ) x");
    });
    it("does not break inside ON DELETE SET NULL or recase t.key", () => {
        expect(formatSql("create table t (id int references u(id) on delete set null)", { indent: "2" })).toBe("CREATE TABLE t (\n  id int REFERENCES u(id) ON DELETE SET NULL\n)");
        expect(formatSql("select t.key from t", { indent: "2" })).toContain("t.key");
    });
});

describe("cssSpecificity", () => {
    it("counts a pseudo-element once, as an element", () => {
        expect(cssSpecificity("p::before")).toBe("(0, 0, 2)  p::before");
        expect(cssSpecificity("p:before")).toBe("(0, 0, 2)  p:before");
    });
    it("handles nested functions, nth-child of and escaped names", () => {
        expect(cssSpecificity(":is(a, :not(.b, #c)) d")).toBe("(1, 0, 1)  :is(a, :not(.b, #c)) d");
        expect(cssSpecificity("li:nth-child(2n of .x)")).toBe("(0, 2, 1)  li:nth-child(2n of .x)");
        expect(cssSpecificity(".md\\:flex")).toBe("(0, 1, 0)  .md\\:flex");
        expect(cssSpecificity(':where(#a :is(b)) [t="x,y"]')).toBe('(0, 1, 0)  :where(#a :is(b)) [t="x,y"]');
    });
    it("reads selectors out of a stylesheet", () => {
        expect(cssSpecificity("@media print{.a,#b{color:red}} @keyframes z{from{top:0}}")).toBe("(1, 0, 0)  #b\n(0, 1, 0)  .a");
    });
});

describe("htmlTable", () => {
    it("keeps an empty first cell and fills short rows", () => {
        const table = htmlTable("\ta\tb\nx\t1", {});
        expect(table).toContain('<th scope="col"></th><th scope="col">a</th><th scope="col">b</th>');
        expect(table).toContain("<td>x</td><td>1</td><td></td>");
    });
});

describe("jsonToTypescript", () => {
    it("merges every item of a list", () => {
        expect(jsonToTypescript('[{"id":1,"n":null},{"id":"b","n":3,"x":true}]', {})).toBe(
            "export interface RootItem {\n    id: number | string;\n    n: number | null;\n    x?: boolean;\n}\n\nexport type Root = RootItem[];",
        );
    });
    it("reports bad JSON and accepts empty input", () => {
        expect(() => jsonToTypescript("{a", {})).toThrow(/Invalid JSON/);
        expect(jsonToTypescript(" ", {})).toBe("");
    });
});

describe("htmlFormatter", () => {
    it("keeps the space between inline tags and lines", () => {
        expect(htmlFormatter("<p>Hello\n <b>a</b> <i>b</i></p>")).toBe("<p>Hello <b>a</b> <i>b</i></p>");
    });
    it("keeps text and inline tags together next to a block", () => {
        expect(htmlFormatter("<div>Hel<b>lo</b><p>a < b > c</p></div>")).toBe("<div>\n  Hel<b>lo</b>\n  <p>a < b > c</p>\n</div>");
    });
});

describe("htmlToJsx output parses", () => {
    it("wraps several roots and escapes angle brackets", () => {
        expect(htmlToJsx("<p>a > b</p><p>1 < 2</p>")).toBe("<>\n<p>a {'>'} b</p><p>1 {'<'} 2</p>\n</>");
    });
    it("puts style and script text in a template literal", () => {
        expect(htmlToJsx("<style>a { b: c }</style>")).toBe("<style>{`a { b: c }`}</style>");
        expect(htmlToJsx("<script>if (a<b) { x(`y`) }</script>")).toBe("<script>{`if (a<b) { x(\\`y\\`) }`}</script>");
    });
    it("handles empty booleans, upper-case tags, entities in style and data urls", () => {
        expect(htmlToJsx('<INPUT disabled="">')).toBe("<input disabled />");
        expect(htmlToJsx(`<b style="font-family: &quot;A&quot;; background: url(data:image/png;base64,AA)">x</b>`)).toBe(
            `<b style={{ fontFamily: "\\"A\\"", background: "url(data:image/png;base64,AA)" }}>x</b>`,
        );
    });
});

describe("validateHtml", () => {
    const page = (body: string) => `<!DOCTYPE html><html><head></head><body>${body}</body></html>`;
    it("ignores tags inside scripts and quoted attributes", () => {
        expect(validateHtml(page('<script>if (a<b) { x = "</div>"; }</script><a title="x>y<z">k</a>'))).toBe("HTML is valid.");
    });
    it("does not blame outer tags for one missing close", () => {
        const report = validateHtml(page("<div><span>x</div>"));
        expect(report.split("\n")).toHaveLength(2);
        expect(report).toContain("Unclosed tag <span>");
    });
    it("reports a tag that never ends", () => {
        expect(validateHtml(page('<img src="a>'))).toContain('Tag <img> has no closing ">"');
    });
});

describe("GraphQL minify and counts", () => {
    it("does not merge an empty string into a block string", async () => {
        expect((await formatGraphql('{a(x:["", "b"])}', { mode: "minify" })).output).toBe('{a(x:["" "b"])}');
    });
    it("does not count $input as a definition", () => {
        expect(summarizeGraphql("mutation A($input: X){a}")).toEqual({ operations: 1, definitions: 0 });
    });
});
