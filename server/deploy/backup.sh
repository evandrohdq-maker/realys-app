#!/usr/bin/env bash
# Cópia de segurança do banco e das mídias do Realys, em /var/backups/realys: banco dos últimos 14 dias e as 3 cópias
# mais novas das mídias (14 cópias das mídias encheram o disco em 01/01/2027 e o servidor parou de gravar).
# As velhas só saem depois que a nova terminou inteira.
set -euo pipefail
DATA=${REALYS_DATA:-/opt/realys/server/data}
DEST=${REALYS_BACKUP:-/var/backups/realys}
STAMP=$(date +%Y-%m-%d)
mkdir -p "$DEST"
sqlite3 "$DATA/realys.db" ".backup '$DEST/realys-$STAMP.db'"
rm -f "$DEST"/.media-*.parte
if tar -czf "$DEST/.media-$STAMP.parte" -C "$DATA" media 2>/dev/null; then
  mv -f "$DEST/.media-$STAMP.parte" "$DEST/media-$STAMP.tar.gz"
  { ls -1t "$DEST"/media-*.tar.gz 2>/dev/null || true; } | tail -n +4 | xargs -r rm -f
else
  rm -f "$DEST/.media-$STAMP.parte"
fi
find "$DEST" -name 'realys-*.db' -type f -mtime +14 -delete
