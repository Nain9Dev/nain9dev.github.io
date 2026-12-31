# Specification: Contact form that reaches the public inbox

Status: In progress (code and tests local; nothing is deployed or enabled until the `[H]` blockers B-032 to B-037 are done)

## Objective

Let a company write to the owner from `/contacto/` without opening a mail client or a calendar. The message arrives in the inbox behind `contact@naindev.com` and the owner answers with a normal reply. The site stays static: a separate, minimal Cloudflare Worker receives the message and relays it by email; it keeps no copy.

Today the contact page offers a call, a "copy email" button and LinkedIn. The form is a fourth way, not a replacement, and the texts the owner approved on 2026-10-30 stay as they are.

## Functional requirements (EARS)

- **CTF-001**: When the contact endpoint is configured at build time, the contact page in each locale shall show a form with the fields name, email, company (optional) and message, a privacy acknowledgement and a submit button; when it is not configured, the page shall render exactly as it does today.
- **CTF-002**: When a visitor submits a valid form, the page shall send it as JSON with `fetch`, without credentials, disable the button while the request is open and then show a confirmation in place of the form.
- **CTF-003**: If the service rejects the message or cannot be reached, then the page shall keep what the visitor typed, name the kind of problem (fields, too many attempts, service unavailable) and point to the "copy email" button as the fallback.
- **CTF-004**: When a valid message arrives, the service shall send one plain-text email to the configured destination inbox, with a sender on `naindev.com`, the visitor's address as `Reply-To` and a subject that names the site and the visitor, and shall answer 201 only after the email is accepted for delivery.
- **CTF-005**: The service shall accept only JSON from the allowed origin, enforce the field limits (name 2 to 80 characters, email up to 254 and syntactically valid, company up to 120, message 20 to 4,000), require the acknowledgement flag, reject unknown fields and reject any value that carries a line break where it would reach an email header.
- **CTF-006**: If the honeypot field is filled, then the service shall answer as if the message had been sent and send nothing.
- **CTF-007**: The service shall accept at most 5 submissions per client address and hour and relay at most 30 messages per hour in total, and shall answer 429 beyond either limit.
- **CTF-008**: The service shall keep no copy of a message, shall store only the rate-limit counters (keyed by a hash of the client address, expiring within the hour) and shall log no personal data.
- **CTF-009**: The destination inbox address shall be read from a Worker secret and shall appear in no file of this repository, in no response and in no page (MAIL-006 keeps applying to the contact page).
- **CTF-010**: When the endpoint is configured, the Content Security Policy shall allow connections to that origin only, and `form-action` shall stay `'self'`.
- **CTF-011**: The privacy policy shall describe this processing (data, purpose, legal basis, retention, processor, rights) before the endpoint is enabled in the deploy workflow; a test shall block enabling it earlier.
- **CTF-012**: The form shall meet the accessibility rules already in force (spec 033): a visible label per field, errors announced and tied to their field, focus moved to the confirmation or to the first invalid field, and full keyboard use.
- **CTF-013**: The repository shall document setup, secrets, rotation and recovery of the service and keep every secret out of the code.
- **CTF-014**: When the endpoint is configured, the home contact section shall offer a link to the form and the footer contact link shall point at it (`/contacto/#mensaje`), so a visitor reaches the form in one step from any page; the home shall carry no form, and without the endpoint both stay as they are today.
- **CTF-015**: When a challenge secret is configured, the service shall verify the challenge token of each submission with the provider, check that it was issued for the site's hostname and answer 403 without sending anything if the verification fails or cannot be completed.
- **CTF-016**: When a challenge site key is configured at build time, the contact page shall load the challenge widget only after the visitor first interacts with the form, and the Content Security Policy shall allow the provider in `script-src` and `frame-src` on the contact page only.
- **CTF-017**: The service shall accept text only: no file or attachment field exists, the email carries no HTML part and no attachment, and a message with more than 5 links is rejected as invalid.

## Security model

- **Open form, closed relay.** Anyone can submit, so the service is built so that a submission can do one thing only: deliver one plain-text email to one fixed inbox. The recipient is never taken from the request, so the form cannot be used to send mail to third parties.
- **Untrusted text.** Every field is treated as text: no HTML part in the email, header values validated against line breaks, lengths capped.
- **Abuse layers.** Challenge verified server-side (Cloudflare Turnstile), honeypot, strict schema, link cap, per-address and global rate limits, origin check, JSON-only requests, no credentials in the browser.
- **No malware path.** The form has no upload, the service refuses anything that is not the known text fields, and the email is plain text with no attachment, so nothing executable or renderable can travel through it. Links arrive as inert text; opening one is the reader's choice.
- **Data minimisation.** No database, no copy, no cookie, no tracker. The only personal data at rest is the email in the owner's inbox.
- **Known limits.** The origin check stops other websites, not scripts; rate limiting by address can be bypassed with many addresses, which is why the challenge and the global cap exist. No filter removes every unwanted message: a person can still type one by hand. The worst case is 30 unwanted plain-text emails per hour in one inbox.

## Edge cases and error handling

- The destination mailbox rejects or the send call fails: the service answers 502, the page keeps the text and offers the email fallback.
- JavaScript disabled: the form is not shown (it is revealed by script, as on the review page), so the three existing ways remain.
- A visitor mistypes their own address: the message still arrives; the owner cannot reply. No confirmation email is sent to the visitor (it would let the form send mail to arbitrary addresses).
- The endpoint variable is set but the service is down: the form shows the "service unavailable" message on submit; the rest of the page is unaffected.

## Out of scope

- A form on the home page (the home document budget is tight; the home links to the form instead, CTF-014).
- Attachments, an autoresponder to the visitor, a CRM, a newsletter opt-in, storing messages.
- An analytics event for sent messages.
- Changing section 7 of the privacy policy (CRM Backups app): its address was kept on purpose (OQ-009, resolved 2026-09-16).

## Open questions (OQ-022 to OQ-026 in `docs/11-open-questions.md`, in this order; each blocks the requirement it names)

| Question | Proposal | Blocks |
| :--- | :--- | :--- |
| Hostname of the service | `forms.naindev.com`, a custom domain of a new Worker, as `reviews.naindev.com` | CTF-010 |
| Placement and user-visible texts (Spanish, then English through the translation workflow) | A block under the three cards, drafted in `plan.md`; nothing approved on 2026-10-30 changes | CTF-001 |
| Challenge against bots | Resolved 2026-12-31: the owner asked for the form to be protected against spam, so it launches with Turnstile, loaded on first interaction (CTF-015, CTF-016) | — |
| Privacy policy text and legal basis | Draft in the runbook for the owner to approve; the legal basis is the owner's call | CTF-011 |
| Destination inbox | The verified inbox that already receives `contact@naindev.com`; kept outside the repository | CTF-009 |

## Acceptance criteria

- `node --test services/contact/test/*.test.mjs` covers CTF-004 to CTF-009, CTF-015 and CTF-017 with an in-memory mail binding and store.
- `scripts/contact-form.test.mjs` checks both build variants (with and without the endpoint) in both locales, the CSP origin and the privacy gate; `scripts/contact-page.test.mjs` keeps passing.
- An end-to-end message sent from the production page reaches the inbox and a reply goes to the visitor's address.

## Session state

- Last updated: 2026-12-31, implementation session
- Done: spec, plan, tasks and the approved ADR (branch `docs/contact-form-spec`); on `feat/contact-form`, T-002 to T-006: Worker (`services/contact`, 15 tests), form on the contact page behind `PUBLIC_CONTACT_ENDPOINT`, challenge widget behind `PUBLIC_TURNSTILE_SITE_KEY`, links from the home and the footer, CSP scoped to the contact page, English strings accepted through the translation workflow, runbook with the privacy draft, tests registered in `npm run check`.
- Verified: `npm run check` passes with the variables unset (the built site is unchanged). With both variables set, both locales build with the form, the CSP and the links. End to end in the browser against the real handler on a local HTTP server with an in-memory store and a recording mail binding: empty submit showed the four field errors and moved focus to the first field, the widget script loaded only after the first interaction, a valid message was relayed once as plain text with the visitor as `Reply-To`, the confirmation took focus, no console or CSP errors. Not verified: the real email-sending binding, the real challenge verification and delivery to the inbox (they need B-032 to B-037).
- Next: owner reviews the texts (OQ-023), confirms the hostname (OQ-022) and the inbox (OQ-026), then T-007 to T-009; T-010 closes the feature and consolidates CTF-001 to CTF-017 into `docs/10-requirements.md` and `docs/50-traceability.md`.
- Blocked: enabling the form on B-032 to B-037.
