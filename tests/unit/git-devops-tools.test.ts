import { describe, expect, it } from "vitest";
import { chmod, gitBranchName, parseSemver } from "@/lib/dev-codecs";
import { conventionalCommit, dockerRunToCompose, explainCron, readme, satisfiesRange, semverCalc } from "@/lib/dev-helpers";
import { generateGitignore } from "@/lib/gitignore";

const row = (rows: { label: string; value: string }[], label: string) => rows.find((r) => r.label === label)?.value;

describe("cron", () => {
    // Friday 3 January 2025, 10:00
    const now = new Date(2025, 0, 3, 10, 0);
    const summary = (expr: string) => explainCron(expr, now).split("\n")[0];
    const runs = (expr: string, from = now) => explainCron(expr, from).split("\n").slice(3).map((l) => l.trim());

    it("names months by their 1-based number", () => {
        expect(summary("0 0 1 1 *")).toBe("At 00:00 on day 1 of the month in January.");
        expect(summary("0 0 1 12 *")).toContain("in December");
        expect(summary("0 0 1 jan-mar *")).toContain("in January to March");
    });

    it("treats 7 as Sunday, also at the end of a range", () => {
        expect(runs("0 0 * * 5-7").slice(0, 3)).toEqual(["Sat, Jan 4, 2025, 12:00 AM", "Sun, Jan 5, 2025, 12:00 AM", "Fri, Jan 10, 2025, 12:00 AM"]);
        expect(summary("0 0 * * 5-7")).toContain("Friday to Sunday");
        expect(runs("0 0 * * 7")[0]).toContain("Sun, Jan 5");
        expect(runs("0 0 * * fri-sun")[1]).toContain("Sun, Jan 5");
    });

    it("runs when either day field matches, unless one starts with *", () => {
        expect(runs("0 0 13 * 1").slice(0, 3)).toEqual(["Mon, Jan 6, 2025, 12:00 AM", "Mon, Jan 13, 2025, 12:00 AM", "Mon, Jan 20, 2025, 12:00 AM"]);
        expect(summary("0 0 13 * 1")).toContain("on day 13 of the month or on Monday");
        // odd dates that are also Mondays: 13 Jan, 27 Jan, 3 Feb
        expect(runs("0 0 */2 * 1").slice(0, 3)).toEqual(["Mon, Jan 13, 2025, 12:00 AM", "Mon, Jan 27, 2025, 12:00 AM", "Mon, Feb 3, 2025, 12:00 AM"]);
    });

    it("expands steps, stepped ranges and lists", () => {
        expect(runs("5/20 10 * * *").slice(0, 4)).toEqual(["Fri, Jan 3, 2025, 10:05 AM", "Fri, Jan 3, 2025, 10:25 AM", "Fri, Jan 3, 2025, 10:45 AM", "Sat, Jan 4, 2025, 10:05 AM"]);
        expect(runs("0 9-17/4 * * *").slice(0, 3)).toEqual(["Fri, Jan 3, 2025, 01:00 PM", "Fri, Jan 3, 2025, 05:00 PM", "Sat, Jan 4, 2025, 09:00 AM"]);
        expect(summary("*/15 9-17 * * 1-5")).toBe("Every 15 minutes, hour 9 to 17 on Monday to Friday.");
        expect(summary("0 9-17/4 * * *")).toBe("Minute 0, hour 9 to 17 every 4 hours.");
        expect(summary("*/1 * * * *")).toBe("Every minute, every hour.");
    });

    it("finds rare dates and says when a date never comes", () => {
        expect(runs("0 0 29 2 *")[0]).toBe("Tue, Feb 29, 2028, 12:00 AM");
        expect(explainCron("0 0 31 2 *", now)).toContain("never");
    });

    it("rejects malformed fields", () => {
        for (const bad of ["1,,2 * * * *", "*/0 * * * *", "10-5 * * * *", "1-2-3 * * * *", "1/2/3 * * * *", "* 24 * * *", "* * 0 * *", "* * * 13 *", "* * * * 8", "99 * * * * *", "hello"]) {
            expect(() => explainCron(bad, now), bad).toThrow();
        }
        expect(() => explainCron("@reboot", now)).toThrow(/start/);
        expect(explainCron("", now)).toBe("");
        expect(runs("@daily")[0]).toBe("Sat, Jan 4, 2025, 12:00 AM");
    });
});

describe("semver", () => {
    it("orders versions as in semver.org section 11", () => {
        const order = ["1.0.0-alpha", "1.0.0-alpha.1", "1.0.0-alpha.beta", "1.0.0-beta", "1.0.0-beta.2", "1.0.0-beta.11", "1.0.0-rc.1", "1.0.0", "2.0.0", "2.1.0", "2.1.1"];
        const sorted = semverCalc([...order].reverse().join("\n"), {}).split("\n").slice(1).map((l) => l.trim());
        expect(sorted).toEqual(order);
        expect(semverCalc("1.0.0+a\n1.0.0+b", {})).toContain("1.0.0+a = 1.0.0+b");
    });

    it.each<[string, string, boolean]>([
        ["1.2.5", ">1.2", false],
        ["1.3.0", ">1.2", true],
        ["1.2.5", "<=1.2", true],
        ["1.3.0", "<=1.2", false],
        ["1.9.0", ">1", false],
        ["1.9.0", "<=1", true],
        ["2.3.9", "1.2.3 - 2.3", true],
        ["2.4.0", "1.2.3 - 2.3", false],
        ["2.0.0-alpha", "^1.2.3-beta", false],
        ["1.3.0-beta", "^1.2.3-alpha", false],
        ["1.2.3-beta.4", "^1.2.3-beta.2", true],
        ["1.5.0-beta", "1.0.0 - 2.0.0", false],
        ["0.0.3", "^0.0.3", true],
        ["0.0.4", "^0.0.3", false],
        ["0.0.9", "^0.0", true],
        ["0.1.0", "^0.0", false],
        ["0.9.0", "^0", true],
        ["1.2.3", "*", true],
        ["1.2.3", "1.2.3+build", true],
        ["1.4.0", "1.x.x", true],
    ])("%s in %s is %s", (version, range, expected) => {
        expect(satisfiesRange(version, range)).toBe(expected);
    });

    it("rejects bad input", () => {
        expect(() => semverCalc("abc", {})).toThrow(/not a version/);
        expect(() => semverCalc("1.0.0", { range: "12x" })).toThrow(/range/);
        expect(semverCalc("", {})).toBe("");
        for (const bad of ["01.2.3", "1.2", "1.2.3-01", "1.2.3-", "1.2.3+"]) expect(() => parseSemver(bad), bad).toThrow();
    });

    it("releases a pre-release instead of skipping it", () => {
        const next = (v: string) => ["Next patch", "Next minor", "Next major"].map((l) => row(parseSemver(v), l));
        expect(next("1.2.3")).toEqual(["1.2.4", "1.3.0", "2.0.0"]);
        expect(next("2.0.0-beta.1")).toEqual(["2.0.0", "2.0.0", "2.0.0"]);
        expect(next("1.2.0-rc.1")).toEqual(["1.2.0", "1.2.0", "2.0.0"]);
        expect(next("1.2.3-rc.1")).toEqual(["1.2.3", "1.3.0", "2.0.0"]);
    });
});

describe("chmod", () => {
    it.each([
        ["4755", "rwsr-xr-x"],
        ["2755", "rwxr-sr-x"],
        ["1777", "rwxrwxrwt"],
        ["7000", "--S--S--T"],
        ["0644", "rw-r--r--"],
        ["000", "---------"],
    ])("%s is %s", (octal, symbolic) => {
        expect(row(chmod(octal), "Symbolic")).toBe(symbolic);
        expect(parseInt(row(chmod(symbolic), "Octal")!, 8)).toBe(parseInt(octal, 8));
    });

    it("rejects special bits in the wrong place", () => {
        for (const bad of ["rwxr-xr-s", "rwxr-xr-S", "rwtr-xr-x", "rwTr-xr-x", "wrxr-xr-x", "888", "77"]) expect(() => chmod(bad), bad).toThrow();
        expect(row(chmod("drwxr-xr-x"), "Octal")).toBe("755");
        expect(chmod("")).toEqual([]);
    });
});

describe("docker run to compose", () => {
    it("does not mistake a flag value for the image", () => {
        const yaml = dockerRunToCompose("docker run --gpus all -it ollama/ollama:latest serve");
        expect(yaml).toContain("image: ollama/ollama:latest");
        expect(yaml).toContain('command: ["serve"]');
        expect(yaml).toContain("# Not converted: --gpus all");
    });

    it("maps built-in networks, named volumes, mounts and attached short flags", () => {
        const yaml = dockerRunToCompose("docker run --network host -p8080:80 -v data:/var/lib/data -v $(pwd)/src:/src --mount type=bind,source=/a,target=/b,readonly --interactive nginx@sha256:abc");
        expect(yaml).toContain("network_mode: host");
        expect(yaml).not.toContain("networks:");
        expect(yaml).toContain("- 8080:80\n");
        // YAML 1.1 reads 2222:22 as a base-60 number unless it is quoted.
        expect(dockerRunToCompose("docker run -p 2222:22 sshd")).toContain('- "2222:22"');
        expect(yaml).toContain("- ./src:/src");
        expect(yaml).toContain("      - type: bind\n        source: /a\n        target: /b\n        read_only: true");
        expect(yaml).toMatch(/\nvolumes:\n {2}data:/);
        expect(yaml).toContain("stdin_open: true");
        expect(yaml).toMatch(/^services:\n {2}nginx:\n/);
        expect(dockerRunToCompose("docker run --network app nginx")).toContain("networks:\n  app:\n    external: true");
    });

    it("reports unusable commands", () => {
        expect(dockerRunToCompose("")).toBe("");
        expect(() => dockerRunToCompose("docker ps")).toThrow(/docker run/);
        expect(() => dockerRunToCompose("docker run -d")).toThrow(/image/);
        expect(() => dockerRunToCompose("docker run 'nginx")).toThrow(/quote/);
    });
});

describe("generators", () => {
    it("keeps ! exceptions after the rules they reverse when sorting", () => {
        for (const includeComments of [true, false]) {
            const lines = generateGitignore({ templates: [], customPatterns: "logs/*\n!logs/keep.txt\n*.tmp", sortPatterns: true, includeComments }).content.split("\n");
            expect(lines.indexOf("!logs/keep.txt")).toBeGreaterThan(lines.indexOf("logs/*"));
        }
        expect(() => generateGitignore({ templates: [], customPatterns: "" })).toThrow();
    });

    it("validates the README repository", () => {
        expect(readme({ name: "x", repo: "https://github.com/me/demo.git" })).toContain("git clone https://github.com/me/demo.git\ncd demo");
        expect(() => readme({ name: "x", repo: "demo" })).toThrow(/owner\/name/);
        expect(() => readme({ name: "" })).toThrow(/project name/);
    });

    it("builds branch names within the limit", () => {
        expect(gitBranchName("Fix: Login page (500) — crème", { type: "fix", ticket: "WU-12" })).toBe("fix/WU-12-fix-login-page-500-creme");
        expect(gitBranchName("one two three", { type: "feature", max: "16" })).toBe("feature/one-two");
        expect(gitBranchName("", {})).toBe("");
        expect(() => gitBranchName("!!!", {})).toThrow();
        expect(() => gitBranchName("a", { max: "abc" })).toThrow(/length/);
    });

    it("rejects empty commit descriptions", () => {
        expect(() => conventionalCommit({ type: "feat", description: " " })).toThrow(/description/);
        expect(conventionalCommit({ type: "feat", description: "add x", issues: "1, #2" })).toBe("feat: add x\n\nCloses #1, #2");
    });
});
