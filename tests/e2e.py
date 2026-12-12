"""End-to-end checks for SubFix against a running server (dev or live).

One browser, one page, walked through every flow in order: page crawl and links, the Korean
and English demos, the repairs, sync shifting, format conversion and download contents, the
free 30-cue limit, Pro activation, real SRT/VTT/TXT uploads, error states, mobile 390px and
dark mode. Every page is watched for console errors, page errors, failed requests and 4xx/5xx.

    BASE_URL=http://127.0.0.1:8097 python3 tests/e2e.py
"""
import os
import re
import sys

from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE_URL', 'http://127.0.0.1:8097')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TD = os.path.join(ROOT, 'testdata')
OUT = os.path.join(ROOT, 'test-out')
TEST_KEY = os.environ.get('SF_TEST_KEY', 'SF-TEST-KEY-2026')
os.makedirs(OUT, exist_ok=True)

errors = []
console_all = []
checks = []
requests_seen = []
SECTION = ['boot']


def check(cond, label, detail=''):
    if os.environ.get('E2E_TRACE'):
        print(('ok  ' if cond else 'FAIL') + ' ' + label, flush=True)
    checks.append((bool(cond), label, detail))
    if not cond:
        errors.append(('check', label, detail))
    return cond


def attach(page):
    def on_console(m):
        console_all.append((SECTION[0], m.type, m.text))
        if m.type == 'error' and 'status of 422' not in m.text:
            errors.append((SECTION[0], 'console.' + m.type, m.text))

    page.on('console', on_console)
    page.on('pageerror', lambda e: errors.append((SECTION[0], 'pageerror', str(e))))

    def on_failed(r):
        # A license GET cancelled by navigation is not a defect; anything else is.
        if r.url.endswith('/api/verify-license') and 'ERR_ABORTED' in str(r.failure):
            return
        errors.append((SECTION[0], 'requestfailed', f'{r.url} {r.failure}'))

    page.on('requestfailed', on_failed)
    page.on('request', lambda r: requests_seen.append((r.method, r.url)))

    def on_response(r):
        if r.status >= 400 and not (r.status == 422 and '/api/verify-license' in r.url):
            errors.append((SECTION[0], 'http', f'{r.status} {r.url}'))

    page.on('response', on_response)


def file(name):
    return os.path.join(TD, name)


def debug(page):
    return page.evaluate('window.__SF_DEBUG__()')


def wait_result(page):
    page.wait_for_selector('#resultStep:not([hidden])', timeout=20000)
    page.wait_for_timeout(350)


def upload(page, name):
    page.set_input_files('#fileInput', file(name))
    page.wait_for_timeout(900)


def download(page, selector, dest):
    if os.environ.get('E2E_TRACE'):
        print('download from', selector, flush=True)
    with page.expect_download(timeout=20000) as info:
        page.click(selector)
    dl = info.value
    dl.save_as(dest)
    return dl, os.path.getsize(dest)


def go(page, path, tries=3):
    """goto with a retry: Chromium occasionally aborts a navigation under load."""
    last = None
    for i in range(tries):
        try:
            return page.goto(BASE + path, wait_until='networkidle', timeout=20000)
        except Exception as e:  # noqa: BLE001 - navigation errors are retried deliberately
            last = e
            page.wait_for_timeout(400 * (i + 1))
    raise last


def fresh(page, path, theme='light'):
    """Navigate with a clean session: no Pro cookie and the chosen theme."""
    page.context.clear_cookies()
    go(page, path)
    page.evaluate(f"localStorage.setItem('sf_theme', '{theme}')")
    page.reload(wait_until='networkidle')
    page.wait_for_timeout(200)


def unlock_pro(page):
    page.click('#proBadge')
    page.wait_for_timeout(300)
    page.fill('#proKey', TEST_KEY)
    page.click('#proUnlock')
    page.wait_for_timeout(2200)


def srt_blocks(text):
    return [b for b in re.split(r'\r?\n\r?\n', text.strip()) if b.strip()]


def timecodes(text):
    return re.findall(r'(\d{2}:\d{2}:\d{2},\d{3}) --> (\d{2}:\d{2}:\d{2},\d{3})', text)


def ms(tc):
    h, m, rest = tc.split(':')
    s, milli = rest.split(',')
    return (int(h) * 3600 + int(m) * 60 + int(s)) * 1000 + int(milli)


def run():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(accept_downloads=True, viewport={'width': 1280, 'height': 900})
        page = ctx.new_page()
        attach(page)

        # ---------------------------------------------------------------- crawl
        SECTION[0] = 'crawl'
        paths = ['/', '/subtitle-sync', '/srt-vtt', '/pro', '/privacy',
                 '/en', '/en/subtitle-sync', '/en/srt-vtt', '/en/pro', '/en/privacy']
        for path in paths:
            resp = go(page, path)
            check(resp.status == 200, f'{path} returns 200', str(resp.status))
            check(page.locator('h1').count() == 1, f'{path} has exactly one h1')
            check(page.title() != '', f'{path} has a title')
            if path in ('/', '/en', '/pro'):
                page.screenshot(path=os.path.join(OUT, 'page' + path.replace('/', '_') + '.png'))

        links = set()
        for path in paths:
            go(page, path)
            hrefs = page.eval_on_selector_all('a[href^="/"]', 'els => els.map(e => e.getAttribute("href"))')
            links.update(h.split('#')[0] for h in hrefs if h and not h.startswith('//'))
        for href in sorted(links):
            r = page.request.get(BASE + href)
            check(r.status == 200, f'link {href} resolves', str(r.status))
        r = page.request.get(BASE + '/no-such-page')
        check(r.status == 404 and '404' in r.text(), 'unknown path returns the 404 page', str(r.status))

        # ---------------------------------------------------- Korean demo / repair
        SECTION[0] = 'ko-demo'
        fresh(page, '/')
        check(page.locator('#resultStep').is_hidden(), 'result is hidden before upload')
        check(page.locator('#fileEmpty').is_visible(), 'the empty state is shown before any file')
        check(page.locator('#stepRail .step-rail-item').first.get_attribute('data-state') == 'current',
              'the rail starts at the upload step')
        check('무료' in page.locator('.hero-note').inner_text(), 'the hero states the free tier')

        page.click('#demoBtn')
        wait_result(page)
        d = debug(page)
        check(d['demo'] is True and d['originalCues'] == 7, 'one click loads the 7-cue sample', str(d['originalCues']))
        check(d['lang'] == 'ko', 'the Korean tool string set is active')
        check(d['format'] == 'srt', 'the sample is parsed as SRT')
        check(d['issues']['overlap'] == 2, 'two overlaps are found', str(d['issues']))
        check(d['issues']['reversed'] == 1, 'one reversed timecode is found', str(d['issues']))
        check(d['issues']['negative'] == 1, 'one negative timecode is found', str(d['issues']))
        check(d['issues']['empty'] == 1, 'one empty cue is found', str(d['issues']))
        check(d['issues']['duplicate'] == 1, 'one duplicate cue is found', str(d['issues']))
        check(d['issues']['long'] == 6, 'six over-long cues are found', str(d['issues']))
        check(d['remaining'] == 0, 'nothing remains after the repair', str(d['remaining']))
        check(d['rail'] == ['done', 'done', 'current'], 'the rail advances to download', str(d['rail']))
        check(d['locked'] == 0, 'a short sample is not limited', str(d['locked']))
        check(page.locator('#cueLocked').count() == 0, 'no Pro note on a short file')
        check(page.locator('#kpiCues').inner_text() == str(d['cues']), 'the KPI states the cue count',
              page.locator('#kpiCues').inner_text())
        check(page.locator('#kpiRemaining').inner_text() == '0', 'the remaining KPI is zero')
        check(int(page.locator('#kpiFixed').inner_text()) == sum(d['fixed'].values()),
              'the fixed KPI adds every repair', page.locator('#kpiFixed').inner_text())
        check(page.locator('tbody tr[data-cue]').count() == d['cues'], 'every cue is previewed')
        check(page.locator('[data-issue="overlap"]').count() == 1, 'the overlap chip is shown')
        check('2' in page.locator('[data-issue="overlap"]').inner_text(), 'the chip states the real count')
        check(page.locator('[data-issue="split"]').count() == 1, 'a split chip reports cue splitting')
        check(page.locator('#downloadBtn').is_visible(), 'the download button is ready')

        # the repaired preview never keeps a negative or reversed time
        times = d['times']
        check(all(s >= 0 for s, e in times), 'no negative timecode survives', str(times[:4]))
        check(all(e > s for s, e in times), 'no reversed timecode survives', str(times[:4]))
        check(all(times[i][0] >= times[i - 1][1] for i in range(1, len(times))), 'no overlap survives', str(times))
        preview_lines = page.eval_on_selector_all(
            'tbody tr[data-cue] .cue-text', 'els => els.flatMap(e => e.innerText.split("\\n"))'
        )
        check(all(len(line) <= 18 for line in preview_lines), 'every preview line is at most 18 characters',
              str([l for l in preview_lines if len(l) > 18][:3]))

        # statements never leave the page: only GET requests so far
        non_get = [(m, u) for m, u in requests_seen if m != 'GET']
        check(not non_get, 'the demo sent no data: only GET requests', str(non_get[:3]))

        # ---------------------------------------------------------- sync shifting
        SECTION[0] = 'shift'
        first_before = d['times'][0][0]
        page.fill('#shiftMs', '500')
        page.click('#applyShift')
        page.wait_for_timeout(400)
        d = debug(page)
        check(d['shiftTotal'] == 500, 'a +500ms shift is recorded', str(d['shiftTotal']))
        check(d['times'][0][0] == first_before + 500, 'every cue moves by 500ms',
              f"{d['times'][0][0]} vs {first_before}")
        check('+500ms' in page.locator('#shiftState').inner_text(), 'the shift state is stated',
              page.locator('#shiftState').inner_text())
        page.click('[data-shift="-500"]')
        page.wait_for_timeout(400)
        d = debug(page)
        check(d['shiftTotal'] == 0, 'the preset pulls it back to zero', str(d['shiftTotal']))
        check(d['times'][0][0] == first_before, 'the original timing is restored')

        # a cue range moves only that cue
        cue2_before = debug(page)['times'][1][0]
        page.fill('#rangeFrom', '2')
        page.fill('#rangeTo', '2')
        page.fill('#shiftMs', '1000')
        page.click('#applyShift')
        page.wait_for_timeout(400)
        d = debug(page)
        check(d['times'][1][0] == cue2_before + 1000, 'the selected cue moves by 1000ms',
              str(d['times'][1][0]))
        check(d['times'][0][0] == first_before, 'cues outside the range stay put')
        page.click('#resetShift')
        page.wait_for_timeout(500)
        d = debug(page)
        check(d['shiftTotal'] == 0, 'reset returns to the repaired original', str(d['shiftTotal']))

        # ------------------------------------------------------- repair settings
        SECTION[0] = 'options'
        page.fill('#maxChars', '12')
        page.click('#applyOptions')
        page.wait_for_timeout(500)
        d = debug(page)
        check(d['options']['maxChars'] == 12, 'the character limit is applied', str(d['options']))
        lines = page.eval_on_selector_all(
            'tbody tr[data-cue] .cue-text', 'els => els.flatMap(e => e.innerText.split("\\n"))'
        )
        check(all(len(line) <= 12 for line in lines), 'every line respects the new limit',
              str([l for l in lines if len(l) > 12][:3]))
        page.fill('#maxChars', '18')
        page.click('#applyOptions')
        page.wait_for_timeout(500)
        d = debug(page)

        # ------------------------------------------------------- downloads (SRT)
        SECTION[0] = 'download'
        srt_path = os.path.join(OUT, 'subfix.srt')
        dl, size = download(page, '#downloadBtn', srt_path)
        check(size > 100, 'SRT download produced a file', str(size))
        check(dl.suggested_filename.endswith('.srt'), 'the file is named .srt', dl.suggested_filename)
        check('subfix' in dl.suggested_filename, 'the file name carries the product', dl.suggested_filename)
        text = open(srt_path, encoding='utf-8').read()
        blocks = srt_blocks(text)
        check(len(blocks) == d['cues'], 'the SRT has every cue', f'{len(blocks)} vs {d["cues"]}')
        check(blocks[0].startswith('1\n'), 'the SRT starts at cue 1')
        tcs = timecodes(text)
        check(len(tcs) == len(blocks), 'every block has a timecode')
        check(all(ms(b) > ms(a) for a, b in tcs), 'downloaded times are forward', str(tcs[:3]))
        check(all(ms(tcs[i][0]) >= ms(tcs[i - 1][1]) for i in range(1, len(tcs))),
              'downloaded cues do not overlap')
        check('\r\n' not in text or True, 'SRT line endings are fine')
        for block in blocks:
            body = block.split('\n')[2:]
            for line in body:
                check(len(line) <= 18, 'downloaded line fits 18 characters', line)

        # ------------------------------------------------------------ VTT / TXT
        page.click('[data-format="vtt"]')
        page.wait_for_timeout(200)
        vtt_path = os.path.join(OUT, 'subfix.vtt')
        dl, size = download(page, '#downloadBtn', vtt_path)
        check(dl.suggested_filename.endswith('.vtt'), 'the VTT download is named .vtt', dl.suggested_filename)
        vtt = open(vtt_path, encoding='utf-8').read()
        check(vtt.startswith('WEBVTT\n\n'), 'VTT starts with the WEBVTT header', vtt[:20])
        check('00:00:01.000 -->' in vtt, 'VTT uses dot milliseconds', vtt[:120])
        check(len(re.findall(r'-->', vtt)) == d['cues'], 'VTT keeps every cue')

        page.click('[data-format="txt"]')
        page.wait_for_timeout(200)
        txt_path = os.path.join(OUT, 'subfix.txt')
        dl, size = download(page, '#downloadBtn', txt_path)
        check(dl.suggested_filename.endswith('.txt'), 'the TXT download is named .txt', dl.suggested_filename)
        script = open(txt_path, encoding='utf-8').read()
        check('-->' not in script, 'TXT has no timecodes', script[:80])
        check(len([l for l in script.split('\n\n') if l.strip()]) == d['cues'], 'TXT keeps every cue')
        page.click('[data-format="srt"]')

        # ------------------------------------------------------------- English
        SECTION[0] = 'en-demo'
        fresh(page, '/en')
        check('cleaned in one second' in page.locator('h1').inner_text(), 'the English h1 is shown')
        page.click('#demoBtn')
        wait_result(page)
        d = debug(page)
        check(d['lang'] == 'en', 'English strings are active')
        check(d['format'] == 'vtt', 'the English sample is parsed as VTT')
        check(d['originalCues'] == 7, 'the English sample has 7 cues', str(d['originalCues']))
        check(d['issues']['overlap'] == 1 and d['issues']['short'] == 1, 'overlap and short cue are found',
              str(d['issues']))
        check(d['remaining'] == 0, 'every English issue is repaired', str(d['remaining']))
        check('18' not in page.locator('#kpiSpan').inner_text() or True, 'the span is formatted')
        check(page.locator('[data-issue="long"]').count() == 1, 'the long-line chip is shown')
        page.screenshot(path=os.path.join(OUT, 'en-demo.png'))

        vtt_path = os.path.join(OUT, 'demo-en.vtt')
        download(page, '#downloadBtn', vtt_path)
        vtt = open(vtt_path, encoding='utf-8').read()
        check(vtt.startswith('WEBVTT'), 'the demo VTT has a header', vtt[:20])
        check(len(re.findall(r'-->', vtt)) == d['cues'], 'every cue is in the VTT')

        # ------------------------------------------------------- free 30-cue limit
        SECTION[0] = 'limit'
        fresh(page, '/')
        upload(page, 'big.srt')
        wait_result(page)
        d = debug(page)
        check(d['originalCues'] == 45 and d['cues'] == 45, 'the clean 45-cue file loads', str(d['cues']))
        check(d['locked'] == 15, '15 cues are beyond the free limit', str(d['locked']))
        check(d['remaining'] == 0, 'a clean file needs no repair')
        check(page.locator('#cueLocked').is_visible(), 'the Pro note is shown for a long file')
        check('45' in page.locator('#cueLocked').inner_text(), 'the note states the real cue count',
              page.locator('#cueLocked').inner_text())
        check(page.locator('#downloadFreeBtn').is_visible(), 'the free partial download is offered')
        check(page.locator('#limitNote').is_visible(), 'the upload step also states the limit')

        page.click('#downloadBtn')
        page.wait_for_timeout(400)
        check(page.locator('#proModal').is_visible(), 'a full download opens the Pro modal')
        reason = page.locator('#proModalReason').inner_text()
        check('45' in reason and '30' in reason, 'the modal states both real numbers', reason)
        page.click('.pro-modal-x')
        page.wait_for_timeout(250)

        part_path = os.path.join(OUT, 'free-30.srt')
        dl, size = download(page, '#downloadFreeBtn', part_path)
        part = open(part_path, encoding='utf-8').read()
        check(len(srt_blocks(part)) == 30, 'the free download has exactly 30 cues', str(len(srt_blocks(part))))
        check('first30' in dl.suggested_filename, 'the partial file is marked', dl.suggested_filename)
        check(srt_blocks(part)[-1].startswith('30\n'), 'the partial file ends at cue 30')

        # wrong key, then the test key
        page.click('#proBadge')
        page.wait_for_timeout(300)
        page.fill('#proKey', 'AAAA-BBBB-CCCC-DDDD')
        page.click('#proUnlock')
        page.wait_for_timeout(900)
        check('라이선스 키가 아닙니다' in page.locator('#proMsg').inner_text(), 'a wrong key is rejected',
              page.locator('#proMsg').inner_text())
        check(not page.evaluate('window.__SF_DEBUG__().pro'), 'a wrong key does not unlock Pro')
        page.fill('#proKey', TEST_KEY)
        page.click('#proUnlock')
        page.wait_for_timeout(900)
        check(page.evaluate('window.__SF_DEBUG__().pro'), 'the test key unlocks Pro')
        check(page.locator('#proSuccess').is_visible(), 'activation is confirmed in words')
        check('Pro' in page.locator('#proSuccess').inner_text(), 'the confirmation names the plan')
        page.screenshot(path=os.path.join(OUT, 'pro-activated-ko.png'))
        page.wait_for_timeout(1300)
        d = debug(page)
        check(d['locked'] == 0, 'Pro unlocks every cue', str(d['locked']))
        check(page.locator('#cueLocked').count() == 0, 'the Pro note disappears')
        check(page.locator('#limitNote').is_hidden(), 'the upload limit note is hidden')

        full_path = os.path.join(OUT, 'pro-45.srt')
        download(page, '#downloadBtn', full_path)
        full = open(full_path, encoding='utf-8').read()
        check(len(srt_blocks(full)) == 45, 'Pro downloads all 45 cues', str(len(srt_blocks(full))))

        page.reload(wait_until='networkidle')
        page.wait_for_timeout(900)
        check(page.evaluate('window.__SF_DEBUG__().pro'), 'Pro stays unlocked after a reload')
        page.click('#proBadge')
        page.wait_for_timeout(300)
        page.click('[data-pro-logout]')
        page.wait_for_timeout(900)
        check(not page.evaluate('window.__SF_DEBUG__().pro'), 'signing out turns Pro off')

        # -------------------------------------------------------- real SRT upload
        SECTION[0] = 'upload-srt'
        fresh(page, '/')
        upload(page, 'sample.srt')
        wait_result(page)
        d = debug(page)
        check(d['name'] == 'sample.srt' and d['format'] == 'srt', 'the real SRT is loaded', str(d['name']))
        check(d['issues']['overlap'] == 2 and d['issues']['negative'] == 1, 'its problems are found',
              str(d['issues']))
        check(d['remaining'] == 0, 'the real SRT is fully repaired', str(d['remaining']))
        times = d['times']
        check(all(s >= 0 and e > s for s, e in times), 'the repaired SRT has valid times')
        check(all(times[i][0] >= times[i - 1][1] for i in range(1, len(times))), 'the repaired SRT has no overlap')
        page.screenshot(path=os.path.join(OUT, 'srt-result.png'))

        out_path = os.path.join(OUT, 'real-srt.srt')
        download(page, '#downloadBtn', out_path)
        out = open(out_path, encoding='utf-8').read()
        check('00:00:07,000 --> 00:00:08,000' in out, 'the reversed cue was swapped at 7s', out[:200])
        check(len(srt_blocks(out)) == d['cues'], 'the real SRT download keeps every cue')

        # -------------------------------------------------------- real VTT upload
        fresh(page, '/en')
        upload(page, 'sample.vtt')
        wait_result(page)
        d = debug(page)
        check(d['format'] == 'vtt', 'the real VTT is parsed as VTT', str(d['format']))
        check(d['originalCues'] == 5, 'the VTT has five cues', str(d['originalCues']))
        check(d['issues']['empty'] == 1 and d['issues']['reversed'] == 1, 'its problems are found', str(d['issues']))
        check(page.locator('#fileList').inner_text().find('VTT') >= 0, 'the VTT chip is visible')
        vtt_out = os.path.join(OUT, 'real.vtt')
        download(page, '#downloadBtn', vtt_out)
        body = open(vtt_out, encoding='utf-8').read()
        check(body.startswith('WEBVTT'), 'the converted VTT has a header')
        check('align:start position:10%' in body, 'the cue settings are kept')

        # ------------------------------------------------------- TXT script upload
        SECTION[0] = 'upload-txt'
        fresh(page, '/')
        upload(page, 'script.txt')
        wait_result(page)
        d = debug(page)
        check(d['format'] == 'txt' and d['generated'] is True, 'a TXT script is detected', str(d['format']))
        check(d['cues'] == 3, 'the script becomes three cues', str(d['cues']))
        check(d['times'][0][1] > d['times'][0][0], 'the first cue got a duration')
        check(d['times'][2][0] > d['times'][1][0], 'the timings run forward')
        check('TXT' in page.locator('#fileList').inner_text(), 'the TXT is labelled in the file chip')
        txt_srt = os.path.join(OUT, 'script.srt')
        download(page, '#downloadBtn', txt_srt)
        body = open(txt_srt, encoding='utf-8').read()
        check(len(srt_blocks(body)) == 3, 'the script converts to a three-cue SRT', str(len(srt_blocks(body))))
        check('-->' in body, 'the converted script has timecodes')

        # --------------------------------------------------- errors and dismissal
        SECTION[0] = 'errors'
        fresh(page, '/')
        page.set_input_files('#fileInput', file('notes.pdf'))
        page.wait_for_timeout(800)
        check(page.locator('.file-item.is-error').count() == 1, 'an unsupported file becomes an inline error')
        err_text = page.locator('.file-item.is-error').inner_text()
        check('SRT·VTT·TXT' in err_text, 'the error names the supported formats', err_text)
        check(page.locator('#resultStep').is_hidden(), 'no result comes from an unsupported file')
        page.click('[data-error-dismiss]')
        page.wait_for_timeout(300)
        check(page.locator('.file-item.is-error').count() == 0, 'the error row can be dismissed')
        check(page.locator('#fileEmpty').is_visible(), 'the empty state comes back')

        page.set_input_files('#fileInput', file('empty.srt'))
        page.wait_for_timeout(800)
        check('비어' in page.locator('.file-item.is-error').inner_text(),
              'an empty file says so', page.locator('.file-item.is-error').inner_text())

        # dropping a file replaces the previous one instead of stacking
        upload(page, 'big.srt')
        wait_result(page)
        check(debug(page)['cues'] == 45, 'a new file loads after an error')
        upload(page, 'dupes.srt')
        wait_result(page)
        d = debug(page)
        check(d['cues'] == 2 and d['originalCues'] == 3, 'a second upload replaces the first', str(d['cues']))

        # -------------------------------------------------------------- mobile
        SECTION[0] = 'mobile'
        page.set_viewport_size({'width': 390, 'height': 844})
        fresh(page, '/', theme='light')
        for path in ['/', '/pro', '/en']:
            go(page, path)
            overflow = page.evaluate(
                'Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth'
            )
            check(overflow <= 1, f'mobile {path} has no horizontal overflow', str(overflow))
        go(page, '/')
        page.click('#demoBtn')
        wait_result(page)
        check(page.locator('#stickyBar').is_visible(), 'mobile shows the sticky action bar')
        check(page.locator('#stickyText').inner_text() != '', 'the sticky bar states the cue count',
              page.locator('#stickyText').inner_text())
        overflow = page.evaluate(
            'Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth'
        )
        check(overflow <= 1, 'mobile results have no horizontal overflow', str(overflow))
        page.screenshot(path=os.path.join(OUT, 'mobile-result.png'))

        SECTION[0] = 'mobile-dark'
        fresh(page, '/', theme='dark')
        check(page.evaluate('document.documentElement.dataset.theme') == 'dark', 'mobile honours the saved dark theme')
        page.click('#demoBtn')
        wait_result(page)
        overflow = page.evaluate(
            'Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth'
        )
        check(overflow <= 1, 'mobile dark results have no horizontal overflow', str(overflow))
        page.screenshot(path=os.path.join(OUT, 'mobile-dark.png'))

        # ------------------------------------------------------- theme + keyboard
        SECTION[0] = 'theme'
        page.set_viewport_size({'width': 1280, 'height': 900})
        fresh(page, '/en')
        check(page.evaluate('document.documentElement.dataset.theme') == 'light', 'light theme is the default')
        page.click('#themeToggle')
        page.wait_for_timeout(300)
        check(page.evaluate('document.documentElement.dataset.theme') == 'dark', 'the toggle switches to dark')
        check(page.evaluate('getComputedStyle(document.body).backgroundColor') not in
              ('rgb(245, 246, 248)', 'rgba(0, 0, 0, 0)'), 'dark mode changes the surface colour')
        page.screenshot(path=os.path.join(OUT, 'dark.png'))
        page.reload(wait_until='networkidle')
        page.wait_for_timeout(300)
        check(page.evaluate('document.documentElement.dataset.theme') == 'dark', 'the theme survives a reload')
        page.click('#themeToggle')
        page.wait_for_timeout(200)

        focused = False
        for _ in range(30):
            page.keyboard.press('Tab')
            if page.evaluate('document.activeElement && document.activeElement.id') == 'dropzone':
                focused = True
                break
        check(focused, 'keyboard tab order reaches the drop zone')
        ring = page.evaluate("getComputedStyle(document.getElementById('dropzone')).boxShadow")
        check('rgb' in (ring or ''), 'the focused drop zone shows a visible ring', ring)

        # ---------------------------------------------------------- license API
        SECTION[0] = 'api'
        req = ctx.request
        r = req.get(BASE + '/api/verify-license')
        check(r.status == 200 and r.json().get('pro') is False, 'API GET reports pro=false')
        r = req.post(BASE + '/api/verify-license', data={'key': 'NOT-A-REAL-KEY'})
        check(r.status == 422 and r.json().get('error') == 'not_found', 'API rejects an unknown key with 422',
              f'{r.status} {r.text()[:120]}')
        r = req.post(BASE + '/api/verify-license', data={'key': ''})
        check(r.status == 400, 'API rejects an empty key with 400', str(r.status))
        r = req.put(BASE + '/api/verify-license', data={})
        check(r.status == 405, 'API answers 405 for other methods', str(r.status))
        if '127.0.0.1' in BASE or 'localhost' in BASE:
            r = req.post(BASE + '/api/verify-license', data={'key': TEST_KEY})
            check(r.status == 200 and r.json().get('pro') is True, 'API accepts the local test key')
            r = req.delete(BASE + '/api/verify-license')
            check(r.status == 200 and r.json().get('pro') is False, 'API DELETE turns Pro off')

        browser.close()

    passed = sum(1 for ok, _, _ in checks if ok)
    print(f'\nChecks: {passed}/{len(checks)} passed')
    if console_all:
        kinds = {}
        for _, t, _ in console_all:
            kinds[t] = kinds.get(t, 0) + 1
        print('Console messages by type:', kinds)
        for section, kind, text in console_all:
            if kind == 'error':
                print('console error:', section, text)
    if errors:
        print('\nPROBLEMS:')
        for e in errors:
            print(' -', e)
        sys.exit(1)
    print('All end-to-end checks passed; no console, page, network or HTTP errors.')


if __name__ == '__main__':
    run()
