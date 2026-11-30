// Live de console (PlayStation/Xbox): o console transmite para o YouTube ou a Twitch e o Realyz mostra
// o player oficial deles (embed permitido). Comentários, reações e presentes continuam no Realyz.
// embed: { tipo: 'youtube' | 'twitch', id }
import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';

let WebView = null;
if (Platform.OS !== 'web') {
  try {
    WebView = require('react-native-webview').WebView;
  } catch (e) {}
}

const SITE = 'realyz.com.br';
export function urlDoEmbed(embed, host, mudo) {
  if (!embed) return null;
  if (embed.tipo === 'youtube') return `https://www.youtube.com/embed/${encodeURIComponent(embed.id)}?autoplay=1&playsinline=1&rel=0&modestbranding=1${mudo ? '&mute=1' : ''}`;
  if (embed.tipo === 'twitch') {
    const pais = Array.from(new Set([SITE, `www.${SITE}`, host].filter(Boolean))).map((p) => `&parent=${encodeURIComponent(p)}`).join('');
    return `https://player.twitch.tv/?channel=${encodeURIComponent(embed.id)}${pais}&autoplay=true&muted=${mudo ? 'true' : 'false'}`;
  }
  return null;
}

// mudo: quem transmite vê a própria live sem som (o som já sai do console).
export default function ConsolePlayer({ embed, style, mudo }) {
  if (Platform.OS === 'web') {
    const url = urlDoEmbed(embed, typeof window !== 'undefined' ? window.location.hostname : null, mudo);
    if (!url) return null;
    return (
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, style]}>
        {React.createElement('iframe', {
          src: url,
          allow: 'autoplay; fullscreen; encrypted-media; picture-in-picture',
          allowFullScreen: true,
          style: { border: 0, width: '100%', height: '100%' },
          title: 'Live do console',
        })}
      </View>
    );
  }
  const url = urlDoEmbed(embed, SITE, mudo);
  if (!url || !WebView) return null;
  // O player fica dentro de uma página "do realyz.com.br": a Twitch confere de onde vem (parent).
  const html = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#000}iframe{border:0;width:100%;height:100%}</style></head><body><iframe src="${url}" allow="autoplay; fullscreen; encrypted-media" allowfullscreen></iframe></body></html>`;
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, style]}>
      <WebView source={{ html, baseUrl: `https://${SITE}` }} style={{ flex: 1, backgroundColor: '#000' }} allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false} allowsFullscreenVideo javaScriptEnabled />
    </View>
  );
}
