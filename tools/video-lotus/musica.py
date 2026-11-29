# Trilha do vídeo da Lotus: pad suave, arpejo de sinos, batida leve e sons nos momentos-chave.
# Tudo sintetizado aqui (sem música de terceiros). Uso: python3 musica.py DURACAO saida.wav
import sys, numpy as np
from scipy.io import wavfile

SR = 44100
DUR = float(sys.argv[1]) if len(sys.argv) > 1 else 53.0
OUT = sys.argv[2] if len(sys.argv) > 2 else 'trilha.wav'
N = int(SR * DUR)
L = np.zeros(N); R = np.zeros(N)
t_all = np.arange(N) / SR
BPM = 96; BEAT = 60 / BPM; BAR = 4 * BEAT


def hz(n):  # nota MIDI -> Hz
    return 440 * 2 ** ((n - 69) / 12)


def add(sig, start, pan=0.5, gain=1.0):
    i = int(start * SR)
    if i >= N: return
    sig = sig[: N - i] * gain
    L[i:i + len(sig)] += sig * np.cos(pan * np.pi / 2)
    R[i:i + len(sig)] += sig * np.sin(pan * np.pi / 2)


def env(n, a, r):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    if na: e[:na] = np.linspace(0, 1, na)
    if nr: e[-nr:] *= np.linspace(1, 0, nr)
    return e


def pad(notes, dur):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for k, m in enumerate(notes):
        f = hz(m)
        for det in (-0.12, 0.0, 0.13):
            ph = np.random.rand() * 6.28
            s += np.sin(2 * np.pi * f * (1 + det / 100) * t + ph) * 0.6 + np.sin(4 * np.pi * f * t + ph) * 0.12
    return s / (len(notes) * 3) * env(n, dur * 0.35, dur * 0.45)


def bell(m, dur=2.2):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    s = (np.sin(2 * np.pi * f * t) + 0.45 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t * 3)
         + 0.25 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 5))
    return s * np.exp(-t * 2.4) * env(n, 0.004, 0.05)


def kick():
    n = int(0.45 * SR); t = np.arange(n) / SR
    f = 120 * np.exp(-t * 18) + 45
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)


def hat():
    n = int(0.06 * SR); t = np.arange(n) / SR
    s = np.random.randn(n); s = np.diff(np.concatenate([[0], s]))
    return s * np.exp(-t * 70) * 0.5


def snap():
    n = int(0.25 * SR); t = np.arange(n) / SR
    return (np.random.randn(n) * np.exp(-t * 22) * 0.6 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * 0.5)


def whoosh(dur=1.2, up=True):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.random.randn(n)
    # filtro passa-banda que sobe (média móvel variável simples)
    k = np.linspace(40, 6, n).astype(int) if up else np.linspace(6, 40, n).astype(int)
    c = np.cumsum(np.concatenate([[0], s]))
    idx = np.arange(n); lo = np.maximum(0, idx - k)
    f = (c[idx + 1] - c[lo]) / (idx + 1 - lo)
    return f * np.sin(np.pi * t / dur) ** 2 * 1.4


# Progressão (Lá menor): Am - F - C - G, um compasso cada
PROG = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67]]
ARP = [[69, 72, 76, 81], [65, 69, 72, 77], [64, 67, 72, 76], [67, 71, 74, 79]]
nbars = int(DUR / BAR) + 2
for b in range(nbars):
    c = PROG[b % 4]
    add(pad(c, BAR * 1.6), b * BAR, 0.5, 0.55)
    add(pad([c[0] - 12], BAR * 1.2), b * BAR, 0.5, 0.5)  # baixo
    # arpejo de sinos (entra aos poucos)
    for k in range(8):
        tt = b * BAR + k * BEAT / 2
        if tt < 2.5 or tt > DUR - 3.5: continue
        m = ARP[b % 4][[0, 2, 1, 3, 2, 1, 3, 2][k]]
        add(bell(m, 1.6), tt, 0.3 if k % 2 else 0.7, 0.10)
    # batida leve a partir do 2º bloco, some no final
    for k in range(4):
        tt = b * BAR + k * BEAT
        if 6.0 <= tt < DUR - 6:
            if k in (0, 2): add(kick(), tt, 0.5, 0.55)
            if k in (1, 3): add(snap(), tt, 0.5, 0.18)
            add(hat(), tt + BEAT / 2, 0.6, 0.22)

# Sons dos momentos: flor abrindo, mensagens, confirmação, troca de cor, final
add(whoosh(2.0), 0.2, 0.5, 0.35)
for tt, m in [(0.9, 81), (1.4, 84), (1.9, 88)]: add(bell(m, 3.0), tt, 0.5, 0.22)
for tt in [7.0, 10.6, 13.0, 14.0, 14.7, 15.4, 21.0, 23.0, 29.6, 31.4]:
    add(bell(88, 0.5) * 0.6, tt, 0.6, 0.18)  # "plim" das mensagens
for tt, m in [(24.8, 76), (24.92, 81), (25.04, 88)]: add(bell(m, 2.0), tt, 0.5, 0.25)  # confirmado
for tt in [35.4, 36.8, 38.2, 39.6]: add(whoosh(0.7), tt, 0.5, 0.25)
add(whoosh(2.5), DUR - 7.0, 0.5, 0.35)
for tt, m in [(DUR - 5.4, 69), (DUR - 5.4, 76), (DUR - 5.4, 81), (DUR - 5.4, 88)]: add(bell(m, 5.0), tt, 0.5, 0.2)

# reverberação simples (ecos), fade in/out e normalização
for d, g in [(0.083, 0.30), (0.137, 0.22), (0.211, 0.16), (0.307, 0.10)]:
    k = int(d * SR)
    L[k:] += L[:-k] * g * 0.5; R[k:] += R[:-k] * g * 0.5
fade = np.ones(N); fi, fo = int(1.0 * SR), int(3.0 * SR)
fade[:fi] = np.linspace(0, 1, fi); fade[-fo:] = np.linspace(1, 0, fo)
L *= fade; R *= fade
pk = max(np.abs(L).max(), np.abs(R).max())
st = np.stack([L, R], 1) / pk * 0.85
wavfile.write(OUT, SR, (st * 32767).astype(np.int16))
print('ok', OUT, DUR)
