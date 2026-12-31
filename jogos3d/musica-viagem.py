#!/usr/bin/env python3
"""Música eletrônica melódica do Realyz Lendas (composição própria, 31/12/2026). python3 musica-viagem.py saida.wav
Batida funda, baixo que respira, dedilhado com eco, coro de vento e melodia que cresce. Tudo feito por conta, sem gravação de ninguém."""
# faixas: python3 musica-viagem.py saida.wav [viagem|estrada|porao|amanhecer|brasa|montanha]
# vozes (Evandro, 31/12/2026, 04h34): coro e solo sem palavras, com o banco de sons livre FluidR3 (licença MIT, Frank Wen): apt-get install fluidsynth fluid-soundfont-gm; pip install mido
import sys, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
FAIXA = sys.argv[2] if len(sys.argv) > 2 else 'viagem'
D0 = [0, 2, 4, 1, 3, 2, 4, 3, 0, 3, 2, 4, 1, 4, 3, 2]
# cada faixa: batidas por minuto, semente, acordes, melodia, resposta, desenho do dedilhado, baixo (rola, contra, galope), brilho, deslocamento das seções
FX = {
 'viagem': dict(bpm=121, sem=9, ac=[(45, [57, 60, 64, 67, 71]), (41, [57, 60, 64, 65, 72]), (48, [55, 60, 64, 67, 74]), (43, [55, 59, 62, 69, 74])], fr=None, d=D0, bx='rola', br=1., sec=0, ld=0),
 'estrada': dict(bpm=117, sem=21, ac=[(38, [57, 62, 65, 69, 72]), (46, [58, 62, 65, 69, 74]), (41, [57, 60, 65, 69, 72]), (48, [55, 60, 64, 67, 74])], fr=[(0, 4, 77), (4, 4, 76), (8, 8, 74), (16, 6, 74), (22, 2, 72), (24, 8, 70), (32, 6, 69), (38, 2, 72), (40, 8, 77), (48, 8, 76), (56, 6, 72)], fr2=[(0, 6, 81), (6, 2, 79), (8, 8, 77), (16, 6, 82), (22, 2, 81), (24, 8, 77), (32, 4, 79), (36, 4, 81), (40, 8, 84), (48, 6, 79), (54, 8, 76)], d=[0, 3, 1, 4, 2, 4, 1, 3, 0, 4, 2, 3, 1, 3, 4, 2], bx='contra', br=.8, sec=1, ld=1),
 'porao': dict(bpm=123, sem=33, ac=[(40, [55, 59, 64, 66, 71]), (48, [55, 60, 64, 67, 71]), (45, [57, 60, 64, 67, 72]), (47, [54, 59, 62, 66, 74])], fr=[(0, 3, 71), (3, 3, 74), (6, 6, 76), (14, 2, 74), (16, 8, 72), (26, 4, 71), (32, 3, 72), (35, 3, 74), (38, 8, 76), (48, 6, 78), (54, 8, 74)], fr2=[(0, 8, 83), (8, 6, 79), (14, 2, 78), (16, 12, 76), (32, 6, 81), (38, 6, 79), (44, 4, 76), (48, 10, 78), (58, 5, 74)], d=[0, 0, 2, 4, 0, 3, 0, 2, 0, 0, 4, 2, 0, 3, 1, 4], bx='rola', br=.65, sec=2, ld=2),
 'amanhecer': dict(bpm=122, sem=47, ac=[(38, [57, 62, 66, 69, 73]), (45, [57, 61, 64, 69, 71]), (42, [57, 61, 66, 68, 73]), (40, [56, 59, 64, 66, 71])], fr=[(0, 6, 78), (6, 2, 76), (8, 8, 73), (16, 6, 76), (22, 2, 73), (24, 8, 71), (32, 6, 73), (38, 2, 76), (40, 8, 81), (48, 8, 80), (56, 6, 76)], fr2=[(0, 4, 85), (4, 4, 81), (8, 8, 78), (16, 4, 83), (20, 4, 81), (24, 8, 76), (32, 4, 85), (36, 4, 88), (40, 8, 85), (48, 12, 83), (60, 4, 80)], d=[0, 1, 2, 3, 4, 3, 2, 1, 0, 2, 4, 2, 3, 4, 1, 3], bx='contra', br=1.35, sec=1, ld=0),
 'brasa': dict(bpm=126, sem=58, ac=[(36, [55, 60, 63, 67, 70]), (44, [56, 60, 63, 67, 72]), (39, [55, 58, 63, 67, 70]), (46, [53, 58, 62, 65, 72])], fr=[(0, 3, 79), (3, 3, 77), (6, 2, 75), (8, 8, 72), (16, 3, 75), (19, 3, 74), (22, 10, 72), (32, 3, 74), (35, 3, 75), (38, 8, 79), (48, 6, 77), (54, 8, 74)], fr2=[(0, 6, 84), (6, 2, 82), (8, 8, 79), (16, 6, 80), (22, 2, 79), (24, 8, 75), (32, 6, 82), (38, 2, 79), (40, 8, 87), (48, 12, 86), (60, 4, 82)], d=[0, 4, 0, 3, 0, 4, 2, 0, 3, 0, 4, 0, 2, 4, 3, 1], bx='galope', br=1.15, sec=2, ld=2),
 # montanha: rabeca, tambor de guerra e coro (melodia nossa)
 'montanha': dict(bpm=128, sem=71, ac=[(40, [55, 59, 64, 67, 71]), (36, [55, 60, 64, 67, 72]), (43, [55, 59, 62, 67, 74]), (38, [57, 62, 66, 69, 74])], fr=[(0, 3, 76), (3, 1, 79), (4, 4, 83), (8, 3, 81), (11, 1, 79), (12, 4, 76), (16, 3, 79), (19, 1, 81), (20, 4, 84), (24, 3, 83), (27, 1, 81), (28, 4, 79), (32, 3, 79), (35, 1, 76), (36, 4, 74), (40, 3, 76), (43, 1, 79), (44, 4, 83), (48, 6, 81), (54, 2, 79), (56, 7, 78)], fr2=[(0, 6, 88), (6, 2, 86), (8, 8, 83), (16, 6, 84), (22, 2, 83), (24, 8, 79), (32, 6, 86), (38, 2, 83), (40, 8, 79), (48, 6, 81), (54, 2, 83), (56, 7, 78)], d=[0, 2, 4, 2, 3, 2, 4, 2, 0, 2, 4, 2, 3, 4, 3, 2], bx='galope', br=.75, sec=0, ld=1, guerra=1),
}[FAIXA]
SR = 44100; BPM = FX['bpm']; B = 60 / BPM; S16 = B / 4; BAR = B * 4; NB = 120; N = int(NB * BAR * SR); rg = np.random.default_rng(FX['sem'])
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
L = {k: np.zeros((N + SR * 6, 2), 'f4') for k in ('bat', 'chi', 'bai', 'arp', 'pad', 'lead', 'coro', 'fx')}
def filt(x, f, tp='low', o=2): return sosfilt(butter(o, np.clip(np.array(f) / (SR / 2), 1e-4, .99), tp, output='sos'), x, axis=0)
def poe(k, t, x, v=1., p=0.):
    i = int(t * SR); x = x[: max(0, L[k].shape[0] - i)]
    if x.ndim == 1: x = np.stack([x * np.cos((p + 1) * np.pi / 4), x * np.sin((p + 1) * np.pi / 4)], 1) * 1.2
    L[k][i:i + len(x)] += (x * v).astype('f4')
T = lambda d: np.arange(int(d * SR)) / SR
env = lambda t, a, d: np.minimum(1, t / a) * np.exp(-t / d)
def serra(f, t, n=7, w=.007):
    s = np.zeros((len(t), 2)); 
    for i in range(n):
        d = 1 + w * (i - (n - 1) / 2) / n * 2; ph = (f * d * t + rg.random()) % 1; q = 2 * ph - 1; a = i / max(1, n - 1); s[:, 0] += q * (1 - a * .8); s[:, 1] += q * (.2 + a * .8)
    return s / n
# ── batida
t = T(.42); bumbo = np.sin(2 * np.pi * (46 * t + 105 * .032 * (1 - np.exp(-t / .032)))) * np.exp(-t / .15) + .25 * filt(rg.standard_normal(len(t)), 3500) * np.exp(-t / .004); bumbo = np.tanh(bumbo * 1.5) * .8
t = T(.3); palma = filt(rg.standard_normal(len(t)), [900, 5200], 'band') * (np.exp(-t / .06) + .8 * np.exp(-np.abs(t - .011) / .004) + .6 * np.exp(-np.abs(t - .023) / .005)) * .35
t = T(.2); pratoA = filt(rg.standard_normal(len(t)), 7000, 'high') * np.exp(-t / .055) * .22
t = T(.06); pratoF = filt(rg.standard_normal(len(t)), 8200, 'high') * np.exp(-t / .014) * .16
t = T(.12); choc = filt(rg.standard_normal(len(t)), [4200, 9500], 'band') * np.minimum(1, t / .02) * np.exp(-t / .028) * .13
t = T(.3); tomb = np.sin(2 * np.pi * (118 * t + 60 * .05 * (1 - np.exp(-t / .05)))) * np.exp(-t / .09) * .5
t = T(.09); mad = np.sin(2 * np.pi * 820 * t) * np.exp(-t / .014) * .22
# ── acordes: lá menor, viagem de quatro compassos cada volta
AC = FX['ac']
ac = lambda b: AC[(b // 2) % 4]
# seções: (início, fim) em compassos → o que toca
tem = lambda b, *l: any(a <= b < c for a, c in l)
BUM = [(8, 40), (48, 72), (80, 112)]; BAI = [(16, 40), (48, 72), (80, 112)]; PAL = [(24, 40), (48, 72), (84, 112)]; CHI = [(12, 40), (48, 76), (80, 116)]
ARP = [(0, 24), (32, 72), (72, 120)]; LEAD = [(32, 40), (56, 72), (88, 112)]; CORO = [(24, 32), (40, 56), (72, 88), (96, 120)]
if FX['sec'] == 1: BUM = [(16, 56), (64, 112)]; BAI = [(24, 56), (64, 112)]; PAL = [(32, 56), (64, 88), (92, 112)]; CHI = [(16, 58), (64, 116)]; ARP = [(0, 32), (40, 64), (72, 120)]; LEAD = [(24, 32), (40, 56), (72, 88), (96, 112)]; CORO = [(8, 24), (56, 72), (88, 120)]
if FX['sec'] == 2: BUM = [(4, 32), (40, 80), (88, 114)]; BAI = [(8, 32), (40, 80), (88, 112)]; PAL = [(16, 32), (48, 80), (88, 112)]; CHI = [(4, 34), (40, 84), (88, 116)]; ARP = [(0, 40), (48, 120)]; LEAD = [(24, 40), (56, 80), (96, 112)]; CORO = [(32, 48), (64, 88), (104, 120)]
SUB = [b for b, _ in BUM]
bumbos = []
for b in range(NB):
    t0 = b * BAR; r, no = ac(b)
    for q in range(16):
        tt = t0 + q * S16 + (S16 * .12 if q % 2 else 0); g = .85 + .3 * rg.random()
        if tem(b, *BUM) and q % 4 == 0 and not (b % 8 == 7 and q == 12 and b % 16 == 15): poe('bat', t0 + q * S16, bumbo, .95); bumbos.append(t0 + q * S16)
        if tem(b, *PAL) and q in (4, 12): poe('bat', tt, palma, .62, .1)
        if tem(b, *CHI):
            if q % 4 == 2: poe('chi', tt, pratoA, .75 * g, .15)
            if b >= 16: poe('chi', tt, choc, (.9 if q % 4 == 3 else .5) * g, -.3)
            if b >= 28 and q % 2 == 1 and rg.random() < .7: poe('chi', tt, pratoF, .6 * g, .35)
        if tem(b, (20, 40), (52, 72), (84, 112)):
            if q in ((3, 6, 11) if b % 2 else (3, 10, 14)): poe('chi', tt, mad, .55 * g, .5 if q % 2 else -.5)
            if q in (7, 13) and b % 4 == 3: poe('bat', tt, tomb * 1, .5, -.4 if q == 7 else .4)
        # baixo: contratempo que rola, sempre respirando com o bumbo
        if tem(b, *BAI) and (q % 4 != 0 if FX['bx'] == 'rola' else q % 4 == 2 or q in (7, 15) and b % 2 if FX['bx'] == 'contra' else q % 4 in (2, 3)):
            n = r - 12 + (12 if q in (7, 15) else 7 if q == 14 and b % 2 else 0) + (12 if r < 43 else 0); t = T(S16 * 1.25); f = hz(n); ph = (f * t) % 1
            x = np.sin(2 * np.pi * f * t) * .8 + filt((2 * ph - 1), 260 + 340 * (.5 + .5 * np.sin(b / 8 * 2 * np.pi)) + (300 if q % 4 == 2 else 0)) * .7; poe('bai', tt, np.tanh(x * 1.3) * np.minimum(1, t / .004) * np.minimum(1, (t[-1] - t) / .02), .42 if q % 4 == 2 else .3)
        # dedilhado: o desenho muda a cada volta e o som abre aos poucos
        if tem(b, *ARP):
            D = FX['d']; sil = {5, 9, 14} if (b // 8) % 2 == 0 else {2, 11}
            if q not in sil:
                n = no[D[(q + (b // 4) * 3) % 16]] + 12; ab = .5 - .5 * np.cos(2 * np.pi * b / 40); t = T(.5); f = hz(n); x = serra(f, t, 3, .004); co = (700 + 2600 * ab) * FX['br']
                x = filt(x, co) * env(t, .004, .13 + .1 * ab)[:, None]; poe('arp', tt, x, .3 * g * (.55 if b < 4 else 1))
    # tapete de acordes
    if b % 2 == 0:
        t = T(BAR * 2 + 1.2); e = np.minimum(1, t / .9) * np.minimum(1, (t[-1] - t) / 1.2); x = sum(serra(hz(n), t, 7, .011) for n in no[:4]); ab = .5 - .5 * np.cos(2 * np.pi * (b + 8) / 40); x = filt(x, 420 + 1500 * ab); poe('pad', t0, x * e[:, None], .13 if tem(b, *BUM) else .2)
        t = T(BAR * 2 + .3); poe('pad', t0, np.sin(2 * np.pi * hz(r - 12 + (12 if r < 43 else 0)) * t) * np.minimum(1, t / .4) * np.minimum(1, (t[-1] - t) / .3), .05 if tem(b, *BAI) else .16)
# ── melodia: frase longa, simples, que fica na cabeça
FR = [(0, 6, 76), (6, 2, 74), (8, 6, 72), (14, 2, 71), (16, 10, 72), (26, 3, 69), (29, 3, 71), (32, 6, 72), (38, 2, 74), (40, 8, 76), (48, 6, 74), (54, 4, 71), (58, 6, 67)]
FR2 = [(0, 4, 81), (4, 4, 79), (8, 8, 76), (16, 6, 77), (22, 2, 76), (24, 8, 72), (32, 4, 79), (36, 4, 76), (40, 8, 74), (48, 12, 74), (60, 4, 71)]
if FX['fr']: FR, FR2 = FX['fr'], FX['fr2']
def voz(f, d, v, tp=0):
    t = T(d + .9); vib = 1 + .0045 * np.sin(2 * np.pi * 5.1 * t) * np.minimum(1, t / .5); ph = np.cumsum(f * vib) / SR; e = np.minimum(1, t / (.05 if not tp else .22)) * np.where(t < d, 1, np.exp(-(t - d) / .28))
    if tp == 0 and FX['ld'] == 2: x = np.sin(2 * np.pi * ph + 1.9 * np.exp(-t / .5) * np.sin(4 * np.pi * ph)) * (.55 + .6 * np.exp(-t / .4)); tp = 2  # sino
    elif tp == 0 and FX['ld'] == 1: s = filt(2 * (ph % 1) - 1 + 2 * ((ph * 1.006) % 1) - 1, 1500); x = s * .55 + np.sin(2 * np.pi * ph) * .5; tp = 2  # cordas
    if tp == 2: pass
    elif not tp: x = np.sin(2 * np.pi * ph) + .35 * np.sin(4 * np.pi * ph) + .12 * np.sin(6 * np.pi * ph) + .25 * filt(2 * (ph % 1) - 1, 1700)
    else:
        s = 2 * (ph % 1) - 1 + .5 * (2 * ((ph * 1.004) % 1) - 1); x = sum(filt(s, [a, c], 'band') * g for a, c, g in ((520, 760, 1.2), (980, 1300, .7), (2400, 2900, .22)))
    return x * e * v
for b in range(0, NB, 8):
    if tem(b, *LEAD):
        for q, d, n in (FR2 if b in (64, 104) else FR): poe('lead', b * BAR + q * S16 * 2, voz(hz(n), d * S16 * 2 * .94, .17), 1, -.12)
    if tem(b, *CORO):
        for q, d, n in FR: 
            for dn, p, v in ((-12, -.5, .3), (-5 if n % 12 in (4, 9) else -8, .5, .16), (0, 0, .14)): poe('coro', b * BAR + q * S16 * 2, voz(hz(n + dn), d * S16 * 2, v, 1), .55, p)
# ───── vozes de gente: coro em quatro partes, coro cantando a melodia nas horas fortes e um solo nas horas calmas
import mido, subprocess, tempfile, os
def canta(prog, notas, cents=0, atr=0., banco=0):
    # notas = [(início s, duração s, nota, força, cresce)]; devolve o som de um grupo
    mf = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=1000000)); ev = [(0, 0, mido.Message('program_change', program=prog)), (0, 0, mido.Message('pitchwheel', pitch=int(cents / 200 * 8191)))]
    k = lambda s: int(max(0, s) * 960)
    for a, d, n, v, cr in notas:
        a += atr + rg.random() * .012; ev += [(k(a), 2, mido.Message('note_on', note=int(n), velocity=int(v))), (k(a + d), 1, mido.Message('note_off', note=int(n)))]
        if cr:
            for i in range(9): ev.append((k(a + d * i / 9), 0, mido.Message('control_change', control=11, value=int(72 + 55 * np.sin(np.pi * min(1, (i + 1) / 9 * .9))))))
    ev.sort(key=lambda e: (e[0], e[1])); u = 0
    for q, _, m in ev: tr.append(m.copy(time=q - u)); u = q
    p = tempfile.mkdtemp(); mf.save(p + '/a.mid'); subprocess.run(['fluidsynth', '-ni', '-R', '0', '-C', '0', '-g', '.7', '-r', str(SR), '-F', p + '/a.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', p + '/a.mid'], check=True, capture_output=True); x = wavfile.read(p + '/a.wav')[1].astype('f4') / 32768; subprocess.run(['rm', '-r', p]); return x
for q in ('voz', 'solo', 'rab', 'tam'): L[q] = np.zeros((N + SR * 6, 2), 'f4')
def junta(k, x, v, p=0.):
    x = x[: L[k].shape[0]]; L[k][: len(x)] += x * np.array([min(1, 1 - p), min(1, 1 + p)], 'f4') * v
G9 = FX.get('guerra', 0); U = S16 * 2; cor, mel, hom, solo, rab, tam = [], [], [], [], [], []
cab = lambda n, a, b: n + 12 * int(np.ceil((a - n) / 12)) if n < a else n - 12 * int(np.ceil((n - b) / 12)) if n > b else n
for b in range(NB):
    t0 = b * BAR; r, no = ac(b); forte = tem(b, *LEAD)
    if b % 2 == 0 and (tem(b, *CORO) or forte or (G9 and b >= 16)):
        for n in no[:4]: cor.append((t0, BAR * 2 * .97, cab(n, 55, 72), 78 if forte else 88, 1))
        for n in (r + 12, r + 19): hom.append((t0, BAR * 2 * .97, cab(n, 41, 57), 84, 1))
    if forte and b >= 48 and b % 2 == 0:  # gritos curtos do coro empurrando a batida
        for q in (0, 3, 6, 8, 11, 14): 
            for n in no[1:4]: mel.append((t0 + BAR + q * S16, S16 * 1.4, cab(n, 60, 76), 100, 0))
    if b % 8 == 0:
        linha = FR2 if b in (64, 104) else FR
        if tem(b, *LEAD) and b >= 40:
            for q, d, n in linha: mel.append((t0 + q * U, d * U * .97, cab(n, 62, 79), 112, 0)); hom.append((t0 + q * U, d * U * .97, cab(n, 48, 62), 100, 0))
        if b == 0 or (tem(b, *CORO) and not tem(b, *LEAD)):
            for q, d, n in (FR if b % 16 else FR2): solo.append((t0 + q * U, d * U * 1.02, cab(n, 67, 84), 104, 1))
        if G9 and (tem(b, *LEAD) or b in (8, 24, 48, 80)):
            for q, d, n in linha: rab.append((t0 + q * U, d * U * .96, n, 104, 0))
    if G9:
        if tem(b, *BUM):
            for q in range(16):
                n = no[[1, 2, 3, 2, 4, 3, 2, 3][q % 8]]; rab.append((t0 + q * S16, S16 * .8, n + (12 if b % 4 > 1 else 0), 92 if q % 4 == 0 else 66, 0))
        if tem(b, *BUM) or b % 8 >= 4 and b > 3:
            for q, v in ((0, 120), (3, 78), (6, 92), (8, 112), (10, 70), (11, 84), (14, 96)) if b % 4 < 3 else ((0, 120), (2, 80), (4, 96), (6, 88), (8, 116), (10, 96), (12, 108), (13, 96), (14, 118), (15, 104)): tam.append((t0 + q * S16, .5, 45 if q in (0, 8) else 52, v, 0))
    elif tem(b, *LEAD) and b >= 48:
        for q, v in ((0, 104), (6, 76), (8, 92), (11, 74), (14, 86)): tam.append((t0 + q * S16, .5, 45 if q in (0, 8) else 50, v, 0))
for ce, at, pa in ((-7, .0, -.35), (6, .017, .35), (0, .031, 0.)):  # três fileiras de cantores, um pouco diferentes entre si
    junta('voz', canta(52, cor, ce, at), .34, pa); junta('voz', canta(52, hom, -ce, at), .4, -pa * .7); junta('voz', canta(52, mel, ce * .8, at), .5, pa * .8)
junta('solo', canta(53, solo, 0, 0), 1.0, -.05); junta('solo', canta(52, solo, 4, .012), .3, .15)
if rab: junta('rab', canta(110, rab, -3, 0), .85, -.3); junta('rab', canta(48, rab, 4, .01), .6, .3)
if tam: junta('tam', canta(116, tam), 1.25, 0)
print('vozes', {k: round(float(np.abs(L[k]).max()), 3) for k in ('voz', 'solo', 'rab', 'tam')})
# subidas e quedas
for b in SUB:
    t = T(BAR * 4); k = t / t[-1]; w = rg.standard_normal((len(t), 2)); x = filt(w, [500, 9000], 'band') * (k ** 2.6)[:, None]; poe('fx', max(0, b * BAR - BAR * 4), x, .085)
    t = T(3.5); poe('fx', b * BAR, filt(rg.standard_normal((len(t), 2)), 5200) * np.exp(-t / .9)[:, None], .1); poe('fx', b * BAR, np.sin(2 * np.pi * (38 * t + 40 * .3 * (1 - np.exp(-t / .3)))) * np.exp(-t / .8), .34)
# mar ao longe
t = np.arange(N) / SR; mar = filt(rg.standard_normal((N, 2)), [180, 1500], 'band') * (.5 + .5 * np.sin(2 * np.pi * t / 9.7))[:, None] ** 2 * .035; fo = np.interp(t / BAR, [0, 8, 16, 38, 44, 50, 72, 76, 82, 110, 120], [1, 1, .15, .15, 1, .15, .15, 1, .15, .2, 1]); L['fx'][:N] += (mar * fo[:, None]).astype('f4')
# ── eco (pingue-pongue suave de três semicolcheias) e sala
M = L['arp'].shape[0]
def eco(x, d, fb, n=6):
    o = np.zeros_like(x); y = x.copy()
    for i in range(1, n):
        k = int(d * SR * i); y = filt(y, 3400 - i * 300).astype('f4')[:, ::-1]; o[k:] += y[: M - k] * fb ** i
    return o
L['arp'] += eco(L['arp'], S16 * 3, .52); L['lead'] += eco(L['lead'], S16 * 6, .42, 5); L['voz'] = filt(L['voz'], 170, 'high').astype('f4'); L['solo'] = filt(L['solo'], 260, 'high').astype('f4'); L['solo'] += eco(L['solo'], S16 * 6, .36, 5); L['lead'] *= .72
t = T(3.4); ir = rg.standard_normal((len(t), 2)) * np.exp(-t / .75)[:, None]; ir = filt(filt(ir, 5200), 240, 'high'); ir /= np.sqrt((ir ** 2).sum(0))
env9 = L['arp'] * .5 + L['pad'] * .45 + L['lead'] * .75 + L['coro'] * .6 + L['voz'] * .75 + L['solo'] * 1.1 + L['rab'] * .5 + L['tam'] * .3 + L['fx'] * .2; env9[:, :] += L['bat'] * .035
sala = np.stack([fftconvolve(env9[:, c], ir[:, c])[:M] for c in (0, 1)], 1) * .5
# respiração: tudo abaixa um pouco a cada bumbo
duck = np.ones(M); tt = T(B); cur = 1 - .72 * np.exp(-tt / .085)
for x in bumbos: i = int(x * SR); duck[i:i + len(cur)] = np.minimum(duck[i:i + len(cur)], cur[: M - i])
dk = lambda k: (1 - k + k * duck)[:, None]
mix = L['bat'] * .92 + L['chi'] * .8 + L['bai'] * dk(1) * .95 + L['arp'] * dk(.55) * .8 + L['pad'] * dk(.85) * .95 + L['lead'] * dk(.35) * .85 + L['coro'] * dk(.5) * .45 + L['voz'] * dk(.3) * 1.05 + L['solo'] * dk(.15) * 1.1 + L['rab'] * dk(.3) * .8 + L['tam'] * .9 + L['fx'] * dk(.6) + sala * dk(.6)
if os.environ.get('MEDE'):  # confere o equilíbrio: quanto cada parte aparece na faixa da voz (dB em relação ao resto)
    G = dict(bat=.92, chi=.8, bai=.95, arp=.8, pad=.95, lead=.85, coro=.45, voz=1.05, solo=1.1, rab=.8, tam=.9); F = {k: filt(L[k] * v, [300, 3500], 'band') for k, v in G.items()}
    for a in range(0, NB, 8): i, j = int(a * BAR * SR), int((a + 8) * BAR * SR); e = {k: float(np.sqrt((x[i:j] ** 2).mean())) + 1e-6 for k, x in F.items()}; print(a, ' '.join(f'{k}{20 * np.log10(v):.0f}' for k, v in e.items() if v > 1e-4))
# a cauda do fim entra no começo: dá a volta sem corte
cau = mix[N:].copy(); mix = mix[:N]; mix[: len(cau)] += cau; mix = filt(mix, 28, 'high'); mix = np.tanh(mix * 1.55) ; mix = mix / np.abs(mix).max() * .93
wavfile.write(sys.argv[1], SR, (mix * 32767).astype('i2')); print(N / SR, 's', 'rms', [round(float(np.sqrt((mix[int(a * BAR * SR):int((a + 4) * BAR * SR)] ** 2).mean())), 3) for a in range(0, NB, 8)])
