import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as E from '../src/client/engine.js';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const fixture = (name) => fs.readFileSync(path.join(root, 'testdata', name), 'utf8');

/* ----------------------------------- time ---------------------------------- */

test('parses every timecode shape a subtitle file uses', () => {
  assert.equal(E.parseTimestamp('00:00:01,000'), 1000);
  assert.equal(E.parseTimestamp('01:02:03,456'), 3723456);
  assert.equal(E.parseTimestamp('00:00:01.500'), 1500);
  assert.equal(E.parseTimestamp('02:03.250'), 123250);
  assert.equal(E.parseTimestamp('00:00:04'), 4000);
  assert.equal(E.parseTimestamp('00:00:01,4'), 1400);
  assert.equal(E.parseTimestamp('00:00:01,40'), 1400);
  assert.equal(E.parseTimestamp('-00:00:01,200'), -1200);
  assert.equal(E.parseTimestamp('00:61:00,000'), null, 'minutes above 59 are not a timecode');
  assert.equal(E.parseTimestamp('hello'), null);
  assert.equal(E.parseTimestamp(''), null);
  assert.equal(E.parseTimestamp(null), null);
});

test('formats SRT with a comma and VTT with a dot', () => {
  assert.equal(E.formatTimestamp(3723456, 'srt'), '01:02:03,456');
  assert.equal(E.formatTimestamp(3723456, 'vtt'), '01:02:03.456');
  assert.equal(E.formatTimestamp(0, 'srt'), '00:00:00,000');
  assert.equal(E.formatTimestamp(-1500, 'srt'), '-00:00:01,500');
  assert.equal(E.formatTimestamp(1500), '00:00:01,500');
});

test('human clock and shift strings are short', () => {
  assert.equal(E.formatClock(3723456, 'ko'), '1시간 02분');
  assert.equal(E.formatClock(65000, 'ko'), '1분 05초');
  assert.equal(E.formatClock(4200, 'ko'), '4.2초');
  assert.equal(E.formatClock(65000, 'en'), '1m 05s');
  assert.equal(E.formatShift(500, 'ko'), '+500ms');
  assert.equal(E.formatShift(-1500, 'ko'), '−1500ms');
  assert.equal(E.formatShift(2000, 'en'), '+2s');
  assert.equal(E.formatShift(0, 'ko'), '0ms');
});

/* --------------------------------- parsing --------------------------------- */

test('detects the format from the extension and from the content', () => {
  assert.equal(E.detectFormat('a.srt', 'anything'), 'srt');
  assert.equal(E.detectFormat('a.vtt', 'anything'), 'vtt');
  assert.equal(E.detectFormat('a.txt', 'anything'), 'txt');
  assert.equal(E.detectFormat('noext', 'WEBVTT\n\n00:00:01.000 --> 00:00:02.000\nHi'), 'vtt');
  assert.equal(E.detectFormat('noext', '1\n00:00:01,000 --> 00:00:02,000\nHi'), 'srt');
  assert.equal(E.detectFormat('noext', 'Just a script line'), 'txt');
});

test('parses SRT cues, numbering them and cleaning whitespace', () => {
  const { cues, skipped } = E.parseSubtitle({ name: 'a.srt', text: fixture('sample.srt') });
  assert.equal(skipped, 0);
  assert.equal(cues.length, 7);
  assert.equal(cues[0].start, 1000);
  assert.equal(cues[0].end, 4500);
  assert.match(cues[0].text, /^안녕하세요/);
  assert.equal(cues[3].start, -500, 'a negative timecode is kept for the checker');
  assert.equal(cues[5].text, '', 'an empty cue is kept so it can be reported');
  assert.equal(cues[6].text, '공백이 많은 줄입니다.', 'inner runs of spaces collapse');
});

test('parses VTT headers, notes, cue ids and cue settings', () => {
  const { cues } = E.parseSubtitle({ name: 'a.vtt', text: fixture('sample.vtt') });
  assert.equal(cues.length, 5);
  assert.equal(cues[0].id, 'intro');
  assert.equal(cues[0].settings, 'align:start position:10%');
  assert.equal(cues[0].start, 500);
  assert.equal(cues[1].id, 'second');
  assert.equal(cues[4].text, 'The last cue has extra spaces.');
});

test('skips blocks without a timecode instead of crashing', () => {
  const text = '1\nnot a time line\nHello\n\n2\n00:00:02,000 --> 00:00:03,000\nReal cue\n';
  const { cues, skipped } = E.parseSubtitle({ name: 'a.srt', text });
  assert.equal(cues.length, 1);
  assert.equal(cues[0].text, 'Real cue');
  assert.equal(skipped, 1);
});

test('a plain script becomes cues and gets readable timings', () => {
  const parsed = E.parseSubtitle({ name: 'script.txt', text: fixture('script.txt') });
  assert.equal(parsed.format, 'txt');
  assert.equal(parsed.needsTiming, true);
  assert.equal(parsed.cues.length, 3);
  assert.equal(parsed.cues[0].start, 0);
  const timed = E.timePlainCues(parsed.cues, { lang: 'ko' });
  assert.ok(timed[0].start >= 0 && timed[0].end > timed[0].start);
  assert.ok(timed[1].start > timed[0].end, 'cues do not overlap');
  assert.ok(timed[2].end > timed[2].start);
});

test('detects Korean and Latin scripts', () => {
  assert.equal(E.detectScriptLang('안녕하세요 자막입니다'), 'ko');
  assert.equal(E.detectScriptLang('Hello subtitle'), 'en');
  assert.equal(E.detectScriptLang('SubFix는 자막을 고칩니다'), 'ko');
  assert.equal(E.detectScriptLang('12345'), 'ko', 'falls back to Korean');
});

/* --------------------------------- checking -------------------------------- */

test('finds every problem class in the messy sample', () => {
  const { cues } = E.parseSubtitle({ name: 'a.srt', text: fixture('sample.srt') });
  const report = E.checkCues(cues, { maxChars: 18, maxLines: 2 });
  assert.equal(report.byType.long, 2);
  assert.equal(report.byType.overlap, 2);
  assert.equal(report.byType.reversed, 1);
  assert.equal(report.byType.negative, 1);
  assert.equal(report.byType.short, 1);
  assert.equal(report.byType.empty, 1);
  assert.equal(report.total, 8);
});

test('a clean file reports nothing', () => {
  const { cues } = E.parseSubtitle({ name: 'big.srt', text: fixture('big.srt') });
  const report = E.checkCues(cues, { maxChars: 18, maxLines: 2 });
  assert.equal(report.total, 0);
});

test('duplicate consecutive cues are found', () => {
  const { cues } = E.parseSubtitle({ name: 'dupes.srt', text: fixture('dupes.srt') });
  const report = E.checkCues(cues, { maxChars: 18, maxLines: 2 });
  assert.equal(report.byType.duplicate, 1);
});

/* -------------------------------- repairing -------------------------------- */

test('repairs the messy sample completely', () => {
  const { cues } = E.parseSubtitle({ name: 'a.srt', text: fixture('sample.srt') });
  const result = E.fixCues(cues, { maxChars: 18, maxLines: 2, lang: 'ko' });
  assert.equal(result.after.overlap, undefined, 'no overlap remains');
  assert.equal(result.after.reversed, undefined, 'no reversed time remains');
  assert.equal(result.after.negative, undefined, 'no negative time remains');
  assert.equal(result.after.empty, undefined, 'no empty cue remains');
  assert.equal(result.after.long, undefined, 'every line fits');
  assert.equal(result.cues.length, 7, 'the empty cue was removed, the long cue was split');
  assert.ok(result.cues.every((c) => c.start >= 0));
  assert.ok(result.cues.every((c) => c.end > c.start));
  for (let i = 1; i < result.cues.length; i += 1) {
    assert.ok(result.cues[i].start >= result.cues[i - 1].end, `cue ${i + 1} does not overlap`);
  }
  assert.equal(result.fixed.split, 1);
  assert.equal(result.fixed.negative, 1);
  assert.equal(result.fixed.reversed, 1);
  assert.equal(result.fixed.empty, 1);
});

test('a reversed timecode is swapped instead of pushed later', () => {
  const cues = [{ index: 1, start: 8000, end: 7000, text: '역전' }];
  const { cues: fixed } = E.fixCues(cues, { maxChars: 18, lang: 'ko' });
  assert.equal(fixed[0].start, 7000);
  assert.equal(fixed[0].end, 8000);
});

test('a negative timecode restarts at zero and gets a readable length', () => {
  const cues = [{ index: 1, start: -1200, end: 9000, text: '음수 타임코드입니다.' }];
  const { cues: fixed, fixed: counts } = E.fixCues(cues, { maxChars: 18, lang: 'ko' });
  assert.equal(fixed[0].start, 0);
  assert.ok(fixed[0].end - fixed[0].start >= 900);
  assert.ok(fixed[0].end - fixed[0].start <= 2000, 'a broken cue is not stretched to nine seconds');
  assert.equal(counts.negative, 1);
});

test('long lines wrap without dropping text and split into more cues', () => {
  const text =
    '안녕하세요. 오늘은 자막을 정리하는 방법을 보여드립니다. 이 문장은 한 줄에 다 들어가지 않아서 두 줄로 나뉘어야 합니다.';
  const cues = [{ index: 1, start: 1000, end: 8000, text }];
  const { cues: fixed } = E.fixCues(cues, { maxChars: 18, maxLines: 2, lang: 'ko' });
  assert.ok(fixed.length >= 2, 'a long cue is split');
  const joined = fixed.map((c) => c.text).join(' ').replace(/\s+/g, ' ').trim();
  const original = [...text.replace(/\s+/g, ' ').trim()].filter((ch) => ch !== ' ').join('');
  const after = [...joined].filter((ch) => ch !== ' ').join('');
  assert.equal(after, original, 'no character was lost');
  for (const cue of fixed) {
    for (const line of cue.text.split('\n')) assert.ok(E.countChars(line) <= 18, line);
    assert.ok(cue.text.split('\n').length <= 2);
  }
  assert.ok(fixed[0].end <= fixed[1].start);
});

test('line layout balances a two-line cue instead of leaving one word alone', () => {
  assert.deepEqual(E.layoutLines('SubFix는 겹치는 타임코드를 자동으로 찾아냅니다.', 18), [
    'SubFix는 겹치는 타임코드를',
    '자동으로 찾아냅니다.',
  ]);
  assert.deepEqual(E.layoutLines('Hello and welcome to this short sample subtitle file.', 42), [
    'Hello and welcome to this',
    'short sample subtitle file.',
  ]);
  assert.deepEqual(E.layoutLines('짧은 줄', 18), ['짧은 줄']);
  assert.deepEqual(E.layoutLines('', 18), []);
});

test('duplicate cues are removed and the rest renumbered', () => {
  const { cues } = E.parseSubtitle({ name: 'dupes.srt', text: fixture('dupes.srt') });
  const { cues: fixed, fixed: counts } = E.fixCues(cues, { maxChars: 18, lang: 'ko' });
  assert.equal(fixed.length, 2);
  assert.equal(fixed[1].index, 2);
  assert.equal(counts.duplicate, 1);
});

test('VTT cue settings survive a repair', () => {
  const { cues } = E.parseSubtitle({ name: 'a.vtt', text: fixture('sample.vtt') });
  const { cues: fixed } = E.fixCues(cues, { maxChars: 42, maxLines: 2, lang: 'en' });
  assert.equal(fixed[0].settings, 'align:start position:10%');
});

test('estimateDuration grows with text and stays within limits', () => {
  assert.ok(E.estimateDuration('짧음', 'ko') >= 900);
  assert.ok(E.estimateDuration('아주 긴 문장입니다. '.repeat(20), 'ko') <= 6000);
  assert.ok(E.estimateDuration('A much longer English sentence for the estimate.', 'en') > 900);
});

/* --------------------------------- shifting -------------------------------- */

test('shifts every cue by the same amount', () => {
  const cues = [
    { index: 1, start: 1000, end: 2000, text: 'a' },
    { index: 2, start: 3000, end: 4000, text: 'b' },
  ];
  const up = E.shiftCues(cues, 500);
  assert.deepEqual(up.map((c) => [c.start, c.end]), [
    [1500, 2500],
    [3500, 4500],
  ]);
  const down = E.shiftCues(cues, -800);
  assert.deepEqual(down.map((c) => [c.start, c.end]), [
    [200, 1200],
    [2200, 3200],
  ]);
});

test('shifts only a cue range', () => {
  const cues = [
    { index: 1, start: 1000, end: 2000, text: 'a' },
    { index: 2, start: 3000, end: 4000, text: 'b' },
    { index: 3, start: 5000, end: 6000, text: 'c' },
  ];
  const out = E.shiftCues(cues, 1000, { from: 2, to: 2 });
  assert.deepEqual(out.map((c) => c.start), [1000, 4000, 5000]);
});

test('a shift never sends a cue below zero, and keeps relative timing', () => {
  const cues = [
    { index: 1, start: 1000, end: 2000, text: 'a' },
    { index: 2, start: 3000, end: 4000, text: 'b' },
  ];
  const out = E.shiftCues(cues, -1500);
  assert.equal(out[0].start, 0);
  assert.equal(out[1].start, 2000);
  assert.equal(out[1].start - out[0].start, 2000);
});

/* -------------------------------- output ----------------------------------- */

test('serialises SRT with numbering, comma timecodes and a blank line', () => {
  const cues = [
    { index: 1, start: 1000, end: 2500, text: '첫 줄\n둘째 줄' },
    { index: 5, start: 3000, end: 4000, text: '다음' },
  ];
  const out = E.serializeCues(cues, 'srt');
  assert.equal(
    out,
    '1\n00:00:01,000 --> 00:00:02,500\n첫 줄\n둘째 줄\n\n2\n00:00:03,000 --> 00:00:04,000\n다음\n'
  );
});

test('serialises VTT with a header, dot timecodes and settings', () => {
  const cues = [{ index: 1, start: 1000, end: 2500, text: 'Hi', settings: 'align:start' }];
  const out = E.serializeCues(cues, 'vtt');
  assert.ok(out.startsWith('WEBVTT\n\n'));
  assert.match(out, /1\n00:00:01\.000 --> 00:00:02\.500 align:start\nHi/);
});

test('serialises a TXT script without timecodes', () => {
  const cues = [
    { index: 1, start: 1000, end: 2500, text: '첫 큐' },
    { index: 2, start: 3000, end: 4000, text: '둘째 큐' },
  ];
  assert.equal(E.serializeCues(cues, 'txt'), '첫 큐\n\n둘째 큐\n');
});

test('file names carry the date and the language', () => {
  const date = new Date(2026, 11, 12);
  assert.equal(E.fileNameFor('srt', 'ko', date), 'subfix-자막보정-2026-12-12.srt');
  assert.equal(E.fileNameFor('vtt', 'en', date), 'subfix-clean-2026-12-12.vtt');
});

/* -------------------------------- summaries -------------------------------- */

test('summaries count cues, characters, lines and the full span', () => {
  const cues = [
    { index: 1, start: 1000, end: 3000, text: '한 줄' },
    { index: 2, start: 4000, end: 9000, text: '두\n줄' },
  ];
  const s = E.summarize(cues);
  assert.equal(s.cues, 2);
  assert.equal(s.span, 8000);
  assert.equal(s.lines, 3);
  assert.equal(s.firstStart, 1000);
  assert.equal(s.lastEnd, 9000);
  assert.equal(s.longestLine, 3);
  assert.equal(s.chars, 6);
});

test('limits expose the 30-cue free tier', () => {
  assert.equal(E.LIMITS.cues, 30);
  assert.deepEqual(E.limitState({ cueCount: 45 }), { limit: 30, cueCount: 45, overLimit: true, locked: 15 });
  assert.deepEqual(E.limitState({ cueCount: 10 }), { limit: 30, cueCount: 10, overLimit: false, locked: 0 });
  assert.deepEqual(E.limitState({ cueCount: 45, isPro: true }), {
    limit: Infinity,
    cueCount: 45,
    overLimit: false,
    locked: 0,
  });
});

/* -------------------------------- encoding --------------------------------- */

test('decodes UTF-8 with and without a BOM', () => {
  const plain = new TextEncoder().encode('안녕하세요 SRT');
  assert.deepEqual(E.decodeBytes(plain), { text: '안녕하세요 SRT', encoding: 'utf-8' });
  const bom = new Uint8Array([0xef, 0xbb, 0xbf, ...plain]);
  assert.deepEqual(E.decodeBytes(bom), { text: '안녕하세요 SRT', encoding: 'utf-8' });
});

test('falls back to EUC-KR for legacy Korean subtitle files', () => {
  const bytes = new Uint8Array([0xb0, 0xa1, 0xb3, 0xe7]);
  const out = E.decodeBytes(bytes);
  assert.equal(out.encoding, 'euc-kr');
  assert.ok(out.text.length >= 2);
});

test('totalSpan measures first start to last end', () => {
  assert.equal(E.totalSpan([]), 0);
  assert.equal(
    E.totalSpan([
      { start: 1500, end: 3000 },
      { start: 2500, end: 9000 },
    ]),
    7500
  );
});

test('countChars ignores padding', () => {
  assert.equal(E.countChars('  안녕   하세요  '), 6);
  assert.equal(E.countChars(''), 0);
  assert.equal(E.countChars(null), 0);
});
