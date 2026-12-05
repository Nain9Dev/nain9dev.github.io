# Runbook

Status: Draft

Detailed translation workflow: [06-runbook/english-localization.md](06-runbook/english-localization.md).

## Start

Prerequisites: Node.js 24 or later (`package.json` `engines`), npm.

```sh
npm ci
npm run dev        # Spanish authoring server (Astro dev)
npm run check      # unit tests, astro check, full bilingual build, icon/SEO/locale contracts
npm run preview    # serve dist/ including English pages under /en/
```

- `astro dev` renders Spanish only. English pages exist only after `npm run build`, because `scripts/build-locales.mjs` runs after `astro build`.
- The repository's agent instructions start the dev server with `astro dev --background` and manage it with `astro dev stop|status|logs`.
- Regenerate brand icons only after changing the SVG mark: `npm run generate:brand-icons`, then `npm run check`.
- Translation drafts, review and acceptance: see the localization runbook linked above.

## Environments

| Environment | Trigger | What runs | Result |
| :--- | :--- | :--- | :--- |
| Local | manual | `npm run check`, `npm run preview` | `dist/` |
| Pull request | `pull_request` | `static-site-check.yml`: `npm ci`, `npm run check`, read-only permissions, no secrets | Status check only |
| Production | push to `main` or `workflow_dispatch` | `deploy.yml`: `npm run check`, upload `dist/`, deploy to GitHub Pages (`github-pages` environment) | https://www.naindev.com |

`static-site-check.yml` also runs on push to `main`, in parallel with `deploy.yml`.

## Release

1. Obtain explicit owner authorization for the commit and push scope.
2. Run `npm run check` locally.
3. Push to `main`; confirm both workflows succeed for that commit.
4. Run `node scripts/check-production.mjs` (read-only GET requests; compares production with the local `dist/`; writes evidence to the git-ignored `.astro/production-verification.json`). Requires a current local bilingual build of the same commit.
5. Record commit SHA, run IDs and verification outcome in the active spec handoff.

## Recovery

- **CI failure**: read the failing step in the Actions log. Contract scripts print every violation before failing (`check-seo.mjs`, `check-locales.mjs`). A missing or draft translation fails the build by design; fix the source/catalog pair, never mark a draft as reviewed to pass CI.
- **Bad release**: revert the offending commit on `main` through the normal authorized workflow; the deploy workflow republishes the previous content. Then rerun `check-production.mjs`. No database or migration is involved.
- **Stale content at the edge**: HTML is not cached by Cloudflare and `/_astro/` files change name with their content, so a deploy is visible without a purge (spec 022). If an edge-cached file must be refreshed, purge it by URL in the Cloudflare dashboard (zone `naindev.com` in the owner's personal account).
- **Stale favicon**: keep the stable URLs; `/favicon.ico` may stay cached by intermediaries. Compare public and local hashes before changing anything (spec 002 `verification.md`).
- **Leaked secret**: follow `SECURITY_POLICY.md` section 3 and revoke the credential at the provider first.

### Pre-redesign snapshot

Branch `naindev/legacy` (commit `77317aa`, created 2026-09-16) preserves the site
as published before case study removal and the redesign, for before/after
comparison and recovery. Only the repository admin can update it (ruleset
`protect-non-design-branches`). To inspect or rebuild it locally:

```bash
git switch naindev/legacy
npm ci && npm run build
```

### Permanent redirects in Cloudflare (owner action)

GitHub Pages cannot send HTTP 301. Retired URLs from spec 007 are served as
`noindex` meta refresh pages. To give search engines a real 301, create these
rules in Cloudflare: **Rules > Redirect Rules > Create rule** (Single Redirects).
For each rule choose "Custom filter expression", edit the expression as text,
set type **Static**, status **301** and **Preserve query
string** on. Six rules fit the Free plan limit.

| # | Expression | Target URL |
| :--- | :--- | :--- |
| 1 | `(http.host eq "www.naindev.com" and http.request.uri.path in {"/casos" "/casos/"})` | `https://www.naindev.com/servicios/` |
| 2 | `(http.host eq "www.naindev.com" and http.request.uri.path in {"/casos/stealth-3d-ai" "/casos/stealth-3d-ai/" "/casos/stealth-3d-ai.html" "/tecnologia/ONNX" "/tecnologia/ONNX/"})` | `https://www.naindev.com/servicios/validacion-3d/` |
| 3 | `(http.host eq "www.naindev.com" and http.request.uri.path in {"/casos/optimizacion-saas" "/casos/optimizacion-saas/" "/casos/optimizacion-saas.html" "/tecnologia/Kubernetes" "/tecnologia/Kubernetes/" "/tecnologia/.NET%20Core" "/tecnologia/.NET%20Core/"})` | `https://www.naindev.com/servicios/optimizacion-rendimiento-apirest-dotnet/` |
| 4 | `(http.host eq "www.naindev.com" and http.request.uri.path in {"/en/case-studies" "/en/case-studies/"})` | `https://www.naindev.com/en/services/` |
| 5 | `(http.host eq "www.naindev.com" and http.request.uri.path in {"/en/case-studies/stealth-3d-ai" "/en/case-studies/stealth-3d-ai/" "/en/case-studies/stealth-3d-ai.html" "/en/technology/ONNX" "/en/technology/ONNX/"})` | `https://www.naindev.com/en/services/validacion-3d/` |
| 6 | `(http.host eq "www.naindev.com" and http.request.uri.path in {"/en/case-studies/optimizacion-saas" "/en/case-studies/optimizacion-saas/" "/en/case-studies/optimizacion-saas.html" "/en/technology/Kubernetes" "/en/technology/Kubernetes/" "/en/technology/.NET%20Core" "/en/technology/.NET%20Core/"})` | `https://www.naindev.com/en/services/optimizacion-rendimiento-apirest-dotnet/` |

`http.request.uri.path` is matched as received; if the `.NET Core` entries do
not match, replace `%20` with a literal space.

Verify each source after saving (expected `301` and the target in `location`):

```bash
curl -sI https://www.naindev.com/casos/stealth-3d-ai | grep -iE "^(HTTP|location)"
```

Keep the Astro redirects in `astro.config.mjs` as a fallback: they still serve
the same targets if a rule is removed. If the redirect map changes, update both.

### Search Console: expected non-indexed URLs

Audit of the `naindev.com` domain property on 2026-12-04 (108 indexed, 121 not
indexed). Every group below is expected; do not "fix" them without an owner
decision.

| Search Console reason | URLs | Why it is expected |
| :--- | :--- | :--- |
| Excluded by `noindex` | `/tecnologia/*`, `/en/technology/*` | `src/pages/tecnologia/[tech].astro` sets `noindex, follow` (spec 002 keeps existing noindex pages excluded) |
| Excluded by `noindex` | `/casos/*`, `/en/case-studies/*` and the technology routes tied to them | Retired case studies served as `noindex` redirect documents (spec 007, CASE-004, CASE-005) |
| Excluded by `noindex` | `/trabajo/parametricad-ai/`, `/en/work/nain3d-conformance-gateway/`, `/trabajo/` | Redirect documents to the products band and to `/#selected-work` (changelog DF-038, ADR-0016) |
| Excluded by `noindex` | `/recursos/gracias/`, `/en/resources/gracias/` | Thank-you page after the contact form (`noindex, nofollow`) |
| Excluded by `noindex` | `/privacidad/`, `/en/privacy/` | `src/pages/privacidad.astro` sets `noindex, follow`; the reason is not recorded (OQ-021) |
| Page with redirect | `http://`, apex, `index.html` and URLs without trailing slash | GitHub Pages and Cloudflare canonicalization |
| Not found (404) | `/cdn-cgi/l/email-protection`, `/tecnologia`, crawler probes | Cloudflare e-mail obfuscation links and URLs that never existed |
| Blocked by robots.txt | `crm.naindev.com/` | Private tool behind Cloudflare Access; it must stay out of the index |
| Crawled, not indexed | `status.naindev.com/data/*.json` | Data files, not pages |
| Alternate / duplicate | `?lang=`, `?mode=` and `http://` variants of subdomains | Google picked the `https` canonical |

A real page that shows up as "Discovered, currently not indexed" (for example a
new service page listed in the sitemap) only needs "Request indexing" in URL
Inspection.

## Known limits

- `public/_headers` is not processed by GitHub Pages; whether Cloudflare applies equivalent headers is unverified (B-004). The CSP is delivered as a meta tag. On 2026-10-13 production served static assets with `max-age=14400` and HTML with `max-age=600`; long-term caching of hashed `/_astro/` files needs the Cloudflare Cache Rule in B-016.
- The Pages source must stay "GitHub Actions" (`build_type: workflow`). With "Deploy from a branch" GitHub publishes the raw repository on every push, which has no root `index.html` and serves 404 until `deploy.yml` finishes, or indefinitely if it fails (incident 2026-10-13, spec 034). Check with `gh api repos/Nain9Dev/nain9dev.github.io/pages --jq .build_type`.
- A failed performance budget (`npm run check:budget`) blocks publishing; the previous deployment stays online.
- Prerendering (spec 029) is disabled by Chrome whenever a DevTools-protocol client is attached, so automated tools cannot observe `activationStart > 0`; check it manually in a normal browser window.
- Fonts are subset (spec 028). If `npm run check` reports a character outside the `unicode-range` (FONT-002), extend the range, regenerate both files with the command in `specs/028-font-subsetting/spec.md` and update `src/styles/main.css` in the same change.
- GitHub Actions are pinned to commit SHAs (spec 024). To update one, resolve the new release tag to its commit (`gh api repos/<owner>/<action>/commits/<tag> --jq .sha`), replace the SHA and the `# vX.Y.Z` comment together, and run `zizmor .github/` and `actionlint`.
- Client scripts, styles and fonts are hashed by Astro (ADR-0002); do not reintroduce `?v=` suffixes. Data under `public/assets/data/` is not hashed: the catalog is fetched with `cache: 'no-cache'`.
- Automated checks prove structural consistency of translations, not semantic fidelity (spec 003).
- A passing build does not prove search ranking, Google's chosen favicon or site name, or field Core Web Vitals (specs 002, 003).
- The PageSpeed Insights API returned HTTP 429 during spec 002 verification; no performance score is recorded.
- Several homepage claims await owner evidence (`11-open-questions.md`).
