#!/usr/bin/env python3
"""Arma do Meshy -> mod/b_w_<nome>.bin + _c.jpg + _r.jpg (mesmo formato de guerra9.py). python3 armas9.py <pasta dos glb> [nomes]
Fica em pé: comprimento 1, cabo embaixo (y = 0), ponta em cima (y = 1); x = largura, z = fundura. Vermelho do _r = partes que brilham (pintadas de ciano: o jogo troca pela cor da arma)."""
import sys, os, io, json, struct, numpy as np
from PIL import Image, ImageFilter
from meshy9 import le, ac; from leve9 import leve
M = os.path.dirname(os.path.abspath(__file__)) + '/mod/b_w_'
FACES = {'escudo': 4500, 'martelo_dragao': 5200, 'cajado_caveira': 6000, 'cajado_natureza': 6000, 'cajado_dragao': 5600, 'arco_dragao': 5600, 'maca_fera': 4800, 'maca_santa': 4800, 'machado_duplo': 5200, 'besta': 4800}
def faz(n, a):
    j, d = le(a); pr = j['meshes'][0]['primitives'][0]; at = pr['attributes']; p = ac(j, d, at['POSITION']).astype(float); uv = ac(j, d, at['TEXCOORD_0']).astype(float); ix = ac(j, d, pr['indices']).reshape(-1, 3).astype(int); pb = j['materials'][0]['pbrMetallicRoughness']
    def img(t): v = j['bufferViews'][j['images'][j['textures'][t['index']]['source']]['bufferView']]; o = v.get('byteOffset', 0); return np.array(Image.open(io.BytesIO(d[o:o + v['byteLength']])).convert('RGB')).astype(float)
    mr = pb.get('metallicRoughnessTexture'); I = [img(pb['baseColorTexture']), img(mr) if mr else None]; lo, hi = p.min(0), p.max(0); e = 1 / (hi[1] - lo[1]); p = (p - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * e
    # cabo no meio: o eixo passa pelo centro da parte de baixo (menos nos arcos, na besta e no escudo)
    if not n.startswith('arco') and n not in ('escudo', 'besta'): f = (p[:, 1] > .08) & (p[:, 1] < .3); p[:, 0] -= (np.quantile(p[f, 0], .1) + np.quantile(p[f, 0], .9)) / 2; p[:, 2] -= (np.quantile(p[f, 2], .1) + np.quantile(p[f, 2], .9)) / 2
    q, nn, U, T, I, _ = leve(p, uv, ix, min(FACES.get(n, 4000), len(ix)), I, 1024, 1100000); c = Image.fromarray(I[0]); h = np.array(c.convert('HSV')).astype(float); H = h[..., 0] * 360 / 255; G = np.clip((h[..., 1] / 255 - .42) / .16 + .5, 0, 1) * np.clip((h[..., 2] / 255 - .45) / .16 + .5, 0, 1) * (H > 158) * (H < 208)
    g = np.array(Image.fromarray((G * 255).astype('u1')).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(1))); r = I[1] if I[1] is not None else np.zeros((1024, 1024, 3)) + [0, 120, 200]; r = np.stack([g, r[..., 1], r[..., 2]], -1).astype('u1'); c.resize((768, 768), 1).save(M + n + '_c.jpg', quality=86); Image.fromarray(r).resize((512, 512), 1).save(M + n + '_r.jpg', quality=86, subsampling=0)
    cab = json.dumps({'nv': len(q), 'nt': len(T), 'l': [round(float(v), 3) for v in np.r_[q.min(0), q.max(0)]]}, separators=(',', ':')).encode(); cab += b' ' * (-len(cab) % 4)
    with open(M + n + '.bin', 'wb') as o:
        o.write(struct.pack('<I', len(cab))); o.write(cab)
        for x in (np.round(q * 20000).astype('<i2'), np.round(nn * 127).astype('i1'), np.round(U * 65535).astype('<u2'), np.zeros((len(q), 4), 'u1'), T.astype('<u2')): b = x.tobytes(); o.write(b + b'\0' * (-len(b) % 4))
    print(n, len(q), len(T), 'caixa', q.min(0).round(2), q.max(0).round(2), 'brilho', round(float((g > 128).mean() * 100), 2), '%', flush=True)
if __name__ == '__main__':
    for n in sys.argv[2:] or sorted(f[:-4] for f in os.listdir(sys.argv[1]) if f.endswith('.glb')): faz(n, f'{sys.argv[1]}/{n}.glb')
