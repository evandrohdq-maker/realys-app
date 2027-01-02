#!/usr/bin/env bash
# Atualização automática do servidor (roda a cada 5 minutos pelo timer realys-auto-update).
# Só atualiza quando tem versão nova no GitHub E os testes do servidor passam nessa versão.
# Antes de trocar: backup do banco. Depois: confere se o servidor respondeu; se não, volta para a
# versão anterior sozinho. Tudo fica registrado em /var/log/realys-auto-update.log.
set -uo pipefail
REPO=/opt/realys
LOG=/var/log/realys-auto-update.log
exec 9>/run/realys-auto-update.lock
flock -n 9 || exit 0
log() { echo "$(date '+%Y-%m-%d %H:%M:%S') $*" >> "$LOG"; }

# Disco quase cheio (menos de 15% livre): em 01/01/2027 ele encheu com 14 cópias das mídias e o banco parou de gravar. Solta só o que
# é cópia velha, sempre deixando as 2 cópias de mídia e as 6 do banco mais novas. Nunca mexe nos dados em uso.
install -m 755 "$REPO/server/deploy/backup.sh" /usr/local/bin/realys-backup 2>/dev/null || true
LIVRE=$(df --output=pcent / | tail -1 | tr -dc '0-9'); LIVRE=$((100 - ${LIVRE:-0}))
if [ "$LIVRE" -lt 15 ]; then
  ls -1t /var/backups/realys/media-*.tar.gz 2>/dev/null | tail -n +3 | xargs -r rm -f
  ls -1t /var/backups/realys/realys-*.db 2>/dev/null | tail -n +7 | xargs -r rm -f
  rm -rf "$REPO/www/site.velho"
  journalctl --vacuum-size=200M >/dev/null 2>&1 || true
  log "disco com ${LIVRE}% livre: cópias velhas retiradas ($(df -h --output=avail / | tail -1 | tr -d ' ') livres agora)"
fi

# APK e site mais novos do GitHub para este servidor (não depende de ter versão nova do servidor).
bash "$REPO/server/deploy/publicar-site.sh" >/dev/null 2>&1 || true

# Editor de vídeo e conversão de WAV/vídeo: precisa do ffmpeg e da letra dos textos (instala UMA vez).
if ! command -v ffmpeg >/dev/null 2>&1; then
  log "instalando ffmpeg (editor de vídeo e conversão de WAV)"
  DEBIAN_FRONTEND=noninteractive apt-get install -y ffmpeg fonts-dejavu-core >> "$LOG" 2>&1 || log "ffmpeg não instalou"
fi
# Envio de música de estúdio (WAV até 150 MB): a porta de entrada (Caddy) aceita até 200 MB.
if [ -f /etc/caddy/Caddyfile ] && grep -q 'max_size 64MB' /etc/caddy/Caddyfile; then
  sed -i 's/max_size 64MB/max_size 200MB/' /etc/caddy/Caddyfile && systemctl reload caddy && log "limite de envio do Caddy: 200 MB"
fi

# IA própria do Realyz (atendente e parecer de fake news): instala UMA vez, sozinha, em segundo plano,
# se ainda não estiver ligada no .env e a máquina tiver memória e disco. Sem isso, a "IA leve" segue valendo.
ENVF="$REPO/server/.env"
if [ -f "$ENVF" ] && ! grep -q '^IA_URL=' "$ENVF" && [ ! -f /var/lib/realys/ia-tentada ]; then
  MEM_MB=$(awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo)
  DISCO_GB=$(df -BG --output=avail / | tail -1 | tr -dc '0-9')
  MODELO=""
  [ "$MEM_MB" -ge 7000 ] && MODELO="qwen2.5:3b"
  [ -z "$MODELO" ] && [ "$MEM_MB" -ge 3500 ] && MODELO="qwen2.5:1.5b"
  if [ -n "$MODELO" ] && [ "${DISCO_GB:-0}" -ge 8 ]; then
    mkdir -p /var/lib/realys && touch /var/lib/realys/ia-tentada
    log "instalando a IA do Realyz ($MODELO, memória ${MEM_MB} MB) em segundo plano"
    setsid nohup bash -c "
      if bash '$REPO/server/deploy/ia.sh' '$MODELO' >> /var/log/realys-ia.log 2>&1; then
        printf '\nIA_URL=http://127.0.0.1:11434\nIA_MODEL=$MODELO\n' >> '$ENVF'
        systemctl restart realys
        echo \"\$(date '+%Y-%m-%d %H:%M:%S') IA do Realyz ligada ($MODELO)\" >> '$LOG'
      else
        echo \"\$(date '+%Y-%m-%d %H:%M:%S') a IA não instalou (veja /var/log/realys-ia.log)\" >> '$LOG'
      fi" >/dev/null 2>&1 < /dev/null &
  else
    mkdir -p /var/lib/realys && touch /var/lib/realys/ia-tentada
    log "IA do Realyz não instalada: memória ${MEM_MB} MB ou disco ${DISCO_GB} GB insuficiente (segue a IA leve)"
  fi
fi

# Taxas reais (30/11/2026): comissão de Loja e Comida em 10% (antes 0 na fase de testes). Uma vez só.
# E, quando houver como receber Pix (API do banco ou PIX_CHAVE_MANUAL), desliga os depósitos de teste e
# libera as compras. Sem chave Pix, as compras seguem travadas (não há como o cliente pagar).
if [ -f "$ENVF" ]; then
  MUDOU=0
  if [ ! -f /var/lib/realys/taxas-reais ]; then
    sed -i -E 's/^ORDER_FEE_PCT=0$/ORDER_FEE_PCT=10/; s/^FOOD_FEE_PCT=0$/FOOD_FEE_PCT=10/' "$ENVF"
    mkdir -p /var/lib/realys && touch /var/lib/realys/taxas-reais && MUDOU=1 && log "taxas reais ligadas: Loja 10%, Comida 10%"
  fi
  if grep -qE '^(PIX_CHAVE_MANUAL|PIX_CLIENT_ID)=.+' "$ENVF" && grep -qE '^(TEST_DEPOSITS=true|COMPRAS_LIBERADAS=false)$' "$ENVF"; then
    sed -i -E 's/^TEST_DEPOSITS=true$/TEST_DEPOSITS=false/; s/^COMPRAS_LIBERADAS=false$/COMPRAS_LIBERADAS=true/' "$ENVF"
    MUDOU=1 && log "Pix configurado: depósitos de teste desligados e compras liberadas"
  fi
  [ "$MUDOU" = 1 ] && systemctl restart realys
fi

git -C "$REPO" fetch -q origin main || { log "sem acesso ao GitHub"; exit 0; }
ATUAL=$(git -C "$REPO" rev-parse HEAD)
NOVA=$(git -C "$REPO" rev-parse origin/main)
[ "$ATUAL" = "$NOVA" ] && exit 0

# Só mudou o site, o app ou o jogo (nada em server/): guarda a versão nova e NÃO reinicia. Reiniciar derruba a conexão de quem está
# jogando ou conversando, e o site e o APK já chegam pelo publicar-site.sh lá em cima.
if git -C "$REPO" diff --quiet "$ATUAL" "$NOVA" -- server package.json package-lock.json 2>/dev/null; then
  git -C "$REPO" merge -q --ff-only "$NOVA" && log "versão $(git -C "$REPO" log -1 --format='%h %s') sem mudança no servidor: não reiniciou" && exit 0
  log "não deu para avançar para $NOVA (mudança local no servidor?)"
  exit 1
fi

# Versão que já falhou nos testes não é testada de novo a cada 5 minutos: em 01/01/2027 isso ficou rodando das 02h46 às 16h50 e gastava
# o processador de quem estava jogando. Ela só ganha outra chance depois de 6 horas; uma versão nova é testada na hora.
FALHOU=/var/lib/realys/teste-falhou
if [ -f "$FALHOU" ] && [ "$(cat "$FALHOU" 2>/dev/null)" = "$NOVA" ] && [ -n "$(find "$FALHOU" -mmin -360 2>/dev/null)" ]; then
  exit 0
fi

# Testa a versão nova numa cópia separada (não mexe no que está no ar).
TESTE=$(mktemp -d /tmp/realys-teste-XXXX)
trap 'git -C "$REPO" worktree remove --force "$TESTE" >/dev/null 2>&1; rm -rf "$TESTE"' EXIT
git -C "$REPO" worktree add -q --detach "$TESTE" "$NOVA" || { log "não deu para preparar o teste de $NOVA"; exit 1; }
# Testes com prioridade baixa (nice/ionice): o servidor no ar continua respondendo rápido para os usuários.
# E com no máximo 40% de um processador: teste nenhum pode pesar no jogo, na voz ou nas lives de quem está no ar.
FREIO=""
if command -v systemd-run >/dev/null 2>&1 && systemd-run --quiet --scope -p CPUQuota=40% true >/dev/null 2>&1; then FREIO="systemd-run --quiet --scope -p CPUQuota=40%"; fi
testa() { (cd "$TESTE/server" && $FREIO timeout 2400 nice -n 19 ionice -c3 npm test --silent > /tmp/realys-teste.log 2>&1); }
# Segunda chance: com a máquina ocupada um teste pode cair por demora, não por defeito. Só reprova quem falha duas vezes seguidas.
if ! testa && ! { log "um teste caiu; tentando mais uma vez"; testa; }; then
  mkdir -p /var/lib/realys && echo "$NOVA" > "$FALHOU"
  log "versão $(git -C "$REPO" log -1 --format='%h %s' "$NOVA") NÃO atualizada: testes falharam (veja /tmp/realys-teste.log)"
  exit 1
fi

# Só o banco (rápido); a cópia completa com as mídias é a da madrugada (3h30).
rm -f "$FALHOU"
bash "$REPO/server/deploy/backup-banco.sh" >/dev/null 2>&1 || true
git -C "$REPO" merge -q --ff-only "$NOVA" || { log "não deu para avançar para $NOVA (mudança local no servidor?)"; exit 1; }
chown -R realys:realys "$REPO/server"
# Alguém baixando a atualização do app agora? Espera terminar (até 10 min) antes de reiniciar:
# reiniciar no meio cortava o download e o celular desistia da atualização.
for i in $(seq 1 60); do
  N=$(curl -fsS -m 3 http://127.0.0.1:8080/baixar/ativos 2>/dev/null | grep -oE '[0-9]+' | head -1)
  [ "${N:-0}" -gt 0 ] || break
  [ "$i" = 1 ] && log "esperando $N download(s) do APK terminar antes de reiniciar"
  sleep 10
done
# Equipe dentro de uma masmorra no Realyz Lendas? Espera ela sair (até 40 min): reiniciar no meio tirava gente da equipe antes do chefe.
for i in $(seq 1 240); do
  N=$(curl -fsS -m 3 http://127.0.0.1:8080/health 2>/dev/null | grep -oE '"masmorra":[0-9]+' | grep -oE '[0-9]+')
  [ "${N:-0}" -gt 0 ] || break
  [ "$i" = 1 ] && log "esperando $N jogador(es) sair da masmorra antes de reiniciar"
  sleep 10
done
systemctl restart realys
for i in 1 2 3 4 5 6 7 8 9 10; do
  sleep 3
  if curl -fsS http://127.0.0.1:8080/health >/dev/null 2>&1; then
    log "atualizado: $(git -C "$REPO" log -1 --format='%h %s')"
    exit 0
  fi
done

# Não subiu: volta para a versão que estava funcionando.
log "a versão $NOVA não respondeu; voltando para $ATUAL"
git -C "$REPO" reset -q --hard "$ATUAL"
chown -R realys:realys "$REPO/server"
systemctl restart realys
exit 1
