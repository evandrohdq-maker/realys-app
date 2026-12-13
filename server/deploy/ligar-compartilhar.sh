#!/usr/bin/env bash
# Links de compartilhar (realyz.com.br/p/... e /u/...): o site passa esses endereços para o servidor
# do Realyz, que monta a página com a prévia (foto, título) para o WhatsApp e as outras redes.
# Roda sozinho no update.sh. Pode rodar à mão também:  bash /opt/realys/server/deploy/ligar-compartilhar.sh
# Seguro: guarda uma cópia do Caddyfile e volta atrás se o Caddy não aceitar a mudança.
set -euo pipefail
CF=/etc/caddy/Caddyfile
[ -f "$CF" ] || { echo "Sem Caddyfile: nada a fazer."; exit 0; }
if grep -q "# realyz-compartilhar" "$CF"; then
  # Já ligados: falta algum endereço novo (/vaga/, /empresas, /m/ música, /clipe/ clipe, /produto/ produto)?
  if grep -q "handle /vaga/\*" "$CF" && grep -q "handle /m/\*" "$CF" && grep -q "handle /clipe/\*" "$CF" && grep -q "handle /produto/\*" "$CF"; then
    echo "✅ Links de compartilhar já ligados."; exit 0
  fi
  cp "$CF" "$CF.antes-links-novos"
  python3 - "$CF" <<'PY'
import sys
p = sys.argv[1]
s = open(p).read()
bloco = "\thandle /u/* {\n\t\treverse_proxy 127.0.0.1:8080\n\t}\n"
extra = ""
for h in ["/vaga/*", "/empresas", "/m/*", "/clipe/*", "/produto/*"]:
    if ("handle " + h + " {") not in s:
        extra += "\thandle " + h + " {\n\t\treverse_proxy 127.0.0.1:8080\n\t}\n"
if extra and bloco in s:
    s = s.replace(bloco, bloco + extra, 1)
    open(p, 'w').write(s)
PY
  if caddy validate --config "$CF" >/dev/null 2>&1; then
    systemctl reload caddy && echo "✅ Links novos (vagas, músicas /m/, clipes /clipe/ e produtos /produto/) ligados em realyz.com.br"
  else
    cp "$CF.antes-links-novos" "$CF"
    echo "⚠️ O Caddy não aceitou a mudança: voltei o Caddyfile como estava."
  fi
  exit 0
fi
grep -q "^realyz.com.br, www.realyz.com.br {" "$CF" || { echo "Site realyz.com.br ainda não está neste servidor (rode ligar-site.sh). Os links usam api.realyz.com.br por enquanto."; exit 0; }
cp "$CF" "$CF.antes-compartilhar"
python3 - "$CF" <<'PY'
import sys
p = sys.argv[1]
linhas = open(p).read().split('\n')
ini = linhas.index('realyz.com.br, www.realyz.com.br {')
fim = next(i for i in range(ini + 1, len(linhas)) if linhas[i] == '}')
novo = '''realyz.com.br, www.realyz.com.br {
	# realyz-compartilhar: /p/ (post) e /u/ (perfil) vêm do servidor, com a prévia do link
	encode gzip
	handle /p/* {
		reverse_proxy 127.0.0.1:8080
	}
	handle /u/* {
		reverse_proxy 127.0.0.1:8080
	}
	handle /vaga/* {
		reverse_proxy 127.0.0.1:8080
	}
	handle /empresas {
		reverse_proxy 127.0.0.1:8080
	}
	handle /m/* {
		reverse_proxy 127.0.0.1:8080
	}
	handle /clipe/* {
		reverse_proxy 127.0.0.1:8080
	}
	handle /produto/* {
		reverse_proxy 127.0.0.1:8080
	}
	handle {
		root * /opt/realys/www/site
		try_files {path} /index.html
		file_server
	}
}'''.split('\n')
open(p, 'w').write('\n'.join(linhas[:ini] + novo + linhas[fim + 1:]))
PY
if caddy validate --config "$CF" >/dev/null 2>&1; then
  systemctl reload caddy && echo "✅ Links de compartilhar ligados em realyz.com.br"
else
  cp "$CF.antes-compartilhar" "$CF"
  echo "⚠️ O Caddy não aceitou a mudança: voltei o Caddyfile como estava."
fi
