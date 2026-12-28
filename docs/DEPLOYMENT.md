# Deployment & Build Guide 🚀

This document details the build pipeline, static site generation, SEO tooling, and hosting deployment process for **Web Utils**.

---

## 🏗️ Production Build Pipeline

Web Utils is designed to compile into an optimized production build that can be hosted on any modern static hosting provider or CDN edge network.

CI also runs `npm run test:bundle` after the static export, which fails if Monaco, Pyodide, mermaid, sql.js, mp4-muxer or password WASM leaked into homepage first-load JavaScript. See [Performance](./PERFORMANCE.md).

The Rust crate in `wasm/` is not rebuilt in CI. If you change `wasm/src`, run `wasm-pack build --target web --out-dir pkg` from `wasm/` and commit `wasm/pkg`. Details: [WASM](./WASM.md).

### Build Command

```bash
npm run build
```

Under the hood, `npm run build` runs `next build`, then `scripts/set-page-language.mjs`, which marks each translated page with its own `<html lang>`. Around it:
1. `next build`: Invokes Next.js with Turbopack, performing TypeScript verification, bundling, tree-shaking, CSS minification, and static route pre-rendering (`/`, `/json-formatter`, `/code-visualizer`, `/sql-visualization`, `/image-editor`, etc.) into `out/`.
2. **IndexNow** (`.github/workflows/indexnow.yml`): after each successful run of the **Deploy** workflow, a GitHub Action submits every URL in the live `sitemap.xml` to IndexNow (Bing, Yandex, Seznam). The build itself makes no network calls. It can also be run by hand from the Actions tab.

### IndexNow key

Search engines verify submissions by fetching `https://webutils.site/<key>.txt`, so the key must be the same on every deploy. The key file is committed as `public/04a5ce9d20f4475e920fdc8b6a471ca5.txt` and the IndexNow workflow picks it up automatically. To change the key, replace that file with a new `<32 hex chars>.txt` whose content is its own name.

---

## 🌐 Hosting: production on Cloudflare, staging on GitHub Pages

The site is a static export (`output: 'export'`). **Production** (`main`) is served by the Cloudflare Worker `web-utils` at **https://webutils.site** and `www`, attached as Workers custom domains (`wrangler.jsonc`). **Staging** (`development`) is served by **GitHub Pages** at **https://dev.webutils.site** (a DNS-only `dev` CNAME to `nishanth-kj.github.io`). Nothing is deployed to Vercel.

**Cloudflare Workers Builds** deploys every push to `main` to the Worker (Cloudflare dashboard → Workers & Pages → `web-utils` → Settings → Builds: branch `main` only, previews off). `.github/workflows/deploy.yml` builds the same commit as a check, and also runs `npx wrangler deploy` when the Cloudflare secrets below are set.

### Branches, the dev site and releases

| Push to | Workflow | Result |
| :--- | :--- | :--- |
| `development` | `deploy-staging.yml` | Preview build (no ads or analytics, `robots.txt` disallows all, no sitemap) published to **https://dev.webutils.site** on GitHub Pages. The merged PR gets a comment with the link. |
| `main` | Cloudflare Workers Builds (+ `deploy.yml`) | Production at https://webutils.site on the Cloudflare Worker `web-utils`. |
| `main` | `release.yml` | A version tag and GitHub release, named by date (`v2026.12.19`, then `v2026.12.19.2` the same day), with notes generated from the merged PRs. |

Every pull request targets `development` (the default branch). Only `development` may be merged into `main`; the `branch-flow` job in `ci.yml` fails any other pull request into `main`. Cloudflare Workers Builds builds `main` only and has branch previews turned off, so no other branch or pull request is ever deployed to Cloudflare.

### One-time GitHub setup

1. **Settings → Pages → Build and deployment → Source:** GitHub Actions.
2. **Settings → Pages → Custom domain:** `dev.webutils.site` (staging only; production is on Cloudflare). With an Actions deploy a `CNAME` file is not needed; the setting is what counts.
3. **Verify the domain** for your account (profile **Settings → Pages → Add a domain**) and add the TXT record it gives you in Cloudflare. This stops anyone else's Pages site from claiming `webutils.site`.
4. After the certificate is issued, tick **Enforce HTTPS**.

### One-time Cloudflare setup

**DNS** for `webutils.site`:

- `webutils.site` and `www`: Cloudflare creates these records when the Worker is deployed with the custom domains in `wrangler.jsonc`. Don't point them at GitHub Pages or Vercel.
- `dev`: a CNAME to `nishanth-kj.github.io`, **DNS only** (grey cloud), for staging.

- **SSL/TLS → Overview:** Full (strict). Flexible causes a redirect loop.
- Redirects come from `public/_redirects`, which the Worker applies. Caching and security headers come from `public/_headers`, which GitHub Pages (staging) ignores.
- **Rules → Redirect Rules** (optional): `www.webutils.site/*` → `https://webutils.site/${1}` (301), and the old `/view/<format>` URLs listed in `public/_redirects` as 301s. Without these rules, the static redirect pages still send visitors and crawlers to the new URL.

### Cloudflare Workers (production and /mcp)

Optional: with the repository secrets `CLOUDFLARE_API_TOKEN` (template **Edit Cloudflare Workers**, plus **Zone → Workers Routes → Edit** and **DNS → Edit** for webutils.site) and `CLOUDFLARE_ACCOUNT_ID`, `deploy.yml` also deploys from GitHub Actions. Without them it only checks the build.

- `wrangler.jsonc` uploads `out/` as static assets for `webutils.site` and `www` (Workers custom domains) and runs `lib/mcp/http.ts` only for `/mcp`.
- `public/_redirects` applies in production (the Worker). GitHub Pages (staging) ignores it.
- Cloudflare Workers **Free** allows 20,000 static files per version. The export is under that today; if a deploy fails on the file cap, reduce the exported files before raising the plan.

**Rolling back production:** Cloudflare dashboard → Workers & Pages → `web-utils` → Deployments → pick the previous version → Rollback (or `npx wrangler rollback`). The site switches back within seconds.

```bash
npx wrangler dev               # local preview of the Worker copy, including /mcp
npx wrangler deploy            # manual production deploy (needs npx wrangler login)
```

### PR previews (GitHub Pages)

Every pull request gets its own preview at **`https://dev.webutils.site/pr-<PR number>/`** (for example `dev.webutils.site/pr-1312/`), next to staging on this repository's **GitHub Pages**. A comment on the PR links to it; it updates on every push and is removed when the PR closes. Previews never load ads or analytics (`NEXT_PUBLIC_DEPLOY_ENV=preview`), are built with the base path `/pr-<number>` (`NEXT_PUBLIC_BASE_PATH`, see `lib/base-path.ts`), and are covered by staging's `robots.txt`, which blocks all crawling. No other repository, secret or DNS record is involved.

Staging and previews share the **`gh-pages` branch**: staging at its root, each open PR in a folder `pr-<number>/`. `.github/scripts/update-gh-pages.sh` changes the branch and pushes it as a single commit with no history, so old builds don't pile up. `publish-pages.yml` then serves the branch with GitHub Pages; it runs after every change and always publishes the branch as it is.

Previews take two workflows, so write access never meets pull request code, even from forks:

1. `preview.yml` (`pull_request`, read-only token) builds the PR and uploads the static site as an artifact.
2. `preview-deploy.yml` (`workflow_run`) checks that the artifact belongs to the PR's current head commit, copies only those static files into `pr-<number>/` on `gh-pages` (or removes the folder when the PR closes), publishes, and comments the link. It never checks out or runs PR code.

Because previews share the `dev.webutils.site` origin with staging, a preview's scripts can read staging's local storage. Staging holds no accounts or secrets, so this is acceptable; don't add any there.

**First run:** the branch has to start with staging at its root, so after this change reaches `development`, run **Deploy staging** once (it runs on every push to `development` anyway). Until then, `publish-pages.yml` refuses to publish a branch without staging.

### Ads and consent

- `public/ads.txt` is `google.com, pub-2215957287486434, DIRECT, f08c47fec0942fa0`.
- Root `<head>` includes `<meta name="google-adsense-account" content="ca-pub-2215957287486434">` and the official `adsbygoogle.js?client=ca-pub-2215957287486434` snippet. Ad requests stay paused until consent allows Google ads on a shipped page (`components/ads/ads-script.tsx`).
- **Google ads by country** (`lib/ads/ad-region.ts`): in `OPT_OUT_AD_COUNTRIES` (US, NZ) they show before a choice and **Decline** turns them off. Every other or unknown country waits for **Accept**, as do browsers sending Global Privacy Control and the health tools in `HEALTH_TOOL_PATHS`. The country comes from Cloudflare's `/cdn-cgi/trace`; where that is missing (local builds), visitors are asked first. To test locally, run `sessionStorage.setItem("visitor-country", "US")` and reload. Adding a country is a legal decision, needs a matching change in `app/privacy/page.tsx`, and is never allowed for the EEA, UK or Switzerland.
- Google Tag Manager and Adsterra load only after a visitor accepts the cookie banner, in every country (`ConsentGate` in `components/consent/consent-gate.tsx`; Google ads use `GoogleAdsGate`). Visitors can change their choice from **Cookie settings** in the footer.
- Coming Soon catalog routes are `noindex` and never unpause ad requests. They are **not** blocked in `robots.txt`: Google has to crawl a page to see its `noindex`.
- Explicit ad placements use `components/ads/ad-slot.tsx` (labelled, reserved height). On the homepage one follows the first tool group and then every third. On tool pages one follows the instructions and, where the help is long enough, another follows the questions; never next to tool controls. Each starts loading shortly before it scrolls into view, shows AdSense, and falls back to the widest Adsterra banner that fits. Tool pages also show one Adsterra ad beside the tool (rail, where the window is wide enough) or directly under it (phones and tablets). There is no floating ad. Pages kept out of search show no ads from either network (`hooks/use-ads-allowed.ts`). The PDF Editor uses AdSense only (`<ToolHelp adsenseOnly />`): Adsterra's frame shares the page's origin, so it stays off pages that hold private documents. Pass a different `slot` to use a dedicated AdSense unit for a placement.
- For visitors in the EEA, UK and Switzerland, Google requires a Google-certified consent management platform (CMP) for personalized ads. The simplest option is AdSense's own **Privacy & messaging → European regulations** message; if you enable it, review whether the custom banner should still show in those regions.

---

## 🔍 SEO & Metadata Architecture

### 1. Dynamic Sitemap (`app/sitemap.ts`)

- Automatically enumerates all tool routes, document format viewer routes, and documentation pages.
- Lists only the languages in `INDEXED_LOCALES` (`lib/i18n/locale-url.ts`), currently English, Hindi and Spanish. The other translations still work but are `noindex` and carry no ads until their full page text is translated.
- Sets appropriate `changeFrequency` (`weekly` for high-traffic tools, `monthly` for informational pages) and priority weights.

### 2. Speculation Rules & Fast Navigation

- Integrated in `app/layout.tsx` using the native browser Speculation Rules API.
- Automatically prerenders and prefetches adjacent tool pages on mouse hover or viewport idle, providing instant transitions.

### 3. OpenGraph & JSON-LD

- Every major tool route includes a custom `layout.tsx` providing OpenGraph cards and `SoftwareApplication` JSON-LD structured data for rich search engine indexing.

---

## 🧪 Testing Production Builds Locally

To inspect the optimized production output locally before deployment:

```bash
# 1. Compile the build
npm run build

# 2. Serve the build locally
npm run start

# 3. Optional: smoke-test every sitemap URL on desktop and mobile
npm run test:e2e
```
By default, the server will be accessible at [http://localhost:3000](http://localhost:3000).
