import test from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../src/worker.mjs';
import { MemoryKv } from '../../reviews/test/memory-kv.mjs';

// Contact form relay. See specs/next-contact-form and docs/30-decisions/ADR-next-contact-form.md.
const ORIGIN = 'https://www.naindev.com';
const ENDPOINT = 'https://forms.example.test';
const DESTINATION = 'owner-inbox@mail.example.test';
const SENDER = 'web@naindev.com';
const CHALLENGE_SECRET = 'challenge-secret-for-tests-only';

function setup({ challenge = false } = {}) {
  const state = { time: Date.UTC(2026, 11, 31, 12, 0, 0), sent: [], sendError: null, verifications: [], verification: { success: true, hostname: 'www.naindev.com' }, verifyError: null };
  const clock = () => state.time;
  const env = {
    CONTACT: new MemoryKv(clock),
    EMAIL: {
      async send(message) {
        if (state.sendError) throw state.sendError;
        state.sent.push(message);
        return { messageId: 'test-message-id' };
      },
    },
    ALLOWED_ORIGIN: ORIGIN,
    CONTACT_DESTINATION: DESTINATION,
    CONTACT_SENDER: SENDER,
    now: clock,
    fetch: async (url, init) => {
      state.verifications.push({ url, body: JSON.parse(init.body) });
      if (state.verifyError) throw state.verifyError;
      return new Response(JSON.stringify(state.verification), { headers: { 'content-type': 'application/json' } });
    },
  };
  if (challenge) env.TURNSTILE_SECRET = CHALLENGE_SECRET;
  const call = (path, { method = 'GET', headers = {}, body, origin = ORIGIN, ip = '203.0.113.7', raw } = {}) => {
    const init = { method, headers: { 'cf-connecting-ip': ip, ...headers } };
    if (origin) init.headers.origin = origin;
    if (body !== undefined || raw !== undefined) {
      init.headers['content-type'] ??= 'application/json';
      init.body = raw ?? JSON.stringify(body);
    }
    return handle(new Request(`${ENDPOINT}${path}`, init), env);
  };
  const post = (overrides = {}, options = {}) => call('/v1/messages', { method: 'POST', body: message(overrides), ...options });
  return { state, env, call, post };
}

const message = (overrides = {}) => ({
  name: 'Laura Example',
  email: 'laura@company.example',
  company: 'Example Logistics',
  message: 'We need a second opinion on the architecture of our order service before the summer peak.',
  acknowledged: true,
  website: '',
  ...overrides,
});

async function captureConsole(run) {
  const lines = [];
  const original = {};
  for (const level of ['log', 'info', 'warn', 'error', 'debug']) {
    original[level] = console[level];
    console[level] = (...values) => lines.push(values.map(String).join(' '));
  }
  try {
    await run();
  } finally {
    Object.assign(console, original);
  }
  return lines.join('\n');
}

test('CTF-004: a valid message is relayed as one plain-text email with the visitor as Reply-To', async () => {
  const { post, state } = setup();
  const response = await post();
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal(state.sent.length, 1);

  const email = state.sent[0];
  assert.deepEqual(Object.keys(email).sort(), ['from', 'replyTo', 'subject', 'text', 'to']);
  assert.equal(email.to, DESTINATION);
  assert.equal(email.from, SENDER);
  assert.equal(email.replyTo, 'laura@company.example');
  assert.match(email.subject, /naindev\.com/);
  assert.match(email.subject, /Laura Example/);
  for (const part of ['Laura Example', 'laura@company.example', 'Example Logistics', 'second opinion on the architecture']) {
    assert.ok(email.text.includes(part), part);
  }
});

test('CTF-004: the company is optional and the message keeps its line breaks', async () => {
  const { post, state } = setup();
  const text = 'First paragraph of a real request.\n\nSecond paragraph with details.';
  const input = message({ message: text });
  delete input.company;
  assert.equal((await post({}, { body: input })).status, 201);
  assert.ok(state.sent[0].text.includes(text));
});

test('CTF-004: a failed send answers 502 and never reports success', async () => {
  const { post, state } = setup();
  state.sendError = Object.assign(new Error('recipient rejected owner-inbox@mail.example.test'), { code: 'E_DELIVERY_FAILED' });
  const response = await post();
  assert.equal(response.status, 502);
  const body = await response.text();
  assert.deepEqual(JSON.parse(body), { ok: false, error: 'send_failed' });
  assert.ok(!body.includes(DESTINATION));
});

test('CTF-005: only JSON from the allowed origin is accepted', async () => {
  const { post, call, state } = setup();
  assert.equal((await post({}, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await post({}, { origin: null })).status, 403);
  assert.equal((await post({}, { headers: { 'content-type': 'text/plain' } })).status, 415);
  assert.equal((await post({}, { headers: { 'content-type': 'application/x-www-form-urlencoded' } })).status, 415);
  assert.equal((await call('/v1/messages', { method: 'POST', raw: '{"name":' })).status, 400);
  assert.equal((await call('/v1/messages', { method: 'POST', raw: '[]' })).status, 400);
  assert.equal((await call('/v1/messages', { method: 'POST', raw: JSON.stringify(message({ message: 'x'.repeat(20000) })) })).status, 413);
  assert.equal(state.sent.length, 0);
});

test('CTF-005: field limits, the acknowledgement and unknown fields are enforced', async () => {
  const cases = [
    [{ name: 'L' }, 'name'],
    [{ name: 'x'.repeat(81) }, 'name'],
    [{ name: 42 }, 'name'],
    [{ email: 'not-an-email' }, 'email'],
    [{ email: 'two@@company.example' }, 'email'],
    [{ email: 'laura@localhost' }, 'email'],
    [{ email: `${'a'.repeat(250)}@company.example` }, 'email'],
    [{ email: 'Laura <laura@company.example>' }, 'email'],
    [{ company: 'x'.repeat(121) }, 'company'],
    [{ message: 'too short' }, 'message'],
    [{ message: 'x'.repeat(4001) }, 'message'],
    [{ acknowledged: false }, 'acknowledged'],
    [{ acknowledged: 'true' }, 'acknowledged'],
    [{ to: 'victim@elsewhere.example' }, 'to'],
    [{ subject: 'Chosen by the sender' }, 'subject'],
  ];
  for (const [overrides, field] of cases) {
    const { post, state } = setup();
    const response = await post(overrides);
    assert.equal(response.status, 422, JSON.stringify(overrides).slice(0, 60));
    const body = await response.json();
    assert.equal(body.error, 'invalid');
    assert.ok(body.fields.includes(field), `${field} is reported`);
    assert.equal(state.sent.length, 0);
  }
});

test('CTF-005: values that would break an email header are rejected', async () => {
  const injections = [
    { name: 'Laura\r\nBcc: victim@elsewhere.example' },
    { name: 'Laura\nExample' },
    { name: 'Laura\u2028Example' },
    { name: 'Laura\u0085Example' },
    { email: 'laura@company.example\r\nBcc: victim@elsewhere.example' },
    { email: 'laura@company.example, victim@elsewhere.example' },
    { company: 'Example\r\nSubject: Hijacked' },
    { message: 'A message with a null byte \u0000 in the middle of it.' },
  ];
  for (const overrides of injections) {
    const { post, state } = setup();
    assert.equal((await post(overrides)).status, 422, JSON.stringify(overrides));
    assert.equal(state.sent.length, 0);
  }
});

test('CTF-006: a filled honeypot looks successful and sends nothing', async () => {
  const { post, state, env } = setup();
  const response = await post({ website: 'https://spam.example' });
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal(state.sent.length, 0);
  assert.equal(env.CONTACT.map.size, 0, 'bots do not consume the counters');
});

test('CTF-007: at most 5 submissions per client address and hour', async () => {
  const { post, state } = setup();
  for (let i = 0; i < 5; i += 1) assert.equal((await post()).status, 201);
  const limited = await post();
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get('retry-after'), '3600');
  assert.equal((await post({}, { ip: '203.0.113.8' })).status, 201, 'another address is not affected');
  state.time += 3_600_000;
  assert.equal((await post()).status, 201, 'the limit resets with the hour');
  assert.equal(state.sent.length, 7);
});

test('CTF-007: at most 30 relayed messages per hour in total', async () => {
  const { post, state } = setup();
  for (let i = 0; i < 30; i += 1) assert.equal((await post({}, { ip: `198.51.100.${i}` })).status, 201);
  assert.equal((await post({}, { ip: '198.51.100.200' })).status, 429);
  assert.equal(state.sent.length, 30);
  state.time += 3_600_000;
  assert.equal((await post({}, { ip: '198.51.100.201' })).status, 201);
});

test('CTF-008: nothing but expiring counters is stored and no personal data is logged', async () => {
  const { post, env, state } = setup();
  const output = await captureConsole(async () => {
    assert.equal((await post()).status, 201);
    state.sendError = Object.assign(new Error('laura@company.example bounced'), { code: 'E_DELIVERY_FAILED' });
    assert.equal((await post()).status, 502);
  });
  for (const secret of ['Laura', 'laura@company.example', 'Example Logistics', 'second opinion', '203.0.113.7', DESTINATION]) {
    assert.ok(!output.includes(secret), `logs do not contain ${secret}`);
  }
  assert.ok(env.CONTACT.map.size > 0);
  for (const [key, item] of env.CONTACT.map) {
    assert.match(key, /^rl:(all|[0-9a-f]{24}):\d+$/, key);
    assert.match(item.value, /^\d+$/);
    assert.ok(item.ttl > 0 && item.ttl <= 7200, 'counters expire');
    assert.ok(!key.includes('203.0.113.7'));
  }
});

test('CTF-009: the destination comes from a secret and is never echoed', async () => {
  const { post, call, env, state } = setup();
  for (const response of [await post(), await post({ name: 'L' }), await call('/v1/health'), await call('/v1/unknown')]) {
    assert.ok(!(await response.text()).includes(DESTINATION));
  }
  env.CONTACT_DESTINATION = undefined;
  const before = state.sent.length;
  const response = await post({}, { ip: '203.0.113.9' });
  assert.equal(response.status, 503);
  assert.equal(state.sent.length, before, 'no destination, no send');
});

test('CTF-015: with a challenge secret, only a verified token issued for the site passes', async () => {
  const { post, state, env } = setup({ challenge: true });

  assert.equal((await post()).status, 403, 'missing token');
  assert.equal((await post({ challenge: '' })).status, 403, 'empty token');
  assert.equal((await post({ challenge: 'x'.repeat(2049) })).status, 422, 'oversized token');
  assert.equal(state.verifications.length, 0, 'nothing to verify yet');

  state.verification = { success: false, 'error-codes': ['invalid-input-response'] };
  const failed = await post({ challenge: 'bad-token' });
  assert.equal(failed.status, 403);
  assert.deepEqual(await failed.json(), { ok: false, error: 'challenge_failed' });

  state.verification = { success: true, hostname: 'other-site.example' };
  assert.equal((await post({ challenge: 'token-for-another-site' }, { ip: '203.0.113.20' })).status, 403, 'wrong hostname');

  state.verifyError = new Error('network down');
  assert.equal((await post({ challenge: 'token' }, { ip: '203.0.113.21' })).status, 403, 'verification unavailable fails closed');
  assert.equal(state.sent.length, 0);
  assert.equal(env.CONTACT.map.size, 0, 'failed challenges do not write counters');

  state.verifyError = null;
  state.verification = { success: true, hostname: 'www.naindev.com' };
  assert.equal((await post({ challenge: 'good-token' }, { ip: '203.0.113.22' })).status, 201);
  assert.equal(state.sent.length, 1);
  const last = state.verifications.at(-1);
  assert.equal(last.url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  assert.deepEqual(last.body, { secret: CHALLENGE_SECRET, response: 'good-token', remoteip: '203.0.113.22' });
});

test('CTF-015: without a challenge secret the token is not required', async () => {
  const { post, state } = setup();
  assert.equal((await post({ challenge: 'ignored' })).status, 201);
  assert.equal(state.verifications.length, 0);
});

test('CTF-017: text only, no attachments and at most 5 links', async () => {
  const { post, state } = setup();
  const links = (count) => `Please look at these pages before we talk: ${Array.from({ length: count }, (_, i) => `https://example.com/${i}`).join(' ')}`;
  assert.equal((await post({ message: links(5) })).status, 201);
  assert.equal((await post({ message: links(6) })).status, 422);
  assert.equal((await post({ message: 'Visit www.a.example www.b.example www.c.example www.d.example www.e.example www.f.example now' })).status, 422);
  assert.equal((await post({ attachments: [{ filename: 'invoice.exe', content: 'AAAA' }] })).status, 422);
  assert.equal((await post({ html: '<script>alert(1)</script>' })).status, 422);
  assert.equal(state.sent.length, 1);
  assert.ok(!('html' in state.sent[0]) && !('attachments' in state.sent[0]));

  const markup = '<img src=x onerror=alert(1)> is delivered as the characters typed, not as markup.';
  assert.equal((await post({ message: markup }, { ip: '203.0.113.30' })).status, 201);
  assert.ok(state.sent[1].text.includes(markup));
});

test('routes: health, preflight and everything else', async () => {
  const { call } = setup();
  const health = await call('/v1/health');
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { ok: true });
  assert.equal(health.headers.get('cache-control'), 'no-store');
  assert.equal(health.headers.get('x-content-type-options'), 'nosniff');

  const preflight = await call('/v1/messages', { method: 'OPTIONS' });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), ORIGIN);
  assert.equal(preflight.headers.get('access-control-allow-methods'), 'POST, OPTIONS');
  const foreign = await call('/v1/messages', { method: 'OPTIONS', origin: 'https://evil.example' });
  assert.equal(foreign.headers.get('access-control-allow-origin'), null);

  for (const [path, method] of [['/', 'GET'], ['/v1/messages', 'GET'], ['/v1/messages/1', 'POST'], ['/v1/admin/messages', 'GET'], ['/v1/health', 'POST']]) {
    assert.equal((await call(path, { method })).status, 404, `${method} ${path}`);
  }
});
