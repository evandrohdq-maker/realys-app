// Aba Stream (topo da Community): rádios e TV online num lugar só.
// Rádios: o diretório de rádios do Realyz (o player é um só no app; ver src/radio.js).
// Jogos: os mini jogos do Realyz (ver src/components/Jogos.js).
// TV online: canais que indexaram a URL do próprio sinal de vídeo (ver src/tv.js).
import { EtiquetaChips, EtiquetaBtn, temEtiqueta } from '../../../components/Etiquetas';
import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert, Image, Platform } from 'react-native';
import { Text, TextInput } from '../../../responsive';
import { Ionicons } from '@expo/vector-icons';
import { colors, soft } from '../../../theme';
import { Screen, Photo } from '../../../components/ui';
import { SegTabs } from '../../../components/AdKit';
import { RadioCard, StationLogo, useRadioNow, logoSource } from '../../../components/RadioKit';
import { CatChips, StationFormExtras, FeaturedStation } from '../../../components/StationKit';
import { stationCat, catsOf, openStation } from '../../../streamCats';
import { allRadios, loadRadios, onRadios, stopRadio, playRadio } from '../../../radio';
import { allTvs, loadTvs, onTvs, saveTv, removeTv, checkTvUrl, playTv, stopTv, setTvDock, askTvFull } from '../../../tv';
import { conectado } from '../../../serverShop';
import { syncStations, publishStation, isServerStation, unpublishStation } from '../../../serverStations';
import { useTvNow, TvVideo, tvVideoOk, useTvDocked } from '../../../components/FloatPlayers';
import { useTelaAtiva } from '../../../ritmo';
import { moderateText } from '../../../moderation';
import { MY_COMPANY_ID } from '../../../data';
import { podeTrabalhar, MSG_SEM_CNPJ } from '../../../trabalhoApp';
import { useStore } from '../../../store';
import MusicTab from './MusicTab';
import { FavHeart, FavStrip } from '../../../components/FavKit';
import { favList } from '../../../favorites';
import { radioById } from '../../../radio';
import { tvById } from '../../../tv';
import { trackById, playTrack } from '../../../music';
import Brilho from '../../../components/Brilho';
import { JogosTab } from '../../../components/Jogos';

const SEGS = [
  { key: 'musicas', label: 'Músicas', icon: 'musical-notes-outline' },
  { key: 'radios', label: 'Rádios', icon: 'radio-outline' },
  { key: 'tv', label: 'TV online', icon: 'tv-outline' },
  { key: 'jogos', label: 'Jogos', icon: 'game-controller-outline' },
];
const TV_EMOJIS = ['📺', '🎬', '📰', '⚽', '⛪', '🎵', '🤠', '🎓'];

export default function StreamTab({ seg, setSeg, navigate }) {
  return (
    <Screen>
      <SegTabs items={SEGS} value={seg} onChange={setSeg} />
      {seg === 'jogos' ? null : <StreamFavs seg={seg} />}
      {seg === 'jogos' ? <JogosTab /> : seg === 'tv' ? <TvList /> : seg === 'musicas' ? <MusicTab /> : <RadioList navigate={navigate} />}
    </Screen>
  );
}

// Favoritos no topo de cada aba do Stream: rádios nas Rádios, canais na TV, músicas nas Músicas.
// Tocar já começa a tocar (um som só por vez).
function StreamFavs({ seg }) {
  const kind = seg === 'tv' ? 'tv' : seg === 'musicas' ? 'music' : 'radio';
  const pick = (k, it) => {
    if (k === 'radio') {
      const r = radioById(it.id);
      if (r) (stopTv(), playRadio(r));
    } else if (k === 'tv') {
      const t = tvById(it.id);
      if (t) (stopRadio(), playTv(t));
    } else {
      const t = trackById(it.id);
      if (t) (stopTv(), playTrack(t, favList('music').map((x) => trackById(x.id)).filter(Boolean)));
    }
  };
  const logo = (k, it) => {
    const s = k === 'radio' ? radioById(it.id) : k === 'tv' ? tvById(it.id) : null;
    if (s) return <StationLogo s={s} kind={k} size={62} radius={31} />;
    const t = k === 'music' ? trackById(it.id) : null;
    return t && t.cover ? <Photo uri={t.cover} style={StyleSheet.absoluteFill} fallback={t.emoji} /> : <Text style={{ fontSize: 24 }}>{it.emoji || '⭐'}</Text>;
  };
  return <FavStrip kinds={[kind]} title={kind === 'music' ? 'Músicas favoritas' : kind === 'tv' ? 'Canais favoritos' : 'Rádios favoritas'} onPick={pick} renderLogo={logo} />;
}

function SearchBox({ value, onChange, placeholder }) {
  return (
    <View style={st.search}>
      <Ionicons name="search-outline" size={17} color={colors.muted} />
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.muted} style={st.searchInput} />
    </View>
  );
}

function OwnBar({ icon, title, sub, onPress }) {
  return (
    <TouchableOpacity style={st.own} onPress={onPress} activeOpacity={0.85} accessibilityLabel={title}>
      <Ionicons name={icon} size={20} color="#1A1200" />
      <View style={{ flex: 1, marginLeft: 10 }}>
        <Text style={st.ownText}>{title}</Text>
        <Text style={st.ownSub}>{sub}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color="#fff" />
    </TouchableOpacity>
  );
}

// Conta quantas estações há em cada categoria (para os chips).
const countBy = (kind, list) => list.reduce((o, x) => ((o[stationCat(kind, x).key] = (o[stationCat(kind, x).key] || 0) + 1), o), {});

function RadioList({ navigate }) {
  const [list, setList] = useState(allRadios());
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('todas');
  const [etq, setEtq] = useState(null); // etiqueta escolhida (filtro)
  const { state: stE } = useStore();
  const now = useRadioNow();
  useEffect(() => {
    loadRadios().then(() => setList(allRadios()));
    return onRadios(() => setList(allRadios()));
  }, []);
  const term = q.trim().toLowerCase();
  const featured = list.find((r) => r.featured);
  // Player do topo: mostra a rádio que está tocando (a que a pessoa escolheu na lista sobe para cá);
  // sem nada tocando, mostra a rádio principal (Sky Plus) pronta para dar o play.
  const tocando = now.radio && !now.radio.track && now.status !== 'parado' ? list.find((r) => r.id === now.radio.id) || now.radio : null;
  const topo = tocando || featured;
  const topoOn = !!(topo && tocando && tocando.id === topo.id && now.status !== 'pausado');
  const match = (r) => !term || `${r.name} ${r.genre} ${r.city} ${stationCat('radio', r).label}`.toLowerCase().includes(term);
  const shown = list.filter((r) => match(r) && (cat === 'todas' || stationCat('radio', r).key === cat) && (!etq || temEtiqueta(stE, 'radio', r.id, etq)));
  const catInfo = cat !== 'todas' ? catsOf('radio').find((c) => c.key === cat) : null;
  // "Todas": separadas por categoria, cada uma com o seu título.
  // A rádio que está no player do topo não se repete na lista (a principal volta para a lista quando outra toca).
  const groups = cat === 'todas' && !term && !etq ? catsOf('radio').map((c) => ({ c, items: shown.filter((r) => stationCat('radio', r).key === c.key && !(topo && r.id === topo.id)) })).filter((g) => g.items.length) : null;
  return (
    <View>
      {topo ? (
        <FeaturedStation s={topo} on={topoOn} tag={tocando ? (now.status === 'carregando' ? '… CONECTANDO' : now.status === 'pausado' ? '⏸ PAUSADA' : '🔴 TOCANDO AGORA') : '★ RÁDIO PRINCIPAL'} onPlay={() => (topoOn && now.status !== 'pausado' ? stopRadio() : (stopTv(), playRadio(topo)))} />
      ) : null}
      <SearchBox value={q} onChange={setQ} placeholder="Buscar rádio, estilo ou cidade" />
      {/* Etiquetas da pessoa (Trabalho, Carro…): organiza as rádios do jeito dela. */}
      <EtiquetaChips kind="radio" value={etq} onChange={setEtq} />
      <CatChips kind="radio" value={cat} onChange={setCat} counts={countBy('radio', list)} />
      {groups
        ? groups.map((g) => (
            <View key={g.c.key}>
              <TouchableOpacity style={st.groupHead} onPress={() => setCat(g.c.key)} accessibilityLabel={`Ver todas de ${g.c.label}`}>
                <Text style={{ fontSize: 15 }}>{g.c.emoji}</Text>
                <Text style={st.groupTitle} numberOfLines={1}>{g.c.label}</Text>
                <Ionicons name="chevron-forward" size={15} color={colors.muted} />
              </TouchableOpacity>
              {g.items.map((r) => <RadioCard key={r.id} radio={r} extra={<EtiquetaBtn kind="radio" item={r} />} />)}
            </View>
          ))
        : shown.map((r) => <RadioCard key={r.id} radio={r} extra={<EtiquetaBtn kind="radio" item={r} />} />)}
      {!shown.length ? (
        <Text style={st.empty}>{etq ? 'Nenhuma rádio nesta etiqueta ainda. Toque no 🏷 de uma rádio para pôr aqui.' : catInfo ? `Ainda não tem rádio ${catInfo.label.toLowerCase()} no Realyz. Tem uma? Indexe a sua e seja a primeira.` : 'Nenhuma rádio encontrada.'}</Text>
      ) : null}
      <OwnBar
        icon="radio-outline"
        title="Tem uma rádio? Indexe a sua"
        sub="Link do streaming, logo e categoria: ela ganha perfil e toca no app todo"
        onPress={() => navigate && navigate({ tab: 'radios' })}
      />
    </View>
  );
}

function TvList() {
  const { state } = useStore();
  const [list, setList] = useState(allTvs());
  const [q, setQ] = useState('');
  // Canal no ar: o vídeo fica na janela flutuante do app (FloatPlayers), não nesta tela.
  const on = useTvNow().channel;
  // Página aberta: a janelinha flutuante some e o canal toca no player do meio.
  const ativa = useTelaAtiva();
  useEffect(() => {
    if (!ativa) return undefined;
    setTvDock(true);
    return () => setTvDock(false);
  }, [ativa]);
  const [form, setForm] = useState(null);
  const [cat, setCat] = useState('todas');
  const [etq, setEtq] = useState(null); // etiqueta escolhida (filtro)
  useEffect(() => {
    loadTvs().then(() => (setList(allTvs()), syncStations('tv')));
    return onTvs(() => setList(allTvs()));
  }, []);
  const real = conectado(state);
  const term = q.trim().toLowerCase();
  const shown = list.filter((t) => (!term || `${t.name} ${t.genre} ${t.city} ${stationCat('tv', t).label}`.toLowerCase().includes(term)) && (cat === 'todas' || stationCat('tv', t).key === cat) && (!etq || temEtiqueta(state, 'tv', t.id, etq)));
  const tvCat = cat !== 'todas' ? catsOf('tv').find((c) => c.key === cat) : null;
  const mine = (real && list.find((t) => t.server && t.mine)) || list.find((t) => t.storeId === MY_COMPANY_ID) || null;

  const watch = (t) => {
    if (on && on.id === t.id) return stopTv();
    stopRadio(); // um som só por vez: a TV entra, a rádio sai
    playTv(t);
  };
  const openForm = () => setForm(mine ? { ...mine } : { name: '', url: '', genre: '', city: 'Passo Fundo, RS', emoji: '📺', storeId: MY_COMPANY_ID });
  const save = () => {
    // Indexar canal é trabalho de rádio/TV: só com o perfil de trabalho com CNPJ.
    if (!podeTrabalhar(state, 'radio')) return Alert.alert('Perfil de trabalho', MSG_SEM_CNPJ('indexar o seu canal'));
    if (!form.name.trim()) return Alert.alert('Nome do canal', 'Escreva o nome do canal.');
    const bad = checkTvUrl(form.url);
    if (bad) return Alert.alert('URL do canal', bad);
    const mod = moderateText(`${form.name} ${form.genre}`);
    if (!mod.ok) return Alert.alert('Não foi possível salvar', mod.why);
    const item = { ...form, name: form.name.trim(), url: form.url.trim(), genre: form.genre.trim(), city: form.city.trim() };
    if (real) {
      // Conta de verdade: o canal, a logo e a capa vão para o servidor e aparecem para todos.
      return publishStation('tv', item)
        .then(() => (setForm(null), Alert.alert('Canal indexado ✅', 'O seu canal já aparece na TV online do Realyz para todo mundo.')))
        .catch((e) => Alert.alert('Não foi possível salvar', e.message));
    }
    saveTv(item);
    setForm(null);
    Alert.alert('Canal indexado ✅', 'O seu canal já aparece na TV online do Realyz.');
  };

  return (
    <View>
      {/* Player no meio da página (como a rádio no topo da página das rádios): o canal no ar toca
          aqui; sem nada no ar, mostra o primeiro canal pronto para dar o play. */}
      <TvStage on={on} first={list[0]} onWatch={watch} />

      <SearchBox value={q} onChange={setQ} placeholder="Buscar canal, estilo ou cidade" />
      <EtiquetaChips kind="tv" value={etq} onChange={setEtq} />
      <CatChips kind="tv" value={cat} onChange={setCat} counts={countBy('tv', list)} />
      {shown.map((t) => {
        const playing = on && on.id === t.id;
        return (
          <TouchableOpacity key={t.id} style={[st.card, playing && st.cardOn]} onPress={() => watch(t)} activeOpacity={0.85} accessibilityLabel={playing ? `Fechar ${t.name}` : `Assistir ${t.name}`}>
            <TouchableOpacity onPress={() => openStation('tv', t.id)} accessibilityLabel={`Abrir o perfil de ${t.name}`}>
              <StationLogo s={t} kind="tv" size={56} />
            </TouchableOpacity>
            <TouchableOpacity style={{ flex: 1, marginLeft: 12 }} onPress={() => openStation('tv', t.id)} activeOpacity={0.8}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={st.dot} />
                <Text style={st.live}>AO VIVO</Text>
                {t.example ? <Text style={st.example}>  · exemplo</Text> : null}
              </View>
              <Text style={st.name} numberOfLines={1}>{t.name}</Text>
              <Text style={st.meta} numberOfLines={1}>{[stationCat('tv', t).label, t.city].filter(Boolean).join(' · ')}</Text>
            </TouchableOpacity>
            <FavHeart kind="tv" item={t} size={22} color={colors.muted} style={{ marginLeft: 8, padding: 4 }} />
            <EtiquetaBtn kind="tv" item={t} />
            <View style={st.play}><Brilho radius={23} />
              <Ionicons name={playing ? 'stop' : 'play'} size={22} color="#1A1200" style={playing ? null : { marginLeft: 3 }} />
            </View>
          </TouchableOpacity>
        );
      })}
      {!shown.length ? <Text style={st.empty}>{etq ? 'Nenhum canal nesta etiqueta ainda. Toque no 🏷 de um canal para pôr aqui.' : tvCat ? `Ainda não tem canal de ${tvCat.label.toLowerCase()} no Realyz. Tem um? Indexe o seu.` : 'Nenhum canal encontrado.'}</Text> : null}

      <OwnBar
        icon="tv-outline"
        title={mine ? 'Editar o canal da minha empresa' : 'Tem um canal de TV? Indexe o seu'}
        sub="Cole a URL do sinal (.m3u8) e o canal passa a aparecer aqui"
        onPress={openForm}
      />

      {form ? (
        <View style={st.form}>
          <Text style={st.formTitle}>{form.id ? 'Editar canal' : 'Indexar canal de TV'}</Text>
          <Text style={st.label}>Nome do canal</Text>
          <TextInput value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} style={st.field} placeholder="Ex.: TV Planalto" placeholderTextColor={colors.muted} maxLength={50} />
          <Text style={st.label}>URL do sinal</Text>
          <TextInput value={form.url} onChangeText={(v) => setForm({ ...form, url: v })} style={st.field} placeholder="https://… (.m3u8 ou .mp4)" placeholderTextColor={colors.muted} autoCapitalize="none" autoCorrect={false} keyboardType="url" />
          <Text style={st.hint}>É o link do vídeo ao vivo que o seu provedor de streaming fornece, não o do site.</Text>
          <Text style={st.label}>Programação</Text>
          <TextInput value={form.genre} onChangeText={(v) => setForm({ ...form, genre: v })} style={st.field} placeholder="Ex.: Notícias, esportes, gospel" placeholderTextColor={colors.muted} maxLength={40} />
          <Text style={st.label}>Cidade</Text>
          <TextInput value={form.city} onChangeText={(v) => setForm({ ...form, city: v })} style={st.field} placeholderTextColor={colors.muted} maxLength={40} />
          <StationFormExtras kind="tv" form={form} setForm={setForm} />
          <Text style={st.label}>Ícone (sem logo)</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {TV_EMOJIS.map((e) => (
              <TouchableOpacity key={e} onPress={() => setForm({ ...form, emoji: e })} style={[st.emoji, form.emoji === e && { borderColor: colors.primary }]}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ fontSize: 20 }}>{e}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity style={st.saveBtn} onPress={save}><Brilho radius={12} />
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={st.saveText}>Salvar canal</Text>
          </TouchableOpacity>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
            <TouchableOpacity onPress={() => setForm(null)}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.muted, fontWeight: '700' }}>Cancelar</Text>
            </TouchableOpacity>
            {form.id ? (
              <TouchableOpacity
                onPress={() =>
                  Alert.alert('Remover canal', 'O canal sai da TV online do Realyz.', [
                    { text: 'Cancelar', style: 'cancel' },
                    { text: 'Remover', style: 'destructive', onPress: () => { if (on && on.id === form.id) stopTv(); if (isServerStation(form.id)) unpublishStation('tv', form.id).catch((e) => Alert.alert('Não foi possível remover', e.message)); else removeTv(form.id); setForm(null); } },
                  ])
                }
              >
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: colors.danger, fontWeight: '700' }}>Remover</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

// Player da página da TV online: o vídeo do canal no ar, em 16:9, com pausar, próximo, tela cheia e fechar.
// Tela cheia no computador: o próprio player da página vai para a tela cheia do navegador, na hora
// do clique (o navegador só deixa entrar em tela cheia direto no clique). Esc ou o botão saem dela.
// No celular continua pela janela do app (gira a tela).
const WEB = Platform.OS === 'web' && typeof document !== 'undefined';
function useTelaCheiaWeb(ref) {
  const [cheia, setCheia] = useState(false);
  useEffect(() => {
    if (!WEB) return undefined;
    const muda = () => setCheia(!!(document.fullscreenElement || document.webkitFullscreenElement) && (document.fullscreenElement || document.webkitFullscreenElement) === ref.current);
    document.addEventListener('fullscreenchange', muda);
    document.addEventListener('webkitfullscreenchange', muda);
    return () => {
      document.removeEventListener('fullscreenchange', muda);
      document.removeEventListener('webkitfullscreenchange', muda);
    };
  }, []);
  const alternar = () => {
    const el = ref.current;
    if (!el) return askTvFull();
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        return;
      }
      const pedir = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!pedir) return askTvFull();
      const r = pedir.call(el);
      if (r && r.catch) r.catch(() => askTvFull());
    } catch (e) {
      askTvFull();
    }
  };
  return { cheia, alternar };
}

function TvStage({ on, first, onWatch }) {
  // Janelinha do Android (saiu do app ou tocou em minimizar): o vídeo passa para a janelinha
  // (TvFloat, com tela cheia, mover e fechar). Aqui o player da página sai, para não tocar dois.
  const inPip = require('../../../pip').usePipState();
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const ctl = useRef(null);
  const view = useRef(null);
  const tela = useRef(null);
  const tc = useTelaCheiaWeb(tela);
  // Marca para o Android onde está o vídeo: ao sair do app, só ele encolhe para a janelinha.
  const docked = useTvDocked(); // a página da TV está à vista (não escondida atrás de outra)
  const marcarPip = require('../../../pip').usePipRect(tela, !!on && tvVideoOk && !WEB && docked && !inPip);
  useEffect(() => {
    setFailed(false);
    setPlaying(false);
  }, [on && on.id]);
  const ch = on || first;
  if (!ch) return null;
  const next = () => {
    const list = allTvs();
    const same = list.filter((t) => t.cat && t.cat === ch.cat);
    const pool = same.length > 1 ? same : list;
    if (pool.length < 2) return;
    const i = Math.max(0, pool.findIndex((t) => t.id === ch.id));
    stopRadio();
    playTv(pool[(i + 1) % pool.length]);
  };
  const cover = !on ? logoSource(ch.cover) : null;
  return (
    <View style={st.stage}>
      <View style={[st.screen, tc.cheia && st.screenCheia]} ref={tela} onLayout={marcarPip} collapsable={false}>
        {on && tvVideoOk && inPip ? (
          <View style={st.screenMsg} />
        ) : on && tvVideoOk ? (
          <TvVideo key={on.id} channel={on} viewRef={view} ctl={ctl} onPlaying={setPlaying} onFail={() => setFailed(true)} />
        ) : on ? (
          <View style={st.screenMsg}>
            <Text style={st.screenMsgText}>Atualize o app para assistir TV online.</Text>
          </View>
        ) : (
          <TouchableOpacity style={st.screenMsg} activeOpacity={0.85} onPress={() => onWatch(ch)} accessibilityLabel={`Assistir ${ch.name}`}>
            {cover ? <Image source={cover} style={[StyleSheet.absoluteFill, { opacity: 0.35 }]} resizeMode="cover" /> : null}
            <View style={st.bigPlay}><Brilho radius={31} />
              <Ionicons name="play" size={30} color="#1A1200" style={{ marginLeft: 4 }} />
            </View>
            <Text style={st.screenMsgText}>Toque para assistir</Text>
          </TouchableOpacity>
        )}
        {on && failed ? (
          <View style={st.screenMsg}>
            <Ionicons name="cloud-offline-outline" size={24} color="#fff" />
            <Text style={st.screenMsgText}>Não consegui abrir o sinal deste canal agora.</Text>
          </View>
        ) : null}
        {on ? (
          <View style={st.stageBar}>
            {tvVideoOk && !failed ? (
              <TouchableOpacity onPress={() => ctl.current && ctl.current.toggle()} style={st.stageBtn} hitSlop={6} accessibilityLabel={playing ? 'Pausar' : 'Continuar'}>
                <Ionicons name={playing ? 'pause' : 'play'} size={16} color="#fff" />
              </TouchableOpacity>
            ) : null}
            <View style={{ flex: 1 }} />
            <TouchableOpacity onPress={next} style={st.stageBtn} hitSlop={6} accessibilityLabel="Próximo canal">
              <Ionicons name="play-skip-forward" size={15} color="#fff" />
            </TouchableOpacity>
            {WEB ? null : (
              <TouchableOpacity onPress={() => require('../../../pip').minimizeApp('tv')} style={st.stageBtn} hitSlop={6} accessibilityLabel="Minimizar: o canal vira a janelinha por cima dos outros apps">
                <Ionicons name="remove" size={17} color="#fff" />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={WEB ? tc.alternar : askTvFull} style={st.stageBtn} hitSlop={6} accessibilityLabel={tc.cheia ? 'Sair da tela cheia' : 'Tela cheia'}>
              <Ionicons name={tc.cheia ? 'contract' : 'expand'} size={15} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity onPress={stopTv} style={st.stageBtn} hitSlop={6} accessibilityLabel="Fechar o canal">
              <Ionicons name="close" size={17} color="#fff" />
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
      <View style={st.stageInfo}>
        <TouchableOpacity onPress={() => openStation('tv', ch.id)} accessibilityLabel={`Abrir o perfil de ${ch.name}`}>
          <StationLogo s={ch} kind="tv" size={40} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {on ? <View style={st.dot} /> : null}
            <Text style={on ? st.live : st.stageTag}>{on ? 'NO AR AGORA' : '★ CANAL EM DESTAQUE'}</Text>
          </View>
          <Text style={st.name} numberOfLines={1}>{ch.name}</Text>
          <Text style={st.meta} numberOfLines={1}>{[stationCat('tv', ch).label, ch.city].filter(Boolean).join(' · ')}</Text>
        </View>
        <FavHeart kind="tv" item={ch} size={22} color={colors.muted} style={{ padding: 4 }} />
        <TouchableOpacity onPress={() => onWatch(ch)} style={[st.play, on && { backgroundColor: '#E5484D' }]} accessibilityLabel={on ? `Fechar ${ch.name}` : `Assistir ${ch.name}`}><Brilho radius={23} />
          <Ionicons name={on ? 'stop' : 'play'} size={22} color="#1A1200" style={on ? null : { marginLeft: 3 }} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  // Tela cheia no computador: ocupa a tela inteira, sem cantos arredondados (o vídeo fica centralizado).
  screenCheia: { width: '100%', height: '100%', borderRadius: 0, aspectRatio: undefined },
  stage: { backgroundColor: colors.card, borderRadius: 18, overflow: 'hidden', marginBottom: 14, borderWidth: 1, borderColor: '#EAD7A4', ...soft },
  stageInfo: { flexDirection: 'row', alignItems: 'center', padding: 12 },
  stageTag: { color: '#A8843A', fontWeight: '800', fontSize: 10, letterSpacing: 0.6 },
  stageBar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', padding: 8, backgroundColor: 'rgba(0,0,0,0.35)' },
  stageBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)', marginLeft: 6 },
  bigPlay: { width: 62, height: 62, borderRadius: 31, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 9, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  searchInput: { flex: 1, marginLeft: 8, color: colors.text, paddingVertical: 0 },
  own: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderRadius: 16, padding: 14, marginTop: 6, marginBottom: 14 },
  ownText: { color: colors.onPrimary, fontWeight: '800', fontSize: 15 },
  ownSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 2 },
  empty: { color: colors.muted, textAlign: 'center', marginVertical: 20, paddingHorizontal: 12 },
  groupHead: { flexDirection: 'row', alignItems: 'center', marginTop: 8, marginBottom: 8 },
  groupTitle: { flex: 1, color: colors.text, fontWeight: '800', fontSize: 15, marginLeft: 6 },

  nowBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 18, padding: 12, marginBottom: 14, ...soft },
  screen: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000' },
  screenMsg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.7)', padding: 16 },
  screenMsgText: { color: '#fff', textAlign: 'center', marginTop: 6, fontSize: 13 },
  nowRow: { flexDirection: 'row', alignItems: 'center', padding: 12 },
  nowName: { color: colors.text, fontWeight: '800', fontSize: 15 },
  closeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardAlt, marginLeft: 10 },

  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 18, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  cardOn: { borderColor: colors.primary },
  logo: { width: 56, height: 56, borderRadius: 16, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#E5484D', marginRight: 5 },
  live: { color: '#E5484D', fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  example: { color: colors.muted, fontSize: 10, fontWeight: '600' },
  name: { color: colors.text, fontWeight: '800', fontSize: 15, marginTop: 2 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 1 },
  play: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },

  form: { backgroundColor: colors.card, borderRadius: 16, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: colors.border },
  formTitle: { fontWeight: '800', fontSize: 16, color: colors.text, marginBottom: 6 },
  label: { color: colors.muted, fontSize: 12, fontWeight: '700', marginTop: 10, marginBottom: 4 },
  field: { borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, color: colors.text },
  hint: { color: colors.muted, fontSize: 11, marginTop: 4 },
  emoji: { width: 40, height: 40, borderRadius: 10, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center', margin: 3, backgroundColor: colors.cardAlt },
  saveBtn: { backgroundColor: colors.primary, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingVertical: 12, marginTop: 14 },
  saveText: { color: '#1A1200', fontWeight: '800' },
});
