# Gumroad 등록 기록 — SubFix Pro (2026-12-12)

| 항목 | 값 |
|---|---|
| 상품명 | SubFix Pro — Lifetime |
| 가격 | $9 일회성 (고정가, pay-what-you-want 끔) |
| 구매 URL | https://hongsam0.gumroad.com/l/subfix-pro (2026-12-12 발행·검수 완료) |
| 내부 편집 URL | https://gumroad.com/products/nimhd/edit |
| `GUMROAD_PRODUCT_ID` | `0u_uQB91sZnytU4GAu2gOA==` (2026-12-12 상품 편집 화면에서 확인) |
| 라이선스 키 | 활성화(구매마다 고유 키). `/api/verify-license`가 이 ID로 검증 |
| 커버 | `cover-1280x720.png` |
| 썸네일 | `thumb-600x600.png` |
| 구매자 파일 | `../delivery/SubFix-Pro-시작안내.txt` (한/영) + `../delivery/subfix-offline-pack.zip` |
| 결제 통화 | USD $9 · 30일 환불 정책 · 고정가 |
| 사이트 | https://subfix-kr.vercel.app (한) · /en (영) — 배포 대기 |

## 판매 페이지 구성 (그대로 붙여넣기)

**한 줄 소개**
Fix overlapping, reversed and badly wrapped SRT/VTT subtitles in one second. Shift sync,
convert SRT·VTT·TXT, download — no login, nothing uploaded. $9, lifetime.

**설명 본문**

Stop reopening your subtitle editor for the same five problems.

SubFix reads SRT, VTT and TXT directly in your browser and repairs:
- overlapping timecodes — the later cue starts after the previous one ends, duration kept
- reversed timecodes (end ≤ start) — swapped, or rebuilt from the text length
- negative timecodes — restarted at zero without stretching the cue to ten seconds
- awkward line breaks — balanced to 18 Korean / 42 Latin characters per line, long cues split with proportional timing
- empty cues, duplicate lines and messy spacing
- sync drift — shift the whole file or a cue range by ±milliseconds

Then download as SRT, VTT or TXT. VTT keeps its WEBVTT header and cue settings such as
align:start. A TXT script without timecodes gets readable timings automatically.

■ Free vs Pro
Free repairs and saves the first 30 cues, unlimited files, all repair rules and sync shift.
Pro ($9 one-time, lifetime) repairs every cue and downloads the whole file.

■ Privacy
Your subtitle never leaves the browser. No account, no upload, no tracking. The only request
is the optional license check (key + product id to Gumroad).

■ How to use
1. Open https://subfix-kr.vercel.app (or /en)
2. Drop your .srt, .vtt or .txt file
3. Adjust line length or sync if needed
4. Choose SRT / VTT / TXT and download

■ 한국어
겹치고 밀린 자막을 끌어다 놓으면 1초 만에 정리됩니다. 겹침·역전·음수 타임코드, 어색한
줄바꿈, 빈 큐와 중복을 자동으로 고치고, 싱크를 ±ms로 옮기고, SRT·VTT·TXT로 바꿉니다.
파일은 브라우저 안에서만 처리하며 서버로 보내지 않습니다. 무료는 앞 30큐까지, Pro($9 평생)는
전체 파일을 저장합니다. 구매 후 사이트 오른쪽 위 Pro 버튼에 키를 붙여넣으면 켜집니다.

30-day refund per Gumroad policy. Refunded or charged-back purchases are rejected by the
license check.

## 남은 일

1. Gumroad 상품 등록 완료(2026-12-12, 위 표의 URL·ID) → 남은 것: `GUMROAD_PRODUCT_ID`를 Vercel 환경 변수에 넣고 배포.
2. 배포 후 실제 구매 1건으로 키 발급 → 활성화 → 새로고침 유지 → 환불 키 거절 확인.
3. Search Console 등록·사이트맵 제출.
