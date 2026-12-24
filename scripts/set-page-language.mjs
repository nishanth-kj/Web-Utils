// Marks each translated page in the static export with its own language.
//
// One root layout renders every page, so Next.js writes <html lang="en"> into all
// of them. The browser corrects it once scripts run, but search engines, screen
// readers and translators also read the HTML as it is served.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = "out";
const locales = readdirSync("lang")
    .filter((file) => file.endsWith(".json"))
    .map((file) => file.slice(0, -".json".length))
    .filter((locale) => locale !== "en");

let count = 0;

function setLanguage(file, locale) {
    const html = readFileSync(file, "utf8");
    // Same tag as components/layout/locale-provider.tsx.
    const lang = locale === "zh" ? "zh-Hans" : locale;
    const next = html.replace(/<html lang="[^"]*"/, `<html lang="${lang}"`);
    if (next === html) return;
    writeFileSync(file, next);
    count += 1;
}

for (const locale of locales) {
    const home = join(OUT, `${locale}.html`);
    if (existsSync(home)) setLanguage(home, locale);
    const folder = join(OUT, locale);
    if (!existsSync(folder)) continue;
    for (const file of readdirSync(folder, { recursive: true })) {
        if (String(file).endsWith(".html")) setLanguage(join(folder, String(file)), locale);
    }
}

console.log(`set the page language on ${count} translated pages`);
