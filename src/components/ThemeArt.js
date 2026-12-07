// Temas futuristas para páginas e para a capa do perfil.
// Não é só uma cor: cada tema junta um degradê, luzes e um desenho (grade, estrelas, feixes, ondas).
// Tudo feito com formas simples do próprio app (sem biblioteca extra e sem imagem), então é leve.
import React, { memo } from 'react';
import { View, StyleSheet, Text } from 'react-native';

// from/to: degradê de cima para baixo · glows: luzes [cor, x%, y%, tamanho] · pattern: desenho por cima
// card/text/muted/line/accent: cores do conteúdo quando o tema é usado como fundo de página
export const FUTURE_THEMES = [
  { key: 'neon', label: 'Neon', from: '#070A1F', to: '#2A0A5E', glows: [['#22D3EE', 82, 12, 190], ['#F0329B', 8, 78, 220]], pattern: 'grid', card: 'rgba(255,255,255,0.09)', text: '#F4F7FF', muted: '#B9C2E6', line: 'rgba(255,255,255,0.16)', accent: '#22D3EE' },
  { key: 'aurora', label: 'Aurora', from: '#04121C', to: '#0B3B3A', glows: [['#34F5C5', 20, 18, 240], ['#7C5CFF', 85, 40, 220], ['#38BDF8', 45, 85, 200]], pattern: 'waves', card: 'rgba(255,255,255,0.09)', text: '#EFFFFA', muted: '#A9D6CC', line: 'rgba(255,255,255,0.15)', accent: '#34F5C5' },
  { key: 'cyber', label: 'Cyber', from: '#050505', to: '#141A12', glows: [['#B6FF3B', 88, 85, 200]], pattern: 'circuit', card: 'rgba(182,255,59,0.07)', text: '#F2FFE0', muted: '#AEBF98', line: 'rgba(182,255,59,0.22)', accent: '#B6FF3B' },
  { key: 'holo', label: 'Holograma', from: '#E9F1FF', to: '#F6E9FF', glows: [['#7DD3FC', 12, 15, 220], ['#F0ABFC', 88, 30, 220], ['#A7F3D0', 50, 90, 220]], pattern: 'beams', card: 'rgba(255,255,255,0.72)', text: '#161A2B', muted: '#535B78', line: 'rgba(22,26,43,0.10)', accent: '#6D5BFF' },
  { key: 'galaxia', label: 'Galáxia', from: '#03030C', to: '#1A1140', glows: [['#8B5CF6', 75, 25, 230], ['#2563EB', 15, 70, 200]], pattern: 'stars', card: 'rgba(255,255,255,0.08)', text: '#F3F0FF', muted: '#B8B2DA', line: 'rgba(255,255,255,0.14)', accent: '#A78BFA' },
  { key: 'ouro', label: 'Ouro digital', from: '#0B0A07', to: '#2A2110', glows: [['#F5C331', 85, 15, 220], ['#946C00', 10, 85, 200]], pattern: 'grid', card: 'rgba(245,195,49,0.08)', text: '#FFF7DF', muted: '#CDBE95', line: 'rgba(245,195,49,0.22)', accent: '#F5C331' },
  // Capas de profissão (dez/2026): cenas futuristas, de anime e gamer, todas desenhadas no app.
  // tags: palavras da profissão que fazem a capa aparecer primeiro nas sugestões.
  { key: 'synthwave', label: 'Synthwave', from: '#12002B', to: '#3B0A4F', glows: [['#FF4FD8', 50, 70, 260], ['#FF9F1C', 50, 60, 120]], pattern: 'synth', card: 'rgba(255,255,255,0.09)', text: '#FFF0FB', muted: '#D9B3E6', line: 'rgba(255,79,216,0.22)', accent: '#FF4FD8', sun: '#FF9F1C', tags: ['music', 'cant', 'dj', 'band', 'artist', 'produtor music', 'danc', 'show'] },
  { key: 'cidade', label: 'Cidade neon', from: '#05060F', to: '#151B3B', glows: [['#22D3EE', 85, 20, 200], ['#F0329B', 15, 30, 200]], pattern: 'skyline', card: 'rgba(255,255,255,0.08)', text: '#F1F6FF', muted: '#B3BEDD', line: 'rgba(34,211,238,0.2)', accent: '#22D3EE', tags: ['criador', 'influenc', 'motorista', 'uber', 'entregador', 'motoboy', 'empres', 'vend', 'comerc', 'corret', 'imob', 'advog', 'contad', 'administr', 'marketing'] },
  { key: 'sakura', label: 'Sakura anime', from: '#1B1030', to: '#4A1E4F', glows: [['#FF9CCB', 78, 30, 230], ['#A78BFA', 12, 80, 200]], pattern: 'sakura', card: 'rgba(255,255,255,0.09)', text: '#FFF2F8', muted: '#E3B9D2', line: 'rgba(255,156,203,0.22)', accent: '#FF9CCB', tags: ['anime', 'otaku', 'cosplay', 'desenh', 'ilustr', 'mang', 'estudant', 'professor', 'escrit', 'poet', 'tatu', 'maqui', 'estet', 'cabel'] },
  { key: 'arcade', label: 'Arcade 8-bit', from: '#0A0F2C', to: '#1B0F3D', glows: [['#FFD23F', 85, 20, 180], ['#3BCEAC', 10, 80, 200]], pattern: 'pixel', card: 'rgba(255,255,255,0.08)', text: '#FFFBEA', muted: '#C9C3E6', line: 'rgba(255,210,63,0.22)', accent: '#FFD23F', tags: ['gamer', 'jog', 'game', 'retro', 'pixel', 'stream'] },
  { key: 'hud', label: 'HUD gamer', from: '#020B10', to: '#06232B', glows: [['#00F0FF', 80, 45, 220]], pattern: 'hud', card: 'rgba(0,240,255,0.07)', text: '#E8FDFF', muted: '#9CC7CF', line: 'rgba(0,240,255,0.22)', accent: '#00F0FF', tags: ['gamer', 'stream', 'esport', 'e-sport', 'fps', 'jog', 'game', 'piloto', 'drone', 'seguran', 'vigil'] },
  { key: 'acao', label: 'Ação anime', from: '#1A0505', to: '#3D0A0A', glows: [['#FF7A1A', 50, 50, 260], ['#FFD000', 50, 50, 110]], pattern: 'speed', card: 'rgba(255,255,255,0.08)', text: '#FFF3EA', muted: '#E6B9A3', line: 'rgba(255,122,26,0.24)', accent: '#FF7A1A', tags: ['atlet', 'esport', 'lut', 'futebol', 'jogador', 'personal', 'academ', 'treinad', 'bomb', 'anime', 'gamer'] },
  { key: 'codigo', label: 'Código', from: '#000A02', to: '#00170A', glows: [['#22FF88', 80, 30, 200]], pattern: 'matrix', card: 'rgba(34,255,136,0.06)', text: '#EAFFF2', muted: '#95C7A9', line: 'rgba(34,255,136,0.2)', accent: '#22FF88', tags: ['program', 'desenvolv', 'dev', 'softw', 'ti', 'tecnolog', 'ia', 'intelig', 'dados', 'hacker', 'ciber', 'sistem', 'suporte', 'rob'] },
  { key: 'batida', label: 'Batida', from: '#07051A', to: '#16083A', glows: [['#8B5CF6', 50, 85, 260], ['#22D3EE', 85, 20, 160]], pattern: 'eq', card: 'rgba(255,255,255,0.08)', text: '#F4F0FF', muted: '#BDB3E6', line: 'rgba(139,92,246,0.22)', accent: '#A78BFA', tags: ['music', 'dj', 'produtor music', 'beatmaker', 'radio', 'locut', 'podcast', 'cant', 'beat', 'audio', 'som'] },
  { key: 'pulso', label: 'Pulso', from: '#02131A', to: '#062E35', glows: [['#2DD4BF', 50, 50, 240]], pattern: 'pulse', card: 'rgba(45,212,191,0.07)', text: '#EAFFFB', muted: '#9CCFC6', line: 'rgba(45,212,191,0.2)', accent: '#2DD4BF', tags: ['saude', 'medic', 'enferm', 'psic', 'fisio', 'dent', 'nutri', 'farmac', 'terap', 'cuidad', 'veterin', 'personal', 'academ'] },
  { key: 'mecha', label: 'Mecha', from: '#0A0D12', to: '#1E2633', glows: [['#FF5A36', 85, 25, 200], ['#38BDF8', 10, 85, 180]], pattern: 'diamond', card: 'rgba(255,255,255,0.07)', text: '#F2F5FA', muted: '#AAB4C4', line: 'rgba(255,90,54,0.22)', accent: '#FF5A36', tags: ['mecan', 'engenh', 'eletric', 'constru', 'pedreir', 'solda', 'marcen', 'funil', 'pint', 'encan', 'tecnic', 'robot', 'industr', 'arquitet'] },
  { key: 'agrotech', label: 'Agro tech', from: '#04140A', to: '#123B1C', glows: [['#F5C331', 50, 62, 240], ['#34D399', 12, 20, 180]], pattern: 'synth', card: 'rgba(255,255,255,0.08)', text: '#F2FFF4', muted: '#A9CBB0', line: 'rgba(52,211,153,0.22)', accent: '#34D399', sun: '#F5C331', tags: ['agro', 'agricult', 'pecu', 'produtor rural', 'fazend', 'veterin', 'agronom', 'jardin', 'paisag', 'campo'] },
];
export const futureTheme = (key) => FUTURE_THEMES.find((t) => t.key === key) || null;

// Capas sugeridas pela profissão (e pela classe do perfil, ex.: gamer). As que combinam vêm
// primeiro; o resto completa a lista para sempre haver opções.
const semAcento = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function capasSugeridas(profissao, extra = []) {
  const txt = ' ' + semAcento([profissao, ...extra].join(' ')) + ' ';
  const pontos = FUTURE_THEMES.map((t, i) => {
    const n = (t.tags || []).filter((tag) => txt.includes(tag.length <= 3 ? ` ${tag}` : tag)).length;
    return { t, n, i };
  });
  const comTag = pontos.filter((x) => x.n > 0).sort((a, b) => b.n - a.n || a.i - b.i).map((x) => x.t.key);
  // Completa com capas que agradam a todos, para sempre haver pelo menos 4 sugestões.
  return [...comTag, ...['cidade', 'synthwave', 'hud', 'sakura', 'galaxia', 'neon'].filter((k) => !comTag.includes(k))];
}

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => {
  const x = hex(a);
  const y = hex(b);
  return `rgb(${Math.round(x[0] + (y[0] - x[0]) * t)},${Math.round(x[1] + (y[1] - x[1]) * t)},${Math.round(x[2] + (y[2] - x[2]) * t)})`;
};
const STEPS = 14;
const range = (n) => Array.from({ length: n }, (_, i) => i);
// Posições fixas das estrelas (sempre iguais, para a tela não "piscar" ao redesenhar).
const STARS = range(34).map((i) => ({ x: (i * 37 + 11) % 100, y: (i * 53 + 7) % 100, s: 1 + (i % 3), o: 0.35 + ((i * 7) % 6) / 10 }));

// Luz suave: círculos um dentro do outro, cada vez mais fortes no centro.
function Glow({ color, x, y, size }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: `${x}%`, top: `${y}%`, width: 0, height: 0 }}>
      {[1, 0.74, 0.5, 0.28].map((k, i) => (
        <View key={i} style={{ position: 'absolute', width: size * k, height: size * k, left: (-size * k) / 2, top: (-size * k) / 2, borderRadius: (size * k) / 2, backgroundColor: color, opacity: 0.07 + i * 0.035 }} />
      ))}
    </View>
  );
}

function Pattern({ kind, color, sun }) {
  if (kind === 'grid' || kind === 'circuit') {
    const o = kind === 'circuit' ? 0.2 : 0.12;
    return (
      <>
        {range(9).map((i) => (
          <View key={'h' + i} style={{ position: 'absolute', left: 0, right: 0, top: `${(i + 1) * 10}%`, height: StyleSheet.hairlineWidth * 2, backgroundColor: color, opacity: o }} />
        ))}
        {range(7).map((i) => (
          <View key={'v' + i} style={{ position: 'absolute', top: 0, bottom: 0, left: `${(i + 1) * 12.5}%`, width: StyleSheet.hairlineWidth * 2, backgroundColor: color, opacity: o }} />
        ))}
        {kind === 'circuit'
          ? range(8).map((i) => (
              <View key={'n' + i} style={{ position: 'absolute', left: `${((i * 3 + 1) % 7 + 1) * 12.5}%`, top: `${((i * 5 + 2) % 9 + 1) * 10}%`, width: 6, height: 6, marginLeft: -3, marginTop: -3, borderRadius: 3, backgroundColor: color, opacity: 0.75 }} />
            ))
          : null}
      </>
    );
  }
  if (kind === 'stars') {
    return (
      <>
        {STARS.map((s, i) => (
          <View key={i} style={{ position: 'absolute', left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, borderRadius: s.s, backgroundColor: '#FFFFFF', opacity: s.o }} />
        ))}
      </>
    );
  }
  if (kind === 'beams') {
    return (
      <>
        {range(5).map((i) => (
          <View key={i} style={{ position: 'absolute', top: '-60%', left: `${i * 24 - 6}%`, width: 26 + i * 6, height: '220%', backgroundColor: '#FFFFFF', opacity: 0.22, transform: [{ rotate: '24deg' }] }} />
        ))}
      </>
    );
  }
  if (kind === 'waves') {
    return (
      <>
        {range(4).map((i) => (
          <View key={i} style={{ position: 'absolute', left: '-25%', width: '150%', height: 220, top: `${18 + i * 20}%`, borderRadius: 220, borderTopWidth: 1.5, borderColor: color, opacity: 0.22 - i * 0.03 }} />
        ))}
      </>
    );
  }
  if (kind === 'synth') return <Synth color={color} sun={sun} />;
  if (kind === 'skyline') return <Skyline color={color} />;
  if (kind === 'sakura') {
    return (
      <>
        <View style={{ position: 'absolute', right: '12%', top: '14%', width: 54, height: 54, borderRadius: 27, backgroundColor: '#FFF1F7', opacity: 0.85 }} />
        {PETALAS.map((p, i) => (
          <View key={i} style={{ position: 'absolute', left: `${p.x}%`, top: `${p.y}%`, width: p.s, height: p.s * 0.62, borderTopLeftRadius: p.s, borderBottomRightRadius: p.s, backgroundColor: i % 3 ? color : '#FFFFFF', opacity: p.o, transform: [{ rotate: `${p.r}deg` }] }} />
        ))}
        <View style={{ position: 'absolute', left: '-5%', top: '8%', width: '45%', height: 3, borderRadius: 2, backgroundColor: '#2A1630', opacity: 0.9, transform: [{ rotate: '14deg' }] }} />
        <View style={{ position: 'absolute', left: '18%', top: '19%', width: '22%', height: 2, borderRadius: 2, backgroundColor: '#2A1630', opacity: 0.9, transform: [{ rotate: '-22deg' }] }} />
      </>
    );
  }
  if (kind === 'pixel') {
    return (
      <>
        {PIXELS.map((p, i) => (
          <View key={i} style={{ position: 'absolute', left: `${p.x}%`, top: `${p.y}%`, width: 9, height: 9, backgroundColor: p.c === 0 ? color : p.c === 1 ? '#3BCEAC' : '#EE4266', opacity: p.o }} />
        ))}
        {/* Barra de vida e coraçõezinhos de 8 bits */}
        <View style={{ position: 'absolute', left: '6%', top: '12%', width: '30%', height: 9, borderWidth: 2, borderColor: '#FFFFFF', opacity: 0.85 }}>
          <View style={{ width: '72%', height: '100%', backgroundColor: '#3BCEAC' }} />
        </View>
        {range(3).map((i) => (
          <Text key={i} style={{ position: 'absolute', left: `${6 + i * 5}%`, top: '20%', color: '#EE4266', fontSize: 11, fontWeight: '900' }}>♥</Text>
        ))}
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '16%', backgroundColor: '#3BCEAC', opacity: 0.35 }} />
      </>
    );
  }
  if (kind === 'hud') {
    const L = (st) => <View style={[{ position: 'absolute', width: 22, height: 22, borderColor: color, opacity: 0.85 }, st]} />;
    return (
      <>
        {range(24).map((i) => (
          <View key={'s' + i} style={{ position: 'absolute', left: 0, right: 0, top: `${i * 4.2}%`, height: 1, backgroundColor: color, opacity: 0.06 }} />
        ))}
        {L({ left: 10, top: 10, borderLeftWidth: 2, borderTopWidth: 2 })}
        {L({ right: 10, top: 10, borderRightWidth: 2, borderTopWidth: 2 })}
        {L({ left: 10, bottom: 10, borderLeftWidth: 2, borderBottomWidth: 2 })}
        {L({ right: 10, bottom: 10, borderRightWidth: 2, borderBottomWidth: 2 })}
        <View style={{ position: 'absolute', right: '16%', top: '50%', width: 0, height: 0 }}>
          <View style={{ position: 'absolute', width: 64, height: 64, left: -32, top: -32, borderRadius: 32, borderWidth: 1.5, borderColor: color, opacity: 0.8 }} />
          <View style={{ position: 'absolute', width: 30, height: 30, left: -15, top: -15, borderRadius: 15, borderWidth: 1, borderColor: color, opacity: 0.6 }} />
          <View style={{ position: 'absolute', width: 90, height: 1.5, left: -45, top: 0, backgroundColor: color, opacity: 0.6 }} />
          <View style={{ position: 'absolute', width: 1.5, height: 90, left: 0, top: -45, backgroundColor: color, opacity: 0.6 }} />
        </View>
        {[70, 45, 85].map((w, i) => (
          <View key={'b' + i} style={{ position: 'absolute', left: '6%', top: `${62 + i * 9}%`, width: `${w * 0.28}%`, height: 4, backgroundColor: color, opacity: 0.55 - i * 0.12 }} />
        ))}
      </>
    );
  }
  if (kind === 'speed') {
    return (
      <View style={{ position: 'absolute', left: '50%', top: '50%', width: 0, height: 0 }}>
        {RAIOS.map((r, i) => (
          <View key={i} style={{ position: 'absolute', left: -r.l / 2, top: -r.w / 2, width: r.l, height: r.w, backgroundColor: i % 4 ? '#FFFFFF' : color, opacity: r.o, transform: [{ rotate: `${r.a}deg` }, { translateX: r.d + r.l / 2 }] }} />
        ))}
      </View>
    );
  }
  if (kind === 'matrix') {
    return (
      <>
        {range(16).map((c) =>
          range(7).map((k) => {
            const y = ((c * 29 + k * 17) % 100);
            return <View key={c + '-' + k} style={{ position: 'absolute', left: `${c * 6.4 + 1}%`, top: `${y}%`, width: 3, height: 7 + ((c + k) % 3) * 4, backgroundColor: color, opacity: 0.12 + ((c * 3 + k * 5) % 7) / 12 }} />;
          })
        )}
      </>
    );
  }
  if (kind === 'eq') {
    return (
      <View style={{ position: 'absolute', left: '4%', right: '4%', bottom: 0, height: '62%', flexDirection: 'row', alignItems: 'flex-end' }}>
        {range(26).map((i) => (
          <View key={i} style={{ flex: 1, marginHorizontal: 1.5, height: `${18 + ((i * 37) % 70) + (i % 5 === 2 ? 12 : 0)}%`, backgroundColor: i % 3 ? color : '#22D3EE', opacity: 0.35 + ((i * 7) % 5) / 10, borderTopLeftRadius: 2, borderTopRightRadius: 2 }} />
        ))}
      </View>
    );
  }
  if (kind === 'pulse') return <Pulso color={color} />;
  if (kind === 'diamond') {
    return (
      <>
        {range(6).map((r) =>
          range(10).map((c) => (
            <View key={r + '-' + c} style={{ position: 'absolute', left: `${c * 11 + (r % 2 ? 5.5 : 0) - 2}%`, top: `${r * 19 - 4}%`, width: 22, height: 22, borderWidth: 1.2, borderColor: (r + c) % 7 === 3 ? color : '#FFFFFF', opacity: (r + c) % 7 === 3 ? 0.75 : 0.1, transform: [{ rotate: '45deg' }] }} />
          ))
        )}
        <View style={{ position: 'absolute', left: 0, right: 0, top: '58%', height: 3, backgroundColor: color, opacity: 0.6 }} />
        <View style={{ position: 'absolute', left: 0, width: '38%', top: '64%', height: 1.5, backgroundColor: color, opacity: 0.4 }} />
      </>
    );
  }
  return null;
}

// Posições fixas (sempre iguais, para a capa não mudar ao redesenhar).
const PETALAS = range(22).map((i) => ({ x: (i * 41 + 9) % 100, y: (i * 61 + 13) % 100, s: 8 + (i % 4) * 3, r: (i * 47) % 180, o: 0.45 + ((i * 3) % 5) / 10 }));
const PIXELS = range(40).map((i) => ({ x: (i * 23 + 5) % 96, y: 30 + ((i * 37) % 52), c: i % 5 === 0 ? 2 : i % 3 === 0 ? 1 : 0, o: 0.25 + ((i * 7) % 6) / 10 }));
const RAIOS = range(36).map((i) => ({ a: i * 10 + ((i * 7) % 5), l: 60 + ((i * 53) % 140), w: 1 + (i % 3), d: 46 + ((i * 29) % 40), o: 0.25 + ((i * 11) % 6) / 10 }));

// Sol de synthwave com listras e chão em grade com perspectiva.
function Synth({ color, sun = '#FF9F1C' }) {
  return (
    <>
      <View style={{ position: 'absolute', left: '50%', top: '22%', width: 0, height: 0 }}>
        <View style={{ position: 'absolute', width: 110, height: 110, left: -55, top: 0, borderRadius: 55, backgroundColor: sun, opacity: 0.95, overflow: 'hidden' }}>
          {range(5).map((i) => (
            <View key={i} style={{ position: 'absolute', left: 0, right: 0, top: 56 + i * 11, height: 3 + i, backgroundColor: '#2A0838', opacity: 0.85 }} />
          ))}
        </View>
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, top: '62%', bottom: 0, overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.35)' }}>
        {[0, 6, 14, 25, 40, 60, 86].map((y, i) => (
          <View key={'h' + i} style={{ position: 'absolute', left: 0, right: 0, top: `${y}%`, height: 1.5, backgroundColor: color, opacity: 0.75 }} />
        ))}
        <View style={{ position: 'absolute', left: '50%', top: 0, width: 0, height: 0 }}>
          {range(13).map((i) => {
            const a = (i - 6) * 13;
            return <View key={'v' + i} style={{ position: 'absolute', left: -0.75, top: -300, width: 1.5, height: 600, backgroundColor: color, opacity: 0.6, transform: [{ rotate: `${a}deg` }] }} />;
          })}
        </View>
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, top: '62%', height: 2, backgroundColor: color, opacity: 0.95 }} />
    </>
  );
}

// Prédios da cidade neon com janelas acesas.
const PREDIOS = range(16).map((i) => ({ w: 5 + ((i * 7) % 5), h: 28 + ((i * 37) % 48), j: (i * 13) % 9 }));
function Skyline({ color }) {
  let x = -2;
  return (
    <>
      {PREDIOS.map((p, i) => {
        const left = x;
        x += p.w + 1.2;
        return (
          <View key={i} style={{ position: 'absolute', left: `${left}%`, width: `${p.w}%`, bottom: 0, height: `${p.h}%`, backgroundColor: '#03040A', borderTopWidth: 1.5, borderColor: i % 3 ? color : '#F0329B' }}>
            {range(6).map((k) => (
              <View key={k} style={{ position: 'absolute', left: `${20 + (k % 2) * 40}%`, top: `${12 + Math.floor(k / 2) * 22}%`, width: 3, height: 3, backgroundColor: (k + p.j) % 3 ? '#FDE68A' : color, opacity: (k + i) % 4 === 0 ? 0 : 0.8 }} />
            ))}
          </View>
        );
      })}
    </>
  );
}

// Linha de batimento (eletrocardiograma) atravessando a capa.
const ECG = [[0, 60], [30, 60], [36, 48], [40, 60], [46, 60], [50, 18], [54, 86], [58, 60], [70, 60], [74, 52], [78, 60], [100, 60]];
function Pulso({ color }) {
  const [box, setBox] = React.useState(null);
  return (
    <View style={StyleSheet.absoluteFill} onLayout={(e) => setBox(e.nativeEvent.layout)}>
      {box
        ? ECG.slice(1).map((p, i) => {
            const a = ECG[i];
            const x1 = (a[0] / 100) * box.width, y1 = (a[1] / 100) * box.height, x2 = (p[0] / 100) * box.width, y2 = (p[1] / 100) * box.height;
            const len = Math.hypot(x2 - x1, y2 - y1);
            const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
            return <View key={i} style={{ position: 'absolute', left: (x1 + x2) / 2 - len / 2, top: (y1 + y2) / 2 - 1.25, width: len, height: 2.5, borderRadius: 2, backgroundColor: color, opacity: 0.9, transform: [{ rotate: `${ang}deg` }] }} />;
          })
        : null}
      {range(5).map((i) => (
        <View key={'g' + i} style={{ position: 'absolute', left: 0, right: 0, top: `${i * 25}%`, height: 1, backgroundColor: color, opacity: 0.08 }} />
      ))}
    </View>
  );
}

// Fundo do tema: ocupa todo o espaço do pai (que precisa ter overflow: 'hidden').
function ThemeArt({ theme, style }) {
  const t = typeof theme === 'string' ? futureTheme(theme) : theme;
  if (!t) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: t.to }, style]}>
      {range(STEPS).map((i) => (
        <View key={i} style={{ flex: 1, backgroundColor: mix(t.from, t.to, i / (STEPS - 1)) }} />
      ))}
      <View style={StyleSheet.absoluteFill}>
        {t.glows.map((g, i) => (
          <Glow key={i} color={g[0]} x={g[1]} y={g[2]} size={g[3]} />
        ))}
        <Pattern kind={t.pattern} color={t.accent} sun={t.sun} />
      </View>
    </View>
  );
}
export default memo(ThemeArt);

// Bolinha de amostra do tema (para os seletores).
export function ThemeSwatch({ theme, size = 34, on, onColor = '#14120E', offColor = '#E6DAC0' }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', borderWidth: on ? 2.5 : 1, borderColor: on ? onColor : offColor }}>
      <ThemeArt theme={theme} />
    </View>
  );
}
