#!/usr/bin/env python3
"""Marca de cabeça só para o Paladino (cp; as outras profissões seguem com a cb): tira do corpo dele o elmo antigo inteiro e, das cabeças das raças, retalhos soltos da roupa delas.
Rodar DEPOIS de meshy9.py e ANTES de gente/lista.mjs. Pode rodar de novo sem estragar."""
import json, struct, base64, os, numpy as np
from PIL import Image
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
M = os.path.dirname(os.path.abspath(__file__)) + '/mod/h_'
def abre(n):
    b = open(M + n + '.bin', 'rb').read(); nc = struct.unpack('<I', b[:4])[0]; H = json.loads(b[4:4+nc]); i = 4 + nc; N = H['nv']; o = []
    for t, k in (('<i2', 3), ('i1', 3), ('<u2', 2), ('u1', 4), ('u1', 4)): a = np.frombuffer(b, t, N*k, i).reshape(-1, k); o.append(a); i += a.nbytes; i += -a.nbytes % 4
    ix = np.frombuffer(b, '<u2', H['nt']*3, i).reshape(-1, 3).astype(int); u = o[2] / 65535; im = np.array(Image.open(M + n + '_c.jpg').convert('RGB')).astype(float); s = im.shape[0] - 1
    return H, b[4+nc:], o[0] / 12000, o[3], o[4] / 255, ix, im[(u[:, 1]*s).astype(int), (u[:, 0]*s).astype(int)]
def grava(n, H, resto, e):
    H['cp'] = base64.b64encode(np.packbits(e, bitorder='little').tobytes()).decode(); c = json.dumps(H, separators=(',', ':')).encode(); c += b' ' * (-len(c) % 4)
    open(M + n + '.bin', 'wb').write(struct.pack('<I', len(c)) + c + resto)
# o que é roupa (e não cabelo, pele ou barba) abaixo do queixo; y a partir do osso da cabeça
ROUPA = {'humano': lambda y, r, g, b: (y < -.02) & (b > r * .95), 'anao': lambda y, r, g, b: (y < -.05) & ((g < b * 1.3) & (r > g * 2.2) | (r < 45)), 'orc': lambda y, r, g, b: (y < -.03) & ((r + g + b) / 3 > 46), 'elfo': lambda y, r, g, b: (y < .02) & (g > r * 1.12) | (y < -.06) & (r < 135),
 'sombrio': lambda y, r, g, b: (y < -.02) & ((r + g + b) / 3 < 150), 'mestico': lambda y, r, g, b: (y < -.04) & (r < b * 1.35), 'pequenino': lambda y, r, g, b: (y < 0) & ((g > r * .95) | (b > r * .95))}
for n in ['paladino', *ROUPA]:
    H, resto, p, si, sw, ix, c = abre(n); ic = H['o'].index('C_Head'); hb = np.array(H['p'][ic])
    if n == 'paladino': e = ((sw * (si == ic)).sum(1) > .5) | (p[:, 1] > 1.612) & (abs(p[:, 0]) < .1) & (p[:, 2] < .03)
    else:
        z = np.frombuffer(base64.b64decode(H['cb']), 'u1'); a = np.arange(len(p)); e = (z[a >> 3] >> (a & 7) & 1) > 0; y = p[:, 1] - hb[1]; e &= ~ROUPA[n](y, *c.T)
        _, w = np.unique(np.round(p, 4), axis=0, return_inverse=True); w = w.ravel(); t = ix[e[ix].all(1)]; k = w.max() + 1; f = w[t]; nn, l = connected_components(coo_matrix((np.ones(len(f)*2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (k, k)), directed=False)
        q = np.bincount(l[f[:, 0]], minlength=nn); my = np.full(nn, -9.); np.maximum.at(my, l[w], y); e &= (q[l[w]] >= 45) | (y > .06) & (abs(p[:, 0] - hb[0]) < .14) # pedaço solto e pequeno sai
    print(n, int(e.sum())); grava(n, H, resto, e)
