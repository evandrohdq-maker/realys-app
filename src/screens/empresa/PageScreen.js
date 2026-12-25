import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Text } from '../../responsive';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useStore, myProducts } from '../../store';
import { colors, brl } from '../../theme';
import { Screen, Title, Card, Row, Input, Button, Badge, Photo, ProductThumb } from '../../components/ui';
import ProductForm, { pickPhotos } from './ProductForm';
import { useSalvarProduto } from './InventoryScreen';
import { UPLOAD_PLANS, STORAGE_PLAN } from '../../extraData';
import { MY_COMPANY_ID, isFoodStore } from '../../data';
import { Switch } from 'react-native';
import { profileById, mediaOf } from '../../components/CompanyProfile';
import { Stars, reviewer } from '../../components/BusinessPage';
import { SECTORS, ROLES, SERVE_MODES, GALLERY_TYPES, businessOf, showcaseOf, isFoodBusiness } from '../../companyBusiness';
import { buscarAtividades, atividadePorId, cnaeTexto } from '../../companyActivities';
import { editPhoto } from '../../components/PhotoEditor';
import { serverOn, uploadMedia } from '../../api';
import Brilho from '../../components/Brilho';

const NIGHT = '#0B1124';
const MAX_SHOWCASE = 6;

// Chip de escolha (setor, segmento, modo de atender).
function Pick({ label, on, onPress, icon, small }) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.pick, small && styles.pickSmall, on && styles.pickOn]} activeOpacity={0.8}>
      {icon ? <Ionicons name={icon} size={small ? 12 : 14} color={on ? NIGHT : colors.primary} style={{ marginRight: 4 }} /> : null}
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.pickText, small && { fontSize: 11 }, on && { color: NIGHT }]}>{label}</Text>
      {on && small ? <Ionicons name="checkmark" size={12} color={NIGHT} style={{ marginLeft: 3 }} /> : null}
    </TouchableOpacity>
  );
}

function Head({ icon, title, sub }) {
  return (
    <View style={{ marginTop: 14, marginBottom: 8 }}>
      <Row>
        <View style={styles.headIcon}>
          <Ionicons name={icon} size={15} color={colors.primary} />
        </View>
        <Text style={styles.h2Inline}>{title}</Text>
      </Row>
      {sub ? <Text style={[styles.sub, { marginTop: 4 }]}>{sub}</Text> : null}
    </View>
  );
}

// Área empresarial › Página: monta a página pública da empresa: apresentação, onde atua e os
// segmentos de cada área, onde atende, vitrine, depoimentos expostos, vídeos de propaganda e,
// opcionalmente, músicas, vídeos e obras (o arquivo fica no servidor do Realyz, e esse espaço é pago).
export default function PageScreen() {
  const { state, dispatch } = useStore();
  const me = profileById(state, MY_COMPANY_ID);
  const myStore = state.stores.find((x) => x.id === MY_COMPANY_ID) || {};
  const biz = businessOf(state, MY_COMPANY_ID);
  const [bio, setBio] = useState(me.bio);
  const [hours, setHours] = useState(me.hours || '');
  const [tagline, setTagline] = useState(biz.tagline || '');
  const [serves, setServes] = useState(biz.serves || '');
  const [team, setTeam] = useState(biz.team || '');
  const [address, setAddress] = useState(biz.address || '');
  const [contact, setContact] = useState(biz.contact || '');
  const [photoType, setPhotoType] = useState('equipe');
  const [subindo, setSubindo] = useState(0); // fotos subindo para o servidor
  const [caption, setCaption] = useState('');
  const [openSector, setOpenSector] = useState(Object.keys(biz.sectors || {})[0] || null);
  const [custom, setCustom] = useState('');
  const [adTitle, setAdTitle] = useState('');
  const [adFile, setAdFile] = useState(null);
  const [showMedia, setShowMedia] = useState(false);
  const [kind, setKind] = useState('musica');
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [price, setPrice] = useState('');
  const plan = UPLOAD_PLANS[kind];
  const fee = state.mediaPlan ? 0 : plan.fee;
  const adFee = state.mediaPlan ? 0 : UPLOAD_PLANS.video.fee;
  const mine = mediaOf(state, MY_COMPANY_ID);
  const products = myProducts(state);
  const showcase = showcaseOf(state, MY_COMPANY_ID).map((x) => x.id);
  const sectors = biz.sectors || {};
  const modes = biz.modes || [];
  const pendingReviews = biz.reviews.filter((rv) => rv.who === 'me' && !rv.shown && !(state.myBusiness && state.myBusiness.reviewShown && rv.id in state.myBusiness.reviewShown));

  const setBiz = (patch) => dispatch({ type: 'SET_BUSINESS', patch });

  const savePage = () => {
    dispatch({ type: 'SET_PAGE', page: { bio: bio.trim(), hours: hours.trim() } });
    setBiz({ tagline: tagline.trim(), serves: serves.trim(), team: team.trim(), address: address.trim(), contact: contact.trim() });
    Alert.alert('Página atualizada', 'Os clientes já veem a nova apresentação.');
  };

  // Onde atua: liga/desliga a área; cada área tem os seus segmentos.
  const toggleSector = (k) => {
    const next = { ...sectors };
    if (next[k]) delete next[k];
    else next[k] = [];
    setBiz({ sectors: next });
    setOpenSector(next[k] ? k : Object.keys(next)[0] || null);
  };
  // Papel na cadeia (fabricante, fornecedor, distribuidor, varejista...): pode marcar mais de um.
  const roles = biz.roles || [];
  const toggleRole = (k) => setBiz({ roles: roles.includes(k) ? roles.filter((x) => x !== k) : [...roles, k] });
  const toggleSegment = (k, sg) => {
    const list = sectors[k] || [];
    setBiz({ sectors: { ...sectors, [k]: list.includes(sg) ? list.filter((x) => x !== sg) : [...list, sg] } });
  };
  const addCustom = () => {
    const sg = custom.trim();
    if (!sg || !openSector) return;
    const list = sectors[openSector] || [];
    if (!list.includes(sg)) setBiz({ sectors: { ...sectors, [openSector]: [...list, sg] } });
    setCustom('');
  };
  // Atividade pelo CNAE: a empresa digita o que faz e escolhe; a atividade liga a área certa, o
  // segmento e o papel na cadeia. Nada de lista enorme de áreas para escolher.
  // Atividades do catálogo + as que a empresa adicionou com as próprias palavras.
  const atividades = (biz.atividades || []).map((id) => atividadePorId(id) || (String(id).startsWith('livre:') ? { id, nome: String(id).slice(6), cnae: '', area: null, livre: true } : null)).filter(Boolean);
  const [qAtv, setQAtv] = useState('');
  const [addAtv, setAddAtv] = useState(false);
  const addAtividade = (a) => {
    if (a.livre) {
      setBiz({ atividades: [...new Set([...(biz.atividades || []), a.id])] });
      setQAtv('');
      setAddAtv(false);
      return;
    }
    const lista = sectors[a.area] || [];
    setBiz({
      atividades: [...new Set([...(biz.atividades || []), a.id])],
      cnae: biz.cnae || a.cnae,
      sectors: { ...sectors, [a.area]: lista.includes(a.segmento) ? lista : [...lista, a.segmento] },
      roles: [...new Set([...roles, ...a.papeis])],
    });
    setOpenSector(a.area);
    setQAtv('');
    setAddAtv(false);
  };
  const tirarAtividade = (a) => {
    const resto = atividades.filter((x) => x.id !== a.id);
    const next = { ...sectors };
    // A área sai se nenhuma outra atividade usa ela.
    if (a.area && !resto.some((x) => x.area === a.area)) delete next[a.area];
    setBiz({ atividades: resto.map((x) => x.id), cnae: (resto.find((x) => x.cnae) || {}).cnae || '', sectors: next });
  };
  const toggleMode = (k) => setBiz({ modes: modes.includes(k) ? modes.filter((x) => x !== k) : [...modes, k] });

  // Galeria empresarial: só fotos da empresa (equipe, produtos, estrutura). Não é perfil social.
  // Uma foto: abre o editor (cortar, luz). Várias de uma vez (até 10): entram direto, todas com o tipo
  // escolhido e a mesma legenda (se tiver).
  const addPhoto = async () => {
    let uris = [];
    try {
      uris = await pickPhotos(10);
      if (!uris.length) return;
      if (uris.length === 1) {
        const u = await editPhoto(uris[0], { title: 'Foto da empresa', confirm: 'Pôr na galeria' });
        if (!u) return;
        uris = [u];
      }
    } catch (e) {
      return Alert.alert('Não deu para abrir a galeria', 'Tente de novo em instantes.');
    }
    // Conta no servidor: as fotos sobem agora, para todo mundo ver a página (e passam pela checagem de imagem).
    if (serverOn()) {
      setSubindo(uris.length);
      const prontas = [];
      for (const u of uris) {
        try {
          prontas.push(await uploadMedia(u, /\.png(\?|$)/i.test(u) ? 'image/png' : 'image/jpeg'));
        } catch (e) {
          Alert.alert('Uma foto não subiu', (e && e.message) || 'Confira a internet e tente de novo.');
        }
      }
      setSubindo(0);
      uris = prontas;
      if (!uris.length) return;
    }
    const m = state.myBusiness || {};
    const agora = Date.now();
    const novas = uris.map((u, n) => ({ id: 'gp' + agora + '-' + n, type: photoType, photo: u, caption: caption.trim() }));
    setBiz({ newPhotos: [...novas, ...(m.newPhotos || [])] });
    setCaption('');
  };
  const removePhoto = (ph) => {
    const m = state.myBusiness || {};
    setBiz({ newPhotos: (m.newPhotos || []).filter((x) => x.id !== ph.id), removedPhotos: { ...(m.removedPhotos || {}), [ph.id]: true } });
  };

  // Produto novo direto da vitrine (com foto): publica igual ao Estoque e já entra em destaque.
  const salvarProduto = useSalvarProduto();
  const [novoProduto, setNovoProduto] = useState(false);
  const [filtroGaleria, setFiltroGaleria] = useState('todas');
  const salvarNaVitrine = async (product) => {
    const id = await salvarProduto(product);
    if (!id) return;
    setNovoProduto(false);
    if (showcase.length < MAX_SHOWCASE) setBiz({ showcase: [...showcase, id] });
  };
  // Vitrine: até 6 produtos em destaque, na ordem em que foram escolhidos.
  const toggleShowcase = (id) => {
    if (showcase.includes(id)) return setBiz({ showcase: showcase.filter((x) => x !== id) });
    if (showcase.length >= MAX_SHOWCASE) return Alert.alert('Vitrine cheia', `A vitrine mostra até ${MAX_SHOWCASE} produtos. Tire um para colocar outro.`);
    setBiz({ showcase: [...showcase, id] });
  };

  // Depoimentos: a empresa escolhe quais ficam expostos na página.
  const toggleReview = (rv) => setBiz({ reviewShown: { ...((state.myBusiness && state.myBusiness.reviewShown) || {}), [rv.id]: !rv.shown } });

  // Propagandas: vídeo simulado na demonstração (na versão final abre o seletor de arquivos).
  const pickAd = () => {
    const base = (adTitle.trim() || 'propaganda').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-');
    setAdFile({ name: base + '.mp4', size: Math.round(20 + Math.random() * 180), length: `0:${String(15 + Math.round(Math.random() * 3) * 15).padStart(2, '0')}` });
  };
  const uploadAd = () => {
    if (!adTitle.trim()) return Alert.alert('Falta o título', 'Dê um nome para a propaganda.');
    if (!adFile) return Alert.alert('Falta o vídeo', 'Escolha o arquivo .mp4 da propaganda.');
    if (adFee > state.wallet) return Alert.alert('Saldo insuficiente', 'Adicione saldo Realyz para pagar o servidor.');
    const go = () => {
      dispatch({
        type: 'AD_UPLOAD',
        fee: adFee,
        ad: { id: 'ad' + Date.now(), title: adTitle.trim(), length: adFile.length, views: 0, cover: `https://picsum.photos/seed/realys-ad-${Date.now()}/640/360`, file: adFile.name },
      });
      setAdTitle('');
      setAdFile(null);
      Alert.alert('Propaganda publicada ✅', 'O vídeo já aparece na guia Propagandas da sua página.');
    };
    if (!adFee) return go();
    Alert.alert('Pagar o servidor', `Guardar "${adFile.name}" (${adFile.size} MB) custa ${brl(adFee)}. Pagar com saldo Realyz?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Pagar e publicar', onPress: go },
    ]);
  };
  const removeAd = (ad) => {
    const m = state.myBusiness || {};
    setBiz({ newAds: (m.newAds || []).filter((x) => x.id !== ad.id), removedAds: { ...(m.removedAds || {}), [ad.id]: true } });
  };

  // Na demonstração o arquivo é simulado; na versão final abre o seletor de arquivos do celular.
  const pick = () => {
    const [a, b] = plan.sizeMb;
    const size = Math.round(a + Math.random() * (b - a));
    const base = (title.trim() || 'meu-arquivo').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-');
    setFile({ name: base + plan.ext, size });
  };

  const upload = () => {
    if (!title.trim()) return Alert.alert('Falta o título', 'Dê um nome para a faixa, vídeo ou obra.');
    if (!file) return Alert.alert('Falta o arquivo', `Escolha o arquivo ${plan.ext}.`);
    if (fee > state.wallet) return Alert.alert('Saldo insuficiente', 'Adicione saldo Realyz para pagar o servidor.');
    const value = Number(String(price).replace(',', '.')) || 0;
    const go = () => {
      dispatch({
        type: 'MEDIA_UPLOAD',
        fee,
        item: {
          id: 'mm' + Date.now(),
          ownerId: MY_COMPANY_ID,
          kind,
          title: title.trim(),
          length: kind === 'obra' ? 'foto da obra' : kind === 'video' ? `${file.size} MB` : '3:30',
          plays: 0,
          price: value,
          cover: `https://picsum.photos/seed/realys-up-${Date.now()}/400/300`,
          file: file.name,
        },
      });
      setTitle('');
      setFile(null);
      setPrice('');
      Alert.alert('Publicado ✅', 'Seu conteúdo já aparece na sua página para todos os clientes.');
    };
    if (!fee) return go();
    Alert.alert('Pagar o servidor', `Guardar "${file.name}" (${file.size} MB) custa ${brl(fee)}. Pagar com saldo Realyz?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Pagar e publicar', onPress: go },
    ]);
  };

  const subscribe = () => {
    if (STORAGE_PLAN.price > state.wallet) return Alert.alert('Saldo insuficiente', 'Adicione saldo Realyz para assinar.');
    Alert.alert(STORAGE_PLAN.label, `${brl(STORAGE_PLAN.price)} ${STORAGE_PLAN.detail}. Assinar?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Assinar', onPress: () => dispatch({ type: 'MEDIA_PLAN', price: STORAGE_PLAN.price }) },
    ]);
  };

  const sectorKeys = Object.keys(sectors);

  return (
    <Screen>
      <Title sub="O que os clientes veem quando abrem a página da sua empresa">Sua página</Title>

      {/* Prévia no estilo da página */}
      <View style={styles.preview}>
        <View style={styles.previewGlowGold} />
        <View style={styles.previewGlowBlue} />
        <Row>
          <View style={styles.previewLogo}>
            <Text style={{ fontSize: 26 }}>{me.logo}</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.previewName}>{me.name}</Text>
            <Text style={styles.previewTag} numberOfLines={1}>{tagline || 'Escreva o slogan da sua empresa'}</Text>
            <Text style={styles.previewSub}>
              {me.followers + (state.following[MY_COMPANY_ID] ? 1 : 0)} seguidores · {sectorKeys.length} áreas · {biz.reviews.filter((x) => x.shown).length} depoimentos
            </Text>
          </View>
        </Row>
        <TouchableOpacity style={styles.previewBtn} onPress={() => dispatch({ type: 'OPEN_COMPANY', id: MY_COMPANY_ID })}><Brilho radius={12} />
          <Ionicons name="eye-outline" size={16} color={NIGHT} />
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.previewBtnText}>Ver como cliente</Text>
        </TouchableOpacity>
      </View>

      {isFoodBusiness(state) && myStore ? (
        <>
          <Head icon="bicycle-outline" title="Tele grátis" />
          <Card>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={[styles.label, { flex: 1 }]}>Oferecer tele grátis aos clientes</Text>
              <Switch value={!!myStore.teleGratis} onValueChange={(on) => dispatch({ type: 'STORE_TELE_GRATIS', storeId: MY_COMPANY_ID, on, min: myStore.teleGratisMin || 40 })} trackColor={{ true: colors.gold, false: colors.border }} thumbColor="#fff" />
            </Row>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>
              Sua loja paga a tele dos pedidos acima do mínimo e ganha o selo "Tele grátis" com destaque na Comida. O motoboy recebe o valor cheio.
            </Text>
            {myStore.teleGratis ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
                {[30, 40, 50, 60, 80].map((v) => (
                  <Pick key={v} small label={`Acima de ${brl(v)}`} on={(myStore.teleGratisMin || 40) === v} onPress={() => dispatch({ type: 'STORE_TELE_GRATIS', storeId: MY_COMPANY_ID, on: true, min: v })} />
                ))}
              </View>
            ) : null}
          </Card>
        </>
      ) : null}

      <Head icon="id-card-outline" title="Apresentação" />
      <Card>
        <Text style={styles.label}>Slogan</Text>
        <Input value={tagline} onChangeText={setTagline} placeholder="Ex.: O mercado do bairro, agora na palma da mão" />
        <Text style={styles.label}>Sobre a empresa</Text>
        <Input value={bio} onChangeText={setBio} placeholder="Conte quem é a sua empresa" multiline />
        <Text style={styles.label}>Horário</Text>
        <Input value={hours} onChangeText={setHours} placeholder="Seg a sex, 9h às 18h" />
        <Text style={styles.label}>Equipe</Text>
        <Input value={team} onChangeText={setTeam} placeholder="Ex.: 18 colaboradores" />
        <Text style={styles.label}>Endereço</Text>
        <Input value={address} onChangeText={setAddress} placeholder="Rua, número · bairro, cidade" />
        <Text style={styles.label}>Atendimento (horário e telefone comercial)</Text>
        <Input value={contact} onChangeText={setContact} placeholder="Seg a sáb, 8h às 18h · (11) 0000-0000" />
        <Text style={styles.label}>Onde atende</Text>
        <Input value={serves} onChangeText={setServes} placeholder="Ex.: Vila Mariana e região · entrega em até 1 h" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>
          {SERVE_MODES.map((m) => (
            <Pick key={m.key} small icon={m.icon} label={m.label} on={modes.includes(m.key)} onPress={() => toggleMode(m.key)} />
          ))}
        </View>
        <Button small title="Salvar apresentação" onPress={savePage} />
      </Card>

      <Head icon="sparkles-outline" title={`Vitrine (${showcase.length}/${MAX_SHOWCASE})`} sub="Os produtos em destaque no topo da sua página. Toque na estrela para pôr ou tirar; o primeiro aparece grande." />
      <Card>
        {novoProduto ? (
          <ProductForm onSave={salvarNaVitrine} onCancel={() => setNovoProduto(false)} food={isFoodBusiness(state)} categoria={isFoodBusiness(state) && myStore && isFoodStore(myStore) ? myStore.category : isFoodBusiness(state) ? 'Alimentação' : (myStore && myStore.category) || ''} />
        ) : (
          <Button small title="+ Novo produto com foto" onPress={() => setNovoProduto(true)} />
        )}
        {products.length === 0 && !novoProduto ? <Text style={[styles.sub, { marginTop: 8 }]}>Cadastre o primeiro produto com foto, preço e descrição: ele já entra na vitrine e na Loja.</Text> : null}
        {products.map((x) => {
          const on = showcase.includes(x.id);
          return (
            <TouchableOpacity key={x.id} style={styles.prodRow} onPress={() => toggleShowcase(x.id)} activeOpacity={0.8} accessibilityLabel={on ? `Tirar ${x.name} da vitrine` : `Pôr ${x.name} na vitrine`}>
              <ProductThumb product={x} size={46} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.name} numberOfLines={1}>{x.name}</Text>
                <Text style={styles.sub}>{brl(x.price)} · {x.stock} em estoque</Text>
              </View>
              {on ? <Text style={styles.order}>{showcase.indexOf(x.id) + 1}º</Text> : null}
              <Ionicons name={on ? 'star' : 'star-outline'} size={22} color={on ? colors.gold : colors.muted} />
            </TouchableOpacity>
          );
        })}
      </Card>

      <Head icon="images-outline" title={`Galeria da empresa (${(biz.gallery || []).length})`} sub="Fotos da equipe, dos produtos e da estrutura. É um perfil empresarial: nada de fotos pessoais." />
      <Card>
        <Text style={styles.label}>1. O que aparece nas fotos?</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4 }}>
          {GALLERY_TYPES.map((t) => (
            <Pick key={t.key} small icon={t.icon} label={t.label} on={photoType === t.key} onPress={() => setPhotoType(t.key)} />
          ))}
        </View>
        <Text style={styles.label}>2. Legenda (opcional)</Text>
        <Input value={caption} onChangeText={setCaption} placeholder={photoType === 'equipe' ? 'Ex.: Equipe da entrega' : photoType === 'produtos' ? 'Ex.: Linha de cafés especiais' : 'Ex.: Nossa loja na Vila Mariana'} />
        <Button small title={subindo ? `Enviando ${subindo} foto(s)…` : '3. Escolher fotos do celular (até 10)'} onPress={subindo ? undefined : addPhoto} />
        {(biz.gallery || []).length ? (
          <>
            {/* Filtro: ver todas ou só um tipo. */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 14 }}>
              {[{ key: 'todas', label: 'Todas', icon: 'apps-outline' }, ...GALLERY_TYPES].map((t) => {
                const n = t.key === 'todas' ? (biz.gallery || []).length : (biz.gallery || []).filter((ph) => ph.type === t.key).length;
                return <Pick key={t.key} small icon={t.icon} label={`${t.label} (${n})`} on={filtroGaleria === t.key} onPress={() => setFiltroGaleria(t.key)} />;
              })}
            </View>
            <View style={[styles.gGrid, { marginTop: 6 }]}>
              {(biz.gallery || [])
                .filter((ph) => filtroGaleria === 'todas' || ph.type === filtroGaleria)
                .map((ph) => (
                  <View key={ph.id} style={styles.gItem}>
                    <View>
                      <Photo uri={ph.photo} style={styles.gImg} fallback="🏢" />
                      <TouchableOpacity onPress={() => removePhoto(ph)} style={styles.gDel} accessibilityLabel="Remover foto" hitSlop={6}>
                        <Ionicons name="close" size={14} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                    {/* Tipo e legenda embaixo da foto (não por cima dela). */}
                    <Text style={styles.gTipo} numberOfLines={1}>{(GALLERY_TYPES.find((t) => t.key === ph.type) || {}).label}</Text>
                    {ph.caption ? <Text style={styles.gCap} numberOfLines={2}>{ph.caption}</Text> : null}
                  </View>
                ))}
            </View>
          </>
        ) : null}
      </Card>

      <Head icon="git-network-outline" title="Atuação nos negócios" sub="O que a sua empresa faz nos negócios do Realyz. Define quem pode enviar propostas para você." />
      <Card>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {ROLES.map((ro) => (
            <Pick key={ro.key} icon={ro.icon} label={ro.label} on={roles.includes(ro.key)} onPress={() => toggleRole(ro.key)} />
          ))}
        </View>
        {roles.length ? (
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>{ROLES.filter((ro) => roles.includes(ro.key)).map((ro) => ro.hint).join(' · ')}</Text>
        ) : null}
      </Card>

      <Head icon="grid-outline" title="O que a empresa faz" sub="Digite a atividade (ou o número do CNAE do seu cartão CNPJ) e escolha. O Realyz monta o resto pela sua atividade." />
      <Card>
        {atividades.map((a) => (
          <View key={a.id} style={styles.atv}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name} numberOfLines={1}>{a.nome}</Text>
              <Text style={styles.sub}>{a.livre ? 'Atividade escrita por você' : cnaeTexto(a.cnae)}</Text>
            </View>
            <TouchableOpacity onPress={() => tirarAtividade(a)} accessibilityLabel={`Tirar ${a.nome}`} style={{ padding: 4 }}>
              <Ionicons name="close" size={18} color={colors.muted} />
            </TouchableOpacity>
          </View>
        ))}
        {!atividades.length || addAtv ? (
          <>
            <Input value={qAtv} onChangeText={setQAtv} placeholder={atividades.length ? 'Digite a outra atividade' : 'Ex.: loja de celulares, restaurante, 4752'} autoFocus={addAtv} />
            {buscarAtividades(qAtv).map((a) => (
              <TouchableOpacity key={a.id} style={styles.atvOpc} onPress={() => addAtividade(a)} accessibilityLabel={`Escolher ${a.nome}`}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name} numberOfLines={1}>{a.nome}</Text>
                  <Text style={styles.sub}>{cnaeTexto(a.cnae)}</Text>
                </View>
                <Ionicons name="add-circle-outline" size={22} color={colors.primary} />
              </TouchableOpacity>
            ))}
            {/* Nenhuma das opções serve? Adiciona o que a empresa escreveu. */}
            {qAtv.trim().length >= 2 ? (
              <TouchableOpacity style={[styles.atvOpc, { borderStyle: 'dashed' }]} onPress={() => addAtividade({ id: 'livre:' + qAtv.trim().slice(0, 60), nome: qAtv.trim(), livre: true })} accessibilityLabel={`Adicionar ${qAtv.trim()}`}>
                <Ionicons name="add-circle" size={22} color={colors.primary} />
                <Text style={[styles.name, { marginLeft: 8, flex: 1 }]} numberOfLines={1}>Adicionar "{qAtv.trim()}"</Text>
              </TouchableOpacity>
            ) : null}
          </>
        ) : (
          <TouchableOpacity onPress={() => setAddAtv(true)} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }} accessibilityLabel="Adicionar outra atividade">
            <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
            <Text style={{ color: colors.primaryDark, fontWeight: '800', marginLeft: 6 }}>Adicionar outra atividade</Text>
          </TouchableOpacity>
        )}
      </Card>
      {sectorKeys.map((k) => {
        const sec = SECTORS.find((x) => x.key === k);
        if (!sec) return null;
        const open = openSector === k;
        const list = sectors[k] || [];
        const extra = list.filter((sg) => !sec.segments.includes(sg));
        return (
          <Card key={k} style={open ? { borderColor: colors.gold, borderWidth: 1.5 } : null}>
            <TouchableOpacity onPress={() => setOpenSector(open ? null : k)} activeOpacity={0.8}>
              <Row>
                <Ionicons name={sec.icon} size={18} color={colors.primary} />
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={styles.name}>{sec.label}</Text>
                  <Text style={styles.sub} numberOfLines={1}>{list.length ? list.join(' · ') : 'Nenhum segmento marcado'}</Text>
                </View>
                <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} />
              </Row>
            </TouchableOpacity>
            {open ? (
              <>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
                  {[...sec.segments, ...extra].map((sg) => (
                    <Pick key={sg} small label={sg} on={list.includes(sg)} onPress={() => toggleSegment(k, sg)} />
                  ))}
                </View>
                <Row style={{ marginTop: 4 }}>
                  <View style={{ flex: 1 }}>
                    <Input value={custom} onChangeText={setCustom} placeholder="Outro segmento" onSubmitEditing={addCustom} />
                  </View>
                  <TouchableOpacity onPress={addCustom} style={styles.plus} accessibilityLabel="Adicionar segmento">
                    <Ionicons name="add" size={20} color="#1A1200" />
                  </TouchableOpacity>
                </Row>
              </>
            ) : null}
          </Card>
        );
      })}

      <Head icon="chatbubbles-outline" title="Depoimentos de quem comprou" sub="Escolha quais depoimentos ficam expostos na sua página. Só clientes com compra verificada podem escrever." />
      {pendingReviews.length ? <Badge label={`${pendingReviews.length} novo(s) para aprovar`} color={colors.accent} /> : null}
      {biz.reviews.map((rv) => {
        const who = reviewer(state, rv);
        return (
          <Card key={rv.id} style={rv.shown ? { borderColor: colors.success } : null}>
            <Row>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{who.name}</Text>
                <Row style={{ marginTop: 2 }}>
                  <Stars value={rv.stars} size={12} />
                  <Text style={[styles.sub, { marginLeft: 6, marginTop: 0 }]}>{rv.time}{rv.product ? ` · ${rv.product}` : ''}</Text>
                </Row>
              </View>
              <TouchableOpacity onPress={() => toggleReview(rv)} style={[styles.expose, rv.shown && styles.exposeOn]}>
                <Ionicons name={rv.shown ? 'eye' : 'eye-off-outline'} size={14} color={rv.shown ? colors.success : colors.muted} />
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.exposeText, rv.shown && { color: colors.success, fontWeight: '800' }]}>{rv.shown ? 'Exposto' : 'Oculto'}</Text>
              </TouchableOpacity>
            </Row>
            <Text style={{ color: colors.text, marginTop: 8, lineHeight: 19 }}>“{rv.text}”</Text>
          </Card>
        );
      })}

      <Head icon="videocam-outline" title="Vídeos de propaganda" sub="Aparecem na guia Propagandas da sua página. O vídeo fica guardado no servidor do Realyz." />
      <Card>
        <Input value={adTitle} onChangeText={setAdTitle} placeholder="Título da propaganda" />
        <TouchableOpacity style={styles.file} onPress={pickAd}>
          <Ionicons name={adFile ? 'film' : 'folder-open-outline'} size={20} color={colors.primary} />
          <Text style={{ color: adFile ? colors.text : colors.primary, fontWeight: '700', marginLeft: 8, flex: 1 }} numberOfLines={1}>
            {adFile ? `${adFile.name} · ${adFile.size} MB · ${adFile.length}` : 'Escolher vídeo .mp4 (até 1 GB)'}
          </Text>
        </TouchableOpacity>
        <Button title={adFee ? `Pagar ${brl(adFee)} e publicar` : 'Publicar propaganda'} onPress={uploadAd} />
      </Card>
      {(biz.ads || []).map((ad) => (
        <Card key={ad.id}>
          <Row>
            <Ionicons name="megaphone-outline" size={20} color={colors.primary} />
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.name} numberOfLines={1}>{ad.title}</Text>
              <Text style={styles.sub}>{ad.length} · {ad.views} visualizações</Text>
            </View>
            <TouchableOpacity onPress={() => removeAd(ad)} accessibilityLabel="Remover propaganda">
              <Ionicons name="trash-outline" size={20} color={colors.danger} />
            </TouchableOpacity>
          </Row>
        </Card>
      ))}

      <TouchableOpacity onPress={() => setShowMedia(!showMedia)} activeOpacity={0.8}>
        <Head icon="musical-notes-outline" title={`Música, vídeo e obra (opcional) ${showMedia ? '▲' : '▼'}`} sub="Para artistas e empresas que vendem conteúdo: o arquivo fica no servidor do Realyz e aparece na guia Músicas." />
      </TouchableOpacity>

      {showMedia ? (
        <>
          <Card style={state.mediaPlan ? { borderColor: colors.success, borderWidth: 1.5 } : null}>
            <Row>
              <Ionicons name="cloud-outline" size={20} color={state.mediaPlan ? colors.success : colors.primary} />
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Text style={styles.name}>{STORAGE_PLAN.label}</Text>
                <Text style={styles.sub}>{brl(STORAGE_PLAN.price)} {STORAGE_PLAN.detail}</Text>
              </View>
              {state.mediaPlan ? <Badge label="Ativo" color={colors.success} /> : <Button small title="Assinar" onPress={subscribe} />}
            </Row>
            {!state.mediaPlan ? <Text style={[styles.sub, { marginTop: 8 }]}>Ou pague só por envio: MP3 {brl(UPLOAD_PLANS.musica.fee)} · vídeo {brl(UPLOAD_PLANS.video.fee)} · foto de obra {brl(UPLOAD_PLANS.obra.fee)}</Text> : null}
          </Card>

          <Card>
            <Row style={{ marginBottom: 10 }}>
              {Object.entries(UPLOAD_PLANS).map(([k, p]) => {
                const on = k === kind;
                return (
                  <TouchableOpacity key={k} onPress={() => { setKind(k); setFile(null); }} style={[styles.kind, on && styles.kindOn]}>
                    <Ionicons name={p.icon} size={18} color={on ? colors.primaryDark : colors.muted} />
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.kindText, on && { color: colors.primaryDark, fontWeight: '800' }]}>{p.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </Row>
            <Input value={title} onChangeText={setTitle} placeholder={kind === 'obra' ? 'Nome da obra' : kind === 'video' ? 'Título do vídeo' : 'Nome da faixa'} />
            <TouchableOpacity style={styles.file} onPress={pick}>
              <Ionicons name={file ? 'document-attach' : 'folder-open-outline'} size={20} color={colors.primary} />
              <Text style={{ color: file ? colors.text : colors.primary, fontWeight: '700', marginLeft: 8, flex: 1 }} numberOfLines={1}>
                {file ? `${file.name} · ${file.size} MB` : `Escolher arquivo ${plan.ext} (${plan.limit})`}
              </Text>
            </TouchableOpacity>
            <Input value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder={kind === 'obra' ? 'Preço da obra (R$)' : 'Preço para baixar (R$) · vazio = grátis'} />
            <Row style={{ justifyContent: 'space-between', marginBottom: 10 }}>
              <Text style={styles.sub}>Custo do servidor</Text>
              <Text style={{ fontWeight: '700', color: fee ? colors.text : colors.success }}>{fee ? brl(fee) : 'Incluso no plano'}</Text>
            </Row>
            <Button title={fee ? `Pagar ${brl(fee)} e publicar` : 'Publicar'} onPress={upload} />
          </Card>

          <Text style={styles.h2}>Seus conteúdos ({mine.length})</Text>
          {mine.length === 0 ? <Text style={styles.sub}>Nada publicado ainda.</Text> : null}
          {mine.map((m) => (
            <Card key={m.id}>
              <Row>
                <Ionicons name={UPLOAD_PLANS[m.kind].icon} size={20} color={colors.primary} />
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={styles.name}>{m.title}</Text>
                  <Text style={styles.sub}>
                    {m.file} · {m.price ? brl(m.price) : 'grátis'} · {m.plays} plays
                  </Text>
                </View>
                <TouchableOpacity onPress={() => dispatch({ type: 'MEDIA_REMOVE', id: m.id })} accessibilityLabel="Remover">
                  <Ionicons name="trash-outline" size={20} color={colors.danger} />
                </TouchableOpacity>
              </Row>
            </Card>
          ))}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  atv: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 12, borderWidth: 1.5, borderColor: colors.primary, backgroundColor: '#FFFBEF', marginBottom: 8 },
  atvOpc: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', marginTop: 6 },
  name: { fontWeight: '700', color: colors.text },
  sub: { color: colors.muted, fontSize: 12, marginTop: 2 },
  label: { color: colors.muted, fontSize: 12, fontWeight: '700', marginBottom: 4 },
  h2: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 8, marginBottom: 4 },
  h2Inline: { fontSize: 16, fontWeight: '700', color: colors.text, marginLeft: 8, flex: 1 },
  headIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  kind: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 12, borderWidth: 1, borderColor: colors.border, marginHorizontal: 3 },
  kindOn: { backgroundColor: '#FFFFFF', borderColor: colors.primary },
  kindText: { fontSize: 11, fontWeight: '700', color: colors.primaryDark, marginTop: 3 },
  file: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderStyle: 'dashed', borderColor: colors.primary, borderRadius: 12, padding: 12, marginBottom: 10 },

  preview: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 16, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  previewGlowGold: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(226,182,73,0.28)', top: -90, right: -60 },
  previewGlowBlue: { position: 'absolute', width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(47,116,208,0.28)', bottom: -80, left: -50 },
  previewLogo: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  previewName: { color: colors.text, fontWeight: '800', fontSize: 18 },
  previewTag: { color: colors.primaryDark, fontWeight: '700', fontSize: 12, marginTop: 2 },
  previewSub: { color: colors.muted, fontSize: 11, marginTop: 4 },
  previewBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.gold, borderRadius: 12, paddingVertical: 9, marginTop: 14 },
  previewBtnText: { color: NIGHT, fontWeight: '800', marginLeft: 6 },

  pick: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 11, paddingVertical: 7, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(168,121,10,0.35)', backgroundColor: 'rgba(251,241,214,0.5)', marginRight: 6, marginBottom: 6 },
  pickSmall: { paddingHorizontal: 9, paddingVertical: 5 },
  pickOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  pickText: { color: colors.primaryDark, fontWeight: '700', fontSize: 12 },
  plus: { width: 42, height: 42, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginLeft: 8, marginBottom: 10 },

  gGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  gItem: { width: '31.5%', marginBottom: 12 },
  gImg: { width: '100%', aspectRatio: 1, borderRadius: 12 },
  gTipo: { color: colors.primaryDark, fontSize: 11, fontWeight: '800', marginTop: 4 },
  gCap: { color: colors.muted, fontSize: 11, marginTop: 1 },
  gDel: { position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(217,83,79,0.9)', alignItems: 'center', justifyContent: 'center' },
  prodRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  order: { color: colors.primaryDark, fontWeight: '800', marginRight: 8 },
  expose: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 9, paddingVertical: 5 },
  exposeOn: { borderColor: colors.success },
  exposeText: { color: colors.muted, fontWeight: '700', fontSize: 11, marginLeft: 4 },
});
