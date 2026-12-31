# Logo do Realyz vestida com o clima de cada ilha (Evandro, 31/12/2026, 15h17). Gera public/lendas-logo-<clima>.webp a partir de assets/logo-leao.png
import math, random, sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); N = 640; M = 70; W = N + 2 * M
L = Image.open(os.path.join(R, 'assets/logo-leao.png')).convert('RGBA').resize((N, N), Image.LANCZOS)
B = Image.new('RGBA', (W, W + 30)); B.paste(L, (M, M)); H = W + 30
A = np.array(B).astype(float) / 255; al = A[..., 3]; lum = (A[..., :3] * [.3, .59, .11]).sum(-1)
def degrade(cores):  # cor por claridade
    x = np.linspace(0, 1, len(cores)); return np.stack([np.interp(np.clip(lum * 1.05, 0, 1), x, [c[k] / 255 for c in cores]) for k in range(3)], -1)
hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))
forte = (al > .6); alto = np.arange(H)[:, None]
def tinge(cores, k=.86):
    g = degrade([hx(c) for c in cores]); o = A.copy(); o[..., :3] = A[..., :3] * (1 - k) + g * k; return Image.fromarray((np.clip(o, 0, 1) * 255).astype('uint8'))
def halo(img, cor, r=26, f=1.1):
    a = img.split()[3].point(lambda v: 255 if v > 120 else 0).filter(ImageFilter.GaussianBlur(r)).point(lambda v: min(255, int(v * f * .8))); h = Image.new('RGBA', img.size, hx(cor) + (0,)); h.putalpha(a); h.alpha_composite(img); return h
# beiradas de baixo do desenho: onde o que é cheio acaba
def beiradas():
    p = []
    for x in range(0, W):
        c = forte[:, x]; f = np.where(c[:-1] & ~c[1:])[0]
        for y in f:
            if c[max(0, y - 9):y].all() and not c[y + 1:y + 9].any(): p.append((x, y))
    return p
BE = beiradas(); BA = [(x, y) for x, y in BE if y > M + N * .74]
def topo(x):
    f = np.where(forte[:, x])[0]; return f[0] if len(f) else None
def camada(): return Image.new('RGBA', (W * 2, H * 2)), None
def junta(img, c, br=0): c = c.resize((W, H), Image.LANCZOS); img = img.copy(); img.alpha_composite(c); return img
def gelo(img, rn):
    c, _ = camada(); d = ImageDraw.Draw(c)
    for x, y in BE:
        if rn.random() < (.13 if y > M + N * .7 else .035):
            h = rn.uniform(10, 46) * (1 if y > M + N * .7 else .6); w = rn.uniform(3, 7); X, Y = x * 2, y * 2 - 4
            d.polygon([(X - w * 2, Y), (X + w * 2, Y), (X + rn.uniform(-2, 2), Y + h * 2)], fill=(176, 226, 255, 225)); d.polygon([(X - w * .9, Y), (X + w * .2, Y), (X, Y + h * 1.7)], fill=(245, 253, 255, 240))
    neve = Image.new('RGBA', c.size); d = ImageDraw.Draw(neve)
    for x in range(M, W - M, 3):
        y = topo(x)
        if y: r = rn.uniform(4, 10); d.ellipse([x * 2 - r * 1.5, y * 2 - r * .7, x * 2 + r * 1.5, y * 2 + r * 1.1], fill=(250, 254, 255, 255))
    for x, y in [(x, y) for x in range(M + 20, W - M - 30, 5) for y in [None]]:
        col = forte[int(M + N * .7):int(M + N * .85), x]; f = np.where(col)[0]
        if len(f): r = rn.uniform(3, 7); Y = f[0] + int(M + N * .7); d.ellipse([x * 2 - r * 1.6, Y * 2 - r * .6, x * 2 + r * 1.6, Y * 2 + r], fill=(250, 254, 255, 250))
    return junta(junta(img, c), neve.filter(ImageFilter.GaussianBlur(1.6)))
def fogo(img, rn, cs, n=300, alt=95):
    c, _ = camada()
    for q, (cor, k, a) in enumerate([(cs[0], 1, 120), (cs[1], .68, 170), (cs[2], .38, 220)]):
        t = Image.new('RGBA', c.size); d = ImageDraw.Draw(t)
        for i in range(n):
            x = rn.randrange(M + 8, W - M - 8); y = topo(x) if rn.random() < .45 else None
            if y is None:
                f = np.where(forte[int(M + N * .7):, x])[0]
                if not len(f): continue
                y = f[0] + int(M + N * .7)
            h = rn.uniform(.35, 1) * alt * k; w = rn.uniform(7, 15) * (k + .25); s = rn.uniform(-14, 14); X, Y = x * 2, y * 2 + 14
            d.polygon([(X - w, Y), (X - w * .8 + s * .3, Y - h * .5), (X + s, Y - h * 1.5), (X + w * .8 + s * .5, Y - h * .55), (X + w, Y)], fill=hx(cor) + (a,))
        c.alpha_composite(t.filter(ImageFilter.GaussianBlur(5 - q * 1.4)))
    f = c.resize((W, H), Image.LANCZOS); f.putalpha(f.split()[3].point(lambda v: int(v * .8))); o = Image.new('RGBA', (W, H)); o.alpha_composite(f); o.alpha_composite(img); g = f.copy(); g.putalpha(f.split()[3].point(lambda v: int(v * .34))); o.alpha_composite(g); return o
def folhas(img, rn, verdes, flor=None, n=230):
    c, _ = camada(); d = ImageDraw.Draw(c); pts = []
    cx, cy, r = W / 2 - 14, M + N * .45, N * .425
    for k in range(2):
        l = []
        for i in range(160):
            a = math.pi * (.62 + k * .02) + i / 160 * math.pi * 1.0 + k * 3.0; q = r + math.sin(i * .35 + k * 2) * 9; l.append(((cx + math.cos(a) * q) * 2, (cy + math.sin(a) * q) * 2))
        d.line(l, fill=hx('4a3a1c') + (255,), width=9, joint='curve'); d.line(l, fill=hx('7a6430') + (255,), width=3); pts += l
    l = [((M + 20 + i * 3.6) * 2, (M + N * .955 + math.sin(i * .22) * 7) * 2) for i in range(166)]; d.line(l, fill=hx('4a3a1c') + (255,), width=8); d.line(l, fill=hx('7a6430') + (255,), width=3); pts += l
    for i in range(n):
        x, y = rn.choice(pts); a = rn.uniform(0, 6.283); t = rn.uniform(16, 34); w = t * .36; u, v = math.cos(a), math.sin(a); cor = hx(rn.choice(verdes))
        P = lambda f, s: (x + u * t * f - v * w * s, y + v * t * f + u * w * s); d.polygon([P(0, 0), P(.3, .9), P(.65, .75), P(1.1, 0), P(.65, -.75), P(.3, -.9)], fill=cor + (255,), outline=tuple(int(q * .5) for q in cor) + (255,)); d.line([P(.05, 0), P(1, 0)], fill=tuple(min(255, int(q * 1.45)) for q in cor) + (255,), width=2)
    if flor:
        for i in range(16):
            x, y = rn.choice(pts)
            for k in range(6): a = k * 1.047; d.ellipse([x + math.cos(a) * 11 - 9, y + math.sin(a) * 11 - 9, x + math.cos(a) * 11 + 9, y + math.sin(a) * 11 + 9], fill=hx(flor) + (255,))
            d.ellipse([x - 7, y - 7, x + 7, y + 7], fill=(255, 226, 120, 255))
    return junta(img, c)
def pinga(img, rn, cor, claro, n=.09, tam=40):
    c, _ = camada(); d = ImageDraw.Draw(c)
    for x, y in BE:
        if y > M + N * .6 and rn.random() < n:
            h = rn.uniform(.3, 1) * tam; r = rn.uniform(3, 6); X, Y = x * 2, y * 2 - 6; d.rectangle([X - r * .7, Y, X + r * .7, Y + h * 1.6], fill=hx(cor) + (240,)); d.ellipse([X - r * 1.4, Y + h * 1.6 - r * 1.4, X + r * 1.4, Y + h * 1.6 + r * 1.6], fill=hx(cor) + (250,)); d.ellipse([X - r * .7, Y + h * 1.6 - r * .6, X, Y + h * 1.6 + r * .3], fill=hx(claro) + (255,))
    return junta(img, c)
def racha(img, rn, cor, n=26):
    c, _ = camada(); d = ImageDraw.Draw(c); ys, xs = np.where(al > .9)
    for i in range(n):
        k = rn.randrange(len(xs)); x, y = xs[k] * 2, ys[k] * 2; a = rn.uniform(0, 6.283); l = [(x, y)]
        for j in range(rn.randrange(5, 11)): a += rn.uniform(-.8, .8); x += math.cos(a) * 15; y += math.sin(a) * 15; l.append((x, y))
        d.line(l, fill=hx(cor) + (235,), width=4)
    br = c.filter(ImageFilter.GaussianBlur(7)); br.alpha_composite(c); br = br.resize((W, H), Image.LANCZOS); m = np.array(br); m[..., 3] = (m[..., 3] * al).astype('uint8'); o = img.copy(); o.alpha_composite(Image.fromarray(m)); return o
def areia(img, rn):
    c, _ = camada(); d = ImageDraw.Draw(c); tn = ['e8c07a', 'd8a85c', 'f4d898', 'c89448']
    for x in range(0, W * 2, 2):
        h = 44 + 26 * math.sin(x * .006 + 1) + 12 * math.sin(x * .017); k = min(1, x / 260, (W * 2 - x) / 260); h *= max(0, k); y0 = (M + N) * 2 - 6; d.line([(x, y0 - h), (x, y0 + 16 * k)], fill=hx('d9ac62') + (255,), width=3); d.line([(x, y0 - h), (x, y0 - h + 5)], fill=hx('f8dfa4') + (255,), width=3)
    for i in range(1500):
        x = rn.randrange(M, W - M); y = topo(x) if rn.random() < .5 else rn.randrange(int(M + N * .7), int(M + N))
        if y and 0 < y < H and al[int(y), x] > .3: r = rn.uniform(1, 2.6); d.ellipse([x * 2 - r, y * 2 - r, x * 2 + r, y * 2 + r], fill=hx(rn.choice(tn)) + (230,))
    return junta(img, c)
def osso(img, rn):
    c, _ = camada(); d = ImageDraw.Draw(c); cl, es = hx('efe6cc') + (255,), hx('6a6048') + (255,)
    for s in (-1, 1):  # ossos cruzados atrás do nome
        cx, cy = W, (M + N * .4) * 2; u = N * 1.06; dx, dy = math.cos(.72) * u * s, math.sin(.72) * u; p, q = (cx - dx, cy - dy), (cx + dx, cy + dy)
        for w, cor in ((38, es), (30, cl)): d.line([p, q], fill=cor, width=w)
        for z, e in ((p, -1), (q, 1)):
            for k in (-1, 1):
                x, y = z[0] + -math.sin(.72) * s * 20 * k + e * s * 6, z[1] + math.cos(.72) * 20 * k
                d.ellipse([x - 25, y - 25, x + 25, y + 25], fill=es); d.ellipse([x - 21, y - 21, x + 21, y + 21], fill=cl)
    o = Image.new('RGBA', (W, H)); o = junta(o, c); o.alpha_composite(img); return o
CL = {
  'ouro': lambda r: halo(B.copy(), 'ffc860', 30, .9),
  'gelo': lambda r: halo(gelo(tinge(['071a33', '1d5a94', '69b4e6', 'd2f0ff', 'ffffff']), r), 'a8e4ff', 30, .9),
  'brasa': lambda r: halo(fogo(tinge(['160603', '6e1c08', 'd8561a', 'ffb648', 'fff3c8'], .75), r, ['ff4a12', 'ff9a24', 'ffe27a']), 'ff7a2a', 26, .8),
  'sombra': lambda r: halo(fogo(tinge(['0a0618', '3a2070', '8a5ae0', 'd6b8ff', 'ffffff'], .84), r, ['5a2ab8', '8f5aff', 'd8b8ff'], 220, 80), 'a77aff', 30, .9),
  'mata': lambda r: halo(folhas(tinge(['0a1a08', '3c5a1a', '9aa83a', 'ecdf90', 'fffbe0'], .62), r, ['3f8a2c', '5fae38', '86c84a', '2f6e2a'], 'ffd0e4'), 'c8f08a', 28, .8),
  'pantano': lambda r: halo(pinga(folhas(tinge(['06140c', '1d4a30', '5a9a3c', 'b8e86a', 'f4ffd0'], .84), r, ['2f5a28', '4a7a30', '6a8a3a'], None, 150), r, '8fe03a', 'e4ffb0', .1, 46), '9aff5a', 28, .8),
  'ossos': lambda r: halo(osso(tinge(['0c0f0d', '3e463e', '96a08a', 'e4e2c8', 'ffffff'], .84), r), 'b8ffa0', 28, .75),
  'inferno': lambda r: halo(fogo(racha(tinge(['0a0203', '3a0a0c', '8a1a16', 'e86a4a', 'ffd8b0'], .88), r, 'ff8a2a', 40), r, ['c81208', 'ff5a14', 'ffc83a'], 330, 110), 'ff3a1a', 30, .95),
  'deserto': lambda r: halo(areia(tinge(['2a1608', '7c4a18', 'd89a40', 'ffdf94', 'fffbe6'], .6), r), 'ffd98a', 26, .8),
}
if __name__ == '__main__':
    sai = sys.argv[1] if len(sys.argv) > 1 else os.path.join(R, 'public')
    for k, f in CL.items(): f(random.Random(7)).save(os.path.join(sai, f'lendas-logo-{k}.webp'), quality=84, method=6)
