/**
 * SubFix client — parses, checks, repairs and converts SRT / VTT / TXT subtitles in the
 * browser. Files never leave the page; the only request is the optional license check.
 */
import * as E from './engine.js';
import { initPro, isPro, onProChange, openProModal } from './pro.js';
import { demoSubtitles } from './demo.js';

const CFG = window.__SF_I18N__ || {};
const LANG = CFG.lang === 'en' ? 'en' : 'ko';
const T = CFG.tool || {};
const THEME_KEY = 'sf_theme';
const MAX_BYTES = 10 * 1024 * 1024;

const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const fmt = (tpl, vars) =>
  String(tpl || '').replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? String(vars[k]) : m));

const state = {
  file: null,
  original: [],
  cues: [],
  before: {},
  fixed: {},
  after: {},
  errors: [],
  demo: false,
  generated: false,
  shiftTotal: 0,
  format: 'srt',
  busy: false,
};

const options = {
  maxChars: LANG === 'ko' ? 18 : 42,
  maxLines: 2,
};

/* ---------------------------------- theme ---------------------------------- */

function paintThemeButton(theme) {
  const btn = $('themeToggle');
  if (!btn) return;
  btn.textContent = theme === 'dark' ? '☀️' : '🌙';
  btn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* private mode */
  }
  paintThemeButton(theme);
}

function initTheme() {
  paintThemeButton(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  const btn = $('themeToggle');
  if (btn) {
    btn.addEventListener('click', () => {
      applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    });
  }
}

/* ---------------------------------- toast ---------------------------------- */

let toastTimer = null;
function toast(text) {
  const el = $('sfToast');
  if (!el) return;
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 3200);
}

/* -------------------------------- reading ---------------------------------- */

function readAsError(code) {
  const map = T.upload.errors;
  return map[code] || map.generic;
}

function setProgress(done, total, name) {
  const wrap = $('sfProgressWrap');
  const bar = $('sfProgressBar');
  const status = $('sfStatus');
  if (!wrap || !bar) return;
  if (!total) {
    wrap.hidden = true;
    if (status) status.hidden = true;
    return;
  }
  wrap.hidden = false;
  const pct = Math.round((done / total) * 100);
  bar.style.width = `${pct}%`;
  wrap.setAttribute('aria-valuenow', String(pct));
  if (status) {
    status.hidden = false;
    status.textContent =
      done < total
        ? fmt(T.upload.progress, { i: done + 1, n: total, name: name || '' })
        : fmt(T.upload.progressDone, { n: total });
  }
}

function clearProgressSoon() {
  setTimeout(() => {
    const wrap = $('sfProgressWrap');
    const status = $('sfStatus');
    if (wrap) wrap.hidden = true;
    if (status) status.hidden = true;
  }, 700);
}

function setBusy(on) {
  state.busy = on;
  const dz = $('dropzone');
  if (dz) {
    dz.classList.toggle('busy', on);
    const main = dz.querySelector('.dz-main');
    if (main) main.textContent = on ? T.upload.reading : T.upload.drop;
  }
}

function resetState() {
  state.file = null;
  state.original = [];
  state.cues = [];
  state.before = {};
  state.fixed = {};
  state.after = {};
  state.errors = [];
  state.demo = false;
  state.generated = false;
  state.shiftTotal = 0;
  state.format = 'srt';
}

function adoptParsed({ name, format, encoding, size, cues, skipped }, { demo = false } = {}) {
  if (!cues.length) {
    const err = new Error('noCues');
    err.code = 'noCues';
    throw err;
  }
  const generated = format === 'txt';
  const timed = generated ? E.timePlainCues(cues, { lang: LANG }) : cues;
  state.file = { name, format, encoding: encoding || '', size: size || 0, skipped: skipped || 0 };
  state.original = timed;
  state.demo = demo;
  state.generated = generated;
  state.after = {};
  state.errors = [];
  state.format = format === 'vtt' ? 'vtt' : 'srt';
  options.maxChars = E.detectScriptLang(timed.map((c) => c.text).join(' ')) === 'ko' ? 18 : 42;
  applyOptions();
}

function applyOptions() {
  const res = E.fixCues(state.original, {
    maxChars: options.maxChars,
    maxLines: options.maxLines,
    lang: LANG,
  });
  state.cues = res.cues;
  state.before = res.before;
  state.fixed = res.fixed;
  state.after = res.after;
  state.shiftTotal = 0;
  refresh();
}

async function addFiles(list, { demo = false } = {}) {
  const file = Array.from(list || [])[0];
  if (!file) return;
  if (!demo) {
    resetState();
  }
  state.errors = [];
  setBusy(true);
  setProgress(0, 1, file.name);
  try {
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!/^(srt|vtt|txt)$/.test(ext)) {
      const err = new Error('unsupported');
      err.code = 'unsupported';
      throw err;
    }
    if (file.size > MAX_BYTES) {
      const err = new Error('size');
      err.code = 'size';
      throw err;
    }
    const buf = await file.arrayBuffer();
    if (!buf.byteLength) {
      const err = new Error('empty');
      err.code = 'empty';
      throw err;
    }
    const { text, encoding } = E.decodeBytes(new Uint8Array(buf));
    if (!text.trim()) {
      const err = new Error('empty');
      err.code = 'empty';
      throw err;
    }
    const parsed = E.parseSubtitle({ name: file.name, text });
    adoptParsed({ ...parsed, name: file.name, encoding, size: file.size }, { demo });
    if (demo) toast(T.demo.loaded);
  } catch (err) {
    state.errors.push({ name: file.name, message: readAsError(err.code || 'generic') });
    refresh();
  }
  setBusy(false);
  setProgress(1, 1, '');
  clearProgressSoon();
}

function loadDemo() {
  resetState();
  const sample = demoSubtitles(LANG)[0];
  const parsed = E.parseSubtitle({ name: sample.name, text: sample.text });
  adoptParsed({ ...parsed, name: sample.name, encoding: 'utf-8', size: sample.text.length }, { demo: true });
  toast(T.demo.loaded);
  scrollToResult();
}

function scrollToResult() {
  const el = $('resultStep');
  if (el && !el.hidden) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ------------------------------- drag & drop ------------------------------- */

async function filesFromDataTransfer(dt) {
  const plain = Array.from(dt.files || []);
  if (plain.length) return plain;
  const items = dt.items ? Array.from(dt.items) : [];
  const out = [];
  for (const item of items) {
    const entry = item.webkitGetAsEntry ? item.webkitGetAsEntry() : null;
    if (entry && entry.isFile) {
      try {
        out.push(await new Promise((res, rej) => entry.file(res, rej)));
      } catch {
        /* skip */
      }
    }
  }
  return out.length ? out : plain;
}

/* -------------------------------- rendering -------------------------------- */

function visibleLimit() {
  return isPro() ? Infinity : E.LIMITS.cues;
}

function lockedCount() {
  return Math.max(0, state.cues.length - visibleLimit());
}

function fixedTotal() {
  return Object.values(state.fixed).reduce((a, b) => a + b, 0);
}

function remainingTotal() {
  return Object.values(state.after).reduce((a, b) => a + b, 0);
}

function railStage() {
  const railEl = $('stepRail');
  if (!railEl) return;
  const stage = state.errors.length ? 'empty' : state.cues.length ? 'done' : 'empty';
  railEl.querySelectorAll('.step-rail-item').forEach((item, i) => {
    const n = i + 1;
    let s = 'todo';
    if (stage === 'done') s = n <= 2 ? 'done' : 'current';
    else s = n === 1 ? 'current' : 'todo';
    item.dataset.state = s;
  });
  const cta = $('railDownload');
  if (cta) {
    const locked = lockedCount() > 0;
    cta.hidden = !state.cues.length;
    cta.innerHTML = `${esc(T.downloads.downloadAll)}${locked ? ' <span class="lock-chip">Pro</span>' : ''}`;
  }
}

function renderFileChips() {
  const list = $('fileList');
  if (!list) return;
  const chips = [];
  if (state.file) {
    const f = state.file;
    const meta = [String(f.format).toUpperCase(), fmt(T.fileChip.cues, { n: state.original.length })];
    if (state.generated) meta.push(T.fileChip.generated);
    if (f.encoding && f.encoding !== 'utf-8') meta.push(fmt(T.fileChip.encoding, { name: f.encoding }));
    chips.push(
      `<li class="file-chip" data-file="${esc(f.name)}"><b>${esc(f.name)}</b>${meta
        .map((m) => `<span>${esc(m)}</span>`)
        .join('')}</li>`
    );
  }
  const errs = state.errors.map(
    (e, i) =>
      `<li class="file-item is-error" data-error-index="${i}"><span class="f-icon" aria-hidden="true">⚠️</span><span class="f-body"><span class="f-name">${esc(
        e.name
      )}</span><span class="f-meta">${esc(e.message)}</span></span><button type="button" class="btn btn-subtle btn-sm" data-error-dismiss="${i}" aria-label="${
        LANG === 'ko' ? '오류 닫기' : 'Dismiss error'
      }">×</button></li>`
  );
  list.innerHTML = `<div class="file-chip-row">${chips.join('')}</div>${
    errs.length ? `<ul class="file-list">${errs.join('')}</ul>` : ''
  }`;
  const empty = $('fileEmpty');
  if (empty) empty.hidden = !!state.file || state.errors.length > 0;
  const banner = $('demoBanner');
  if (banner) banner.hidden = !state.demo || !state.file;
  const limit = $('limitNote');
  if (limit) {
    const locked = lockedCount();
    limit.hidden = !locked;
    limit.innerHTML = locked
      ? `<span class="lock-chip">Pro</span> ${esc(
          fmt(T.limits.cuesLocked, { n: state.cues.length })
        )} <button type="button" class="btn btn-subtle btn-sm" data-unlock="cues">${esc(T.result.unlockCta)}</button>`
      : '';
  }
}

function issueChips() {
  const names = T.result.issueNames;
  const order = ['overlap', 'reversed', 'negative', 'short', 'long', 'empty', 'duplicate', 'spacing', 'untimed'];
  const chips = [];
  for (const type of order) {
    const n = state.before[type] || 0;
    if (!n) continue;
    const severity = ['overlap', 'reversed', 'negative'].includes(type) ? 'is-warn' : '';
    chips.push(
      `<span class="qchip ${severity}" data-issue="${type}">${esc(names[type] || type)} <b>${n}</b></span>`
    );
  }
  if (state.fixed.split) {
    chips.push(
      `<span class="qchip is-ok" data-issue="split">${esc(names.split)} <b>${state.fixed.split}</b></span>`
    );
  }
  return chips.join('');
}

function cueRow(cue, changed) {
  const lines = String(cue.text || '')
    .split('\n')
    .map((l) => esc(l))
    .join('<br>');
  return `<tr data-cue="${cue.index}" data-changed="${changed ? '1' : '0'}">
    <td class="num">${cue.index}</td>
    <td class="mono">${esc(E.formatTimestamp(cue.start, 'srt'))}<br><span class="tc-end">${esc(
      E.formatTimestamp(cue.end, 'srt')
    )}</span></td>
    <td class="cue-text">${lines}</td>
    <td><span class="status-badge ${changed ? 'is-ok' : ''}">${esc(
      changed ? T.result.changed : T.result.unchanged
    )}</span></td>
  </tr>`;
}

function changedCue(cue) {
  const orig = state.original[cue.index - 1];
  if (!orig) return true;
  return orig.text !== cue.text || orig.start !== cue.start || orig.end !== cue.end;
}

function renderResult() {
  const body = $('resultBody');
  if (!body) return;
  if (!state.cues.length) {
    body.innerHTML =
      state.errors.length && !state.file
        ? `<div class="empty-state"><div class="es-icon" aria-hidden="true">📄</div><h3>${esc(
            T.result.emptyTitle
          )}</h3><p>${esc(T.result.emptyBody)}</p><button type="button" class="btn btn-ghost" data-demo>${esc(
            T.heroCtaDemo
          )}</button></div>`
        : '';
    return;
  }

  const summary = E.summarize(state.cues);
  const locked = lockedCount();
  const limit = visibleLimit();
  const shown = state.cues.slice(0, Math.min(40, Number.isFinite(limit) ? limit : 40));
  const issues = issueChips();
  const formats = ['srt', 'vtt', 'txt'];

  body.innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card is-accent"><span class="kpi-label">${esc(T.result.kpi.total)}</span><strong class="kpi-value" id="kpiCues">${
        state.cues.length
      }</strong></div>
      <div class="kpi-card"><span class="kpi-label">${esc(T.result.kpi.fixed)}</span><strong class="kpi-value" id="kpiFixed">${
        fixedTotal()
      }</strong></div>
      <div class="kpi-card ${
        remainingTotal() ? 'is-leak' : ''
      }"><span class="kpi-label">${esc(T.result.kpi.remaining)}</span><strong class="kpi-value" id="kpiRemaining">${remainingTotal()}</strong></div>
      <div class="kpi-card"><span class="kpi-label">${esc(T.result.kpi.span)}</span><strong class="kpi-value" id="kpiSpan">${esc(
        E.formatClock(summary.span, LANG)
      )}</strong></div>
    </div>
    <p class="kpi-note">${esc(
      fmt(T.result.kpiNote, { maxChars: options.maxChars, maxLines: options.maxLines })
    )}</p>

    <section class="result-section" id="issuesSection">
      <h3>${esc(T.result.issuesTitle)}</h3>
      <p class="section-lead">${esc(T.result.issuesLead)}</p>
      <div class="quality-chips" id="issueChips">${
        issues || `<span class="qchip is-ok">${esc(T.result.noIssues)}</span>`
      }</div>
    </section>

    <section class="result-section">
      <div class="toolbar-grid">
        <div class="tool-panel">
          <h4>${esc(T.result.options.title)}</h4>
          <div class="field-row">
            <label for="maxChars">${esc(T.result.options.maxChars)}</label>
            <input id="maxChars" type="number" min="4" max="80" step="1" value="${options.maxChars}">
          </div>
          <div class="field-row">
            <label for="maxLines">${esc(T.result.options.maxLines)}</label>
            <input id="maxLines" type="number" min="1" max="3" step="1" value="${options.maxLines}">
          </div>
          <p class="field-hint">${esc(T.result.options.maxCharsHint)}</p>
          <button type="button" class="btn btn-ghost btn-sm" id="applyOptions">${esc(
            T.result.options.apply
          )}</button>
        </div>
        <div class="tool-panel">
          <h4>${esc(T.result.shift.title)}</h4>
          <p class="field-hint">${esc(T.result.shift.lead)}</p>
          <div class="field-row">
            <label for="shiftMs">${esc(T.result.shift.ms)}</label>
            <input id="shiftMs" type="number" step="50" inputmode="numeric" placeholder="500">
            <div class="preset-inline">
              <button type="button" class="btn btn-ghost btn-sm" data-shift="-500">-500</button>
              <button type="button" class="btn btn-ghost btn-sm" data-shift="500">+500</button>
            </div>
          </div>
          <div class="field-row field-row-2">
            <label for="rangeFrom">${esc(T.result.shift.from)}</label>
            <input id="rangeFrom" type="number" min="1" step="1" placeholder="1">
            <label for="rangeTo">${esc(T.result.shift.to)}</label>
            <input id="rangeTo" type="number" min="1" step="1" placeholder="${state.cues.length}">
          </div>
          <div class="shift-actions">
            <button type="button" class="btn btn-primary btn-sm" id="applyShift">${esc(T.result.shift.apply)}</button>
            <button type="button" class="btn btn-ghost btn-sm" id="resetShift">${esc(T.result.shift.reset)}</button>
          </div>
          <p class="shift-state" id="shiftState">${
            state.shiftTotal
              ? esc(fmt(T.result.shift.state, { value: E.formatShift(state.shiftTotal, LANG) }))
              : esc(T.result.shift.none)
          }</p>
        </div>
      </div>
    </section>

    <section class="result-section">
      <h3>${esc(T.result.previewTitle)}</h3>
      <p class="section-lead">${esc(fmt(T.result.previewLead, { n: shown.length }))}</p>
      <div class="sub-table-wrap">
        <table class="sub-table">
          <thead><tr><th class="num">${esc(T.result.table.num)}</th><th>${esc(
            T.result.table.time
          )}</th><th>${esc(T.result.table.text)}</th><th>${esc(T.result.table.status)}</th></tr></thead>
          <tbody>${shown.map((c) => cueRow(c, changedCue(c))).join('')}</tbody>
        </table>
      </div>
      ${
        state.cues.length > shown.length
          ? `<p class="preview-more" id="previewMore">${esc(
              fmt(T.result.moreCues, { n: state.cues.length - shown.length })
            )}</p>`
          : ''
      }
      ${
        locked
          ? `<div class="locked-note" id="cueLocked"><span><span class="lock-chip">Pro</span> ${esc(
              fmt(T.result.lockedCues, { n: state.cues.length })
            )}</span><button type="button" class="btn btn-primary btn-sm" data-unlock="cues">${esc(
              T.result.unlockCta
            )}</button></div>`
          : ''
      }
    </section>

    <section class="result-section" id="downloadSection">
      <h3>${esc(T.downloads.title)}</h3>
      <p class="section-lead">${esc(T.downloads.lead)}</p>
      <div class="format-row" role="group" aria-label="${esc(T.downloads.title)}">
        ${formats
          .map(
            (f) =>
              `<button type="button" class="format-btn ${
                state.format === f ? 'is-active' : ''
              }" data-format="${f}" aria-pressed="${state.format === f}">${esc(
                f === 'txt' ? T.downloads.txt : T.downloads[f]
              )}</button>`
          )
          .join('')}
      </div>
      <div class="download-row">
        <button type="button" class="btn btn-primary btn-lg" id="downloadBtn">${esc(
          locked ? T.downloads.downloadAll : `${T.downloads.download} ${
            state.format === 'txt' ? 'TXT' : state.format.toUpperCase()
          }`
        )}${locked ? ' <span class="lock-chip">Pro</span>' : ''}</button>
        ${
          locked
            ? `<button type="button" class="btn btn-ghost" id="downloadFreeBtn">${esc(T.downloads.freePart)}</button>`
            : ''
        }
        <button type="button" class="btn btn-subtle" id="resetDemo">${esc(
          LANG === 'ko' ? '다른 자막 보정' : 'Fix another subtitle'
        )}</button>
      </div>
      <p class="report-hint" id="downloadNote">${
        locked
          ? esc(fmt(T.downloads.freeNote, { n: E.LIMITS.cues }))
          : esc(T.downloads.note)
      }</p>
    </section>
  `;

  paintSticky();
}

function paintSticky() {
  const bar = $('stickyBar');
  if (!bar) return;
  if (!state.cues.length) {
    bar.hidden = true;
    document.body.classList.remove('has-sticky');
    return;
  }
  bar.hidden = false;
  document.body.classList.add('has-sticky');
  const text = $('stickyText');
  const sub = $('stickySub');
  if (text) text.textContent = `${state.cues.length} ${LANG === 'ko' ? '큐' : 'cues'} · ${fixedTotal()} ${
    LANG === 'ko' ? '고침' : 'fixed'
  }`;
  if (sub) sub.textContent = `${state.format.toUpperCase()} · ${E.formatShift(state.shiftTotal, LANG)}`;
}

function refresh() {
  renderFileChips();
  const resultStep = $('resultStep');
  if (resultStep) {
    const show = state.cues.length > 0;
    resultStep.hidden = !show;
    resultStep.classList.toggle('is-done', show);
  }
  renderResult();
  railStage();
}

/* --------------------------------- actions --------------------------------- */

function download(format = state.format, { partial = false } = {}) {
  if (!state.cues.length) return;
  const limit = visibleLimit();
  const source = Number.isFinite(limit) ? state.cues.slice(0, limit) : state.cues;
  const cues = partial ? source : source;
  if (lockedCount() > 0 && !partial) {
    openProModal('cues', { n: state.cues.length });
    return;
  }
  const text = E.serializeCues(cues, format, { lang: LANG });
  const name = E.fileNameFor(format, LANG).replace(
    /(\.[a-z]+)$/,
    partial || (Number.isFinite(limit) && state.cues.length > limit) ? `-first${E.LIMITS.cues}$1` : '$1'
  );
  const mime =
    format === 'txt' ? 'text/plain;charset=utf-8' : format === 'vtt' ? 'text/vtt;charset=utf-8' : 'application/x-subrip;charset=utf-8';
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast(fmt(T.downloads.toast, { name }));
}

function applyShift(delta) {
  const ms = Math.round(Number(delta) || 0);
  if (!ms) {
    toast(T.toast.badTime);
    return;
  }
  const from = Number(($('rangeFrom') && $('rangeFrom').value) || 1) || 1;
  const to = Number(($('rangeTo') && $('rangeTo').value) || 0) || Infinity;
  state.cues = E.shiftCues(state.cues, ms, { from, to });
  state.shiftTotal += ms;
  const stateEl = $('shiftState');
  if (stateEl) stateEl.textContent = fmt(T.result.shift.state, { value: E.formatShift(state.shiftTotal, LANG) });
  // Repaint the preview times without losing input focus.
  renderResult();
  toast(fmt(T.result.shift.applied, { value: E.formatShift(ms, LANG) }));
}

function resetShift() {
  applyOptions();
  toast(T.result.shift.resetDone);
}

function bindResultEvents() {
  const body = $('resultBody');
  if (!body) return;
  body.addEventListener('click', (e) => {
    const unlock = e.target.closest('[data-unlock]');
    if (unlock) {
      openProModal('cues', { n: state.cues.length });
      return;
    }
    if (e.target.closest('#applyOptions')) {
      const chars = Number(($('maxChars') && $('maxChars').value) || 0);
      const lines = Number(($('maxLines') && $('maxLines').value) || 0);
      options.maxChars = Math.min(80, Math.max(4, chars || options.maxChars));
      options.maxLines = Math.min(3, Math.max(1, lines || options.maxLines));
      applyOptions();
      toast(T.result.options.changed);
      return;
    }
    if (e.target.closest('#applyShift')) {
      applyShift(($('shiftMs') && $('shiftMs').value) || 0);
      return;
    }
    const preset = e.target.closest('[data-shift]');
    if (preset) {
      const input = $('shiftMs');
      if (input) input.value = preset.getAttribute('data-shift');
      applyShift(preset.getAttribute('data-shift'));
      return;
    }
    if (e.target.closest('#resetShift')) {
      resetShift();
      return;
    }
    const formatBtn = e.target.closest('[data-format]');
    if (formatBtn) {
      state.format = formatBtn.getAttribute('data-format');
      renderResult();
      return;
    }
    if (e.target.closest('#downloadBtn')) {
      if (lockedCount() > 0) {
        openProModal('cues', { n: state.cues.length });
        return;
      }
      download(state.format);
      return;
    }
    if (e.target.closest('#downloadFreeBtn')) {
      download(state.format, { partial: true });
      return;
    }
    if (e.target.closest('#resetDemo')) {
      resetState();
      refresh();
      const dz = $('dropzone');
      if (dz) dz.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });
  body.addEventListener('change', (e) => {
    if (e.target.id === 'maxChars' || e.target.id === 'maxLines') {
      // Applying happens on the button; a change alone must not surprise the user.
      void e.target;
    }
  });
}
/* -------------------------------- wiring ----------------------------------- */

function wireUpload() {
  const listEl = $('fileList');
  if (listEl) {
    listEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-error-dismiss]');
      if (!btn) return;
      state.errors.splice(Number(btn.getAttribute('data-error-dismiss')), 1);
      refresh();
    });
  }
  const dz = $('dropzone');
  const input = $('fileInput');
  if (input) {
    input.addEventListener('change', () => {
      addFiles(input.files);
      input.value = '';
    });
  }
  if (!dz) return;
  dz.addEventListener('click', () => input && input.click());
  dz.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (input) input.click();
    }
  });
  ['dragenter', 'dragover'].forEach((ev) =>
    dz.addEventListener(ev, (e) => {
      e.preventDefault();
      dz.classList.add('is-over');
    })
  );
  ['dragleave', 'drop'].forEach((ev) =>
    dz.addEventListener(ev, (e) => {
      e.preventDefault();
      dz.classList.remove('is-over');
    })
  );
  dz.addEventListener('drop', async (e) => {
    const files = await filesFromDataTransfer(e.dataTransfer);
    addFiles(files);
  });
}

function wireDemo() {
  document.querySelectorAll('[data-demo]').forEach((el) =>
    el.addEventListener('click', (e) => {
      e.preventDefault();
      loadDemo();
    })
  );
  const reset = $('demoReset');
  if (reset) {
    reset.addEventListener('click', () => {
      resetState();
      refresh();
      toast(T.toast.demoReset);
    });
  }
  const rail = $('railDownload');
  if (rail) {
    rail.addEventListener('click', () => {
      if (lockedCount() > 0) return openProModal('cues', { n: state.cues.length });
      download(state.format);
    });
  }
  const sticky = $('stickyDownload');
  if (sticky) {
    sticky.addEventListener('click', () => {
      if (lockedCount() > 0) return openProModal('cues', { n: state.cues.length });
      download(state.format);
    });
  }
}

function init() {
  initTheme();
  if (!CFG.tool || !$('resultBody')) {
    // Guide, Pro and privacy pages share the header and the license modal only.
    initPro();
    return;
  }
  wireUpload();
  wireDemo();
  bindResultEvents();
  initPro();
  onProChange(() => {
    refresh();
  });
  refresh();

  // Debug hook for the end-to-end tests.
  window.__SF_DEBUG__ = () => ({
    lang: LANG,
    format: state.file ? state.file.format : null,
    name: state.file ? state.file.name : null,
    demo: state.demo,
    generated: state.generated,
    pro: isPro(),
    originalCues: state.original.length,
    cues: state.cues.length,
    issues: state.before,
    fixed: state.fixed,
    remaining: remainingTotal(),
    shiftTotal: state.shiftTotal,
    times: state.cues.slice(0, 50).map((c) => [c.start, c.end]),
    options: { ...options },
    firstStart: state.cues.length ? state.cues[0].start : 0,
    lastEnd: state.cues.length ? state.cues[state.cues.length - 1].end : 0,
    locked: lockedCount(),
    formatChoice: state.format,
    text: state.cues.length ? E.serializeCues(state.cues, 'srt').slice(0, 300) : '',
    rail: [...document.querySelectorAll('.step-rail-item')].map((el) => el.dataset.state),
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
