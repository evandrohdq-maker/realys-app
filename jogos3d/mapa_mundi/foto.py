from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':1200,'height':1900}); g.goto('file:///home/claude/mapa/mapa.html'); g.wait_for_timeout(900); g.screenshot(path='mapa-mundi-lendas.png',omit_background=True); b.close()
