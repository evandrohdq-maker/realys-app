# Renderiza a flor da Lotus em alta resolução para o vídeo (usa tools/lotus3d/lotus.html).
import base64, io, json, math, os, sys, time
from PIL import Image
from playwright.sync_api import sync_playwright
sys.path.insert(0, '/home/claude/realys-app/tools/lotus3d')
HTML = '/home/claude/realys-app/tools/lotus3d/lotus.html'
OUT = '/home/claude/lv/flor/'
moods = {'padrao':('#FFFBEF','#D9A21B','#F8EDB0'),'agro':('#F6FFF4','#3FA862','#E9F0B8'),'sos':('#FFF2F0','#D3262B','#F6E3B4'),'roxo':('#FDF8FF','#8E3FD8','#F3E9C4'),'rosa':('#FFF7FA','#E8458F','#F6E6C2')}
jobs = []
body, tip, base = moods['padrao']
for i in range(24):
    t = i / 23; b = 0.5 - 0.5 * math.cos(math.pi * t)
    jobs.append((f'bloom_{i:02d}', {'b': b, 'pad': False, 'elev': 90, 'dist': 5.2, 'target': 0.2, 'body': body, 'tip': tip, 'base': base, 'gold': False}))
for m, (body, tip, base) in moods.items():
    n = 30 if m == 'padrao' else 12
    for i in range(n):
        a = 2 * math.pi * i / n
        jobs.append((f'{m}_idle_{i:02d}', {'b': 1 - 0.035 * (1 - math.cos(a)), 'pad': False, 'elev': 90, 'dist': 5.2, 'target': 0.2, 'rot': 2.5 * math.sin(a), 'body': body, 'tip': tip, 'base': base, 'gold': False}))
lim = int(sys.argv[1]) if len(sys.argv) > 1 else len(jobs)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(); pg.goto('file://' + HTML)
    for name, o in jobs[:lim]:
        if os.path.exists(OUT + name + '.png'): continue
        t0 = time.time()
        im = Image.open(io.BytesIO(base64.b64decode(pg.evaluate('o=>render(o)', o).split(',')[1]))).convert('RGBA')
        im.crop((64, 64, 960, 960)).resize((720, 720), Image.LANCZOS).save(OUT + name + '.png')
        print(name, round(time.time() - t0, 2), flush=True)
    b.close()
