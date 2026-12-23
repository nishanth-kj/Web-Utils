import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/git-devops-tools",
    title: "Git & DevOps Tools",
    description: "Generate .gitignore files, commit messages, branch names and READMEs, and work with cron, chmod, SemVer and Docker Compose. Free and private in your browser.",
    keywords: [
        ".gitignore generator",
        "git commands",
        "conventional commits",
        "branch names",
        "readme generator",
        "semver calculator",
        "semver parser",
        "cron expressions",
        "chmod calculator",
        "docker run to compose"
    ],
    applicationCategory: "DeveloperApplication",
    featureList: [
        ".gitignore Generator",
        "Git Commands",
        "Conventional Commits",
        "Branch Names",
        "README Generator",
        "SemVer Calculator",
        "SemVer Parser",
        "Cron Expressions",
        "Runs entirely in your browser"
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
