# Vídeo "Conheça a Lotus" (tools/site/paginas/lotus*.mp4). Passos: python3 flor.py (flor em alta, precisa do Chrome) → python3 lotus_video.py v e h.
# Os caminhos de trabalho (BASE) apontam para /home/claude/lv; ajuste se rodar em outra pasta.
# Vídeo "Conheça a Lotus" (vertical 1080x1920 e horizontal 1920x1080), no estilo do vídeo de apresentação.
# Uso: python3 lotus_video.py v|h [quadro_em_segundos ...]   (com segundos: só salva prévias PNG)
import math, os, random, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

MODO = sys.argv[1] if len(sys.argv) > 1 else 'v'
W, H = (1080, 1920) if MODO == 'v' else (1920, 1080)
FPS = 30
BASE = '/home/claude/lv/'
FLOR = BASE + 'flor/'
ASSETS = '/home/claude/realys-app/assets/'
ID = '/usr/share/fonts/opentype/inter/'
MONO = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf'
GOLD = (242, 194, 48); GOLDV = (236, 186, 48); CREAM = (245, 240, 228); MUTED = (190, 184, 172)
CYAN = (80, 200, 230); INK = (14, 13, 18)
_fc = {}


def F(w, s):
    k = (w, s)
    if k not in _fc:
        p = ID + ('InterDisplay-' if w in ('Bold', 'ExtraBold', 'Black') else 'Inter-') + w + '.otf'
        _fc[k] = ImageFont.truetype(p if os.path.exists(p) else ID + 'Inter-Regular.otf', s)
    return _fc[k]


def FM(s):
    return F('_mono', s) if False else ImageFont.truetype(MONO, s)


def ease(x):
    x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)


def appear(t, start, dur=0.5, dist=40):
    a = ease((t - start) / dur); return a, int((1 - a) * dist)


def put(base, im, x, y, a=1.0):
    if a <= 0.01: return
    if a < 0.999:
        im = im.copy(); al = im.getchannel('A').point(lambda v: int(v * a)); im.putalpha(al)
    base.alpha_composite(im, (int(x), int(y)))


def text_img(s, font, fill, track=0):
    w = int(font.getlength(s) + track * len(s)) + 20
    asc, desc = font.getmetrics()
    im = Image.new('RGBA', (w, asc + desc + 10), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if track:
        x = 2
        for c in s:
            d.text((x, 4), c, font=font, fill=fill); x += font.getlength(c) + track
    else:
        d.text((2, 4), s, font=font, fill=fill)
    return im


def wrap(s, font, maxw):
    out, cur = [], ''
    for w in s.split():
        tst = (cur + ' ' + w).strip()
        if font.getlength(tst) <= maxw: cur = tst
        else: out.append(cur); cur = w
    out.append(cur); return out


# ───────────────────────── fundo: céu estrelado com HUD ─────────────────────────
def fundo():
    rnd = random.Random(7)
    im = Image.new('RGB', (W, H), (8, 8, 14))
    glow = Image.new('RGB', (W, H), (0, 0, 0)); g = ImageDraw.Draw(glow)
    g.ellipse((-W * 0.3, -H * 0.35, W * 0.7, H * 0.45), fill=(70, 52, 12))
    g.ellipse((W * 0.45, H * 0.55, W * 1.35, H * 1.35), fill=(16, 22, 60))
    glow = glow.filter(ImageFilter.GaussianBlur(min(W, H) * 0.2))
    im = Image.blend(im, glow, 0.6).convert('RGBA')
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    for _ in range(int(W * H / 5200)):
        x, y = rnd.randrange(W), rnd.randrange(H); a = rnd.randint(30, 140); r = rnd.choice([0, 0, 0, 1])
        d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 245, 220, a))
    im.alpha_composite(ov)
    d = ImageDraw.Draw(im)
    L = 60 if MODO == 'v' else 50
    for (x, y, dx, dy) in [(24, 24, 1, 1), (W - 25, 24, -1, 1), (24, H - 25, 1, -1), (W - 25, H - 25, -1, -1)]:
        d.line([(x, y + dy * L), (x, y), (x + dx * L, y)], fill=GOLD + (210,), width=3)
    f = FM(22 if MODO == 'v' else 19); m = 42
    d.text((m, m - 6), 'REALYZ // LOTUS', font=f, fill=GOLD + (210,))
    t = 'ASSISTENTE DE VOZ'; d.text((W - m - d.textlength(t, font=f), m - 6), t, font=f, fill=GOLD + (170,))
    t = 'PESSOAS REAIS. NEGÓCIOS REAIS.'; d.text((m, H - m - 18), t, font=f, fill=(230, 225, 210, 150))
    t = 'REALYZ.COM.BR'; d.text((W - m - d.textlength(t, font=f), H - m - 18), t, font=f, fill=GOLD + (170,))
    return im


def estrelas_piscando():
    rnd = random.Random(11)
    return [(rnd.randrange(W), rnd.randrange(H), rnd.random() * 6.28, rnd.uniform(1.5, 3.5)) for _ in range(40)]


def scan_overlay():
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for y in range(0, H, 4): d.line([(0, y), (W, y)], fill=(0, 0, 0, 22))
    vig = Image.new('L', (W, H), 0)
    ImageDraw.Draw(vig).ellipse((-W * 0.25, -H * 0.25, W * 1.25, H * 1.25), fill=255)
    vig = vig.filter(ImageFilter.GaussianBlur(min(W, H) * 0.12))
    dark = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dark.putalpha(vig.point(lambda v: int((255 - v) * 0.5)))
    im.alpha_composite(dark); return im


BG = fundo(); TW = estrelas_piscando(); SCAN = scan_overlay()

# ───────────────────────── flor ─────────────────────────
_flor = {}


def flor_img(nome, size):
    k = (nome, size)
    if k not in _flor:
        _flor[k] = Image.open(FLOR + nome + '.png').convert('RGBA').resize((size, size), Image.LANCZOS)
        if len(_flor) > 400: _flor.clear()
    return _flor[k]


HALO_SRC = Image.open(ASSETS + 'lotus/light_halo.webp').convert('RGBA')
RAYS_SRC = Image.open(ASSETS + 'lotus/light_rays.webp').convert('RGBA')
_halo = {}


def halo(size):
    if size not in _halo: _halo[size] = HALO_SRC.resize((size, size), Image.LANCZOS)
    return _halo[size]


def flor(b, t, cx, cy, size, mood='padrao', bloom=1.0, fala=0.0, a=1.0, mood2=None, mix=0.0):
    """bloom<1 usa os quadros de abrir; fala>0 faz a flor 'respirar' com a voz."""
    s = size
    if fala: s = int(size * (1 + 0.035 * fala * (0.5 + 0.5 * math.sin(t * 13)) * (0.6 + 0.4 * math.sin(t * 5.3))))
    hs = int(s * 1.55)
    put(b, halo(hs), cx - hs // 2, cy - hs // 2, a * 0.9)
    rs = int(s * 1.9)
    rays = RAYS_SRC.resize((rs, rs), Image.BILINEAR).rotate(t * 6, resample=Image.BILINEAR)
    put(b, rays, cx - rs // 2, cy - rs // 2, a * 0.45 * min(1, bloom * 1.4))
    if bloom < 1:
        i = min(23, int(bloom * 23 + 0.5)); nome = f'bloom_{i:02d}'
        put(b, flor_img(nome, s), cx - s // 2, cy - s // 2, a)
        return
    n = 30 if mood == 'padrao' else 12
    i = int(t * 30 / 2.0 * n / 30) % n
    put(b, flor_img(f'{mood}_idle_{i:02d}', s), cx - s // 2, cy - s // 2, a * (1 - mix))
    if mood2 and mix > 0:
        n2 = 30 if mood2 == 'padrao' else 12; i2 = int(t * 30 / 2.0 * n2 / 30) % n2
        put(b, flor_img(f'{mood2}_idle_{i2:02d}', s), cx - s // 2, cy - s // 2, a * mix)


# ───────────────────────── blocos de texto e cartões ─────────────────────────
V = MODO == 'v'
TX = 70 if V else 110           # x do título
TY = 230 if V else 190          # y do kicker
TMAX = 940 if V else 760        # largura máxima do título
_tc = {}


def titulo(b, t, kick, t1, t2, sub, x=None, y=None, maxw=None, t0=0.15):
    x = TX if x is None else x; y = TY if y is None else y; maxw = maxw or TMAX
    k = (kick, t1, t2, sub, maxw)
    if k not in _tc:
        tam = 96 if V else 84
        while max(F('Bold', tam).getlength(t1), F('Bold', tam).getlength(t2)) > maxw: tam -= 2
        subs = [text_img(l, F('Medium', 40 if V else 34), MUTED) for l in wrap(sub, F('Medium', 40 if V else 34), maxw)] if sub else []
        _tc[k] = (text_img(kick, F('Bold', 30 if V else 26), GOLDV, track=5), text_img(t1, F('Bold', tam), CREAM),
                  text_img(t2, F('Bold', tam), GOLDV) if t2 else None, subs, tam)
    ki, a1, a2, subs, tam = _tc[k]
    lh = int(tam * 1.12)
    a, dy = appear(t, t0); put(b, ki, x, y + dy, a)
    a, dy = appear(t, t0 + 0.25); put(b, a1, x, y + 55 + dy, a)
    yy = y + 55 + lh
    if a2 is not None:
        a, dy = appear(t, t0 + 0.5); put(b, a2, x, yy + dy, a); yy += lh
    d = ImageDraw.Draw(b)
    lw = int(300 * ease((t - t0 - 0.3) / 0.6))
    if lw > 0: d.rectangle((x + 4, yy + 18, x + 4 + lw, yy + 22), fill=GOLD + (230,))
    yy += 50
    for i, s in enumerate(subs):
        a, dy = appear(t, t0 + 0.8 + i * 0.1); put(b, s, x, yy + dy, a); yy += int(s.height * 1.0)
    return yy


def caixa(b, box, a=1.0, label='LOTUS'):
    """Caixa da Lotus: vidro escuro com borda dourada e brilho."""
    if a <= 0.01: return
    x0, y0, x1, y1 = box
    lay = Image.new('RGBA', (x1 - x0 + 80, y1 - y0 + 80), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.rounded_rectangle((40, 40, x1 - x0 + 40, y1 - y0 + 40), 34, outline=GOLD + (120,), width=8)
    lay = lay.filter(ImageFilter.GaussianBlur(14))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle((40, 40, x1 - x0 + 40, y1 - y0 + 40), 34, fill=(16, 15, 24, 215), outline=GOLD + (220,), width=2)
    f = FM(20 if V else 17)
    d.text((72, 58), '— ' + label, font=f, fill=GOLD + (200,))
    d.ellipse((x1 - x0 + 40 - 52, 64, x1 - x0 + 40 - 38, 78), fill=(90, 220, 140, 230))
    put(b, lay, x0 - 40, y0 - 40, a)


_bc = {}


def balao(texto, quem, maxw, digitado=None):
    """quem: 'eu' (dourado, à direita) ou 'lotus' (vidro, à esquerda)."""
    s = texto if digitado is None else texto[:digitado]
    k = (s, quem, maxw, digitado is not None and digitado < len(texto))
    if k in _bc: return _bc[k]
    fs = 36 if V else 30
    f = F('Medium', fs)
    linhas = wrap(texto, f, maxw - 60)  # quebra calculada com o texto inteiro (não pula)
    vis, rest = [], len(s)
    for l in linhas:
        if rest <= 0: break
        vis.append(l[:rest]); rest -= len(l) + 1
    lh = int(fs * 1.35)
    w = int(max(f.getlength(l) for l in linhas)) + 60
    h = lh * len(linhas) + 40
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if quem == 'eu':
        d.rounded_rectangle((0, 0, w - 1, h - 1), 26, fill=(236, 186, 48, 255)); cor = (20, 16, 8)
    else:
        d.rounded_rectangle((0, 0, w - 1, h - 1), 26, fill=(40, 38, 52, 240), outline=(255, 255, 255, 40), width=2); cor = CREAM
    for i, l in enumerate(vis):
        d.text((30, 18 + i * lh), l, font=f, fill=cor)
    if k[3] and not vis: vis = ['']
    if k[3]:  # cursor
        i = len(vis) - 1; x = 30 + f.getlength(vis[-1]) + 4
        d.rectangle((x, 22 + i * lh, x + 4, 18 + i * lh + fs), fill=cor)
    if len(_bc) > 300: _bc.clear()
    _bc[k] = im; return im


def bolha(b, t, box, texto, quem, start, y, dur_digitar=0.0):
    x0, y0, x1, y1 = box; maxw = int((x1 - x0) * 0.82)
    if t < start: return 0
    dig = None
    if dur_digitar: dig = int(len(texto) * min(1, (t - start) / dur_digitar))
    im = balao(texto, quem, maxw, dig if dig is not None and dig < len(texto) else None)
    a, dy = appear(t, start, 0.35, 24)
    x = x1 - 36 - im.width if quem == 'eu' else x0 + 36
    put(b, im, x, y + dy, a)
    return im.height


_cc = {}


def cartao(nome, prof, nota, km, visita, w, destaque=False):
    k = (nome, w, destaque)
    if k in _cc: return _cc[k]
    h = 150 if V else 124
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, w - 1, h - 1), 22, fill=(28, 26, 36, 245), outline=GOLD + ((255,) if destaque else (70,)), width=3 if destaque else 2)
    r = h // 2 - 26; cx, cy = 26 + r, h // 2
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=INK, outline=GOLD, width=3)
    ini = ''.join(p[0] for p in nome.replace('.', '').split()[:2])
    d.text((cx, cy + 2), ini, font=F('Bold', int(r * 0.8)), fill=GOLD, anchor='mm')
    x = cx + r + 24; fs = 34 if V else 29
    d.text((x, cy - fs - 4), nome, font=F('Bold', fs), fill=CREAM)
    d.text((x + F('Bold', fs).getlength(nome) + 14, cy - fs + 2), f'★ {nota}', font=F('SemiBold', fs - 6), fill=GOLD)
    d.text((x, cy + 6), f'{prof}  ·  {km}', font=F('Medium', fs - 8), fill=MUTED)
    tv = 'Visita'; vv = visita
    d.text((w - 28, cy - fs + 4), vv, font=F('Bold', fs), fill=GOLD, anchor='ra')
    d.text((w - 28, cy + 8), tv, font=F('Medium', fs - 10), fill=MUTED, anchor='ra')
    _cc[k] = im; return im


def selo_ok(texto, w):
    fs = 34 if V else 29; h = 96 if V else 82
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, w - 1, h - 1), 22, fill=(18, 40, 28, 240), outline=(90, 220, 140, 255), width=3)
    c = h // 2; r = 24
    d.ellipse((30, c - r, 30 + 2 * r, c + r), fill=(90, 220, 140, 255))
    d.line([(42, c), (52, c + 10), (68, c - 10)], fill=(10, 30, 18), width=6)
    d.text((30 + 2 * r + 22, c), texto, font=F('Bold', fs), fill=CREAM, anchor='lm')
    return im


def petala(b, t, x0, y0, x1, y1, start, dur=1.0):
    p = (t - start) / dur
    if p < 0 or p > 1: return
    e = ease(p); x = x0 + (x1 - x0) * e; y = y0 + (y1 - y0) * e - math.sin(math.pi * e) * 180
    s = int(70 * (1 - 0.6 * e))
    im = Image.new('RGBA', (s * 2, s * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse((s * 0.6, 0, s * 1.4, s * 2), fill=(250, 236, 190, 255), outline=GOLD + (255,), width=4)
    im = im.rotate(-e * 300, resample=Image.BICUBIC)
    put(b, im, x - s, y - s, 1 - max(0, (p - 0.85) / 0.15))


def chip(texto, ativo):
    fs = 32 if V else 28; f = F('Bold', fs)
    w = int(f.getlength(texto)) + 60; h = fs + 34
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if ativo: d.rounded_rectangle((0, 0, w - 1, h - 1), h // 2, fill=GOLD + (255,)); c = (20, 16, 8)
    else: d.rounded_rectangle((0, 0, w - 1, h - 1), h // 2, fill=(28, 26, 36, 230), outline=GOLD + (90,), width=2); c = CREAM
    d.text((w // 2, h // 2), texto, font=f, fill=c, anchor='mm')
    return im


# ───────────────────────── layout por formato ─────────────────────────
if V:
    PAINEL = (60, 990, 1020, 1700)     # caixa da Lotus
    FL_TOPO = (540, 790, 300)          # flor pequena acima da caixa (cx, cy, tamanho)
else:
    PAINEL = (960, 150, 1820, 930)
    FL_TOPO = (430, 800, 300)


def mini_flor(b, t, fala=0.0, mood='padrao', mood2=None, mix=0.0):
    cx, cy, s = FL_TOPO
    flor(b, t, cx, cy, s, mood, 1.0, fala, 1.0, mood2, mix)


# ───────────────────────── cenas ─────────────────────────
def c1(b, t):  # abertura: a flor abre
    d = 6.0
    if V: cx, cy, s = 540, 1200, 720
    else: cx, cy, s = 1380, 560, 680
    bl = ease((t - 0.3) / 2.4)
    flor(b, t, cx, cy, s, bloom=bl if bl < 1 else 1.0, a=ease(t / 0.6))
    if V: titulo(b, t, 'CONHEÇA A LOTUS', 'A assistente', 'do Realyz.', 'É só dizer “Lotus”.', t0=1.6)
    else: titulo(b, t, 'CONHEÇA A LOTUS', 'A assistente', 'do Realyz.', 'É só dizer “Lotus”.', y=330, t0=1.6)


def c2(b, t):  # fale do seu jeito
    titulo(b, t, 'FALE DO SEU JEITO', 'Você pede.', 'Ela entende.', 'Sem menus, sem procurar botão.')
    caixa(b, PAINEL, ease(t / 0.4))
    fala = 1.0 if 1.0 < t < 4.2 else 0.0
    mini_flor(b, t, fala)
    x0, y0, x1, y1 = PAINEL
    bolha(b, t, PAINEL, 'Lotus, preciso de um eletricista perto de casa.', 'eu', 1.0, y0 + 90, dur_digitar=2.4)
    if t > 4.6:
        bolha(b, t, PAINEL, 'Claro! Procurando eletricistas perto de você…', 'lotus', 4.6, y0 + 90 + (230 if V else 190))


def c3(b, t):  # mostra as opções
    titulo(b, t, 'VOCÊ NO COMANDO', 'Ela mostra as opções.', 'Você escolhe.', 'Nota, distância e preço da visita, lado a lado.')
    caixa(b, PAINEL)
    mini_flor(b, t, 0.0)
    x0, y0, x1, y1 = PAINEL
    h = bolha(b, t, PAINEL, 'Achei 3 eletricistas perto de você:', 'lotus', 0.0, y0 + 90)
    w = x1 - x0 - 72; yy = y0 + 90 + h + 30
    gap = (170 if V else 140)
    for i, (n, nota, km, vis) in enumerate([('Carlos L.', '4,9', '1,2 km', 'R$ 40'), ('Marcos P.', '4,8', '2,0 km', 'R$ 35'), ('Ana R.', '5,0', '2,6 km', 'R$ 45')]):
        a, dy = appear(t, 1.0 + i * 0.7, 0.45, 50)
        put(b, cartao(n, 'Eletricista', nota, km, vis, w, destaque=(i == 0 and t > 4.8)), x0 + 36, yy + i * gap + dy, a)


def c4(b, t):  # só com o seu sim
    titulo(b, t, 'SEGURANÇA', 'Só faz com', 'o seu sim.', 'A Lotus nunca contrata nem compra sozinha.')
    caixa(b, PAINEL)
    x0, y0, x1, y1 = PAINEL
    fala = 1.0 if 2.0 < t < 3.6 else 0.0
    mini_flor(b, t, fala)
    y = y0 + 90
    h = bolha(b, t, PAINEL, 'Quer que eu confirme a visita do Carlos, hoje às 15h?', 'lotus', 0.0, y)
    y += h + 26
    h2 = bolha(b, t, PAINEL, 'Sim, confirma pra mim.', 'eu', 2.0, y, dur_digitar=1.2)
    y += (h2 or 90) + 40
    if t > 3.8:
        a, dy = appear(t, 3.8, 0.4, 30)
        put(b, selo_ok('Visita confirmada', x1 - x0 - 72), x0 + 36, y + dy, a)
    # a pétala voa da flor até "Pedidos"
    if V: petala(b, t, FL_TOPO[0], FL_TOPO[1], 930, 120, 4.0, 1.3)
    else: petala(b, t, FL_TOPO[0], FL_TOPO[1], 1780, 100, 4.0, 1.3)
    if t > 5.0:
        a = ease((t - 5.0) / 0.3)
        im = chip('Pedidos  ✓', True)
        put(b, im, (W - 60 - im.width), 90 if V else 70, a)


def c5(b, t):  # interromper
    titulo(b, t, 'INTERROMPA QUANDO QUISER', 'Mudou de ideia?', 'Diga “Lotus”.', 'Ela para na hora e ouve o novo pedido.')
    caixa(b, PAINEL)
    x0, y0, x1, y1 = PAINEL
    # Lotus falando, é interrompida aos 1,6 s
    fala = 1.0 if t < 1.6 or 3.4 < t < 4.6 else 0.0
    mini_flor(b, t, fala)
    y = y0 + 90
    txt = 'O Carlos chega em 20 minutos. Ele vai levar'
    dig = len(txt) if t > 1.6 else int(len(txt) * t / 1.6)
    if t > 0.05:
        im = balao(txt + ('…' if t > 1.6 else ''), 'lotus', int((x1 - x0) * 0.82), None if t > 1.6 else max(1, dig))
        put(b, im, x0 + 36, y, 0.45 if t > 1.6 else 1.0)
        y += im.height + 26
    if t > 1.6:
        h = bolha(b, t, PAINEL, 'Lotus… troca por um motorista.', 'eu', 1.6, y, dur_digitar=1.3); y += (h or 90) + 26
    if t > 3.4:
        bolha(b, t, PAINEL, 'Certo! Motoristas perto de você:', 'lotus', 3.4, y)
    if 1.6 < t < 2.6:  # "pausa" sobre a flor
        a = 1 - abs((t - 2.1) / 0.5)
        cx, cy, s = FL_TOPO; im = chip('❚❚  ouvindo', True); put(b, im, cx + s // 2 + 10, cy - im.height // 2, max(0, a))


MOODS = ['padrao', 'rosa', 'agro', 'roxo', 'padrao', 'padrao']
CHIPS = ['Comida', 'Loja', 'Serviços', 'Negócios', 'Agro', 'Play', 'Ao vivo', 'Notícias']


def c6(b, t):  # leva a qualquer lugar
    titulo(b, t, 'O APP INTEIRO NA VOZ', 'Leva você', 'a qualquer lugar.', 'Comida, Loja, Serviços, Agro… é só pedir.')
    caixa(b, PAINEL)
    x0, y0, x1, y1 = PAINEL
    seg = 1.4; k = int(t / seg); f = (t % seg) / seg
    m1 = MOODS[min(k, len(MOODS) - 1)]; m2 = MOODS[min(k + 1, len(MOODS) - 1)]
    mix = ease((f - 0.7) / 0.3) if m1 != m2 else 0.0
    mini_flor(b, t, 0.6, m1, m2, mix)
    pedidos = ['Lotus, abre a Comida.', 'Quero ver tênis na Loja.', 'Lotus, abre o Agro.', 'Toca uma rádio pra mim.', 'Tem live agora?']
    p = pedidos[min(k, len(pedidos) - 1)]
    im = balao(p, 'eu', int((x1 - x0) * 0.82))
    a = ease(f / 0.2) * (1 - ease((f - 0.85) / 0.15)) if k < 4 else ease(f / 0.2)
    put(b, im, x1 - 36 - im.width, y0 + 90, a)
    ativo = {0: 'Comida', 1: 'Loja', 2: 'Agro', 3: 'Play', 4: 'Ao vivo'}.get(min(k, 4))
    # chips em grade
    cx, cy = x0 + 36, y0 + (300 if V else 260); maxx = x1 - 36
    for i, c in enumerate(CHIPS):
        im = chip(c, c == ativo)
        if cx + im.width > maxx: cx = x0 + 36; cy += im.height + 22
        a, dy = appear(t, 0.2 + i * 0.08, 0.35, 20)
        put(b, im, cx, cy + dy, a); cx += im.width + 18


def c7(b, t):  # aprende
    titulo(b, t, 'CADA DIA MAIS ESPERTA', 'Aprende com', 'o Realyz.', 'Com o que lojas, prestadores e usuários publicam aqui dentro.')
    caixa(b, PAINEL, label='LOTUS // APRENDIZADO')
    x0, y0, x1, y1 = PAINEL
    mini_flor(b, t, 0.0)
    itens = [('+', 'Produtos novos na Loja', GOLD), ('+', 'Cardápios e promoções da Comida', GOLD), ('+', 'Prestadores e preços de visita', GOLD),
             ('×', 'Notícia falsa: descartada', (240, 90, 90))]
    y = y0 + 100; fs = 36 if V else 30
    d = ImageDraw.Draw(b)
    for i, (s, txt, cor) in enumerate(itens):
        a, dy = appear(t, 0.6 + i * 0.7, 0.4, 20)
        if a <= 0: continue
        im = Image.new('RGBA', (x1 - x0 - 72, fs + 50), (0, 0, 0, 0)); dd = ImageDraw.Draw(im)
        dd.text((0, 10), s, font=F('Bold', fs + 6), fill=cor)
        dd.text((50, 14), txt, font=F('Medium', fs), fill=CREAM if s == '+' else (240, 150, 150))
        if s == '×': dd.line([(50, 14 + fs * 0.62), (50 + F('Medium', fs).getlength(txt) * ease((t - 1.2 - i * 0.7) / 0.5), 14 + fs * 0.62)], fill=(240, 90, 90), width=4)
        put(b, im, x0 + 40, y + i * (fs + 60) + dy, a)
    # barra de "conhecimento" enchendo
    yb = y + 4 * (fs + 60) + 20
    pw = x1 - x0 - 80
    d.rectangle((x0 + 40, yb, x0 + 40 + pw, yb + 10), fill=GOLD + (50,))
    d.rectangle((x0 + 40, yb, x0 + 40 + int(pw * ease((t - 0.4) / 5.0)), yb + 10), fill=GOLD + (230,))
    d.text((x0 + 40, yb + 24), 'SEMPRE A SERVIÇO DO CLIENTE', font=FM(20 if V else 17), fill=CYAN + (200,))


def c8(b, t):  # final
    if V: cx, cy, s = 540, 820, 620
    else: cx, cy, s = 960, 330, 420
    flor(b, t, cx, cy, s, a=ease(t / 0.6))
    wm = Image.open(ASSETS + 'wordmark-escuro.png').convert('RGBA')
    ww = 640 if V else 560; wm = wm.resize((ww, int(wm.height * ww / wm.width)), Image.LANCZOS)
    a, dy = appear(t, 0.6, 0.6, 30)
    y = (1220 if V else 590)
    put(b, wm, (W - ww) // 2, y + dy, a)
    f1 = F('Bold', 64 if V else 52); s1 = text_img('Diga “Lotus”.', f1, CREAM)
    a, dy = appear(t, 1.2); put(b, s1, (W - s1.width) // 2, y + wm.height + 30 + dy, a)
    f2 = F('Medium', 38 if V else 32)
    s2 = text_img('Pessoas reais. Negócios reais.', f2, GOLDV)
    a, dy = appear(t, 1.6); put(b, s2, (W - s2.width) // 2, y + wm.height + 120 + dy, a)
    s3 = text_img('Em breve em Passo Fundo  ·  realyz.com.br', F('Medium', 30 if V else 26), MUTED)
    a, dy = appear(t, 2.0); put(b, s3, (W - s3.width) // 2, y + wm.height + 190 + dy, a)


CENAS = [(c1, 6.0), (c2, 7.0), (c3, 8.0), (c4, 7.0), (c5, 6.0), (c6, 7.4), (c7, 6.0), (c8, 6.6)]
TOTAL = sum(d for _, d in CENAS)


def quadro(fn, t, tg):
    b = BG.copy()
    d = ImageDraw.Draw(b)
    for (x, y, ph, sp) in TW:
        a = int(120 + 120 * math.sin(tg * sp + ph))
        if a > 140: d.ellipse((x - 2, y - 2, x + 2, y + 2), fill=(255, 240, 200, a))
    fn(b, t)
    b.alpha_composite(SCAN)
    return b.convert('RGB')


def render_cena(i, fn, dur, t_ini):
    out = f'{BASE}seg/{MODO}_{i:02d}.mp4'; tmp = out.replace('.mp4', '.tmp.mp4')
    if os.path.exists(out): return out
    n = int(round(dur * FPS))
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-vf', f"fade=t=in:st=0:d=0.25,fade=t=out:st={dur - 0.25:.2f}:d=0.25" if i else f"fade=t=out:st={dur - 0.25:.2f}:d=0.25",
                          '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', str(FPS), tmp], stdin=subprocess.PIPE)
    for k in range(n):
        t = k / FPS
        p.stdin.write(quadro(fn, t, t_ini + t).tobytes())
    p.stdin.close()
    if p.wait() == 0: os.rename(tmp, out)
    print('cena', i, 'ok', flush=True)
    return out


if __name__ == '__main__':
    os.makedirs(BASE + 'seg', exist_ok=True); os.makedirs(BASE + 'out', exist_ok=True); os.makedirs(BASE + 'prev', exist_ok=True)
    if len(sys.argv) > 2:  # prévias: segundos no vídeo inteiro
        for s in sys.argv[2:]:
            tg = float(s); acc = 0
            for fn, d in CENAS:
                if tg < acc + d:
                    quadro(fn, tg - acc, tg).save(f'{BASE}prev/{MODO}_{tg:05.1f}.jpg', quality=88); break
                acc += d
        sys.exit()
    acc = 0; segs = []
    for i, (fn, d) in enumerate(CENAS):
        segs.append(render_cena(i, fn, d, acc)); acc += d
    lista = f'{BASE}seg/{MODO}.txt'
    open(lista, 'w').write(''.join(f"file '{s}'\n" for s in segs))
    nome = 'lotus' + ('-horizontal' if MODO == 'h' else '')
    trilha = BASE + 'trilha.wav'
    if not os.path.exists(trilha): subprocess.run(['python3', BASE + 'musica.py', f'{TOTAL:.2f}', trilha], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lista, '-i', trilha,
                    '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart',
                    f'{BASE}out/{nome}.mp4'], check=True)
    print('pronto', f'{BASE}out/{nome}.mp4', TOTAL)
