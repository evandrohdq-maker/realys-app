// Aba Negócios (barra de baixo, no lugar do Date): imóveis, veículos e máquinas.
// Comprar ou alugar, com anunciantes verificados. Usa os mesmos anúncios de src/homeData.js
// (os tipos de negócio); hotéis, festas e cursos continuam na página de Anúncios.
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Text } from '../../responsive';
import { Ionicons } from '@expo/vector-icons';
import EmpregosReal from '../../components/Empregos';
import { conectado } from '../../serverShop';
import { useStore } from '../../store';
import { podeTrabalhar, MSG_SEM_CNPJ } from '../../trabalhoApp';
import { colors, soft } from '../../theme';
import { Screen, Photo } from '../../components/ui';
import { SegTabs, ClipStrip } from '../../components/AdKit';
import { NEGOCIO_CLIPS } from '../../adsData';
import { listings, LISTING_KINDS, LISTING_CTA } from '../../homeData';
import { useNegocios, tenhoInteresse } from '../../serverNegocios';
import { ChatModal, VideoCallModal } from './home/Social';
import { AnunciarSheet, MyAds } from '../../components/NegociosAnunciar';
import { SearchBar, GlobalResults } from '../../components/Search';
import { bate } from '../../textMatch';
import NoticiasNegocios from '../../components/NoticiasNegocios';
import { abrirLicitacoes } from '../../components/Licitacoes';
import Brilho from '../../components/Brilho';

// Setores da aba e os tipos de anúncio de cada um ([tipo, nome curto]).
export const NEGOCIOS_GROUPS = [
  { key: 'imoveis', label: 'Imóveis', icon: 'home-outline', kinds: [['imovel-venda', 'Comprar'], ['imovel-aluguel', 'Alugar']] },
  { key: 'veiculos', label: 'Veículos', icon: 'car-sport-outline', kinds: [['veiculo-venda', 'Comprar'], ['carro-aluguel', 'Alugar']] },
  { key: 'maquinas', label: 'Máquinas', icon: 'construct-outline', kinds: [['maquina-venda', 'Comprar'], ['maquina-aluguel', 'Alugar']] },
  { key: 'sociedade', label: 'Sociedade', icon: 'people-circle-outline', kinds: [['socio', 'Procuro sócio'], ['investimento', 'Quero investir']] },
];
// Tipos de anúncio que pertencem à aba Negócios (o App usa para mandar os atalhos para cá).
export const NEGOCIOS_KINDS = NEGOCIOS_GROUPS.flatMap((g) => g.kinds.map((k) => k[0]));
const groupOfKind = (kind) => NEGOCIOS_GROUPS.find((g) => g.kinds.some((k) => k[0] === kind));
const kindLabel = (kind) => (LISTING_KINDS.find((k) => k.key === kind) || { label: '' }).label;

export default function NegociosScreen({ explore, navigate }) {
  const { state, dispatch } = useStore();
  const [group, setGroup] = useState('imoveis');
  const [kind, setKind] = useState('todos'); // 'todos' ou um tipo do setor
  const [chatWith, setChatWith] = useState(null);
  const [videoWith, setVideoWith] = useState(null);
  const [announcing, setAnnouncing] = useState(false);
  const [startups, setStartups] = useState(0); // toque no destaque Startups (abre as notícias de startups)
  // Pesquisa em Negócios: procura em imóveis, veículos e máquinas de uma vez (e no resto do Realyz).
  const [q, setQ] = useState('');
  const [buscou, setBuscou] = useState('');
  const busca = q.trim();

  // Veio do menu ⋮, da busca ou da Lotus (ex.: "imóveis para alugar").
  useEffect(() => {
    if (!explore || explore.tab !== 'bens') return;
    if (explore.group === 'licitacoes') return abrirLicitacoes(explore.aba || 'abertas');
    const g = explore.kind ? groupOfKind(explore.kind) : NEGOCIOS_GROUPS.find((x) => x.key === explore.group);
    if (!g) return;
    setGroup(g.key);
    setKind(explore.kind && g.kinds.some((k) => k[0] === explore.kind) ? explore.kind : 'todos');
  }, [explore]);

  const g = NEGOCIOS_GROUPS.find((x) => x.key === group) || NEGOCIOS_GROUPS[0];
  const kinds = g.kinds.map((k) => k[0]);
  // Conta de verdade: os anúncios reais (de outras pessoas) vêm primeiro; os de exemplo depois.
  const neg = useNegocios(conectado(state));
  const reais = neg ? neg.ads.filter((a) => !a.mine) : [];
  const list = [...reais, ...listings]
    .filter((l) =>
      busca
        ? NEGOCIOS_KINDS.includes(l.kind) && bate(busca, l.title, l.detail, l.place, l.who, l.price, kindLabel(l.kind))
        : kind === 'todos' ? kinds.includes(l.kind) : l.kind === kind
    )
    .sort((a, b) => (b.sponsored ? 1 : 0) - (a.sponsored ? 1 : 0));
  const cta = (l) => l.cta || LISTING_CTA[l.kind] || 'Reservar';

  // Conversa com o anunciante (fica em Comunidade › Mensagens).
  const convs = state.conversations;
  const setConvs = (fn) => dispatch({ type: 'UPDATE_CONVS', fn });
  const openChat = (c) => {
    if (!convs.find((x) => x.contactId === c.id)) setConvs((cs) => [{ id: 'm' + Date.now(), contactId: c.id, unread: 0, messages: [], extra: c }, ...cs]);
    setChatWith(c);
  };
  // "Tenho interesse": o cliente não paga nada. O pedido vai para o anunciante, que libera a
  // conversa (pelo plano mensal dele ou pagando por este contato). Só então a conversa abre.
  const reqOf = (l) => (l.server ? neg && neg.interesses[l.id] && neg.interesses[l.id].status : (state.negRequests || {})[l.id]);
  const contact = (l) => {
    if (l.server) {
      // Anúncio de verdade: o interesse vai para o anunciante; liberada, a conversa é a real do Realyz.
      if (reqOf(l) === 'liberado') return dispatch({ type: 'OPEN_SERVER_CHAT', userId: l.ownerId, name: l.who });
      if (reqOf(l) === 'aguardando') return Alert.alert('Pedido enviado', `${l.who} já recebeu o seu interesse. Assim que liberar a conversa, você recebe o aviso e ela abre aqui.`);
      return tenhoInteresse(l.id)
        .then(() => Alert.alert('Interesse enviado ✅', `${l.who} recebeu o seu pedido. Você não paga nada: quando o anunciante liberar a conversa, você recebe o aviso.`))
        .catch((e) => Alert.alert('Não deu certo', e.message));
    }
    const c = { id: 'adv-' + l.who, name: l.who, status: 'anunciante verificado', photo: `https://picsum.photos/seed/${encodeURIComponent(l.who)}/200/200` };
    if (reqOf(l) === 'liberado') return openChat(c);
    if (reqOf(l) === 'aguardando') return Alert.alert('Pedido enviado', `${l.who} já recebeu o seu interesse. Assim que liberar a conversa, ela abre aqui.`);
    dispatch({ type: 'NEG_REQUEST', listingId: l.id });
    Alert.alert('Interesse enviado ✅', `${l.who} recebeu o seu pedido. Você não paga nada: quando o anunciante liberar a conversa, ela abre aqui e nas suas mensagens.`);
    // Demonstração: o anunciante de exemplo libera a conversa em alguns segundos.
    setTimeout(() => dispatch({ type: 'NEG_REQUEST_OPEN', listingId: l.id }), 6000);
  };
  // Conversa com um interessado no meu anúncio (já liberada).
  const chatLead = (lead) => openChat({ id: 'lead-' + lead.id, name: lead.name, status: 'interessado verificado', photo: `https://picsum.photos/seed/${encodeURIComponent(lead.name)}/200/200` });
  const chatConv = chatWith ? convs.find((c) => c.contactId === chatWith.id) : null;

  const abas = (
        <SegTabs
      items={[...NEGOCIOS_GROUPS, { key: 'empregos', label: 'Empregos', icon: 'briefcase-outline' }]}
      value={group}
      onChange={(k) => {
        setGroup(k);
        setKind('todos');
      }}
    />
  );
  // Empregos (dentro de Negócios): vagas, currículo, convites e as vagas da empresa.
  if (group === 'empregos') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <Screen>
          {abas}
          {conectado(state) ? (
            <EmpregosReal />
          ) : (
            <View style={{ backgroundColor: colors.card, borderRadius: 16, padding: 16, alignItems: 'center' }}>
              <Ionicons name="briefcase-outline" size={28} color={colors.primary} />
              <Text style={{ color: colors.text, fontWeight: '800', marginTop: 6, textAlign: 'center' }}>Entre com a sua conta para ver as vagas reais e ativar o currículo.</Text>
              <Text style={{ color: colors.muted, marginTop: 4, textAlign: 'center' }}>No modo demonstração, as vagas de exemplo ficam em Menu › Trabalho e estudo › Empregos.</Text>
            </View>
          )}
        </Screen>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Screen>
        {abas}
        <SearchBar value={q} onChangeText={(t) => (setQ(t), !t && setBuscou(''))} onSubmit={setBuscou} placeholder="Buscar imóvel, carro, sócio…" voicePrompt="O que você procura em Negócios?" />
        {busca ? (
          <>
            <Text style={{ color: colors.muted, fontSize: 13, marginBottom: 8 }}>{list.length ? `${list.length} anúncio(s) com "${busca}" em imóveis, veículos e máquinas` : `Nenhum anúncio com "${busca}" em Negócios.`}</Text>
            <GlobalResults query={list.length ? '' : buscou || busca} navigate={navigate} title="Achei em outras partes do Realyz" hideEmpty />
          </>
        ) : null}

        {busca ? null : <>
        {/* Destaques: Startups (sociedade, investimento e notícias) e Licitações (governo e órgãos públicos) */}
        <View style={st.destaques}>
          <TouchableOpacity style={st.destaque} activeOpacity={0.85} accessibilityLabel="Startups" onPress={() => { setGroup('sociedade'); setKind('todos'); setStartups((n) => n + 1); }}>
            <Ionicons name="rocket-outline" size={22} color={colors.primaryDark} />
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text numberOfLines={1} style={st.destaqueTit}>Startups</Text>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={st.destaqueSub}>Sócios, investidores e notícias</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={st.destaque} activeOpacity={0.85} accessibilityLabel="Licitações" onPress={() => abrirLicitacoes('abertas')}>
            <Ionicons name="document-text-outline" size={22} color={colors.primaryDark} />
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text numberOfLines={1} style={st.destaqueTit}>Licitações</Text>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={st.destaqueSub}>Vendas para o governo</Text>
            </View>
          </TouchableOpacity>
        </View>
        {/* Notícias importantes: startups, MEI, economia, inovação e negócios da região */}
        <NoticiasNegocios abrirStartups={startups} />
        {/* Comprar ou alugar (só aparece quando o setor tem as duas opções) */}
        {g.kinds.length > 1 ? (
          <View style={st.pills}>
            {[['todos', 'Todos'], ...g.kinds].map(([k, label]) => {
              const on = k === kind;
              return (
                <TouchableOpacity key={k} style={[st.pill, on && st.pillOn]} onPress={() => setKind(k)} activeOpacity={0.85} accessibilityLabel={label}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[st.pillText, on && { color: '#F5C331' }]}>{label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}

        {/* Reels dos anunciantes: só os do setor aberto */}
        <ClipStrip title="🎬 Reels de negócios" clips={NEGOCIO_CLIPS.filter((c) => kinds.includes((listings.find((l) => l.id === c.listingId) || {}).kind))} />

        <TouchableOpacity
          style={st.announce}
          activeOpacity={0.85}
          onPress={() => (podeTrabalhar(state, 'imobiliaria') ? setAnnouncing(true) : Alert.alert('Perfil de trabalho', MSG_SEM_CNPJ('anunciar imóveis, veículos e máquinas')))}
        >
          <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={st.announceText}>Criar anúncio</Text>
        </TouchableOpacity>

        {/* Meus anúncios deste setor, com os interessados */}
        <MyAds kinds={kinds} kindLabel={kindLabel} onChat={chatLead} />
        </>}

        {list.map((l) => (
          <View key={l.id} style={st.ad}>
            <View>
              <Photo uri={l.photo} style={st.adPhoto} fallback={group === 'imoveis' ? '🏠' : group === 'veiculos' ? '🚗' : '🚜'} />
              <View style={st.adKind}>
                <Text style={st.adKindText}>{kindLabel(l.kind)}</Text>
              </View>
              {l.sponsored ? (
                <View style={st.adSponsored}>
                  <Text style={st.adSponsoredText}>Patrocinado</Text>
                </View>
              ) : null}
            </View>
            <View style={{ padding: 12 }}>
              <Text style={st.adPrice}>{l.price}</Text>
              <Text style={st.adTitle}>{l.title}</Text>
              <Text style={st.adDetail}>{l.detail}</Text>
              <View style={st.line}>
                <Ionicons name="location-outline" size={13} color={colors.muted} />
                <Text style={st.adPlace}>{l.place}</Text>
              </View>
              <View style={st.line}>
                <Ionicons name="shield-checkmark" size={13} color={colors.primary} />
                <Text style={st.adWho}>{l.who}</Text>
              </View>
              {/* Rodapé do cartão: um botão em cima do outro, na largura toda */}
              <View style={{ marginTop: 12 }}>
                <TouchableOpacity style={[st.adBtn, st.adBtnMain, reqOf(l) === 'aguardando' && st.adBtnWait]} onPress={() => contact(l)}><Brilho radius={12} />
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[st.adBtnMainText, reqOf(l) === 'aguardando' && { color: colors.text }]}>
                    {reqOf(l) === 'liberado' ? 'Abrir conversa' : reqOf(l) === 'aguardando' ? 'Interesse enviado · aguardando' : 'Tenho interesse'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={[st.adBtn, { marginTop: 8 }]} onPress={() => Alert.alert(cta(l), `Pedido enviado para ${l.who}. A confirmação chega nas suas mensagens.`)}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={st.adBtnText}>{cta(l)}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))}
        {!list.length ? <Text style={st.empty}>Nenhum anúncio aqui ainda.</Text> : null}
      </Screen>

      <ChatModal
        contact={chatWith}
        visible={!!chatWith}
        messages={chatConv ? chatConv.messages : []}
        onClose={() => setChatWith(null)}
        onSend={(msg) => setConvs((cs) => cs.map((c) => (c.contactId === chatWith.id ? { ...c, messages: [...c.messages, msg] } : c)))}
        onVideo={() => setVideoWith(chatWith)}
      />
      <VideoCallModal contact={videoWith} visible={!!videoWith} onClose={() => setVideoWith(null)} />
      <AnunciarSheet visible={announcing} onClose={() => setAnnouncing(false)} kinds={kinds} kindLabel={kindLabel} />
    </View>
  );
}

const st = StyleSheet.create({
  destaques: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  destaque: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 12, borderWidth: 1.5, borderColor: colors.primary },
  destaqueTit: { color: colors.text, fontWeight: '800', fontSize: 15 },
  destaqueSub: { color: colors.muted, fontSize: 11, marginTop: 1 },
  // Comprar / Alugar: seletor único e centralizado (estilo segmentado), a opção escolhida em destaque.
  pills: { flexDirection: 'row', alignSelf: 'center', width: '100%', maxWidth: 380, backgroundColor: colors.cardAlt, borderRadius: 22, padding: 4, marginBottom: 14 },
  pill: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 9, borderRadius: 18 },
  pillOn: { backgroundColor: '#0B1124', shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  pillText: { color: colors.muted, fontWeight: '700', fontSize: 13.5 },
  announce: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 46, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, borderColor: colors.primary, borderStyle: 'dashed', marginBottom: 14 },
  announceText: { color: colors.primaryDark, fontWeight: '700', marginLeft: 8 },
  ad: { backgroundColor: colors.card, borderRadius: 20, overflow: 'hidden', marginBottom: 16, ...soft },
  adPhoto: { width: '100%', height: 170 },
  adKind: { position: 'absolute', left: 10, top: 10, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  adKindText: { color: colors.text, fontSize: 11, fontWeight: '700' },
  adSponsored: { position: 'absolute', right: 10, top: 10, backgroundColor: colors.sponsored, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  adSponsoredText: { color: colors.onPrimary, fontSize: 10, fontWeight: '700' },
  adPrice: { color: colors.accent, fontSize: 20, fontWeight: '800' },
  adTitle: { color: colors.text, fontWeight: '700', fontSize: 15, marginTop: 2 },
  adDetail: { color: colors.muted, fontSize: 12, marginTop: 2 },
  line: { flexDirection: 'row', alignItems: 'center', marginTop: 5 },
  adPlace: { color: colors.muted, fontSize: 12, marginLeft: 5 },
  adWho: { color: colors.text, fontSize: 12, marginLeft: 5 },
  adBtn: { alignSelf: 'stretch', minHeight: 44, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  adBtnMain: { backgroundColor: colors.primary, borderColor: colors.primary },
  adBtnWait: { backgroundColor: colors.primaryLight, borderColor: colors.borderStrong },
  adBtnMainText: { color: colors.onPrimary, fontWeight: '700', textAlign: 'center' },
  adBtnText: { color: colors.text, fontWeight: '600', textAlign: 'center' },
  empty: { color: colors.muted, textAlign: 'center', marginVertical: 24 },
});
