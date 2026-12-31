"""Marca na pintura de cada corpo novo o que é pele (vermelho), cabelo e barba (verde) e capa/tecido principal (azul): mod/h_<n>_k.jpg.
Com isso as cores que a pessoa escolheu na criação valem no corpo novo. python3 cores9.py [nomes]"""
import json, struct, base64, sys, os, numpy as np
from PIL import Image, ImageFilter
M = os.path.dirname(os.path.abspath(__file__)) + '/mod/'; T = 512
def lab(c):
    c = np.asarray(c, float) / 255; c = np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92); x = c @ np.array([[.4124, .2126, .0193], [.3576, .7152, .1192], [.1805, .0722, .9505]]) / [.9505, 1, 1.089]; f = np.where(x > .008856, np.cbrt(x), 7.787 * x + 16 / 116); return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
def le(n):
    b = open(M + f'h_{n}.bin', 'rb').read(); c = struct.unpack('<I', b[:4])[0]; H = json.loads(b[4:4 + c]); N = H['nv']; i = [4 + c]
    def pega(t, k, s): v = np.frombuffer(b, t, k, i[0]); i[0] += v.nbytes + (-v.nbytes & 3); return v.reshape(-1, s)
    p = pega('<i2', N * 3, 3) / 12000; pega('i1', N * 3, 3); uv = pega('<u2', N * 2, 2) / 65535; si = pega('u1', N * 4, 4); sw = pega('u1', N * 4, 4); ix = pega('<u2', H['nt'] * 3, 3)
    e = np.array(H['o'])[si[np.arange(N), sw.argmax(1)]]; cab = np.unpackbits(np.frombuffer(base64.b64decode(H['cb']), 'u1'), bitorder='little')[:N].astype(bool) if 'cb' in H else e == 'C_Head'; return H, p, uv, e, cab, ix
def raster(uv, ix, at):
    out = np.full((T, T, at.shape[1]), np.nan)
    for t in ix:
        q = uv[t] * T; a, b, c = q; d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        x0, y0 = np.floor(q.min(0) - 1).astype(int).clip(0, T - 1); x1, y1 = np.ceil(q.max(0) + 1).astype(int).clip(0, T - 1)
        if abs(d) < 1e-9: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); u = X + .5 - a[0]; v = Y + .5 - a[1]; l1 = (u * (c[1] - a[1]) - v * (c[0] - a[0])) / d; l2 = (v * (b[0] - a[0]) - u * (b[1] - a[1])) / d; f = 1.2 / max(abs(d) ** .5, .5); m = (l1 > -f) & (l2 > -f) & (l1 + l2 < 1 + f)
        out[Y[m], X[m]] = at[t[0]] * (1 - l1 - l2)[m, None] + at[t[1]] * l1[m, None] + at[t[2]] * l2[m, None]
    return out
# cor de partida de cada parte (tirada da pintura): pele, cabelo, capa. Pele None = rosto coberto
C = json.load(open(M + '../cores9.json'))
def pernas(H, X, r):
    # bota e calça não são capa: tira o que está colado no osso da perna (r = distância na perna toda; a bota sai sempre)
    P = dict(zip(H['o'], np.array(H['p']))); m = np.zeros(X.shape[:2])
    for l in 'LR':
        ks = [k for k in (l + '_UpperLeg', l + '_LowerLeg', l + '_Foot') if k in P]; j = [P[k] for k in ks] + ([P[ks[-1]] + [0, -.08, -.1]] if ks else [])
        for a, b, rr in [(j[i], j[i + 1], r if i < len(j) - 2 else max(r, .11)) for i in range(len(j) - 1)]:
            t = np.clip(((X - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); m = np.maximum(m, np.linalg.norm(X - a - t[..., None] * (b - a), axis=-1) < rr)
    return m
def faz(n):
    H, p, uv, e, cab, ix = le(n); im = Image.open(M + f'h_{n}_c.jpg').convert('RGB').resize((T, T), Image.LANCZOS); L = lab(np.array(im)); hc = np.array(H['p'][H['o'].index('C_Head')]); mao = np.array([any(k in x for k in ('Hand', 'Index', 'Middle', 'Ring', 'Little', 'Thumb')) for x in e])
    A = raster(uv, ix, np.c_[p - hc, cab.astype(float), mao.astype(float)]); fora = np.isnan(A[..., 0]); A = np.nan_to_num(A, nan=-9); y = A[..., 1]; ca = A[..., 3] > .4; r = C[n]; K = np.zeros((T, T, 3)); D = np.full((T, T, 3), 9.); ref = []
    for z, k in enumerate(('pele', 'cabelo', 'capa')):
        q = r.get(k)
        if not q: ref.append(0); continue
        s = np.zeros((T, T)); mn = np.full((T, T), 9.)
        for h in q['c']: l = lab(np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)])); d = L - l; dd = np.hypot(np.hypot(d[..., 1], d[..., 2]) / q.get('ab', 11), d[..., 0] / q.get('l', 26)); s = np.maximum(s, np.clip((1.25 - dd) / .4, 0, 1)); mn = np.minimum(mn, np.hypot(np.hypot(d[..., 1], d[..., 2]) / 9, d[..., 0] / 22))
        if k == 'cabelo': s = s * ca * (y > q.get('y', -.05))
        if q.get('so') == 'cabeca': s = s * ca
        if q.get('so') == 'maos': s = s * (ca | (A[..., 4] > .4))
        if k == 'capa' and not q.get('cab'): s = s * ~ca
        K[..., z] = s; D[..., z] = np.where(s > 0, mn, 9)
    md = np.stack([np.array(Image.fromarray((np.minimum(D[..., z], 3) * 80).astype('u1')).filter(ImageFilter.MedianFilter(7))).astype(float) for z in range(2)], -1); g = md[..., 0] <= md[..., 1]; am = (K[..., 0] > 0) & (K[..., 1] > 0); K[..., 0] = np.where(am & ~g, 0, K[..., 0]); K[..., 1] = np.where(am & g, 0, K[..., 1]); K[..., 2] *= 1 - np.maximum(K[..., 0], K[..., 1]); K[..., 2] *= 1 - pernas(H, A[..., :3] + hc, C[n].get('perna', 0)); kk = Image.fromarray((K * 255).astype('u1')).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(.6)); kk.save(M + f'h_{n}_k.jpg', quality=90, subsampling=0)
    lin = np.array(im).astype(float) / 255; lin = lin ** 2.2 @ [.2126, .7152, .0722]
    for z in range(3): m = (K[..., z] > .7) & ~fora; ref.append(round(float(np.median(lin[m])), 4) if m.sum() > 40 else 0)
    print(n, 'ref', ref[-3:], 'pontos', [int(((K[..., z] > .7) & ~fora).sum()) for z in range(3)]); return ref[-3:]
if __name__ == '__main__' and C:
    J = M + 'cores9ref.json'; R = json.load(open(J)) if os.path.exists(J) else {}
    for n in sys.argv[1:] or C: R[n] = faz(n)
    json.dump(R, open(J, 'w'), separators=(',', ':'))
