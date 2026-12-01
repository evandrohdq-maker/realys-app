// Transmitir (Entrar ao vivo) fica "Em breve" enquanto a câmera e a prévia da tela são acertadas.
// Assistir lives continua normal. Para liberar de novo: EM_BREVE = false.
import { Alert } from 'react-native';

export const LIVES_EM_BREVE = false;
export const avisarEmBreve = () => Alert.alert('Em breve', 'Transmitir ao vivo está sendo ajustado e volta em breve. Assistir as lives continua liberado.');
