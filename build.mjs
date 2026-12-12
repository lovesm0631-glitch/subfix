import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { build } from 'esbuild';
import { SITE, UI, TOOL, PRO, GUIDES, PRICE } from './src/content.mjs';

const root = path.dirname(new URL(import.meta.url).pathname);
const dist = path.join(root, 'dist');
const DOMAIN = SITE.domain;
const LANGS = ['ko', 'en'];

const ASSET_V = (() => {
  const h = crypto.createHash('sha256');
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else h.update(e.name).update(fs.readFileSync(p));
    }
  };
  walk(path.join(root, 'src/client'));
  h.update(fs.readFileSync(path.join(root, 'src/styles.css')));
  return h.digest('hex').slice(0, 10);
})();
const CSS_URL = `/assets/styles.css?v=${ASSET_V}`;
const APP_JS_URL = `/assets/app.js?v=${ASSET_V}`;

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function urlFor(lang, slug) {
  // cleanUrls serves /en (not /en/); keeping links and canonicals on that form avoids 308s.
  if (lang === 'ko') return slug ? `/${slug}` : '/';
  return slug ? `/en/${slug}` : '/en';
}
function absUrl(lang, slug) {
  return DOMAIN + urlFor(lang, slug);
}

function head({ lang, title, desc, slug, extraLd = [], scripts = '' }) {
  const canonical = absUrl(lang, slug);
  const alternates = LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${absUrl(l, slug)}">`).join('\n  ');
  const ld = [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.brand, url: DOMAIN, inLanguage: ['ko', 'en'] },
    ...extraLd,
  ]
    .map((o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`)
    .join('\n  ');
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <script>(function(){try{var s=localStorage.getItem('sf_theme');var d=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.dataset.theme=s==='dark'||s==='light'?s:(d?'dark':'light');}catch(e){}})();</script>
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${canonical}">
  ${alternates}
  <link rel="alternate" hreflang="x-default" href="${absUrl('en', slug)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${SITE.brand}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${DOMAIN}/og.png">
  <meta property="og:locale" content="${lang === 'ko' ? 'ko_KR' : 'en_US'}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#141414" media="(prefers-color-scheme: dark)">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="${CSS_URL}">
  <script>window.__SF_I18N__ = ${JSON.stringify({ lang, buyUrl: SITE.gumroad })};</script>
  ${ld}
  ${scripts}
</head>
<body data-lang="${lang}">
<a class="skip-link" href="#main">${lang === 'ko' ? '본문으로 건너뛰기' : 'Skip to content'}</a>`;
}

function nav(lang, active) {
  const t = UI[lang];
  const other = lang === 'ko' ? 'en' : 'ko';
  const otherHref = active ? urlFor(other, active) : urlFor(other, '');
  const isCurrent = (slug) => (active === slug ? ' aria-current="page"' : '');
  const guide = GUIDES[0];
  return `<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="${urlFor(lang, '')}"><span class="brand-mark" aria-hidden="true">💬</span> <span class="brand-text">${SITE.brand}</span></a>
    <nav class="main-nav" aria-label="Main">
      <a href="${urlFor(lang, '')}"${isCurrent('')}>${t.navTool}</a>
      <a href="${urlFor(lang, guide.slug)}"${isCurrent(guide.slug)}>${t.navGuide}</a>
      <a href="${urlFor(lang, 'pro')}" class="nav-pro"${isCurrent('pro')}>Pro</a>
    </nav>
    <div class="header-actions">
      <button type="button" class="icon-btn" id="themeToggle" aria-label="${lang === 'ko' ? '다크 모드 켜기/끄기' : 'Toggle dark mode'}" aria-pressed="false" title="${lang === 'ko' ? '다크 모드' : 'Dark mode'}">🌙</button>
      <button type="button" class="pro-badge" id="proBadge" aria-haspopup="dialog">Pro</button>
      <a class="lang-switch" href="${otherHref}" hreflang="${other}">${t.langSwitch}</a>
    </div>
  </div>
</header>`;
}

function footer(lang) {
  const t = UI[lang];
  const guideLinks = GUIDES.map((g) => `<a href="${urlFor(lang, g.slug)}">${esc(g[lang].h1)}</a>`).join('');
  return `<footer class="site-footer">
  <div class="wrap footer-grid">
    <div>
      <p class="footer-brand">${SITE.brand}</p>
      <p class="footer-note">${esc(t.privacyP)}</p>
    </div>
    <div class="footer-links">${guideLinks}</div>
    <div class="footer-links">
      <a href="${urlFor(lang, '')}">${esc(t.navTool)}</a>
      <a href="${urlFor(lang, 'pro')}">Pro · ${PRICE} ${lang === 'ko' ? '평생' : 'lifetime'}</a>
      <a href="${urlFor(lang, 'pro')}#key">${lang === 'ko' ? '라이선스 키 입력' : 'Enter a license key'}</a>
      <a href="${urlFor(lang, 'privacy')}">${lang === 'ko' ? '개인정보' : 'Privacy'}</a>
      <a href="${urlFor(lang === 'ko' ? 'en' : 'ko', '')}">${lang === 'ko' ? 'English' : '한국어'}</a>
    </div>
  </div>
  <div class="wrap footer-bottom">© ${new Date().getFullYear()} ${SITE.brand}</div>
</footer>
<script src="${APP_JS_URL}" defer></script>
</body></html>`;
}

function faqSection(lang, faq) {
  const items = faq.map(([q, a]) => `<details class="faq-item"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');
  return `<section class="section">
    <h2>${UI[lang].faqTitle}</h2>
    <div class="faq">${items}</div>
  </section>`;
}

function faqLd(faq) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };
}

function privacyStrip(lang) {
  const t = UI[lang];
  return `<section class="privacy-strip">
    <div class="privacy-icon" aria-hidden="true">🔒</div>
    <div><h2>${t.privacyH}</h2><p>${t.privacyP}</p></div>
  </section>`;
}

function relatedGrid(lang, activeSlug) {
  const t = UI[lang];
  const items = GUIDES.filter((g) => g.slug !== activeSlug)
    .map(
      (g) => `<a class="related-card" href="${urlFor(lang, g.slug)}">
      <span class="related-icon" aria-hidden="true">${g.slug === 'subtitle-sync' ? '⏱' : '🔁'}</span>
      <span><strong>${esc(g[lang].title.split('—')[0])}</strong><small>${esc(g[lang].desc.split('.')[0])}</small></span>
    </a>`
    )
    .join('');
  return `<section class="section">
    <h2>${t.related}</h2>
    <div class="related-grid">${items}</div>
  </section>`;
}

function toolPage(lang) {
  const t = TOOL[lang];
  const ui = UI[lang];
  const ko = lang === 'ko';
  const band = PRO[lang].band;
  const cfg = { lang, tool: t, buyUrl: SITE.gumroad };
  const cfgScript = `<script>window.__SF_I18N__ = ${JSON.stringify(cfg).replace(/</g, '\\u003c')};</script>`;

  const values = t.values
    .map(
      ([icon, title, desc]) => `<div class="value-item">
      <span class="v-icon" aria-hidden="true">${icon}</span>
      <span><span class="v-title">${esc(title)}</span><span class="v-desc">${esc(desc)}</span></span>
    </div>`
    )
    .join('');

  const panelRows = t.panel.rows
    .map(
      (r) =>
        `<tr><td class="num">${esc(r[0])}</td><td class="mono">${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`
    )
    .join('');

  return `${head({
    lang,
    title: t.title,
    desc: t.desc,
    slug: '',
    extraLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: SITE.brand,
        url: absUrl(lang, ''),
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        description: t.desc,
      },
      faqLd(t.faq),
    ],
    scripts: cfgScript,
  })}
${nav(lang, '')}
<main class="wrap tool-main" id="main" data-tool="subfix" data-lang="${lang}">
  <section class="hero">
    <div class="hero-grid">
      <div class="hero-copy">
        <span class="kicker"><span aria-hidden="true">🔒</span> ${esc(t.kicker)}</span>
        <h1>${esc(t.h1)}</h1>
        <p class="lead">${esc(t.lead)}</p>
        <div class="hero-actions">
          <button type="button" class="btn btn-primary btn-lg" id="demoBtn" data-demo>${esc(t.heroCtaDemo)}</button>
          <a class="btn btn-ghost btn-lg" href="#uploadStep">${esc(t.heroCtaUpload)}</a>
        </div>
        <p class="hero-note">${esc(t.heroNote)}</p>
        <div class="value-grid">${values}</div>
      </div>
      <aside class="hero-panel" aria-hidden="true">
        <div class="panel-bar">
          <span class="panel-dot"></span><span class="panel-dot"></span><span class="panel-dot"></span>
          <span class="panel-title">${esc(t.panel.title)}</span>
          <span class="panel-badge">✓ ${esc(t.panel.badge)}</span>
        </div>
        <div class="panel-src">${t.panel.files.map((f) => `<span>${esc(f)}</span>`).join('')}</div>
        <div class="panel-arrow">↓</div>
        <table class="panel-table">
          <thead><tr>${t.panel.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
          <tbody>${panelRows}</tbody>
        </table>
        <div class="panel-foot"><span>${esc(t.panel.foot)}</span><b>${esc(t.panel.footValue)}</b></div>
      </aside>
    </div>
  </section>

  <nav class="step-rail" id="stepRail" aria-label="${ko ? '진행 단계' : 'Progress'}">
    <span class="step-rail-item" data-step="1" data-state="current"><span class="sr-dot" aria-hidden="true"></span>${esc(t.rail[0])}</span>
    <span class="step-rail-line"></span>
    <span class="step-rail-item" data-step="2" data-state="todo"><span class="sr-dot" aria-hidden="true"></span>${esc(t.rail[1])}</span>
    <span class="step-rail-line"></span>
    <span class="step-rail-item" data-step="3" data-state="todo"><span class="sr-dot" aria-hidden="true"></span>${esc(t.rail[2])}</span>
    <span class="step-rail-cta"><button type="button" class="btn btn-primary btn-sm" id="railDownload" hidden>${esc(
      t.downloads.downloadAll
    )} <span class="lock-chip">Pro</span></button></span>
  </nav>

  <section class="card step" id="uploadStep" aria-labelledby="uploadTitle">
    <div class="step-head">
      <h2 id="uploadTitle"><span class="step-num">1</span>${esc(t.upload.title)}</h2>
      <span class="step-hint" id="uploadHint">${esc(t.upload.hint)}</span>
    </div>
    <div class="dropzone" id="dropzone" role="button" tabindex="0" aria-label="${esc(t.upload.drop)}">
      <div class="dz-icon" aria-hidden="true">💬</div>
      <p class="dz-main">${esc(t.upload.drop)}</p>
      <p class="dz-or">${esc(t.upload.or)}</p>
      <p class="dz-hint">${esc(t.upload.hintLine)} · ${esc(t.upload.folderHint)}</p>
      <input type="file" id="fileInput" aria-label="${esc(t.upload.drop)}" accept=".srt,.vtt,.txt,text/plain" class="sr-only">
    </div>
    <div class="progress" id="sfProgressWrap" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="${ko ? '자막 읽기 진행률' : 'Reading progress'}" hidden>
      <div class="progress-bar" id="sfProgressBar"></div>
    </div>
    <p id="sfStatus" class="step-lead" role="status" aria-live="polite" hidden></p>
    <ul class="file-list" id="fileList"></ul>
    <div class="empty-state" id="fileEmpty">
      <div class="es-icon" aria-hidden="true">📄</div>
      <h3>${esc(t.upload.empty.title)}</h3>
      <p>${esc(t.upload.empty.body)}</p>
      <button type="button" class="btn btn-ghost" data-demo>${esc(t.heroCtaDemo)}</button>
    </div>
    <div class="demo-banner" id="demoBanner" hidden>
      <span aria-hidden="true">✨</span>
      <span><strong>${esc(t.demo.bannerTitle)}</strong><br>${esc(t.demo.bannerBody)}</span>
      <button type="button" class="btn btn-ghost btn-sm" id="demoReset">${esc(t.demo.reset)}</button>
    </div>
    <p class="limit-note" id="limitNote" hidden></p>
  </section>

  <section class="card step" id="resultStep" aria-labelledby="resultTitle" hidden>
    <div class="step-head">
      <h2 id="resultTitle"><span class="step-num">2</span>${esc(t.result.title)}</h2>
      <span class="step-hint">${esc(t.result.hint)}</span>
    </div>
    <div id="resultBody"></div>
  </section>

  ${privacyStrip(lang)}

  <section class="section">
    <h2>${ui.howTitle}</h2>
    <ol class="steps">${t.steps.map((s) => `<li><span>${esc(s)}</span></li>`).join('')}</ol>
  </section>
  ${faqSection(lang, t.faq)}

  <section class="pro-band">
    <div>
      <h2>${esc(band.title)}</h2>
      <p>${esc(band.body)}</p>
      <ul>${band.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
    </div>
    <div class="pro-band-side">
      <span class="price-line">${esc(band.price)} <small>${esc(band.priceNote)}</small></span>
      <a class="btn btn-primary" href="${urlFor(lang, 'pro')}">${esc(band.cta)}</a>
      <span class="muted">${ko ? '무료 버전은 그대로 쓸 수 있습니다.' : 'The free version stays free.'}</span>
    </div>
  </section>

  ${relatedGrid(lang, '')}
</main>
<div class="sticky-bar" id="stickyBar" hidden>
  <span class="sb-text"><strong id="stickyText"></strong><span id="stickySub"></span></span>
  <button type="button" class="btn btn-primary" id="stickyDownload">${esc(t.downloads.download)}</button>
</div>
<div id="sfToast" class="sm-toast" role="status" aria-live="polite" hidden></div>
${footer(lang)}`;
}

function guidePage(lang, guide) {
  const g = guide[lang];
  return `${head({
    lang,
    title: g.title,
    desc: g.desc,
    slug: guide.slug,
    extraLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: g.h1,
        description: g.desc,
        inLanguage: lang,
        url: absUrl(lang, guide.slug),
        author: { '@type': 'Organization', name: SITE.brand },
        publisher: { '@type': 'Organization', name: SITE.brand },
      },
    ],
  })}
${nav(lang, guide.slug)}
<main class="wrap prose-page" id="main">
  <nav class="breadcrumb"><a href="${urlFor(lang, '')}">${SITE.brand}</a> <span>/</span> <span>${esc(g.h1)}</span></nav>
  <h1>${esc(g.h1)}</h1>
  ${g.body}
  ${relatedGrid(lang, guide.slug)}
</main>
${footer(lang)}`;
}

function proPage(lang) {
  const p = PRO[lang];
  const ui = UI[lang];
  const ko = lang === 'ko';
  const featureList = (features, isProList) =>
    features
      .map(
        (f) =>
          `<li class="${isProList ? 'is-pro-feature' : ''}"><span class="tick" aria-hidden="true">✓</span><span>${esc(f)}</span></li>`
      )
      .join('');
  const compareRows = p.compare.rows
    .map(
      ([label, free, pro]) =>
        `<tr><td>${esc(label)}</td><td class="${free === '—' ? 'no' : ''}">${esc(free)}</td><td class="${
          pro === '—' ? 'no' : 'yes'
        }">${esc(pro)}</td></tr>`
    )
    .join('');
  const faq = p.faq.map(([q, a]) => `<details class="faq-item"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');

  const html = `<p class="lead">${esc(p.desc)}</p>
  <div class="price-grid">
    <div class="price-card">
      <h2>${esc(p.freeName)}</h2>
      <p class="price-tag">${ko ? '카드 없이 바로 시작' : 'Start without a card'}</p>
      <p class="price">${ko ? '0원' : '$0'}</p>
      <ul>${featureList(p.freeFeatures, false)}</ul>
      <a class="btn btn-ghost btn-lg" href="${urlFor(lang, '')}">${esc(ui.openTool)}</a>
    </div>
    <div class="price-card highlight">
      <h2>${esc(p.proName)}</h2>
      <p class="price-tag">${ko ? '한 번 결제 · 평생 사용' : 'one-time · lifetime'}</p>
      <p class="price">${esc(p.proPrice)}</p>
      <ul>${featureList(p.proFeatures, true)}</ul>
      <a class="btn btn-primary btn-lg" data-pro-buy href="${SITE.gumroad}" target="_blank" rel="noopener">${esc(p.cta)}</a>
      <button type="button" class="btn btn-ghost pro-key-btn" data-open-pro>${esc(p.haveKey)}</button>
      <p class="pro-state-line" data-pro-state hidden></p>
      <p class="pro-email-line" data-pro-email hidden></p>
      <button type="button" class="pro-logout" data-pro-logout hidden>${esc(p.logout)}</button>
      <p class="price-note">${esc(p.ctaNote)}</p>
    </div>
  </div>

  <h2>${esc(p.compare.title)}</h2>
  <div class="table-wrap" style="max-height:none">
    <table class="compare-table">
      <thead><tr>${p.compare.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${compareRows}</tbody>
    </table>
  </div>

  <div class="card" id="key" style="scroll-margin-top:84px">
    <h2>${ko ? '라이선스 키 입력' : 'Enter your license key'}</h2>
    <p class="step-lead">${
      ko
        ? '구매 메일의 키를 붙여넣으면 이 브라우저에서 바로 열립니다. 키는 저장하지 않고 구매 여부만 확인합니다.'
        : 'Paste the key from your purchase email to unlock this browser. The key itself is never stored.'
    }</p>
    <button type="button" class="btn btn-primary" data-open-pro>${esc(p.haveKey)}</button>
    <p class="pro-state-line" data-pro-state hidden></p>
    <p class="pro-email-line" data-pro-email hidden></p>
    <button type="button" class="pro-logout" data-pro-logout hidden>${esc(p.logout)}</button>
  </div>

  <h2>${esc(p.activation.title)}</h2>
  <ol class="steps">${p.activation.steps.map((s) => `<li><span>${esc(s)}</span></li>`).join('')}</ol>
  <p class="muted">${esc(p.activation.note)}</p>

  <h2>${ko ? '자주 묻는 질문' : 'Frequently asked'}</h2>
  <div class="faq">${faq}</div>

  <p class="muted">${
    ko
      ? '결제·영수증은 Gumroad가 처리하고 이 사이트는 카드 정보를 받지 않습니다. 환불·차지백된 구매는 라이선스 확인에서 자동으로 거절됩니다.'
      : 'Gumroad handles payment and receipts; this site never sees card details. Refunded or charged-back purchases are rejected by the license check.'
  }</p>`;
  return `${head({
    lang,
    title: ko ? 'SubFix Pro — 30큐 제한 없이, 전체 자막 한 번에' : 'SubFix Pro — every cue, every format',
    desc: p.desc,
    slug: 'pro',
  })}
${nav(lang, 'pro')}
<main class="wrap prose-page" id="main">
  <nav class="breadcrumb"><a href="${urlFor(lang, '')}">${SITE.brand}</a> <span>/</span> <span>Pro</span></nav>
  <h1>${esc(p.title)}</h1>
  ${html}
</main>
${footer(lang)}`;
}

function privacyPage(lang) {
  const html =
    lang === 'ko'
      ? `
  <p class="lead">이 사이트는 자막 파일을 수집하지 않습니다. 읽기·보정·변환·내려받기는 모두 방문자의 브라우저 안에서 실행됩니다.</p>
  <h2>처리 방식</h2>
  <p>SRT·VTT·TXT는 브라우저에 내려받은 JavaScript로 읽습니다. 선택한 파일은 메모리에서만 처리되고 서버로 전송되거나 저장되지 않습니다. 페이지를 닫거나 새로고침하면 자막 데이터는 사라집니다.</p>
  <h2>수집하는 정보</h2>
  <p>회원가입, 광고, 추적 스크립트를 사용하지 않습니다. 호스팅 제공자(Vercel)가 요청 경로·시각·IP 같은 표준 접속 로그를 운영 목적으로 남길 수 있으나, 자막 내용과는 무관합니다.</p>
  <h2>제3자</h2>
  <p>자막 처리는 외부 서비스 호출 없이 브라우저에서만 이루어집니다. Pro 결제는 Gumroad가 처리하고, 이 사이트는 카드 정보를 받지 않습니다.</p>
  <h2>Pro 라이선스 확인</h2>
  <p>라이선스 키를 입력하면 키와 제품 ID만 Gumroad 라이선스 API(api.gumroad.com)로 전송해 유효한 구매인지 확인합니다. 자막은 전송되지 않습니다. 확인 결과는 이 브라우저에 서명된 쿠키(<code>sf_pro</code>)로 1년간 저장되며, 구매 이메일과 구매 번호만 담습니다. '이 브라우저에서 Pro 해제'를 누르면 쿠키가 삭제됩니다.</p>
`
      : `
  <p class="lead">This site does not collect your subtitle files. Reading, repairing, converting and downloading all run inside your browser.</p>
  <h2>How processing works</h2>
  <p>SRT, VTT and TXT files are read by JavaScript downloaded to your browser. Selected files are handled in memory only and are never uploaded or stored. Closing or reloading the page clears them.</p>
  <h2>What we collect</h2>
  <p>No accounts, no ads, no trackers. The hosting provider (Vercel) may keep standard access logs (path, time, IP) for operations; they never include subtitle contents.</p>
  <h2>Third parties</h2>
  <p>Subtitle handling uses no external service. Pro payment is handled by Gumroad; this site never receives card details.</p>
  <h2>Pro license check</h2>
  <p>When you enter a license key, only the key and product id are sent to Gumroad's license API (api.gumroad.com) to confirm a valid purchase. No subtitle is sent. The result is kept in this browser as a signed cookie (<code>sf_pro</code>) for one year, holding only the purchase e-mail and purchase id. "Turn off Pro on this browser" deletes it.</p>
`;
  return `${head({
    lang,
    title: lang === 'ko' ? '개인정보 처리방침 — SubFix' : 'Privacy — SubFix',
    desc:
      lang === 'ko'
        ? '자막을 서버로 보내지 않는 자막 보정 도구 SubFix의 개인정보 처리방침과 파일 처리 방식.'
        : 'Privacy policy for a subtitle fixer that never uploads your files.',
    slug: 'privacy',
  })}
${nav(lang, 'privacy')}
<main class="wrap prose-page" id="main">
  <nav class="breadcrumb"><a href="${urlFor(lang, '')}">${SITE.brand}</a> <span>/</span> <span>${lang === 'ko' ? '개인정보' : 'Privacy'}</span></nav>
  <h1>${lang === 'ko' ? '개인정보 처리방침' : 'Privacy policy'}</h1>
  ${html}
</main>
${footer(lang)}`;
}

function write(rel, content) {
  const p = path.join(dist, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
}

/* ---------------------------------- pages ---------------------------------- */

let pageCount = 0;
for (const lang of LANGS) {
  const prefix = lang === 'ko' ? '' : 'en/';
  write(`${prefix}index.html`, toolPage(lang));
  pageCount += 1;
  for (const guide of GUIDES) {
    write(`${prefix}${guide.slug}/index.html`, guidePage(lang, guide));
    pageCount += 1;
  }
  write(`${prefix}pro/index.html`, proPage(lang));
  write(`${prefix}privacy/index.html`, privacyPage(lang));
  pageCount += 2;
}

const notFound = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>페이지를 찾을 수 없습니다 — ${SITE.brand}</title><link rel="stylesheet" href="${CSS_URL}"></head>
<body><main class="wrap prose-page" style="padding:80px 0"><h1>404</h1><p>페이지를 찾을 수 없습니다.</p><p><a class="btn btn-primary" href="/">${SITE.brand}로 돌아가기</a></p></main></body></html>`;
write('404.html', notFound);

/* --------------------------------- sitemap --------------------------------- */

const sitemapEntries = [];
for (const lang of LANGS) {
  const slugs = ['', ...GUIDES.map((g) => g.slug), 'pro', 'privacy'];
  for (const slug of slugs) {
    sitemapEntries.push({
      loc: absUrl(lang, slug),
      priority: slug === '' ? '1.0' : slug === 'pro' ? '0.9' : '0.7',
    });
  }
}
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${sitemapEntries
  .map((u) => {
    const isEn = u.loc.includes('/en/') || u.loc.endsWith('/en');
    const koLoc = isEn ? u.loc.replace('/en/', '/').replace(DOMAIN + '/en', DOMAIN + '/') : u.loc;
    const enLoc = isEn ? u.loc : u.loc === DOMAIN + '/' ? DOMAIN + '/en' : u.loc.replace(DOMAIN, DOMAIN + '/en');
    return `  <url><loc>${u.loc}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod><changefreq>weekly</changefreq><priority>${
      u.priority
    }</priority>
    <xhtml:link rel="alternate" hreflang="ko" href="${koLoc}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${enLoc}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${enLoc}"/>
  </url>`;
  })
  .join('\n')}
</urlset>`;
write('sitemap.xml', sitemap);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${DOMAIN}/sitemap.xml\n`);

write(
  'vercel.json',
  JSON.stringify(
    {
      cleanUrls: true,
      trailingSlash: false,
      headers: [
        {
          source: '/assets/(.*)',
          headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
        },
        {
          source: '/(.*)',
          headers: [
            { key: 'X-Content-Type-Options', value: 'nosniff' },
            { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          ],
        },
      ],
    },
    null,
    2
  )
);

write(
  'favicon.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#5B3FA8"/><rect x="12" y="14" width="40" height="28" rx="6" fill="#fff"/><path d="M20 42l-2 8 10-8z" fill="#fff"/><rect x="19" y="22" width="18" height="3.4" rx="1.7" fill="#5B3FA8"/><rect x="19" y="29" width="26" height="3.4" rx="1.7" fill="#C9BCE9"/><rect x="19" y="35" width="12" height="3.4" rx="1.7" fill="#C9BCE9"/></svg>`
);

/* ---------------------------------- assets --------------------------------- */

fs.copyFileSync(path.join(root, 'src/styles.css'), path.join(dist, 'assets/styles.css'));
if (fs.existsSync(path.join(root, 'src/og.png'))) {
  fs.copyFileSync(path.join(root, 'src/og.png'), path.join(dist, 'og.png'));
}

await build({
  entryPoints: [path.join(root, 'src/client/app.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  outfile: path.join(dist, 'assets/app.js'),
  legalComments: 'none',
});

fs.mkdirSync(path.join(dist, 'api'), { recursive: true });
fs.copyFileSync(path.join(root, 'src/api/verify-license.cjs'), path.join(dist, 'api/verify-license.js'));

const sizes = ['app.js', 'styles.css'].map((f) => {
  const s = fs.statSync(path.join(dist, 'assets', f)).size;
  return `${f} ${(s / 1024).toFixed(0)}KB`;
});
console.log(`built ${pageCount} pages + 404 · ${sizes.join(' · ')} · asset v=${ASSET_V}`);
