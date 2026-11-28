# Telas do app (Shop e chegada com QR Code) no estilo escuro do vídeo de apresentação anterior.
import sys, os, subprocess
from lib import *
from scenes import shop_screen, map_img, CARLOS

BG = (17, 15, 13)
GOLDV = (236, 186, 48)
CREAMV = (245, 240, 228)


def fundo():
    S = (W, H)
    im = Image.new('RGBA', S, BG + (255,))
    soft(im, (60, 46, 14), lambda d: d.ellipse((500, -400, 1500, 600), fill=255), 160, 120)
    soft(im, (20, 40, 60), lambda d: d.ellipse((-400, 1300, 700, 2300), fill=255), 180, 90)
    d = ImageDraw.Draw(im)
    for (cx, cy, r) in [(1000, 260, 330), (1000, 260, 470), (40, 1720, 520)]:
        d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=(120, 96, 40), width=2)
    L = 60; g = (200, 160, 60)
    for (x, y, dx, dy) in [(24, 24, 1, 1), (W - 24, 24, -1, 1), (24, H - 24, 1, -1), (W - 24, H - 24, -1, -1)]:
        d.line([(x, y + dy * L), (x, y), (x + dx * L, y)], fill=g, width=3)
    d.text((W - 70, H - 60), 'REALYZ.COM.BR', font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 26), fill=(200, 160, 60), anchor='rm')
    return im


def kicker(s):
    f = F('Bold', 34); w = sum(f.getlength(c) + 5 for c in s)
    im = Image.new('RGBA', (int(w) + 10, 60), (0, 0, 0, 0)); d = ImageDraw.Draw(im); x = 2
    for c in s:
        d.text((x, 44), c, font=f, fill=GOLDV, anchor='ls'); x += f.getlength(c) + 5
    return im


def iniciais(size, txt='CS'):
    im = Image.new('RGBA', (size * 2, size * 2)); d = ImageDraw.Draw(im)
    d.ellipse((0, 0, size * 2 - 1, size * 2 - 1), fill=INK, outline=GOLD, width=max(3, size // 10))
    d.text((size, size + 2), txt, font=F('Bold', int(size * 0.8)), fill=GOLD, anchor='mm')
    return down(im)


class Dark:
    dur = 9.0
    def __init__(self):
        self.bg = fundo()
        self.k = kicker(self.KICK)
        tam = 84
        while max(F('Bold', tam).getlength(self.T1), F('Bold', tam).getlength(self.T2)) > 930: tam -= 2
        self.t1 = text_img(self.T1, F('Bold', tam), CREAMV)
        self.t2 = text_img(self.T2, F('Bold', tam), GOLDV)
        self.sub = text_img(self.SUB, F('Medium', 40), (190, 184, 172))
        self.setup()
    def frame(self, t):
        b = self.bg.copy(); x = 70
        a, dy = appear(t, 0.2); put(b, self.k, x, 250 + dy, a)
        a, dy = appear(t, 0.45); put(b, self.t1, x, 315 + dy, a)
        a, dy = appear(t, 0.7); put(b, self.t2, x, 415 + dy, a)
        a, dy = appear(t, 1.0); put(b, self.sub, x, 530 + dy, a)
        self.draw(b, t)
        f = 0.0
        if t < 0.3: f = 1 - t / 0.3
        if t > self.dur - 0.3: f = (t - (self.dur - 0.3)) / 0.3
        out = b.convert('RGB')
        return Image.blend(out, Image.new('RGB', (W, H), (0, 0, 0)), min(1, f)) if f > 0 else out


class Shop(Dark):
    KICK = 'SHOP'; T1 = 'Compre no Shop.'; T2 = 'Lojas reais.'; SUB = 'Produtos novos e pagamento protegido.'
    def setup(self):
        k = 440 / 360; self.k2 = k
        self.ph = Phone(440, 904)
        scr, pos = shop_screen(); self.scr = scr.resize((440, 904), Image.LANCZOS); self.pos = [(x * k, y * k) for x, y in pos]
        bd = Image.new('RGBA', (96, 96)); dd = ImageDraw.Draw(bd)
        dd.ellipse((0, 0, 95, 95), fill=(220, 50, 50)); dd.text((48, 49), '1', font=F('Bold', 60), fill=WHITE, anchor='mm')
        self.badge = down(bd)
        r = Image.new('RGBA', (int(312 * k), int(396 * k))); ImageDraw.Draw(r).rounded_rectangle((2, 2, r.width - 3, r.height - 3), radius=36, outline=GOLD, width=8)
        self.ring = down(r)
        self.toast = chip('Adicionado ao carrinho', F('Bold', 28), WHITE, INK, icon=check_badge(34, GOLD))
        self.dot = Image.new('RGBA', (44, 44)); ImageDraw.Draw(self.dot).ellipse((0, 0, 43, 43), fill=GOLD)
    def draw(self, b, t):
        a, dy = appear(t, 1.0, 0.7)
        scr = self.scr.copy(); tx, ty = self.pos[0]; k = self.k2
        if t > 3.4: put(scr, self.ring, tx, ty, ease((t - 3.4) / 0.3))
        if 4.2 < t < 5.1:
            u = easeio((t - 4.2) / 0.9)
            x = tx + 95 + (402 - tx - 95) * u; y = ty + 120 + (61 - ty - 120) * u - math.sin(u * math.pi) * 140
            put_c(scr, self.dot, x, y)
        if t > 5.1: put_c(scr, self.badge, 420, 61, back((t - 5.1) / 0.4))
        if t > 5.4:
            a3, d3 = appear(t, 5.4, 0.5); put(scr, self.toast, (440 - self.toast.width) / 2, 800 + d3, a3)
        self.ph.draw(b, 320, 700 + dy, scr, a)


class Chegada(Dark):
    KICK = 'ENTREGAS E SERVIÇOS'; T1 = 'Ele chega até você.'; T2 = 'Confirme com QR Code.'; SUB = 'Acompanhe no mapa, sem susto.'
    def setup(self):
        self.ph = Phone(440, 880)
        base = Image.new('RGBA', (880, 1760), WHITE); d = ImageDraw.Draw(base); notch(d, 880)
        base.paste(map_img(880, 1260, 9), (0, 90))
        base.alpha_composite(iniciais(130), (40, 1360))
        d.text((200, 1380), 'Carlos está a caminho', font=F('Bold', 36), fill=INK)
        d.text((200, 1430), 'Eletricista · chega em 12 min', font=F('Regular', 28), fill=GREY)
        stars(d, 214, 1496, 14, filled=5)
        self.base = down(base)
        self.path = [(60, 560), (60, 430), (200, 430), (200, 260), (330, 260), (330, 150), (380, 150)]
        hs = Image.new('RGBA', (120, 120)); hd = ImageDraw.Draw(hs)
        hd.ellipse((0, 0, 119, 119), fill=INK); hd.polygon([(30, 62), (60, 34), (90, 62)], fill=GOLD); hd.rectangle((38, 60, 82, 90), fill=GOLD)
        self.house = down(hs)
        self.av = iniciais(56)
        qc = white_card(400, 520, 40); d2 = ImageDraw.Draw(qc)
        d2.text((200, 60), 'Chegou!', font=F('Bold', 44), fill=INK, anchor='mm')
        qc.alpha_composite(qr(280), (60, 110))
        d2.text((200, 440), 'Mostre o QR Code', font=F('Medium', 30), fill=GREY, anchor='mm')
        self.qc, _ = with_shadow(qc, alpha=0.45)
    def pt(self, u):
        segs = list(zip(self.path[:-1], self.path[1:])); Ls = [math.dist(a, c) for a, c in segs]; s = u * sum(Ls)
        for (a, c), l in zip(segs, Ls):
            if s <= l: k = s / l; return (a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k)
            s -= l
        return self.path[-1]
    def draw(self, b, t):
        a, dy = appear(t, 1.0, 0.7)
        scr = self.base.copy(); d = ImageDraw.Draw(scr)
        u = easeio((t - 1.8) / 4.0)
        d.line(self.path, fill=(225, 210, 170), width=10, joint='curve')
        pts = [self.path[0]] + [self.pt(k / 60) for k in range(1, 61) if k / 60 <= u] + [self.pt(u)]
        d.line(pts, fill=GOLD, width=10, joint='curve')
        put_c(scr, self.house, 380, 150)
        x, y = self.pt(u); put_c(scr, self.av, x, y)
        self.ph.draw(b, 90, 700 + dy, scr, a)
        if t > 6.0:
            put_c(b, self.qc, 790, 1330, back((t - 6.0) / 0.5), ease((t - 6.0) / 0.3))


GLITCH = "rgbashift=rh=-18:bh=18:rv=5:enable='lt(t,0.28)',eq=brightness=0.10:enable='lt(t,0.09)'"
if __name__ == '__main__':
    os.makedirs('/home/claude/v2/new', exist_ok=True)
    if len(sys.argv) > 1 and sys.argv[1] == 'still':
        for c, t in [(Shop, 6.5), (Chegada, 7.5)]:
            c().frame(t).save(f'/home/claude/v2/new/{c.__name__}.jpg', quality=85)
        sys.exit()
    for c in (Shop, Chegada):
        s = c(); n = int(s.dur * FPS); out = f'/home/claude/v2/new/{c.__name__}.mp4'
        p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                              '-vf', GLITCH, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', out + '.tmp.mp4'], stdin=subprocess.PIPE)
        for k in range(n): p.stdin.write(s.frame(k / FPS).tobytes())
        p.stdin.close()
        if p.wait() == 0: os.replace(out + '.tmp.mp4', out); print('ok', out)
