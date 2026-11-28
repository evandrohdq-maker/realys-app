# Troca "Re@lys" por "Realyz" no vídeo de apresentação anterior (horizontal e vertical).
# Mede cada palavra no quadro, acha a fonte/tamanho que reproduz o original, apaga com delogo
# (que preenche com o fundo vizinho a cada quadro) e escreve "Realyz" por cima, só no tempo em que o texto aparece.
import numpy as np, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

ID = '/usr/share/fonts/opentype/inter/'
MONO = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf'
REF = {'H28': 'H28.png', 'H37': 'H37.png', 'H46': 'H46.png', 'H83': 'H83.png'}

# nome, quadro de referência, caixa de busca (x0,y0,x1,y1) só da palavra, palavra velha, nova, fonte, espaçamento?, janelas de tempo
ITENS = [
    ('tag', 'H28', (105, 45, 195, 72), 'RE@LYS', 'REALYZ', MONO, True, [(9.6, 67.0), (72.6, 85.4)]),
    ('kick', 'H37', (432, 112, 566, 150), 'RE@LYS', 'REALYZ', ID + 'Inter-Bold.otf', True, [(31.6, 40.4)]),
    ('pix', 'H28', (712, 640, 812, 680), 'Re@lys,', 'Realyz,', ID + 'Inter-Regular.otf', False, [(25.9, 31.4)]),
    ('gar', 'H28', (1203, 592, 1342, 640), 'Re@lys', 'Realyz', ID + 'Inter-SemiBold.otf', False, [(26.8, 31.4)]),
    ('corr', 'H46', (1530, 893, 1632, 930), 'Re@lys', 'Realyz', ID + 'Inter-Medium.otf', False, [(40.5, 49.4)]),
    ('taxa', 'H83', (1552, 792, 1660, 830), 'Re@lys', 'Realyz', ID + 'Inter-Regular.otf', False, [(80.4, 85.4)]),
]


def ink(im, th):
    a = np.asarray(im.convert('L')).astype(int)
    m = a > th
    ys, xs = np.where(m)
    return (xs.min(), ys.min(), xs.max(), ys.max()) if len(xs) else None


def render(word, font, track, fill=(255, 255, 255, 255)):
    # desenha letra a letra (com espaçamento) a partir de x=40, linha de base y=200
    im = Image.new('RGBA', (1600, 300), (0, 0, 0, 0)); d = ImageDraw.Draw(im); x = 40
    for ch in word:
        d.text((x, 200), ch, font=font, fill=fill, anchor='ls')
        x += font.getlength(ch) + track
    return im


def medir(item):
    n, ref, box, old, new, ff, spaced, _ = item
    fr = Image.open(REF[ref]).convert('RGB')
    crop = fr.crop(box)
    a = np.asarray(crop.convert('L')).astype(int)
    bg = np.median(np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]))
    th = bg + (a.max() - bg) * 0.45
    b = ink(crop, th)
    x0, y0, x1, y1 = b[0] + box[0], b[1] + box[1], b[2] + box[0], b[3] + box[1]
    rgb = np.asarray(crop)[np.asarray(crop.convert('L')) > a.max() - 25].reshape(-1, 3)
    cor = tuple(int(v) for v in np.median(rgb, 0)) if len(rgb) else (200, 200, 200)
    W, Hh = x1 - x0 + 1, y1 - y0 + 1
    best = None
    for size in np.arange(8, 60, 0.5):
        f = ImageFont.truetype(ff, size)
        tracks = np.arange(0, 14, 0.25) if spaced else [0]
        for tr in tracks:
            r = render(old, f, tr)
            bb = ink(r, 100)
            if not bb: continue
            w, h = bb[2] - bb[0] + 1, bb[3] - bb[1] + 1
            err = abs(w - W) + abs(h - Hh) * 2
            if best is None or err < best[0]: best = (err, size, tr, bb)
    err, size, tr, bb = best
    # linha de base: o topo da tinta do original fica em y0
    base = y0 + (200 - bb[1])
    left = x0 - (bb[0] - 40)
    if n == 'pix': base += 3  # a medida pegou o topo do "l"; desce para a linha das outras palavras
    return dict(n=n, box=(x0, y0, x1, y1), cor=cor, size=size, track=tr, base=base, left=left, font=ff, new=new, err=err, win=item[7])


def overlay_png(m, scale, ox, oy, path, W, H):
    f = ImageFont.truetype(m['font'], m['size'] * scale)
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    x = ox + m['left'] * scale; y = oy + m['base'] * scale
    for ch in m['new']:
        d.text((x, y), ch, font=f, fill=m['cor'] + (255,), anchor='ls')
        x += f.getlength(ch) + m['track'] * scale
    bb = im.getbbox()
    im.crop(bb).save(path)
    return bb


def filtro(medidas, scale, ox, oy, W, H, tag):
    chain = []; ins = []; k = 1
    for m in medidas:
        x0, y0, x1, y1 = m['box']
        # caixa do delogo (com folga), convertida para este formato
        p = 3
        X0 = int(ox + (x0 - p) * scale); Y0 = int(oy + (y0 - p) * scale)
        X1 = int(ox + (x1 + p) * scale) + 1; Y1 = int(oy + (y1 + p) * scale) + 1
        en = '+'.join(f'between(t,{a},{b})' for a, b in m['win'])
        chain.append(f"delogo=x={X0}:y={Y0}:w={X1 - X0}:h={Y1 - Y0}:show=0:enable='{en}'")
        png = f'ov_{tag}_{m["n"]}.png'
        bb = overlay_png(m, scale, ox, oy, png, W, H)
        ins.append((png, bb, en))
    fc = '[0:v]' + ','.join(chain) + '[d0]'
    last = 'd0'
    for i, (png, bb, en) in enumerate(ins):
        fc += f";[{i + 1}:v]format=rgba[t{i}];[{last}][t{i}]overlay={bb[0]}:{bb[1]}:enable='{en}'[o{i}]"
        last = f'o{i}'
    return fc, [p for p, _, _ in ins], last


if __name__ == '__main__':
    ms = [medir(it) for it in ITENS]
    for m in ms: print(m['n'], 'erro', m['err'], 'tam', m['size'], 'esp', m['track'], 'cor', m['cor'])
    modos = {'h': ('old_apresentacao-horizontal.mp4', 1.0, 0, 0, 1920, 1080), 'v': ('old_apresentacao.mp4', 1040 / 1920, 20, 700, 1080, 1920)}
    for md in (sys.argv[1:] or ['h', 'v']):
        src, s, ox, oy, W, H = modos[md]
        fc, pngs, last = filtro(ms, s, ox, oy, W, H, md)
        cmd = ['ffmpeg', '-v', 'error', '-y', '-i', src] + sum((['-loop', '1', '-i', p] for p in pngs), []) + \
              ['-filter_complex', fc, '-map', f'[{last}]', '-map', '0:a', '-shortest', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'copy', f'fix_{md}.tmp.mp4']
        r = subprocess.run(cmd, capture_output=True, text=True)
        if r.returncode: print(r.stderr[-1500:]); sys.exit(1)
        subprocess.run(['mv', f'fix_{md}.tmp.mp4', f'fix_{md}.mp4'])
        print('pronto', md)
