#!/usr/bin/env python3
"""Mochila de guerra (Meshy) -> mod/b_<nome>.bin + _c.jpg + _r.jpg. python3 guerra9.py <pasta dos glb> [nomes]
Encosta em z=0, meio das costas em y=0, a frente do desenho vira para trás do herói (+z). Marca o que se mexe: asa, pendurado e boca. Vermelho do _r = o que brilha."""
import sys, os, io, json, struct, colorsys, numpy as np
from PIL import Image, ImageFilter
from meshy9 import le, ac; from leve9 import leve
M = os.path.dirname(os.path.abspath(__file__)) + '/mod/b_'
# altura, fundura máxima, subida, faces, asa (começo em fração da meia largura, até que altura), pendurado (começo, de cima para baixo), boca, brilho (matiz de..até, saturação, claro)
C = {'guerreiro': (.86, .27, .03, 9000, None, .67, None, (35, 65, .6, .55)), 'paladino': (.98, .22, .05, 9000, None, .68, None, None), 'mago': (.92, .27, .02, 9000, None, .62, None, (190, 222, .55, .62)), 'necro': (.92, .26, .0, 9000, None, .68, None, (95, 150, .6, .5)),
     'druida': (.95, .32, .06, 10000, (.24, .72), .7, None, (90, 160, .55, .5)), 'cervo': (1.0, .3, .10, 9000, None, .74, None, None), 'elfo': (.98, .24, .06, 9000, None, .72, None, None), 'ladrao': (.74, .34, .0, 10000, None, .8, .36, (56, 80, .5, .5)), 'assassino': (.95, .24, .04, 9000, (.42, .62), .66, None, None), 'monge': (.92, .22, .0, 9000, None, .66, None, None),
     'demonio': (.72, .36, .03, 10000, (.42, .8), .9, None, (12, 55, .7, .65)), 'elfica': (.86, .16, .03, 9000, (.17, .9), .68, None, (170, 205, .45, .6)), 'dragao': (1.02, .32, .04, 10000, (.27, .7), .7, None, (10, 45, .75, .7)), 'anao': (.86, .33, .05, 10000, None, .82, None, (8, 50, .7, .55)), 'gelo': (.88, .33, .08, 10000, None, .74, None, (175, 200, .45, .75))}
# livros de magia: altura, faces, brilho (a pedra e as folhas não: só a pedra ganha a cor do bônus)
LV = {'l_mago': (.40, 9000, (185, 225, .5, .55)), 'l_druida': (.40, 9000, (85, 125, .45, .62)), 'l_necro': (.40, 9000, (95, 160, .45, .35))}
# portões dos chefes: altura 1, frente +z, folhas separadas no meio (x = 0)
PT = {'p_demonio': (1, 12000, (8, 50, .7, .6)), 'p_ossos': (1, 13000, (85, 160, .45, .45)), 'p_fera': (1, 12000, (28, 62, .72, .7))}
# elmos abertos do paladino (elmo9.js põe na cabeça): altura, faces, brilho
EL = {'e_alado': (1, 9000, None), 'e_crista': (1, 15000, None), 'e_cruzado': (1, 17000, None), 'e_anjo': (1, 9000, (190, 235, .55, .5))}
def faz(n, a):
    lv = LV.get(n) or PT.get(n) or EL.get(n); alt, fu, sobe, faces, asa, pend, boca, br = (lv[0], 1, 0, lv[1], None, 9, None, lv[2]) if lv else C[n]; j, d = le(a); pr = j['meshes'][0]['primitives'][0]; at = pr['attributes']; p = ac(j, d, at['POSITION']).astype(float); uv = ac(j, d, at['TEXCOORD_0']).astype(float); ix = ac(j, d, pr['indices']).reshape(-1, 3).astype(int)
    Mt = j['materials'][0]; pb = Mt['pbrMetallicRoughness']
    def img(t): v = j['bufferViews'][j['images'][j['textures'][t['index']]['source']]['bufferView']]; o = v.get('byteOffset', 0); return np.array(Image.open(io.BytesIO(d[o:o + v['byteLength']])).convert('RGB')).astype(float)
    mr = pb.get('metallicRoughnessTexture'); I = [img(pb['baseColorTexture']), img(mr) if mr else None]
    lo, hi = np.quantile(p, .001, 0), np.quantile(p, .999, 0); p -= [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]]; e = alt / (hi[1] - lo[1]); p *= e; f = min(1, fu / ((hi[2] - lo[2]) * e)); p[:, 2] = p[:, 2] - (hi[2] - lo[2]) * e / 2 if lv else np.maximum(p[:, 2] * f, -.01)
    q, nn, U, T, I, _ = leve(p, uv, ix, min(faces, len(ix)), I, 1024, 1600000); f = .5 - q[:, 1] / alt; s = lambda x: x * x * (3 - 2 * x); X = abs(q[:, 0]) / np.quantile(abs(q[:, 0]), .999); m = np.zeros((len(q), 4))
    if asa: m[:, 0] = np.clip((X - asa[0]) / (1 - asa[0]), 0, 1) * np.clip((asa[1] + .1 - f) / .1, 0, 1)
    m[:, 1] = 0 if lv else np.clip((f - pend) / (1 - pend), 0, 1) ** 1.4 * (1 - (m[:, 0] > 0) * (n != 'assassino'))
    if boca: m[:, 2] = s(np.clip((boca + .05 - f) / .07, 0, 1))
    c = Image.fromarray(I[0]); G = np.zeros((1024, 1024))
    if br: h = np.array(c.convert('HSV')).astype(float); H = h[..., 0] * 360 / 255; G = np.clip((h[..., 1] / 255 - br[2]) / .12 + .5, 0, 1) * np.clip((h[..., 2] / 255 - br[3]) / .12 + .5, 0, 1) * (H >= br[0]) * (H <= br[1])
    g = np.array(Image.fromarray((G * 255).astype('u1')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1))); r = I[1] if I[1] is not None else np.zeros((1024, 1024, 3)) + [0, 190, 0]; r = np.stack([g, r[..., 1], r[..., 2]], -1).astype('u1')
    c.save(M + n + '_c.jpg', quality=86); Image.fromarray(r).resize((512, 512), 1).save(M + n + '_r.jpg', quality=86, subsampling=0)
    cab = json.dumps({'nv': len(q), 'nt': len(T), 'sobe': sobe, 'alt': alt, 'bo': round(alt * (.5 - boca), 4) if boca else 0, 'xa': round(float(np.quantile(abs(q[:, 0]), .999)) * asa[0], 4) if asa else 0, 'yp': round(alt * (.5 - pend), 4), 'l': round(float(np.quantile(abs(q[:, 0]), .97)), 4)}, separators=(',', ':')).encode(); cab += b' ' * (-len(cab) % 4)
    ze = np.linalg.norm(nn, axis=1) < .5; nn[ze] = q[ze] / (np.linalg.norm(q[ze], axis=1, keepdims=True) + 1e-6); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9 # ponto sem direção de luz vira pixel preto
    print('sem luz', int(ze.sum()))
    with open(M + n + '.bin', 'wb') as o:
        o.write(struct.pack('<I', len(cab))); o.write(cab)
        for x in (np.round(q * 20000).astype('<i2'), np.round(nn * 127).astype('i1'), np.round(U * 65535).astype('<u2'), np.round(m * 255).astype('u1'), T.astype('<u2')): b = x.tobytes(); o.write(b + b'\0' * (-len(b) % 4))
    print(n, len(q), len(T), 'larg', np.ptp(q[:, 0]).round(2), 'fundo', q[:, 2].max().round(2), 'brilho', int((g > 128).sum()), flush=True)
if __name__ == '__main__':
    for n in sys.argv[2:] or [*C, *LV, *PT, *EL]: faz(n, f'{sys.argv[1]}/{n}.glb')
