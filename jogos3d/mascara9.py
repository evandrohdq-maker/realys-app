"""Lenço de bandoleiro com caveira para o ladrão, moldado no rosto de cada raça. python3 jogos3d/mascara9.py → mod/mascara_ladrao.json + .jpg"""
import json, struct, base64, numpy as np, os
from scipy.ndimage import gaussian_filter, maximum_filter; from PIL import Image, ImageDraw, ImageFilter
M = os.path.dirname(os.path.abspath(__file__)) + '/mod/'
def le(n):
    b = open(M + f'h_{n}.bin', 'rb').read(); c = struct.unpack('<I', b[:4])[0]; H = json.loads(b[4:4+c]); N = H['nv']; al = lambda x: x + (-x & 3); o = 4 + c; p = np.frombuffer(b, '<i2', N*3, o).reshape(-1, 3) / 12000; o += al(N*6) + al(N*3) + al(N*4); si = np.frombuffer(b, 'u1', N*4, o).reshape(-1, 4); sw = np.frombuffer(b, 'u1', N*4, o + al(N*4)).reshape(-1, 4); ix = np.frombuffer(b, '<u2', H['nt']*3, o + 2*al(N*4)).reshape(-1, 3)
    k = H['o'].index('C_Head'); cab = np.unpackbits(np.frombuffer(base64.b64decode(H['cb']), 'u1'), bitorder='little')[:N].astype(bool) if 'cb' in H else ((si == k) * sw).sum(1) > 127
    return p - H['p'][k], ix, cab
# [altura logo abaixo dos olhos, queixo], em relação ao osso da cabeça
R = {'ladrao': (.036, -.045), 'elfo': (.09, .013), 'orc': (.106, .0), 'mestico': (.035, -.046), 'sombrio': (.073, -.014), 'anao': (.052, -.06), 'pequenino': (.031, -.075)}
NA, NY, AM = 45, 22, 1.95 # colunas, linhas, meia volta (radianos)
def molde(n, topo, queixo, corpo):
    r = np.random.default_rng(2); P = []
    q, ix, cab = le(n); t = ix[cab[ix].all(1)]; T = [(q, t)] + ([(corpo[0], corpo[1][~corpo[2][corpo[1]].any(1)])] if corpo else [])
    A = np.linspace(-AM, AM, 121); Y = np.linspace(queixo - .13, topo + .03, 90); m = np.zeros((90, 121)); cz = .0
    for k, (v, f) in enumerate(T):
        a = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); a = np.linalg.norm(a, axis=1); i = r.choice(len(f), 900000, p=a / a.sum()); s = np.sqrt(r.random(len(i))); w = r.random(len(i)); X = v[f[i, 0]] * (1-s)[:, None] + v[f[i, 1]] * (s*(1-w))[:, None] + v[f[i, 2]] * (s*w)[:, None]
        an = np.arctan2(X[:, 0], -(X[:, 2] - cz)); ra = np.hypot(X[:, 0], X[:, 2] - cz); ok = (ra < .30) & (abs(an) < AM) & (X[:, 1] > Y[0]) & (X[:, 1] < Y[-1])
        if k: ok &= (X[:, 1] < topo - .025) & (abs(an) < 1.5)
        np.maximum.at(m, (np.clip(((X[ok, 1] - Y[0]) / (Y[1]-Y[0])).round().astype(int), 0, 89), ((an[ok] + AM) / (A[1]-A[0])).round().astype(int)), ra[ok])
    vz = m == 0; m[vz] = np.nan
    for j in range(121): c = m[:, j]; g = ~np.isnan(c); m[:, j] = np.interp(Y, Y[g], c[g]) if g.any() else .1
    lim = (.135 if n in ('ladrao', 'pequenino', 'mestico') else .128 if n != 'anao' else .15) + (.13 if n == 'anao' else .1) * np.clip(np.cos(A), 0, 1) ** 1.2; m = np.minimum(m, lim) # cabelo solto do lado não estufa o pano
    m = np.maximum(gaussian_filter(maximum_filter(m, 3), (2, 2.2)), gaussian_filter(m, 1))
    for i in range(88, -1, -1): m[i] = np.maximum(m[i], m[i+1] * (.992 if Y[i] < topo - .03 else 0)) # do nariz para baixo o pano cai reto
    m = gaussian_filter(m, (1.6, 1.6)) + .009
    pos = []; uv = []
    for j in range(NY):
        v = j / (NY-1)
        for i in range(NA):
            a = -AM + 2*AM * i / (NA-1); k = min(1, abs(a) / 1.45); alto = topo + .010 * np.exp(-(a/.22)**2) - .012 * k; lado = (queixo - .085) * (1-k) + (topo - .035) * k; ponta = -.03 * max(0, 1 - abs(a) / .5); bx = max(lado + ponta, queixo - .125); bx = min(bx, alto - .022); y = alto + (bx - alto) * v
            fy = (y - Y[0]) / (Y[1]-Y[0]); fa = (a + AM) / (A[1]-A[0]); i0, j0 = int(np.clip(fy, 0, 88)), int(np.clip(fa, 0, 119)); u, w = fy - i0, fa - j0; rr = (m[i0, j0]*(1-w) + m[i0, j0+1]*w)*(1-u) + (m[i0+1, j0]*(1-w) + m[i0+1, j0+1]*w)*u
            rr += .0028 * np.sin(a * 9 + v * 3) * v * (1 - k*.5) + .003 * (v > .97); pos.append([np.sin(a) * rr, y, cz - np.cos(a) * rr]); uv.append([.5 + a * .118 / .30, (topo + .012 - y) / .20]) # desenho sem esticar: 30 x 20 cm
    pos = np.array(pos); f = [[j*NA+i, (j+1)*NA+i, j*NA+i+1] for j in range(NY-1) for i in range(NA-1)] + [[j*NA+i+1, (j+1)*NA+i, (j+1)*NA+i+1] for j in range(NY-1) for i in range(NA-1)]
    return pos, np.array(uv), np.array(f)
def pintura():
    W, H = 1536, 1024; im = Image.new('RGB', (W, H), (19, 17, 19)); d = ImageDraw.Draw(im); g = np.random.default_rng(5); O = (228, 220, 200); cx = W // 2; P = (13, 11, 13)
    for x in range(0, W, 96): # estampa de lenço, discreta
        for y in range(0, H, 96):
            X, Y = x + (48 if (y // 96) % 2 else 0), y + 48
            for k in range(6): a = k * 1.047; d.ellipse([X + np.cos(a)*15 - 5, Y + np.sin(a)*15 - 5, X + np.cos(a)*15 + 5, Y + np.sin(a)*15 + 5], fill=(58, 24, 28))
            d.ellipse([X-5, Y-5, X+5, Y+5], fill=(88, 30, 34))
    pol = lambda l, c: d.polygon([(cx + x, y) for x, y in l], fill=c); esp = lambda l: l + [(-x, y) for x, y in l[::-1]]
    # metade de baixo da caveira: maçãs, nariz, dentes de cima e de baixo, queixo
    pol(esp([(0, 62), (70, 40), (190, 60), (322, 92), (352, 150), (330, 222), (270, 262), (236, 330), (0, 340)]), O)
    pol(esp([(0, 470), (222, 440), (262, 372), (312, 300), (344, 250), (352, 330), (322, 450), (262, 556), (170, 622), (70, 650), (0, 640)]), O)
    for s in (1, -1): # sombras do osso e do nariz
        pol([(s*x, y) for x, y in [(6, 96), (30, 110), (58, 190), (46, 222), (16, 206), (5, 214)]], P); pol([(s*x, y) for x, y in [(150, 250), (250, 200), (322, 170), (300, 236), (236, 268), (222, 330), (196, 300)]], (92, 84, 74)); pol([(s*x, y) for x, y in [(258, 390), (300, 330), (322, 340), (286, 450), (232, 530), (226, 470)]], (120, 110, 96))
    d.rectangle([cx-232, 322, cx+232, 478], fill=P)
    for i, w in enumerate([50, 46, 44, 42, 38]):
        x0 = sum([50, 46, 44, 42, 38][:i])
        for s in (1, -1):
            for y0, y1, c in ((282 + i*4, 396 - i*5, O), (408 - i*4, 500 - i*3, (214, 204, 182))):
                a, b = sorted((cx + s*(x0+3), cx + s*(x0+w-3))); d.rounded_rectangle([a, y0, b, y1], 13, fill=c); d.line([(a+8, y0+16), (a+8, y1-14)], fill=(176, 164, 142), width=4)
            d.line([(cx + s*(x0+w), 250 + i*4), (cx + s*(x0+w), 292 + i*4)], fill=(120, 110, 96), width=5)
    d.line([(cx+88, 60), (cx+112, 118), (cx+96, 150), (cx+126, 214)], fill=P, width=6); d.line([(cx-150, 540), (cx-120, 590), (cx-132, 628)], fill=P, width=5) # rachaduras
    im = im.filter(ImageFilter.GaussianBlur(1.2)); a = np.array(im).astype(float); gr = gaussian_filter(g.normal(0, 1, (H, W)), 2.2); gr /= gr.std(); man = gaussian_filter(g.normal(0, 1, (H, W)), 28); man /= man.std(); claro = a.mean(2) > 120
    a *= (1 + gr * .05 + np.where(claro, np.clip(-man * .10, -.28, .06), 0))[..., None]; fio = (np.indices((H, W)).sum(0) % 6 < 2) * .06; a *= (1 - fio)[..., None]; falha = claro & (gr + man * .5 > 2.1); a[falha] = a[falha] * .25 + 14 # tinta gasta no pano
    Image.fromarray(np.clip(a, 0, 255).astype('u1')).resize((768, 512), 1).save(M + 'mascara_ladrao.jpg', quality=88)
if __name__ == '__main__':
    corpo = le('ladrao'); S = {}
    for n, (t, q) in R.items():
        p, uv, f = molde(n, t, q, corpo); S[n] = base64.b64encode(np.round(p * 20000).astype('<i2').tobytes()).decode(); S.setdefault('uv', {})[n] = base64.b64encode(np.round(np.clip(uv, 0, 1) * 65535).astype('<u2').tobytes()).decode(); print(n, p.min(0).round(3), p.max(0).round(3))
    S['ix'] = base64.b64encode(f.astype('<u2').tobytes()).decode(); json.dump(S, open(M + 'mascara_ladrao.json', 'w')); pintura()
