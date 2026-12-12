import fs from 'node:fs';
import path from 'node:path';

const root = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const out = path.join(root, 'testdata');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const write = (name, text) => fs.writeFileSync(path.join(out, name), text);

/* A messy but realistic SRT: one long line, an overlap, a reversed time, a negative time,
   a too-short cue, an empty cue and messy spacing. */
write(
  'sample.srt',
  `1
00:00:01,000 --> 00:00:04,500
안녕하세요. 오늘은 자막을 정리하는 방법을 보여드립니다. 이 문장은 한 줄에 다 들어가지 않아서 두 줄로 나뉘어야 합니다.

2
00:00:04,000 --> 00:00:06,000
겹치는 타임코드는 뒤 큐를 밀어서 고칩니다.

3
00:00:08,000 --> 00:00:07,000
역전된 시간입니다.

4
-00:00:00,500 --> 00:00:09,000
음수 타임코드입니다.

5
00:00:09,000 --> 00:00:09,200
짧은 큐.

6
00:00:10,000 --> 00:00:12,000


7
00:00:12,500 --> 00:00:15,000
  공백이   많은   줄입니다.
`
);

/* VTT with a header, a NOTE, cue identifiers and cue settings. */
write(
  'sample.vtt',
  `WEBVTT

NOTE exported from a web editor

intro
00:00:00.500 --> 00:00:03.000 align:start position:10%
Hello and welcome to this short sample subtitle file that is deliberately long.

second
00:00:02.500 --> 00:00:05.000
The second cue overlaps the first one.

third
00:00:07.000 --> 00:00:06.000
This one runs backwards.

empty
00:00:08.000 --> 00:00:10.000


last
00:00:11.000 --> 00:00:13.500
The   last   cue has   extra spaces.
`
);

write(
  'script.txt',
  `오늘은 자막 파일을 정리하는 방법을 알아봅니다.
타임코드가 없는 대본도 시간을 붙여 자막으로 만들 수 있습니다.
마지막 줄입니다.
`
);

/* 45 clean cues: used for the 30-cue free limit. */
const cleanCue = (i) => {
  const start = (i - 1) * 3000 + 1000;
  const end = start + 2200;
  const tc = (ms) => {
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const r = ms % 1000;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(r).padStart(3, '0')}`;
  };
  const body = [`${i}번째 자막입니다.`, '짧고 깔끔한 두 줄'];
  return `${i}\n${tc(start)} --> ${tc(end)}\n${body.join('\n')}\n`;
};
write('big.srt', Array.from({ length: 45 }, (_, i) => cleanCue(i + 1)).join('\n'));

write(
  'dupes.srt',
  `1
00:00:01,000 --> 00:00:02,500
같은 자막입니다.

2
00:00:02,700 --> 00:00:04,000
같은 자막입니다.

3
00:00:05,000 --> 00:00:06,500
다른 자막입니다.
`
);

write('empty.srt', '');
write('notes.pdf', '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<<>>\n%%EOF\n');

console.log('testdata written to', out);
