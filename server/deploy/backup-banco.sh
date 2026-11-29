#!/usr/bin/env bash
# Cópia rápida só do banco (usada antes de cada atualização). A cópia completa, com as mídias,
# é o realys-backup que roda toda madrugada às 3h30.
set -euo pipefail
DATA=/opt/realys/server/data
DEST=/var/backups/realys
mkdir -p "$DEST"
sqlite3 "$DATA/realys.db" ".backup '$DEST/realys-$(date +%Y-%m-%d-%H%M).db'"
find "$DEST" -name 'realys-*.db' -type f -mtime +14 -delete
