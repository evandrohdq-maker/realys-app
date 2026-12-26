// No app: a conta tem este perfil de trabalho (com CNPJ)? Vem do servidor (PerfilTrabalho guarda em
// state.user.trabalho). Admin, conta de teste e o modo sem servidor (demonstração) passam.
import { Alert } from 'react-native';
import { api, serverOn } from './api';
import { rolesDoServidor } from './serverAuth';

// Encerrar um perfil de trabalho: pergunta, encerra no servidor e atualiza os perfis da conta.
export function encerrarPerfil(tipo, rotulo, dispatch, depois) {
  Alert.alert(`Encerrar o perfil de ${rotulo}?`, 'Você sai das buscas e para de receber pedidos por esse perfil. O perfil social, a carteira e o histórico continuam. A sua nota fica guardada: se voltar um dia, ela volta junto.', [
    { text: 'Voltar', style: 'cancel' },
    {
      text: 'Encerrar',
      style: 'destructive',
      onPress: async () => {
        try {
          await api('DELETE', `/me/trabalho/${tipo}`);
          const me = await api('GET', '/me');
          if (depois) depois();
          dispatch({ type: 'SET_USER_ROLES', roles: rolesDoServidor(me.user), trabalho: me.user.trabalho || [] });
          Alert.alert('Perfil encerrado', 'Quando quiser trabalhar com outra coisa, crie um novo em Perfil › Perfil de trabalho.');
        } catch (e) {
          Alert.alert('Não deu para encerrar', e.message);
        }
      },
    },
  ]);
}

// "Trocar profissão" no Perfil abre o painel do prestador já na escolha da nova profissão.
let querTrocar = false;
const ouvintesTroca = new Set();
export const pedirTrocaDeProfissao = () => {
  querTrocar = true;
  ouvintesTroca.forEach((f) => f()); // o painel pode já estar aberto por trás
};
export const aoPedirTroca = (f) => {
  ouvintesTroca.add(f);
  return () => ouvintesTroca.delete(f);
};
export const pegarTrocaDeProfissao = () => { const x = querTrocar; querTrocar = false; return x; };

export function podeTrabalhar(state, tipo) {
  const u = state && state.user;
  if (!u) return false;
  if (!serverOn() || u.teste || (u.roles || []).includes('admin')) return true;
  if ((u.roles || []).includes('empresa')) return true;
  return (u.trabalho || []).includes(tipo);
}
export const MSG_SEM_CNPJ = (oque) => `Para ${oque}, crie o seu perfil de trabalho com o CNPJ (MEI vale) no Perfil › Perfil de trabalho.`;
