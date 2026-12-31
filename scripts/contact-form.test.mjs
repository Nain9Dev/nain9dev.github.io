import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

// Contact form on the contact page, its entry points and its Content Security Policy.
// See specs/next-contact-form (CTF-001 to CTF-003, CTF-010 to CTF-012, CTF-014, CTF-016).
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (file) => readFile(join(ROOT, file), 'utf8');
const PAGE = 'src/pages/contacto/index.astro';
const inlineScript = (page) => page.slice(page.indexOf('<script is:inline>'));

test('CTF-001: the form is rendered only when the endpoint is configured', async () => {
  const page = await read(PAGE);
  assert.match(page, /const contactEndpoint = import\.meta\.env\.PUBLIC_CONTACT_ENDPOINT/);
  assert.match(page, /\{contactEndpoint && \(\s*<section class="contact-form" id="mensaje" data-contact-form/);
  assert.equal(page.match(/\{contactEndpoint && \(/g)?.length, 3, 'markup, styles and script are all behind the endpoint');
  assert.match(page, /data-contact-form[^>]*\bhidden\b/, 'shown by script, so the page is unchanged without JavaScript');
  for (const [name, type] of [['name', 'text'], ['email', 'email'], ['company', 'text']]) {
    assert.match(page, new RegExp(`<input id="contact-${name}" name="${name}" type="${type}"`), name);
  }
  assert.match(page, /<textarea id="contact-message" name="message"/);
  assert.match(page, /name="acknowledged" type="checkbox" required/);
  assert.match(page, /href="\/privacidad\/"/, 'the acknowledgement links the privacy policy');
  assert.match(page, /<button class="button button-primary" type="submit">/);
  assert.match(page, /data-copy-email/, 'the existing ways stay on the page');
});

test('CTF-002, CTF-003: the form posts JSON without credentials and reports each outcome', async () => {
  const page = await read(PAGE);
  const script = inlineScript(page);
  assert.match(script, /fetch\(endpoint \+ '\/v1\/messages'/);
  assert.equal(script.match(/credentials: 'omit'/g)?.length, 1, 'no cookies are sent');
  assert.match(script, /'content-type': 'application\/json'/);
  assert.match(script, /button\.disabled = true/);
  for (const state of ['error-fields', 'error-rate', 'error-challenge', 'error', 'success']) {
    assert.match(page, new RegExp(`data-state="${state}"`), state);
  }
  assert.doesNotMatch(script, /form\.reset\(|\.value = ''/, 'what the visitor typed is kept after an error');
  assert.match(page, /data-state="error"[^>]*>[^<]*copia mi correo/, 'the generic error points to the email fallback');
});

test('CTF-012: every field has a label, its own error and an announced status', async () => {
  const page = await read(PAGE);
  for (const name of ['name', 'email', 'company', 'message']) {
    assert.match(page, new RegExp(`<label for="contact-${name}">`), `${name} label`);
  }
  for (const name of ['name', 'email', 'message', 'acknowledged']) {
    assert.match(page, new RegExp(`aria-describedby="contact-${name}-error[ "]`), `${name} is tied to its error`);
    assert.match(page, new RegExp(`id="contact-${name}-error" data-error-for="${name}" hidden`), `${name} error`);
  }
  assert.match(page, /data-form-status role="alert"/);
  assert.match(page, /data-state="success"[^>]*role="status"[^>]*tabindex="-1"/, 'the confirmation can take focus');
  const script = inlineScript(page);
  assert.match(script, /aria-invalid/);
  assert.match(script, /\.focus\(\)/);
  for (const [name, limit] of [['name', 80], ['email', 254], ['company', 120], ['message', 4000]]) {
    assert.match(page, new RegExp(`name="${name}"[^>]*maxlength="${limit}"`), `${name} length`);
  }
});

test('CTF-006, CTF-017: honeypot, text only and no HTML injection', async () => {
  const page = await read(PAGE);
  assert.match(page, /class="contact-trap" aria-hidden="true"/);
  assert.match(page, /name="website"[^>]*tabindex="-1"[^>]*autocomplete="off"/, 'honeypot field');
  assert.doesNotMatch(page, /type="file"|enctype=|multipart/, 'the form cannot upload anything');
  assert.doesNotMatch(page, /<form[^>]*\baction=/, 'the form only posts through fetch');
  assert.doesNotMatch(inlineScript(page), /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(/);
  assert.doesNotMatch(page, /contact@naindev\.com|mailto:/, 'the address stays out of the markup (MAIL-006)');
});

test('CTF-016: the challenge widget loads on first interaction only', async () => {
  const page = await read(PAGE);
  assert.match(page, /const challengeSiteKey = import\.meta\.env\.PUBLIC_TURNSTILE_SITE_KEY/);
  assert.doesNotMatch(page, /<script[^>]*src=/, 'no script tag in the markup: nothing is fetched at page load');
  const script = inlineScript(page);
  assert.match(script, /addEventListener\('focusin', loadChallenge, \{ once: true \}\)/);
  assert.match(script, /https:\/\/challenges\.cloudflare\.com\/turnstile\/v0\/api\.js\?render=explicit/);
  assert.match(script, /payload\.challenge = challengeToken/);
});

test('CTF-010, CTF-016: the Content Security Policy opens only what the contact page needs', async () => {
  const seo = await read('src/components/SEO.astro');
  assert.match(seo, /const contactEndpoint = import\.meta\.env\.PUBLIC_CONTACT_ENDPOINT/);
  assert.match(seo, /const onContactPage = Astro\.url\.pathname\.replace\(\/\\\/\$\/, ''\) === '\/contacto'/);
  assert.match(seo, /\.\.\.\(contactEndpoint && onContactPage \? \[new URL\(contactEndpoint\)\.origin\] : \[\]\)/);
  assert.match(seo, /const challengeSource = contactEndpoint && challengeSiteKey && onContactPage \? 'https:\/\/challenges\.cloudflare\.com' : ''/);
  assert.match(seo, /frame-src \$\{challengeSource \|\| "'none'"\}/, 'frames stay closed everywhere else');
  assert.match(seo, /form-action 'self'/, 'the form posts through fetch, so form-action stays closed');
  assert.match(seo, /\.\.\.\(reviewsEndpoint \? \[new URL\(reviewsEndpoint\)\.origin\] : \[\]\)/, 'the review origin is untouched');
});

test('CTF-014: the home and the footer lead to the form when it exists', async () => {
  const home = await read('src/components/home/ContactSection.astro');
  assert.match(home, /const contactEndpoint = import\.meta\.env\.PUBLIC_CONTACT_ENDPOINT/);
  assert.match(home, /\{contactEndpoint && <a class="button button-outline" href="\/contacto\/#mensaje">Escribirme un mensaje<\/a>\}/);
  assert.doesNotMatch(home, /<form|<input|<textarea/, 'the home carries no form');
  const footer = await read('src/components/Footer.astro');
  assert.match(footer, /\{contactEndpoint \? <a href="\/contacto\/#mensaje">Escribirme un mensaje<\/a> : <a href="\/contacto\/">Escribirme un mensaje<\/a>\}/);
});

test('CTF-011: enabling the endpoint requires an approved privacy section', async () => {
  const spec = await read('specs/next-contact-form/spec.md');
  assert.match(spec, /privacy policy shall describe this processing/);
  const blockers = await read('docs/41-blockers.md');
  assert.match(blockers, /\| B-035 \| `\[H\]` \| Approved privacy policy section for the contact form/);
  const workflow = await read('.github/workflows/deploy.yml');
  assert.doesNotMatch(workflow, /PUBLIC_CONTACT_ENDPOINT|PUBLIC_TURNSTILE_SITE_KEY/, 'not enabled in production until B-032 to B-037 are done');
});

test('CTF-013: the service is documented and declares no secret', async () => {
  const runbook = await read('docs/06-runbook/contact-form.md');
  for (const heading of ['## Setup', '## Secrets', '## Rotation', '## Recovery', '## Privacy policy draft']) assert.ok(runbook.includes(heading), heading);
  const config = await read('services/contact/wrangler.toml');
  assert.doesNotMatch(config, /CONTACT_DESTINATION\s*=|TURNSTILE_SECRET\s*=|destination_address/, 'the inbox and the challenge secret are not in the repository');
  assert.match(config, /\[\[send_email\]\]\s*name = "EMAIL"/);
  assert.match(config, /workers_dev = false/);
});
