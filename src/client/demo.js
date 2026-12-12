/**
 * Sample subtitles for the one-click demo.
 *
 * They are shaped like real, messy files: an overlap, a reversed timecode, a duplicate
 * line, a negative start, a too-short cue, an empty cue and a line that needs re-wrapping.
 * Nothing here comes from a customer file.
 */

const KO = `1
00:00:01,000 --> 00:00:04,800
안녕하세요. 오늘은 자막 파일을 1초 만에 정리하는 방법을 보여드릴게요. 이 줄은 화면을 넘어갈 만큼 길어서 두 줄로 나뉘어야 해요

2
00:00:04,200 --> 00:00:07,000
SubFix는 겹치는 타임코드를 자동으로 찾아냅니다.

3
00:00:08,500 --> 00:00:07,800
역전된 타임코드도 이렇게 바로잡아요.

4
00:00:08,000 --> 00:00:09,000
역전된 타임코드도 이렇게 바로잡아요.

5
-00:00:01,200 --> 00:00:09,800
음수 타임코드는 0초부터 다시 시작합니다.

6
00:00:10,000 --> 00:00:12,000


7
00:00:12,400 --> 00:00:15,200
  줄바꿈과   공백도   깔끔하게 정리되고,  SRT·VTT·TXT로 한 번에 바꿀 수 있어요.
`;

const EN = `WEBVTT

NOTE This sample has the problems SubFix repairs.

1
00:00:00.800 --> 00:00:04.600
Welcome back. Today I will show you how SubFix cleans a subtitle file in about one second, including this line that runs much too long for a single screen.

2
00:00:04.100 --> 00:00:07.000
Overlapping timecodes are detected and repaired automatically.

3
00:00:09.000 --> 00:00:08.000
A reversed timecode is fixed too.

4
00:00:08.200 --> 00:00:09.200
A reversed timecode is fixed too.

5
00:00:10.200 --> 00:00:10.400
Too short.

6
00:00:12.000 --> 00:00:15.000


7
00:00:15.400 --> 00:00:18.000
Extra   spaces, awkward   line breaks and an empty cue are cleaned up before you download.
`;

export function demoSubtitles(lang = 'ko') {
  return lang === 'en'
    ? [{ name: 'sample-talk.vtt', text: EN, format: 'vtt' }]
    : [{ name: '예시-강의.srt', text: KO, format: 'srt' }];
}
