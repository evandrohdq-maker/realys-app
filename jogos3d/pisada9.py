#!/usr/bin/env python3
"""A pegada de cada prédio no chão, tirada do próprio desenho (Evandro, 31/12/2026, 05h45: "atravessei a parede do castelo"). mod/b_c_*.bin -> src/pisada9.js
Olha o que existe entre 35 cm e 1,9 m de altura, fecha o miolo e cobre com círculos. Valores com altura 1."""
import struct, json, numpy as np, re, glob, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
s = open('src/predios9.js').read(); alt = {k: float(v) for k, v in re.findall(r"\['(c_\w+)', ([\d.]+)\]", s)}; alt['c_castelo'] = 34; alt.update({f'c_{k}{n}': float(v) for k, q in json.load(open('src/encaixe9.json')).items() for n, v in q['alts'].items()}); out = {}
for n, A in alt.items():
    b = open(f'mod/b_{n}.bin', 'rb').read(); L = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + L]); o = 4 + L; P = np.frombuffer(b, '<i2', h['nv'] * 3, o).reshape(-1, 3) / 20000 * A; o += h['nv'] * 6; o += -o % 4 if False else (-(h['nv'] * 6) % 4)
    k = h['nv'] * 3; o += k + (-k % 4); k = h['nv'] * 4; o += k + (-k % 4); o += h['nv'] * 4; T = np.frombuffer(b, '<u2', h['nt'] * 3, o).reshape(-1, 3).astype(int)
    c = .5 if A > 20 else .22; H = 1.02 * max(np.abs(P[:, 0]).max(), np.abs(P[:, 2]).max()) + 2 * c; N = int(2 * H / c) + 1; G = np.zeros((N, N), bool); rng = np.random.default_rng(1)
    V = P[T]; ar = np.linalg.norm(np.cross(V[:, 1] - V[:, 0], V[:, 2] - V[:, 0]), axis=1) / 2
    for v, a in zip(V, ar):
        if v[:, 1].max() < .35 or v[:, 1].min() > 1.9: continue
        m = int(a / (c * c) * 6) + 6; r = rng.random((m, 2)); f = r.sum(1) > 1; r[f] = 1 - r[f]; q = v[0] + r[:, :1] * (v[1] - v[0]) + r[:, 1:] * (v[2] - v[0]); q = q[(q[:, 1] > .35) & (q[:, 1] < 1.9)]; i = ((q[:, 0] + H) / c).astype(int); j = ((q[:, 2] + H) / c).astype(int); G[j, i] = True
    # fecha frestas menores que uma pessoa e enche o miolo
    from scipy import ndimage as nd
    e = max(1, round(.45 / c)); D = nd.binary_closing(np.pad(G, e + 1), nd.generate_binary_structure(2, 1), iterations=e)[e + 1:-e - 1, e + 1:-e - 1]; D = nd.binary_fill_holes(D); lb, q = nd.label(D); tm = nd.sum(D, lb, range(1, q + 1)); D = np.isin(lb, 1 + np.flatnonzero(np.array(tm) * c * c > .25))
    E = nd.distance_transform_edt(np.pad(D, 1))[1:-1, 1:-1] * c; falta = D.copy(); yy, xx = np.mgrid[:N, :N]; l = []
    while falta.any() and len(l) < 90:
        # círculo que cobre mais do que falta, sem passar da parede
        F = np.where(D, E, 0); cand = np.argsort(-F * (falta + .35), axis=None)[:400:8]; best = None
        for q in cand:
            j, i = divmod(int(q), N); r = max(c * .8, E[j, i]); n2 = (falta & ((xx - i) ** 2 + (yy - j) ** 2 <= (r / c + .35) ** 2)).sum()
            if best is None or n2 > best[0]: best = (n2, j, i, r)
        if best[0] < 1: j, i = np.argwhere(falta)[0]; best = (1, j, i, max(c * .8, E[j, i]))
        _, j, i, r = best; falta &= (xx - i) ** 2 + (yy - j) ** 2 > (r / c + .35) ** 2; l.append([round(((i + .5) * c - H) / A, 4), round(((j + .5) * c - H) / A, 4), round((r + c * .1) / A, 4)])
    out[n] = l; ii = np.argwhere(D); print(n, A, 'circulos', len(l), 'falta', int(falta.sum()), 'de', int(D.sum()), 'x', ((ii[:, 1].min() * c - H).round(1), (ii[:, 1].max() * c - H).round(1)), 'z', ((ii[:, 0].min() * c - H).round(1), (ii[:, 0].max() * c - H).round(1)))
open('src/pisada9.js', 'w').write('// GERADO por pisada9.py: onde cada prédio encosta no chão, em círculos [x, z, raio], com altura 1\nexport const PISADA9 = ' + json.dumps(out, separators=(',', ':')) + ';\n')
