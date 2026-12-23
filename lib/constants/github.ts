export const GITHUB_REPO = "nishanth-kj/Web-Utils";
export const GITHUB_REPO_URL = `https://github.com/${GITHUB_REPO}`;
export const GITHUB_STAR_URL = `${GITHUB_REPO_URL}/stargazers`;
export const GITHUB_DISCUSSIONS_URL = `${GITHUB_REPO_URL}/discussions`;
export const GITHUB_SPONSORS_URL = "https://github.com/sponsors/nishanth-kj";

/** GitHub's new issue page with the request filled in. Nothing is posted until the person submits it there. */
export function toolRequestUrl(name: string, details: string): string {
    const body = `### Tool\n\n${name.trim()}\n\n### What it should do\n\n${details.trim() || "_Not described._"}\n`;
    const query = new URLSearchParams({ title: `[Tool request]: ${name.trim()}`, body, labels: "new-tool" });
    return `${GITHUB_REPO_URL}/issues/new?${query}`;
}
