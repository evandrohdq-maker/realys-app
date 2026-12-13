#!/usr/bin/env bash
# Passa a servir o site realyz.com.br DESTE servidor (no lugar do GitHub Pages). Repositório público:
# não precisa de token. Rode UMA vez, como root:  bash /opt/realys/server/deploy/ligar-site.sh
# (Repositório privado: use ligar-github-privado.sh, que faz isto e ainda guarda o token.)
# Depois, troque o DNS no Registro.br (o script mostra o que pôr).
set -euo pipefail
REPO=/opt/realys
mkdir -p /opt/realys/www/site
if ! grep -q "# realyz-site" /etc/caddy/Caddyfile; then
  cat >> /etc/caddy/Caddyfile <<'CADDY'

# realyz-site: o site do Realyz (o mesmo app, no navegador), publicado por deploy/publicar-site.sh
realyz.com.br, www.realyz.com.br {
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
}
CADDY
  caddy validate --config /etc/caddy/Caddyfile >/dev/null && systemctl reload caddy && echo "✅ Caddy pronto para servir realyz.com.br"
else
  echo "✅ Caddy já estava servindo realyz.com.br"
fi
bash "$REPO/server/deploy/publicar-site.sh"
ls /opt/realys/www/site/index.html >/dev/null 2>&1 && echo "✅ site copiado para o servidor" || echo "⏳ site ainda não publicado (sai no próximo envio para a main)"
IP=$(curl -fsS -4 https://ifconfig.me 2>/dev/null || echo 'IP deste servidor')
echo
echo "Agora o DNS (Registro.br › realyz.com.br › DNS › Editar zona):"
echo "  1) Apague as 4 entradas A de realyz.com.br que apontam para 185.199.108-111.153 (GitHub)."
echo "  2) Crie:  A      realyz.com.br  →  $IP"
echo "  3) Crie (ou troque):  CNAME  www  →  realyz.com.br"
echo "Não mexa em api. e video. (já apontam para este servidor)."
echo "Em até 2 h (normalmente 10 a 30 min) o site abre por aqui, com HTTPS automático do Caddy."
