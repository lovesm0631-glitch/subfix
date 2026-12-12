import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const api = require('../src/api/verify-license.cjs');

const {
  verifyLicense,
  isPurchaseActive,
  signProToken,
  readProToken,
  readCookie,
  PRO_COOKIE,
} = api;

/* ------------------------------- token signing ------------------------------ */

test('signed Pro token round-trips and carries only e-mail and purchase id', () => {
  const token = signProToken({ email: 'buyer@example.com', purchaseId: 'abc123' });
  const parsed = readProToken(token);
  assert.equal(parsed.pro, true);
  assert.equal(parsed.email, 'buyer@example.com');
  const payload = JSON.parse(Buffer.from(token.split('.')[0], 'base64url').toString('utf8'));
  assert.deepEqual(Object.keys(payload).sort(), ['email', 'exp', 'pid', 'v']);
  assert.ok(!JSON.stringify(payload).includes('LICENSE-KEY'));
});

test('a tampered signature or payload is rejected', () => {
  const token = signProToken({ email: 'a@b.c', purchaseId: 'p1' });
  const [raw, sig] = token.split('.');
  assert.equal(readProToken(`${raw}.${sig.slice(0, -2)}xx`).pro, false);
  const forged = Buffer.from(JSON.stringify({ v: 1, email: 'evil@x.y', pid: 'p', exp: Date.now() + 1e9 })).toString('base64url');
  assert.equal(readProToken(`${forged}.${sig}`).pro, false);
});

test('an expired token is rejected', () => {
  const token = signProToken({ email: 'a@b.c', purchaseId: 'p1' }, Date.now() - 400 * 24 * 3600 * 1000);
  assert.equal(readProToken(token).pro, false);
  assert.equal(readProToken('').pro, false);
  assert.equal(readProToken(null).pro, false);
});

test('a token signed with another secret is rejected', () => {
  const token = signProToken({ email: 'a@b.c', purchaseId: 'p1' });
  process.env.PRO_COOKIE_SECRET = 'a-different-secret';
  try {
    assert.equal(readProToken(token).pro, false);
  } finally {
    delete process.env.PRO_COOKIE_SECRET;
  }
  assert.equal(readProToken(token).pro, true);
});

test('readCookie finds the cookie among others', () => {
  assert.equal(readCookie('a=1; sf_pro=xyz; b=2', PRO_COOKIE), 'xyz');
  assert.equal(readCookie('a=1', PRO_COOKIE), undefined);
  assert.equal(readCookie(undefined, PRO_COOKIE), undefined);
});

/* ------------------------------ purchase states ----------------------------- */

test('refunded, charged-back and ended purchases are inactive', () => {
  assert.equal(isPurchaseActive({ refunded: true }).reason, 'refunded');
  assert.equal(isPurchaseActive({ chargebacked: true }).reason, 'chargebacked');
  assert.equal(isPurchaseActive({ disputed: true }).reason, 'chargebacked');
  assert.equal(isPurchaseActive({ subscription_ended_at: '2026-01-01' }).reason, 'ended');
  assert.equal(isPurchaseActive({ refunded: true, chargebacked: true }).active, false);
});

test('a normal purchase is active', () => {
  assert.equal(isPurchaseActive({ email: 'a@b.c', id: 'p1' }).active, true);
  assert.equal(isPurchaseActive(null).active, false);
});

/* ------------------------------- Gumroad verify ----------------------------- */

function stubFetch(payload, { status = 200, capture } = {}) {
  return async (url, init) => {
    if (capture) {
      capture.url = url;
      capture.body = init.body;
      capture.init = init;
    }
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => payload,
    };
  };
}

test('a valid purchase verifies and sends increment_uses_count=false', async () => {
  const capture = {};
  const verdict = await verifyLicense({
    licenseKey: 'KEY-1',
    productId: 'prod_1',
    fetchImpl: stubFetch(
      { success: true, purchase: { email: 'buyer@example.com', id: 'sale_1', product_name: 'SubFix Pro — Lifetime' } },
      { capture }
    ),
  });
  assert.deepEqual(verdict, {
    valid: true,
    email: 'buyer@example.com',
    purchaseId: 'sale_1',
    productName: 'SubFix Pro — Lifetime',
  });
  const body = new URLSearchParams(capture.body);
  assert.equal(body.get('product_id'), 'prod_1');
  assert.equal(body.get('license_key'), 'KEY-1');
  assert.equal(body.get('increment_uses_count'), 'false');
  assert.equal(capture.url, 'https://api.gumroad.com/v2/licenses/verify');
  assert.equal(capture.init.method, 'POST');
});

test('an unknown key maps to not_found', async () => {
  const verdict = await verifyLicense({
    licenseKey: 'NOPE',
    productId: 'prod_1',
    fetchImpl: stubFetch({ success: false, message: 'That license does not exist for the provided product.' }, { status: 404 }),
  });
  assert.deepEqual(verdict, { valid: false, reason: 'not_found' });
});

test('refunded and charged-back purchases are rejected', async () => {
  const refunded = await verifyLicense({
    licenseKey: 'K',
    productId: 'p',
    fetchImpl: stubFetch({ success: true, purchase: { refunded: true, email: 'a@b.c', id: 's' } }),
  });
  assert.deepEqual(refunded, { valid: false, reason: 'refunded' });

  const charged = await verifyLicense({
    licenseKey: 'K',
    productId: 'p',
    fetchImpl: stubFetch({ success: true, purchase: { chargebacked: true } }),
  });
  assert.deepEqual(charged, { valid: false, reason: 'chargebacked' });
});

test('a Gumroad outage maps to failed, not to a valid license', async () => {
  const failed = await verifyLicense({
    licenseKey: 'K',
    productId: 'p',
    fetchImpl: stubFetch({ message: 'server error' }, { status: 500 }),
  });
  assert.deepEqual(failed, { valid: false, reason: 'failed' });

  const thrown = await verifyLicense({
    licenseKey: 'K',
    productId: 'p',
    fetchImpl: async () => {
      throw new Error('network down');
    },
  });
  assert.deepEqual(thrown, { valid: false, reason: 'failed' });
});

test('an empty license key never validates anything', async () => {
  let called = false;
  const verdict = await verifyLicense({
    licenseKey: '',
    productId: 'prod_1',
    fetchImpl: async () => {
      called = true;
      return { ok: true, status: 200, json: async () => ({ success: true }) };
    },
  });
  assert.deepEqual(verdict, { valid: false, reason: 'not_found' });
  assert.equal(called, false, 'Gumroad must not be called without a key');
});

/* ---------------------------------- handler --------------------------------- */

function mockReq({ method = 'GET', cookie, body, lang = 'ko' } = {}) {
  const chunks = body === undefined ? [] : [Buffer.from(JSON.stringify(body))];
  return {
    method,
    headers: {
      cookie,
      'accept-language': lang === 'ko' ? 'ko-KR,ko;q=0.9' : 'en-US,en;q=0.9',
    },
    body: undefined,
    async *[Symbol.asyncIterator]() {
      for (const c of chunks) yield c;
    },
  };
}

function mockRes() {
  return {
    statusCode: 0,
    headers: {},
    body: '',
    setHeader(k, v) {
      this.headers[k.toLowerCase()] = v;
    },
    end(chunk) {
      this.body = chunk;
    },
    json() {
      return JSON.parse(this.body);
    },
  };
}

test('GET without a cookie reports the free tier', async () => {
  const res = mockRes();
  await api(mockReq(), res);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json(), { ok: true, pro: false, email: null });
});

test('GET with a signed cookie reports Pro without needing Gumroad', async () => {
  const token = signProToken({ email: 'buyer@example.com', purchaseId: 'sale_1' });
  const res = mockRes();
  await api(mockReq({ cookie: `a=1; ${PRO_COOKIE}=${encodeURIComponent(token)}` }), res);
  assert.deepEqual(res.json(), { ok: true, pro: true, email: 'buyer@example.com' });
});

test('DELETE clears the cookie', async () => {
  const res = mockRes();
  await api(mockReq({ method: 'DELETE' }), res);
  assert.equal(res.statusCode, 200);
  assert.match(res.headers['set-cookie'], /sf_pro=;.*Max-Age=0/);
  assert.deepEqual(res.json(), { ok: true, pro: false });
});

test('POST with an empty key answers 400', async () => {
  const res = mockRes();
  await api(mockReq({ method: 'POST', body: {} }), res);
  assert.equal(res.statusCode, 400);
});

test('POST with a key that Gumroad rejects answers 422 and sets no cookie', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: false,
    status: 404,
    json: async () => ({ success: false, message: 'That license does not exist for the provided product.' }),
  });
  try {
    const res = mockRes();
    await api(mockReq({ method: 'POST', body: { key: 'AAAA-BBBB-CCCC' }, lang: 'en' }), res);
    assert.equal(res.statusCode, 422);
    assert.equal(res.json().error, 'not_found');
    assert.match(res.json().message, /does not exist/);
    assert.equal(res.headers['set-cookie'], undefined);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('POST with an over-long key answers 422 without calling Gumroad', async () => {
  const res = mockRes();
  await api(mockReq({ method: 'POST', body: { key: 'A'.repeat(200) } }), res);
  assert.equal(res.statusCode, 422);
  assert.equal(res.headers['set-cookie'], undefined);
});

test('the opt-in test key unlocks only when PRO_TEST_KEY is set', async () => {
  process.env.PRO_TEST_KEY = 'SF-TEST-KEY-2026';
  try {
    const res = mockRes();
    await api(mockReq({ method: 'POST', body: { key: 'SF-TEST-KEY-2026' } }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.json().test, true);
    assert.match(res.headers['set-cookie'], /HttpOnly/);
    const cookie = decodeURIComponent(/sf_pro=([^;]+)/.exec(res.headers['set-cookie'])[1]);
    assert.equal(readProToken(cookie).pro, true);
  } finally {
    delete process.env.PRO_TEST_KEY;
  }
  const res2 = mockRes();
  await api(mockReq({ method: 'POST', body: { key: 'SF-TEST-KEY-2026' } }), res2);
  assert.equal(res2.statusCode, 422);
});

test('unsupported methods answer 405', async () => {
  const res = mockRes();
  await api(mockReq({ method: 'PUT' }), res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, 'GET, POST, DELETE');
});

test('a verified purchase sets an http-only cookie without the license key', async () => {
  const originalFetch = globalThis.fetch;
  process.env.GUMROAD_PRODUCT_ID = 'prod_test';
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({ success: true, purchase: { email: 'buyer@example.com', id: 'sale_9' } }),
  });
  try {
    const res = mockRes();
    await api(mockReq({ method: 'POST', body: { key: 'SECRET-LICENSE-KEY' } }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.json().pro, true);
    const setCookie = res.headers['set-cookie'];
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Lax/);
    assert.match(setCookie, /Max-Age=31536000/);
    assert.ok(!setCookie.includes('SECRET-LICENSE-KEY'), 'the license key must never be stored in the cookie');
    const cookie = decodeURIComponent(/sf_pro=([^;]+)/.exec(setCookie)[1]);
    assert.equal(readProToken(cookie).email, 'buyer@example.com');
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.GUMROAD_PRODUCT_ID;
  }
});
