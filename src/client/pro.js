// Pro license state and the license-key modal for SubFix.
// The key never reaches page storage: /api/verify-license checks it with Gumroad and answers
// with a signed, http-only cookie (sf_pro). This module keeps a boolean and the purchaser's
// e-mail for display only.

const CFG = window.__SF_I18N__ || {};
const LANG = CFG.lang === 'en' ? 'en' : 'ko';
export const PRO_BUY_URL = CFG.buyUrl || 'https://hongsam0.gumroad.com/l/subfix-pro';
const API = '/api/verify-license';

const nf = (n) => Number(n || 0).toLocaleString(LANG === 'ko' ? 'ko-KR' : 'en-US');

const TXT = {
  ko: {
    badge: 'Pro',
    badgeOn: 'Pro ✓',
    title: 'SubFix Pro',
    lead: '라이선스 키를 입력하면 이 브라우저에서 30큐 제한이 사라집니다.',
    reasons: {
      cues: (d) =>
        `무료는 앞 30큐까지 저장해요.${d && d.n ? ` 지금 ${nf(d.n)}큐입니다.` : ''} Pro는 전체 자막을 고치고 SRT·VTT·TXT로 한 번에 바꿉니다.`,
      convert: (d) =>
        `무료는 앞 30큐까지 변환해요.${d && d.n ? ` 지금 ${nf(d.n)}큐가 더 있습니다.` : ''} Pro는 30큐를 넘는 파일도 전체 변환합니다.`,
      export: () => '전체 파일 내려받기는 Pro예요. 30큐를 넘는 자막도 원본 그대로 받을 수 있습니다.',
      generic: () => '이 기능은 Pro 라이선스로 열립니다. 무료 기능은 그대로 쓸 수 있어요.',
    },
    keeps: '지금까지 고친 자막은 그대로 남습니다.',
    perks: ['30큐 제한 없이 전체 보정', '큰 자막 파일 전체 변환', 'SRT·VTT·TXT 무제한 내려받기'],
    keyLabel: '라이선스 키',
    placeholder: '예: 0A1B2C3D-4E5F6A7B-8C9D0E1F-2A3B4C5D',
    unlock: 'Pro 활성화',
    unlocking: '확인 중…',
    buy: 'Gumroad에서 구매 ($9 · 평생)',
    haveNoKey: '아직 키가 없나요?',
    logout: '이 브라우저에서 Pro 해제',
    close: '닫기',
    freeNote: '무료로도 앞 30큐는 보정하고 내려받을 수 있어요. Pro는 30큐를 넘는 파일을 위한 선택입니다.',
    keyNote: '구매 메일의 키를 붙여넣으세요. 키는 저장하지 않고 구매 여부만 확인합니다.',
    unlocked: 'Pro가 켜졌습니다. 이제 전체 자막을 저장할 수 있어요.',
    loggedOut: '이 브라우저에서 Pro를 해제했습니다. 구매한 라이선스는 그대로입니다.',
    proNow: 'Pro 활성화됨',
    proEmail: '구매 계정',
    proScope: '이 브라우저에서 평생 사용',
    next: '자막 계속 보기',
    errors: {
      empty: '라이선스 키를 입력하세요.',
      not_found: '이 제품의 라이선스 키가 아닙니다. 키를 다시 확인하세요.',
      refunded: '환불된 구매입니다.',
      chargebacked: '지불이 취소된 구매입니다.',
      ended: '종료된 구독입니다.',
      failed: 'Gumroad에 연결하지 못했습니다. 잠시 후 다시 시도하세요.',
      network: '네트워크 오류가 발생했습니다. 잠시 후 다시 시도하세요.',
    },
  },
  en: {
    badge: 'Pro',
    badgeOn: 'Pro ✓',
    title: 'SubFix Pro',
    lead: 'Enter your license key to lift the 30-cue limit in this browser.',
    reasons: {
      cues: (d) =>
        `The free plan saves the first 30 cues.${d && d.n ? ` This file has ${nf(d.n)} cues.` : ''} Pro repairs the whole file and converts SRT, VTT and TXT.`,
      convert: (d) =>
        `Free converts the first 30 cues.${d && d.n ? ` ${nf(d.n)} more are waiting.` : ''} Pro converts files longer than 30 cues.`,
      export: () => 'Downloading the whole file is Pro — every cue, exactly as repaired.',
      generic: () => 'This feature comes with a Pro license. The free features keep working.',
    },
    keeps: 'The subtitle you just repaired stays exactly as it is.',
    perks: ['Repair every cue, not just 30', 'Convert long files whole', 'Unlimited SRT/VTT/TXT downloads'],
    keyLabel: 'License key',
    placeholder: 'e.g. 0A1B2C3D-4E5F6A7B-8C9D0E1F-2A3B4C5D',
    unlock: 'Unlock Pro',
    unlocking: 'Checking…',
    buy: 'Buy on Gumroad ($9 lifetime)',
    haveNoKey: 'No key yet?',
    logout: 'Turn off Pro on this browser',
    close: 'Close',
    freeNote: 'Free repairs and saves the first 30 cues. Pro is for longer files.',
    keyNote: 'Paste the key from your purchase email. It is never stored — only the purchase is checked.',
    unlocked: 'Pro is on. You can save the whole file now.',
    loggedOut: 'Pro is off on this browser. Your license is unchanged.',
    proNow: 'Pro activated',
    proEmail: 'Purchased with',
    proScope: 'Lifetime use in this browser',
    next: 'Back to subtitles',
    errors: {
      empty: 'Enter your license key.',
      not_found: 'That key does not match this product. Check the key and try again.',
      refunded: 'This purchase was refunded.',
      chargebacked: 'This purchase was charged back.',
      ended: 'This subscription has ended.',
      failed: 'Could not reach Gumroad. Try again in a moment.',
      network: 'Network error. Try again in a moment.',
    },
  },
};
const t = TXT[LANG];

const state = { pro: false, email: null, ready: false };
const listeners = new Set();

export function isPro() {
  return state.pro;
}
export function proEmail() {
  return state.email;
}
export function onProChange(fn) {
  listeners.add(fn);
  if (state.ready) fn(state.pro, state.email);
  return () => listeners.delete(fn);
}
function emit() {
  for (const fn of listeners) {
    try {
      fn(state.pro, state.email);
    } catch {
      /* one broken listener must not stop the others */
    }
  }
}

let modal = null;

function paint() {
  const badge = document.getElementById('proBadge');
  if (badge) {
    badge.textContent = state.pro ? t.badgeOn : t.badge;
    badge.classList.toggle('is-pro', state.pro);
    badge.setAttribute('aria-label', state.pro ? t.proNow : t.title);
  }
  document.querySelectorAll('[data-pro-state]').forEach((el) => {
    el.textContent = state.pro ? t.proNow : '';
    el.hidden = !state.pro;
  });
  document.querySelectorAll('[data-pro-email]').forEach((el) => {
    el.textContent = state.email ? `${t.proEmail}: ${state.email}` : '';
    el.hidden = !state.email;
  });
  document.querySelectorAll('[data-pro-logout]').forEach((el) => {
    el.hidden = !state.pro;
  });
  document.querySelectorAll('[data-pro-buy]').forEach((el) => {
    el.hidden = state.pro;
  });
  if (modal) {
    const form = modal.querySelector('#proForm');
    if (form) form.hidden = state.pro;
    const ok = modal.querySelector('#proSuccess');
    if (ok) ok.hidden = !state.pro;
    const reason = modal.querySelector('#proModalReason');
    if (reason && state.pro) reason.hidden = true;
    modal.querySelectorAll('[data-free-only]').forEach((el) => {
      el.hidden = state.pro;
    });
  }
  document.documentElement.dataset.pro = state.pro ? 'on' : 'off';
}

export async function refreshPro() {
  // The offline pack is a file:// page with no API; stay on the free tier without a console error.
  if (typeof location !== 'undefined' && location.protocol === 'file:') {
    state.ready = true;
    paint();
    emit();
    return false;
  }
  try {
    const res = await fetch(API, { method: 'GET', credentials: 'same-origin', cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      state.pro = !!data.pro;
      state.email = data.email || null;
    }
  } catch {
    // Static preview without the function: stay on the free tier.
  }
  state.ready = true;
  paint();
  emit();
  return state.pro;
}

function buildModal() {
  if (modal) return modal;
  const root = document.createElement('div');
  root.id = 'proModal';
  root.className = 'pro-modal';
  root.hidden = true;
  root.innerHTML = `
    <div class="pro-modal-backdrop" data-pro-close></div>
    <div class="pro-modal-card" role="dialog" aria-modal="true" aria-labelledby="proModalTitle">
      <button type="button" class="pro-modal-x" data-pro-close aria-label="${t.close}">×</button>
      <p class="pro-modal-kicker">${t.badge}</p>
      <h2 id="proModalTitle">${t.title}</h2>
      <p class="pro-modal-lead" id="proModalReason">${t.lead}</p>
      <div id="proSuccess" hidden>
        <p class="pro-modal-state" data-pro-state></p>
        <p class="pro-modal-email" data-pro-email></p>
        <p class="pro-modal-lead">${t.keeps}</p>
        <button type="button" class="btn btn-primary" data-pro-close>${t.next}</button>
      </div>
      <ul class="pro-perks" data-free-only>${t.perks
        .map((p) => `<li><span class="tick" aria-hidden="true">✓</span><span>${p}</span></li>`)
        .join('')}</ul>
      <p class="pro-price-line" data-free-only><b>$9</b><span>${
        LANG === 'ko' ? '한 번 결제 · 평생' : 'one-time · lifetime'
      }</span></p>
      <div class="pro-modal-form" id="proForm">
        <label for="proKey">${t.keyLabel}</label>
        <input id="proKey" type="text" autocomplete="off" spellcheck="false" inputmode="text" placeholder="${t.placeholder}">
        <button type="button" class="btn btn-primary" id="proUnlock">${t.unlock}</button>
        <p class="pro-msg" id="proMsg" role="status" aria-live="polite"></p>
        <p class="pro-modal-fine">${t.keyNote}</p>
      </div>
      <div class="pro-modal-buy" data-free-only>
        <p>${t.haveNoKey}</p>
        <a class="btn btn-ghost" data-pro-buy href="${PRO_BUY_URL}" target="_blank" rel="noopener">${t.buy}</a>
      </div>
      <button type="button" class="pro-logout" data-pro-logout hidden>${t.logout}</button>
      <p class="pro-modal-fine" data-free-only>${t.freeNote}</p>
    </div>`;
  document.body.appendChild(root);

  root.querySelectorAll('[data-pro-close]').forEach((el) => el.addEventListener('click', closeProModal));
  root.querySelector('#proUnlock').addEventListener('click', () => unlock(keyInput().value));
  root.querySelector('#proKey').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      unlock(keyInput().value);
    }
  });
  root.querySelectorAll('[data-pro-logout]').forEach((el) => el.addEventListener('click', signOut));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.hidden) closeProModal();
  });
  modal = root;
  paint();
  return modal;
}

export function openProModal(reason = 'generic', detail = {}) {
  buildModal();
  const reasonEl = document.getElementById('proModalReason');
  const rule = t.reasons[reason] || t.reasons.generic;
  reasonEl.textContent = rule(detail);
  reasonEl.classList.toggle('is-reason', reason !== 'generic');
  reasonEl.hidden = state.pro;
  const msg = document.getElementById('proMsg');
  msg.textContent = '';
  msg.className = 'pro-msg';
  const form = document.getElementById('proForm');
  form.hidden = state.pro;
  const ok = document.getElementById('proSuccess');
  if (ok) ok.hidden = !state.pro;
  modal.hidden = false;
  document.body.classList.add('pro-modal-open');
  if (!state.pro) setTimeout(() => keyInput() && keyInput().focus(), 30);
}

function keyInput() {
  return document.getElementById('proKey');
}

export function closeProModal() {
  if (!modal) return;
  modal.hidden = true;
  document.body.classList.remove('pro-modal-open');
}

async function unlock(rawKey) {
  const key = String(rawKey || '').trim();
  const btn = document.getElementById('proUnlock');
  const msg = document.getElementById('proMsg');
  if (!key) {
    msg.textContent = t.errors.empty;
    msg.className = 'pro-msg is-error';
    return;
  }
  btn.disabled = true;
  const label = btn.textContent;
  btn.textContent = t.unlocking;
  msg.textContent = '';
  msg.className = 'pro-msg';
  try {
    const res = await fetch(API, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.pro) {
      state.pro = true;
      state.email = data.email || null;
      state.ready = true;
      paint();
      emit();
      msg.textContent = t.unlocked;
      msg.className = 'pro-msg is-ok';
      const ok = document.getElementById('proSuccess');
      if (ok) ok.hidden = false;
      keyInput().value = '';
      setTimeout(closeProModal, 1800);
    } else {
      const err = data.error || (res.status === 422 ? 'not_found' : 'failed');
      msg.textContent = t.errors[err] || t.errors.failed;
      msg.className = 'pro-msg is-error';
    }
  } catch {
    msg.textContent = t.errors.network;
    msg.className = 'pro-msg is-error';
  } finally {
    btn.disabled = false;
    btn.textContent = label;
  }
}

async function signOut() {
  try {
    await fetch(API, { method: 'DELETE', credentials: 'same-origin' });
  } catch {
    /* ignore */
  }
  state.pro = false;
  state.email = null;
  paint();
  emit();
  const msg = document.getElementById('proMsg');
  if (msg) {
    msg.textContent = t.loggedOut;
    msg.className = 'pro-msg is-ok';
  }
  const form = document.getElementById('proForm');
  if (form) form.hidden = false;
  const ok = document.getElementById('proSuccess');
  if (ok) ok.hidden = true;
}

export function initPro() {
  buildModal();
  paint();
  const badge = document.getElementById('proBadge');
  if (badge) badge.addEventListener('click', () => openProModal('generic'));
  document.querySelectorAll('[data-open-pro]').forEach((el) =>
    el.addEventListener('click', (e) => {
      e.preventDefault();
      openProModal('generic');
    })
  );
  document.querySelectorAll('[data-pro-logout]').forEach((el) => el.addEventListener('click', signOut));
  refreshPro();
}
