// Entrar com Google no site (realyz.com.br).
//
// Usa o "Fazer login com o Google" oficial (Google Identity Services): o botão é do próprio Google,
// desenhado dentro do espaço do hall. O Google devolve um ID token, que vai para o servidor conferir
// (server/src/google.js). O ID do Google vem do servidor (GET /auth/google/config).
import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { api, serverOn } from './api';

let config = null;
export async function googleConfig() {
  if (config && config.webClientId) return config;
  if (!serverOn()) return { webClientId: null, ligado: false };
  try {
    config = await api('GET', '/auth/google/config');
  } catch (e) {
    config = null;
    return { webClientId: null, ligado: false };
  }
  return config;
}

export const MSG_GOOGLE_DESLIGADO = 'O "Continuar com Google" ainda não foi ligado no servidor do Realyz. Por enquanto, crie a conta com e-mail.';

// No site não há janela nativa: o botão oficial chama onToken direto.
export async function pedirTokenGoogle() {
  throw new Error('No site, use o botão do Google.');
}

let carregando = null;
function carregarGis() {
  if (typeof window === 'undefined') return Promise.reject(new Error('sem navegador'));
  if (window.google && window.google.accounts && window.google.accounts.id) return Promise.resolve(window.google);
  if (carregando) return carregando;
  carregando = new Promise((ok, erro) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.onload = () => ok(window.google);
    s.onerror = () => {
      carregando = null;
      erro(new Error('Não deu para carregar o Google.'));
    };
    document.head.appendChild(s);
  });
  return carregando;
}

const emailDoToken = (t) => {
  try {
    const p = JSON.parse(atob(String(t).split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return p.email ? String(p.email).toLowerCase() : null;
  } catch (e) {
    return null;
  }
};

// Botão oficial do Google. Enquanto carrega (ou se o Google estiver desligado), mostra o "reserva",
// que é o botão desenhado pelo Realyz (ele avisa o que fazer).
export function BotaoGoogleWeb({ onToken, reserva, largura = 360 }) {
  const caixa = useRef(null);
  const [pronto, setPronto] = useState(false);
  const cb = useRef(onToken);
  cb.current = onToken;
  useEffect(() => {
    let vivo = true;
    (async () => {
      const cfg = await googleConfig();
      if (!vivo || !cfg || !cfg.webClientId) return;
      const g = await carregarGis().catch(() => null);
      if (!vivo || !g || !caixa.current) return;
      g.accounts.id.initialize({
        client_id: cfg.webClientId,
        callback: (r) => r && r.credential && cb.current && cb.current({ idToken: r.credential, email: emailDoToken(r.credential) }),
        ux_mode: 'popup',
        auto_select: false,
        cancel_on_tap_outside: true,
      });
      g.accounts.id.renderButton(caixa.current, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', shape: 'rectangular', logo_alignment: 'center', width: Math.min(400, Math.max(240, Math.round(largura))), locale: 'pt-BR' });
      setPronto(true);
    })();
    return () => {
      vivo = false;
    };
  }, [largura]);
  return (
    <View>
      <View ref={caixa} style={{ alignItems: 'center', minHeight: pronto ? 44 : 0 }} />
      {pronto ? null : reserva}
    </View>
  );
}
