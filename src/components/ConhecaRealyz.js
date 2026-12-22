// "Conheça o Realyz": no topo do Início. Apresentação futurista: 4 slides grandes com texto técnico,
// cada um numa galáxia animada (src/components/Galaxia.js), com salto entre elas na troca de slide.
// Embaixo: os vídeos (apresentação e Lotus, em pé no celular e deitados no computador) e, recolhidos,
// "Funcionamento e atualizações". Fechada no X, vira uma faixa pequena que abre de novo.
// Os vídeos e as capas ficam no site (tools/site/paginas → realyz.com.br/apresentacao.mp4 e lotus.mp4).
import React, { useEffect, useRef, useState } from 'react';
import { View, TouchableOpacity, ScrollView, StyleSheet, Image, Platform, useWindowDimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { colors, soft } from '../theme';
import { openMedia } from './MediaViewer';
import { realWidth } from '../webFrame';
import { ComoFuncionaAbas } from './ComoFunciona';
import Galaxia from './Galaxia';
import Brilho from './Brilho';

const SITE = 'https://realyz.com.br';
const VIDEO = SITE + '/apresentacao.mp4';
const VIDEO_H = SITE + '/apresentacao-horizontal.mp4';
const CAPA = SITE + '/apresentacao.jpg';
const CAPA_H = SITE + '/apresentacao-horizontal.jpg';
const LOTUS = SITE + '/lotus.mp4';
const LOTUS_H = SITE + '/lotus-horizontal.mp4';
const LOTUS_CAPA = SITE + '/lotus.jpg';
const LOTUS_CAPA_H = SITE + '/lotus-horizontal.jpg';
// v2: a apresentação nova aparece de novo para todos (mesmo quem fechou a antiga).
const KEY = 'realys.conheca.v2';

// Apresentação em 4 slides grandes, cada um numa galáxia (src/components/Galaxia.js).
export const SLIDES = [
  {
    k: '01 · Identidade',
    t: 'Identidade verificada por biometria',
    x: 'Cada conta passa por prova de vida e comparação facial com o documento oficial. Empresas ficam vinculadas ao CNPJ e a um titular verificado. Uma pessoa, uma conta, zero perfil falso.',
  },
  {
    k: '02 · Transações',
    t: 'Pagamento em custódia',
    x: 'Pix e carteira digital integrados. O valor fica retido até a entrega ou a conclusão do serviço e só então é liberado ao vendedor. Negociação e contato acontecem dentro da plataforma, com registro e garantia.',
  },
  {
    k: '03 · Plataforma',
    t: 'Um ecossistema, uma conta',
    x: 'Rede social, marketplace, delivery, serviços, mobilidade, eventos e mídia sobre a mesma identidade e a mesma carteira. Servidor próprio, sincronização em tempo real e funcionamento offline.',
  },
  {
    k: '04 · Inteligência',
    t: 'Lotus: comando por voz',
    x: 'Assistente de IA que entende pedidos em linguagem natural, busca em todo o ecossistema e prepara a ação. A execução só acontece com a sua confirmação.',
  },
];

// Registro de atualizações (as mais novas primeiro).
export const CONSTRUCAO = [
  { quando: 'Dez 2026', t: 'Integração com a Sympla', x: 'Eventos de produtores importados pela API oficial, com credenciais cifradas e leitura somente dos eventos publicados.' },
  { quando: 'Dez 2026', t: 'Eventos criados por usuários', x: 'Eventos gratuitos com confirmação de presença e moderação automática de texto.' },
  { quando: 'Nov 2026', t: 'Programa Pioneiros', x: 'Piloto em Passo Fundo: 150 vagas para empresas, prestadores, motoboys e motoristas. Abertura ao público ao completar a base.' },
  { quando: 'Nov 2026', t: 'Status de entrega nas conversas', x: 'Confirmação de envio, entrega e leitura em tempo real, inclusive com o app do destinatário fechado.' },
  { quando: 'Nov 2026', t: 'Arquitetura offline-first', x: 'Cache local e fila de sincronização: ações feitas sem internet são enviadas quando a conexão volta.' },
  { quando: 'Nov 2026', t: 'Infraestrutura própria', x: 'Contas, mídia e mensagens em servidor dedicado, o mesmo para o app e para o site.' },
  { quando: 'Nov 2026', t: 'Biometria no cadastro', x: 'Prova de vida e comparação facial com o documento: a base antifraude da plataforma.' },
  { quando: 'Nov 2026', t: 'Lotus', x: 'Assistente de voz com confirmação explícita antes de executar qualquer ação.' },
];

const OURO = '#E3C26F';
const OURO_ESCURO = '#A87E22';

export default function ConhecaRealyz() {
  const [mostrar, setMostrar] = useState(false);
  const [detalhes, setDetalhes] = useState(false);
  const [i, setI] = useState(0);
  const [boxW, setBoxW] = useState(0);
  const pager = useRef(null);
  const { width, height } = useWindowDimensions();
  // Tela deitada e larga (computador, tablet deitado): vídeo deitado. Celular em pé: vídeo em pé.
  const largTela = Platform.OS === 'web' ? realWidth() : width;
  const deitado = largTela > height && largTela >= 700;
  const heroH = deitado ? 380 : Math.min(460, Math.max(380, Math.round(height * 0.55)));

  useEffect(() => {
    let vivo = true;
    AsyncStorage.getItem(KEY)
      .then((t) => {
        const s = JSON.parse(t || '{}') || {};
        // Piloto: aparece para todos até a pessoa tocar no X; depois fica a faixa pequena.
        if (s.fechado) return;
        if (vivo) setMostrar(true);
        AsyncStorage.setItem(KEY, JSON.stringify({ ...s, vezes: (s.vezes || 0) + 1 })).catch(() => {});
      })
      .catch(() => vivo && setMostrar(true));
    return () => {
      vivo = false;
    };
  }, []);
  const assistir = () => openMedia([{ video: deitado ? VIDEO_H : VIDEO, poster: deitado ? CAPA_H : CAPA, title: 'Realyz: estamos chegando em Passo Fundo', sub: 'Pessoas reais. Negócios reais.' }]);
  const assistirLotus = () => openMedia([{ video: deitado ? LOTUS_H : LOTUS, poster: deitado ? LOTUS_CAPA_H : LOTUS_CAPA, title: 'Conheça a Lotus', sub: 'A assistente do Realyz. É só dizer “Lotus”.' }]);
  const ir = (n) => {
    const alvo = Math.max(0, Math.min(SLIDES.length - 1, n));
    setI(alvo);
    if (pager.current && boxW) pager.current.scrollTo({ x: alvo * boxW, animated: true });
  };

  if (!mostrar)
    return (
      <TouchableOpacity style={[st.mini, soft]} onPress={() => setMostrar(true)} activeOpacity={0.85} accessibilityLabel="Abrir a apresentação do Realyz">
        <View style={st.miniAstro}>
          <View style={st.miniNucleo} />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text numberOfLines={1} style={st.miniT}>Apresentação do Realyz</Text>
          <Text numberOfLines={1} style={st.miniS}>Identidade, custódia, ecossistema e Lotus</Text>
        </View>
        <TouchableOpacity onPress={assistir} style={st.miniPlay} accessibilityLabel="Assistir o vídeo de apresentação do Realyz"><Brilho radius={17} />
          <Ionicons name="play" size={15} color={colors.onPrimary} />
        </TouchableOpacity>
      </TouchableOpacity>
    );

  const fechar = () => {
    setMostrar(false);
    AsyncStorage.getItem(KEY)
      .then((t) => AsyncStorage.setItem(KEY, JSON.stringify({ ...(JSON.parse(t || '{}') || {}), fechado: true })))
      .catch(() => {});
  };

  return (
    <View style={st.box} onLayout={(e) => setBoxW(Math.round(e.nativeEvent.layout.width))}>
      {/* Slides grandes sobre a galáxia; arrasta para o lado ou usa as setas. */}
      <View style={{ height: heroH }}>
        {boxW ? <Galaxia indice={i} width={boxW} height={heroH} /> : null}
        {/* Escurece embaixo, atrás do texto (degradê preto feito com faixas), para a letra branca aparecer. */}
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end' }]}>
          {[0.1, 0.2, 0.32, 0.45, 0.58, 0.68].map((o, n) => (
            <View key={n} style={{ height: heroH * 0.09, backgroundColor: `rgba(4,5,10,${o})` }} />
          ))}
        </View>
        <ScrollView
          ref={pager}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => boxW && setI(Math.round(e.nativeEvent.contentOffset.x / boxW))}
          scrollEventThrottle={16}
          style={StyleSheet.absoluteFill}
        >
          {SLIDES.map((s) => (
            <View key={s.k} style={[st.pagina, { width: boxW || width, height: heroH }]}>
              <Text style={st.kicker}>{s.k}</Text>
              <Text style={[st.titulo, deitado && { fontSize: 30, lineHeight: 36 }]}>{s.t}</Text>
              <Text style={[st.texto, deitado && { fontSize: 15.5, lineHeight: 23, maxWidth: 620 }]}>{s.x}</Text>
            </View>
          ))}
        </ScrollView>

        <View style={st.topo} pointerEvents="box-none">
          <Text style={st.marca}>REALYZ</Text>
          <TouchableOpacity onPress={fechar} hitSlop={10} style={st.fechar} accessibilityLabel="Fechar a apresentação">
            <Ionicons name="close" size={20} color="rgba(255,255,255,0.8)" />
          </TouchableOpacity>
        </View>

        <View style={st.controles} pointerEvents="box-none">
          <TouchableOpacity onPress={() => ir(i - 1)} disabled={i === 0} style={[st.seta, i === 0 && { opacity: 0.3 }]} accessibilityLabel="Slide anterior">
            <Ionicons name="chevron-back" size={18} color="#fff" />
          </TouchableOpacity>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {SLIDES.map((s, n) => (
              <TouchableOpacity key={s.k} onPress={() => ir(n)} hitSlop={6} accessibilityLabel={`Ir para ${s.t}`}>
                <View style={[st.ponto, n === i && st.pontoOn]} />
              </TouchableOpacity>
            ))}
          </View>
          {i < SLIDES.length - 1 ? (
            <TouchableOpacity onPress={() => ir(i + 1)} style={st.seta} accessibilityLabel="Próximo slide">
              <Ionicons name="chevron-forward" size={18} color="#fff" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={fechar} style={st.entrar} accessibilityLabel="Começar a usar o Realyz"><Brilho radius={18} />
              <Text style={st.entrarT}>Começar</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Vídeos e detalhes técnicos */}
      <View style={st.base}>
        <View style={{ flexDirection: 'row' }}>
          <TouchableOpacity style={[st.video, { marginRight: 8 }]} onPress={assistir} accessibilityLabel="Assistir o vídeo de apresentação do Realyz">
            <Ionicons name="play-circle" size={22} color={OURO_ESCURO} />
            <View style={{ marginLeft: 8, flex: 1 }}>
              <Text style={st.videoT} numberOfLines={1}>Apresentação</Text>
              <Text style={st.videoS} numberOfLines={1}>Vídeo · 2 min</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={st.video} onPress={assistirLotus} accessibilityLabel="Assistir o vídeo da Lotus">
            <Ionicons name="mic-circle" size={22} color={OURO_ESCURO} />
            <View style={{ marginLeft: 8, flex: 1 }}>
              <Text style={st.videoT} numberOfLines={1}>Lotus</Text>
              <Text style={st.videoS} numberOfLines={1}>Vídeo · 1 min</Text>
            </View>
          </TouchableOpacity>
        </View>
        <TouchableOpacity onPress={() => setDetalhes((v) => !v)} style={st.detalhesBotao} accessibilityLabel="Ver funcionamento e atualizações">
          <Text style={st.detalhesT}>{detalhes ? 'Ocultar detalhes' : 'Funcionamento e atualizações'}</Text>
          <Ionicons name={detalhes ? 'chevron-up' : 'chevron-down'} size={16} color={OURO_ESCURO} />
        </TouchableOpacity>
        {detalhes ? (
          <View style={st.detalhes}>
            <Text style={st.secao}>Funcionamento por módulo</Text>
            <ComoFuncionaAbas />
            <Text style={st.secao}>Atualizações</Text>
            {CONSTRUCAO.map((n) => (
              <View key={n.t} style={st.noticia}>
                <Text style={st.quando}>{n.quando}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={st.nT}>{n.t}</Text>
                  <Text style={st.nX}>{n.x}</Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  mini: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10, marginTop: 10, marginBottom: 6 },
  miniAstro: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#05060B', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(227,194,111,0.5)' },
  miniNucleo: { width: 10, height: 10, borderRadius: 5, backgroundColor: OURO },
  miniPlay: { width: 34, height: 34, borderRadius: 17, backgroundColor: OURO, alignItems: 'center', justifyContent: 'center' },
  miniT: { color: colors.text, fontWeight: '800', fontSize: 14 },
  miniS: { color: colors.muted, fontSize: 12, marginTop: 1 },
  box: { backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', marginTop: 10, marginBottom: 6 },
  topo: { position: 'absolute', left: 0, right: 0, top: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 14 },
  marca: { color: OURO, fontWeight: '900', fontSize: 13, letterSpacing: 4 },
  fechar: { padding: 2 },
  pagina: { justifyContent: 'flex-end', paddingHorizontal: 22, paddingBottom: 66 },
  kicker: { color: OURO, fontWeight: '800', fontSize: 12, letterSpacing: 2, textTransform: 'uppercase' },
  titulo: { color: '#fff', fontWeight: '900', fontSize: 26, lineHeight: 31, marginTop: 6 },
  texto: { color: 'rgba(255,255,255,0.85)', fontSize: 14.5, lineHeight: 21, marginTop: 10 },
  controles: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingBottom: 16 },
  seta: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  ponto: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.35)', marginHorizontal: 4 },
  pontoOn: { width: 22, backgroundColor: OURO },
  entrar: { backgroundColor: OURO, borderRadius: 18, paddingHorizontal: 16, height: 36, alignItems: 'center', justifyContent: 'center' },
  entrarT: { color: '#14120E', fontWeight: '900', fontSize: 13.5 },
  base: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 12, backgroundColor: colors.card },
  video: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardAlt || '#F5EFE2', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10 },
  videoT: { color: colors.text, fontWeight: '800', fontSize: 14 },
  videoS: { color: colors.muted, fontSize: 12 },
  detalhesBotao: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingTop: 12, paddingBottom: 2 },
  detalhesT: { color: OURO_ESCURO, fontWeight: '800', fontSize: 13, marginRight: 4 },
  detalhes: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: 8, marginTop: 10 },
  secao: { color: colors.text, fontWeight: '800', fontSize: 15, marginTop: 6, marginBottom: 8 },
  noticia: { flexDirection: 'row', paddingVertical: 7, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  quando: { width: 64, color: colors.primaryDark, fontSize: 11.5, fontWeight: '800', marginTop: 2 },
  nT: { color: colors.text, fontWeight: '800', fontSize: 14 },
  nX: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 2 },
});
