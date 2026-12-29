# junta as fotos de /tmp/ic9 numa folha por profissão, com contorno escuro (parte do icones9.mjs)
import sys, os
from PIL import Image, ImageFilter, ImageEnhance
T = 96
def bota(f, lug):
    m = Image.open(f).convert('RGBA'); a = m.getchannel('A').point(lambda v: 255 if v > 30 else 0); bx = a.getbbox()
    if not bx: return Image.new('RGBA', (T, T))
    m = m.crop(bx); e = (T - 8) / max(m.size); m = m.resize((max(1, round(m.width * e)), max(1, round(m.height * e))), Image.LANCZOS)
    rgb = ImageEnhance.Color(ImageEnhance.Contrast(m.convert('RGB')).enhance(1.12)).enhance(1.15); rgb.putalpha(m.getchannel('A')); q = Image.new('RGBA', (T, T)); q.alpha_composite(rgb, ((T - m.width) // 2, (T - m.height) // 2))
    s = Image.new('RGBA', (T, T), (18, 10, 6, 255)); s.putalpha(q.getchannel('A').filter(ImageFilter.MaxFilter(3))); s.alpha_composite(q); return s
if sys.argv[1] in ('armas', 'aneis', 'colares'):
    f, n, c = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); W = Image.new('RGBA', (T * c, T * ((n + c - 1) // c)))
    for i in range(n): W.alpha_composite(bota(f'/tmp/ic9/{f}_{i:03d}.png', 0), (i % c * T, i // c * T))
    o = f'../public/lendas-itens-{f}.webp'; W.save(o, quality=84, method=6); print(f, os.path.getsize(o) // 1024, 'KB'); sys.exit()
for c in sys.argv[1:]:
    T = 80; L = 4 if c in ('elfo', 'ladrao', 'assassino', 'monge') else 5; W = Image.new('RGBA', (T * 34, T * L))
    for i in range(L):
        for k in range(34):
            f = f'/tmp/ic9/{c}_{i}_{k+1:02d}.png'
            if os.path.exists(f): W.alpha_composite(bota(f, i), (k * T, i * T))
    o = f'../public/lendas-itens-{c}.webp'; W.save(o, quality=82, method=6); print(c, os.path.getsize(o) // 1024, 'KB')
