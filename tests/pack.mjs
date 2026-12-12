// Builds delivery/subfix-offline-pack.zip: one self-contained HTML file (CSS and JS inlined)
// plus the start guide, a short how-to and a sample subtitle. Works from file:// with no server.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const dist = path.join(root, 'dist');
const outDir = path.join(root, 'delivery', 'SubFix-offline');
const delivery = path.join(root, 'delivery');
const zipPath = path.join(delivery, 'subfix-offline-pack.zip');

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('dist/ is missing — run `npm run build` first.');
  process.exit(1);
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(dist, 'assets/styles.css'), 'utf8');
const js = fs.readFileSync(path.join(dist, 'assets/app.js'), 'utf8');

html = html.replace(/<link rel="stylesheet" href="\/assets\/styles\.css[^"]*">/, () => `<style>\n${css}\n</style>`);
html = html.replace(/<script src="\/assets\/app\.js[^"]*" defer><\/script>/, () => `<script>\n${js}\n</script>`);
// Anything still pointing at a server path is decorative offline; make the page honest.
html = html.replace(/<link rel="icon" href="\/favicon\.svg" type="image\/svg\+xml">/, '');
html = html.replace(/<meta property="og:image" content="[^"]*">/, '');

if (/\/assets\/app\.js/.test(html) || /\/assets\/styles\.css/.test(html)) {
  console.error('inlining failed: an external asset is still referenced');
  process.exit(1);
}

fs.writeFileSync(path.join(outDir, 'index.html'), html);

fs.copyFileSync(path.join(delivery, 'SubFix-Pro-시작안내.txt'), path.join(outDir, 'SubFix-Pro-시작안내.txt'));
fs.copyFileSync(path.join(root, 'testdata', 'sample.srt'), path.join(outDir, '예시-자막.srt'));

fs.writeFileSync(
  path.join(outDir, 'README-오프라인.txt'),
  `SubFix 오프라인 팩 / Offline pack
==============================

index.html 파일을 브라우저로 열면 됩니다. 설치도, 서버도, 로그인도 필요 없습니다.
Open index.html in a browser. No install, no server, no login.

- 무료 기능(앞 30큐 보정·SRT/VTT/TXT 변환)은 인터넷 없이 그대로 동작합니다.
  Free features (first 30 cues, SRT/VTT/TXT conversion) work without internet.
- Pro 활성화는 https://subfix-kr.vercel.app 에서 해 주세요. 라이선스 확인에는 인터넷이 필요합니다.
  Activate Pro at https://subfix-kr.vercel.app — the license check needs internet.
- 예시-자막.srt 를 끌어다 놓으면 겹침·역전·긴 줄이 들어간 샘플을 바로 볼 수 있습니다.
  Drop 예시-자막.srt in to try a file with overlaps, a reversal and long lines.
- 원본 파일은 수정되지 않습니다. 결과는 새 파일로 내려받습니다.
  Your original file is never modified; the result downloads as a new file.

SubFix · 자막클린
`
);

fs.rmSync(zipPath, { force: true });
execFileSync('python3', [
  '-c',
  `import zipfile, os
root = ${JSON.stringify(outDir)}
out = ${JSON.stringify(zipPath)}
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for base, dirs, files in os.walk(root):
        dirs.sort()
        for f in sorted(files):
            p = os.path.join(base, f)
            z.write(p, os.path.join('SubFix-offline', os.path.relpath(p, root)))
print('zip entries:', len(zipfile.ZipFile(out).namelist()))
`,
]);

const size = fs.statSync(zipPath).size;
console.log(`wrote ${path.relative(root, zipPath)} (${(size / 1024).toFixed(0)}KB)`);
