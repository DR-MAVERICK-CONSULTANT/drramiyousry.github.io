import os,sys
os.environ['PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS']='1'
from playwright.sync_api import sync_playwright
OUT='/tmp/wip/card2/out'
os.makedirs(OUT,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for side in ('front','back','front-b'):
        pg=b.new_page(viewport={'width':344,'height':231})
        pg.goto('file:///tmp/wip/card2/%s.html'%side, wait_until='load')
        pg.evaluate("()=>document.fonts.ready")
        pg.wait_for_timeout(400)
        pg.pdf(path=f'{OUT}/card-{side}-print.pdf', width='91mm', height='61mm',
               print_background=True, prefer_css_page_size=True,
               margin={'top':'0','bottom':'0','left':'0','right':'0'})
        print(side,'pdf done')
        pg.close()
    b.close()
