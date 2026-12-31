"""Baixa a gola do cachecol do ladrão, para não furar o lenço quando ele vira a cabeça. Rodar UMA vez depois de refazer mod/h_ladrao.bin (a marca 'gola' evita repetir)."""
import json, struct, base64, numpy as np, os
f = os.path.dirname(os.path.abspath(__file__)) + '/mod/h_ladrao.bin'; b = open(f, 'rb').read(); c = struct.unpack('<I', b[:4])[0]; H = json.loads(b[4:4+c])
if H.get('gola'): raise SystemExit('já feito')
N = H['nv']; p = np.frombuffer(b, '<i2', N*3, 4+c).reshape(-1, 3).astype(float) / 12000; hc = np.array(H['p'][H['o'].index('C_Head')]); cab = np.unpackbits(np.frombuffer(base64.b64decode(H['cb']), 'u1'), bitorder='little')[:N].astype(bool)
q = p - hc; r = np.hypot(q[:, 0], q[:, 2]); Y0 = -.125; m = ~cab & (q[:, 1] > Y0) & (r < .27); k = np.clip((q[:, 1] - Y0) / .15, 0, 1.3); fr = np.clip(-q[:, 2] / np.maximum(r, 1e-4) * .75 + .55, .15, 1) # mais na frente, menos na nuca
print(int(m.sum()), 'pontos, gola ia até', q[m, 1].max().round(3)); q[m, 1] = Y0 + (q[m, 1] - Y0) * (1 - .72 * fr[m]); s = (1 - .10 * k * fr)[m]; q[m, 0] *= s; q[m, 2] *= s; print('agora', q[m, 1].max().round(3))
H['gola'] = 1; h = json.dumps(H, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); a = 4 + c + N*6; open(f, 'wb').write(struct.pack('<I', len(h)) + h + np.round((q + hc) * 12000).astype('<i2').tobytes() + b[a:])
