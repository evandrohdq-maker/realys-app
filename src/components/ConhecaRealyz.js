// "Conheça o Realyz": no topo da Community, nas primeiras vezes que a pessoa entra.
// - O vídeo de apresentação (quase 2 min, com música), que abre em tela cheia. É responsivo: em pé no
//   celular (apresentacao.mp4) e deitado no computador ou tablet deitado (apresentacao-horizontal.mp4).
// - O significado do app em slides (arrasta para o lado).
// - "Como funciona": Shop, Food, Serviços e Corridas em abas (src/components/ComoFunciona.js).
// - As notícias da construção do Realyz.
// Depois de fechada no X, fica uma faixa pequena com o vídeo, sempre à vista:
// tocar em "Assistir" abre o vídeo e tocar no resto abre a apresentação completa de novo.
// - Ao lado, o vídeo da Lotus (quase 1 min, com música), também em pé e deitado (lotus.mp4 / lotus-horizontal.mp4).
// Os vídeos e as capas ficam no site (tools/site/paginas → realyz.com.br/apresentacao.mp4 e lotus.mp4).
import React, { useEffect, useState } from 'react';
import { View, TouchableOpacity, ScrollView, StyleSheet, Image, Platform, useWindowDimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../responsive';
import { colors, soft } from '../theme';
import { openMedia } from './MediaViewer';
import { realWidth } from '../webFrame';
import { ComoFuncionaAbas } from './ComoFunciona';

const SITE = 'https://realyz.com.br';
const VIDEO = SITE + '/apresentacao.mp4';
const VIDEO_H = SITE + '/apresentacao-horizontal.mp4';
const CAPA = SITE + '/apresentacao.jpg';
const CAPA_H = SITE + '/apresentacao-horizontal.jpg';
const LOTUS = SITE + '/lotus.mp4';
const LOTUS_H = SITE + '/lotus-horizontal.mp4';
const LOTUS_CAPA = SITE + '/lotus.jpg';
const LOTUS_CAPA_H = SITE + '/lotus-horizontal.jpg';
const KEY = 'realys.conheca.v1';

export const SLIDES = [
  { icon: 'person-circle-outline', t: 'Pessoas reais', x: 'Todo mundo confirma o rosto e o documento no cadastro. Aqui não entra perfil falso.' },
  { icon: 'briefcase-outline', t: 'Negócios reais', x: 'Lojas, restaurantes e prestadores verificados. O pagamento fica protegido até você receber.' },
  { icon: 'git-network-outline', t: 'Todo mundo conectado', x: 'Comida, mercado, lojas, serviços, corridas, imóveis, eventos e cursos num app só.' },
  { icon: 'sync-outline', t: 'Um ciclo de prosperidade', x: 'A loja vende, o motoboy entrega, o fornecedor fornece, o prestador é contratado. Todo mundo cresce junto.' },
  { icon: 'people-outline', t: 'Parcerias mais perto', x: 'Empresas, fornecedores e profissionais se encontram e fecham negócio, com contato protegido pelo Realyz.' },
  { icon: 'school-outline', t: 'Conhecimento que abre portas', x: 'Cursos e aulas de quem faz na prática. Aprender aqui vira trabalho aqui.' },
  { icon: 'phone-portrait-outline', t: 'Trabalho pelo celular', x: 'Você sabe fazer, alguém precisa. Como MEI ou numa vaga, seu talento é encontrado e contratado pelo celular.' },
];

// Notícias da construção do Realyz (as mais novas primeiro).
export const CONSTRUCAO = [
  { quando: 'Novembro de 2026', t: 'Pioneiros em Passo Fundo', x: '150 vagas para as primeiras empresas, prestadores, motoboys e motoristas. O Realyz abre ao público quando todas estiverem preenchidas.' },
  { quando: 'Novembro de 2026', t: 'Conversas com as pétalas da Lotus', x: 'Agora você sabe se a mensagem foi enviada, entregue e lida, mesmo com o app do seu amigo fechado.' },
  { quando: 'Novembro de 2026', t: 'O app funciona sem internet', x: 'O que você já viu fica guardado no celular. Curtidas e mensagens vão sozinhas quando a internet volta.' },
  { quando: 'Novembro de 2026', t: 'Servidor próprio no ar', x: 'Contas, publicações e conversas guardadas no servidor do Realyz, para o celular e para o site.' },
  { quando: 'Novembro de 2026', t: 'Biometria no cadastro', x: 'Confirmação do rosto com o documento: a base de tudo para não ter perfil falso nem golpe.' },
  { quando: 'Novembro de 2026', t: 'Lotus, a assistente', x: 'Diga "Lotus" e peça o que precisa: ela mostra as opções e só confirma quando você mandar.' },
];

export default function ConhecaRealyz() {
  const [mostrar, setMostrar] = useState(false);
  const [tudo, setTudo] = useState(false);
  const { width, height } = useWindowDimensions();
  // Tela deitada e larga (computador, tablet deitado): vídeo deitado. Celular em pé: vídeo em pé.
  // No site a largura fica presa na coluna do meio (760); para saber se a tela é deitada, mede a janela.
  const largTela = Platform.OS === 'web' ? realWidth() : width;
  const deitado = largTela > height && largTela >= 700;
  const slideW = Math.min(300, Math.round(width * 0.72));
  // Computador: as capas ficam deitadas (16:9) e grandes, dividindo a largura da caixa entre os dois
  // vídeos. Celular: as capas em pé, como antes.
  const [caixaW, setCaixaW] = useState(0);
  const capaW = deitado && caixaW ? Math.min(560, Math.floor((caixaW - 16) / 2)) : 132;
  const capaSt = deitado && caixaW ? { width: capaW, height: Math.round((capaW * 9) / 16) } : null;

  useEffect(() => {
    let vivo = true;
    AsyncStorage.getItem(KEY)
      .then((t) => {
        const s = JSON.parse(t || '{}') || {};
        // Piloto: aparece completa para todos até a meta de 150 cadastros (sem limite de aberturas).
        // Só a pessoa que tocar no X vê a faixa pequena no lugar.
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
  // Os dois vídeos lado a lado: apresentação do Realyz e a Lotus.
  const VIDEOS = [
    { capa: CAPA, capaH: CAPA_H, play: assistir, t: 'Entenda o Realyz', x: 'Em 2 minutos', a11y: 'Assistir o vídeo de apresentação do Realyz' },
    { capa: LOTUS_CAPA, capaH: LOTUS_CAPA_H, play: assistirLotus, t: 'Conheça a Lotus', x: 'A assistente de voz', a11y: 'Assistir o vídeo da Lotus' },
  ];
  if (!mostrar)
    return (
      <TouchableOpacity style={[st.mini, soft]} onPress={() => setMostrar(true)} activeOpacity={0.85} accessibilityLabel="Abrir a apresentação do Realyz">
        <TouchableOpacity onPress={assistir} style={st.miniPlay} accessibilityLabel="Assistir o vídeo de apresentação do Realyz">
          <Ionicons name="play" size={16} color={colors.onPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text numberOfLines={1} style={st.miniT}>Entenda o Realyz em 2 minutos</Text>
          <Text numberOfLines={1} style={st.miniS}>Vídeos do Realyz e da Lotus</Text>
        </View>
        <Ionicons name="chevron-down" size={18} color={colors.muted} />
      </TouchableOpacity>
    );

  const fechar = () => {
    setMostrar(false);
    AsyncStorage.getItem(KEY)
      .then((t) => AsyncStorage.setItem(KEY, JSON.stringify({ ...(JSON.parse(t || '{}') || {}), fechado: true })))
      .catch(() => {});
  };
  const noticias = tudo ? CONSTRUCAO : CONSTRUCAO.slice(0, 3);

  return (
    <View style={[st.box, soft]}>
      {/* Bem-vindo centralizado; o X fica no canto. */}
      <View style={st.topo}>
        <Text style={st.kicker}>Bem-vindo ao Realyz</Text>
        <TouchableOpacity onPress={fechar} hitSlop={10} style={st.fechar} accessibilityLabel="Fechar a apresentação">
          <Ionicons name="close" size={20} color={colors.muted} />
        </TouchableOpacity>
      </View>

      {/* Vídeos: apresentação do Realyz e, ao lado, a Lotus */}
      <View style={st.videos} onLayout={(e) => setCaixaW(e.nativeEvent.layout.width)}>
        {VIDEOS.map((v, i) => (
          <TouchableOpacity key={v.t} style={[st.videoItem, capaSt && { width: capaW, marginHorizontal: 0, marginLeft: i ? 16 : 0 }]} onPress={v.play} activeOpacity={0.9} accessibilityLabel={v.a11y}>
            {/* O botão Assistir fica em cima do vídeo. */}
            <View>
              <Image source={{ uri: capaSt ? v.capaH : v.capa }} style={[st.capa, capaSt]} resizeMode="cover" />
              <View style={st.capaVeu} pointerEvents="none">
                <View style={[st.play, capaSt && st.playDesk]}>
                  <Ionicons name="play" size={capaSt ? 20 : 16} color={colors.onPrimary} />
                  <Text style={[st.playT, capaSt && { fontSize: 15 }]}>Assistir</Text>
                </View>
              </View>
            </View>
            <Text numberOfLines={1} style={[st.videoT, capaSt && { fontSize: 16.5 }]}>{v.t}</Text>
            <Text numberOfLines={1} style={st.videoX}>{v.x}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Significado do app em slides */}
      <Text style={st.secao}>O que é o Realyz</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={slideW + 10} decelerationRate="fast" style={{ marginHorizontal: -14 }} contentContainerStyle={{ paddingHorizontal: 14 }}>
        {SLIDES.map((s, i) => (
          <View key={s.t} style={[st.slide, { width: slideW }, i === SLIDES.length - 1 && { marginRight: 0 }]}>
            <View style={st.slideTopo}>
              <View style={st.icone}>
                <Ionicons name={s.icon} size={20} color={colors.gold} />
              </View>
              <Text style={st.slideN}>{i + 1}/{SLIDES.length}</Text>
            </View>
            <Text style={st.slideT}>{s.t}</Text>
            <Text style={st.slideX}>{s.x}</Text>
          </View>
        ))}
      </ScrollView>

      {/* Como funciona: informações úteis de cada parte do app */}
      <Text style={st.secao}>Como funciona</Text>
      <ComoFuncionaAbas />

      {/* Notícias da construção */}
      <Text style={st.secao}>A construção do Realyz</Text>
      {noticias.map((n, i) => (
        <View key={n.t} style={st.noticia}>
          <View style={st.linhaTempo}>
            <View style={st.bolinha} />
            {i < noticias.length - 1 ? <View style={st.traco} /> : null}
          </View>
          <View style={{ flex: 1, paddingBottom: 12 }}>
            <Text style={st.quando}>{n.quando}</Text>
            <Text style={st.nT}>{n.t}</Text>
            <Text style={st.texto}>{n.x}</Text>
          </View>
        </View>
      ))}
      <View style={st.rodape}>
        <TouchableOpacity onPress={() => setTudo((v) => !v)} hitSlop={8}>
          <Text style={st.link}>{tudo ? 'Ver menos' : `Ver todas (${CONSTRUCAO.length})`}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={fechar} hitSlop={8}>
          <Text style={[st.link, { color: colors.muted }]}>Já conheço o Realyz</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  mini: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10, marginTop: 10, marginBottom: 6 },
  miniPlay: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  miniT: { color: colors.text, fontWeight: '700', fontSize: 14 },
  miniS: { color: colors.muted, fontSize: 12, marginTop: 1 },
  box: { backgroundColor: colors.card, borderRadius: 20, padding: 14, marginTop: 10, marginBottom: 6 },
  topo: { alignItems: 'center', justifyContent: 'center', marginBottom: 10, minHeight: 22 },
  fechar: { position: 'absolute', right: 0, top: 0 },
  kicker: { color: colors.primaryDark, fontWeight: '800', fontSize: 12.5, letterSpacing: 0.5, textTransform: 'uppercase', textAlign: 'center' },
  videos: { flexDirection: 'row', justifyContent: 'center' },
  videoItem: { width: 132, marginHorizontal: 10, alignItems: 'center' },
  capa: { width: 132, height: 235, borderRadius: 14, backgroundColor: colors.dark },
  videoT: { color: colors.text, fontWeight: '800', fontSize: 14.5, marginTop: 8, textAlign: 'center' },
  videoX: { color: colors.muted, fontSize: 12.5, marginTop: 1, textAlign: 'center' },
  texto: { color: colors.muted, fontSize: 13.5, lineHeight: 19, marginTop: 3 },
  capaVeu: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.18)' },
  play: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 7 },
  playDesk: { borderRadius: 22, paddingHorizontal: 16, paddingVertical: 9 },
  playT: { color: colors.onPrimary, fontWeight: '800', marginLeft: 4, fontSize: 13 },
  secao: { color: colors.text, fontWeight: '800', fontSize: 15, marginTop: 16, marginBottom: 8, textAlign: 'center' },
  slide: { backgroundColor: colors.dark, borderRadius: 16, padding: 16, marginRight: 10, minHeight: 150 },
  slideTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  icone: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  slideN: { color: 'rgba(251,248,241,0.5)', fontSize: 11.5, fontWeight: '700' },
  slideT: { color: colors.gold, fontWeight: '800', fontSize: 17 },
  slideX: { color: '#E9E2D3', fontSize: 13.5, lineHeight: 19, marginTop: 4 },
  noticia: { flexDirection: 'row' },
  linhaTempo: { width: 18, alignItems: 'center' },
  bolinha: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.gold, marginTop: 4 },
  traco: { flex: 1, width: 2, backgroundColor: colors.border, marginTop: 2 },
  quando: { color: colors.primaryDark, fontSize: 11.5, fontWeight: '700' },
  nT: { color: colors.text, fontWeight: '800', fontSize: 14.5, marginTop: 1 },
  rodape: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  link: { color: colors.primaryDark, fontWeight: '800', fontSize: 13 },
});
