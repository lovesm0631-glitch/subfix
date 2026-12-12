"""Builds the social image and the Gumroad cover / thumbnail for SubFix."""
from PIL import Image, ImageDraw, ImageFont

BRAND = (91, 63, 168)
BRAND_DARK = (58, 37, 112)
BRAND_SOFT = (239, 234, 251)
BRAND_SOFT2 = (216, 205, 243)
INK = (27, 26, 25)
MUTED = (107, 105, 102)
LINE = (227, 225, 223)
OK = (14, 112, 14)
OK_SOFT = (232, 245, 232)
WARN = (138, 83, 0)
WARN_SOFT = (255, 244, 206)
WHITE = (255, 255, 255)

BOLD = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
REG = '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf'
KR = '/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf'


def f(path, size):
    return ImageFont.truetype(path, size)


def subtitle_card(draw, box, scale=1.0):
    """A before/after subtitle panel drawn inside box = (x0, y0, x1, y1)."""
    x0, y0, x1, y1 = box
    w = x1 - x0
    draw.rounded_rectangle(box, 18 * scale, fill=WHITE)
    draw.rounded_rectangle([x0, y0, x1, y0 + 46 * scale], 18 * scale, fill=(247, 247, 248))
    draw.rectangle([x0, y0 + 28 * scale, x1, y0 + 46 * scale], fill=(247, 247, 248))
    draw.text((x0 + 18 * scale, y0 + 12 * scale), 'subtitle.srt', font=f(BOLD, int(15 * scale)), fill=INK)
    draw.rounded_rectangle(
        [x1 - 128 * scale, y0 + 9 * scale, x1 - 16 * scale, y0 + 37 * scale],
        14 * scale,
        fill=OK_SOFT,
    )
    draw.text((x1 - 118 * scale, y0 + 15 * scale), 'fixed in 1s', font=f(BOLD, int(12 * scale)), fill=OK)

    rows = [
        ('00:00:04.200', 'Overlaps the previous cue', 'overlap', WARN, WARN_SOFT),
        ('00:00:07.800', 'Ends before it starts', 'reversed', WARN, WARN_SOFT),
        ('00:00:12.400', 'A line much too long for one screen', 'rewrapped', INK, BRAND_SOFT),
        ('00:00:18.000', 'Empty cue', 'removed', INK, BRAND_SOFT),
    ]
    ry = y0 + 62 * scale
    for tc, text, tag, color, soft in rows:
        draw.text((x0 + 18 * scale, ry), tc, font=f(REG, int(11 * scale)), fill=MUTED)
        draw.text((x0 + 18 * scale, ry + 16 * scale), text, font=f(REG, int(13 * scale)), fill=INK)
        tw = draw.textlength(tag, font=f(BOLD, int(11 * scale))) + 18 * scale
        draw.rounded_rectangle([x1 - tw - 16 * scale, ry + 2 * scale, x1 - 16 * scale, ry + 26 * scale], 12 * scale, fill=soft)
        draw.text((x1 - tw - 7 * scale, ry + 7 * scale), tag, font=f(BOLD, int(11 * scale)), fill=color)
        draw.line([x0 + 18 * scale, ry + 44 * scale, x1 - 18 * scale, ry + 44 * scale], fill=LINE, width=1)
        ry += 54 * scale

    draw.text((x0 + 18 * scale, y1 - 38 * scale), 'Cues', font=f(REG, int(11 * scale)), fill=MUTED)
    draw.text((x0 + 18 * scale, y1 - 26 * scale), '45', font=f(BOLD, int(18 * scale)), fill=INK)
    draw.text((x0 + 110 * scale, y1 - 38 * scale), 'Problems fixed', font=f(REG, int(11 * scale)), fill=MUTED)
    draw.text((x0 + 110 * scale, y1 - 26 * scale), '12', font=f(BOLD, int(18 * scale)), fill=OK)
    draw.text((x0 + 250 * scale, y1 - 38 * scale), 'Remaining', font=f(REG, int(11 * scale)), fill=MUTED)
    draw.text((x0 + 250 * scale, y1 - 26 * scale), '0', font=f(BOLD, int(18 * scale)), fill=INK)


def make_og():
    W, H = 1200, 630
    img = Image.new('RGB', (W, H), BRAND)
    d = ImageDraw.Draw(img)
    d.ellipse([860, -300, 1600, 440], fill=(104, 74, 184))
    d.ellipse([-260, 400, 440, 1100], fill=(74, 49, 144))

    d.rounded_rectangle([64, 56, 112, 104], 12, fill=WHITE)
    d.rounded_rectangle([74, 68, 102, 86], 4, fill=BRAND)
    d.polygon([(80, 84), (80, 94), (92, 86)], fill=BRAND)
    d.rectangle([80, 74, 96, 78], fill=BRAND_SOFT2)
    d.text((124, 62), 'SubFix', font=f(BOLD, 34), fill=WHITE)

    d.text((64, 148), 'Messy subtitles,', font=f(BOLD, 56), fill=WHITE)
    d.text((64, 212), 'clean in one second.', font=f(BOLD, 56), fill=WHITE)
    d.text((66, 300), 'Overlaps, reversed timecodes, long lines and sync —', font=f(REG, 22), fill=BRAND_SOFT2)
    d.text((66, 330), 'repaired in your browser. SRT, VTT and TXT in one click.', font=f(REG, 22), fill=BRAND_SOFT2)

    pills = ['No login', 'Nothing uploaded', 'SRT · VTT · TXT']
    x = 64
    for p in pills:
        pw = d.textlength(p, font=f(REG, 16)) + 28
        d.rounded_rectangle([x, 386, x + pw, 422], 18, fill=(112, 82, 192), outline=(170, 148, 226))
        d.text((x + 14, 394), p, font=f(REG, 16), fill=WHITE)
        x += pw + 10

    subtitle_card(d, (640, 110, 1146, 540), scale=1.0)
    img.save('src/og.png', optimize=True)
    print('wrote src/og.png', img.size)


def make_cover():
    W, H = 1280, 720
    img = Image.new('RGB', (W, H), BRAND)
    d = ImageDraw.Draw(img)
    d.ellipse([900, -320, 1700, 460], fill=(104, 74, 184))
    d.ellipse([-280, 470, 480, 1200], fill=(74, 49, 144))

    d.rounded_rectangle([64, 56, 116, 108], 12, fill=WHITE)
    d.rounded_rectangle([75, 69, 105, 87], 4, fill=BRAND)
    d.rectangle([81, 76, 99, 80], fill=BRAND_SOFT2)
    d.text((130, 62), 'SubFix', font=f(BOLD, 36), fill=WHITE)
    d.text((130, 104), '자막클린', font=f(KR, 17), fill=BRAND_SOFT2)

    d.text((64, 168), 'Messy subtitles,', font=f(BOLD, 60), fill=WHITE)
    d.text((64, 236), 'clean in one second.', font=f(BOLD, 60), fill=WHITE)
    d.text((66, 330), 'Fix overlapping and reversed timecodes, re-wrap long lines,', font=f(REG, 23), fill=BRAND_SOFT2)
    d.text((66, 362), 'shift sync and convert SRT · VTT · TXT. In your browser.', font=f(REG, 23), fill=BRAND_SOFT2)

    pills = ['Free · first 30 cues', 'No login', 'Files never uploaded']
    x = 64
    for p in pills:
        pw = d.textlength(p, font=f(REG, 17)) + 30
        d.rounded_rectangle([x, 420, x + pw, 458], 19, fill=(112, 82, 192), outline=(170, 148, 226))
        d.text((x + 15, 429), p, font=f(REG, 17), fill=WHITE)
        x += pw + 10

    d.text((66, 512), '겹치고 밀린 자막을 끌어다 놓으면 1초 만에 정리됩니다.', font=f(KR, 21), fill=WHITE)
    d.text((66, 548), '자막은 브라우저 안에서만 처리하고 서버로 보내지 않습니다.', font=f(KR, 18), fill=BRAND_SOFT2)

    subtitle_card(d, (700, 130, 1216, 590), scale=1.02)
    img.save('gumroad-assets/cover-1280x720.png', optimize=True)
    print('wrote gumroad-assets/cover-1280x720.png', img.size)


def make_thumb():
    W = H = 600
    img = Image.new('RGB', (W, H), BRAND)
    d = ImageDraw.Draw(img)
    d.ellipse([300, -180, 820, 340], fill=(104, 74, 184))

    d.rounded_rectangle([44, 40, 88, 84], 11, fill=WHITE)
    d.rectangle([54, 51, 78, 55], fill=BRAND_SOFT2)
    d.rectangle([54, 60, 70, 64], fill=BRAND)
    d.text((100, 44), 'SubFix', font=f(BOLD, 30), fill=WHITE)

    d.text((44, 130), 'Clean up', font=f(BOLD, 50), fill=WHITE)
    d.text((44, 186), 'SRT & VTT', font=f(BOLD, 50), fill=WHITE)
    d.text((44, 242), 'in one second', font=f(BOLD, 50), fill=WHITE)
    d.text((46, 318), 'Overlaps · sync · line breaks', font=f(REG, 21), fill=BRAND_SOFT2)
    d.text((46, 348), 'SRT · VTT · TXT', font=f(REG, 21), fill=BRAND_SOFT2)

    d.rounded_rectangle([44, 404, 556, 552], 16, fill=WHITE)
    d.text((66, 424), '00:00:04,200 --> 00:00:03,800', font=f(REG, 16), fill=MUTED)
    d.text((66, 450), 'Ends before it starts', font=f(REG, 19), fill=INK)
    d.rounded_rectangle([432, 446, 534, 474], 13, fill=OK_SOFT)
    d.text((442, 452), 'repaired', font=f(BOLD, 15), fill=OK)
    d.line([66, 490, 534, 490], fill=LINE, width=1)
    d.text((66, 502), '00:00:12,400 --> 00:00:15,000', font=f(REG, 16), fill=MUTED)
    d.text((66, 526), 'A long line, wrapped to two.', font=f(REG, 18), fill=INK)

    d.text((44, 566), '자막클린 · 브라우저에서만 처리', font=f(KR, 15), fill=BRAND_SOFT2)
    img.save('gumroad-assets/thumb-600x600.png', optimize=True)
    print('wrote gumroad-assets/thumb-600x600.png', img.size)


make_og()
make_cover()
make_thumb()
