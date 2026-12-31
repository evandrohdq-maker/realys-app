#!/usr/bin/env python3
"""Prédio do Meshy (castelo, portão, casa, loja) -> mod/b_c_<nome>.bin + _c.jpg + _r.jpg, no mesmo formato de guerra9.py. python3 predio9.py nome arquivo.glb [faces] [pintura]
Altura 1, chão em y = 0, frente para +z. Vermelho do _r = janelas acesas."""
import sys, os, io, json, struct, numpy as np
from PIL import Image, ImageFilter
from meshy9 import le, ac; from leve9 import leve
n, a = sys.argv[1:3]; faces = int(sys.argv[3]) if len(sys.argv) > 3 else 5000; tam = int(sys.argv[4]) if len(sys.argv) > 4 else 1024
M = os.path.dirname(os.path.abspath(__file__)) + '/mod/b_c_' + n
j, d = le(a); pr = j['meshes'][0]['primitives'][0]; at = pr['attributes']; p = ac(j, d, at['POSITION']).astype(float); uv = ac(j, d, at['TEXCOORD_0']).astype(float); ix = ac(j, d, pr['indices']).reshape(-1, 3).astype(int); pb = j['materials'][0]['pbrMetallicRoughness']
def img(t): v = j['bufferViews'][j['images'][j['textures'][t['index']]['source']]['bufferView']]; o = v.get('byteOffset', 0); return np.array(Image.open(io.BytesIO(d[o:o + v['byteLength']])).convert('RGB').resize((2048, 2048), 1)).astype(float)
mr = pb.get('metallicRoughnessTexture'); I = [img(pb['baseColorTexture']), img(mr) if mr else None]
lo, hi = p.min(0), p.max(0); p -= [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]; p /= hi[1] - lo[1]
if len(sys.argv) > 5: fx, fz, dx, dz, dy = ([float(q) for q in sys.argv[5].split(',')] + [0])[:5]; p = p * [fx, 1, fz] + [dx, dy, dz]  # encaixa a casca na casa de dentro (largura, fundo, lado, frente)
q, nn, U, T, I, _ = leve(p, uv, ix, min(faces, len(ix)), I, tam, 1800000)
c = Image.fromarray(I[0]); h = np.array(c.convert('HSV')).astype(float); H = h[..., 0] * 360 / 255; G = np.clip((h[..., 1] / 255 - .62) / .1 + .5, 0, 1) * np.clip((h[..., 2] / 255 - .72) / .1 + .5, 0, 1) * (H >= 40) * (H <= 66)
g = np.array(Image.fromarray((G * 255).astype('u1')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1))); r = I[1] if I[1] is not None else np.zeros((tam, tam, 3)) + [0, 200, 0]; r = np.stack([g, r[..., 1], r[..., 2]], -1).astype('u1')
c.save(M + '_c.jpg', quality=84); Image.fromarray(r).resize((512, 512), 1).save(M + '_r.jpg', quality=82, subsampling=0)
cab = json.dumps({'nv': len(q), 'nt': len(T), 'l': round(float(np.ptp(q[:, 0])), 4), 'f': round(float(np.ptp(q[:, 2])), 4)}, separators=(',', ':')).encode(); cab += b' ' * (-len(cab) % 4)
with open(M + '.bin', 'wb') as o:
    o.write(struct.pack('<I', len(cab))); o.write(cab)
    for x in (np.round(q * 20000).astype('<i2'), np.round(nn * 127).astype('i1'), np.round(U * 65535).astype('<u2'), np.zeros((len(q), 4), 'u1'), T.astype('<u2')): b = x.tobytes(); o.write(b + b'\0' * (-len(b) % 4))
print(n, len(q), len(T), 'larg', np.ptp(q[:, 0]).round(2), 'fundo', np.ptp(q[:, 2]).round(2), 'aceso', int((g > 128).sum()), 'media', np.array(c).mean().round())
