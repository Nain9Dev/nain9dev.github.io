# Implementation plan: Contact form that reaches the public inbox

Status: Draft

## Flow

```mermaid
flowchart LR
    V[Visitor on /contacto/] -->|POST JSON, no credentials| W[Worker forms.naindev.com]
    W -->|origin, schema, honeypot| W
    W -->|counter by hashed address| K[(KV: rate limit only)]
    W -->|plain-text email, Reply-To visitor| M[Email sending binding]
    M --> I[Verified inbox behind contact@naindev.com]
    I -->|normal reply| V
```

## Modules

- **Service** (`services/contact/`): `src/worker.mjs`, `test/worker.test.mjs`, `wrangler.toml`. Plain Web-standard JavaScript, no runtime dependencies, same layout as `services/reviews/`. Covers CTF-004 to CTF-009.
  - `GET /v1/health` answers `{"ok":true}`.
  - `POST /v1/messages` with `{ name, email, company?, message, acknowledged, website, challenge? }`. Answers: 201 sent (also for a filled honeypot), 403 wrong origin or failed challenge, 415 not JSON, 422 invalid fields, 429 rate limited, 502 send failed. Every other route answers 404.
  - Bindings: `EMAIL` (email-sending binding with no address in `wrangler.toml`; the structured `send({ to, from, subject, text, replyTo })` call); `CONTACT` (KV namespace for the counters); `ALLOWED_ORIGIN` and `CONTACT_SENDER` as variables; `CONTACT_DESTINATION` and `TURNSTILE_SECRET` as secrets.
- **Page** (`src/pages/contacto/index.astro` and its English counterpart through the localization build): a block under the three cards, rendered only when `PUBLIC_CONTACT_ENDPOINT` is set, revealed and driven by an inline script that follows the review page (`data-state` blocks, `fetch`, no dependencies). Covers CTF-001 to CTF-003, CTF-012.
- **Policy** (`src/components/SEO.astro`): the endpoint origin joins `connect-src` only when the variable is set, next to the review origin; the challenge provider joins `script-src` and `frame-src` on the contact page only, when the site key is set. Covers CTF-010, CTF-016.
- **Entry points** (`src/components/home/ContactSection.astro`, `src/components/Footer.astro`): links to `/contacto/#mensaje` when the endpoint is configured. Covers CTF-014.
- **Privacy and runbook** (`docs/06-runbook/contact-form.md`, later `src/pages/privacidad.astro`): setup, secrets, rotation, recovery and the policy draft. Covers CTF-011, CTF-013.

## Data model changes

None. The service persists no entity; the rate-limit counters are transient keys. `docs/21-data-model.md` gains one line stating that.

## Proposed user-visible texts (Spanish; pending owner approval)

- Heading: "O escríbeme desde aquí"
- Labels: "Nombre", "Email", "Empresa (opcional)", "Mensaje"
- Acknowledgement: "He leído la política de privacidad y acepto que uses estos datos para responderme."
- Button: "Enviar mensaje"
- Confirmation: "Mensaje enviado. Te responderé por correo."
- Errors: "Revisa los campos: falta algún dato, el email no es válido o el mensaje es demasiado corto o largo." / "Has hecho demasiados intentos. Prueba de nuevo dentro de una hora." / "No he podido enviar tu mensaje. Inténtalo de nuevo o copia mi correo y escríbeme directamente."

No reply time is promised: that would be a business commitment the owner has not made.

## Key decisions

- **Decision**: a dedicated Cloudflare Worker that relays to the inbox with the platform's email-sending binding.
  - **Discarded alternatives**: a third-party form relay (FormSubmit, Web3Forms, Formspree); a `mailto:` form; a route added to the review Worker.
  - **Rationale**: Cloudflare already fronts the site, routes the mail of `naindev.com` and hosts the review Worker, so no new processor is added to the privacy policy and no third-party key or address is published. Sending to a verified destination of the account is free on every plan according to the platform documentation. A separate Worker keeps the invite-only model of the review intake untouched and lets either service be disabled alone. Spec `next-blog-lead-forms` already removed a third-party relay that the CSP blocked.
  - **ADR**: `docs/30-decisions/ADR-next-contact-form.md`, `Approved` 2026-12-31.
- **Decision**: the destination is a secret, the recipient is never part of the request, and no confirmation email goes to the visitor.
  - **Rationale**: the personal inbox stays out of a public repository (SECURITY_POLICY) and the form cannot be turned into a mail relay.
- **Decision**: the form launches with Cloudflare Turnstile (owner instruction of 2026-12-31: protect the form against spam).
  - **Discarded alternative**: honeypot and rate limits alone.
  - **Rationale**: an open form that ends in an inbox attracts automated submissions. The cost is contained: the widget script loads only on first interaction with the form, so the page load and its budget are unchanged, and the CSP widens on the contact page only. The service enforces the challenge whenever `TURNSTILE_SECRET` is set; the page renders the widget whenever `PUBLIC_TURNSTILE_SITE_KEY` is set. Enabling the endpoint without both is blocked by the runbook checklist.
- **Decision**: reach the form in one step from any page.
  - **Rationale**: the footer link and a link in the home contact section point at `/contacto/#mensaje` when the endpoint is configured; the home document gains one link, not a form.

## Points to verify at implementation time

- The email-sending API was read from the platform documentation on 2026-12-31 (structured `send()` on a `[[send_email]]` binding, errors with a `code`); it has not been exercised against the real account.
- That `naindev.com` is onboarded for sending and the inbox behind `contact@naindev.com` is a verified destination of the same account (B-013 says routing is owner-confirmed, not agent-tested).
- Whether a native rate-limiting binding fits better than KV counters; the tests fix the behaviour either way.
- How the English contact page is produced by `scripts/build-locales.mjs`, so the new strings enter `src/i18n/en-US.json` through the documented workflow.

## Test strategy

- Unit tests of the handler with an in-memory mail binding and store: happy path, each rejection, honeypot, header injection attempts, rate limit, CORS preflight, no message text in logs, destination never echoed.
- Build tests in `scripts/contact-form.test.mjs`: both variants in both locales, MAIL-006 on the built pages, CSP origin, privacy gate in the deploy workflow.
- Manual end-to-end test in production after enabling (T-010).
