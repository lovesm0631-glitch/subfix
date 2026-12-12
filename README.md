# SubFix · 자막클린

**SRT·VTT 자막의 겹침, 역전된 시간, 어색한 줄바꿈을 브라우저에서 1초 만에 고칩니다.**
싱크를 밀고 당기고, SRT · VTT · TXT로 한 번에 바꿉니다. 로그인도, 업로드도 없습니다.

**Fix overlapping, reversed and badly wrapped SRT/VTT subtitles in your browser.** Shift sync
by milliseconds, convert between SRT, VTT and TXT, and download — no login, nothing uploaded.

[![SubFix landing](screenshots/landing-ko.png)](https://subfix-kr.vercel.app)

---

## 왜 만들었나 / Why

자막 파일은 편집기마다 조금씩 다르게 깨집니다. 앞 큐와 겹치고, 끝 시간이 시작보다 빠르고,
한 줄에 40자가 넘어가고, 빈 큐가 남습니다. 그걸 고치려고 편집 프로그램을 다시 열고 한 줄씩
만지는 대신, 파일을 끌어다 놓으면 규칙에 따라 한 번에 고칩니다.

Subtitle files break in the same handful of ways across editors. Instead of reopening the
editor and fixing cues by hand, drop the file and let the rules do it in one pass.

| | |
|---|---|
| ![Repaired result](screenshots/result-ko.png) | ![Download](screenshots/download-ko.png) |
| ![Pro modal](screenshots/pro-modal-ko.png) | ![English dark](screenshots/result-dark-en.png) |

---

## 기능 / Features

- **겹치는 타임코드** — 앞 큐가 끝난 뒤로 뒤 큐의 시작을 밀고, 큐 길이는 유지합니다.
- **역전된 시간 (`end ≤ start`)** — 시작과 끝을 맞바꾸고, 길이가 없으면 글자 수에 맞춰 다시 잡습니다.
- **음수 타임코드** — 0초부터 다시 시작하고, 한 큐가 10초로 늘어나지 않게 길이를 계산합니다.
- **어색한 줄바꿈** — 한 줄 최대 글자(한글 18자 · 영문 42자, 변경 가능)에 맞춰 두 줄로 균형 있게 나눕니다. 두 줄을 넘으면 큐를 나눠 시간을 글자 비율로 배분합니다.
- **빈 큐 · 중복 큐 · 과한 공백** — 지우거나 정리하고 번호를 다시 매깁니다.
- **싱크 밀기·당기기** — 전체 또는 큐 구간을 ±ms로 이동. 0초 아래로 내려가지 않습니다.
- **형식 변환** — SRT ↔ VTT ↔ TXT. VTT의 `WEBVTT` 헤더와 cue 설정(`align:start` 등)을 유지합니다.
- **TXT 대본 → 자막** — 타임코드가 없으면 읽기 속도로 시간을 붙여 SRT/VTT로 만듭니다.
- **미리보기** — 고친 결과를 표로 확인하고, 무엇이 바뀌었는지 `고침 / 그대로` 배지로 봅니다.

### Repair rules

| 문제 | 규칙 |
|---|---|
| 겹침 overlap | 뒤 큐의 시작을 앞 큐 종료 이후로 이동, 길이 유지 |
| 역전 reversed | 두 시간을 교환, 길이가 0이면 글자 수 기준으로 재계산 |
| 음수 negative | 0초로 올리고, 깨진 종료 시간은 글자 수 기준 길이로 대체 |
| 긴 줄 long | 글자 한도에 맞춰 균형 있게 재배치, 초과분은 큐 분할 |
| 빈 큐 / 중복 | 빈 큐 제거, 1.6초 안의 같은 문장 중복 제거 |
| 짧은 큐 short | 최소 500ms로 늘림 |
| 공백 spacing | 앞뒤·중복 공백, 빈 줄 정리 |

---

## 사용법 / How to use

1. 편집 프로그램이나 유튜브 스튜디오에서 자막을 **SRT 또는 VTT**로 내보냅니다.
2. 파일을 페이지에 끌어다 놓습니다. 자동으로 점검하고 고친 결과를 보여 줍니다.
3. 필요하면 **보정 기준**(한 줄 글자 수, 줄 수)이나 **싱크 이동량**(예: `+500`)을 바꿔 다시 적용합니다.
4. **SRT · VTT · TXT** 중 원하는 형식으로 받습니다. 원본 파일은 수정되지 않습니다.

- 예시 파일: `npm run testdata`를 실행하면 `testdata/sample.srt`(겹침·역전·음수·빈 큐·긴 줄 포함)가 생성됩니다.
- 오프라인: `delivery/subfix-offline-pack.zip`의 `index.html`을 열면 인터넷 없이 무료 기능을 씁니다.
- 단축 흐름: 첫 화면의 **예시 자막으로 1초 체험** → 결과 확인 → 형식 선택 → 다운로드.

### 지원 형식

| 형식 | 읽기 | 쓰기 | 비고 |
|---|---|---|---|
| SRT | ✅ | ✅ | `00:00:01,000 --> 00:00:03,000` |
| VTT | ✅ | ✅ | `WEBVTT` 헤더, cue id, `align:` 설정 유지 |
| TXT | ✅ | ✅ | 타임코드 없는 대본. 읽을 때 시간을 자동 생성 |

인코딩은 UTF-8(BOM 포함), UTF-16, EUC-KR/CP949, Windows-1252를 자동으로 판별합니다.

---

## 무료와 Pro / Free vs Pro

| | 무료 | Pro |
|---|---|---|
| 자막 파일 수 | 무제한 | 무제한 |
| 보정·미리보기 | 앞 30큐 | 전체 |
| SRT·VTT·TXT 변환 | 앞 30큐 | 전체 |
| 싱크 밀기·당기기 | 가능 | 가능 |
| 전체 파일 내려받기 | — | 가능 |
| 가격 | 0원 | **$9 · 한 번 결제, 평생** |

Pro는 Gumroad 라이선스 키로 켭니다. 키는 `api/verify-license.js`가 Gumroad 라이선스
API로 확인하고, 서명된 http-only 쿠키(`sf_pro`, 1년)로 브라우저에 기억합니다. 키 자체는
저장하지 않습니다. 환불·차지백된 구매는 자동으로 거절됩니다.
구매: <https://hongsam0.gumroad.com/l/subfix-pro>

---

## 프라이버시 / Privacy

- 자막 파일은 **브라우저 안에서만** 읽고 고칩니다. 서버 업로드가 없습니다.
- 외부로 나가는 요청은 (선택) 라이선스 확인 한 가지뿐이며, 키와 제품 ID만 전송합니다.
- 회원가입·광고·추적 스크립트가 없습니다. 페이지를 닫으면 자막 데이터는 사라집니다.
- 자세한 내용: `/privacy` · `/en/privacy`

---

## 구조 / Project layout

```
subfix/
├── build.mjs              # static site build (ko/en, 10 pages, sitemap, assets)
├── src/
│   ├── content.mjs        # all copy in Korean and English
│   ├── styles.css         # Fluent 2 tokens + components
│   ├── client/
│   │   ├── engine.js      # parsing, checking, repair, shift, serialise (pure, DOM-free)
│   │   ├── app.js         # UI wiring, preview, downloads
│   │   ├── pro.js         # license modal and state
│   │   └── demo.js        # sample subtitles
│   └── api/verify-license.cjs  # Gumroad license verification (Vercel function)
├── tests/
│   ├── engine.test.mjs    # 33 tests
│   ├── pro.test.mjs       # 21 tests
│   ├── seo.test.mjs       # 10 tests
│   ├── e2e.py             # 192 browser checks
│   ├── make_testdata.mjs  # fixtures
│   ├── make_assets.py     # og.png + Gumroad cover/thumbnail
│   ├── pack.mjs           # offline zip (CSS/JS inlined)
│   └── dev-server.mjs     # local static + api server
├── delivery/
│   ├── SubFix-Pro-시작안내.txt
│   └── subfix-offline-pack.zip
└── gumroad-assets/        # cover 1280x720, thumbnail 600x600, listing copy
```

`engine.js`는 DOM도 네트워크도 모르는 순수 함수라 Node에서 그대로 테스트합니다. 같은 코드가
브라우저 번들에 들어가므로, 테스트한 규칙이 실제 화면에서 도는 규칙입니다.

---

## 개발 / Development

```bash
npm install          # esbuild
npm run build        # dist/ — 10 pages + 404 + sitemap
npm test             # fixtures + 64 unit tests (engine, license API, SEO)
npm run e2e          # local server + 192 Playwright checks (needs python3 + playwright)
npm run assets       # src/og.png, Gumroad cover + thumbnail
npm run pack         # delivery/subfix-offline-pack.zip
```

E2E는 페이지 크롤·링크·404, 한국어/영어 데모, 보정 규칙, 싱크 이동, SRT/VTT/TXT 다운로드
내용 검증, 무료 30큐 제한, Pro 활성화·새로고침 유지·해제, 실제 파일 업로드, 오류 상태,
390px 가로 오버플로, 다크 모드, 콘솔·페이지·네트워크 오류 0건을 확인합니다.

### 배포 / Deploy

`npm run build`로 만든 `dist/`를 Vercel에 배포합니다(`vercel deploy dist`). Git 연동으로 배포할 때는
Build Command를 `npm run build`, Output Directory를 `dist`로 지정하세요. `dist/vercel.json`이
clean URL과 자산 캐시를 설정합니다.

| 환경 변수 | 필수 | 설명 |
|---|---|---|
| `GUMROAD_PRODUCT_ID` | Pro 판매 시 | Gumroad 상품 ID (`/api/verify-license`가 사용) |
| `PRO_COOKIE_SECRET` | 권장 | 쿠키 서명 키 (미설정 시 기본값) |
| `PRO_TEST_KEY` | 로컬 E2E 전용 | 테스트 키. 운영 환경에는 설정하지 마세요 |

---

## 라이선스 / License

소스는 참고와 학습을 위해 공개합니다. 코드를 그대로 재판매하거나, Pro 잠금을 제거한
사본을 배포하는 것은 허용하지 않습니다. Pro 라이선스는 한 사람이 자신의 브라우저에서
평생 사용하는 라이선스입니다.

Source is published for reference and learning. Reselling the code as-is, or distributing a
copy with the Pro gate removed, is not permitted. A Pro key is a personal, lifetime license
for the purchaser's own browsers.

문의 / Contact: Gumroad 구매 영수증의 **Contact**.
