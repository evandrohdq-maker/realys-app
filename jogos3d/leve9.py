"""Deixa um corpo do Meshy leve para o jogo: menos faces, recorte novo da pele e a pintura passada para ele. Usado por meshy9.py e bicho9.py."""
import numpy as np, xatlas, fast_simplification as fs
from scipy.spatial import cKDTree
def amostra(im, uv):
    h, w = im.shape[:2]; x = np.clip(uv[:, 0] % 1.0000001 * w - .5, 0, w - 1.001); y = np.clip(uv[:, 1] % 1.0000001 * h - .5, 0, h - 1.001); i, j = x.astype(int), y.astype(int); a, b = (x - i)[:, None], (y - j)[:, None]
    return im[j, i] * (1-a) * (1-b) + im[j, i+1] * a * (1-b) + im[j+1, i] * (1-a) * b + im[j+1, i+1] * a * b
def leve(p, uv, ix, faces, ims, tam=1024, n=2600000):
    """p, uv, ix = malha original; ims = imagens (altura, largura, 3). Devolve (pontos, normais, uv, faces, imagens novas, índice do ponto original mais próximo)"""
    u, inv = np.unique(np.round(p, 5), axis=0, return_inverse=True); f = inv.ravel()[ix]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    v, t = fs.simplify(u.astype('f4'), f.astype('i4'), target_count=int(faces)); fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); vn = np.zeros_like(v)
    for k in range(3): np.add.at(vn, t[:, k], fn)
    vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-12
    a = xatlas.Atlas(); a.add_mesh(v.astype('f4'), t.astype('u4'), vn.astype('f4')); co = xatlas.ChartOptions(); co.max_iterations = 2; po = xatlas.PackOptions(); po.resolution = tam; po.padding = 3; a.generate(co, po); m, T, U = a[0]; m = m.astype(int); T = T.astype(int); V, N = v[m], vn[m]
    # pontos espalhados pela pele original, com o lugar deles na pintura
    A, B, C = p[ix[:, 0]], p[ix[:, 1]], p[ix[:, 2]]; ar = np.linalg.norm(np.cross(B - A, C - A), axis=1); r = np.random.default_rng(1); q = r.choice(len(ix), n, p=ar / ar.sum()); s = np.sqrt(r.random(n)); w = r.random(n); b0, b1, b2 = (1 - s)[:, None], (s * (1 - w))[:, None], (s * w)[:, None]
    P = A[q] * b0 + B[q] * b1 + C[q] * b2; Z = uv[ix[q, 0]] * b0 + uv[ix[q, 1]] * b1 + uv[ix[q, 2]] * b2; K = cKDTree(P)
    # cada ponto da pintura nova
    pos = np.zeros((tam, tam, 3)); tem = np.zeros((tam, tam), bool); X = U * tam
    for f in T:
        a_, b_, c_ = X[f]; x0, y0 = np.floor(np.minimum(np.minimum(a_, b_), c_)).astype(int) - 1; x1, y1 = np.ceil(np.maximum(np.maximum(a_, b_), c_)).astype(int) + 1; x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, tam), min(y1, tam)
        if x1 <= x0 or y1 <= y0: continue
        gx, gy = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); d = (b_[0]-a_[0]) * (c_[1]-a_[1]) - (c_[0]-a_[0]) * (b_[1]-a_[1])
        if abs(d) < 1e-9: continue
        l1 = ((gx-a_[0]) * (c_[1]-a_[1]) - (c_[0]-a_[0]) * (gy-a_[1])) / d; l2 = ((b_[0]-a_[0]) * (gy-a_[1]) - (gx-a_[0]) * (b_[1]-a_[1])) / d; l0 = 1 - l1 - l2; ok = (l0 > -.06) & (l1 > -.06) & (l2 > -.06)
        if not ok.any(): continue
        pp = l0[..., None] * V[f[0]] + l1[..., None] * V[f[1]] + l2[..., None] * V[f[2]]; pos[y0:y1, x0:x1][ok] = pp[ok]; tem[y0:y1, x0:x1] |= ok
    _, z = K.query(pos[tem], k=1, workers=-1); sai = []
    for im in ims:
        if im is None: sai.append(None); continue
        o = np.zeros((tam, tam, 3)); o[tem] = amostra(im, Z[z]); M = tem.copy()
        for _ in range(6): # estica a borda para a costura não aparecer
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                S = np.roll(M, (dy, dx), (0, 1)) & ~M; o[S] = np.roll(o, (dy, dx), (0, 1))[S]; M |= S
        o[~M] = o[tem].mean(0); sai.append(np.clip(o, 0, 255).astype('u1'))
    _, perto = cKDTree(p).query(V); return V, N, U, T, sai, perto
