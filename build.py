import os, subprocess, hashlib, json
os.environ['PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS'] = '1'
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from playwright.sync_api import sync_playwright

ROOT = '/tmp/wip/card2'
OUT = f'{ROOT}/out'
DEL = f'{ROOT}/deliver'
os.makedirs(OUT, exist_ok=True)
os.makedirs(DEL, exist_ok=True)
MM = 72 / 25.4
DPI = 300
R_MM = 3.0

# ---------- 1. font name tables ----------
specs = {'Regular': (400, 'Regular', 'CairoDRR-Regular'),
         'Bold': (700, 'Bold', 'CairoDRR-Bold'),
         'ExtraBold': (800, 'ExtraBold', 'CairoDRR-ExtraBold')}
for key, (w, sub, ps) in specs.items():
    p = f'{ROOT}/fonts/CairoDRR-{key}.ttf'
    t = TTFont(p)
    t['OS/2'].usWeightClass = w
    fs = t['OS/2'].fsSelection
    fs = (fs | 0x20) & ~0x40 if w >= 700 else (fs | 0x40) & ~0x20
    t['OS/2'].fsSelection = fs
    t['head'].macStyle = 1 if w >= 700 else 0
    for nid, val in ((1, 'CairoDRR'), (2, sub), (4, f'CairoDRR {sub}'),
                     (6, ps), (16, 'CairoDRR'), (17, sub)):
        t['name'].setName(val, nid, 3, 1, 0x409)
        t['name'].setName(val, nid, 1, 0, 0)
    t.save(p)

# ---------- 2. render the three sides to PDF ----------
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for side in ('front', 'back', 'front-b'):
        pg = b.new_page(viewport={'width': 344, 'height': 231})
        pg.goto(f'file://{ROOT}/{side}.html', wait_until='load')
        pg.evaluate("()=>document.fonts.ready")
        pg.wait_for_timeout(500)
        rim = pg.evaluate("""()=>{const r=document.querySelector('.rim');
            if(!r) return 'NO RIM'; const b=r.getBoundingClientRect();
            return {w:+b.width.toFixed(2), h:+b.height.toFixed(2)};}""")
        print(side, 'rim box', rim)
        pg.pdf(path=f'{OUT}/card-{side}-print.pdf', width='91mm', height='61mm',
               print_background=True, prefer_css_page_size=True,
               margin={'top': '0', 'bottom': '0', 'left': '0', 'right': '0'})
        pg.close()
    b.close()

for s in ('front', 'back', 'front-b'):
    subprocess.run(['pdftoppm', '-r', str(DPI), '-png', '-singlefile',
                    f'{OUT}/card-{s}-print.pdf', f'{OUT}/card-{s}-300dpi'], check=True)

# ---------- 3. checks on the art PDFs ----------
import pymupdf
for s in ('front', 'back', 'front-b'):
    d = pymupdf.open(f'{OUT}/card-{s}-print.pdf')
    pg = d[0]
    fonts = set()
    for blk in pg.get_text('dict')['blocks']:
        for ln in blk.get('lines', []):
            for sp in ln['spans']:
                if sp['text'].strip():
                    fonts.add(sp['font'])
    print(s, 'page pt', round(pg.rect.width, 2), round(pg.rect.height, 2),
          'fonts', sorted(fonts), 'drawings', len(pg.get_drawings()))

# ---------- 4. die-cut / cut-line PDF ----------
W, H = 258.0, 173.04  # exactly the art page size Chrome produces
doc = pymupdf.open()
pg = doc.new_page(width=W, height=H)
x0, y0, x1, y1 = 3 * MM, 3 * MM, W - 3 * MM, H - 3 * MM
r = R_MM * MM
k = 0.5522847498 * r
sh = pg.new_shape()
sh.draw_line((x0 + r, y0), (x1 - r, y0))
sh.draw_bezier((x1 - r, y0), (x1 - r + k, y0), (x1, y0 + r - k), (x1, y0 + r))
sh.draw_line((x1, y0 + r), (x1, y1 - r))
sh.draw_bezier((x1, y1 - r), (x1, y1 - r + k), (x1 - r + k, y1), (x1 - r, y1))
sh.draw_line((x1 - r, y1), (x0 + r, y1))
sh.draw_bezier((x0 + r, y1), (x0 + r - k, y1), (x0, y1 - r + k), (x0, y1 - r))
sh.draw_line((x0, y1 - r), (x0, y0 + r))
sh.draw_bezier((x0, y0 + r), (x0, y0 + r - k), (x0 + r - k, y0), (x0 + r, y0))
sh.finish(color=(1, 0, 1), width=0.6, closePath=True)
sh.commit()
pg.insert_text((6 * MM, 50.2 * MM),
               "DIE CUT - rounded corners r = 3 mm - trim 85 x 55 mm - bleed 3 mm",
               fontsize=3.6, color=(1, 0, 1), fontname="helv")
pg.insert_text((6 * MM, 52.4 * MM),
               "Cut on the magenta rounded outline. Same 91 x 61 mm page as the art files, so it registers exactly.",
               fontsize=3.1, color=(1, 0, 1), fontname="helv")
pg.insert_text((6 * MM, 5.4 * MM), "DIE LINE - do not print on the card",
               fontsize=3.1, color=(1, 0, 1), fontname="helv")
doc.save(f'{OUT}/card-die-cut-print.pdf')
d = pymupdf.open(f'{OUT}/card-die-cut-print.pdf')
print('die-cut page pt', round(d[0].rect.width, 2), round(d[0].rect.height, 2),
      'drawings', len(d[0].get_drawings()))

# ---------- 5. previews with the rounded cut shape ----------
BLEED_PX = round(3 / 25.4 * DPI)
def trimmed(path):
    im = Image.open(path).convert('RGB')
    return im.crop((BLEED_PX, BLEED_PX, im.width - BLEED_PX, im.height - BLEED_PX))

def rounded(im, r_px):
    mask = Image.new('L', im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.width - 1, im.height - 1], radius=r_px, fill=255)
    c = im.convert('RGBA'); c.putalpha(mask)
    return c

def place(canvas, card, x, y, r_px, blur=14, alpha=105, dx=3, dy=12):
    sh = Image.new('L', canvas.size, 0)
    ImageDraw.Draw(sh).rounded_rectangle([x + dx, y + dy, x + dx + card.width - 1, y + dy + card.height - 1],
                                         radius=r_px, fill=alpha)
    sh = sh.filter(ImageFilter.GaussianBlur(blur))
    canvas.paste(Image.new('RGB', canvas.size, (104, 116, 128)), (0, 0), sh)
    canvas.paste(card, (x, y), card)

A = trimmed(f'{OUT}/card-front-300dpi.png')
B = trimmed(f'{OUT}/card-front-b-300dpi.png')
BACK = trimmed(f'{OUT}/card-back-300dpi.png')
r300 = round(R_MM / 25.4 * DPI)
print('trimmed', A.size, 'mm', round(A.width / DPI * 25.4, 2), round(A.height / DPI * 25.4, 2), 'corner radius px', r300)

fA = ImageFont.truetype(f'{ROOT}/fonts/CairoDRR-ExtraBold.ttf', 64)
fXS = ImageFont.truetype(f'{ROOT}/fonts/CairoDRR-Regular.ttf', 26)

pad, gap, lab, cap = 90, 80, 96, 52
W2 = pad * 2 + A.width + gap + B.width
H2 = pad * 2 + lab + A.height + cap
cmp_im = Image.new('RGB', (W2, H2), (238, 241, 244))
d = ImageDraw.Draw(cmp_im)
for im, label, x in ((A, 'A', pad), (B, 'B', pad + A.width + gap)):
    d.text((x + im.width // 2, pad - 6), label, font=fA, fill=(20, 30, 40), anchor='mt')
    place(cmp_im, rounded(im, r300), x, pad + lab, r300)
cap_txt = 'Cut shape shown: 85 x 55 mm, 3 mm corner radius, at 300 dpi (bleed removed).  A: his photo, tight crop.   B: crop from the site hero.'
d.text((W2 // 2, pad + lab + A.height + 16), cap_txt, font=fXS, fill=(70, 82, 92), anchor='mt')
cmp_im.save(f'{OUT}/card-front-AB-true-size.png')

# 390 preview
pw = 390
inner = pw - 44
def scaled(im, w):
    h = round(im.height * w / im.width)
    return im.resize((w, h), Image.LANCZOS)
items = [('FRONT A  (recommended)', A), ('FRONT B', B), ('BACK', BACK)]
tiles = []
for lab_txt, im in items:
    t = scaled(im, inner)
    tiles.append((lab_txt, t, round(r300 * inner / A.width)))
PH = 26 + sum(34 + t.height + 34 for _, t, _ in tiles)
prev = Image.new('RGB', (pw, PH), (255, 255, 255))
dp = ImageDraw.Draw(prev)
fL = ImageFont.truetype(f'{ROOT}/fonts/CairoDRR-Bold.ttf', 15)
y = 20
for lab_txt, t, r in tiles:
    dp.text((22, y), lab_txt, font=fL, fill=(38, 50, 60))
    place(prev, rounded(t, max(4, r)), 22, y + 24, max(4, r), blur=5, alpha=70, dx=1, dy=5)
    y += 24 + t.height + 34
prev.save(f'{OUT}/card-390-preview.png')
print('preview', prev.size, 'tile radii', [r for _, _, r in tiles])

# ---------- 6. QR on the final back ----------
import cv2
img = cv2.imread(f'{OUT}/card-back-300dpi.png')
data, pts, _ = cv2.QRCodeDetector().detectAndDecode(img)
print('QR decoded:', repr(data))

# ---------- 7. deliver ----------
names = {
    'card-front-print.pdf': 'DRR-card-front-A-85x55mm-bleed3mm-300dpi.pdf',
    'card-front-b-print.pdf': 'DRR-card-front-B-85x55mm-bleed3mm-300dpi.pdf',
    'card-back-print.pdf': 'DRR-card-back-85x55mm-bleed3mm-300dpi.pdf',
    'card-die-cut-print.pdf': 'DRR-card-die-cut-rounded-r3mm-91x61mm.pdf',
    'card-front-300dpi.png': 'DRR-card-front-A-300dpi.png',
    'card-front-b-300dpi.png': 'DRR-card-front-B-300dpi.png',
    'card-back-300dpi.png': 'DRR-card-back-300dpi.png',
    'card-front-AB-true-size.png': 'DRR-card-front-AB-true-size.png',
    'card-390-preview.png': 'DRR-card-390-preview.png',
}
for src, dst in names.items():
    subprocess.run(['cp', f'{OUT}/{src}', f'{DEL}/{dst}'], check=True)

specs_txt = """Dr. Ramy Yousry - business card, print files
============================================

TRIM      85 x 55 mm
BLEED     3 mm on all four sides (the art runs to the full 91 x 61 mm page)
PAGE      91 x 61 mm (PDF pages are exactly this; PNGs are 1075 x 721 px = 91.02 x 61.04 mm at 300 dpi)
SHAPE     ROUNDED CORNERS: radius 3 mm on all four corners, front and back
SAFE      4 mm inside the trim (all text and the QR sit inside it)
RES       300 dpi raster exports; the PDFs are vector text with the photo embedded
COLOUR    dark navy/teal (RGB). If the printer asks for CMYK, convert from these PDFs; no spot colours
FONTS     Cairo 400/700/800, embedded in the PDFs as CairoDRR-Regular / -Bold / -ExtraBold
QR        points at https://ramyyousry.com - decoded from the rendered 300 dpi back
FRONT     two variants: A (tight photo crop, softened globe behind) and B (hero page crop in the frame)

DIE CUT
  DRR-card-die-cut-rounded-r3mm-91x61mm.pdf
  The rounded outline at the trim line (3 mm inside the page edge), 100% magenta, 0.6 pt, on the same
  91 x 61 mm page as the art files, so it registers exactly on top of them. Cut on that line; do not
  print this file on the card.

TO REPLACE BEFORE PRINT
  email@example.com   placeholder - Dr. Ramy has not chosen the printed address yet (it is also set in red on the back)

PHOTO
  The photo in variant A is cropped from the website screenshot, 374 x 380 px, upscaled to 552 x 780 px
  for a 23 x 33 mm frame. For true 300 dpi in that frame the original needs roughly 1,200 px on the
  short side; the layout takes a drop-in replacement.

Source files: front.html / front-b.html / back.html + shared.css + fonts/ + img/ (photo, globe, circuit, qr.svg).
Each side is one HTML page printed to PDF at 91 x 61 mm, so a change is one line of text.
"""
open(f'{DEL}/SPECS.txt', 'w').write(specs_txt)

# ---------- 8. zip ----------
zpath = f'{ROOT}/DRR-business-card-2026-12-18.zip'
if os.path.exists(zpath):
    os.remove(zpath)
subprocess.run(['zip', '-r', '-q', zpath, 'deliver', 'front.html', 'front-b.html', 'back.html',
                'shared.css', 'fonts/drr.css', 'fonts/CairoDRR-Regular.ttf', 'fonts/CairoDRR-Bold.ttf',
                'fonts/CairoDRR-ExtraBold.ttf', 'img', 'build.py', 'render.py'], cwd=ROOT, check=True)
print('zip', os.path.getsize(zpath), hashlib.md5(open(zpath, 'rb').read()).hexdigest())
for f in sorted(os.listdir(DEL)):
    p = f'{DEL}/{f}'
    print('deliver', f, os.path.getsize(p), hashlib.md5(open(p, 'rb').read()).hexdigest())
