#!/usr/bin/env python3
"""Corpo do Meshy (com esqueleto mixamo) -> corpo nos ossos do jogo.
python3 meshy9.py <nome> <com_ossos.glb> [pintado.glb] [faces]
Sai mod/h_<nome>.bin (malha, já na pose de braços abertos do jogo, com os ossos no lugar) e mod/h_<nome>_{c,r,n}.jpg."""
import json, struct, sys, io, os
import numpy as np
from PIL import Image
AQ = os.path.dirname(os.path.abspath(__file__))
def le(p):
    b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20+n]), b[28+n:]
CT = {5121: ('B', 1), 5123: ('<u2', 2), 5125: ('<u4', 4), 5126: ('<f4', 4), 5120: ('b', 1), 5122: ('<i2', 2)}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def ac(j, d, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t, s = CT[a['componentType']]; c = NC[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', 0) or s * c
    r = np.frombuffer(d, 'u1', count=st * (a['count'] - 1) + s * c, offset=o)
    r = np.lib.stride_tricks.as_strided(r, (a['count'], s * c), (st, 1)).copy()
    return r.view(t).reshape(a['count'], c).astype('f8' if t == '<f4' else 'i8')
MIX = {'Hips': 'C_Hips', 'Spine': 'C_Spine', 'Spine1': 'C_Chest', 'Spine2': 'C_UpperChest', 'Neck': 'C_Neck', 'Head': 'C_Head'}
for a, b in (('Left', 'L_'), ('Right', 'R_')):
    MIX.update({a+'Arm': b+'UpperArm', a+'ForeArm': b+'LowerArm', a+'Hand': b+'Hand', a+'UpLeg': b+'UpperLeg', a+'Leg': b+'LowerLeg', a+'Foot': b+'Foot', a+'ToeBase': b+'ToeBase', a+'Shoulder': b+'Shoulder'})
    for d, e in (('Index', 'Index'), ('Middle', 'Middle'), ('Ring', 'Ring'), ('Pinky', 'Little'), ('Thumb', 'Thumb')):
        for k in '123': MIX[f'{a}Hand{d}{k}'] = f'{b}{e}{k}'
def base():
    j, _ = le(AQ + '/mod/corpo.glb'); N = j['nodes']; par = {c: i for i, x in enumerate(N) for c in x.get('children', [])}
    w = lambda i: np.array(N[i].get('translation', [0, 0, 0]), float) + (w(par[i]) if i in par else 0)
    P = {}; pai = {}
    for i, x in enumerate(N):
        if x.get('name', '').startswith('J_Bip_'):
            n = x['name'][6:]; P[n] = w(i); q = N[par[i]].get('name', ''); pai[n] = q[6:] if q.startswith('J_Bip_') else None
    return P, pai
def gira(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b
    if np.linalg.norm(v) < 1e-7: return np.eye(3)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
# cabeça que sai (ou entra) na troca de raça: cabelo e barba soltos no peito vão junto. (altura do osso da cabeça quando o Meshy errou, regra por cor e lugar)
def _lum(c): return c.mean(1)
CAB = {
 'anao': (1.62, lambda q, c: (abs(q[:, 0]) < .19) & (q[:, 1] > 1.17) & (c[:, 0] > 1.7 * c[:, 2] + 8) & (c[:, 0] > 48) | (abs(q[:, 0]) < .15) & (q[:, 1] > 1.6)),
 'sombrio': (1.64, lambda q, c: (abs(q[:, 0]) < .14) & (q[:, 1] > 1.25) & (_lum(c) > 105) & (c[:, 0] < c[:, 2] + 28) | (abs(q[:, 0]) < .17) & (q[:, 1] > 1.6)),
 'orc': (None, lambda q, c: (abs(q[:, 0]) < .14) & (q[:, 1] > 1.36) & (_lum(c) < 42) | (abs(q[:, 0]) < .12) & (q[:, 1] > 1.58)),
 'mestico': (None, lambda q, c: (abs(q[:, 0] - .1) < .19) & (q[:, 1] > 1.49) & (c[:, 0] > 1.5 * c[:, 2]) & (c[:, 0] > 50)),
 'elfo': (None, lambda q, c: (abs(q[:, 0]) < .12) & (q[:, 1] > 1.36) & (_lum(c) > 125)),
 'humano': (None, lambda q, c: (abs(q[:, 0]) < .08) & (q[:, 1] > 1.59)), 'pequenino': (None, lambda q, c: (abs(q[:, 0]) < .09) & (q[:, 1] > 1.58) & (c[:, 0] > 90)),
 'mago': (None, lambda q, c: (abs(q[:, 0]) < .12) & (q[:, 1] > 1.38) & (_lum(c) > 95) & (q[:, 2] < .02) | (abs(q[:, 0]) < .17) & (q[:, 1] > 1.655)),
 'necro': (None, lambda q, c: (abs(q[:, 0]) < .11) & (q[:, 1] > 1.5) & (_lum(c) < 34) | (abs(q[:, 0]) < .08) & (q[:, 1] > 1.6)),
 'arqueiro': (None, lambda q, c: (abs(q[:, 0]) < .12) & (q[:, 1] > 1.42) & (c[:, 0] > c[:, 2] + 26) & (c[:, 0] > 70)),
 'druida': (None, lambda q, c: (abs(q[:, 0]) < .15) & (q[:, 1] > 1.64)), 'ladrao': (None, lambda q, c: (abs(q[:, 0]) < .08) & (q[:, 1] > 1.6) & (c[:, 0] > 90)) }
def corpo(nome, rig, tex=None, faces=0, tam=1024):
    j, d = le(rig); N = j['nodes']; par = {c: i for i, x in enumerate(N) for c in x.get('children', [])}
    pr = [p for m in j['meshes'] for p in m['primitives']][0]; A = pr['attributes']
    p, no, uv = ac(j, d, A['POSITION']), ac(j, d, A['NORMAL']), ac(j, d, A['TEXCOORD_0']); J, W = ac(j, d, A['JOINTS_0']), ac(j, d, A['WEIGHTS_0']); ix = ac(j, d, pr['indices']).reshape(-1, 3)
    if j['accessors'][A['WEIGHTS_0']]['componentType'] == 5121: W = W / 255.
    if tex: # a pintura nova vem com outro corte da pele: usa a malha dela e copia os ossos do ponto mais próximo
        from scipy.spatial import cKDTree; jt, dt = le(tex); pt = jt['meshes'][0]['primitives'][0]; At = pt['attributes']; p2 = ac(jt, dt, At['POSITION']); lo, hi = p.min(0), p.max(0); l2, h2 = p2.min(0), p2.max(0); p2 = (p2 - l2) / (h2 - l2) * (hi - lo) + lo
        _, z = cKDTree(p).query(p2); J, W = J[z], W[z]; p, no, uv, ix = p2, ac(jt, dt, At['NORMAL']), ac(jt, dt, At['TEXCOORD_0']), ac(jt, dt, pt['indices']).reshape(-1, 3)
    sk = j['skins'][0]; ib = ac(j, d, sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); jp = np.linalg.inv(ib)[:, :3, 3]
    vira = np.array([-1, 1, -1.]); p, no, jp = p * vira, no * vira, jp * vira
    if '-frente' in sys.argv: pass
    P, pai = base(); dono = []; extra = []
    for i in sk['joints']:
        k = i; e = False
        while True:
            m = N[k].get('name', '').split(':')[-1].replace('mixamorig', '')
            if m in MIX: break
            e = True; k = par[k]
        dono.append(MIX[m]); extra.append(e)
    src = {}
    for q, (i, n) in enumerate(zip(sk['joints'], dono)):
        if not extra[q]: src[n] = jp[q]
    nm = [n for n in P if n in src]
    esc = (P['C_Neck'][1] - .02) / src['C_Neck'][1] if 'C_Neck' in src else 1
    p *= esc; src = {k: v * esc for k, v in src.items()}; chao = p[:, 1].min(); p[:, 1] -= chao
    for k in src: src[k] = src[k] - [0, chao, 0]
    # giro de cada osso: aponta para onde o osso do jogo aponta em repouso
    fil = {'UpperArm': 'LowerArm', 'LowerArm': 'Hand', 'Hand': 'Middle1', 'UpperLeg': 'LowerLeg', 'LowerLeg': 'Foot'}
    for f in ('Index', 'Middle', 'Ring', 'Little', 'Thumb'): fil[f+'1'] = f+'2'; fil[f+'2'] = f+'3'
    R = {}
    ordem = sorted(nm, key=lambda n: 0 if pai[n] is None else len([1 for _ in iter(lambda s=[n]: s.__setitem__(0, pai[s[0]]) or s[0], None)]))
    for n in ordem:
        l, o = (n[:2], n[2:]); q = fil.get(o); pn = pai[n]
        while pn and pn not in R: pn = pai[pn]
        if q and l + q in src and l != 'C_': R[n] = gira(src[l+q] - src[n], P[l+q] - P[n])
        elif re_dedo(o): R[n] = R.get(pn, np.eye(3))
        else: R[n] = np.eye(3)
    NP = {}
    for n in ordem:
        pn = pai[n]
        while pn and pn not in NP: pn = pai[pn]
        NP[n] = src[n].copy() if pn is None else NP[pn] + R[pn] @ (src[n] - src[pn])
    # saia e casaco: a parte de baixo acompanha as pernas em vez de ficar dura no quadril
    ib9 = {n: i for i, n in enumerate(nm)}; n = len(p); w = np.zeros((n, len(nm)))
    ex = np.array(extra); hip = np.array([x == 'C_Hips' for x in dono]); solto = np.zeros(n)
    for k in range(4):
        for q in range(len(dono)):
            m = J[:, k] == q
            if m.any(): w[m, ib9[dono[q]]] += W[m, k]
            if ex[q] and hip[q]: solto[m] += W[m, k]
    hy = src['L_UpperLeg'][1]; jo = src['L_LowerLeg'][1]; h = np.clip((hy + .02 - p[:, 1]) / (hy - jo), 0, 2); peso = w[:, ib9['C_Hips']] * np.clip(h / .55, 0, 1) ** 1.3 * .82
    lado = np.clip((p[:, 0] + .1) / .2, 0, 1); lado = lado * lado * (3 - 2 * lado); tr = np.clip((p[:, 2] - .1) / .12, 0, 1); peso *= 1 - .45 * tr
    fundo = np.clip((h - .95) / .8, 0, 1) * .55
    w[:, ib9['C_Hips']] -= peso
    for s, f in (('L_', 1 - lado), ('R_', lado)):
        w[:, ib9[s+'UpperLeg']] += peso * f * (1 - fundo); w[:, ib9[s+'LowerLeg']] += peso * f * fundo
    ch = CAB.get(nome, (None,))[0]
    if ch: # osso da cabeça no lugar certo e o peso da cabeça refeito pela altura
        src['C_Head'] = src['C_Neck'] + [0, ch - NP['C_Neck'][1], 0]; NP['C_Head'] = NP['C_Neck'] + [0, ch - NP['C_Neck'][1], 0]; R['C_Head'] = np.eye(3)
        f = np.clip((p[:, 1] - src['C_Head'][1] + .02) / .05, 0, 1) * (abs(p[:, 0] - src['C_Head'][0]) < .18); w *= (1 - f)[:, None]; w[:, ib9['C_Head']] += f
    si = np.argsort(-w, 1)[:, :4]; sw = np.take_along_axis(w, si, 1); sw /= sw.sum(1, keepdims=True)
    q = np.zeros_like(p); nn = np.zeros_like(no)
    for k in range(4):
        for b, nmx in enumerate(nm):
            m = si[:, k] == b
            if m.any(): f = sw[m, k:k+1]; q[m] += f * ((p[m] - src[nmx]) @ R[nmx].T + NP[nmx]); nn[m] += f * (no[m] @ R[nmx].T)
    nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9
    if faces and len(ix) > faces: q, nn, uv, si, sw, ix = simples(q, nn, uv, si, sw, ix, faces)
    # imagens
    jt, dt = le(tex) if tex else (j, d); M = jt['materials'][0]; pb = M['pbrMetallicRoughness']
    def img(t):
        v = jt['bufferViews'][jt['images'][jt['textures'][t['index']]['source']]['bufferView']]; o = v.get('byteOffset', 0); return Image.open(io.BytesIO(dt[o:o+v['byteLength']])).convert('RGB')
    sai = AQ + '/mod/h_' + nome
    img(pb['baseColorTexture']).resize((tam, tam), 1).save(sai + '_c.jpg', quality=86)
    if 'metallicRoughnessTexture' in pb: img(pb['metallicRoughnessTexture']).resize((tam // 2, tam // 2), 1).save(sai + '_r.jpg', quality=80)
    if 'normalTexture' in M: img(M['normalTexture']).resize((tam // 2, tam // 2), 1).save(sai + '_n.jpg', quality=84)
    cb = {}
    if nome in CAB:
        import base64; im = np.array(img(pb['baseColorTexture']).resize((1024, 1024), 1)).astype(float); c = im[np.clip(uv[:, 1] % 1.0001 * 1023, 0, 1023).astype(int), np.clip(uv[:, 0] % 1.0001 * 1023, 0, 1023).astype(int)]
        m = CAB[nome][1](q, c) | (((si == nm.index('C_Head')) * sw).sum(1) > .5); cb = {'cb': base64.b64encode(np.packbits(m, bitorder='little').tobytes()).decode()}; print('  cabeça', int(m.sum()))
    cab = json.dumps({'nv': len(q), 'nt': len(ix), 'o': nm, 'p': [[round(float(x), 5) for x in NP[k]] for k in nm], 'alt': round(float(q[:, 1].max()), 4), **cb}, separators=(',', ':')).encode(); cab += b' ' * (-len(cab) % 4)
    with open(sai + '.bin', 'wb') as f:
        f.write(struct.pack('<I', len(cab))); f.write(cab)
        for x in (np.round(np.clip(q, -2.7, 2.7) * 12000).astype('<i2'), np.round(nn * 127).astype('i1'), np.round((uv % 1.0000001) * 65535).astype('<u2'), si.astype('u1'), np.round(sw * 255).astype('u1'), ix.astype('<u2')): b = x.tobytes(); f.write(b + b'\0' * (-len(b) % 4))
    print(nome, 'pontos', len(q), 'faces', len(ix), 'alto', round(float(q[:, 1].max()), 2), 'quadril', round(float(NP['C_Hips'][1]), 3), 'esc', round(float(esc), 3))
def re_dedo(o): return any(o.startswith(x) for x in ('Index', 'Middle', 'Ring', 'Little', 'Thumb', 'Hand'))
def simples(q, nn, uv, si, sw, ix, faces):
    import fast_simplification as fs; from scipy.spatial import cKDTree
    # junta os pontos repetidos nas costuras, simplifica e devolve a costura pela face original mais próxima
    P = np.round(q, 5); u, inv = np.unique(P, axis=0, return_inverse=True); inv = inv.ravel(); f = inv[ix]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    v, t = fs.simplify(u.astype('f4'), f.astype('i4'), target_count=int(faces)); cen = q[ix].mean(1); K = cKDTree(cen); c2 = v[t].mean(1); _, near = K.query(c2, k=6)
    nf = np.cross(q[ix][:, 1] - q[ix][:, 0], q[ix][:, 2] - q[ix][:, 0]); nf /= np.linalg.norm(nf, axis=1, keepdims=True) + 1e-12; n2 = np.cross(v[t][:, 1] - v[t][:, 0], v[t][:, 2] - v[t][:, 0]); n2 /= np.linalg.norm(n2, axis=1, keepdims=True) + 1e-12
    sc = np.einsum('ikj,ij->ik', nf[near], n2); face = near[np.arange(len(t)), sc.argmax(1)]
    T3 = ix[face]; A, B, C = q[T3[:, 0]], q[T3[:, 1]], q[T3[:, 2]]; U = []; I = []
    for k in range(3):
        x = v[t[:, k]]; e0, e1, e2 = B - A, C - A, x - A; d00 = (e0*e0).sum(1); d01 = (e0*e1).sum(1); d11 = (e1*e1).sum(1); d20 = (e2*e0).sum(1); d21 = (e2*e1).sum(1); dn = d00*d11 - d01*d01 + 1e-15
        b = (d11*d20 - d01*d21) / dn; c = (d00*d21 - d01*d20) / dn; bc = np.clip(np.stack([1-b-c, b, c], 1), -.6, 1.6); U.append((uv[T3] * bc[:, :, None]).sum(1)); I.append(t[:, k])
    U = np.concatenate(U); I = np.concatenate(I); ch = np.concatenate([I[:, None], np.round(U * 700).astype(int)], 1); _, a, b = np.unique(ch, axis=0, return_index=True, return_inverse=True); b = b.ravel(); m = len(t); T = np.stack([b[:m], b[m:2*m], b[2*m:]], 1)
    vv = v[I[a]]; _, z = cKDTree(q).query(vv); return vv, nn[z], np.clip(U[a], 0, 1), si[z], sw[z], T
if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('-')]; corpo(a[0], a[1], a[2] if len(a) > 2 and a[2].endswith('.glb') else None, int(a[-1]) if a[-1].isdigit() else 0)
