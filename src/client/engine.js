/**
 * SubFix engine — pure subtitle functions, no DOM, no network.
 *
 * Everything runs in the visitor's browser: the .srt / .vtt / .txt file is parsed, checked,
 * repaired and written back locally. Nothing is uploaded.
 *
 * Time is kept in integer milliseconds throughout.
 */

/* --------------------------------- limits --------------------------------- */

export const LIMITS = { cues: 30 };

export function limitState({ cueCount = 0, isPro = false } = {}) {
  const limit = isPro ? Infinity : LIMITS.cues;
  return {
    limit,
    cueCount,
    overLimit: !isPro && cueCount > LIMITS.cues,
    locked: Math.max(0, cueCount - limit),
  };
}

/* -------------------------------- timecodes -------------------------------- */

const TS_RE = /^\s*(-)?(?:(\d{1,3}):)?(\d{1,3}):(\d{1,2})[,.](\d{1,3})\s*$/;
const TS_NO_MS_RE = /^\s*(-)?(?:(\d{1,3}):)?(\d{1,3}):(\d{1,2})\s*$/;

/**
 * Parses "01:02:03,456", "02:03.456", "1:02:03.4" or "00:00:03" to milliseconds.
 * Returns null when the text is not a timecode. A leading "-" keeps the sign, so the
 * checker can report negative timecodes instead of silently clamping them.
 */
export function parseTimestamp(raw) {
  const text = String(raw == null ? '' : raw).trim();
  let m = TS_RE.exec(text);
  let msDigits = null;
  if (!m) {
    m = TS_NO_MS_RE.exec(text);
    if (!m) return null;
  } else {
    msDigits = m[5];
  }
  const sign = m[1] ? -1 : 1;
  const h = m[2] === undefined ? 0 : Number(m[2]);
  const mm = Number(m[3]);
  const ss = Number(m[4]);
  let ms = 0;
  if (msDigits !== null) {
    const d = String(msDigits);
    ms = Number(d.length === 1 ? `${d}00` : d.length === 2 ? `${d}0` : d.slice(0, 3));
  }
  if (mm > 59 || ss > 59) return null;
  return sign * ((h * 3600 + mm * 60 + ss) * 1000 + ms);
}

export function formatTimestamp(value, style = 'srt') {
  const sign = value < 0 ? '-' : '';
  let t = Math.round(Math.abs(Number(value) || 0));
  const h = Math.floor(t / 3600000);
  t -= h * 3600000;
  const m = Math.floor(t / 60000);
  t -= m * 60000;
  const s = Math.floor(t / 1000);
  const ms = t - s * 1000;
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const sep = style === 'vtt' ? '.' : ',';
  return `${sign}${pad(h)}:${pad(m)}:${pad(s)}${sep}${pad(ms, 3)}`;
}

/** Human duration: 1:02:03.456 → 1h 02m 03s, 00:04.200 → 0:04.2 */
export function formatClock(ms, lang = 'ko') {
  const total = Math.max(0, Math.round(Number(ms) || 0));
  const h = Math.floor(total / 3600000);
  const m = Math.floor((total % 3600000) / 60000);
  const s = Math.floor((total % 60000) / 1000);
  const tenth = Math.floor((total % 1000) / 100);
  if (lang === 'ko') {
    if (h) return `${h}시간 ${String(m).padStart(2, '0')}분`;
    if (m) return `${m}분 ${String(s).padStart(2, '0')}초`;
    return `${s}.${tenth}초`;
  }
  if (h) return `${h}h ${String(m).padStart(2, '0')}m`;
  if (m) return `${m}m ${String(s).padStart(2, '0')}s`;
  return `${s}.${tenth}s`;
}

/** Absolute shift display: +500ms / -1.5s */
export function formatShift(ms, lang = 'ko') {
  const v = Math.round(Number(ms) || 0);
  const sign = v > 0 ? '+' : v < 0 ? '−' : '';
  const abs = Math.abs(v);
  if (abs >= 1000 && abs % 1000 === 0) return `${sign}${abs / 1000}${lang === 'ko' ? '초' : 's'}`;
  return `${sign}${abs}ms`;
}

/* --------------------------------- parsing --------------------------------- */

/** Decodes subtitle bytes: BOM, strict UTF-8, EUC-KR/CP949, then Windows-1252. */
export function decodeBytes(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (b.length >= 3 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) {
    return { text: new TextDecoder('utf-8').decode(b.subarray(3)), encoding: 'utf-8' };
  }
  if (b.length >= 2 && b[0] === 0xff && b[1] === 0xfe) {
    return { text: new TextDecoder('utf-16le').decode(b.subarray(2)), encoding: 'utf-16le' };
  }
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(b), encoding: 'utf-8' };
  } catch {
    /* not UTF-8 */
  }
  try {
    return { text: new TextDecoder('euc-kr', { fatal: true }).decode(b), encoding: 'euc-kr' };
  } catch {
    /* not EUC-KR */
  }
  return { text: new TextDecoder('windows-1252').decode(b), encoding: 'cp1252' };
}

export function detectFormat(name = '', text = '') {
  const ext = String(name).split('.').pop().toLowerCase();
  if (ext === 'srt' || ext === 'vtt' || ext === 'txt') return ext;
  const head = String(text).replace(/^\uFEFF/, '').trimStart().slice(0, 200);
  if (/^WEBVTT/i.test(head)) return 'vtt';
  if (/-->/.test(head) && /\d,\d{3}/.test(head)) return 'srt';
  if (/-->/.test(head)) return 'vtt';
  return 'txt';
}

function cueFromTimeLine(line) {
  const m = /^\s*(\S.*?)\s*-->\s*(\S+)(?:\s+(.*))?$/.exec(line);
  if (!m) return null;
  const start = parseTimestamp(m[1]);
  const end = parseTimestamp(m[2]);
  if (start === null || end === null) return null;
  return { start, end, settings: (m[3] || '').trim() };
}

function cleanCueText(lines) {
  return lines
    .map((l) => String(l).replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').trim())
    .filter((l, i, arr) => l !== '' || (i > 0 && arr[i - 1] !== ''))
    .join('\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

/**
 * Parses SRT or VTT text into cues.
 * Malformed blocks are kept when a time line exists; blocks without one are skipped and
 * reported through `skipped` so the UI can say what it ignored.
 */
export function parseTimedText(text, format = 'srt') {
  const src = String(text == null ? '' : text).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const normalized = src.replace(/\n{3,}/g, '\n\n');
  const blocks = normalized.split('\n\n');
  const cues = [];
  let skipped = 0;

  for (let block of blocks) {
    const lines = block.split('\n').filter((l, i, arr) => !(i === 0 && l.trim() === ''));
    if (!lines.length) continue;
    if (/^WEBVTT/.test(lines[0].trim())) {
      if (lines.length === 1) continue;
      lines.shift();
    }
    if (/^(NOTE|STYLE|REGION)\b/.test(lines[0].trim())) continue;

    let body = lines;
    let id = '';
    let timeLineAt = body.findIndex((l) => l.includes('-->'));
    if (timeLineAt === -1) {
      // A VTT cue may carry an identifier on its own line before the timecodes; if the
      // block has a second line with timecodes, treat the first as the id.
      if (body.length > 1 && body[1].includes('-->')) {
        id = body[0].trim();
        timeLineAt = 1;
      } else {
        skipped += 1;
        continue;
      }
    } else if (timeLineAt > 0 && format === 'vtt') {
      // VTT cue identifier (SRT's number in the same position is simply ignored).
      id = body[0].trim();
    }
    const time = cueFromTimeLine(body[timeLineAt]);
    if (!time) {
      skipped += 1;
      continue;
    }
    const textLines = body.slice(timeLineAt + 1);
    cues.push({
      index: cues.length + 1,
      start: time.start,
      end: time.end,
      settings: time.settings || '',
      id: format === 'vtt' && id ? id : '',
      text: cleanCueText(textLines),
    });
  }
  return { cues, skipped };
}

/** Plain script: every non-empty line becomes one cue (no timecodes). */
export function parsePlainText(text) {
  const src = String(text == null ? '' : text).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const lines = src.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  return { cues: lines.map((line, i) => ({ index: i + 1, start: 0, end: 0, text: line, settings: '', id: '' })), skipped: 0 };
}

export function parseSubtitle({ name = '', text = '' } = {}) {
  const format = detectFormat(name, text);
  if (format === 'txt') {
    const { cues, skipped } = parsePlainText(text);
    return { format, cues, skipped, needsTiming: true };
  }
  const { cues, skipped } = parseTimedText(text, format);
  return { format, cues, skipped, needsTiming: false };
}

/** Assigns timings to untimed lines at a readable speed. */
export function timePlainCues(cues, { lang = 'ko', gap = 120 } = {}) {
  const cps = lang === 'ko' ? 13 : 17;
  let cursor = 400;
  return cues.map((cue, i) => {
    const chars = countChars(cue.text);
    const dur = Math.max(900, Math.round((chars / cps) * 1000) + 350);
    const start = cursor;
    const end = start + dur;
    cursor = end + gap;
    return { ...cue, index: i + 1, start, end };
  });
}

export function countChars(text) {
  return String(text == null ? '' : text).replace(/\s+/g, ' ').trim().length;
}

/** Korean vs Latin script, used to pick the default characters-per-line value. */
export function detectScriptLang(text) {
  const t = String(text || '');
  const hangul = (t.match(/[\uAC00-\uD7A3\u1100-\u11FF\u3130-\u318F]/g) || []).length;
  const latin = (t.match(/[A-Za-z]/g) || []).length;
  const kana = (t.match(/[\u3040-\u30FF]/g) || []).length;
  if (hangul && hangul >= latin) return 'ko';
  if (latin) return 'en';
  if (kana) return 'ja';
  return 'ko';
}

/* -------------------------------- checking --------------------------------- */

export const ISSUE_TYPES = [
  'negative',
  'reversed',
  'overlap',
  'short',
  'long',
  'empty',
  'duplicate',
  'spacing',
  'untimed',
];

/**
 * Finds problems without changing anything.
 * Each issue: { type, cue (1-based), at (array index), detail }.
 */
export function checkCues(cues, opts = {}) {
  const maxChars = Number(opts.maxChars) || 18;
  const maxLines = Number(opts.maxLines) || 2;
  const minDuration = Number(opts.minDuration) || 500;
  const untimed = !!opts.untimed;
  const issues = [];
  let prevEnd = null;

  cues.forEach((cue, at) => {
    const n = cue.index || at + 1;
    if (untimed || (cue.start === 0 && cue.end === 0 && cues.some((c) => c.end > 0) === false)) {
      issues.push({ type: 'untimed', cue: n, at, detail: {} });
    }
    if (cue.start < 0 || cue.end < 0) {
      issues.push({ type: 'negative', cue: n, at, detail: { start: cue.start, end: cue.end } });
    }
    if (cue.end <= cue.start) {
      issues.push({ type: 'reversed', cue: n, at, detail: { start: cue.start, end: cue.end } });
    } else if (cue.end - cue.start < minDuration) {
      issues.push({ type: 'short', cue: n, at, detail: { duration: cue.end - cue.start } });
    }
    if (prevEnd !== null && cue.start < prevEnd) {
      issues.push({ type: 'overlap', cue: n, at, detail: { by: prevEnd - cue.start } });
    }
    if (!String(cue.text || '').trim()) {
      issues.push({ type: 'empty', cue: n, at, detail: {} });
    } else {
      const lines = String(cue.text).split('\n');
      if (lines.some((l) => countChars(l) > maxChars) || lines.length > maxLines) {
        issues.push({
          type: 'long',
          cue: n,
          at,
          detail: { longest: Math.max(...lines.map(countChars)), lines: lines.length },
        });
      }
      if (/^[ \t]|[ \t]$|\u00a0|[ \t]{2,}/.test(String(cue.text)) || /\n\s*\n/.test(String(cue.text))) {
        issues.push({ type: 'spacing', cue: n, at, detail: {} });
      }
      const prev = cues[at - 1];
      if (prev && String(prev.text || '').trim() === String(cue.text).trim() && cue.start - prev.start < 1200) {
        issues.push({ type: 'duplicate', cue: n, at, detail: {} });
      } else if (
        cues
          .slice(Math.max(0, at - 3), at)
          .some(
            (p) =>
              String(p.text || '').trim() === String(cue.text).trim() &&
              Math.abs(cue.start - p.end) < 1600
          )
      ) {
        issues.push({ type: 'duplicate', cue: n, at, detail: {} });
      }
    }
    if (cue.end > cue.start) prevEnd = cue.end;
  });

  const byType = {};
  for (const issue of issues) byType[issue.type] = (byType[issue.type] || 0) + 1;
  return { issues, byType, total: issues.length };
}

/* -------------------------------- repairing -------------------------------- */

/** Splits a long word that has no spaces (URLs, CJK runs) at the character limit. */
function hardSplit(word, maxChars) {
  const out = [];
  let rest = word;
  while (countChars(rest) > maxChars) {
    out.push(rest.slice(0, maxChars));
    rest = rest.slice(maxChars);
  }
  if (rest) out.push(rest);
  return out;
}

/**
 * Breaks text into lines no longer than `maxChars`, using as few lines as possible and
 * balancing their length so a two-line cue does not end with an orphan word.
 * Text is never dropped.
 */
export function layoutLines(text, maxChars = 18) {
  const limit = Math.max(4, Number(maxChars) || 18);
  const linesIn = String(text == null ? '' : text)
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map((l) => l.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean);
  const flat = linesIn.join(' ').replace(/\s+/g, ' ').trim();
  if (!flat) return [];
  const words = [];
  for (const w of flat.split(' ')) {
    if (countChars(w) > limit) words.push(...hardSplit(w, limit));
    else words.push(w);
  }
  const total = countChars(flat);
  const needed = Math.max(1, Math.ceil(total / limit));
  const greedy = (width) => {
    const out = [];
    let line = '';
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (countChars(next) <= width || !line) line = next;
      else {
        out.push(line);
        line = word;
      }
    }
    if (line) out.push(line);
    return out;
  };
  // Start from the balanced width and widen until the cue fits in the fewest possible
  // lines, so 27 Korean characters become two 17/12 lines rather than three stubs.
  let lines = greedy(limit);
  for (let width = Math.max(1, Math.ceil(total / needed)); width <= limit; width += 1) {
    const candidate = greedy(width);
    if (candidate.length <= needed) {
      lines = candidate;
      break;
    }
  }
  const final = [];
  for (const l of lines) {
    if (countChars(l) <= limit) final.push(l);
    else final.push(...hardSplit(l, limit));
  }
  return final;
}

/** Re-wraps text to `maxChars` per line and about `maxLines` lines. */
export function wrapText(text, maxChars = 18, maxLines = 2) {
  void maxLines;
  return layoutLines(text, maxChars).join('\n');
}

/** Reads a cue aloud at a comfortable speed; used when a broken timecode gives no duration. */
export function estimateDuration(text, lang = 'ko') {
  const cps = lang === 'ko' ? 13 : 17;
  return Math.min(6000, Math.max(900, Math.round((countChars(text) / cps) * 1000) + 350));
}

/**
 * Repairs a cue list and reports how many problems it fixed per type.
 * Order: text first (wrap/clean), then timecodes (clamp, reorder, remove overlap).
 */
export function fixCues(cues, opts = {}) {
  const maxChars = Number(opts.maxChars) || 18;
  const maxLines = Number(opts.maxLines) || 2;
  const minDuration = Number(opts.minDuration) || 500;
  const gap = Number.isFinite(opts.gap) ? Number(opts.gap) : 0;
  const lang = opts.lang === 'en' ? 'en' : 'ko';
  const fixed = {};

  const bump = (type) => {
    fixed[type] = (fixed[type] || 0) + 1;
  };

  let out = cues.map((cue) => ({ ...cue }));
  const before = checkCues(out, { maxChars, maxLines, minDuration });
  const flagged = before.byType;

  // 1. Text: tidy spaces, then lay out balanced lines. A cue that needs more than
  // `maxLines` lines is split into several cues with proportional timing.
  const laidOut = [];
  for (const cue of cues) {
    const clean = String(cue.text == null ? '' : cue.text)
      .replace(/\u00a0/g, ' ')
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .map((l) => l.replace(/[ \t]+/g, ' ').trim())
      .filter(Boolean)
      .join(' ')
      .trim();
    if (!clean) {
      laidOut.push({ ...cue, text: '' });
      continue;
    }
    const lines = layoutLines(clean, maxChars);
    const groups = [];
    for (let i = 0; i < lines.length; i += maxLines) groups.push(lines.slice(i, i + maxLines));
    if (groups.length <= 1) {
      laidOut.push({ ...cue, text: groups[0].join('\n') });
      continue;
    }
    fixed.split = (fixed.split || 0) + 1;
    const weights = groups.map((g) => Math.max(1, countChars(g.join(' '))));
    const sumW = weights.reduce((a, b) => a + b, 0);
    const duration = Math.max(minDuration * groups.length, cue.end - cue.start);
    let cursor = cue.start;
    groups.forEach((group, i) => {
      const share = i === groups.length - 1 ? cue.start + duration - cursor : Math.round((duration * weights[i]) / sumW);
      const end = cursor + Math.max(300, share);
      laidOut.push({ ...cue, start: cursor, end, text: group.join('\n'), splitOf: cue.index });
      cursor = end;
    });
  }
  out = laidOut;

  // 2. Timecodes: clamp negatives, swap a reversed pair, and size a broken cue from its text
  // so one bad line cannot stretch into a ten-second block.
  out = out.map((cue) => {
    let start = cue.start;
    let end = cue.end;
    if (start < 0) {
      start = 0;
      end = start + estimateDuration(cue.text, lang);
    } else if (end <= start) {
      if (end >= 0) {
        const swap = start;
        start = end;
        end = swap;
      }
      if (end <= start) end = start + estimateDuration(cue.text, lang);
    } else if (end - start < minDuration) {
      end = start + minDuration;
    }
    return { ...cue, start, end };
  });

  // 3. Overlaps: push the later cue to start after the previous one ends.
  let prevEnd = null;
  out = out.map((cue) => {
    if (prevEnd !== null && cue.start < prevEnd + gap) {
      const duration = Math.max(minDuration, cue.end - cue.start);
      const start = prevEnd + gap;
      const end = start + duration;
      prevEnd = end;
      return { ...cue, start, end };
    }
    prevEnd = Math.max(prevEnd === null ? 0 : prevEnd, cue.end);
    return cue;
  });

  // 4. Drop empty cues and consecutive duplicates with no breathing room.
  const removed = { empty: 0, duplicate: 0 };
  const kept = [];
  for (const cue of out) {
    if (!cue.text) {
      removed.empty += 1;
      continue;
    }
    const twin = kept
      .slice(-3)
      .find((p) => p.text === cue.text && Math.abs(cue.start - p.end) < 1600);
    if (twin) {
      removed.duplicate += 1;
      continue;
    }
    kept.push(cue);
  }
  out = kept.map((cue, i) => ({ ...cue, index: i + 1 }));

  // Report what was found against what remains.
  const after = checkCues(out, { maxChars, maxLines, minDuration, untimed: opts.untimed });

  for (const type of Object.keys(flagged)) {
    const remaining = after.byType[type] || 0;
    const repaired = Math.max(0, flagged[type] - remaining);
    if (type === 'empty') {
      const count = flagged.empty;
      if (count) fixed.empty = count;
    } else if (type === 'duplicate') {
      if (removed.duplicate) fixed.duplicate = removed.duplicate;
      else if (repaired) fixed.duplicate = repaired;
    } else if (repaired) {
      fixed[type] = repaired;
    }
  }
  if (removed.empty && !fixed.empty) fixed.empty = removed.empty;

  return { cues: out, fixed, before: flagged, after: after.byType, removed };
}

/* --------------------------------- shifting -------------------------------- */

/**
 * Moves every cue (or cues from..to, 1-based inclusive) by delta milliseconds.
 * Results never go below zero; a cue pushed past zero is clamped so the file stays valid.
 */
export function shiftCues(cues, delta, { from = 1, to = Infinity } = {}) {
  const d = Math.round(Number(delta) || 0);
  const first = Math.max(1, Number(from) || 1);
  const last = Number(to) === 0 || !Number.isFinite(Number(to)) ? Infinity : Number(to);
  let lowest = Infinity;
  const shifted = cues.map((cue) => {
    if (cue.index < first || cue.index > last) return { ...cue };
    lowest = Math.min(lowest, cue.start + d);
    return { ...cue, start: cue.start + d, end: cue.end + d };
  });
  // If the earliest shifted cue would land before zero, lift the whole selection by the
  // same amount so the relative timing of the selection is preserved.
  const lift = lowest < 0 ? -lowest : 0;
  return shifted.map((cue) =>
    cue.index >= first && cue.index <= last ? { ...cue, start: cue.start + lift, end: cue.end + lift } : cue
  );
}

/** Seconds of audio covered by the file, from the first start to the last end. */
export function totalSpan(cues) {
  if (!cues.length) return 0;
  const starts = cues.map((c) => c.start);
  const ends = cues.map((c) => c.end);
  return Math.max(0, Math.max(...ends) - Math.min(...starts));
}

/* -------------------------------- serializing ------------------------------ */

export function serializeCues(cues, format = 'srt', { lang = 'ko' } = {}) {
  const list = cues.map((cue, i) => ({ ...cue, index: i + 1 }));
  if (format === 'txt') {
    return `${list.map((c) => c.text).join('\n\n')}\n`;
  }
  if (format === 'vtt') {
    const body = list
      .map(
        (c) =>
          `${c.index}\n${formatTimestamp(c.start, 'vtt')} --> ${formatTimestamp(c.end, 'vtt')}${
            c.settings ? ` ${c.settings}` : ''
          }\n${c.text}`
      )
      .join('\n\n');
    return `WEBVTT\n\n${body}\n`;
  }
  return (
    list
      .map(
        (c) =>
          `${c.index}\n${formatTimestamp(c.start, 'srt')} --> ${formatTimestamp(c.end, 'srt')}\n${c.text}`
      )
      .join('\n\n') + '\n'
  );
}

/* --------------------------------- summaries ------------------------------- */

export function summarize(cues, opts = {}) {
  const durations = cues.map((c) => Math.max(0, c.end - c.start));
  const chars = cues.reduce((n, c) => n + countChars(c.text), 0);
  const avg = durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0;
  return {
    cues: cues.length,
    span: totalSpan(cues),
    avgDuration: avg,
    chars,
    lines: cues.reduce((n, c) => n + String(c.text || '').split('\n').filter(Boolean).length, 0),
    longestLine: cues.reduce(
      (n, c) => Math.max(n, ...String(c.text || '').split('\n').map(countChars), 0),
      0
    ),
    firstStart: cues.length ? Math.min(...cues.map((c) => c.start)) : 0,
    lastEnd: cues.length ? Math.max(...cues.map((c) => c.end)) : 0,
  };
}

export function fileNameFor(kind, lang = 'ko', date = new Date()) {
  const d = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const base = lang === 'ko' ? 'subfix-자막보정' : 'subfix-clean';
  return `${base}-${d}.${kind}`;
}

/** Builds a `.zip`-free plain text delivery note when the user asks for one file. */
export function issueCounts(byType) {
  return ISSUE_TYPES.filter((t) => byType[t]).map((t) => ({ type: t, count: byType[t] }));
}
