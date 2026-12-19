# Serviço de reconhecimento facial do Realys (roda na GPU, ou na CPU se não houver GPU).
# Fala com o servidor Node (src/biometria/matcher.js) por HTTP local. Contrato:
#   GET  /health    -> { ok, model, device }
#   POST /embed     { image: base64 }  -> { embedding: [512 floats] | null, faces: n }
#   POST /liveness  { image: base64 }  -> { live: bool, score: float }
#   POST /scan      { videos: [b64, b64], photos: [b64, b64] }
#                   -> { live, movement, embedding: [512] | null, faces, multi, cobertura }
#                      multi: mais de um rosto numa foto
#                      cobertura: null, ou 'testa' (boné/chapéu/capuz), 'oculos' (óculos de qualquer tipo), 'mascara' (máscara/mão)
#                   Scan completo: 2 vídeos de 3 s (movimento e prova de vida) + 2 fotos (aproximado e afastado).
#
# Variáveis:
#   BIOMETRIA_PORT          porta (padrão 8091; escute só em 127.0.0.1)
#   BIOMETRIA_MODEL_EMBED   caminho do modelo ONNX de rosto (ex.: um modelo ArcFace de licença comercial)
#   BIOMETRIA_MODEL_LIVE    caminho do modelo ONNX de prova de vida (opcional: sem ele, liveness = recusa)
#   BIOMETRIA_STUB=1        modo de teste: não usa modelo, devolve vetores determinísticos (só para testar a ligação)
#
# O detector de rosto usa o classificador Haar do OpenCV (cv2). Sem cv2 e sem modo stub, o serviço não sobe.
import base64
import hashlib
import io
import json
import os
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

STUB = os.environ.get('BIOMETRIA_STUB') == '1'
PORT = int(os.environ.get('BIOMETRIA_PORT', '8091'))
MODEL_EMBED = os.environ.get('BIOMETRIA_MODEL_EMBED', '')
MODEL_LIVE = os.environ.get('BIOMETRIA_MODEL_LIVE', '')
MOVE_MIN = float(os.environ.get('BIOMETRIA_MOVE_MIN', '1.5'))  # variação média entre quadros (0 a 255) para contar movimento

_embed_sess = None
_live_sess = None
_detector = None
_olhos = None
DEVICE = 'cpu'


def load_models():
    """Carrega os modelos uma vez. Usa GPU (CUDA) se o onnxruntime tiver."""
    global _embed_sess, _live_sess, _detector, _olhos, DEVICE
    if STUB:
        DEVICE = 'stub'
        return
    import cv2
    import onnxruntime as ort
    providers = [p for p in ort.get_available_providers() if p in ('CUDAExecutionProvider', 'CPUExecutionProvider')]
    DEVICE = 'cuda' if 'CUDAExecutionProvider' in providers else 'cpu'
    if not MODEL_EMBED or not os.path.exists(MODEL_EMBED):
        raise SystemExit('BIOMETRIA_MODEL_EMBED aponta para um arquivo que não existe.')
    _embed_sess = ort.InferenceSession(MODEL_EMBED, providers=providers)
    if MODEL_LIVE and os.path.exists(MODEL_LIVE):
        _live_sess = ort.InferenceSession(MODEL_LIVE, providers=providers)
    _detector = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
    _olhos = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_eye.xml')


def decode_image(b64):
    """Base64 -> imagem BGR (OpenCV) ou bytes, se o modo stub estiver ligado."""
    raw = base64.b64decode(b64)
    if STUB:
        return raw
    import cv2
    import numpy as np
    arr = np.frombuffer(raw, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError('imagem inválida')
    return img


def stub_embedding(raw):
    """Vetor de 512 números derivado do conteúdo: mesma imagem, mesmo vetor. Só para testes."""
    h = hashlib.sha512(raw).digest() * 8
    vals = [((b - 127.5) / 127.5) for b in h[:512]]
    norm = sum(v * v for v in vals) ** 0.5 or 1.0
    return [v / norm for v in vals]


def find_face(img):
    import cv2
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    faces = _detector.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(80, 80))
    if len(faces) == 0:
        return None, 0
    x, y, w, h = max(faces, key=lambda f: f[2] * f[3])  # maior rosto
    return (x, y, w, h), len(faces)


def embed(img):
    import cv2
    import numpy as np
    box, n = find_face(img)
    if box is None:
        return None, 0
    x, y, w, h = box
    crop = cv2.resize(img[y:y + h, x:x + w], (112, 112))
    blob = ((crop[:, :, ::-1].astype(np.float32) - 127.5) / 127.5).transpose(2, 0, 1)[None]
    vec = _embed_sess.run(None, {_embed_sess.get_inputs()[0].name: blob})[0][0]
    vec = vec / (np.linalg.norm(vec) or 1.0)
    return vec.tolist(), n


def liveness(img):
    """Prova de vida. Sem modelo de prova de vida, recusa (nunca aprova no escuro)."""
    if _live_sess is None:
        return False, 0.0
    import cv2
    import numpy as np
    box, _ = find_face(img)
    if box is None:
        return False, 0.0
    x, y, w, h = box
    crop = cv2.resize(img[y:y + h, x:x + w], (128, 128))
    blob = (crop[:, :, ::-1].astype(np.float32) / 255.0).transpose(2, 0, 1)[None]
    out = _live_sess.run(None, {_live_sess.get_inputs()[0].name: blob})[0]
    score = float(np.ravel(out)[-1])
    return score >= 0.5, round(score, 4)


# Foto do documento: tem que dar para ler (nítida, boa resolução) e não pode ter reflexo.
# Os limites são de ajuste (variáveis de ambiente); calibrar com documentos reais.
DOC_SHARP_MIN = float(os.environ.get('BIOMETRIA_DOC_SHARP_MIN', '80'))   # variância do Laplaciano
DOC_GLARE_MAX = float(os.environ.get('BIOMETRIA_DOC_GLARE_MAX', '0.03'))  # fração de pixels estourados
DOC_MIN_SIDE = int(os.environ.get('BIOMETRIA_DOC_MIN_SIDE', '600'))       # menor lado, em pixels


def doc_quality(img):
    """Devolve { legivel, motivo }. Recusa com o motivo para o cliente tirar a foto de novo."""
    borrada = 'Foto do documento borrada. Tire de novo, com a câmera parada e boa luz.'
    reflexo = 'Há reflexo sobre o documento. Tire a foto sem luz direta nem flash, em outro ângulo.'
    if STUB:
        if b'DOC-BORRADO' in img:
            return {'legivel': False, 'motivo': borrada}
        if b'DOC-REFLEXO' in img:
            return {'legivel': False, 'motivo': reflexo}
        return {'legivel': True, 'motivo': None}
    import cv2
    import numpy as np
    h, w = img.shape[:2]
    if min(h, w) < DOC_MIN_SIDE:
        return {'legivel': False, 'motivo': 'Foto do documento com resolução baixa. Aproxime o celular e tire de novo.'}
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    if float(cv2.Laplacian(gray, cv2.CV_64F).var()) < DOC_SHARP_MIN:
        return {'legivel': False, 'motivo': borrada}
    if float(np.mean(gray >= 250)) > DOC_GLARE_MAX:
        return {'legivel': False, 'motivo': reflexo}
    return {'legivel': True, 'motivo': None}


# Nada cobrindo o rosto. Mesma ideia do app (src/rostoRegras.js): a pele de referência é a das
# bochechas, logo abaixo dos olhos (ela aparece com boné e com óculos escuros). Compara com ela:
#   nariz (máscara/mão), olhos (óculos escuros ou a ponte de qualquer armação) e testa/aba (boné, chapéu, capuz).
def _ycbcr_patch(img, cx, cy, rw, rh):
    import cv2
    h, w = img.shape[:2]
    x0, x1 = max(0, int(cx - rw / 2)), min(w - 1, int(cx + rw / 2))
    y0, y1 = max(0, int(cy - rh / 2)), min(h - 1, int(cy + rh / 2))
    if x1 - x0 < 2 or y1 - y0 < 2:
        return None
    ycc = cv2.cvtColor(img[y0:y1, x0:x1], cv2.COLOR_BGR2YCrCb).reshape(-1, 3).astype('float32')
    return ycc  # colunas: Y, Cr, Cb


def _parecido(patch, ref):
    import numpy as np
    if patch is None:
        return 0.0
    dc = np.hypot(patch[:, 1] - ref[1], patch[:, 2] - ref[2])
    ok = (dc < 13) & (patch[:, 0] > ref[0] * 0.5) & (patch[:, 0] < ref[0] * 1.7 + 10)
    return float(ok.mean())


LUZ_MINIMA = 30  # abaixo disso não dá para conferir as cores: não recusa por cobertura (culpa da luz, não do rosto)


def _ycc_px(img, x, y):
    b, g, r = [float(v) for v in img[y, x]]
    Y = 0.299 * r + 0.587 * g + 0.114 * b
    return Y, 128 + 0.5 * r - 0.4187 * g - 0.0813 * b, 128 - 0.1687 * r - 0.3313 * g + 0.5 * b  # Y, Cr, Cb


def _eh_pele(img, x, y, ref):
    import numpy as np
    Y, Cr, Cb = _ycc_px(img, x, y)
    return np.hypot(Cr - ref[1], Cb - ref[2]) < 13 and ref[0] * 0.5 < Y < ref[0] * 1.7 + 10


def _ponte_de_oculos(img, mx, my, ux, uy, vx, vy, d, ref_y):
    """Óculos de qualquer tipo: a ponte da armação entre os olhos faz uma linha fina que a pele não tem."""
    h, w = img.shape[:2]
    k = max(2, round(0.05 * d))
    larg = max(3, round(0.18 * d))
    linhas = []
    for t in range(round(-0.2 * d), round(0.12 * d) + 1):
        vals = []
        for o in range(-larg // 2, larg // 2 + 1):
            x, y = round(mx + ux * o + vx * t), round(my + uy * o + vy * t)
            if 0 <= x < w and 0 <= y < h:
                vals.append(_ycc_px(img, x, y)[0])
        linhas.append(sum(vals) / len(vals) if vals else None)
    limite = max(8.0, 0.15 * ref_y)
    for i in range(k, len(linhas) - k):
        m, a, b = linhas[i], linhas[i - k], linhas[i + k]
        if m is None or a is None or b is None:
            continue
        if min(a, b) - m > limite or m - max(a, b) > limite:
            return True
    return False


def _aba_de_bone(img, mx, my, ux, uy, vx, vy, d, ref):
    """Boné em cima da cabeça: a aba corta o alto da testa numa linha bem reta e de borda marcada.
    A linha do cabelo é curva e mais suave. Olha a forma, não a cor."""
    h, w = img.shape[:2]
    passo = max(1, round(d / 120))  # foto grande: não precisa olhar pixel por pixel
    pega = lambda ao, t: (round(mx + ux * ao * d - vx * t), round(my + uy * ao * d - vy * t))
    fim = []
    for ao in (-0.5, -0.25, 0, 0.25, 0.5):
        achou, fora = None, 0
        for t in range(round(0.55 * d), round(1.9 * d) + 1, passo):
            pele = n = 0
            o = -0.04
            while o <= 0.04:
                x, y = pega(ao + o, t)
                if not (0 <= x < w and 0 <= y < h):
                    return False
                n += 1
                pele += 1 if _eh_pele(img, x, y, ref) else 0
                o += passo / d
            if pele / n < 0.5:
                fora += 1
                if fora >= 2:
                    achou = t - passo
                    break
            else:
                fora = 0
        if achou is None:
            return False
        fim.append(achou)
    if not (0.85 <= fim[2] / d <= 1.7):
        return False
    if (max(fim) - min(fim)) / d > 0.05:
        return False
    salto = 0.0
    margem = max(2, round(0.025 * d))
    for i, ao in ((1, -0.25), (2, 0), (3, 0.25)):
        dx_, dy_ = pega(ao, fim[i] - margem)
        px_, py_ = pega(ao, fim[i] + margem + passo)
        if not (0 <= py_ < h):
            return False
        salto += abs(_ycc_px(img, dx_, dy_)[0] - _ycc_px(img, px_, py_)[0]) / 3
    return salto > max(20.0, 0.3 * float(ref[0]))


def cobertura(img):
    """None se o rosto está à mostra; senão 'mascara', 'oculos' ou 'testa'.
    Não existe padrão de cor de pele: tudo é comparado com a pele da própria pessoa (bochechas)."""
    import numpy as np
    box, _ = find_face(img)
    if box is None:
        return None
    x, y, w, h = box
    olhos = []
    if _olhos is not None:
        import cv2
        gray = cv2.cvtColor(img[y:y + h // 2, x:x + w], cv2.COLOR_BGR2GRAY)
        achados = _olhos.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=6, minSize=(max(8, w // 10), max(8, w // 10)))
        achados = sorted(achados, key=lambda e: e[2] * e[3], reverse=True)[:2]
        if len(achados) == 2:
            olhos = sorted([(x + ex + ew / 2, y + ey + eh / 2) for ex, ey, ew, eh in achados])
    achou_olhos = len(olhos) == 2
    if not achou_olhos:  # sem os olhos achados, usa a posição típica no quadro do rosto
        olhos = [(x + 0.3 * w, y + 0.4 * h), (x + 0.7 * w, y + 0.4 * h)]
    (ax, ay), (bx, by) = olhos
    d = float(np.hypot(bx - ax, by - ay))
    if d < 12:
        return None
    ux, uy = (bx - ax) / d, (by - ay) / d
    vx, vy = -uy, ux
    mx, my = (ax + bx) / 2, (ay + by) / 2
    pt = lambda px, py, ab: (px + vx * ab * d, py + vy * ab * d)
    pe = _ycbcr_patch(img, *pt(ax, ay, 0.55), 0.22 * d, 0.2 * d)
    pd = _ycbcr_patch(img, *pt(bx, by, 0.55), 0.22 * d, 0.2 * d)
    if pe is None or pd is None:
        return None
    ref = (np.concatenate([pe, pd])).mean(axis=0)  # Y, Cr, Cb
    if ref[0] < LUZ_MINIMA:
        return None
    if not (ref[1] >= 125 and ref[1] - ref[2] >= 2):  # cor que pele nenhuma tem (pano de máscara)
        return 'mascara'
    if _parecido(_ycbcr_patch(img, *pt(mx, my, 0.55), 0.3 * d, 0.22 * d), ref) < 0.3:
        return 'mascara'
    oe = _ycbcr_patch(img, ax, ay, 0.32 * d, 0.18 * d)
    od = _ycbcr_patch(img, bx, by, 0.32 * d, 0.18 * d)
    if oe is not None and od is not None and (oe[:, 0].mean() + od[:, 0].mean()) / 2 < ref[0] * 0.42:
        return 'oculos'
    if achou_olhos and _ponte_de_oculos(img, mx, my, ux, uy, vx, vy, d, float(ref[0])):
        return 'oculos'
    tx, ty = pt(mx, my, -0.75)
    if ty - 0.12 * d < 0:
        return 'testa'
    if _parecido(_ycbcr_patch(img, tx, ty, 0.6 * d, 0.24 * d), ref) < 0.5:
        return 'testa'
    if achou_olhos and _aba_de_bone(img, mx, my, ux, uy, vx, vy, d, ref):
        return 'testa'
    return None


def read_video_frames(raw, max_frames=12):
    """Quadros em tons de cinza e pequenos, espaçados ao longo do vídeo."""
    import cv2
    import numpy as np
    import tempfile
    # Celular manda MP4; o site (navegador) pode mandar WebM, que começa com a marca EBML 1A 45 DF A3.
    sufixo = '.webm' if raw[:4] == b'\x1a\x45\xdf\xa3' else '.mp4'
    with tempfile.NamedTemporaryFile(suffix=sufixo, delete=True) as f:
        f.write(raw)
        f.flush()
        cap = cv2.VideoCapture(f.name)
        todos = []
        while True:
            ok, fr = cap.read()
            if not ok:
                break
            todos.append(cv2.resize(cv2.cvtColor(fr, cv2.COLOR_BGR2GRAY), (160, 120)).astype(np.float32))
        cap.release()
    if len(todos) <= max_frames:
        return todos
    idx = np.linspace(0, len(todos) - 1, max_frames).astype(int)
    return [todos[i] for i in idx]


def movement_of(raw):
    """Quanto a cena muda de um quadro para o outro. Foto parada na frente da câmera fica perto de zero."""
    import numpy as np
    quadros = read_video_frames(raw)
    if len(quadros) < 2:
        return 0.0
    return float(np.mean([np.mean(np.abs(quadros[i + 1] - quadros[i])) for i in range(len(quadros) - 1)]))


def scan(videos, photos):
    """Scan completo. Sem prova de vida (modelo) o resultado é 'não vivo': nunca aprova no escuro."""
    import numpy as np
    if STUB:
        lives = [b'IMPRESSA' not in p for p in photos]
        mov = [0.0 if b'PARADA' in v else 5.0 for v in videos]
        emb = np.mean([stub_embedding(p) for p in photos], axis=0)
        cob = None
        for marca, motivo in ((b'MASCARA', 'mascara'), (b'OCULOS-ESCUROS', 'oculos'), (b'BONE', 'testa')):
            if any(marca in p for p in photos):
                cob = motivo
                break
        return {'live': all(lives), 'movement': max(mov) >= MOVE_MIN, 'embedding': emb.tolist(), 'faces': len(photos),
                'multi': any(b'DUAS-PESSOAS' in p for p in photos), 'cobertura': cob}
    lives = []
    embs = []
    multi = False  # mais de um rosto em alguma foto: o scan é de uma pessoa só
    cob = None  # algo cobrindo o rosto em alguma foto
    for raw in photos:
        img = decode_image(base64.b64encode(raw).decode())
        if cob is None:
            cob = cobertura(img)
        live, _ = liveness(img)
        lives.append(live)
        e, n = embed(img)
        if n > 1:
            multi = True
        if e:
            embs.append(np.array(e, dtype=np.float32))
    movs = [movement_of(v) for v in videos]
    media = None
    if embs:
        m = np.mean(embs, axis=0)
        media = (m / (np.linalg.norm(m) or 1.0)).tolist()
    return {'live': len(lives) == 2 and all(lives), 'movement': max(movs) >= MOVE_MIN, 'embedding': media, 'faces': len(embs),
            'multi': multi, 'cobertura': cob}


class Handler(BaseHTTPRequestHandler):
    server_version = 'realys-biometria/0.1'

    def log_message(self, fmt, *args):  # log mais curto, no journal do systemd
        sys.stderr.write('%s %s\n' % (self.command, self.path))

    def send_json(self, status, data):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        n = int(self.headers.get('Content-Length', '0'))
        if n > 15 * 1024 * 1024:
            raise ValueError('imagem grande demais')
        return json.loads(self.rfile.read(n) or b'{}')

    def do_GET(self):
        if self.path.rstrip('/') == '/health':
            return self.send_json(200, {'ok': True, 'model': 'stub' if STUB else os.path.basename(MODEL_EMBED), 'device': DEVICE})
        self.send_json(404, {'error': 'não encontrado'})

    def do_POST(self):
        try:
            body = self.read_json()
            if self.path.rstrip('/') == '/scan':
                pass
            else:
                img = decode_image(body['image'])
            if self.path.rstrip('/') == '/embed':
                if STUB:
                    return self.send_json(200, {'embedding': stub_embedding(img), 'faces': 1})
                vec, n = embed(img)
                return self.send_json(200, {'embedding': vec, 'faces': n})
            if self.path.rstrip('/') == '/scan':
                videos = [base64.b64decode(v) for v in body.get('videos', [])]
                photos = [base64.b64decode(p) for p in body.get('photos', [])]
                if len(videos) != 2 or len(photos) != 2:
                    return self.send_json(400, {'error': 'o scan precisa de 2 vídeos e 2 fotos'})
                return self.send_json(200, scan(videos, photos))
            if self.path.rstrip('/') == '/doc-quality':
                return self.send_json(200, doc_quality(img))
            if self.path.rstrip('/') == '/liveness':
                if STUB:
                    impressa = b'FOTO-IMPRESSA' in img
                    return self.send_json(200, {'live': not impressa, 'score': 0.1 if impressa else 0.9})
                live, score = liveness(img)
                return self.send_json(200, {'live': live, 'score': score})
            self.send_json(404, {'error': 'não encontrado'})
        except (ValueError, KeyError, json.JSONDecodeError) as e:
            self.send_json(400, {'error': str(e)})
        except Exception as e:  # erro do modelo: o servidor Node manda para revisão humana
            self.send_json(500, {'error': 'falha no modelo: ' + type(e).__name__})


if __name__ == '__main__':
    load_models()
    srv = ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
    print(f'Serviço biométrico no ar em 127.0.0.1:{PORT} (dispositivo: {DEVICE})', flush=True)
    srv.serve_forever()
