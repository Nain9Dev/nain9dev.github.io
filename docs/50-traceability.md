# Traceability

Every requirement and the test that proves it. A requirement with no passing test is not done.

Type values: `unit` (`node --test`), `contract` (script run against built `dist/` or sources by `npm run check`), `manual` (documented human or browser verification), `none`.

Last result sources:
- `local 2026-09-16`: `node --test scripts/localization.test.mjs scripts/seo.test.mjs` run locally, 13 of 13 passed. Full `npm run check` was not run for this document.
- `CI b725662`: full `npm run check` passed in GitHub runs 34230831513 and 34230831514 (spec 003 handoff). Checks added after that commit have no recorded CI result.

Paths are relative to the repository root.

## Brand icons (spec 001)

| Requirement | Test | Type | Last result |
| :--- | :--- | :--- | :--- |
| BR-001 | `scripts/check-brand-icons.mjs`: 96x96 PNG size and `rel="icon" sizes="96x96"` declaration in `BaseLayout.astro` | contract | CI b725662: pass |
| BR-002 | `scripts/check-brand-icons.mjs`: `favicon.ico` equals `favicon-naindev.ico`, ICO header, frame offsets, sizes exactly 16/32/48/64 | contract | CI b725662: pass |
| BR-003 | `scripts/check-brand-icons.mjs`: 180x180 PNG and `apple-touch-icon` declaration | contract | CI b725662: pass |
| BR-004 | `scripts/check-brand-icons.mjs`: every raster and ICO frame matches pixels rendered from the SVG mark. Partial: no explicit "not the Astro logo" assertion; covered indirectly by the SVG match | contract | CI b725662: pass |
| BR-005 | `scripts/check-brand-icons.mjs`: regex asserts `<Image ... priority />` in `src/components/Header.astro` source (not the rendered HTML) | contract | CI b725662: pass |
| BR-006 | `npm run check` runs `check:brand-icons` | contract | CI b725662: pass |

## Search presentation (spec 002)

| Requirement | Test | Type | Last result |
| :--- | :--- | :--- | :--- |
| SEO-001 | `scripts/check-brand-icons.mjs`: circular containment, at least 15% clear space, centering, minimum mark size | contract | CI b725662: pass |
| SEO-002 | `scripts/check-brand-icons.mjs`: SVG, PNG and ICO frames compared pixel by pixel | contract | CI b725662: pass |
| SEO-003 | `scripts/check-seo.mjs`: `og:site_name` and WebSite name are NainDev; home title names brand and author | contract | CI b725662: pass |
| SEO-004 | `scripts/check-seo.mjs`: one title/description/H1/canonical, canonical equals og:url, sitemap membership matches index policy, unique titles and descriptions, `max-image-preview:large`, noindex preserved | contract | CI b725662: pass |
| SEO-005 | `scripts/seo.test.mjs` "JSON-LD preserves text without allowing a script element to close"; `scripts/check-seo.mjs`: valid JSON-LD, distinct WebPage and BlogPosting, named author, visible `<time>` matching `datePublished` | unit + contract | local 2026-09-16: unit pass; CI b725662: pass |
| SEO-006 | `scripts/seo.test.mjs` "breadcrumbs use real hubs and the displayed title", "breadcrumbs do not invent resource or technology landing pages"; `scripts/check-seo.mjs`: every breadcrumb item resolves to a built page | unit + contract | local 2026-09-16: unit pass; CI b725662: pass |
| SEO-007 | `scripts/check-seo.mjs`: shared navigation text inside supported `data-nosnippet` containers, H1 not excluded, header links to service and blog hubs (case hub removed by spec 007). Manual browser navigation recorded in spec 002 handoff | contract + manual | CI b725662: pass |
| SEO-008 | `scripts/check-seo.mjs`: `id="main-content"` exists on every indexable page | contract | CI b725662: pass |
| SEO-009 | `npm run check` composition in `package.json` (`check:brand-icons`, `check:seo`) | contract | CI b725662: pass |
| SEO-010 | `scripts/check-seo.mjs`: social image URL on site origin and file exists in `dist/` | contract | CI b725662: pass |

## English localization (spec 003)

| Requirement | Test | Type | Last result |
| :--- | :--- | :--- | :--- |
| LOC-001 | `scripts/localization-build.test.mjs` "Release, preview and review CLIs enforce coverage without publishing drafts" (English page generated, deterministic on repeat); `scripts/check-locales.mjs`: every Spanish page has an English page | unit + contract | CI b725662: pass |
| LOC-002 | `scripts/localization.test.mjs` "Unreviewed and changed source text fail closed"; `scripts/localization-build.test.mjs` (missing translation fails the build) | unit | local 2026-09-16: `localization.test.mjs` pass; `localization-build.test.mjs` CI b725662: pass |
| LOC-003 | `scripts/localization.test.mjs` "Extraction retains complete prose and protects inline markup and code", "Translated prose cannot inject markup, change attributes or executable scripts", "Nested attributes and noscript content...", "Inline translate=no content remains immutable", "Mermaid diagram syntax and whitespace are preserved as code", "Data extraction localizes prose technology labels without changing identifiers or endpoints"; `scripts/check-locales.mjs`: protected nodes identical between locales | unit + contract | local 2026-09-16: unit pass; CI b725662: pass |
| LOC-004 | `scripts/check-locales.mjs`: es/en/x-default alternates exist and are reciprocal, two-link language switcher resolves; `scripts/check-seo.mjs`: self canonical and page language; `scripts/localization.test.mjs` "Page identity is localized while the publisher and website identities remain shared" | unit + contract | local 2026-09-16: unit pass; CI b725662: pass |
| LOC-005 | `scripts/localization.test.mjs` "English routes preserve Spanish addresses and fragments", "Project load failure renders a localized recovery link"; `scripts/check-locales.mjs`: interface dictionary present, every `message()` key exists, internal targets exist. Partial: separate terminal history and English interactive text verified only manually (spec 003 handoff, browser section) | unit + contract + manual | local 2026-09-16: unit pass; CI b725662: pass |
| LOC-006 | Not covered by an automated assertion. The build path contains no inference call and CI has no inference credentials; manual evidence in spec 003 handoff | manual | Not covered (automated) |
| LOC-007 | `scripts/localization-build.test.mjs`: review and preview CLIs do not publish drafts and reject stale approval hashes. Partial: "preserve prior accepted translations" during local generation and the watcher are verified only by the manual smoke check in spec 003 handoff | unit + manual | CI b725662: pass |
| LOC-008 | `npm run check` composition: `scripts/check-locales.mjs` (both locales, coverage, alternates, links) and `scripts/check-seo.mjs` (sitemap, assets). Post-release comparison: `scripts/check-production.mjs` (not in CI) | contract + manual | CI b725662: pass |
| LOC-009 | Partial. Rejection of executable markup in translation data: `scripts/localization.test.mjs` "Translated prose cannot inject markup, change attributes or executable scripts". Request payload content of `scripts/translate-local.py`: Not covered (no Python test; manual adapter inspection only) | unit + manual | local 2026-09-16: unit pass |

## Design collaboration (spec 004)

No automated tests exist for DES requirements. Manual verification is defined in `specs/004-design-collaboration/plan.md`, section "Verification", and by review of the brief and of each proposal.

| Requirement | Test | Type | Last result |
| :--- | :--- | :--- | :--- |
| DES-001 | Plan Verification step 1 (`gh api .../rulesets` lists the active ruleset) and step 3 (push to `main` and create `feature/x` as `davidesuarez` are rejected) | manual | Step 1: ruleset id 23551316 recorded active. Step 3: pending |
| DES-002 | Plan Verification step 2 (push `design/access-check` as `davidesuarez` succeeds) and step 4 (owner push to `main` still succeeds) | manual | Pending |
| DES-003 | Review of `design/README.md` against the required topics | manual | Recorded done in spec 004 tasks |
| DES-004 | Review of `design/README.md` for non-public information | manual | Recorded done in spec 004 tasks. Not covered (automated) |
| DES-005 | Review of proposal folder at handoff: opens locally without a build step | manual | Not covered: no proposal delivered yet |
| DES-006 | Plan section "Deployment boundary": `deploy.yml` triggers on `main` only; `github-pages` environment allows `main` only | manual | Recorded in spec 004 handoff. Not covered (automated) |
| DES-007 | Proposal review | manual | Not covered: no proposal delivered yet |
| DES-008 | Superseded by DES-020 | manual | Not applicable |
| DES-009 | Owner approval of final wording before implementation | manual | Not covered: no proposal delivered yet |
| DES-010 | Proposal review for Spanish and English mockups | manual | Not covered: no proposal delivered yet |
| DES-011 | Proposal review for unverified metrics. `scripts/check-claims.mjs` scans `src/` and `dist/` only, not `design/` | manual | Not covered: no proposal delivered yet |
| DES-012 | `git ls-remote origin design/home-redesign` returns the branch; brief links resolve | manual | Pass: branch pushed 2026-09-16 |
| DES-013 to DES-022 | Manual review of `design/README.md` against spec 004 | manual | Pass 2026-09-16 |

## Content integrity (specs 005 and 006)

| Requirement | Test | Type | Last result |
| :--- | :--- | :--- | :--- |
| CLM-001 | `scripts/claims.test.mjs` (matcher cases for both locales); `scripts/check-claims.mjs` `scanBuild()` over `dist/**/*.html` | unit + contract | Pass: local `npm run check` and CI on `c78c854`; production pages checked 2026-09-16 |
| CLM-002 | `scripts/claims.test.mjs` "tracked sources publish no blocked claims"; `scripts/check-claims.mjs` `scanSources()` reports the file name | unit + contract | Same as CLM-001 |
| CLM-003 | `scripts/claims.test.mjs` "matcher flags the unverified impact metrics and badges" and source scan; `scanBuild()` over `dist/` | unit + contract | Pass: local `npm run check` 2026-09-16 (18 tests) |
| CLM-004 | Same matcher test for the OSS badge; "thank-you page shows no Zero Downtime badge" | unit | Pass: local `npm run check` 2026-09-16 |
| CLM-005 | `scripts/claims.test.mjs` "home page keeps the checklist call to action" | unit | Pass: local `npm run check` 2026-09-16 |
| CLM-006 | Source scan includes `public/assets/data/*.json`; "matcher ignores service descriptions of availability goals" guards false positives | unit + contract | Pass: local `npm run check` 2026-09-16 |

## Case study removal (spec 007)

All tests below are in `scripts/case-studies.test.mjs`, run against the built `dist/` by `npm run check:case-studies`. Before the change they failed 6 of 6 against a build of `6edd515`.

| Requirement | Test | Type | Last result |
| :--- | :--- | :--- | :--- |
| CASE-001 | "CASE-001: no case-study page or listing is published in any locale" | contract | Pass: local `npm run check` 2026-09-16 (6 of 6) |
| CASE-002 | "CASE-002 and CASE-003: built pages carry no case-study links or wording"; `scripts/check-seo.mjs`: header must not link to `/casos/` | contract | Pass: local `npm run check` 2026-09-16 |
| CASE-003 | Same wording test; "CASE-003: home pages have no case-study section or client script" | contract | Pass: local `npm run check` 2026-09-16 |
| CASE-004 | "CASE-004 and CASE-005: retired URLs redirect to related pages in both locales" (refresh target, canonical, `noindex`, target is a content page) | contract | Pass: local `npm run check` 2026-09-16. Production: pending |
| CASE-005 | Same redirect test for `/tecnologia/ONNX/`, `/tecnologia/Kubernetes/` and `/tecnologia/.NET Core/` | contract | Pass: local `npm run check` 2026-09-16 |
| CASE-006 | "CASE-006: terminal commands and runtime data contain no case-study link" | contract | Pass: local `npm run check` 2026-09-16 |
| CASE-007 | "CASE-007: the sitemap lists no case-study URL" | contract | Pass: local `npm run check` 2026-09-16 |
| CASE-008 | `npm run check` composition: `check-seo.mjs` (130 pages, 22 redirects), `check-locales.mjs` (65 pairs), build fails on missing translations; 0 pending and 0 unused entries recorded in the spec 007 handoff | contract + manual | Pass: local `npm run check` 2026-09-16 |

## Contact email (spec 008)

| Requirement | Test | Type | Last result |
| :--- | :--- | :--- | :--- |
| MAIL-001 | `scripts/contact-email.test.mjs` "sources and runtime data publish no retired contact address" | unit | Pass: local `npm run check` 2026-09-16 |
| MAIL-002 | `scripts/contact-email.test.mjs` "privacy policy names the public contact address" | unit | Pass: local `npm run check` 2026-09-16 |
| MAIL-003 | Same scan test; fails with the offending file names | unit | Pass: failed before the change on `privacidad.astro` and `checklist-ia.astro` |
| MAIL-004 | Manual review of `design/README.md` | manual | Pass 2026-09-16 |

## Honest offer copy (spec 009)

Before the copy change, `scripts/offer-copy.test.mjs` failed 6 of 6 and the new matcher case in `scripts/claims.test.mjs` failed against the previous `BLOCKED_CLAIMS`.

| Requirement | Test | Type | Last result |
| :--- | :--- | :--- | :--- |
| COPY-001 | `scripts/offer-copy.test.mjs` "COPY-001: no call to action offers a free audit" (source scan) and "COPY-001: Calendly buttons offer a free call and keep their destinations" | unit | Pass: local `npm run check` 2026-09-16 |
| COPY-002 | `scripts/offer-copy.test.mjs` "COPY-002: the hero states part-time remote availability and nothing claims immediate availability" | unit | Pass: local `npm run check` 2026-09-16 |
| COPY-003 | `scripts/offer-copy.test.mjs` "COPY-003: the About section names the Contrast3D x NainDev collaboration" (CTO role, no former title). The absence of shared client, project or result claims is checked by manual review only | unit + manual | Pass: local `npm run check` 2026-09-25 |
| COPY-004 | `scripts/offer-copy.test.mjs` "COPY-004: terminal commands contain no confidential project, redacted values or telemetry" (Spanish source; the English file is generated from it) | unit | Pass: local `npm run check` 2026-09-16 |
| COPY-005 | `scripts/offer-copy.test.mjs` "COPY-005: service pages present availability as a design goal"; `scripts/claims.test.mjs` "matcher ignores availability described as a design goal" | unit | Pass: local `npm run check` 2026-09-16 |
| COPY-006 | `scripts/claims.test.mjs` "matcher flags availability percentages, telemetry and redacted values" and source scan; `scripts/check-claims.mjs` `scanBuild()` over `dist/` | unit + contract | Pass: local `npm run check` 2026-09-16 |
| COPY-007 | `scripts/offer-copy.test.mjs` "COPY-007: the About section describes the multi-domain conformance architecture". That other domains are described as design purpose, not running validators, is checked by manual review only | unit + manual | Pass: local `npm run check` 2026-09-27 |
| COPY-008 | `scripts/offer-copy.test.mjs` "COPY-008: the terminal story describes the same approach" (Spanish source; the English file is generated from it) | unit | Pass: local `npm run check` 2026-09-27 |
| COPY-009 | `scripts/offer-copy.test.mjs` "COPY-009: public copy keeps the product confidential in both locales" (Spanish sources and the English catalog) | unit | Pass: local `npm run check` 2026-09-27 |
| COPY-010 to COPY-014 | `scripts/profile-coherence.test.mjs` tests of the same IDs; COPY-004 test updated for the new `experience` wording | unit | Pass: local `npm run check` 2026-09-27 |
| COPY-015 to COPY-018 | `scripts/services-coherence.test.mjs` tests of the same IDs (COPY-017 scans components, pages and content) | unit | Pass: local `npm run check` 2026-09-27 |
| SEO-014 to SEO-016 | `scripts/seo-profile.test.mjs` tests of the same IDs; `scripts/check-seo.mjs` validates Organization identity, logo and publisher over `dist/` | unit + contract | Pass: local checks 2026-10-15 (full `npm run check` pending) |
| SEO-017 | `scripts/localization.test.mjs` test of the same ID; `dist/en/index.html` carries the shared Organization identity | unit + build | Pass: local checks 2026-10-15 |
| SEO-020, SEO-021 | `scripts/seo-profile.test.mjs` tests of the same IDs | unit | Pass: local 2026-10-17 |
| SEO-022, SEO-023 | `scripts/seo-profile.test.mjs` tests of the same IDs | unit | Pass: local 2026-10-18 |
| SEO-024, SEO-025 | `scripts/seo-profile.test.mjs` tests of the same IDs (SEO-024 observed failing first) | unit | Pass: local 2026-11-21 |
| SEO-026, SEO-027 | `scripts/seo-profile.test.mjs` tests of the same IDs (SEO-026 observed failing first) | unit | Pass: local 2026-12-08 |
| SEO-018, SEO-019 | `scripts/seo-profile.test.mjs` tests of the same IDs | unit | Pass: local 2026-10-17 (full `npm run check` pending) |
| SEO-011 to SEO-013 | `scripts/seo-profile.test.mjs` tests of the same IDs; `scripts/check-seo.mjs` keeps validating uniqueness and SEO-003 over `dist/` | unit + contract | Pass: local `npm run check` 2026-09-27 |
| PRJ-004 | `scripts/profile-coherence.test.mjs` "PRJ-004: public live demos are linked from the catalog" | unit | Pass: local `npm run check` 2026-09-27 |
| PRJ-001 to PRJ-003 | `scripts/profile-coherence.test.mjs` tests of the same IDs. Factual accuracy of each entry against its README is checked by manual review only | unit + manual | Pass: local `npm run check` 2026-09-27 |
| PRJ-005 to PRJ-007, COPY-019 | `scripts/profile-coherence.test.mjs` "PRJ-005: the catalog includes the anonymous enterprise 3D viewer and updated CRM" and `PRJ-001` with `PRIVATE_COUNT = 8`; `scripts/sync-translations.mjs` 0 pending | unit + contract | Pass: local `npm run check` 2026-10-03 |
| PRJ-008 to PRJ-010, UI-001 | `scripts/profile-coherence.test.mjs` ("PRJ-008: projects are ordered by complexity hierarchy", "PRJ-009: projects declare supported strategic categories", "PRJ-010: filter buttons in markup match supported categories and have badge spans"); `npm run check` 0 pending translations | unit + contract | Pass: local `npm run check` 2026-10-03 |
| SEC-001 to SEC-004 | `scripts/gitignore.test.mjs` ("SEC-001: cryptographic keys, credentials, and tokens are ignored by git", "SEC-002: Python caches, virtual environments, and test reports are ignored", "SEC-003: AI assistant contexts, local model weights, and scratch files are ignored", "SEC-004: gitignore contains only English comments and maintains essential ignores") | unit + contract | Pass: local `npm run check` 2026-10-03 |
| ENG-001 to ENG-004 | `scripts/english-standardization.test.mjs` ("ENG-001: README.md is in professional English and free of emojis", "ENG-003: Root operational markdown files are written in professional English and free of emojis", "ENG-004: client scripts, logs, and comments are in professional English"); `gh repo view` ("ENG-002: repository metadata description and topics in English") | unit + metadata | Pass: local `npm run check` and GitHub CLI 2026-10-03 |
| PERF-001, PERF-005 to PERF-008 | `scripts/performance.test.mjs` tests of the same IDs | unit | Pass: local `npm run check` 2026-10-13 |
| PERF-002 to PERF-004 | `scripts/performance.test.mjs` (sources) and `scripts/performance-build.test.mjs` (built `dist/`) tests of the same IDs | unit + contract | Pass: local `npm run check` 2026-10-13 |
| PERF-009 | `scripts/performance-build.test.mjs` "PERF-009: the header logo is never served wider than twice its rendered width" | contract | Pass: local `npm run check` 2026-10-13 |
| PERF-001 to PERF-009 (production) | CI `npm run check` in deploy run 38383097119 for b8b974a; Lighthouse and browser check recorded in `specs/020-low-end-device-performance/tasks.md` | contract + manual | Pass: CI and production 2026-10-13 |
| PERF-010 | `curl -sI` on production `/_astro/` files (B-016) returns `Cache-Control: max-age=31536000` | manual | Pass: production 2026-10-13 |
| DEP-001 | `scripts/deploy-workflow.test.mjs` "DEP-001: the deploy workflow neither calls the Cloudflare API nor reads Cloudflare secrets"; `actionlint`, `zizmor` | unit | Pass: local 2026-10-13 |
| DEP-002 | Production HTML references the new bundle hashes after deploy, checked with `curl` | manual | Pass: production 2026-10-13 (08ac207) |
| PERF-011 to PERF-016 | `scripts/post-paint.test.mjs` tests of the same IDs (PERF-016 tests removed when the requirement was retired by spec 029); `scripts/performance-build.test.mjs` "PERF-011: built home pages keep the email_off markers…" and "PERF-012: entry scripts carry no home-only module code"; browser check in `specs/021-post-paint-main-thread/tasks.md` | unit + contract + manual | Pass: local `npm run check` 2026-10-13 |
| MAIL-005, MAIL-006 | `scripts/copy-email.test.mjs` tests of the same IDs | unit | Pass: local `npm run check` 2026-10-13 |
| CI-001 to CI-004 | `scripts/workflows.test.mjs` tests of the same IDs; `zizmor .github/` (no findings) and `actionlint` run locally | unit + lint | Pass: local and CI 2026-10-13 (08ac207) |
| LEAD-001 to LEAD-003 | `scripts/lead-forms.test.mjs` tests of the same IDs; `scripts/performance-build.test.mjs` "LEAD-003: built checklist pages keep the email_off markers…"; production `curl` check | unit + contract + manual | Pass: local and production 2026-10-13 (ae7dee0) |
| SOC-001, SOC-002 | `scripts/social-image.test.mjs` tests of the same IDs; side-by-side visual comparison of both images; production `curl` | unit + manual | Pass: local and production 2026-10-13 (bd05aa7) |
| CI-005 | `scripts/workflows.test.mjs` "CI-005: npm run check runs once per push to main"; `actionlint`, `zizmor`; runs triggered by the push of 29766c9 | unit + lint + manual | Pass: local and GitHub 2026-10-13 |
| FONT-001, FONT-002 | `scripts/fonts.test.mjs` tests of the same IDs (FONT-002 over built `dist/`); canvas pixel comparison of old and new fonts at weights 300–800 | unit + contract + manual | Pass: local `npm run check` 2026-10-13 |
| NAV-001 to NAV-004 | `scripts/navigation.test.mjs` tests of the same IDs; `scripts/performance-build.test.mjs` "NAV-001 and NAV-003: built pages carry valid speculation rules and no router script"; browser check and DevTools-protocol prerender check in `specs/029-instant-navigation/tasks.md` | unit + contract + manual | Pass: local and production 2026-10-13 (prerender trigger verified; activation not observable under automation) |
| HERO-001 to HERO-004 | Superseded on 2026-10-29 by HERO-005 to HERO-009; the WebGL scene and its test were removed (history in `specs/030-lightweight-hero-scene`) | — | Superseded |
| HERO-005 to HERO-009 | `scripts/hero-field.test.mjs` tests of the same IDs; `scripts/performance-build.test.mjs` "HERO-008: the hero field is a lazy chunk…"; `scripts/post-paint.test.mjs` PERF-012; browser pass in `specs/next-hero-field/tasks.md` | unit + contract + manual | Pass: local `npm run check` 2026-10-29 |
| CSS-001, CSS-002 | `scripts/performance-build.test.mjs` "PERF-004 and CSS-001: styles are inlined…" and "CSS-002: the compressed home page stays within 25 KiB" | contract | Pass: local `npm run check` 2026-10-13 |
| RUM-001 to RUM-003, LHCI-001 | `scripts/measurement.test.mjs` tests of the same IDs; `npm run check:budget` (deploy and pull-request workflows); headless Chrome check with sampling forced and plausible.io blocked in `specs/032-field-and-ci-performance/tasks.md` | unit + contract + manual | Pass: local 2026-10-13 |
| A11Y-001 to A11Y-005 | `scripts/accessibility.test.mjs`; axe-core 4.13.0 sweep of 130 pages and keyboard/motion script results in `specs/033-accessibility-wcag22/tasks.md` | unit + manual | Pass: local 2026-10-13 (one documented decorative exception) |
| DEP-003 | `gh api repos/Nain9Dev/nain9dev.github.io/pages` returns `build_type: workflow`; no "pages build and deployment" run on the next push | manual | Pass: 2026-10-13 (setting and pushes 8af159a, cdee780, a6239a3) |
| LHCI-002, LHCI-003 | `scripts/measurement.test.mjs` "LHCI-002: the gate fails only when every attempt breaks a limit; LHCI-003: attempts are logged"; local `npm run check:budget` | unit + contract + CI | Pass: local `npm run check` 2026-10-15; deploy run pending owner go-ahead |
| PERF-017, PERF-018 | `scripts/post-paint.test.mjs` "PERF-017: deferred work runs one task per idle slot…"; `scripts/performance.test.mjs` "PERF-018: no SVG favicon is declared…"; `scripts/check-brand-icons.mjs` asserts no `image/svg+xml` icon link; deploy budget run (`npm run check:budget`) | unit + contract + CI | Pass: local and deploy run for a6239a3, 2026-10-13 |
| ECO-006 to ECO-010 | `scripts/ecosystem-bar.test.mjs` tests of the same IDs (script run in a browser stand-in: lazy panel, versioned data, degraded bar, script-relative URLs, data contract) | unit + contract | Pass: local 2026-10-17 |
| PRJ-024, PRJ-025, ECO-022, ECO-023 | `scripts/portfolio-refresh.test.mjs` tests of the same IDs (modernizer link and status, README captures, tile captures and links, `rel` attributes) | unit + contract | Pass: local `npm run check` 2026-10-22 (#28) |
| PRJ-026, ECO-025 | `scripts/portfolio-refresh.test.mjs` tests of the same IDs (MCP page link and capture, tile site links and demo captures) | unit + contract | Pass: local `npm run check` 2026-10-27 |
| ECO-024 | `scripts/ecosystem-bar.test.mjs` "ECO-024" (modernizer demo listed in the suite bar catalog) | unit + contract | Pass: local `npm run check` 2026-10-22 (#28) |
| ECO-004, ECO-026 to ECO-031 | `scripts/ecosystem-bar.test.mjs` tests of the same IDs (three states, faint edge handle with safe area, hide and edge tab, button routing, remembered hidden state with broken storage, Escape and outside press, phone rules, Playables in the catalog) | unit + contract | Pass: local 2026-11-21 (spec 051) |
| ECO-001 to ECO-005 | `scripts/ecosystem-bar.test.mjs` tests of the same IDs (Shadow DOM isolation, brand/status links, catalog coverage, collapse/expand toggle, WCAG 2.2 AA accessibility) | unit + contract | Pass: local 2026-10-15 |
| STAT-001 to STAT-005 | `scripts/status-badge.test.mjs` tests of the same IDs (status link presence, operational dot, noopener/noreferrer security, WCAG 2.2 AA, zero runtime scripts) | unit + contract | Pass: local 2026-10-15 |
| VP-001, VP-002, VP-007 | `scripts/visual-tokens.test.mjs` (colour literals only in `:root`, no `transition: all`, Urbanist with a local fallback, h1/h2 ratio at 320 to 1440 px, green focus ring) | unit | Pass: local and CI, 2026-10-22 (#13) |
| VP-005, VP-006, VP-009 | `scripts/hero-nav.test.mjs` (hero entrance scoped to no-preference, phone disclosure menu, scroll progress, retired particles); `scripts/polish.test.mjs` (terminal one-step under reduced motion, compact notice); reduced-motion probe outside the repository (`document.getAnimations()` after a scroll pass) | unit + manual | Pass: local and CI, 2026-10-22 (#14, #17) |
| VP-004, VP-008 | `scripts/card-system.test.mjs` (shared radius, focus twins for every hover, no JavaScript-dependent opacity, CSS stagger, 24 px targets, tilt retired) | unit | Pass: local and CI, 2026-10-22 (#15) |
| VP-006 (transitions) | `scripts/transitions-footer.test.mjs` (page transition keyframes inside the no-preference block, footer heading order, no inline style) | unit | Pass: local and CI, 2026-10-22 (#16) |
| VP-012 | `npm run check:budget` (mobile, five runs, median); local Lighthouse desktop run with the repository's `lighthouse` | contract + manual | Pass: performance 1.00, CLS 0 on the three pages; desktop 1.00/1.00, 2026-10-22 (#21, #22) |
| VP-013, VS-009, IP-006 | axe-core 4.13 injected over the DevTools protocol on 11 page types at 1440 and 390 px (tool outside the repository, as spec 033) | manual | Pass: 0 violations, 2026-10-22 (#21, #22) |
| VP-014 | `package.json` dependencies unchanged across #13 to #22 | manual | Pass: 2026-10-22 |
| VP-015 | `scripts/fonts.test.mjs` (FONT-001 with the Urbanist ceiling), `scripts/performance.test.mjs` (PERF-001 counts `url()` faces only) | unit + contract | Pass: local and CI, 2026-10-22 (#13) |
| VS-001 to VS-003, VS-010 | `scripts/storytelling.test.mjs` (quiet details in every section, hero rail transform-only and stopped in low-performance, gallery captures lazy with hidden host and technologies, cards first, ecosystem tiles) | unit | Pass: local and CI, 2026-10-22 (#18, #20) |
| VS-004, VS-005 | `scripts/stack-method.test.mjs` (layer bands on a spine, horizontal rail on a scroll timeline inside the no-preference block) | unit | Pass: local and CI, 2026-10-22 (#19) |
| VS-006, VS-007, VS-008 | Contact paragraph behind the quiet toggle (`storytelling.test.mjs`); translation catalog synced with `npm run translations:prepare` (0 pending); CSS-002 at 30 KiB in `scripts/performance-build.test.mjs` | unit + contract | Pass: 2026-10-22 (#18) |
| IP-001 to IP-005, IP-007 to IP-009 | `scripts/inner-pages.test.mjs` (glyph resolution for every published service, hub and page headers, blog covers by CSS counter, article without inline style, technology header, plain project covers, about order) | unit | Pass: local and CI, 2026-10-22 (#21, #22) |
| TH-001 to TH-004 | `scripts/themes.test.mjs` (paper palette values and WCAG contrast computed in the test for both light blocks, dark default, terminal on its own tokens, solid shadows on `--color-shadow`, head script before first paint, pressed toggle with accessible name); translation catalog with 0 pending | unit | Pass: local, 2026-10-22 (visual/13-themes) |
| TH-005 | axe-core 4.13 over the DevTools protocol on 11 page types at 1440 and 390 px, once per scheme (`prefers-color-scheme` emulated for the light pass); `npm run check:budget` | manual + contract | Pass: 0 violations in both schemes, 2026-10-22 (visual/13-themes) |
| MI-001 to MI-003 | `scripts/micro-interactions.test.mjs` (movement only inside the no-preference block, hover and focus twins, tokens only, no `transition: all`) | unit | Pass: local, 2026-10-26 (visual/14-micro) |
| MI-004 | axe-core over the DevTools protocol on 11 page types at 1440 and 390 px, once per scheme; `npm run check:budget` | manual + contract | Pass: see PR, 2026-10-26 (visual/14-micro) |

## Search and AI discovery (specs/next-seo-discovery)

| Requirement | Evidence | Kind | Result |
| :--- | :--- | :--- | :--- |
| DISC-001, DISC-002 | `scripts/seo-discovery.test.mjs` (`buildLlmsTxt`) and the `llms.txt` block of `scripts/check-seo.mjs` over `dist/llms.txt` | unit + contract | Pass |
| DISC-003, DISC-004 | `scripts/seo-discovery.test.mjs` (`buildSitemap`) and the sitemap block of `scripts/check-seo.mjs` over `dist/sitemap-0.xml` | unit + contract | Pass |
| DISC-005 | The crawler checks of `scripts/check-seo.mjs` over `dist/robots.txt`; live user-agent requests to the site return 200 for GPTBot, ClaudeBot, PerplexityBot, Google-Extended, Applebot-Extended, bingbot and Googlebot | contract + manual | Pass, 2026-11-09 |
| DISC-006 | The `Person` check of `scripts/check-seo.mjs` over the Spanish and English home | contract | Pass |
| DISC-007 | `npm run check:seo` registered in `npm run check` | contract | Pass |
| DISC-008, DISC-009 | `scripts/host-audit.test.mjs` (`auditHost`, `hostsFromCatalog`) | unit | Pass |
| DISC-010 | `scripts/workflows.test.mjs` guards (pinned actions, read-only permissions, no persisted credentials) over `.github/workflows/seo-audit.yml`; first live run of `node scripts/audit-hosts.mjs` on 2026-11-10 | contract + manual | Pass |
| DISC-011 | `npm run check:seo` | contract | Pass |
| DISC-014 | `scripts/host-audit.test.mjs` (extra hosts, once each) | contract | Pass |
| DISC-015 | `scripts/host-audit.test.mjs` (listed URLs must answer 200); live run of `node scripts/audit-hosts.mjs` on 2026-11-21 | contract + manual | Pass |
| DISC-016 | `scripts/host-audit.test.mjs` (http must redirect permanently to https); same live run | contract + manual | Pass |
| DISC-012, DISC-013 | `scripts/indexnow.test.mjs` (payload, host and size limits, key file content) registered in `check:seo`; dry run of `node scripts/submit-indexnow.mjs --dry-run` against the live sitemap on 2026-11-10 | unit + manual | Pass |
| SW-001 to SW-004, SW-007, HN-001 to HN-005 | `scripts/selected-work.test.mjs` tests of the same IDs (section after the hero with the four own-demo projects, case reading order and capture attributes, `story` only on selected entries and complete, no figures or claims, ten sections in the narrative order, terminal folded with its markup and script, stack strip with hidden category names, catalog rows with summary and proof in the detail, proof strip and checklist box gone and the proof sentences in the about copy, new CSS on tokens without `transition: all`) | unit | Pass: local `npm run check` 2026-10-27 (#35) |
| SW-007 (updated guards) | `scripts/portfolio-refresh.test.mjs` (HN-001 order, VIS-003 thumbnails read from `SelectedWork.astro`, VIS-008 without `ImpactMetrics`, VIS-013 proof icons in `AboutSection.astro`); `scripts/storytelling.test.mjs` (VS-001 section list, VS-010 rows); `scripts/home-clarity.test.mjs` (AVAIL-001 from `AboutSection.astro`); `scripts/post-paint.test.mjs` (PERF-011 markers from `Terminal.astro`); `scripts/performance.test.mjs` (PERF-021 without `.proof-strip`); `scripts/stack-method.test.mjs` (VS-004 strip); `scripts/card-system.test.mjs` (VP-004 `.case-media`, VP-008 `.project-row` twins); `scripts/inner-pages.test.mjs` (IP-008 row index); `scripts/visual-tokens.test.mjs` (VP-003 medium tier); `scripts/claims.test.mjs` (checklist call to action in the footer) | unit | Pass: local `npm run check` 2026-10-27 (#35) |
| SW-005, HN-006 | Home `ItemList` and the relocated sentences compared between the builds before and after the change (list in `specs/049-selected-work/tasks.md`); `npm run check:seo` and `npm run check:claims` on the built pages | manual + contract | Pass: 2026-10-27 (#35) |
| SW-006 | `scripts/selected-work.test.mjs` SW-007 test (case rules inside the no-preference block, transform and opacity only); reduced-motion probe on `/` and `/en/` | unit + manual | Pass: 2026-10-27 (#35) |
| SW-008 | CSS-002 at 30 KiB in `scripts/performance-build.test.mjs`; `npm run check:budget`; local Lighthouse 13.5 mobile and desktop on `/` and `/en/` | contract + manual | Pass: 30 030 B on `/`, 29 423 B on `/en/`; mobile 0.99 / 1.00, LCP 1.9 s, CLS 0, 2026-10-27 (#35) |
| SW-009 | axe-core 4.13 over the DevTools protocol on 11 page types at 1440 and 390 px, once per scheme | manual | Pass: 0 violations in both schemes, 2026-10-27 (#35) |
| SW-010 | Pull request #35 description (captures, document size, Lighthouse scores, `npm run check` result); merged by the owner | manual | Pass: merged 2026-10-27 |
| HN-007 | `npm run check:locales` and `scripts/localization-build.test.mjs` (English build carries the twenty new segments); English home checked at 1280 and 375 px | contract + manual | Pass: local `npm run check` 2026-10-27 (#35) |
| WK-001 to WK-004, WK-006, WK-007, WK-009, WK-012, IS-001, IS-004 | `scripts/case-pages.test.mjs` tests of the same IDs (one `work` entry per selected project and none for other projects, page anatomy in reading order, 450 to 900 Spanish words per page, one `role="img"` diagram with title, description, token classes and a Mermaid source, no case-study wording in the pages, components or styles, `trabajo` hub mapped to `work`, home cases linking their pages from the title and a closing link, no navigation entry and the bare hub redirecting to the home section, inner-page styles in their own stylesheet imported by every inner page after `site.css`, new stylesheets on tokens without `transition: all`) | unit | Pass: local `npm run check` 2026-10-27 (#37) |
| WK-005 | `npm run check:claims` and `scripts/claims.test.mjs` unchanged over `src/content/work/` | contract | Pass: local `npm run check` 2026-10-27 (#37) |
| WK-006 (retired routes) | `scripts/case-studies.test.mjs` (`npm run check:case-studies`) unchanged: no case-study page, link or wording in the built site | contract | Pass: local `npm run check` 2026-10-27 (#37) |
| WK-007 (localization) | `scripts/localization.test.mjs` (`englishPath('/trabajo/<id>/')` → `/en/work/<id>/`; SVG opt-in translation of title, desc, text and tspan with icon SVGs untouched); `npm run check:locales` (137 new reviewed segments, 0 pending) | unit + contract | Pass: local `npm run check` 2026-10-27 (#37) |
| WK-008 | `npm run check:seo` on the built pages (title and description lengths, canonical, alternates, Open Graph image, `BreadcrumbList`, `SoftwareSourceCode`, sitemap in both locales); `scripts/check-seo.mjs` counts only the document title, not an inline SVG `<title>` | contract | Pass: local `npm run check` 2026-10-27 (#37) |
| WK-010 | axe-core 4.13 over the DevTools protocol on `/`, `/en/`, the four work pages, two English work pages, a service page and an article at 1440 and 390 px, dark and paper; reduced-motion probe on `/`, `/en/`, two work pages and `/servicios/` | manual | Pass: 0 violations in both schemes, no animation under reduced motion, 2026-10-27 (#37) |
| WK-011 | Pull request #37 description (four texts and English targets, captures at 1440 and 390 px, document sizes, Lighthouse 13.5 mobile and desktop on `/trabajo/parametricad-ai/` 1.00 / 1.00, `npm run check` result); texts approved by the owner on 2026-10-27; merged by the owner | manual | Pass: merged 2026-10-27 |
| IS-001 (repointed guards) | `scripts/card-system.test.mjs` (VP-004, VP-008), `scripts/inner-pages.test.mjs` (IP-002 to IP-005), `scripts/portfolio-refresh.test.mjs` (VIS-009, VIS-011, VIS-012) read `main.css` and `inner-pages.css` for the moved rules; `scripts/performance.test.mjs` (PERF-004 asserts the chain from the home to `site.css` to `main.css` with no layout import, PERF-021 reads the later-service-group rule from `inner-pages.css`) | unit | Pass: local `npm run check` 2026-10-27 (#37) |
| IS-002 | CSS-002 at 30 KiB in `scripts/performance-build.test.mjs`; `gzip(dist/index.html)` measured before and after the split and after the home links (`specs/050-work-pages/tasks.md`) | contract + manual | Pass: 30 030 → 28 076 B after the split, 28 140 B with the links (`/en/` 27 537 B), 2026-10-27 (#37) |
| IS-003 | Captures of eleven page types at 1440 and 390 px compared pixel for pixel against a full build of `origin/main` before the split; axe on the inner pages | manual | Pass: every inner page identical, the home differs only where the links were added, 2026-10-27 (#37) |

## Installable site (specs/next-pwa-install)

| Requirement | Evidence | Kind | Result |
| :--- | :--- | :--- | :--- |
| INS-001, INS-006 | `scripts/pwa-install.test.mjs` over every rendered page of `dist/` in both languages (redirect stubs excluded) and over the published manifest and icons; `scripts/localization.test.mjs` (`englishPath('/manifest.webmanifest')` stays at the root, so English pages link the same file) | contract + unit | Pass: local `npm run check` 2026-11-13 |
| INS-002, INS-003, INS-004 | `scripts/pwa-install.test.mjs` over `public/manifest.webmanifest` and `public/icons/` (members, declared sizes, opacity and safe zone of the maskable icon) | contract | Pass: local `npm run check` 2026-11-13 |
| INS-005 | `npm run check:brand-icons` compares the committed install icons with the generator output, pixel for pixel | contract | Pass: local `npm run check` 2026-11-13 |
| INS-007 | `scripts/pwa-install.test.mjs` registered in the post-build group of `npm run check` | contract | Pass |
| INS acceptance | Chrome `Page.getInstallabilityErrors` over the DevTools protocol on `/`, `/en/` and `/servicios/` of a local build: manifest parsed, no error (the live site before the change answers `no-manifest`) | manual | Pass, 2026-11-13; the same probe on the live `/` and `/en/` after the deploy, with the manifest served as `application/manifest+json`: pass, 2026-11-14 (#93); install on Android and iOS is open (T05) |
