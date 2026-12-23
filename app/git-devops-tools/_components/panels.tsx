"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "gitignore-generator": dynamic(() => import("./gitignore-generator").then((m) => m.GitignoreGeneratorPage), { loading }),
    "git-command-reference": dynamic(() => import("./git-command-reference").then((m) => m.GitCommandReferencePage), { loading }),
    "conventional-commit-builder": dynamic(() => import("./conventional-commit-builder").then((m) => m.ConventionalCommitBuilderPage), { loading }),
    "git-branch-name-generator": dynamic(() => import("./git-branch-name-generator").then((m) => m.GitBranchNameGeneratorPage), { loading }),
    "readme-generator": dynamic(() => import("./readme-generator").then((m) => m.ReadmeGeneratorPage), { loading }),
    "semver-calculator": dynamic(() => import("./semver-calculator").then((m) => m.SemverCalculatorPage), { loading }),
    "semver-parser": dynamic(() => import("./semver-parser").then((m) => m.SemverParserPage), { loading }),
    "cron-expression-helper": dynamic(() => import("./cron-expression-helper").then((m) => m.CronExpressionHelperPage), { loading }),
    "chmod-calculator": dynamic(() => import("./chmod-calculator").then((m) => m.ChmodCalculatorPage), { loading }),
    "docker-run-to-compose": dynamic(() => import("./docker-run-to-compose").then((m) => m.DockerRunToComposePage), { loading }),
};
