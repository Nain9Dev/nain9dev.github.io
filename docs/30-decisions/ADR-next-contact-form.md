# ADR-next: Contact form relayed by a Cloudflare Worker

Status: Approved (owner, 2026-12-31)
Date: 2026-12-31

## Context

The contact page offers a call, a button that copies `contact@naindev.com` and LinkedIn. A company that wants to write has to leave the site and open its own mail client. The site is static (GitHub Pages behind Cloudflare), its Content Security Policy sets `form-action 'self'`, and MAIL-006 keeps the address out of the markup. Earlier third-party forms were removed: MailerLite placeholders (spec 025) and a FormSubmit relay that the CSP blocked (spec `next-blog-lead-forms`). The review intake (ADR-0010) already runs a Worker on the owner's Cloudflare account, which also routes the mail of `naindev.com`.

## Decision

Add a contact form to `/contacto/` (both locales) that posts JSON to a new, dedicated Worker in `services/contact/`:

- The Worker validates the message and relays it as one plain-text email to a single verified inbox, with the visitor's address as `Reply-To`. The recipient is fixed by a secret and never taken from the request.
- It keeps no copy of any message. Only rate-limit counters, keyed by a hash of the client address and expiring within the hour, are stored.
- The site stays static: the form renders only when `PUBLIC_CONTACT_ENDPOINT` is set at build time, and the CSP gains that single origin in `connect-src`. Without the variable the page is unchanged.
- Controls: origin check, strict schema and size limits, header-injection checks, honeypot, per-address rate limit, no personal data in logs. A challenge widget was left as an open decision; the owner settled it on 2026-12-31: the form launches with one (OQ-024).
- The form is not enabled until the owner approves the privacy policy text.

## Consequences

- A company can write in one step and the owner answers from the usual inbox with a normal reply.
- One more small public endpoint to operate, with its runbook, and a privacy policy update. No new data processor: Cloudflare is already one.
- The inbox can receive unwanted mail. The rate limit bounds it; a challenge widget can be added later without changing the contract.
- If the service is down, the visitor sees an error and the existing ways keep working.
- Part of the stack is proprietary (Workers, the email-sending binding); the handler is Web-standard JavaScript and the mail step is one replaceable function.

## Alternatives considered

- **Third-party form relay** (FormSubmit, Web3Forms, Formspree): no backend to run, but a new processor receives personal data, an access key or the address is exposed in the page, the CSP has to allow their host, and delivery depends on a free tier outside the owner's control.
- **`mailto:` form or link**: no backend, but it depends on a configured mail client and conflicts with MAIL-006 on this page.
- **A route in the review Worker**: one deployment fewer, but it mixes an open endpoint with an invite-only one and couples their secrets, limits and privacy terms.
- **Keep the page as it is**: zero cost; the copy button and the call already work. Valid if the owner prefers to avoid operating another endpoint.

## Open decisions for the owner

Approving this ADR settles the approach, not these points; they are tracked as OQ-022 to OQ-026.

- Hostname (`forms.naindev.com` proposed), placement and texts of the form, whether to start with or without a challenge widget, the privacy policy text and its legal basis, and which verified inbox receives the messages.
