import './src/pipModal'; // janelinha: só o player por cima (antes de qualquer tela)
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, TouchableOpacity, StyleSheet, Platform, Alert, BackHandler, ToastAndroid, ActivityIndicator, Image, Animated, Easing } from 'react-native';
import { Text, setTextBoost, BIG_TEXT_KEY, fontesProntas } from './src/responsive';
import { useFonts } from 'expo-font';
import { Sora_700Bold } from '@expo-google-fonts/sora';
import { Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { BackProvider, createBackStack } from './src/back';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { unseenNotifs } from './src/components/Notifications';
import { StoreProvider, useStore, StoreCongelada } from './src/store';
import { colors, brl, ROLE_LABELS, soft } from './src/theme';

import LoginScreen from './src/screens/LoginScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import VoiceAssistant from './src/screens/VoiceAssistant';
import { LotusMic } from './src/components/LotusFlower';
import HomeScreen from './src/screens/cliente/home/HomeScreen';
import StoriesScreen from './src/screens/StoriesScreen';
import EncontrosScreen from './src/screens/cliente/EncontrosScreen';
import NegociosScreen, { NEGOCIOS_KINDS } from './src/screens/cliente/NegociosScreen';
import AnuncieScreen from './src/screens/AnuncieScreen';
import StoreScreen, { FoodScreen } from './src/screens/cliente/StoreScreen';
import ServicesScreen from './src/screens/cliente/ServicesScreen';
import OrdersScreen from './src/screens/cliente/OrdersScreen';
import DashboardScreen from './src/screens/empresa/DashboardScreen';
import CrmScreen from './src/screens/empresa/CrmScreen';
import { crmSyncVisits } from './src/crm';
import AdminSupport from './src/screens/admin/AdminSupport';
const CRM_PRESTADOR = ['prestador', 'aulas', 'online'];
const CrmPrestador = () => <CrmScreen board="prestador" boards={CRM_PRESTADOR} />;
import InventoryScreen from './src/screens/empresa/InventoryScreen';
import FinanceScreen from './src/screens/empresa/FinanceScreen';
import B2BScreen from './src/screens/empresa/B2BScreen';
import DriverScreen, { PrestadorGanhos, PrestadorNegocio } from './src/screens/prestador/DriverScreen';
import AgendaScreen from './src/screens/prestador/AgendaScreen';
import SupplierScreen from './src/screens/fornecedor/SupplierScreen';
import { AdminOverview, AdminModeration, AdminSignups, CentralScreen } from './src/screens/admin/AdminScreens';
import AdminMarket from './src/screens/admin/AdminMarket';
import CategoryMenu from './src/components/CategoryMenu';
import UpdateGate from './src/components/UpdateGate';
import AvisoConexao from './src/components/AvisoConexao';
import AcordoPioneiro from './src/components/AcordoPioneiro';
import { parametrosDoSite, lerIntencaoVaga, limparIntencaoVaga } from './src/pioneiro';
import { loginTitular } from './src/api';
import { userFromServer, usarConta } from './src/serverAuth';
import { AdminSystem, NoteModal, SYSTEM_MAP } from './src/screens/admin/AdminSystem';
import { WakeWordListener } from './src/wakeWord';
import { useTemSomAberto } from './src/somAberto';
import { useLotusPeloFone } from './src/vozFone';
import { loadVoicePrint } from './src/voicePrint';
import { loadPanic, panicConfig } from './src/panic';
import { RideWatcher } from './src/rideRules';
import DocsCenter from './src/components/DocsCenter';
import { PublicOrgModal } from './src/components/PublicOrg';
import UserPageModal from './src/components/UserPageModal';
import ServerPageModal from './src/components/ServerPageModal';
import VideoEditor from './src/components/VideoEditor';
import Ferramentas from './src/components/Ferramentas';
import PagesScreen from './src/screens/cliente/PagesScreen';
import { VideoCallHost } from './src/components/LiveVideo';
import TermoReaceite from './src/components/TermoReaceite';
import AccountBlocked from './src/components/AccountBlocked';
import LotusSOS from './src/components/LotusSOS';
import SecurityEvents from './src/components/SecurityEvents';
import DeskShell, { useDesktop } from './src/web/DeskShell';
import CamBubble, { TelaBubble } from './src/components/CamBubble';
import Landing from './src/web/Landing';
import IntroApp from './src/components/IntroApp';
import { getSavedUsers } from './src/accounts';
import ServerSync from './src/components/ServerSync';
import ChatServidor from './src/components/ChatServidor';
import TelaSegura from './src/components/TelaSegura';
import { FavLiveAlerts } from './src/components/FavKit';
import { useFavs } from './src/favorites';
import { SoftAlertHost, installSoftAlert } from './src/components/SoftAlert';

// Avisos no estilo do Realyz no app inteiro (no lugar da caixa cinza do Android).
installSoftAlert();
import { callNow } from './src/phone';
import { getDevicePoint } from './src/geo';
import { triggerDuress, triggerSilent } from './src/duress';
import { syncAlert, syncAlertPlace } from './src/securitySync';
import { stopSpeaking } from './src/voice';
import { findNavigation, navReply } from './src/voiceNav';
import { findMandadoAction } from './src/voiceMandados';
import LotusCartao from './src/components/LotusCartao';
import { openAction, findProfile, openReply } from './src/voiceIntents';
import { stripWake } from './src/wakeMatch';
import { speakSoft, prepareVoice } from './src/voice';
import { loadModelAos } from './src/lm/lotusLM';
import { UserProfileModal, PeopleSearchModal } from './src/components/People';
import { listenInviteLinks, savePendingInvite, takePendingInvite, parseInviteUrl, resolveInvite } from './src/callInvite';
import { CompanyProfileModal } from './src/components/CompanyProfile';
import GiftSheet from './src/components/GiftSheet';
import CartSheet, { CartIcon, PedidosIcon } from './src/components/CartSheet';
import { PixPayHost } from './src/components/PixPay';
import RateSheet, { LoyaltyNotifier } from './src/components/RateSheet';
import VenueSheet, { VenuePill } from './src/components/VenueSheet';
import AlertPill from './src/components/AlertPill';
import { GlobalLive } from './src/components/LiveBits';
import ProviderProfile from './src/screens/cliente/ProviderProfile';
import { ProviderPreviewModal } from './src/components/ProviderPreview';
import TransitScreen from './src/screens/cliente/TransitScreen';
import TransporteEmpresaScreen from './src/screens/empresa/TransporteEmpresaScreen';
import HospedagemScreen from './src/screens/cliente/HospedagemScreen';
import HospedagemEmpresaScreen from './src/screens/empresa/HospedagemEmpresaScreen';
import TrabalhoEmpresaScreen from './src/screens/cliente/TrabalhoEmpresaScreen';
import InternetScreen from './src/screens/cliente/InternetScreen';
import { AuditoriaRecebida } from './src/components/AuditoriaVoz';
import InternetEmpresaScreen from './src/screens/empresa/InternetEmpresaScreen';
import { ConviteEquipeHost, MaletaTrabalho } from './src/components/EquipeKit';
import SosScreen from './src/screens/cliente/SosScreen';
import ArtistsScreen from './src/screens/cliente/ArtistsScreen';
import PageScreen from './src/screens/empresa/PageScreen';
import JobsScreen from './src/screens/cliente/JobsScreen';
import DesapegoScreen from './src/screens/cliente/DesapegoScreen';
import OngsScreen from './src/screens/cliente/OngsScreen';
import ReelsScreen from './src/screens/cliente/ReelsScreen';
import ArenaScreen from './src/screens/cliente/ArenaScreen';
import SalasScreen from './src/screens/empresa/SalasScreen';
import { ScreenShareBar } from './src/components/ScreenShareKit';
import { LiveOnAirBar } from './src/components/LiveVideo';
import { StationProfileHost } from './src/components/StationProfile';
import PipManager from './src/components/PipManager';
import { minimizeApp, playingKind, useVideoFullState } from './src/pip';
import { openProfileMenu } from './src/profileMenu';
import { ProductSheetHost } from './src/components/ProductSheet';
import { SupplierShowcaseHost } from './src/components/SupplierShowcase';
import RadiosScreen from './src/screens/cliente/RadiosScreen';
import Aurora from './src/components/Aurora';
import IconeLuz, { luzDe } from './src/components/IconeLuz';
import { vidro, degrade } from './src/luz';
import { RadioHost, RadioHeaderSlot } from './src/components/RadioKit';
import { ArtistSheetHost } from './src/components/ArtistSheet';
import { ArtistShowHost } from './src/components/ArtistBooking';
import { MediaViewerHost } from './src/components/MediaViewer';
import { PhotoEditorHost } from './src/components/PhotoEditor';
import { LicitacoesHost, PerfilOrgaoHost } from './src/components/Licitacoes';
import { OrgaoScreen, SolicitacoesOrgaoScreen, EventosOrgaoScreen } from './src/screens/orgao/OrgaoScreens';
import { ServerProfileHost } from './src/components/ServerProfile';
import { onLiveKeep } from './src/liveKeep';
import { VozSalaBar, VozSalaHost } from './src/components/VozSala';
import { ComprasGateModal, useComprasStatus } from './src/components/ComprasGate';
import { useCarteiraReal } from './src/serverShop';
import { DestacarHost } from './src/components/Destacar';
import CuponsBoasVindas from './src/components/CuponsBoasVindas';
import { atualizarMeiValores } from './src/meiValoresSync';
import { installCameraPick } from './src/web/cameraPick';
// Site: escolhe a webcam de verdade sozinho (pula DroidCam, OBS e outras câmeras virtuais).
if (Platform.OS === 'web') installCameraPick();
// Site no computador: guarda os arquivos do app no próprio computador (tools/site/sw.js), para abrir
// rápido sem baixar tudo de novo. Só no site publicado (realyz.com.br), não no teste local.
if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.serviceWorker && typeof location !== 'undefined' && /realyz\.com\.br$/.test(location.hostname)) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
import { usePush } from './src/pushNotifications';
import { TvFloat, LiveFloat, MusicFloat, useMusicBarAberta, MUSIC_BAR_H } from './src/components/FloatPlayers';
import { ClipesFloat } from './src/components/ClipesPlayer';
import { BioGateModal, LockedScreen, canOpenTab, isVerified, useServerBio, PrazoBioLock } from './src/components/BioGate';
import HRScreen from './src/screens/empresa/HRScreen';
import { TechScreen, AgroScreen } from './src/screens/cliente/TechAgroScreen';
import { ElectronicsScreen, FashionScreen, HomeGoodsScreen, AppliancesScreen, FurnitureScreen, VariousScreen, EXTRA_SECTOR_KEYS, SECTOR_SCREENS } from './src/screens/cliente/ShopSectorScreen';
import { SHOP_SECTORS } from './src/shopSectorsData';
import SwipePages from './src/components/SwipePages';
import { KeyboardLift } from './src/keyboard';
import { TelaAtivaProvider } from './src/ritmo';
import { useRolando } from './src/rolagem';

// Cada perfil enxerga abas diferentes dentro do MESMO app.
// Uma aba: na frente, desenha normalmente; guardada atrás, fica parada (não redesenha com as mudanças
// do app, não consulta o servidor e pausa vídeo).
const AbaGuardada = React.memo(
  function AbaGuardada({ ativa, Comp, ...props }) {
    return (
      <StoreCongelada ativa={ativa}>
        <TelaAtivaProvider ativa={ativa}>
          <Comp {...props} />
        </TelaAtivaProvider>
      </StoreCongelada>
    );
  },
  (antes, depois) => !antes.ativa && !depois.ativa && antes.Comp === depois.Comp
);
// A Community (Início) agora fica guardada: os vídeos do feed pausam quando ela vai para trás
// (FeedVideo usa useAtivo) e Ao vivo/Trends fecham sozinhos (HomeScreen.js, CommunityExtras).
const NAO_GUARDAR = ['reels', 'arena', 'salas', 'encontros', 'radios', 'socorro', 'prestar'];
const TABS = {
  admin: [
    { key: 'geral', label: 'Geral', icon: 'shield-checkmark-outline', Comp: AdminOverview },
    { key: 'sistema', label: 'Sistema', icon: 'git-network-outline', Comp: AdminSystem },
    { key: 'mercado', label: 'Mercado', icon: 'analytics-outline', Comp: AdminMarket },
    { key: 'moderacao', label: 'Moderação', icon: 'flag-outline', Comp: AdminModeration },
    { key: 'suporte', label: 'Suporte', icon: 'headset-outline', Comp: AdminSupport },
    { key: 'cadastros', label: 'Cadastros', icon: 'checkmark-done-outline', Comp: AdminSignups },
    { key: 'perfil', label: 'Perfil', icon: 'person-circle-outline', Comp: ProfileScreen },
  ],
  cliente: [
    // Community vem primeiro: é a aba que abre quando o app inicia.
    { key: 'stories', label: 'Início', icon: 'people-circle-outline', Comp: StoriesScreen },
    { key: 'home', label: 'Loja', icon: 'bag-handle-outline', Comp: HomeScreen },
    // Negócios (no lugar do Date): imóveis, veículos e máquinas, para comprar ou alugar.
    // A chave é 'bens' (e não 'negocios') porque 'negocios' já é a aba de negociações B2B do perfil Empresa.
    { key: 'bens', label: 'Negócios', icon: 'business-outline', Comp: NegociosScreen },
    { key: 'food', label: 'Comida', icon: 'restaurant-outline', Comp: FoodScreen },
    { key: 'servicos', label: 'Serviços', icon: 'construct-outline', Comp: ServicesScreen },
    // Pedidos: sem botão na barra de baixo. Abre pelo carrinho do topo (ao lado de mensagens) e pela Lotus.
    { key: 'pedidos', label: 'Pedidos', icon: 'receipt-outline', Comp: OrdersScreen, hidden: true },
    { key: 'perfil', label: 'Perfil', icon: 'person-circle-outline', Comp: ProfileScreen },
    // Abertas pelo menu ⋮ (e pelo SOS da aba Perfil): não ocupam lugar na barra de baixo.
    // Reels: sem botão na barra. Abre arrastando a página inicial para a direita (como no Instagram)
    // ou pela Lotus; para publicar, é a opção Reel do botão de publicação.
    { key: 'reels', label: 'Reels', icon: 'play-circle-outline', Comp: ReelsScreen, hidden: true },
    // Anuncie no Realyz: espaços de publicidade com preço fechado (menu ⋮ e Lotus).
    { key: 'anuncie', label: 'Anuncie', icon: 'megaphone-outline', Comp: AnuncieScreen, hidden: true },
    // Date: sem botão na barra. Abre pelo coraçãozinho discreto do Perfil (e pelo menu ⋮ e pela Lotus).
    { key: 'encontros', label: 'Date', icon: 'heart-outline', Comp: EncontrosScreen, hidden: true },
    { key: 'transporte', label: 'Transporte', icon: 'bus-outline', Comp: TransitScreen, hidden: true },
    // Viagens: hotéis, pousadas, temporada e passeios (botão Viagens no topo do Início, menu ⋮ e Lotus).
    { key: 'hospedagem', label: 'Viagens', icon: 'bed-outline', Comp: HospedagemScreen, hidden: true },
    // Trabalho na empresa: o painel do funcionário que uma empresa liberou (maleta no topo).
    { key: 'trabalho', label: 'Trabalho', icon: 'briefcase-outline', Comp: TrabalhoEmpresaScreen, hidden: true },
    // Internet: planos das operadoras parceiras, viabilidade no endereço e contrato assinado com o rosto (menu ⋮).
    { key: 'internet', label: 'Internet', icon: 'wifi-outline', Comp: InternetScreen, hidden: true },
    { key: 'socorro', label: 'Socorro', icon: 'medkit-outline', Comp: SosScreen, hidden: true },
    // Central 24 h: só para os operadores designados pelo administrador (aparece no Perfil).
    { key: 'central', label: 'Central 24 h', icon: 'shield-outline', Comp: CentralScreen, hidden: true },
    { key: 'artistas', label: 'Artistas', icon: 'musical-notes-outline', Comp: ArtistsScreen, hidden: true },
    { key: 'vagas', label: 'Empregos', icon: 'briefcase-outline', Comp: JobsScreen, hidden: true },
    { key: 'paginas', label: 'Páginas', icon: 'albums-outline', Comp: PagesScreen, hidden: true },
    { key: 'desapego', label: 'Desapego', icon: 'pricetags-outline', Comp: DesapegoScreen, hidden: true },
    { key: 'ongs', label: 'ONGs', icon: 'heart-outline', Comp: OngsScreen, hidden: true },
    { key: 'arena', label: 'Arena Gamer', icon: 'game-controller-outline', Comp: ArenaScreen, hidden: true },
    // Hub de Negócios: atendimento ao vivo e reuniões das empresas (separado da Arena Gamer).
    { key: 'salas', label: 'Hub de Negócios', icon: 'headset-outline', Comp: SalasScreen, hidden: true },
    // Empresa de ônibus: linhas da cidade e viagens (abre pelo Painel › Ônibus).
    { key: 'onibus', label: 'Ônibus', icon: 'bus-outline', Comp: TransporteEmpresaScreen, hidden: true },
    { key: 'radios', label: 'Rádios', icon: 'radio-outline', Comp: RadiosScreen, hidden: true },
    { key: 'tecnologia', label: 'Tecnologia', icon: 'hardware-chip-outline', Comp: TechScreen, hidden: true },
    { key: 'agro', label: 'Agro', icon: 'leaf-outline', Comp: AgroScreen, hidden: true },
    { key: 'eletronicos', label: 'Eletrônicos', icon: 'phone-portrait-outline', Comp: ElectronicsScreen, hidden: true },
    { key: 'vestuario', label: 'Vestuário', icon: 'shirt-outline', Comp: FashionScreen, hidden: true },
    { key: 'casa', label: 'Utensílios domésticos', icon: 'home-outline', Comp: HomeGoodsScreen, hidden: true },
    { key: 'eletrodomesticos', label: 'Eletrodomésticos', icon: 'snow-outline', Comp: AppliancesScreen, hidden: true },
    { key: 'moveis', label: 'Móveis e decoração', icon: 'bed-outline', Comp: FurnitureScreen, hidden: true },
    { key: 'varios', label: 'Vários', icon: 'apps-outline', Comp: VariousScreen, hidden: true },
    // Setores novos do Shop (Beleza, Esporte, Bebês, Pet, Auto e moto, Construção, Livros, Brinquedos, Música, Joias).
    ...EXTRA_SECTOR_KEYS.map((k) => ({ key: k, label: SHOP_SECTORS[k].title, icon: SHOP_SECTORS[k].ion, Comp: SECTOR_SCREENS[k], hidden: true })),
    // Loja geral (todas as lojas): aberta pelo Shop do Início e pela busca.
    { key: 'loja', label: 'Loja', icon: 'bag-handle-outline', Comp: StoreScreen, hidden: true },
  ],
  empresa: [
    { key: 'painel', label: 'Painel', icon: 'speedometer-outline', Comp: DashboardScreen },
    { key: 'clientes', label: 'Clientes', icon: 'chatbubbles-outline', Comp: CrmScreen },
    { key: 'estoque', label: 'Estoque', icon: 'file-tray-stacked-outline', Comp: InventoryScreen },
    { key: 'caixa', label: 'Caixa', icon: 'wallet-outline', Comp: FinanceScreen },
    { key: 'negocios', label: 'Negócios', icon: 'swap-horizontal-outline', Comp: B2BScreen },
    { key: 'rh', label: 'RH', icon: 'people-outline', Comp: HRScreen },
    { key: 'pagina', label: 'Página', icon: 'albums-outline', Comp: PageScreen },
    { key: 'perfil', label: 'Perfil', icon: 'person-circle-outline', Comp: ProfileScreen },
    // Anúncios e propaganda da empresa (abre pelo Painel › Divulgação).
    { key: 'anuncie', label: 'Anuncie', icon: 'megaphone-outline', Comp: AnuncieScreen, hidden: true },
    // Hub de Negócios: recepção ao vivo, atendimento com tela compartilhada e reuniões da equipe (Painel).
    { key: 'salas', label: 'Hub de Negócios', icon: 'headset-outline', Comp: SalasScreen, hidden: true },
    // Community para a empresa ver o feed sem trocar de perfil (quando a conta não tem perfil de usuário).
    { key: 'stories', label: 'Início', icon: 'people-circle-outline', Comp: StoriesScreen, hidden: true },
    // Hotel, pousada ou temporada: anúncios, reservas e a ligação com a FNRH (Painel › Hospedagem).
    { key: 'hospedar', label: 'Hospedagem', icon: 'bed-outline', Comp: HospedagemEmpresaScreen, hidden: true },
    // Operadora de internet: planos, contrato, mapa de cobertura (KMZ) e pedidos (Painel › Internet).
    { key: 'internetOp', label: 'Internet', icon: 'wifi-outline', Comp: InternetEmpresaScreen, hidden: true },
  ],
  // Órgão público (prefeitura, escola, secretaria, caixa escolar): conta própria criada no Cadastre-se.
  // Perfil do órgão com vitrine e localização, solicitações de orçamento e serviço aos prestadores e
  // eventos e vendas da comunidade (ingresso, lanche, arrecadações).
  orgao: [
    { key: 'orgao', label: 'Órgão', icon: 'library-outline', Comp: OrgaoScreen },
    { key: 'solicitacoes', label: 'Solicitações', icon: 'document-text-outline', Comp: SolicitacoesOrgaoScreen },
    { key: 'eventos', label: 'Eventos', icon: 'calendar-outline', Comp: EventosOrgaoScreen },
    { key: 'stories', label: 'Início', icon: 'people-circle-outline', Comp: StoriesScreen },
    { key: 'perfil', label: 'Perfil', icon: 'person-circle-outline', Comp: ProfileScreen },
    { key: 'estoque', label: 'Produtos', icon: 'file-tray-stacked-outline', Comp: InventoryScreen, hidden: true },
    { key: 'caixa', label: 'Caixa', icon: 'wallet-outline', Comp: FinanceScreen, hidden: true },
  ],
  // Sem botão "Início": ele repetia a Community. A Community é o feed (o mesmo do usuário).
  prestador: [
    { key: 'prestar', label: 'Trabalhar', icon: 'navigate-circle-outline', Comp: DriverScreen },
    { key: 'agenda', label: 'Agenda', icon: 'calendar-outline', Comp: AgendaScreen },
    { key: 'clientes', label: 'Clientes', icon: 'chatbubbles-outline', Comp: CrmPrestador },
    { key: 'ganhos', label: 'Ganhos', icon: 'wallet-outline', Comp: PrestadorGanhos },
    { key: 'negocio', label: 'Negócio', icon: 'construct-outline', Comp: PrestadorNegocio },
    { key: 'stories', label: 'Início', icon: 'people-circle-outline', Comp: StoriesScreen },
    { key: 'perfil', label: 'Perfil', icon: 'person-circle-outline', Comp: ProfileScreen },
    { key: 'vagas', label: 'Empregos', icon: 'briefcase-outline', Comp: JobsScreen, hidden: true },
    { key: 'paginas', label: 'Páginas', icon: 'albums-outline', Comp: PagesScreen, hidden: true },
    { key: 'salas', label: 'Hub de Negócios', icon: 'headset-outline', Comp: SalasScreen, hidden: true },
  ],
  // Fornecedor: painel completo de CNPJ, como a empresa (as telas de clientes, estoque, caixa, RH e
  // página servem para qualquer CNPJ). Propostas é o painel dele (produtos de atacado e pedidos B2B).
  fornecedor: [
    { key: 'propostas', label: 'Painel', icon: 'speedometer-outline', Comp: SupplierScreen },
    { key: 'clientes', label: 'Clientes', icon: 'chatbubbles-outline', Comp: CrmScreen },
    { key: 'estoque', label: 'Estoque', icon: 'file-tray-stacked-outline', Comp: InventoryScreen },
    { key: 'caixa', label: 'Caixa', icon: 'wallet-outline', Comp: FinanceScreen },
    { key: 'rh', label: 'RH', icon: 'people-outline', Comp: HRScreen },
    { key: 'pagina', label: 'Página', icon: 'albums-outline', Comp: PageScreen },
    { key: 'stories', label: 'Início', icon: 'people-circle-outline', Comp: StoriesScreen },
    { key: 'perfil', label: 'Perfil', icon: 'person-circle-outline', Comp: ProfileScreen },
    { key: 'paginas', label: 'Páginas', icon: 'albums-outline', Comp: PagesScreen, hidden: true },
    { key: 'anuncie', label: 'Anuncie', icon: 'megaphone-outline', Comp: AnuncieScreen, hidden: true },
    { key: 'salas', label: 'Hub de Negócios', icon: 'headset-outline', Comp: SalasScreen, hidden: true },
  ],
};

// Símbolo de cada perfil no botãozinho de troca do cabeçalho.
const ROLE_ICONS = { cliente: 'person', prestador: 'construct', empresa: 'business', fornecedor: 'cube', orgao: 'library', admin: 'shield-checkmark' };

function Shell({ inviteTick }) {
  const { state, dispatch } = useStore();
  useFavs(); // a bolinha do sininho acende quando um streamer favorito entra ao vivo
  // Valores do MEI do momento (DAS e limite), para o guia e para a Lotus.
  useEffect(() => {
    atualizarMeiValores();
  }, []);
  // Convite de chamada (link recebido por fora do app): depois de entrar ou se cadastrar, vai direto
  // para a sala de voz da Arena (src/callInvite.js).
  useEffect(() => {
    let alive = true;
    (async () => {
      const url = await takePendingInvite();
      const inv = parseInviteUrl(url);
      if (!inv || !alive) return;
      try {
        const r = await resolveInvite(inv);
        if (alive) dispatch({ type: 'NAV_REQUEST', go: { tab: 'arena', server: r.sid, voice: r.cid, host: r.host || null } });
      } catch (e) {
        Alert.alert('Convite de chamada', e.message || 'Não deu para abrir o convite. Peça um link novo.');
      }
    })();
    return () => {
      alive = false;
    };
  }, [inviteTick]);
  // Conta sem biometria usa só o perfil de usuário (modo social).
  const verified = isVerified(state);
  useServerBio();
  useComprasStatus();
  useCarteiraReal(state, dispatch); // conta real: saldo e extrato de verdade (servidor)
  usePush(); // notificações com o app fechado (src/pushNotifications.js)
  // Prestador: pedidos de visita e visitas aceitas entram sozinhos no CRM (aba Clientes).
  const hasProvider = !!state.myProvider;
  useEffect(() => {
    if (hasProvider) crmSyncVisits({ requests: state.visitRequests, visits: state.myVisits });
  }, [hasProvider, state.visitRequests, state.myVisits]);
  const tabs = TABS[verified ? state.activeRole : TABS.cliente ? 'cliente' : state.activeRole] || TABS[state.activeRole];
  const [tab, setTabRaw] = useState(tabs[0].key);
  // Caminho percorrido (para o botão voltar do celular): [{ role, tab }]
  const history = useRef([]);
  const backStack = useMemo(createBackStack, []);
  const lastBack = useRef(0);
  const live = useRef({});
  const [voice, setVoice] = useState(false);
  const [tabH, setTabH] = useState(70); // altura da barra de botões de baixo (a barrinha da música fica logo acima)
  const barraMusica = useMusicBarAberta();
  const videoFull = useVideoFullState(); // vídeo (TV, clipe ou live) em tela cheia: a flor da Lotus sai da frente
  // Rolando a tela: a flor desliza para fora pela direita (não tapa os botões da lista) e volta quando para.
  const rolando = useRolando();
  const saidaLotus = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(saidaLotus, { toValue: rolando ? 1 : 0, duration: rolando ? 160 : 220, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [rolando]);
  // "abrir Lotus" ouvido: a caixa já abriu e o mesmo microfone segue ouvindo o resto do pedido.
  const [wakeCapture, setWakeCapture] = useState(false);
  const [wakeLive, setWakeLive] = useState('');
  // Voz do titular: cada conta tem a sua (celular compartilhado = cada um com a própria voz).
  const voiceOwner = state.user ? state.user.id || state.user.login || state.user.cpf || state.user.cnpj || state.user.name : null;
  useEffect(() => {
    loadVoicePrint(voiceOwner);
    loadPanic(voiceOwner);
  }, [voiceOwner]);
  // Chave de segurança do motorista: nada aparece na tela, a Lotus só diz "Certo." e, em silêncio,
  // registra o alerta com GPS e dados da corrida e liga para a polícia (190).
  const stateRef = useRef(state);
  stateRef.current = state;
  const panicNow = () => {
    const cfg = panicConfig() || {};
    const st = stateRef.current;
    setVoice(false);
    setWakeCmd(null);
    setWakeCapture(false);
    stopSpeaking();
    speakSoft(cfg.decoy || 'Certo.');
    const ride = st.rides.find((r) => !r.done && !r.provider) || st.rides.find((r) => !r.done);
    const me = st.myProvider || {};
    const id = 'pa' + Date.now();
    dispatch({
      type: 'PANIC_ALERT',
      alert: {
        id,
        at: Date.now(),
        userId: st.user ? st.user.id : null,
        who: st.user ? st.user.name : 'Prestador',
        vehicle: me.vehicle || null,
        plate: me.plate || null,
        ride: ride ? { client: ride.client || (ride.provider && ride.provider.name) || null, from: ride.from || null, to: ride.to && ride.to !== '-' ? ride.to : null, service: ride.service || ride.serviceLabel || null } : null,
        point: null,
        called190: cfg.call190 !== false,
        status: 'aberto',
      },
    });
    syncAlert(id, 'chave', { tipo: 'Chave de segurança do motorista', what: ride ? `Corrida${ride.client ? ` com ${ride.client}` : ''}${me.plate ? ` · placa ${me.plate}` : ''}` : null });
    getDevicePoint().then((p) => {
      if (!p) return;
      dispatch({ type: 'PANIC_UPDATE', id, data: { point: p } });
      syncAlertPlace(id, p);
    });
    if (cfg.call190 !== false) setTimeout(() => callNow('190'), 1200);
  };
  // Frase de segurança (coação) na hora de confirmar: a Lotus mostra que deu certo, nada é cobrado,
  // e em silêncio vai o alerta com GPS e endereço para a segurança do Realyz, e a ligação para o 190.
  const duressNow = (info) => triggerDuress(dispatch, stateRef.current, info);
  const silentNow = (info) => triggerSilent(dispatch, stateRef.current, info);
  const [acaoPendente, setAcaoPendente] = useState(null); // mensagem da Lotus aguardando sim/não (só chat)
  const [cartaoLotus, setCartaoLotus] = useState(null); // cartão de confirmação com botões (finalização, dinheiro)
  const [menu, setMenu] = useState(false);
  const [cameFromEmpresa, setCameFromEmpresa] = useState(false); // entrou na Community pelo botão da empresa
  const [explore, setExplore] = useState(null);
  const [noting, setNoting] = useState(false);
  const [wakeCmd, setWakeCmd] = useState(null);
  const [hearing, setHearing] = useState(false);
  // Vídeo com som aberto: a Lotus para de ouvir enquanto ele toca (senão o vídeo fica sem som).
  const somAberto = useTemSomAberto();
  const [musicOn, setMusicOn] = useState(false); // música de outro app tocando: fala com a Lotus tocando na flor
  const [searching, setSearching] = useState(false);
  // Sub-aba aberta na Community ('comunidade' = feed, 'noticias' = Feed de Notícias...).
  const [commTop, setCommTop] = useState('comunidade');
  const isAdmin = state.user.roles.includes('admin');
  const pendingTab = useRef(null);
  const insets = useSafeAreaInsets();
  // Site no computador: menu lateral e coluna da direita (src/web/DeskShell.js).
  const { desk, rail } = useDesktop();

  useEffect(() => {
    setTabRaw(pendingTab.current || TABS[state.activeRole][0].key);
    pendingTab.current = null;
  }, [state.activeRole]);

  // Troca de aba guardando de onde veio.
  const setTab = (key) => {
    if (key === tab) return;
    history.current = [...history.current, { role: state.activeRole, tab }].slice(-30);
    setTabRaw(key);
  };
  const switchRole = (role, tabKey) => {
    history.current = [...history.current, { role: state.activeRole, tab }].slice(-30);
    pendingTab.current = tabKey || null;
    // Troca a aba junto com o perfil, no mesmo quadro: sem isso aparecia a 1ª aba (Community) por um
    // instante antes de abrir o Perfil.
    if (TABS[role]) setTabRaw(tabKey && TABS[role].some((t) => t.key === tabKey) ? tabKey : TABS[role][0].key);
    dispatch({ type: 'SET_ROLE', role });
  };

  // Empresa › Community: usa o perfil de usuário (feed, Shop, Food, Serviços…). Sem perfil de usuário, abre só o feed.
  const goCommunity = () => {
    if (state.user.roles.includes('cliente') && verified) {
      setCameFromEmpresa(true);
      setExplore({ tab: 'stories', at: Date.now() }); // abre no feed (não numa sub-aba antiga)
      switchRole('cliente', 'stories');
    } else {
      setExplore({ tab: 'stories', at: Date.now() });
      setTab('stories');
    }
  };

  // Troca de perfil (botãozinho do cabeçalho): trabalho (prestador, empresa, fornecedor) ⇄ usuário.
  // Lembra qual era o perfil de trabalho para voltar direto para ele.
  const WORK_ROLES = ['prestador', 'empresa', 'fornecedor'];
  const workRoles = state.user.roles.filter((r) => WORK_ROLES.includes(r));
  const lastWork = useRef(WORK_ROLES.includes(state.activeRole) ? state.activeRole : workRoles[0]);
  if (WORK_ROLES.includes(state.activeRole)) lastWork.current = state.activeRole;
  // Administrador também troca de perfil pelo símbolo: admin → usuário → empresa → prestador → fornecedor → admin.
  const canSwap = verified && state.user.roles.includes('cliente') && (workRoles.length > 0 || isAdmin);
  const swapTarget = state.activeRole === 'cliente' ? lastWork.current || workRoles[0] : 'cliente';
  // Botão do Perfil (toque normal, sem segurar): fora do Perfil, abre o Perfil;
  // já no Perfil, cada novo toque troca para o próximo perfil da conta
  // (usuário → empresa / prestador / fornecedor → usuário…) e continua no Perfil.
  // Só entram os perfis que a conta tem: quem é só empresa + usuário alterna entre os dois.
  const profileCycle = ['cliente', ...WORK_ROLES.filter((r) => workRoles.includes(r)), ...(isAdmin ? ['admin'] : [])];
  const nextProfile = profileCycle[(profileCycle.indexOf(state.activeRole) + 1) % profileCycle.length];
  // Perfil social e perfil de trabalho são coisas diferentes: ao trocar para empresa, prestador ou
  // fornecedor, abre o PAINEL daquela classe (a 1ª aba dela: Painel, Trabalhar, Propostas), não o
  // perfil social de novo. Lá dentro ficam a Página/loja, vitrine, mural etc. da classe.
  // No painel de trabalho, tocar no símbolo de novo troca para o próximo perfil (ou volta ao social).
  const isWork = WORK_ROLES.includes(state.activeRole) || state.activeRole === 'admin';
  const tapProfile = () => {
    if (!canSwap) return isWork && verified ? setTab(TABS[state.activeRole][0].key) : pick({ tab: 'perfil' });
    if (!isWork && current.key !== 'perfil') return pick({ tab: 'perfil' });
    // Sem aviso: o selinho ao lado da foto já mostra o perfil em uso
    // (bonequinho = usuário, prédio = empresa, ferramenta = prestador, caixa = fornecedor).
    setCameFromEmpresa(false);
    switchRole(nextProfile, nextProfile === 'cliente' ? 'perfil' : undefined);
  };
  // ⋮ do cabeçalho: o Menu mora no Perfil. Fora dele, passa pelo Perfil e volta ao fechar.
  // O ⋮ só abre e fecha o menu, por cima da tela atual (a cópia invisível do Perfil, montada abaixo).
  const openMenuAnywhere = () => openProfileMenu();
  const swapProfile = () => {
    setCameFromEmpresa(false);
    if (Platform.OS === 'android') ToastAndroid.show(`Modo ${ROLE_LABELS[swapTarget].toLowerCase()}`, ToastAndroid.SHORT);
    switchRole(swapTarget, swapTarget === 'cliente' ? 'stories' : undefined);
  };

  // Botão voltar do Android: 1) volta dentro da tela, 2) volta para a aba anterior,
  // 3) vai para a aba inicial, 4) na aba inicial, pede um segundo toque para sair.
  live.current = { tab, role: state.activeRole };
  // Volta um passo (usado pelo botão do celular e pelo "voltar" falado para a Lotus).
  // Retorna false quando já está na aba inicial sem nada para voltar.
  const goBack = () => {
    if (backStack.pop()) return true;
    const { tab: curTab, role } = live.current;
    const prev = history.current.pop();
    if (prev) {
      if (prev.role !== role && TABS[prev.role] && state.user.roles.includes(prev.role)) {
        pendingTab.current = prev.tab;
        setTabRaw(TABS[prev.role].some((t) => t.key === prev.tab) ? prev.tab : TABS[prev.role][0].key);
        dispatch({ type: 'SET_ROLE', role: prev.role });
      } else if (TABS[role].some((t) => t.key === prev.tab)) {
        setTabRaw(prev.tab);
      } else {
        setTabRaw(TABS[role][0].key);
      }
      return true;
    }
    const first = TABS[role][0].key;
    if (curTab !== first) {
      // Volta para a aba inicial: se for a Community, abre no feed (Início), não no Play/Notícias.
      if (first === 'stories') setExplore({ tab: 'stories', at: Date.now() });
      setTabRaw(first);
      return true;
    }
    return false;
  };
  const goBackRef = useRef(goBack);
  goBackRef.current = goBack;

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (goBackRef.current()) return true;
      const now = Date.now();
      if (now - lastBack.current < 2000) {
        // Segundo toque: MINIMIZA o Realyz (não fecha). Com rádio, TV ou live tocando, vira a
        // janelinha com a capa/vídeo e o som continua. Fechar de verdade = arrastar o app para
        // fora na tela de apps abertos, e aí o som para.
        lastBack.current = 0;
        if (!minimizeApp()) return false; // APK antigo, sem o módulo: comportamento de antes
        return true;
      }
      lastBack.current = now;
      if (Platform.OS === 'android') ToastAndroid.show(playingKind() ? 'Toque em voltar de novo para minimizar (o som continua)' : 'Toque em voltar de novo para minimizar o Realyz', ToastAndroid.SHORT);
      return true;
    });
    return () => sub.remove();
  }, []);

  // Site (realyz.com.br) no celular: o voltar do Android/navegador volta dentro do app (fecha a
  // janela aberta, a rádio, a sub-aba, a aba) em vez de sair do site. Guardamos sempre um passo
  // "de reserva" no histórico do navegador; só sai do site com dois toques seguidos na tela inicial.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.history) return undefined;
    // O Chrome PULA passos de histórico criados sem a pessoa ter clicado na página (proteção contra
    // sites que prendem o voltar). A reserva criada só ao abrir o site (ou logo depois de ele se
    // atualizar sozinho) era pulada, e o primeiro voltar saía do Realyz para o site anterior.
    // Agora: a reserva é refeita a cada clique/toque/tecla, se estiver faltando; aí o Chrome respeita.
    let leaving = false;
    const temReserva = () => !!(window.history.state && window.history.state.rz);
    const guard = () => window.history.pushState({ rz: Date.now() }, '');
    if (!temReserva()) guard();
    const armar = () => {
      if (!leaving && !temReserva()) guard();
    };
    window.addEventListener('pointerdown', armar, true);
    window.addEventListener('keydown', armar, true);
    const toast = (msg) => {
      try {
        const el = document.createElement('div');
        el.textContent = msg;
        el.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#FFFFFF;color:#14120E;border:1px solid #E6DAC0;border-radius:999px;padding:10px 16px;font:600 13px system-ui,sans-serif;z-index:5000;box-shadow:0 4px 18px rgba(0,0,0,.08)';
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 1900);
      } catch (e) {}
    };
    const onPop = () => {
      if (leaving) return;
      const handled = (window.__rzModalBack && window.__rzModalBack()) || goBackRef.current();
      if (handled) return guard();
      const now = Date.now();
      if (now - lastBack.current < 2000) {
        leaving = true;
        window.history.back(); // segundo toque na tela inicial: aí sim sai do site
        return;
      }
      lastBack.current = now;
      toast('Toque em voltar de novo para sair do Realyz');
      guard();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('pointerdown', armar, true);
      window.removeEventListener('keydown', armar, true);
    };
  }, []);

  // A voz da Lotus já fica escolhida desde a abertura do app (resposta sem atraso).
  // O modelo de linguagem (190 mil palavras) é pesado para montar: em vez de travar a primeira
  // tela logo na abertura, ele carrega quando a Lotus é aberta (enquanto a pessoa ainda fala)
  // ou, se ninguém abrir, depois de uns segundos com o app parado.
  useEffect(() => {
    prepareVoice();
    // Em pedacinhos (src/lm/lotusLM.js): a tela continua respondendo ao toque enquanto monta.
    const t = setTimeout(() => loadModelAos(), 8000);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!voice) return;
    const t = setTimeout(() => loadModelAos(), 250);
    return () => clearTimeout(t);
  }, [voice]);

  const current = tabs.find((t) => t.key === tab) || tabs[0];
  // Aba de compra ou serviço numa conta sem biometria: mostra a tela "falta só a biometria".
  const Comp = canOpenTab(state, current.key) ? current.Comp : LockedScreen;
  // Minha live na janelinha: guarda a aba da live montada (escondida) enquanto navego em outras.
  const curRef = useRef(null);
  curRef.current = { key: current.key, Comp };
  const [keepTab, setKeepTab] = useState(null);
  useEffect(() => onLiveKeep((v) => setKeepTab(v ? curRef.current : null)), []);
  // Abas recentes ficam abertas em memória (escondidas): voltar para elas é na hora, sem recarregar
  // a tela nem buscar tudo de novo no servidor. Até 3 por perfil. Telas com vídeo ao vivo, voz,
  // câmera ou GPS (Reels, Arena, Salas, Date, Rádios, Socorro, Corridas) não ficam: fecham
  // ao sair, como antes. Tela escondida para de consultar o servidor e pausa os vídeos (src/ritmo.js).
  const [recentes, setRecentes] = useState([]);
  const recKey = state.activeRole + ':' + current.key;
  useEffect(() => {
    if (NAO_GUARDAR.includes(current.key)) return;
    setRecentes((l) => [recKey, ...l.filter((k) => k !== recKey)].slice(0, 3));
  }, [recKey]);
  const guardadas = recentes
    .filter((k) => k !== recKey && k.startsWith(state.activeRole + ':'))
    .map((k) => tabs.find((t) => t.key === k.slice(state.activeRole.length + 1)))
    .filter((t) => t && canOpenTab(state, t.key))
    .map((t) => ({ key: t.key, Comp: t.Comp }));
  const abrirVoz = useCallback(() => setVoice(true), []);
  // Segurar o botão do fone (com fio ou Bluetooth) também chama a Lotus (src/vozFone.js).
  useLotusPeloFone(abrirVoz);
  const telas = [...guardadas, { key: current.key, Comp }];
  // Cada aba guardada fica com o último "explore" que recebeu (pedido de navegação novo vai só para
  // a aba da frente; as escondidas não reagem a ele).
  const exploreDe = useRef({});
  exploreDe.current[current.key] = explore;
  if (keepTab && !telas.some((t) => t.key === keepTab.key)) telas.unshift(keepTab);
  // Menus: todo perfil tem o menu numa linha só, no rodapé. A empresa tem dois menus: 4 botões no
  // alto da tela (logo abaixo do cabeçalho) e 4 no rodapé.
  // Perfil não fica na barra: o botão dele está no cabeçalho (no lugar do antigo ⋮).
  const shownTabs = tabs.filter((t) => !t.hidden && t.key !== 'perfil');
  const splitMenu = verified && (state.activeRole === 'empresa' || state.activeRole === 'fornecedor') && shownTabs.length > 4;
  // Empresa: em cima ficam Negócios, RH e Página (só o ícone, sem caixa e sem fundo);
  // embaixo, Painel, Clientes, Estoque e Caixa.
  // Fornecedor: em cima RH e Página; embaixo Painel, Clientes, Estoque, Caixa e Community.
  const EMPRESA_TOP = state.activeRole === 'fornecedor' ? ['rh', 'pagina'] : ['negocios', 'rh', 'pagina'];
  const topMenu = splitMenu ? shownTabs.filter((t) => EMPRESA_TOP.includes(t.key)) : [];
  const bottomMenu = splitMenu ? shownTabs.filter((t) => !EMPRESA_TOP.includes(t.key)) : shownTabs;
  const pressTab = (t) => {
    // Prestador/fornecedor tocando em Community: entra no modo usuário, com as abas de baixo do app
    // (Shop, Negócios, Food, Serviços, Pedidos). O botãozinho de troca do cabeçalho traz de volta.
    if (t.key === 'stories' && canSwap && state.activeRole !== 'cliente') {
      setExplore({ tab: 'stories', at: Date.now() });
      return switchRole('cliente', 'stories');
    }
    // Community no rodapé sempre volta para o feed (sai de Eventos, Lives etc.).
    if (t.key === 'stories') setExplore({ tab: 'stories', at: Date.now() });
    setTab(t.key);
  };
  const renderTab = (t, iconOnly) => {
    const on = t.key === current.key;
    return (
      <TouchableOpacity key={t.key} style={styles.tab} accessibilityLabel={t.label} onPress={() => pressTab(t)}>
        <View style={styles.tabIcon}>
          {/* Cada área com a sua cor, sem quadrado atrás. A aberta fica cheia e um pouco maior. */}
          <IconeLuz solto nome={on ? t.icon.replace('-outline', '') : t.icon} area={t.key} size={(iconOnly ? 21 : 24) + (on ? 4 : 0)} />
        </View>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.tabLabel, iconOnly && styles.topLabel, on && { color: luzDe(t.key)[1], fontWeight: '800' }]}>{t.label}</Text>
      </TouchableOpacity>
    );
  };
  const nextRole = () => {
    const r = state.user.roles;
    switchRole(r[(r.indexOf(state.activeRole) + 1) % r.length]);
  };

  // Administrador abrindo qualquer tela pelo mapa do sistema.
  const openArea = (role, tabKeyIn, top) => {
    const tabKey = route({ tab: tabKeyIn, top }).tab;
    setExplore({ tab: tabKey, top, at: Date.now() });
    if (role === state.activeRole) return setTab(tabKey);
    switchRole(role, tabKey);
  };
  // Gestos de arrastar: Reels ← [página inicial] → Perfil.
  // Puxando a tela para a direita abre os Reels; puxando para a esquerda abre o Perfil.
  const homeKey = tabs[0].key;
  const onNews = current.key === 'stories' && commTop === 'noticias';
  const onTrends = current.key === 'stories' && commTop === 'trends';
  const openTrends = () => pick({ tab: 'stories', top: 'trends' });
  const onCommunityFeed = current.key === 'stories' && commTop === 'comunidade';
  const isHome = current.key === homeKey && (current.key !== 'stories' || commTop === 'comunidade');
  const openNews = () => pick({ tab: 'stories', top: 'noticias' });
  const openProfile = () => pick({ tab: 'perfil' });
  const backHome = () => (homeKey === 'stories' ? pick({ tab: 'stories' }) : setTab(homeKey));
  const hasReels = tabs.some((t) => t.key === 'reels');
  const openReels = () => pick({ tab: 'reels' });
  const swipe =
    isHome || onCommunityFeed
      ? { left: openTrends, right: hasReels ? openReels : undefined } // um lado Trends, o outro Reels (o Perfil fica na barra)
      : onNews || onTrends
      ? { right: backHome }
      : current.key === 'perfil'
      ? { right: backHome }
      : current.key === 'reels'
      ? { left: backHome }
      : {};

  // A página que aparece colada na borda durante o arraste (para não ver o que está por baixo).
  const INFO_PAGINA = new Map([
    [openTrends, { nome: 'Trends', icone: 'flame' }],
    [openReels, { nome: 'Reels', icone: 'film', escuro: true }],
    [backHome, { nome: 'Início', icone: 'home' }],
  ]);
  const swipeInfo = { left: swipe.right && INFO_PAGINA.get(swipe.right), right: swipe.left && INFO_PAGINA.get(swipe.left) };

  const mapped = SYSTEM_MAP.flatMap((g) => g.items).filter((i) => i.role === state.activeRole && i.tab === current.key);
  const where = mapped.length === 1 ? mapped[0].name : `${ROLE_LABELS[state.activeRole]} › ${current.label}`;

  // Eventos, Promoções, Anúncios e Lives agora ficam na Community (antes ficavam no Shop).
  const route = (go) => {
    if (!go || go.tab !== 'home') return go;
    // Imóveis, veículos e máquinas agora têm a aba Negócios.
    if (go.top === 'anuncios' && NEGOCIOS_KINDS.includes(go.kind)) return { ...go, tab: 'bens', top: undefined };
    return ['noticias', 'eventos', 'stream', 'promo', 'anuncios', 'trends', 'lives', 'comunidade'].includes(go.top) ? { ...go, tab: 'stories' } : go;
  };

  // Escolha feita no menu ⋮: vai para a aba certa (trocando de perfil se precisar).
  const pick = (goIn) => {
    const go = route(goIn);
    setMenu(false);
    if (go.cart) return dispatch({ type: 'OPEN_CART' }); // carrinho: abre a janela sobre a tela atual
    setExplore({ ...go, at: Date.now() });
    // Conta sem biometria: só as abas de usuário que estão na tela; área de trabalho pede a biometria.
    if (!verified) return tabs.some((t) => t.key === go.tab) ? setTab(go.tab) : dispatch({ type: 'BIO_GATE' });
    const has = (role) => TABS[role].some((t) => t.key === go.tab);
    if (has(state.activeRole)) return setTab(go.tab);
    const role = state.user.roles.find(has);
    if (!role) {
      return Alert.alert('Acesso de empresa', 'Essa área é para contas com CNPJ. Cadastre uma empresa no login para acessar.');
    }
    switchRole(role, go.tab);
  };


  // Link da rádio/TV (realyz.com.br/?estacao=radio:es_xxx): abre a página da estação depois de entrar.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const m = /[?&]estacao=(radio|tv):([\w-]+)/.exec(window.location.search);
    if (!m) return;
    const [, kind, id] = m;
    require('./src/serverStations').syncStations(kind).finally(() => require('./src/streamCats').openStation(kind, id));
  }, []);

  // Link de música ou clipe compartilhado (realyz.com.br/?musica=ID, /m/ID, /?clipe=VIDEO&t=&a=, /clipe/VIDEO):
  // abre no player do Realyz.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    const q = new URLSearchParams(window.location.search);
    const caminho = window.location.pathname || '';
    const musica = q.get('musica') || (/^\/m\/([\w-]+)/.exec(caminho) || [])[1];
    const clipe = q.get('clipe') || (/^\/clipe\/([\w-]{6,20})/.exec(caminho) || [])[1];
    let vivo = true;
    if (clipe) {
      require('./src/components/ClipesPlayer').abrirClipes([{ id: 'yt_' + clipe, videoId: clipe, title: q.get('t') || 'Clipe', artist: q.get('a') || '', link: `https://www.youtube.com/watch?v=${clipe}`, cover: `https://i.ytimg.com/vi/${clipe}/hqdefault.jpg` }], 0);
    }
    if (musica) {
      const M = require('./src/music');
      const achar = () => M.trackById(musica) || M.trackById('srv_' + musica);
      // As músicas chegam do servidor logo depois de abrir: espera até 15 s por ela.
      let tentativas = 0;
      const tentar = () => {
        if (!vivo) return;
        const t = achar();
        if (t) {
          M.playTrack(t);
          M.irParaMusicas(dispatch);
          return;
        }
        if (++tentativas < 30) setTimeout(tentar, 500);
      };
      M.loadServerTracks && M.loadServerTracks().catch(() => {});
      tentar();
    }
    return () => {
      vivo = false;
    };
  }, []);

  // Produto indicado (realyz.com.br/?produto=ID&ref=QUEM): guarda a indicação (quem indicou ganha
  // pontos se o pedido for entregue) e abre o produto quando o catálogo chegar.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    const q = new URLSearchParams(window.location.search);
    const prod = (q.get('produto') || '').replace(/[^\w-]/g, '');
    const ref = (q.get('ref') || '').replace(/[^\w-]/g, '');
    if (!prod) return undefined;
    if (ref) dispatch({ type: 'SET_INDICACAO', ref });
    let vivo = true;
    let tentativas = 0;
    const tentar = () => {
      if (!vivo) return;
      const st = stateRef.current;
      const achou = st && (st.products || []).some((x) => x.id === 'srv_' + prod);
      if (achou || ++tentativas >= 30) {
        if (achou) require('./src/components/ProductSheet').openProduct({ id: 'srv_' + prod });
        return;
      }
      setTimeout(tentar, 500);
    };
    tentar();
    return () => {
      vivo = false;
    };
  }, []);

  // Teste automático do site (?teste=1): deixa o robô navegar por todas as áreas e perfis.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !/teste=1/.test(window.location.search)) return;
    window.__rz = { pick, switchRole, tabs: TABS, roles: state.user.roles };
  });

  // Componentes (carrinho, cartões de aviso...) pedem para ir a uma área: dispatch({ type: 'NAV_REQUEST', go }).
  useEffect(() => {
    if (state.navReq) pick(state.navReq.go);
  }, [state.navReq]);

  // A Lotus só leva para áreas que a conta pode abrir.
  const canOpen = (tabKey) => state.user.roles.some((r) => TABS[r] && TABS[r].some((t) => t.key === tabKey));
  // Navegação falada: "me leva pro Agro", "abre o Food", "voltar".
  const voiceGo = (nav) => {
    setVoice(false);
    setWakeCmd(null);
    if (nav.back) {
      if (!goBack()) speakSoft('Você já está no início.');
      return;
    }
    pick(nav.go);
  };

  return (
    <BackProvider value={backStack}>
    <DeskShell
      desk={desk}
      rail={rail}
      tabs={shownTabs}
      currentKey={current.key}
      onTab={pressTab}
      onLotus={() => setVoice(true)}
      onMenu={() => openProfileMenu({ seg: 'explorar' })}
      onProfile={tapProfile}
      profileOn={current.key === 'perfil'}
      onOrders={() => pick({ tab: 'pedidos' })}
      onGo={pick}
      commTop={commTop}
      userName={state.user.name}
    >
    {/* Toda a tela sobe junto com o teclado: dá para ver o que está digitando (src/keyboard.js). */}
    <KeyboardLift style={{ flex: 1, backgroundColor: desk ? 'transparent' : colors.bg }}>
      {/* As luzes coloridas do fundo (atrás de todas as telas). */}
      {desk ? null : <Aurora />}
      <View style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 14 : 8) }]}>
        {/* Só a logo (o R dentro do @), sem fundo dourado e sem o nome escrito: a palavra Realyz fica só na entrada do app. */}
        {/* Tocar na logo volta para a página inicial (a Community, com o feed no topo). */}
        <TouchableOpacity
          style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 0 }}
          accessibilityLabel="Realyz: voltar para a página inicial"
          onPress={() => {
            const home = tabs.find((t) => t.key === 'stories');
            if (home) return pressTab(home);
            if (state.activeRole === 'empresa') return goCommunity();
            pick({ tab: 'stories' });
          }}
        >
          <Image source={require('./assets/logo-mark.png')} style={styles.logoImg} />
        </TouchableOpacity>
        {/* Rádio ou música tocando: o player fica aqui, ao lado da logo, só no espaço livre. */}
        {/* No computador o player fica no menu da esquerda (DeskRadioPlayer); aqui só o espaço. */}
        {desk ? <View style={{ flex: 1 }} /> : <RadioHeaderSlot />}
        <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 0 }}>
          {/* Troca de perfil: um símbolo só, pequeno. Mostra o perfil em uso; tocar troca trabalho ⇄ usuário. */}
          {/* A troca de perfil (usuário ⇄ trabalho) agora fica no botão do Perfil: segurar troca. */}
          {canSwap ? null : state.activeRole === 'empresa' ? (
            /* Empresa sem perfil de usuário: entra só no feed da Community. */
            <TouchableOpacity onPress={goCommunity} style={styles.rolePill} accessibilityLabel="Entrar no Início: ver o feed e usar os serviços">
              <Ionicons name="people-circle-outline" size={16} color={colors.text} />
              <Text numberOfLines={1} style={styles.rolePillText}>Início</Text>
            </TouchableOpacity>
          ) : (cameFromEmpresa || state.activeRole === 'prestador') && state.user.roles.includes('empresa') ? (
            /* Empresa que também presta serviço: do painel de prestador volta para a empresa. */
            <TouchableOpacity onPress={() => { setCameFromEmpresa(false); switchRole('empresa'); }} style={styles.rolePill} accessibilityLabel="Voltar para a empresa">
              <Ionicons name="business-outline" size={15} color={colors.text} />
              <Text numberOfLines={1} style={styles.rolePillText}>Empresa</Text>
            </TouchableOpacity>
          ) : null}
          {/* Sem a aba Pedidos (perfis de trabalho): o carrinho discreto, só quando há itens. */}
          {canOpen('pedidos') ? null : <CartIcon style={styles.iconBtn} />}
          <TouchableOpacity onPress={() => setSearching(true)} style={styles.iconBtn} accessibilityLabel="Buscar pessoas na rede Realyz">
            <Ionicons name="search-outline" size={21} color={colors.text} />
          </TouchableOpacity>
          {/* Sininho e mensagens no topo (opção 1): pequenos, sem fundo, só um pontinho dourado quando tem novidade.
              Contatos fica dentro de Mensagens, como aba. */}
          {canOpen('stories') ? (
            <>
              <TouchableOpacity onPress={() => pick({ tab: 'stories', seg: 'notifs' })} style={styles.iconBtn} accessibilityLabel="Notificações">
                <Ionicons name="notifications-outline" size={21} color={colors.text} />
                {unseenNotifs(state) ? <View style={styles.headDot} /> : null}
              </TouchableOpacity>
              <TouchableOpacity onPress={() => pick({ tab: 'stories', seg: 'msgs' })} style={styles.iconBtn} accessibilityLabel="Mensagens e contatos">
                <Ionicons name="chatbubble-ellipses-outline" size={21} color={colors.text} />
                {state.conversations.some((c) => c.unread) ? <View style={styles.headDot} /> : null}
              </TouchableOpacity>
              {/* Pedidos e carrinho, ao lado de mensagens (saiu da barra de baixo). */}
              {canOpen('pedidos') ? <PedidosIcon style={styles.iconBtn} active={current.key === 'pedidos'} onPress={() => pick({ tab: 'pedidos' })} /> : null}
              {/* Maleta: trabalhar pela empresa que me contratou (só aparece para funcionários). */}
              {canOpen('trabalho') ? <MaletaTrabalho style={styles.iconBtn} active={current.key === 'trabalho'} onPress={() => pick({ tab: 'trabalho' })} /> : null}
            </>
          ) : null}
          {/* Fotinha do perfil: toque abre o Perfil social; no Perfil, tocar de novo abre o PAINEL do perfil de trabalho
              (empresa → Painel, prestador → Trabalhar, fornecedor → Propostas); no painel, toca de novo para voltar ao social. */}
          <TouchableOpacity
            onPress={tapProfile}
            style={[styles.iconBtn, current.key === 'perfil' && styles.iconBtnOn]}
            accessibilityLabel={canSwap && (isWork || current.key === 'perfil') ? (nextProfile === 'cliente' ? 'Voltar para o meu perfil social' : `Abrir o painel ${ROLE_LABELS[nextProfile]}`) : 'Abrir meu perfil'}
          >
            {state.myProfile && state.myProfile.photo ? (
              <Image source={{ uri: state.myProfile.photo }} style={[styles.headAvatar, current.key === 'perfil' && { borderColor: colors.gold }]} />
            ) : (
              <Ionicons name={current.key === 'perfil' ? 'person-circle' : 'person-circle-outline'} size={25} color={current.key === 'perfil' ? colors.primary : colors.text} />
            )}
            {canSwap ? (
              <View style={styles.swapBadge}>
                <Ionicons name={ROLE_ICONS[state.activeRole] || 'person'} size={9} color={colors.gold} />
              </View>
            ) : null}
          </TouchableOpacity>
          {/* ⋮ no canto direito, em qualquer tela: Menu com Minha conta e Explorar.
              No computador não precisa: o "Explorar" do menu lateral faz a mesma coisa. */}
          {desk ? null : (
            <TouchableOpacity onPress={openMenuAnywhere} style={styles.iconBtn} accessibilityLabel="Abrir menu: minha conta e explorar o Realyz">
              <Ionicons name="ellipsis-vertical" size={20} color={colors.text} />
            </TouchableOpacity>
          )}
        </View>
      </View>
      {/* Faixa de avisos: só aparece quando há algo (comanda do evento, mãos livres). */}
      {/* Mostrando a tela (sala ou live): aviso fixo com o botão Parar, em qualquer aba. */}
      <ScreenShareBar />
      {/* Minha live ainda saindo do aparelho (em qualquer tela): faixa vermelha com Encerrar. */}
      <LiveOnAirBar />
      {/* Saiu do jogo falando com a equipe: a sala de voz continua, com microfone, voltar ao jogo e sair. */}
      <VozSalaBar />
      {/* Convite de trabalho de uma empresa: termo do funcionário e onde fica o painel novo. */}
      <ConviteEquipeHost navigate={pick} />
      <View style={styles.subHeader}>
        <AlertPill />
        <VenuePill style={[styles.idPill, { marginRight: 6 }]} textStyle={styles.idText} />
        {/* Sem aviso de "Mãos livres" / "Diga abrir Lotus": a flor da Lotus já mostra quando está ouvindo. */}
      </View>

      {/* Página inicial com arrastar para os lados (qualquer perfil):
          puxar para a direita → Reels, puxar para a esquerda → Perfil. De lá, o gesto contrário volta. */}
      {/* Empresa: primeiro menu, no alto da tela */}
      {topMenu.length && !desk ? <View style={styles.topMenu}>{topMenu.map((t) => renderTab(t, true))}</View> : null}
      <SwipePages onLeft={swipe.left} onRight={swipe.right} leftInfo={swipeInfo.left} rightInfo={swipeInfo.right}>
        <TelaSegura nome={state.activeRole + ':' + current.key} onInicio={backHome}>
          {telas.map((t) => (
            <AbaSuave key={t.key} ativa={t.key === current.key}>
              <AbaGuardada ativa={t.key === current.key || (!!keepTab && t.key === keepTab.key)} Comp={t.Comp} goTo={setTab} openVoice={abrirVoz} explore={t.key === current.key ? explore : exploreDe.current[t.key]} openArea={openArea} navigate={pick} onTop={setCommTop} />
            </AbaSuave>
          ))}
        </TelaSegura>
      </SwipePages>

      {/* Rádio tocando: barrinha em qualquer tela (o player é um só no app). */}
      <BioGateModal />
      <PrazoBioLock />
      {/* Menu ⋮ de qualquer tela: só o menu, sem o Perfil por trás. */}
      <ProfileScreen soMenu navigate={pick} explore={explore} />
      <ComprasGateModal />
      {/* Rádio ao vivo: sem barrinha dentro do app (o play/parar fica na página das rádios; a capa
          aparece só ao minimizar). Músicas: mini player com a capa e o botão do perfil do artista. */}
      {/* Rádio e músicas: playerzinho pequeno logo abaixo do cabeçalho, no meio da tela (pretinho com
          borda dourada), com fechar, próxima música e o artista. A capa grande aparece só ao minimizar o app. */}
      {/* O player da rádio/música fica no cabeçalho, ao lado da logo (RadioHeaderSlot). */}
      <ArtistSheetHost />
      <ArtistShowHost />
      <MediaViewerHost />
      <PhotoEditorHost />
      {/* Licitações e orçamentos para órgãos públicos (Negócios, painel do prestador e do fornecedor). */}
      <LicitacoesHost />
      {/* Perfil público de um órgão (aberto pelo nome do órgão num pedido de orçamento). */}
      <PerfilOrgaoHost />
      {/* TV da aba Stream e live minimizada: janelinhas flutuantes (segure e arraste). */}
      <TvFloat bottom={150 + insets.bottom} />
      {/* Perfil de rádio/TV (abre ao tocar no nome) e a janelinha por cima dos outros apps. */}
      <StationProfileHost />
      {/* Tela do produto (fotos, vídeo de 5 s, opções e ficha), aberta de qualquer vitrine. */}
      <ProductSheetHost />
      <SupplierShowcaseHost />
      <PipManager />
      <LiveFloat bottom={150 + insets.bottom} />
      {/* Música tocando: barrinha fixa logo acima dos botões de baixo (esconde e abre de novo). */}
      <MusicFloat bottom={desk ? 0 : tabH} desk={desk} oculto={videoFull} />
      {/* Clipes do YouTube: janelinha com a moldura Realyz (como a TV ao vivo) ou o player grande. */}
      <ClipesFloat bottom={(desk ? 20 : tabH + 12) + (barraMusica ? MUSIC_BAR_H + 8 : 0)} />
      {/* Sua câmera na sala (Arena/Hub): janelinha pequena por cima de qualquer tela, até minimizada. */}
      <CamBubble bottom={160 + insets.bottom} />
      {/* Sua tela na sala: janelinha para você ver o que está mostrando. */}
      <TelaBubble bottom={330 + insets.bottom} />
      <Animated.View
        pointerEvents={rolando ? 'none' : 'box-none'}
        style={[
          styles.fab,
          { bottom: 84 + insets.bottom + (barraMusica && !desk ? MUSIC_BAR_H + 6 : 0), opacity: saidaLotus.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ translateX: saidaLotus.interpolate({ inputRange: [0, 1], outputRange: [0, 70] }) }] },
          (videoFull || desk) && { display: 'none' },
        ]}
      >
      <TouchableOpacity style={styles.fabToque} onPress={() => setVoice(true)} activeOpacity={0.85} accessibilityLabel="Falar com a Lotus">
        {/* A Lotus é o microfone: só a flor dourada, sem fundo. */}
        <LotusMic hearing={state.handsFree && hearing} open={voice} size={46} />
        {/* Mãos livres: só um pontinho discreto na flor (dourado = ouvindo "abrir Lotus"; cinza = música tocando, toque na flor). */}
        {state.handsFree ? <View style={[styles.earDot, { backgroundColor: hearing ? colors.primary : colors.muted, opacity: hearing ? 1 : 0.6 }]} /> : null}
      </TouchableOpacity>
      </Animated.View>

      {isAdmin ? (
        <View style={[styles.adminTools, { bottom: 90 + insets.bottom }]}>
          <TouchableOpacity style={styles.adminBtn} onPress={() => setNoting(true)} accessibilityLabel="Anotar mudança nesta tela">
            <Ionicons name="create-outline" size={15} color={colors.muted} />
          </TouchableOpacity>
          {state.activeRole !== 'admin' ? (
            <TouchableOpacity
              style={[styles.adminBtn, { marginTop: 6 }]}
              onPress={() => openArea('admin', 'sistema')}
              accessibilityLabel="Voltar ao mapa do sistema"
            >
              <Ionicons name="git-network-outline" size={14} color={colors.muted} />
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {/* No computador o menu fica na lateral (DeskShell). */}
      {desk ? null : <View onLayout={(e) => setTabH(Math.round(e.nativeEvent.layout.height) + 10 + insets.bottom)} style={[styles.tabbar, { marginBottom: 10 + insets.bottom }]}>{bottomMenu.map((t) => renderTab(t))}</View>}

      <VoiceAssistant
        visible={voice}
        onClose={() => {
          setVoice(false);
          setWakeCmd(null);
          setWakeCapture(false);
        }}
        initialCommand={wakeCmd}
        wakeLive={wakeLive}
        handsFree={state.handsFree}
        onNavigate={(go) => {
          setVoice(false);
          setWakeCmd(null);
          pick(go);
        }}
        onVoiceNav={voiceGo}
        canOpen={canOpen}
        onPanic={panicNow}
        onDuress={duressNow}
        onSilent={silentNow}
      />
      <RadioHost />
      <VozSalaHost />
      <RideWatcher />
      <DocsCenter />
      <PublicOrgModal />
      <UserPageModal />
      <ServerPageModal />
      <VideoEditor />
      <Ferramentas />
      <VideoCallHost />
      <TermoReaceite />
      <LotusSOS />
      <SecurityEvents />
      <ServerSync />
      <ChatServidor />
      {/* Ligação de auditoria da operadora de internet (o cliente atende de qualquer tela). */}
      <AuditoriaRecebida />
      <FavLiveAlerts />
      <AccountBlocked />
      <WakeWordListener
        enabled={state.handsFree && (!voice || wakeCapture) && !menu && !noting && !searching && !state.docsOpen && !somAberto}
        onListening={setHearing}
        onMusic={setMusicOn}
        onWakeStart={() => {
          // Abre a caixa da Lotus na hora (menos de meio segundo depois do "abrir Lotus").
          setWakeLive('');
          setWakeCapture(true);
          setWakeCmd({ waiting: true, text: '', at: Date.now() });
          setVoice(true);
        }}
        onWakeHeard={setWakeLive}
        onPanic={panicNow}
        onSilent={silentNow}
        onReject={() => {
          // "abrir Lotus" com a voz de outra pessoa: a caixa avisa e fecha sozinha.
          setWakeCapture(false);
          setWakeCmd({ rejected: true, text: '', at: Date.now() });
          setVoice(true);
        }}
        onWake={(text) => {
          setWakeCapture(false);
          // Caixa já aberta pelo "abrir Lotus": se o pedido for resolvido sem ela, fecha.
          const closeBox = () => {
            setVoice(false);
            setWakeCmd(null);
          };
          // "abrir Lotus, me leva pro Agro": vai direto, sem abrir a caixa da Lotus.
          // "abrir Lotus, abre o perfil do Diego": abre o perfil direto.
          const prof = text ? findProfile(stripWake(text), state) : null;
          if (prof && prof.open) {
            speakSoft(openReply(prof.open, prof.others));
            dispatch(openAction(prof.open));
            return closeBox();
          }
          // Ação pendente de confirmação: "sim" executa, "não" cancela; outra fala descarta a pergunta.
          if (acaoPendente && text) {
            const resp = stripWake(text).toLowerCase();
            setAcaoPendente(null);
            if (/^(sim|confirma|confirmo|pode sim|pode confirmar|isso|claro|ok|beleza)\b/.test(resp)) {
              speakSoft(acaoPendente.reply);
              dispatch({ type: 'MANDADOS_UPDATE', updater: acaoPendente.updater });
              return closeBox();
            }
            if (/^(nao|não|cancela|cancelar|deixa)\b/.test(resp)) {
              speakSoft('Cancelado. Nada foi enviado.');
              return closeBox();
            }
          }
          // Mandados de serviço: "finaliza com o código QR-…" e "manda no chat: …" (dentro do prazo).
          const acao = text && !prof ? findMandadoAction(stripWake(text), state.mandados) : null;
          if (acao) {
            if (acao.cartao) {
              // Contratação e dinheiro: abre o cartão. A voz não confirma.
              const updater = acao.updater;
              setCartaoLotus({ ...acao.cartao, confirmar: () => dispatch({ type: 'MANDADOS_UPDATE', updater }) });
              speakSoft(acao.reply);
              return closeBox();
            }
            if (acao.updater && acao.pergunta) {
              setAcaoPendente(acao);
              speakSoft(acao.pergunta);
              return closeBox();
            }
            speakSoft(acao.reply);
            return closeBox();
          }
          const nav = text && !prof ? findNavigation(stripWake(text)) : null;
          if (nav && (nav.back || canOpen(nav.go.tab))) {
            speakSoft(navReply(nav));
            closeBox();
            return voiceGo(nav);
          }
          // Só "Lotus" (sem pedido): a caixa abre ouvindo na hora.
          setWakeCmd({ text, at: Date.now(), ...(text ? {} : { ouvir: true }) });
          setVoice(true);
        }}
        onFatal={(msg) => {
          dispatch({ type: 'SET_HANDSFREE', on: false });
          Alert.alert('Mãos livres desligado', msg);
        }}
      />
      <LotusCartao cartao={cartaoLotus} onClose={() => setCartaoLotus(null)} />
      <PeopleSearchModal visible={searching} onClose={() => setSearching(false)} navigate={pick} />
      <UserProfileModal />
      <CompanyProfileModal />
      {/* Perfil de conta real: montado depois da busca e dos outros perfis, para abrir sempre por cima. */}
      <ServerProfileHost />
      {/* Destacar (atalho de post/story/reel no perfil): por cima de tudo, inclusive do story aberto. */}
      <DestacarHost />
      <GiftSheet />
      {/* Ofertas de boas-vindas (cupom + primeira tele grátis): uma vez por conta, no perfil de usuário. */}
      <CuponsBoasVindas />
      <CartSheet onOrders={(seg) => pick({ tab: 'pedidos', ...(seg ? { seg } : {}) })} />
      {/* Compra sem saldo: janela do Pix (valor inteiro ou saldo + restante). */}
      <PixPayHost />
      <RateSheet />
      <LoyaltyNotifier />
      <VenueSheet />
      <GlobalLive />
      {/* Perfil de prestador aberto de qualquer lugar (ex.: pela live dele) */}
      {state.viewProvider ? (
        <ProviderProfile
          provider={state.providers.find((x) => x.id === state.viewProvider)}
          visible
          onClose={() => dispatch({ type: 'CLOSE_PROVIDER' })}
          onHire={(p) => {
            dispatch({ type: 'CLOSE_PROVIDER' });
            pick({ tab: 'servicos', service: p.service });
          }}
          onQuote={(p) => Alert.alert('Orçamento pedido', `${p.name} recebeu seu pedido. A proposta chega no chat do Realyz.`)}
          onMessage={(p) => Alert.alert('Mensagem', `Conversa com ${p.name.split(' ')[0]} aberta no chat do Realyz.`)}
        />
      ) : null}
      {/* Prévia do prestador tocado na pesquisa: só para analisar, sem mensagem nem chamar */}
      <ProviderPreviewModal
        provider={state.previewProvider ? state.providers.find((x) => x.id === state.previewProvider) : null}
        onClose={() => dispatch({ type: 'CLOSE_PREVIEW_PROVIDER' })}
      />
      <CategoryMenu
        visible={menu}
        onClose={() => setMenu(false)}
        onPick={pick}
        roles={state.user.roles}
        activeRole={state.activeRole}
        onRole={(r) => {
          setMenu(false);
          if (r !== state.activeRole) switchRole(r);
        }}
      />
      {isAdmin ? <NoteModal visible={noting} where={where} onClose={() => setNoting(false)} /> : null}
    </KeyboardLift>
    </DeskShell>
    </BackProvider>
  );
}

function Root() {
  const { state, dispatch } = useStore();
  // Link de convite para chamada abriu o app: guarda e, com a conta aberta, o Shell leva para a chamada.
  const [inviteTick, setInviteTick] = useState(0);
  const userRef = useRef(null);
  userRef.current = state.user;
  useEffect(
    () =>
      listenInviteLinks(async (url) => {
        await savePendingInvite(url);
        setInviteTick((n) => n + 1);
        if (!userRef.current) Alert.alert('Convite para chamada 🎧', 'Entre na sua conta ou faça o cadastro. Assim que terminar, você vai direto para a chamada.');
      }),
    []
  );
  // Modo acessível (letras maiores): lido do celular ao abrir; vale antes de desenhar as telas.
  useEffect(() => {
    AsyncStorage.getItem(BIG_TEXT_KEY)
      .then((v) => v === '1' && dispatch({ type: 'SET_BIG_TEXT', on: true }))
      .catch(() => {});
  }, []);
  setTextBoost(!!state.bigText);
  const tk = state.bigText ? ':big' : '';
  // site: 'entrar' | 'cadastro' depois da página de abertura. Todo link (inclusive o de Pioneiro do
  // vendedor) mostra primeiro a apresentação; o link de Pioneiro fica guardado e, ao tocar em Criar conta,
  // abre o cadastro de empresa com a vaga reservada.
  const [entrada, setEntrada] = useState(null);
  // APK: introdução para quem abre o app sem conta salva neste aparelho (null = ainda conferindo).
  const [introApp, setIntroApp] = useState(Platform.OS === 'web' ? false : null);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    getSavedUsers().then((l) => setIntroApp(!(l && l.length))).catch(() => setIntroApp(false));
  }, []);
  // Links do site: do vendedor (?pioneiro=área&v=nome → cadastro) e do titular (?titular=código → entra
  // na conta da empresa só para a biometria e o Acordo de Pioneiro).
  useEffect(() => {
    if (!state.ready) return;
    const p = parametrosDoSite();
    if (p.titular && !p.titularUsado) {
      p.titularUsado = true;
      loginTitular(p.titular)
        .then((u) => {
          const user = userFromServer(u);
          usarConta(user);
          dispatch({ type: 'LOGIN', user });
        })
        .catch((e) => Alert.alert('Link do titular', (e && e.message) || 'Este link não vale mais. Peça um novo para quem fez o cadastro.'));
    } else if ((p.vaga || p.empresa || p.musicas) && !state.user) setEntrada('cadastro');
    // Link de Pioneiro: não pula a apresentação (a galáxia com som roda inteira). A vaga fica guardada e,
    // ao tocar em Criar conta, o cadastro de empresa abre com ela reservada.
  }, [state.ready]);
  // Veio pelo link de uma vaga (ou pelo link das empresas): depois de entrar, abre a vaga (ou Minhas vagas).
  const contaId = state.user && (state.user.serverId || state.user.name);
  useEffect(() => {
    if (!contaId) return undefined;
    let t = null;
    lerIntencaoVaga().then((x) => {
      if (!x) return;
      limparIntencaoVaga();
      t = setTimeout(() => dispatch({ type: 'NAV_REQUEST', go: x.musicas ? { tab: 'stories', top: 'stream', stream: 'musicas' } : x.vaga ? { tab: 'vagas', vaga: x.vaga } : { tab: 'vagas', seg: 'empresa' } }), 900);
    });
    return () => clearTimeout(t);
  }, [contaId]);
  return (
    <>
      <StatusBar style="dark" />
      {/* Abriu o app: primeiro a atualização (se tiver versão nova), depois a senha ou a conta salva. */}
      <UpdateGate>
      {!state.ready ? (
        <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
          <Image source={require('./assets/logo-leao.png')} style={{ width: 170, height: 170, marginBottom: 16 }} resizeMode="contain" accessibilityLabel="Realyz" />
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : state.user ? (
        <>
          <Shell key={state.user.name + tk} inviteTick={inviteTick} />
          {/* Pioneiro: Acordo para assinar logo depois do cadastro (e a fatura do mês, depois do lançamento). */}
          {state.user.serverId ? <AcordoPioneiro /> : null}
        </>
      ) : Platform.OS !== 'web' && introApp !== false ? (
        // APK sem conta: a introdução; os botões levam para o hall de cadastro ou para Entrar.
        introApp === null ? (
          <View style={{ flex: 1, backgroundColor: colors.bg }} />
        ) : (
          <IntroApp onEnter={(m) => { setEntrada(m); setIntroApp(false); }} />
        )
      ) : Platform.OS === 'web' && !entrada ? (
        // Site: quem chega sem conta vê a página de abertura; os botões levam para Entrar ou Cadastre-se.
        <Landing onEnter={setEntrada} />
      ) : (
        // Site: o cadastro/entrar aparece esmaecendo (continua a saída suave da página de abertura).
        <AbaSuave ativa ms={Platform.OS === 'web' ? 450 : 200}>
          <LoginScreen key={'login' + tk + (entrada || '')} initialMode={entrada || undefined} onBack={Platform.OS === 'web' ? () => setEntrada(null) : undefined} />
        </AbaSuave>
      )}
      </UpdateGate>
    </>
  );
}

// Troca de aba suave: a aba que abre aparece com um esmaecer rápido e sobe um pouquinho.
// As outras continuam guardadas (escondidas), como antes.
function AbaSuave({ ativa, children, ms = 200 }) {
  const a = useRef(new Animated.Value(ativa ? 1 : 0)).current;
  useEffect(() => {
    if (!ativa) return;
    a.setValue(0);
    Animated.timing(a, { toValue: 1, duration: ms, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [ativa]);
  return (
    <Animated.View style={ativa ? { flex: 1, opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] } : { display: 'none' }}>
      {children}
    </Animated.View>
  );
}

// Carregando o app: a estrela do Realyz brilhando no meio da tela (no lugar da tela vazia).
function EstrelaCarregando() {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const l = Animated.loop(Animated.sequence([
      Animated.timing(a, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.ease), useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(a, { toValue: 0, duration: 650, easing: Easing.inOut(Easing.ease), useNativeDriver: Platform.OS !== 'web' }),
    ]));
    l.start();
    return () => l.stop();
  }, []);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }} accessibilityLabel="Carregando o Realyz">
      <Animated.View style={{ opacity: a.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }), transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.12] }) }] }}>
        <Ionicons name="star" size={44} color={colors.primary} />
      </Animated.View>
    </View>
  );
}

export default function App() {
  // Fontes do Realyz (Sora nos títulos, Manrope no texto). Se demorar ou falhar, segue com a do sistema.
  const [fontes, erroFontes] = useFonts({ Sora_700Bold, Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold });
  const [esperou, setEsperou] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setEsperou(true), 2500);
    return () => clearTimeout(t);
  }, []);
  fontesProntas(fontes && !erroFontes);
  if (!fontes && !erroFontes && !esperou) return <EstrelaCarregando />;
  const app = (
    <SafeAreaProvider>
      <StoreProvider>
        <Root />
      </StoreProvider>
      {/* Avisos do Realyz: em qualquer tela, inclusive na entrada (login). */}
      <SoftAlertHost />
      {/* Sem internet: aviso discreto no topo; o app continua funcionando com o que está guardado. */}
      <AvisoConexao />
    </SafeAreaProvider>
  );
  return app;
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 14,
    paddingBottom: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: { color: colors.text, fontSize: 16, fontWeight: '700', letterSpacing: 3 },
  // Logo um pouco maior e um pouquinho para a direita; a margem negativa mantém a altura do cabeçalho.
  logoImg: { width: 54, height: 54, marginVertical: -6, marginLeft: 4 }, // logo do Leão de Judá
  // Ícones do topo soltos, sem caixinha (visual clean).
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginLeft: 2 },
  iconBtnOn: { backgroundColor: colors.primaryLight },
  headDot: { position: 'absolute', top: 9, right: 9, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.gold, borderWidth: 1.5, borderColor: colors.bg },
  headAvatar: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingBottom: 6,
  },
  idPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: colors.primaryLight,
  },
  idText: { color: colors.primaryDark, fontSize: 11, fontWeight: '600', marginLeft: 5 },
  // Barra de baixo: uma cápsula de vidro flutuando sobre as luzes do fundo.
  tabbar: {
    flexDirection: 'row',
    ...vidro,
    // Fundo cheio: com a barra meio transparente, o conteúdo aparecia cortado por trás dela.
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderRadius: 28,
    marginHorizontal: 12,
    // O conteúdo passa por baixo da barra (não corta reto em cima dela).
    marginTop: -36,
    paddingTop: 10,
    paddingBottom: 9,
    paddingHorizontal: 6,
    boxShadow: '0 14px 34px -10px rgba(80,50,190,0.38)',
  },
  tab: { flex: 1, alignItems: 'center', paddingHorizontal: 2 },
  // Menu de cima da empresa: só os ícones, sem caixa e sem fundo.
  topMenu: { flexDirection: 'row', justifyContent: 'center', paddingTop: 4, paddingBottom: 8, paddingHorizontal: 48 },
  topLabel: { fontSize: 11, fontWeight: '700', marginTop: 3 },
  rolePill: { flexDirection: 'row', alignItems: 'center', minHeight: 30, paddingHorizontal: 10, borderRadius: 15, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.card, marginRight: 6 },
  // Botãozinho de troca de perfil: anel fino dourado com o símbolo do perfil em uso e as setinhas de troca.
  swapBtn: { width: 36, height: 40, alignItems: 'center', justifyContent: 'center', marginRight: 2 },
  swapRing: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  swapBadge: { position: 'absolute', right: 1, bottom: 2, width: 16, height: 16, borderRadius: 8, backgroundColor: '#0B0B0D', borderWidth: 1.5, borderColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  rolePillText: { color: colors.text, fontWeight: '700', fontSize: 12, marginLeft: 4 },
  tabIcon: { width: 44, height: 28, alignItems: 'center', justifyContent: 'center' },
  tabIconOn: { backgroundColor: colors.gold },
  tabLabel: { fontSize: 10.5, fontWeight: '600', color: colors.menu, marginTop: 3 },
  // Ferramentas do administrador: pequenas, claras e meio transparentes, para não tapar o conteúdo.
  // Ferramentas do admin: bem discretas, encostadas na borda (só a conta admin vê).
  adminTools: { position: 'absolute', left: 4, alignItems: 'center', opacity: 0.45 },
  adminBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    // sem "elevation": num botão meio transparente o Android desenha um quadrado cinza por dentro
  },
  earDot: { position: 'absolute', top: 8, right: 8, width: 7, height: 7, borderRadius: 4, borderWidth: 1, borderColor: '#fff' },
  // Botão da Lotus: só o desenho da flor, sem fundo, sem borda e sem sombra.
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 84,
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabToque: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
