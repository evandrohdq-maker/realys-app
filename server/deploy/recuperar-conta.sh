#!/usr/bin/env bash
# Recupera uma conta pelo servidor (para quem não lembra a senha e não tem e-mail cadastrado, como o
# administrador): mostra os administradores, troca a senha e/ou cadastra o e-mail de recuperação.
# Rode na VPS como root:  bash /opt/realys/server/deploy/recuperar-conta.sh
# A senha é digitada por você e não aparece na tela.
set -euo pipefail
cd /opt/realys/server
rodar() { if id realys >/dev/null 2>&1; then runuser -u realys -- node --disable-warning=ExperimentalWarning src/recuperarConta.js "$@"; else node --disable-warning=ExperimentalWarning src/recuperarConta.js "$@"; fi; }
rodar --listar
echo
read -rp "Usuário da conta (ex.: admin), e-mail ou CPF: " LOGIN
read -rp "E-mail para recuperar a senha (Enter para não mudar): " EMAIL
read -rsp "Senha nova, mínimo 8 (não aparece; Enter para não mudar): " SENHA; echo
if [ -n "$SENHA" ]; then
  read -rsp "Repita a senha nova: " SENHA2; echo
  if [ "$SENHA" != "$SENHA2" ]; then echo "❌ As senhas não batem."; exit 1; fi
fi
printf '%s' "$SENHA" | rodar "$LOGIN" "$EMAIL"
unset SENHA SENHA2
