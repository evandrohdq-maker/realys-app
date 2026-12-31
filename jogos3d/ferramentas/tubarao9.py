#!/usr/bin/env python3
"""Tubarão do Meshy: tira as pernas que vieram a mais, endireita o rabo e alonga o corpo. Mexe em mod/b_c_tubarao.bin (rodar depois de predio9.py)."""
import struct, json, os, numpy as np
f = os.path.dirname(os.path.abspath(__file__)) + '/../mod/b_c_tubarao.bin'; b = open(f, 'rb').read(); c = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + c]); N, M = h['nv'], h['nt']; i = 4 + c
def pega(t, n):
    global i; a = np.frombuffer(b, t, n, i); i += a.nbytes + (-a.nbytes % 4); return a
p = pega('<i2', N * 3).reshape(-1, 3) / 20000; n = pega('i1', N * 3).reshape(-1, 3); u = pega('<u2', N * 2).reshape(-1, 2); w = pega('u1', N * 4).reshape(-1, 4); t = pega('<u2', M * 3).reshape(-1, 3)
z = p[:, 2]; e = np.linspace(-.65, .65, 27); ce = np.array([np.nan if (q := (abs(z - a) < .05) & (p[:, 1] > .42) & (p[:, 1] < .72)).sum() < 4 else (p[q, 0].min() + p[q, 0].max()) / 2 for a in e]); ok = ~np.isnan(ce); ce = np.interp(e, e[ok], ce[ok]); ce = np.convolve(np.pad(ce, 2, 'edge'), np.ones(5) / 5, 'valid')
m = p[t].mean(1); fora = (m[:, 1] < .275) & (m[:, 2] < .115) & (m[:, 2] > -.12); t = t[~fora]; print('tirou', fora.sum(), 'centro', ce.round(2))
p = p.copy(); p[:, 0] -= np.interp(z, e, ce); p[:, 1] -= .5; p[:, 2] *= 1.45; k = max(abs(p).max(), 1) / 1.6; p /= max(k, 1e-6) if k > 1 else 1
us = np.unique(t); mp = np.zeros(N, int); mp[us] = np.arange(len(us)); p, n, u, w, t = p[us], n[us], u[us], w[us], mp[t]
cab = json.dumps({'nv': len(p), 'nt': len(t), 'l': round(float(np.ptp(p[:, 0])), 4), 'f': round(float(np.ptp(p[:, 2])), 4)}, separators=(',', ':')).encode(); cab += b' ' * (-len(cab) % 4)
with open(f, 'wb') as o:
    o.write(struct.pack('<I', len(cab))); o.write(cab)
    for x in (np.round(p * 20000).astype('<i2'), n, u, w, t.astype('<u2')): q = x.tobytes(); o.write(q + b'\0' * (-len(q) % 4))
print(p.min(0).round(2), p.max(0).round(2))
