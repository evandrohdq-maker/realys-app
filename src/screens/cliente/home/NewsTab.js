// Notícias e Alertas do portal (topo da Community).
// Alertas oficiais primeiro (Defesa Civil, INMET, Cemaden), com "o que fazer", ligar e "Estou seguro".
// Depois relatos de moradores (moderados), lives de noticiário e as notícias por assunto.
import React, { useEffect, useState } from 'react';
import { KeyboardLift } from '../../../keyboard';
import { View, StyleSheet, TouchableOpacity, ScrollView, Modal, Alert, Share, Linking } from 'react-native';
import { Text, TextInput } from '../../../responsive';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../../store';
import { conectado } from '../../../serverShop';
import { colors, soft } from '../../../theme';
import { Screen, Photo } from '../../../components/ui';
import EnviarSheet from '../../../components/EnviarSheet';
import { NEWS, NEWS_CATS, ALERTS, ALERT_LEVELS, REPORTS, TRANSPORT_ALERTS, RISK } from '../../../newsData';
import { allLives } from '../../../components/LiveBits';
import { confirmCall } from '../../../phone';
import { useLiveNews } from '../../../liveNews';
import ClimaCard from '../../../components/ClimaCard';
import CotacoesCard from '../../../components/CotacoesCard';
import { SearchBar, GlobalResults } from '../../../components/Search';
import { bate } from '../../../textMatch';
import { useTransit } from '../../../serverTransit';
import { brl } from '../../../theme';
import Brilho from '../../../components/Brilho';

const fmt = (n) => n.toLocaleString('pt-BR');

export default function NewsTab({ onWatch, navigate, explore }) {
  const { state, dispatch } = useStore();
  const live = useLiveNews(); // notícias (Agência Brasil) e alertas (INMET) de verdade
  const [cat, setCat] = useState('todas');
  // Veio da Lotus ou de um atalho com categoria (ex.: "vai chover?" → clima, "alertas").
  useEffect(() => {
    if (explore && explore.tab === 'stories' && explore.top === 'noticias' && explore.cat) setCat(explore.cat);
  }, [explore]);
  const [open, setOpen] = useState(null);
  // Pesquisa nas notícias: título, resumo e texto ("Coritiba" acha a matéria do jogo).
  const [q, setQ] = useState('');
  const [buscou, setBuscou] = useState('');
  const busca = q.trim();
  // Veio da busca do Início (tocou numa notícia nos resultados): abre a matéria.
  useEffect(() => {
    if (explore && explore.top === 'noticias' && explore.news) {
      const n = NEWS.find((x) => x.id === explore.news);
      if (n) setOpen(n);
    }
    if (explore && explore.top === 'noticias' && explore.q) setQ(explore.q);
  }, [explore]);
  const [reporting, setReporting] = useState(false);
  // Página discreta: em "Todas" os alertas aparecem só como uma faixa de uma linha cada; os cartões
  // completos (o que fazer, ligar, transporte, "Estou seguro", relatos) ficam na aba Alertas.
  const showAlerts = cat === 'alertas';
  const onlyTransport = cat === 'transporte';
  const list = busca
    ? NEWS.filter((n) => bate(busca, n.title, n.summary, n.body, n.source, (NEWS_CATS.find((c) => c.key === n.cat) || {}).label))
    : NEWS.filter((n) => cat === 'todas' || n.cat === cat);
  // Conta real: lives de exemplo não aparecem como "Ao vivo agora" nas notícias.
  const lives = allLives(state).filter((l) => l.cat === 'noticias' && (l.mine || !conectado(state)));

  return (
    <Screen>
      <View style={styles.trust}>
        <Ionicons name="shield-checkmark" size={13} color={colors.success} />
        <Text style={styles.trustText}>Notícias da Agência Brasil (EBC), tecnologia do Olhar Digital e alertas do INMET, atualizados a cada 10 min.</Text>
      </View>

      <SearchBar value={q} onChangeText={(t) => (setQ(t), !t && setBuscou(''))} onSubmit={setBuscou} placeholder="Pesquisar notícias: time, cidade, assunto…" voicePrompt="Que notícia você procura?" />

      {busca ? (
        <>
          <Text style={styles.h}>{list.length ? `Notícias com "${busca}" · ${list.length}` : `Nenhuma notícia com "${busca}" agora`}</Text>
          {list.map((n) => (
            <TouchableOpacity key={n.id} style={styles.row} onPress={() => setOpen(n)} activeOpacity={0.9}>
              <View style={{ flex: 1, marginRight: 10 }}>
                <Source n={n} />
                <Text style={styles.rowTitle} numberOfLines={3}>{n.title}</Text>
                <Text style={styles.meta}>{n.time}</Text>
              </View>
              {n.photo ? <Photo uri={n.photo} style={styles.rowPhoto} fallback="📰" /> : null}
            </TouchableOpacity>
          ))}
          {/* Perfis, páginas, lives e o resto do Realyz com a mesma palavra. */}
          <GlobalResults query={buscou || (list.length ? '' : busca)} navigate={navigate} title="Também no Realyz" hideEmpty />
          <Article n={open} onClose={() => setOpen(null)} />
        </>
      ) : null}

      {busca ? null : (<>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, marginBottom: 12 }} contentContainerStyle={{ paddingHorizontal: 16 }}>
        {NEWS_CATS.map((c) => {
          const on = c.key === cat;
          const alert = c.key === 'alertas';
          return (
            <TouchableOpacity key={c.key} style={[styles.chip, on && (alert ? styles.chipAlertOn : styles.chipOn)]} onPress={() => setCat(c.key)} accessibilityLabel={c.label}>
              <Ionicons name={c.icon} size={15} color={on ? '#1A1200' : alert ? ALERT_LEVELS.extremo.color : colors.primary} />
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.chipText, on && { color: '#1A1200' }]}>{c.label}</Text>
              {alert ? <View style={styles.dot} /> : null}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Clima de verdade no seu local: uma linha nos Destaques; completo na aba Clima. */}
      {cat === 'todas' ? <ClimaCard compact onOpen={() => setCat('clima')} /> : null}
      {cat === 'clima' ? <ClimaCard /> : null}
      {/* Cotações: dólar, euro e petróleo nos Destaques; completas em Economia; bolsas agrícolas e insumos no Agro. */}
      {cat === 'todas' ? <CotacoesCard compact onOpen={() => setCat('economia')} /> : null}
      {cat === 'economia' ? <CotacoesCard /> : null}
      {cat === 'agro' ? <CotacoesCard tipo="agro" /> : null}

      {cat === 'todas' && ALERTS.length ? (
        <View style={styles.quietAlerts}>
          {ALERTS.map((a, i) => {
            const L = ALERT_LEVELS[a.level];
            return (
              <TouchableOpacity key={a.id} style={[styles.quietAlert, i > 0 && styles.quietAlertLine]} onPress={() => setCat('alertas')} activeOpacity={0.8} accessibilityLabel={`${L.label}: ${a.type}. Ver alertas`}>
                <View style={[styles.quietDot, { backgroundColor: L.color }]} />
                <Text style={styles.quietAlertText} numberOfLines={1}>
                  <Text style={{ fontWeight: '700', color: colors.text }}>{a.type}</Text> · {a.area}
                </Text>
                <Ionicons name="chevron-forward" size={14} color={colors.muted} />
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}

      {showAlerts ? (
        <>
          {ALERTS.map((a) => (
            <AlertCard key={a.id} a={a} navigate={navigate} />
          ))}
          {!ALERTS.length ? <Text style={[styles.meta, { marginBottom: 12 }]}>{live.loading ? 'Buscando os avisos do INMET…' : 'Nenhum aviso meteorológico do INMET agora.'}</Text> : null}
          <TransportAlerts navigate={navigate} />
          <SafeCheck />
          <Reports onReport={() => setReporting(true)} mine={state.newsReports} />
        </>
      ) : null}

      {/* Transporte: ônibus (linhas da cidade e viagens, com passagem) e os avisos de voos e estradas. */}
      {onlyTransport ? <BusPanel navigate={navigate} /> : null}
      {onlyTransport ? <TransportAlerts navigate={navigate} all /> : null}
      {onlyTransport && !TRANSPORT_ALERTS.length ? <Text style={[styles.meta, { marginBottom: 12 }]}>Sem avisos de voos e estradas agora.</Text> : null}
      {!list.length && !showAlerts && !onlyTransport && cat !== 'clima' ? (
        <Text style={[styles.meta, { marginVertical: 12 }]}>{live.loading ? 'Carregando as notícias…' : live.ok ? 'Nenhuma notícia deste assunto agora.' : 'Não deu para carregar as notícias agora. Confira a internet e abra de novo.'}</Text>
      ) : null}

      {lives.length && cat === 'todas' ? (
        <>
          <Text style={styles.h}>Ao vivo agora</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, marginBottom: 14 }} contentContainerStyle={{ paddingHorizontal: 16 }}>
            {lives.map((l) => (
              <TouchableOpacity key={l.id} style={styles.liveCard} onPress={() => onWatch && onWatch(l)} activeOpacity={0.9} accessibilityLabel={`Assistir: ${l.title}`}>
                <Photo uri={l.photo} style={styles.livePhoto} fallback="📺" />
                <View style={styles.liveTag}><Text style={styles.liveTagText}>AO VIVO</Text></View>
                <Text style={styles.liveTitle} numberOfLines={2}>{l.title}</Text>
                <Text style={styles.meta}>{l.host} · {fmt(l.viewers)} assistindo</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </>
      ) : null}

      {list.length ? <Text style={styles.h}>{cat === 'todas' ? 'Notícias' : cat === 'clima' ? 'Notícias do clima' : NEWS_CATS.find((c) => c.key === cat).label}</Text> : null}
      {list.map((n, i) =>
        i === 0 ? (
          <TouchableOpacity key={n.id} style={styles.big} onPress={() => setOpen(n)} activeOpacity={0.9}>
            {n.photo ? <Photo uri={n.photo} style={styles.bigPhoto} fallback="📰" /> : null}
            <View style={{ padding: 12 }}>
              <Source n={n} />
              <Text style={styles.bigTitle}>{n.title}</Text>
              <Text style={styles.summary} numberOfLines={2}>{n.summary}</Text>
              <Text style={styles.meta}>{n.time}{n.reads ? ` · ${fmt(n.reads)} leituras` : ''}</Text>
            </View>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity key={n.id} style={styles.row} onPress={() => setOpen(n)} activeOpacity={0.9}>
            <View style={{ flex: 1, marginRight: 10 }}>
              <Source n={n} />
              <Text style={styles.rowTitle} numberOfLines={3}>{n.title}</Text>
              <Text style={styles.meta}>{n.time}</Text>
            </View>
            {n.photo ? <Photo uri={n.photo} style={styles.rowPhoto} fallback="📰" /> : null}
          </TouchableOpacity>
        ),
      )}

      <Article n={open} onClose={() => setOpen(null)} />
      </>)}
      <ReportSheet visible={reporting} onClose={() => setReporting(false)} />
    </Screen>
  );
}

// Ônibus em Notícias › Transporte: linhas da cidade e próximas viagens, com passagem pelo Realyz.
// Comprar e ver o ônibus no mapa abre a tela completa de Transporte (src/screens/cliente/TransitScreen.js).
const BUS_ABAS = [
  { key: 'municipal', label: 'Na cidade', icon: 'bus-outline' },
  { key: 'intermunicipal', label: 'Entre cidades', icon: 'git-compare-outline' },
  { key: 'interestadual', label: 'Entre estados', icon: 'map-outline' },
];
function BusPanel({ navigate }) {
  const [aba, setAba] = useState('municipal');
  // Linhas e viagens das empresas de ônibus no Realyz; sem nenhuma cadastrada ainda, as de exemplo.
  const { linhas: transitLines, viagens: trips, empresa, exemplo } = useTransit();
  const go = (scope) => navigate && navigate({ tab: 'transporte', scope });
  const viagens = trips.filter((t) => t.scope === aba).slice(0, 4);
  return (
    <View style={styles.bus}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
        <Ionicons name="bus" size={18} color={colors.primary} />
        <Text style={[styles.h, { marginTop: 0, marginBottom: 0, marginLeft: 6, flex: 1 }]}>Ônibus</Text>
        <TouchableOpacity onPress={() => go(aba)} accessibilityLabel="Abrir o transporte completo">
          <Text style={{ color: colors.primaryDark, fontWeight: '700', fontSize: 13 }}>Ver tudo</Text>
        </TouchableOpacity>
      </View>
      <View style={{ flexDirection: 'row', marginBottom: 8 }}>
        {BUS_ABAS.map((a) => (
          <TouchableOpacity key={a.key} onPress={() => setAba(a.key)} style={[styles.busTab, aba === a.key && styles.busTabOn]} accessibilityLabel={a.label}>
            <Ionicons name={a.icon} size={14} color={aba === a.key ? '#1A1200' : colors.primary} />
            <Text numberOfLines={1} style={[styles.busTabT, aba === a.key && { color: '#1A1200' }]}>{a.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {aba === 'municipal'
        ? transitLines.map((l) => (
            <View key={l.id} style={styles.busRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle} numberOfLines={1}>{l.code} · {l.name}</Text>
                <Text style={styles.meta} numberOfLines={1}>{empresa(l.companyId)} · {brl(l.fare)}{l.accessible ? ' · ♿' : ''}{l.ac ? ' · ❄️' : ''}</Text>
              </View>
              <TouchableOpacity onPress={() => go('municipal')} style={styles.busBtn} accessibilityLabel={`Ver onde está o ônibus da ${l.code} e pagar a passagem`}><Brilho radius={999} />
                <Text style={styles.busBtnT}>Onde está · pagar</Text>
              </TouchableOpacity>
            </View>
          ))
        : viagens.map((t) => (
            <View key={t.id} style={styles.busRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle} numberOfLines={1}>{t.from.split(' - ')[0]} → {t.to}</Text>
                <Text style={styles.meta} numberOfLines={1}>{t.depart} · {empresa(t.companyId)} · {t.kind} · {t.seatsLeft} lugares</Text>
              </View>
              <TouchableOpacity onPress={() => go(t.scope)} style={styles.busBtn} accessibilityLabel={`Comprar passagem para ${t.to}, ${brl(t.price)}`}><Brilho radius={999} />
                <Text style={styles.busBtnT}>Passagem {brl(t.price)}</Text>
              </TouchableOpacity>
            </View>
          ))}
      {exemplo ? <Text style={[styles.meta, { marginTop: 6 }]}>Linhas, horários e preços de exemplo. Quando a empresa de ônibus da sua cidade entrar no Realyz, aparecem os de verdade, com o ônibus ao vivo no mapa.</Text> : null}
    </View>
  );
}

function Source({ n }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
      <Ionicons name={n.official ? 'shield-checkmark' : 'checkmark-circle'} size={13} color={n.official ? colors.success : colors.accent} />
      <Text style={[styles.source, { color: n.official ? colors.success : colors.accent }]}>
        {n.source} · {n.official ? 'fonte oficial' : 'canal verificado'}
      </Text>
    </View>
  );
}

// Cartão de alerta oficial: nível, área, o que fazer e ações rápidas.
function AlertCard({ a, navigate }) {
  const [more, setMore] = useState(a.level === 'extremo');
  const L = ALERT_LEVELS[a.level];
  return (
    <View style={[styles.alert, { backgroundColor: L.bg, borderColor: L.color + '66' }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={[styles.alertIcon, { backgroundColor: L.color }]}>
          <Ionicons name={a.icon} size={20} color="#fff" />
        </View>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={[styles.alertLevel, { color: L.color }]}>{L.label.toUpperCase()} · {a.source}</Text>
          <Text style={styles.alertType}>{a.type}</Text>
        </View>
      </View>
      <Text style={styles.alertArea}>📍 {a.area} · {a.until}</Text>
      <Text style={styles.alertText}>{a.text}</Text>
      <TouchableOpacity onPress={() => setMore(!more)} style={{ marginTop: 6 }}>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: L.color, fontWeight: '800', fontSize: 12 }}>{more ? 'Esconder' : 'O que fazer agora'} {more ? '▲' : '▼'}</Text>
      </TouchableOpacity>
      {more
        ? a.todo.map((t, i) => (
            <View key={i} style={{ flexDirection: 'row', marginTop: 5 }}>
              <Text style={[styles.todoNum, { backgroundColor: L.color }]}>{i + 1}</Text>
              <Text style={styles.todoText}>{t}</Text>
            </View>
          ))
        : null}
      <View style={{ flexDirection: 'row', marginTop: 10 }}>
        <TouchableOpacity style={[styles.alertBtn, { backgroundColor: L.color }]} onPress={() => confirmCall(a.phoneLabel, a.phone)} accessibilityLabel={`Ligar ${a.phone}`}>
          <Ionicons name="call" size={14} color="#fff" />
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.alertBtnText}>{a.phoneLabel} {a.phone}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.sosBtn} onPress={() => navigate && navigate({ tab: 'socorro' })} accessibilityLabel="Abrir SOS" activeOpacity={0.85}>
          <Ionicons name="medkit" size={14} color="#fff" />
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.sosText}>SOS</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.alertBtn, styles.alertBtnLight, { borderColor: L.color }]}
          onPress={() => Share.share({ message: `${L.label} (${a.source}): ${a.type}. ${a.area}, ${a.until}. Fonte oficial, via Realyz.` }).catch(() => {})}
          accessibilityLabel="Compartilhar alerta"
        >
          <Ionicons name="share-social" size={14} color={L.color} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

// Avisos de transporte (voos, estradas, metrô, ônibus), ligados aos alertas de clima.
export function TransportAlerts({ navigate, all, compact }) {
  const list = all ? TRANSPORT_ALERTS : TRANSPORT_ALERTS.filter((t) => t.risk !== 'baixa');
  if (!list.length) return null;
  return (
    <View style={styles.reports}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 2 }}>
        <Ionicons name="airplane" size={16} color={colors.accent} />
        <Text style={[styles.h, { marginBottom: 0, marginLeft: 6, flex: 1, fontSize: 14 }]}>Viagens e transporte</Text>
        {!compact ? (
          <TouchableOpacity onPress={() => navigate && navigate({ tab: 'transporte' })} accessibilityLabel="Abrir Transporte">
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.primaryDark, fontWeight: '800', fontSize: 12 }}>Abrir Transporte ›</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <Text style={[styles.meta, { marginBottom: 4 }]}>O que o clima e os alertas podem mudar na sua viagem hoje</Text>
      {list.map((t) => (
        <View key={t.id} style={styles.report}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name={t.icon} size={15} color={RISK[t.risk].color} />
            <Text style={[styles.rowTitle, { flex: 1, marginLeft: 6 }]}>{t.title}</Text>
          </View>
          <Text style={styles.summary}>{t.text}</Text>
          <Text style={styles.meta}>
            <Text style={{ color: RISK[t.risk].color, fontWeight: '800' }}>{RISK[t.risk].label} de atraso</Text> · {t.source}
            {t.related ? ' · ligado ao alerta de clima' : ''}
          </Text>
        </View>
      ))}
    </View>
  );
}

// "Estou seguro": avisa os contatos de uma vez durante um alerta.
function SafeCheck() {
  const { state, dispatch } = useStore();
  const n = (state.contacts || []).length || 12;
  if (state.safeAt)
    return (
      <View style={[styles.safe, { backgroundColor: '#EEF7F1', borderColor: '#BFE3CC' }]}>
        <Ionicons name="checkmark-circle" size={20} color={colors.success} />
        <Text style={[styles.safeText, { color: colors.success }]}>Você marcou que está seguro. Seus contatos foram avisados.</Text>
      </View>
    );
  return (
    <TouchableOpacity
      style={styles.safe}
      activeOpacity={0.85}
      onPress={() =>
        Alert.alert('Estou seguro', `Avisar seus ${n} contatos que você está bem?`, [
          { text: 'Agora não', style: 'cancel' },
          { text: 'Avisar', onPress: () => dispatch({ type: 'MARK_SAFE' }) },
        ])
      }
      accessibilityLabel="Marcar que estou seguro"
    >
      <Ionicons name="heart-circle" size={22} color={colors.success} />
      <View style={{ flex: 1, marginLeft: 8 }}>
        <Text style={styles.safeTitle}>Está tudo bem com você?</Text>
        <Text style={styles.meta}>Toque para avisar seus contatos que você está seguro</Text>
      </View>
      <Text style={styles.safeBtn}>Estou seguro</Text>
    </TouchableOpacity>
  );
}

// Relatos de moradores (moderados). Não são alertas oficiais.
function Reports({ onReport, mine }) {
  return (
    <View style={styles.reports}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Ionicons name="people" size={16} color={colors.accent} />
        <Text style={[styles.h, { marginBottom: 0, marginLeft: 6, flex: 1, fontSize: 14 }]}>Relatos de moradores</Text>
        <TouchableOpacity onPress={onReport} accessibilityLabel="Enviar relato">
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.primaryDark, fontWeight: '800', fontSize: 12 }}>+ Enviar relato</Text>
        </TouchableOpacity>
      </View>
      <Text style={[styles.meta, { marginBottom: 4 }]}>Pessoas verificadas, revisadas pela moderação. Não substituem o alerta oficial.</Text>
      {[...mine.map((m) => ({ ...m, who: 'Você', time: 'agora', pending: true })), ...REPORTS].map((r) => (
        <View key={r.id} style={styles.report}>
          <Text style={styles.rowTitle}>{r.area}</Text>
          <Text style={styles.summary}>{r.text}</Text>
          <Text style={styles.meta}>
            {r.who} · {r.time}
            {r.pending ? ' · em moderação' : ` · ${r.confirms} confirmaram`}
          </Text>
        </View>
      ))}
    </View>
  );
}

function ReportSheet({ visible, onClose }) {
  const { dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const [area, setArea] = useState('');
  const [text, setText] = useState('');
  const send = () => {
    if (area.trim().length < 3 || text.trim().length < 8) return Alert.alert('Faltou detalhe', 'Diga onde é e o que está acontecendo.');
    dispatch({ type: 'NEWS_REPORT', area: area.trim(), text: text.trim() });
    setArea('');
    setText('');
    onClose();
    Alert.alert('Relato enviado', 'A moderação confere antes de mostrar para os vizinhos. Em perigo, ligue 199 (Defesa Civil) ou 193 (Bombeiros).');
  };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent><KeyboardLift style={{ flex: 1 }}>
      <View style={styles.back}>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
          <Text style={styles.h}>Enviar relato</Text>
          <Text style={styles.meta}>Conte o que você está vendo. Relato falso tira pontos do seu Score.</Text>
          <TextInput style={styles.input} placeholder="Onde? (rua, bairro)" placeholderTextColor={colors.muted} value={area} onChangeText={setArea} />
          <TextInput style={[styles.input, { minHeight: 70 }]} placeholder="O que está acontecendo?" placeholderTextColor={colors.muted} value={text} onChangeText={setText} multiline />
          <TouchableOpacity style={styles.send} onPress={send}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: '#fff', fontWeight: '800' }}>Enviar para a moderação</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardLift></Modal>
  );
}

export function Article({ n, onClose }) {
  const insets = useSafeAreaInsets();
  // Compartilhar: a central do Realyz (mandar por mensagem para amigos e conversas) e, nela, "fora do
  // Realyz" (WhatsApp e outros; no computador, o menu do Realyz, não a janela do Windows).
  const [enviar, setEnviar] = useState(false);
  if (!n) return null;
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}><KeyboardLift style={{ flex: 1 }}>
      {/* Barra do topo (abaixo do relógio e da bateria do celular) com a seta de voltar: a foto não fica
          mais grudada no alto da tela nem com a seta por cima dela. */}
      <View style={[styles.topo, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={onClose} style={styles.close} accessibilityLabel="Voltar">
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.topoT} numberOfLines={1}>{n.source || 'Notícias'}</Text>
      </View>
      <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: 40 + insets.bottom, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
        {n.photo ? (
          <View style={styles.fotoCaixa}>
            <Photo uri={n.photo} style={{ width: '100%', aspectRatio: 16 / 9 }} fallback="📰" />
          </View>
        ) : null}
        <View style={{ padding: 16 }}>
          <Source n={n} />
          <Text style={[styles.bigTitle, { fontSize: 22 }]}>{n.title}</Text>
          <Text style={styles.meta}>{n.time}{n.reads ? ` · ${fmt(n.reads)} leituras` : ''}</Text>
          <View style={styles.checked}>
            <Ionicons name="shield-checkmark" size={14} color={colors.success} />
            <Text style={{ color: colors.success, fontWeight: '700', fontSize: 12, marginLeft: 6, flex: 1 }}>{n.official ? `Fonte oficial: ${n.source}${n.source === 'Agência Brasil' ? ' (EBC), agência pública de notícias' : ''}` : `Fonte: ${n.source} · aqui vai o resumo; a matéria completa está no site deles`}</Text>
          </View>
          <Text style={styles.body}>{n.body || n.summary}</Text>
          {n.link ? (
            <TouchableOpacity style={[styles.send, { backgroundColor: colors.cardAlt }]} onPress={() => Linking.openURL(n.link).catch(() => {})} accessibilityLabel={`Ler a notícia completa na ${n.source}`}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.text, fontWeight: '800' }}>Ler completa na {n.source}</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity style={[styles.send, { backgroundColor: colors.primary }]} onPress={() => setEnviar(true)} accessibilityLabel="Compartilhar a notícia: enviar para amigos no Realyz ou para outros apps">
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: '#fff', fontWeight: '800' }}>Compartilhar</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    <EnviarSheet visible={enviar} onClose={() => setEnviar(false)} titulo="Compartilhar notícia" texto={`📰 ${n.title} (${n.source})${n.link ? `\n${n.link}` : ''}`} />
    </KeyboardLift></Modal>
  );
}

const styles = StyleSheet.create({
  bus: { backgroundColor: colors.card, borderRadius: 16, padding: 12, marginBottom: 14, borderWidth: 1, borderColor: colors.border },
  busTab: { flexDirection: 'row', alignItems: 'center', borderRadius: 999, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 6, marginRight: 6 },
  busTabOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  busTabT: { color: colors.text, fontWeight: '700', fontSize: 12, marginLeft: 4 },
  busRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderTopWidth: 1, borderTopColor: colors.border },
  busBtn: { backgroundColor: colors.primary, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 7, marginLeft: 8 },
  busBtnT: { color: colors.onPrimary, fontWeight: '800', fontSize: 12 },
  quietAlerts: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, marginBottom: 14 },
  quietAlert: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9 },
  quietAlertLine: { borderTopWidth: 1, borderTopColor: colors.border },
  quietDot: { width: 7, height: 7, borderRadius: 4, marginRight: 8 },
  quietAlertText: { flex: 1, color: colors.muted, fontSize: 12, marginRight: 6 },
  trust: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  trustText: { color: colors.muted, fontSize: 11, marginLeft: 6, flex: 1 },
  chip: { flexDirection: 'row', alignItems: 'center', height: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: colors.cardAlt, marginRight: 8 },
  chipOn: { backgroundColor: colors.primary },
  chipAlertOn: { backgroundColor: '#B42318' },
  chipText: { color: colors.text, fontWeight: '600', fontSize: 12, marginLeft: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#E5484D', marginLeft: 5 },
  h: { color: colors.text, fontWeight: '800', fontSize: 17, marginBottom: 10 },
  alert: { borderRadius: 18, borderWidth: 1.5, padding: 12, marginBottom: 12 },
  alertIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  alertLevel: { fontSize: 11, fontWeight: '900', letterSpacing: 0.6 },
  alertType: { color: colors.text, fontWeight: '800', fontSize: 16, marginTop: 1 },
  alertArea: { color: colors.text, fontSize: 12, fontWeight: '700', marginTop: 8 },
  alertText: { color: colors.text, fontSize: 13, marginTop: 4, lineHeight: 19 },
  todoNum: { width: 20, height: 20, borderRadius: 10, color: '#fff', textAlign: 'center', fontSize: 11, fontWeight: '800', lineHeight: 20, overflow: 'hidden', marginRight: 8 },
  todoText: { color: colors.text, fontSize: 13, flex: 1, lineHeight: 19 },
  alertBtn: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginRight: 8 },
  alertBtnLight: { backgroundColor: '#fff', borderWidth: 1 },
  sosBtn: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', backgroundColor: '#D9534F', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, marginRight: 8, shadowColor: '#D9534F', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
  sosText: { color: '#fff', fontWeight: '800', fontSize: 12, marginLeft: 5, letterSpacing: 0.5 },
  alertBtnText: { color: '#fff', fontWeight: '800', fontSize: 12, marginLeft: 5 },
  safe: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: '#BFE3CC', padding: 12, marginBottom: 12 },
  safeTitle: { color: colors.text, fontWeight: '800' },
  safeText: { fontWeight: '700', fontSize: 13, marginLeft: 8, flex: 1 },
  safeBtn: { color: '#fff', backgroundColor: colors.success, fontWeight: '800', fontSize: 12, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, overflow: 'hidden' },
  reports: { backgroundColor: colors.card, borderRadius: 16, padding: 12, marginBottom: 16, ...soft },
  report: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8, marginTop: 8 },
  liveCard: { width: 210, marginRight: 10 },
  livePhoto: { width: 210, height: 118, borderRadius: 14 },
  liveTag: { position: 'absolute', top: 8, left: 8, backgroundColor: '#FF3B5C', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  liveTagText: { color: '#fff', fontWeight: '800', fontSize: 10 },
  liveTitle: { color: colors.text, fontWeight: '700', fontSize: 13, marginTop: 6 },
  big: { backgroundColor: colors.card, borderRadius: 18, overflow: 'hidden', marginBottom: 12, ...soft },
  bigPhoto: { width: '100%', height: 190 },
  bigTitle: { color: colors.text, fontWeight: '800', fontSize: 17, lineHeight: 23 },
  summary: { color: colors.muted, fontSize: 13, marginTop: 4, lineHeight: 18 },
  meta: { color: colors.muted, fontSize: 11, marginTop: 4 },
  source: { fontSize: 11, fontWeight: '800', marginLeft: 4 },
  row: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 16, padding: 10, marginBottom: 10, ...soft },
  rowTitle: { color: colors.text, fontWeight: '700', fontSize: 14, lineHeight: 19 },
  rowPhoto: { width: 92, height: 92, borderRadius: 12 },
  back: { flex: 1, backgroundColor: 'rgba(15,20,35,0.35)' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 16 },
  input: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 11, color: colors.text, marginTop: 10, textAlignVertical: 'top' },
  send: { backgroundColor: colors.success, borderRadius: 14, paddingVertical: 13, alignItems: 'center', marginTop: 14 },
  topo: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 8, backgroundColor: colors.bg },
  topoT: { flex: 1, marginLeft: 10, color: colors.text, fontWeight: '800', fontSize: 16 },
  close: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.cardAlt || 'rgba(0,0,0,0.06)', alignItems: 'center', justifyContent: 'center' },
  fotoCaixa: { marginHorizontal: 12, marginTop: 4, borderRadius: 14, overflow: 'hidden', backgroundColor: colors.cardAlt || '#eee' },
  checked: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EEF7F1', borderRadius: 10, padding: 8, marginTop: 10 },
  body: { color: colors.text, fontSize: 15, lineHeight: 23, marginTop: 12 },
});
