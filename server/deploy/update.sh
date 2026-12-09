#!/usr/bin/env bash
# Atualiza o servidor com a última versão do GitHub (rode na VPS como root):  bash /opt/realys/server/deploy/update.sh
set -euo pipefail
# Tudo entre { } é lido antes de rodar: o git pull pode trocar este arquivo no meio sem bagunçar.
{
# Cópia rápida: só o banco (segundos). As mídias (músicas, fotos, vídeos) ficam para a cópia completa
# da madrugada (cron 3h30, /usr/local/bin/realys-backup) — compactar tudo aqui deixava o update parado minutos.
echo "1/4 Copiando o banco..."
bash /opt/realys/server/deploy/backup-banco.sh || true
echo "2/4 Baixando a versão nova..."
git -C /opt/realys pull --ff-only
# Editor de vídeo e conversão de WAV/vídeo: ffmpeg e a letra dos textos (só na primeira vez).
command -v ffmpeg >/dev/null 2>&1 || DEBIAN_FRONTEND=noninteractive apt-get install -y ffmpeg fonts-dejavu-core || true
# WAV até 150 MB: a porta de entrada (Caddy) aceita até 200 MB.
if [ -f /etc/caddy/Caddyfile ] && grep -q 'max_size 64MB' /etc/caddy/Caddyfile; then sed -i 's/max_size 64MB/max_size 200MB/' /etc/caddy/Caddyfile && systemctl reload caddy; fi
# Links de compartilhar (realyz.com.br/p/ e /u/) passam pelo servidor (só na primeira vez).
bash /opt/realys/server/deploy/ligar-compartilhar.sh || true
echo "3/4 Reiniciando o servidor..."
chown -R realys:realys /opt/realys/server
systemctl restart realys
echo "4/4 Publicando site e APK..."
bash /opt/realys/server/deploy/publicar-site.sh || true
sleep 2
curl -fsS http://127.0.0.1:8080/health && echo " ✅ atualizado"
exit 0
}
