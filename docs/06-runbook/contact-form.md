# Contact form runbook

Form on the contact page that sends each message to a separate Cloudflare Worker, which relays it as one plain-text email to the owner's inbox. Decision: [ADR-next-contact-form](../30-decisions/ADR-next-contact-form.md) (`Approved` 2026-12-31). Spec and tasks: `specs/next-contact-form`.

```mermaid
flowchart LR
  Visitor[Visitor on /contacto/] -- POST JSON + challenge token --> Worker[Worker + KV counters]
  Worker -- verify token --> Turnstile[Challenge provider]
  Worker -- one plain-text email, Reply-To visitor --> Inbox[Owner inbox]
  Inbox -- normal reply --> Visitor
```

## State

Code and tests are done (`services/contact`, the contact page, the home and footer links, the CSP). **Nothing is deployed and the form is not visible**: the site renders it only when `PUBLIC_CONTACT_ENDPOINT` is set at build time, and a test keeps that variable out of the deploy workflow until blockers B-032 to B-037 are closed.

## Setup

Owner, once. The wrangler login has two accounts: set `CLOUDFLARE_ACCOUNT_ID` to the personal account id first, as in the [review intake runbook](review-intake.md).

1. **B-033** In the Cloudflare dashboard, onboard `naindev.com` for email sending and check that the inbox that will receive the messages is a verified destination address of the account.
2. **B-032** `cd services/contact`, then `npx wrangler kv namespace create CONTACT` and paste the printed id into `wrangler.toml` (replace `REPLACE_WITH_THE_NAMESPACE_ID`).
3. **B-032** `npx wrangler deploy` creates the Worker `naindev-contact` and the DNS record of its custom domain (`forms.naindev.com` unless OQ-022 says otherwise). It fails if that hostname already has a CNAME record.
4. **B-037** Dashboard > Turnstile > add a widget for `www.naindev.com`, managed mode. Keep the site key (public) and the secret key.
5. **B-034, B-037** Set the secrets (see below).
6. Check: `curl -s https://forms.naindev.com/v1/health` answers `{"ok":true}`.
7. Check the relay before touching the site. The request below has no challenge token, so it must answer 403 `challenge_failed`; that proves the challenge is enforced:

   ```sh
   curl -s -X POST https://forms.naindev.com/v1/messages -H "origin: https://www.naindev.com" -H "content-type: application/json" -d '{"name":"Relay test","email":"test@example.com","message":"Relay test sent from the runbook check.","acknowledged":true,"website":""}'
   ```

8. **B-035** Approve the privacy section (draft below) and add it to `src/pages/privacidad.astro`.
9. **B-036** Only then set both variables in the build step of `.github/workflows/deploy.yml` and update the guard in `scripts/contact-form.test.mjs` (CTF-011):

   ```yaml
   env:
     PUBLIC_CONTACT_ENDPOINT: https://forms.naindev.com
     PUBLIC_TURNSTILE_SITE_KEY: <site key>
   ```

   Never set the endpoint without the site key: the page would send no token and the Worker would refuse every message.
10. After the release, send one message from the live page (T-010) and reply to it.

## Secrets

Stored only as Worker secrets, typed into the prompt, never displayed, committed or pasted into a chat:

- `npx wrangler secret put CONTACT_DESTINATION`: the inbox that receives the messages. It never appears in the repository, in a response or in a page (CTF-009).
- `npx wrangler secret put TURNSTILE_SECRET`: the secret key of the widget. While it is unset the Worker accepts messages without a challenge, so set it before enabling the form.

`CONTACT_SENDER` and `ALLOWED_ORIGIN` are plain variables in `wrangler.toml`. The Turnstile site key is public by design.

## Rotation

- **Challenge secret:** rotate it in the Turnstile dashboard, then `npx wrangler secret put TURNSTILE_SECRET`. No release of the site is needed unless the site key changes too.
- **Destination inbox:** verify the new address in the account first, then `npx wrangler secret put CONTACT_DESTINATION`.
- **Sender or hostname:** edit `wrangler.toml`, deploy, and for a hostname change update `PUBLIC_CONTACT_ENDPOINT` in the workflow.

## Recovery

- **Unwanted mail arrives:** the Worker already caps it at 5 messages per address and 30 in total per hour. To stop it at once, remove the two variables from the deploy workflow and release (the form disappears, the other ways stay), or disable the Worker route in the dashboard (the form shows its error and points to the copy button).
- **Messages do not arrive:** `npx wrangler tail` shows `contact send failed: <code>` with the platform error code only. `E_SENDER_DOMAIN_NOT_AVAILABLE` means the domain is not onboarded for sending; `E_RECIPIENT_PLAN_RESTRICTED` or `E_RECIPIENT_NOT_ALLOWED` means the destination is not a verified address.
- **Every message answers 403:** the site key and the secret belong to different widgets, or the widget does not list `www.naindev.com`.
- **Service down:** the site is unaffected; the form shows the generic error with the email fallback.

## Privacy policy draft

For B-035, Spanish, to be reviewed by the owner. The legal basis below is a proposal, not a decision (OQ-025).

> **Formulario de contacto.** Si me escribes desde el formulario de la página de contacto, trato tu nombre, tu correo electrónico, tu empresa (si la indicas) y el texto de tu mensaje con el único fin de responderte. La base jurídica es la aplicación de medidas precontractuales a petición tuya (art. 6.1.b del RGPD). El mensaje se envía a través de un servicio alojado en Cloudflare, que actúa como encargado del tratamiento y no guarda copia: solo me lo reenvía por correo. Para evitar el uso automatizado, el formulario utiliza Cloudflare Turnstile, que comprueba datos técnicos de tu navegador sin cookies publicitarias, y un contador temporal que no almacena tu dirección IP sino un resumen irreversible durante un máximo de dos horas. Conservo tu mensaje en mi buzón el tiempo necesario para atenderlo y, si no llegamos a trabajar juntos, lo elimino en un plazo máximo de doce meses. Puedes pedirme que lo borre antes escribiéndome a la dirección de contacto.

## Known limits

- The form accepts text only. Whoever needs to send a file uses the email address.
- Email addresses with non-ASCII characters are rejected.
- The challenge and the limits stop automated traffic, not a person who types an unwanted message by hand. The email is plain text with no attachment, so such a message carries nothing executable; links arrive as text.
- The counters live in KV, which is eventually consistent, so the limits are approximate under concurrent bursts.
- Only submissions that are valid and pass the challenge write to KV (two writes each at most). The Cloudflare free plan allows 1,000 KV writes a day; if a flood used that up, the form would answer errors until 00:00 UTC and nothing else would be affected.
