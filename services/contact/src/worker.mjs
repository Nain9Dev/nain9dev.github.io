// Contact form relay (specs/next-contact-form, docs/30-decisions/ADR-next-contact-form.md).
// A Cloudflare Worker using Web APIs only: no runtime dependencies, no cookies, no copy of any message.
// It can do one thing: deliver one plain-text email to one fixed inbox. The recipient never comes from the request.
// Bindings: EMAIL (send_email), CONTACT (KV namespace, rate-limit counters only), ALLOWED_ORIGIN and CONTACT_SENDER
// (variables), CONTACT_DESTINATION and TURNSTILE_SECRET (secrets).

const ADDRESS_LIMIT_PER_HOUR = 5;
const GLOBAL_LIMIT_PER_HOUR = 30;
const COUNTER_TTL_SECONDS = 7200;
const MAX_BODY_CHARACTERS = 16384;
const MAX_LINKS = 5;
const MAX_CHALLENGE_CHARACTERS = 2048;
const FIELD_LIMITS = { nameMin: 2, nameMax: 80, emailMax: 254, companyMax: 120, messageMin: 20, messageMax: 4000 };
const MESSAGE_FIELDS = new Set(['name', 'email', 'company', 'message', 'acknowledged', 'website', 'challenge']);
const CHALLENGE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

// One address, ASCII only, with a dotted domain. Display names, lists and comments are not addresses here.
const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
const LINK_PATTERN = /(?:https?:\/\/|www\.)\S+/gi;
// C0 and C1 controls plus the Unicode line and paragraph separators: none may reach an email header.
const SINGLE_LINE_FORBIDDEN = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/;
const MULTILINE_FORBIDDEN = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/;

const encoder = new TextEncoder();

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

const allowedOrigin = (env) => env.ALLOWED_ORIGIN ?? 'https://www.naindev.com';
const now = (env) => (env.now ?? Date.now)();
const clientAddress = (request) => request.headers.get('cf-connecting-ip') ?? 'unknown';

function respond(request, env, status, body, extra = {}) {
  const headers = new Headers({
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...extra,
  });
  if (body !== undefined) headers.set('content-type', 'application/json');
  const origin = request.headers.get('origin');
  if (origin && origin === allowedOrigin(env)) {
    headers.set('access-control-allow-origin', origin);
    headers.set('vary', 'Origin');
  }
  return new Response(body === undefined ? null : JSON.stringify(body), { status, headers });
}

const fail = (request, env, status, error, extra) => respond(request, env, status, { ok: false, error }, extra);

async function readJson(request, env) {
  if (!(request.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) {
    return { error: fail(request, env, 415, 'unsupported_media_type') };
  }
  const text = await request.text();
  if (text.length > MAX_BODY_CHARACTERS) return { error: fail(request, env, 413, 'too_large') };
  try {
    const value = JSON.parse(text);
    if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('not an object');
    return { value };
  } catch {
    return { error: fail(request, env, 400, 'invalid_json') };
  }
}

function cleanText(value, { min = 1, max, multiline = false }) {
  if (typeof value !== 'string') return null;
  const text = value.normalize('NFC').trim();
  if (text.length < min || text.length > max) return null;
  if ((multiline ? MULTILINE_FORBIDDEN : SINGLE_LINE_FORBIDDEN).test(text)) return null;
  return text;
}

function cleanEmail(value) {
  if (typeof value !== 'string') return null;
  const email = value.trim();
  return email.length <= FIELD_LIMITS.emailMax && EMAIL_PATTERN.test(email) ? email : null;
}

function validateMessage(input) {
  const invalid = Object.keys(input).filter((field) => !MESSAGE_FIELDS.has(field));
  const clean = {
    name: cleanText(input.name, { min: FIELD_LIMITS.nameMin, max: FIELD_LIMITS.nameMax }),
    email: cleanEmail(input.email),
    message: cleanText(input.message, { min: FIELD_LIMITS.messageMin, max: FIELD_LIMITS.messageMax, multiline: true }),
  };
  if (clean.message !== null && (clean.message.match(LINK_PATTERN) ?? []).length > MAX_LINKS) clean.message = null;
  for (const [field, value] of Object.entries(clean)) if (value === null) invalid.push(field);

  clean.company = '';
  if (input.company !== undefined && input.company !== '') {
    const company = cleanText(input.company, { max: FIELD_LIMITS.companyMax });
    if (company === null) invalid.push('company');
    else clean.company = company;
  }
  if (input.acknowledged !== true) invalid.push('acknowledged');
  if (input.challenge !== undefined && (typeof input.challenge !== 'string' || input.challenge.length > MAX_CHALLENGE_CHARACTERS)) invalid.push('challenge');
  return { invalid, clean };
}

const hourBucket = (env) => Math.floor(now(env) / 3_600_000);
const readCount = async (env, key) => Number((await env.CONTACT.get(key)) ?? 0);
const writeCount = (env, key, count) => env.CONTACT.put(key, String(count), { expirationTtl: COUNTER_TTL_SECONDS });

// Counts the attempt and reports whether this client address is over its hourly limit. Only a hash prefix is stored.
async function isAddressLimited(request, env) {
  const key = `rl:${(await sha256Hex(clientAddress(request))).slice(0, 24)}:${hourBucket(env)}`;
  const count = await readCount(env, key);
  if (count >= ADDRESS_LIMIT_PER_HOUR) return true;
  await writeCount(env, key, count + 1);
  return false;
}

// Fails closed: a missing token, a rejected token, a token issued for another site or an unreachable verifier all refuse.
async function passesChallenge(request, env, token) {
  if (typeof token !== 'string' || token === '') return false;
  try {
    const response = await (env.fetch ?? fetch)(CHALLENGE_VERIFY_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: token, remoteip: clientAddress(request) }),
    });
    const result = await response.json();
    return result.success === true && result.hostname === new URL(allowedOrigin(env)).hostname;
  } catch {
    return false;
  }
}

// The inbox owner reads this, so the labels are in Spanish.
function composeEmail(env, { name, email, company, message }) {
  const site = new URL(allowedOrigin(env)).hostname.replace(/^www\./, '');
  const text = [
    `Nombre: ${name}`,
    `Email: ${email}`,
    `Empresa: ${company || '(no indicada)'}`,
    '',
    'Mensaje:',
    message,
    '',
    '--',
    `Enviado desde el formulario de contacto de ${site}. Responde a este correo para contestar a quien lo escribe.`,
    'Los enlaces del mensaje los ha escrito el remitente: ábrelos solo si te fías de él.',
  ].join('\n');
  return { to: env.CONTACT_DESTINATION, from: env.CONTACT_SENDER, replyTo: email, subject: `[${site}] Mensaje de ${name}`, text };
}

async function receiveMessage(request, env) {
  if (request.headers.get('origin') !== allowedOrigin(env)) return fail(request, env, 403, 'forbidden');
  const parsed = await readJson(request, env);
  if (parsed.error) return parsed.error;
  const input = parsed.value;
  // Bots fill hidden fields: look successful, send nothing and leave the counters alone.
  if (typeof input.website === 'string' && input.website !== '') return respond(request, env, 201, { ok: true });

  const { invalid, clean } = validateMessage(input);
  if (invalid.length > 0) return respond(request, env, 422, { ok: false, error: 'invalid', fields: invalid });

  // The challenge runs before the counters, so traffic that fails it cannot use up the store's write quota.
  if (env.TURNSTILE_SECRET && !(await passesChallenge(request, env, input.challenge))) return fail(request, env, 403, 'challenge_failed');
  if (await isAddressLimited(request, env)) return fail(request, env, 429, 'rate_limited', { 'retry-after': '3600' });
  if (!env.EMAIL || !env.CONTACT_DESTINATION || !env.CONTACT_SENDER) return fail(request, env, 503, 'unavailable');

  const globalKey = `rl:all:${hourBucket(env)}`;
  const relayed = await readCount(env, globalKey);
  if (relayed >= GLOBAL_LIMIT_PER_HOUR) return fail(request, env, 429, 'rate_limited', { 'retry-after': '3600' });

  try {
    await env.EMAIL.send(composeEmail(env, clean));
  } catch (error) {
    // Only the platform error code is logged; its message can quote an address.
    console.error('contact send failed:', typeof error?.code === 'string' ? error.code : 'unknown');
    return fail(request, env, 502, 'send_failed');
  }
  await writeCount(env, globalKey, relayed + 1);
  return respond(request, env, 201, { ok: true });
}

export async function handle(request, env) {
  const { pathname } = new URL(request.url);
  const method = request.method;

  if (method === 'OPTIONS') {
    const headers = {};
    if (request.headers.get('origin') === allowedOrigin(env)) {
      headers['access-control-allow-methods'] = 'POST, OPTIONS';
      headers['access-control-allow-headers'] = 'content-type';
      headers['access-control-max-age'] = '600';
    }
    return respond(request, env, 204, undefined, headers);
  }

  if (pathname === '/v1/health' && method === 'GET') return respond(request, env, 200, { ok: true });
  if (pathname === '/v1/messages' && method === 'POST') return receiveMessage(request, env);
  return fail(request, env, 404, 'not_found');
}

export default { fetch: (request, env) => handle(request, env) };
