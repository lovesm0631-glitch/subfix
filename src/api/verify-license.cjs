'use strict';

/**
 * /api/verify-license — Gumroad license verification for SubFix Pro.
 *
 * Runs as a Vercel Node.js function (CommonJS). The license key is checked against Gumroad's
 * /v2/licenses/verify with `increment_uses_count=false`; a valid, non-refunded purchase gets a
 * signed, http-only cookie (`sf_pro`, 1 year). Only the purchaser's e-mail and purchase id live
 * in the cookie — never the license key. The subtitle never leaves the browser; this endpoint
 * sees only the key and the product id.
 */

const { createHmac, timingSafeEqual } = require('node:crypto');

const GUMROAD_VERIFY_URL = 'https://api.gumroad.com/v2/licenses/verify';
const GUMROAD_PRODUCT_ID = process.env.GUMROAD_PRODUCT_ID || ''; // set when the Gumroad product exists
const PRO_COOKIE = 'sf_pro';
const PRO_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year
const DEFAULT_SECRET = 'subfix-pro-cookie-v1';
const MAX_KEY_LENGTH = 128;

const LICENSE_ERROR_MESSAGE = {
  ko: {
    not_found: '이 제품의 라이선스 키가 아닙니다. 키를 다시 확인하세요.',
    refunded: '환불된 구매입니다.',
    chargebacked: '지불이 취소된 구매입니다.',
    ended: '종료된 구독입니다.',
    failed: 'Gumroad에 연결하지 못했습니다. 잠시 후 다시 시도하세요.',
  },
  en: {
    not_found: 'That license key does not exist for this product.',
    refunded: 'This purchase was refunded.',
    chargebacked: 'This purchase was charged back.',
    ended: 'This subscription has ended.',
    failed: 'Could not reach Gumroad. Please try again in a moment.',
  },
};

function proSecret() {
  return process.env.PRO_COOKIE_SECRET || DEFAULT_SECRET;
}

function b64url(text) {
  return Buffer.from(text, 'utf8').toString('base64url');
}

function hmac(raw) {
  return createHmac('sha256', proSecret()).update(raw).digest('base64url');
}

function signProToken(payload, now = Date.now()) {
  const data = {
    v: 1,
    email: payload.email || '',
    pid: payload.purchaseId || '',
    exp: now + PRO_COOKIE_MAX_AGE * 1000,
  };
  const raw = b64url(JSON.stringify(data));
  return `${raw}.${hmac(raw)}`;
}

function readProToken(token, now = Date.now()) {
  if (!token || typeof token !== 'string') return { pro: false };
  const dot = token.lastIndexOf('.');
  if (dot <= 0) return { pro: false };
  const raw = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = hmac(raw);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { pro: false };
  try {
    const data = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
    if (!data || data.v !== 1) return { pro: false };
    if (typeof data.exp !== 'number' || data.exp < now) return { pro: false };
    return { pro: true, email: data.email || undefined, expiresAt: data.exp };
  } catch {
    return { pro: false };
  }
}

function isPurchaseActive(purchase) {
  if (!purchase || typeof purchase !== 'object') return { active: false, reason: 'not_found' };
  if (purchase.refunded) return { active: false, reason: 'refunded' };
  if (purchase.chargebacked || purchase.disputed) return { active: false, reason: 'chargebacked' };
  if (purchase.subscription_ended_at) return { active: false, reason: 'ended' };
  return { active: true };
}

function reasonFromMessage(message, status) {
  const text = typeof message === 'string' ? message.toLowerCase() : '';
  if (text.includes('refund')) return 'refunded';
  if (text.includes('chargeback') || text.includes('charge back') || text.includes('dispute')) {
    return 'chargebacked';
  }
  if (text.includes('ended') || text.includes('expired')) return 'ended';
  if (status >= 500) return 'failed';
  return 'not_found';
}

/**
 * Calls Gumroad /v2/licenses/verify and maps the answer to a verdict.
 * @param {{ licenseKey?: string, productId?: string, fetchImpl?: Function, endpoint?: string }} [options]
 */
async function verifyLicense({ licenseKey, productId, fetchImpl, endpoint } = {}) {
  const key = String(licenseKey || '').trim();
  // Resolved per call so a late-configured environment variable still applies.
  const pid = productId || process.env.GUMROAD_PRODUCT_ID || GUMROAD_PRODUCT_ID;
  if (!key || !pid) return { valid: false, reason: 'not_found' };

  const body = new URLSearchParams({
    product_id: pid,
    license_key: key,
    increment_uses_count: 'false',
  });

  const doFetch = fetchImpl || fetch;
  let res;
  try {
    res = await doFetch(endpoint || GUMROAD_VERIFY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: body.toString(),
      cache: 'no-store',
    });
  } catch {
    return { valid: false, reason: 'failed' };
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  const payload = data || {};
  if (!res.ok || !payload.success) {
    return { valid: false, reason: reasonFromMessage(payload.message, res.status) };
  }

  const state = isPurchaseActive(payload.purchase);
  if (!state.active) return { valid: false, reason: state.reason };

  return {
    valid: true,
    email: payload.purchase && payload.purchase.email,
    purchaseId: payload.purchase && payload.purchase.id,
    productName: payload.purchase && payload.purchase.product_name,
  };
}

/* ------------------------------- http plumbing ------------------------------ */

function readCookie(header, name) {
  if (!header) return undefined;
  const found = String(header)
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${name}=`));
  if (!found) return undefined;
  try {
    return decodeURIComponent(found.slice(name.length + 1));
  } catch {
    return undefined;
  }
}

function cookieHeader(value, maxAge) {
  const parts = [
    `${PRO_COOKIE}=${value === null ? '' : encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ];
  if (process.env.NODE_ENV === 'production' || process.env.VERCEL) parts.push('Secure');
  return parts.join('; ');
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return {};
  }
}

function send(res, status, payload, extraHeaders = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [k, v] of Object.entries(extraHeaders)) res.setHeader(k, v);
  res.end(JSON.stringify(payload));
}

function langFrom(req) {
  const header = String((req.headers && req.headers['accept-language']) || '');
  return /^en|[,;]\s*en/i.test(header) ? 'en' : 'ko';
}

async function handler(req, res) {
  const method = (req.method || 'GET').toUpperCase();

  if (method === 'GET') {
    const state = readProToken(readCookie(req.headers && req.headers.cookie, PRO_COOKIE));
    return send(res, 200, { ok: true, pro: !!state.pro, email: state.email || null });
  }

  if (method === 'DELETE') {
    return send(res, 200, { ok: true, pro: false }, { 'Set-Cookie': cookieHeader(null, 0) });
  }

  if (method !== 'POST') {
    res.setHeader('Allow', 'GET, POST, DELETE');
    return send(res, 405, { ok: false, error: 'method_not_allowed' });
  }

  const body = await readJsonBody(req);
  const key = String((body && (body.key || body.license_key)) || '').trim();
  const lang = langFrom(req);
  const messages = LICENSE_ERROR_MESSAGE[lang];

  if (!key) return send(res, 400, { ok: false, pro: false, error: 'empty' });
  if (key.length > MAX_KEY_LENGTH) {
    return send(res, 422, {
      ok: false,
      pro: false,
      error: 'not_found',
      message: messages.not_found,
    });
  }

  // Opt-in test key for end-to-end checks of the unlock path. Only active when the hosting
  // environment sets PRO_TEST_KEY; never enabled by default and never in production.
  const testKey = process.env.PRO_TEST_KEY;
  if (testKey && key === testKey) {
    const token = signProToken({ email: 'test@subfix.app', purchaseId: 'test' });
    return send(
      res,
      200,
      { ok: true, pro: true, email: 'test@subfix.app', test: true },
      { 'Set-Cookie': cookieHeader(token, PRO_COOKIE_MAX_AGE) }
    );
  }

  const verdict = await verifyLicense({ licenseKey: key });
  if (!verdict.valid) {
    const reason = verdict.reason || 'not_found';
    return send(
      res,
      reason === 'failed' ? 502 : 422,
      { ok: false, pro: false, error: reason, message: messages[reason] }
    );
  }

  const token = signProToken({ email: verdict.email, purchaseId: verdict.purchaseId });
  return send(
    res,
    200,
    { ok: true, pro: true, email: verdict.email || null },
    { 'Set-Cookie': cookieHeader(token, PRO_COOKIE_MAX_AGE) }
  );
}

module.exports = handler;
module.exports.verifyLicense = verifyLicense;
module.exports.isPurchaseActive = isPurchaseActive;
module.exports.signProToken = signProToken;
module.exports.readProToken = readProToken;
module.exports.readCookie = readCookie;
module.exports.PRO_COOKIE = PRO_COOKIE;
module.exports.GUMROAD_PRODUCT_ID = GUMROAD_PRODUCT_ID;
