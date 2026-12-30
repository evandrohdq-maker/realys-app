#!/usr/bin/env python3
"""Modelo do Meshy -> estátua de pedra (só forma, sem pintura). python3 estatua.py <nome> <arquivo.glb> [faces] → mod/e_<nome>.bin (altura 1, frente +z)"""
import sys, struct, os, numpy as np, fast_simplification as fs
from meshy9 import le, ac
n, a, f = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 5000
j, d = le(a); pr = j['meshes'][0]['primitives'][0]; p = ac(j, d, pr['attributes']['POSITION']); ix = ac(j, d, pr['indices']).reshape(-1, 3)
u, v = np.unique(np.round(p, 5), axis=0, return_inverse=True); t = v.ravel()[ix]; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
p, t = fs.simplify(u.astype('f4'), t.astype('i4'), target_count=f)
p = p - [(p[:, 0].min() + p[:, 0].max()) / 2, p[:, 1].min(), (p[:, 2].min() + p[:, 2].max()) / 2]; p /= p[:, 1].max()
with open(os.path.dirname(os.path.abspath(__file__)) + f'/mod/e_{n}.bin', 'wb') as o: o.write(struct.pack('<II', len(p), len(t))); o.write(np.round(p * 20000).astype('<i2').tobytes()); o.write(b'\0' * (-(len(p) * 6) % 4)); o.write(t.astype('<u2').tobytes())
print(n, len(p), len(t))
