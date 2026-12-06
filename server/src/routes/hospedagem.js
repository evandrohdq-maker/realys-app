// Hospedagem: hotéis, pousadas, hostels, aluguel por temporada e quartos para estudantes.
//
// Quem anuncia é conta de empresa (CNPJ, inclusive MEI). Dois jeitos de receber hóspedes:
//  - Meio de hospedagem (hotel, pousada, hostel): a lei pede a Ficha Nacional de Registro de Hóspedes
//    (FNRH) de TODOS os hóspedes. O cliente preenche os dados de cada um na reserva, o Realyz guarda
//    cifrado e entrega direto à FNRH pela chave da API do hotel (src/fnrh.js). Sem a chave ligada, a
//    ficha fica pronta no painel para a recepção conferir e enviar (fase 1).
//  - Temporada e quarto (casa, apartamento, quarto mensal): o titular verificado por rosto responde
//    pelo grupo e informa o nome dos acompanhantes. O anfitrião pode exigir que todos os adultos
//    tenham conta verificada no Realyz.
// Menor de idade só com o responsável: o titular declara que é o responsável legal ou que tem a
// autorização (ECA). O dinheiro fica retido pela Garantia Realyz e vai para o anfitrião no check-in.
import { fail, newId, now, str, money, int, toReais, oneOf } from '../http.js';
import { tx } from '../db.js';
import { moderateText } from '../moderacaoTexto.js';
import { validCpf } from '../auth.js';
import { podeComprar, MSG_SEM_BIOMETRIA } from '../bioGate.js';
import { makeFnrh, FnrhError, MOTIVOS_VIAGEM, MEIOS_TRANSPORTE, GENEROS, TIPOS_DOCUMENTO, RACAS, DEFICIENCIA, TIPOS_DEFICIENCIA } from '../fnrh.js';

// Tipos de anúncio. "meio" = meio de hospedagem (FNRH obrigatória para todos os hóspedes).
export const TIPOS = {
  hotel: { label: 'Hotel', meio: true },
  pousada: { label: 'Pousada', meio: true },
  hostel: { label: 'Hostel', meio: true },
  temporada: { label: 'Casa ou apartamento por temporada', meio: false },
  quarto: { label: 'Quarto (estudantes e mensal)', meio: false },
};
const COMODIDADES = ['Wi-Fi', 'Café da manhã', 'Estacionamento', 'Ar-condicionado', 'Piscina', 'Cozinha', 'Lavanderia', 'Aceita pet', 'Acessível', 'Recepção 24 h', 'Perto da UPF', 'Perto de hospitais'];
const DIA = 86400000;
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const MAX_NOITES = 90;
const MAX_MESES = 12;
const CANCELA_GRATIS_H = 48; // cancelamento pelo hóspede com estorno total até 48 h antes da entrada (14 h)
const GUARDA_DADOS_DIAS = 90; // dados pessoais dos hóspedes apagados 90 dias depois do fim da reserva

// Datas como dias inteiros (sem fuso), para contar noites e ocupação.
const diaN = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DIA);
};
const nDia = (n) => new Date(n * DIA).toISOString().slice(0, 10);
const hoje = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
// Entrada às 14 h de Brasília (17 h UTC).
const entradaTs = (s) => diaN(s) * DIA + 17 * 3600000;
const idadeEm = (nasc, s) => {
  const [y, m, d] = nasc.split('-').map(Number);
  const [Y, M, D] = s.split('-').map(Number);
  return Y - y - (M < m || (M === m && D < d) ? 1 : 0);
};

export default function hospedagemRoutes(r, deps) {
  const { db, cfg, wallet, hub, cipher, fiscal } = deps;
  const fnrh = deps.fnrh || makeFnrh({ cfg });
  const feePct = cfg.hospedagemFeePct ?? 10;

  // ── Cifra dos dados pessoais (mesma chave da biometria). Sem chave (só em teste local), texto puro.
  const lacrar = (obj) => {
    const s = JSON.stringify(obj);
    return cipher && cipher.hasKey ? cipher.seal(Buffer.from(s)) : 'plain:' + s;
  };
  const abrir = (v) => {
    if (!v) return null;
    try {
      return JSON.parse(String(v).startsWith('plain:') ? String(v).slice(6) : cipher.open(v).toString());
    } catch (e) {
      return null;
    }
  };

  const companyOf = (userId) => db.prepare('SELECT * FROM companies WHERE owner_id = ?').get(userId);
  const minhaEmpresa = (user) => {
    const c = companyOf(user.id);
    if (!c) fail(403, 'Só contas de empresa (com CNPJ, inclusive MEI) anunciam hospedagem.');
    return c;
  };
  const limpo = (txt, nome) => {
    const m = moderateText(txt, 'publico');
    if (!m.ok) fail(422, `${nome}: ${m.why}`);
    return txt;
  };
  const data = (v, nome) => {
    const s = str(v, nome, { max: 10 });
    if (!DATA.test(s) || nDia(diaN(s)) !== s) fail(400, `Escreva ${nome} no formato 2026-12-20.`);
    return s;
  };

  // ── Anúncios ──
  const ASQL = 'SELECT a.*, c.name AS company_name, c.logo AS company_logo FROM hosp_anuncios a JOIN companies c ON c.id = a.company_id';
  const anuncioView = (a, extra = {}) => ({
    id: a.id, companyId: a.company_id, empresa: a.company_name, logo: a.company_logo || null,
    tipo: a.tipo, tipoLabel: (TIPOS[a.tipo] || {}).label || a.tipo, meioHospedagem: !!(TIPOS[a.tipo] || {}).meio,
    nome: a.nome, cidade: a.cidade, endereco: a.endereco, descricao: a.descricao,
    fotos: JSON.parse(a.fotos || '[]'), comodidades: JSON.parse(a.comodidades || '[]'),
    preco: toReais(a.preco), unidade: a.unidade, capacidade: a.capacidade, unidades: a.unidades,
    regraHospedes: a.regra_hospedes, aceitaMenores: !!a.aceita_menores, cadastur: a.cadastur || '',
    status: a.status, ...extra,
  });
  const dadosAnuncio = (b) => {
    const tipo = oneOf(b.tipo, 'o tipo de hospedagem', Object.keys(TIPOS));
    const meio = TIPOS[tipo].meio;
    const fotos = (Array.isArray(b.fotos) ? b.fotos : []).map((u) => String(u || '').trim()).filter((u) => /^(https?:\/\/|\/)/.test(u)).slice(0, 10);
    const comodidades = (Array.isArray(b.comodidades) ? b.comodidades : []).filter((x) => COMODIDADES.includes(x));
    return {
      tipo,
      nome: limpo(str(b.nome, 'o nome (ex.: Pousada do Centro, Suíte casal)', { min: 3, max: 80 }), 'Nome'),
      cidade: str(b.cidade, 'a cidade', { min: 2, max: 60 }),
      endereco: str(b.endereco, 'o endereço', { optional: true, max: 160 }) || '',
      descricao: limpo(str(b.descricao, 'a descrição', { optional: true, max: 1500 }) || '', 'Descrição'),
      fotos: JSON.stringify(fotos),
      comodidades: JSON.stringify(comodidades),
      preco: money(b.preco, tipo === 'quarto' ? 'o valor do mês' : 'o valor da diária', { min: 10, max: 50000 }),
      unidade: tipo === 'quarto' ? 'mes' : 'noite',
      capacidade: int(b.capacidade ?? 2, 'quantas pessoas cabem', { min: 1, max: 30 }),
      unidades: int(b.unidades ?? 1, 'quantos quartos iguais', { min: 1, max: meio ? 300 : 1 }),
      regra: meio ? 'todos' : oneOf(b.regraHospedes || 'titular', 'quem precisa ser verificado', ['titular', 'todos']),
      menores: b.aceitaMenores === false ? 0 : 1,
      cadastur: meio ? str(b.cadastur, 'o número do Cadastur', { optional: true, max: 30 }) || null : null,
    };
  };

  // Ocupação: reservas ativas que pegam o dia.
  const ATIVAS = "status IN ('confirmada','hospedado')";
  const ocupacao = (a, ini, fim, excetoId = '') => {
    const linhas = db.prepare(`SELECT entrada, saida FROM hosp_reservas WHERE anuncio_id = ? AND ${ATIVAS} AND entrada < ? AND saida > ? AND id != ?`).all(a.id, nDia(fim), nDia(ini), excetoId);
    const bloq = new Set(db.prepare('SELECT data FROM hosp_bloqueios WHERE anuncio_id = ? AND data >= ? AND data < ?').all(a.id, nDia(ini), nDia(fim)).map((x) => x.data));
    const dias = {};
    for (let d = ini; d < fim; d++) {
      let n = 0;
      for (const l of linhas) if (diaN(l.entrada) <= d && diaN(l.saida) > d) n++;
      dias[nDia(d)] = bloq.has(nDia(d)) ? a.unidades : n;
    }
    return dias;
  };
  const livre = (a, entrada, saida, excetoId) => Object.values(ocupacao(a, diaN(entrada), diaN(saida), excetoId)).every((n) => n < a.unidades);
  const periodo = (a, entrada, saida) => {
    const noites = diaN(saida) - diaN(entrada);
    if (noites < 1) fail(400, 'A saída tem que ser depois da entrada.');
    if (diaN(entrada) < diaN(hoje())) fail(400, 'A entrada não pode ser no passado.');
    if (diaN(entrada) > diaN(hoje()) + 400) fail(400, 'Reservas abrem até 13 meses antes.');
    if (a.unidade === 'mes') {
      if (noites < 28) fail(400, 'Quarto mensal: a estadia mínima é de 1 mês.');
      const meses = Math.ceil(noites / 30);
      if (meses > MAX_MESES) fail(400, `Reserve no máximo ${MAX_MESES} meses de uma vez.`);
      return { noites, valor: a.preco * meses };
    }
    if (noites > MAX_NOITES) fail(400, `Reserve no máximo ${MAX_NOITES} noites de uma vez.`);
    return { noites, valor: a.preco * noites };
  };

  // Lista pública. ?cidade=&tipo=&entrada=&saida=&pessoas=
  r.get('/hospedagem', ({ query }) => {
    const cond = ["a.status = 'ativo'"];
    const args = [];
    if (query.cidade) (cond.push('lower(a.cidade) = lower(?)'), args.push(String(query.cidade).trim()));
    if (query.tipo && TIPOS[query.tipo]) (cond.push('a.tipo = ?'), args.push(query.tipo));
    if (query.pessoas) (cond.push('a.capacidade >= ?'), args.push(Math.max(1, Number(query.pessoas) || 1)));
    let lista = db.prepare(`${ASQL} WHERE ${cond.join(' AND ')} ORDER BY a.updated_at DESC LIMIT 300`).all(...args);
    const comDatas = DATA.test(query.entrada || '') && DATA.test(query.saida || '') && diaN(query.saida) > diaN(query.entrada);
    if (comDatas) lista = lista.filter((a) => livre(a, query.entrada, query.saida));
    const cidades = db.prepare("SELECT cidade, COUNT(*) AS n FROM hosp_anuncios WHERE status = 'ativo' GROUP BY lower(cidade) ORDER BY n DESC LIMIT 30").all().map((x) => x.cidade);
    return { anuncios: lista.map((a) => anuncioView(a)), cidades, tipos: Object.entries(TIPOS).map(([k, v]) => ({ key: k, label: v.label, meio: v.meio })) };
  }, { auth: false });

  // Detalhe com os dias ocupados dos próximos 4 meses (para o calendário).
  r.get('/hospedagem/anuncios/:id', ({ params }) => {
    const a = db.prepare(`${ASQL} WHERE a.id = ? AND a.status = 'ativo'`).get(String(params.id));
    if (!a) fail(404, 'Hospedagem não encontrada.');
    const ini = diaN(hoje());
    const occ = ocupacao(a, ini, ini + 120);
    const lotados = Object.entries(occ).filter(([, n]) => n >= a.unidades).map(([d]) => d);
    return anuncioView(a, { lotados });
  }, { auth: false });

  // Painel do anfitrião: anúncios, reservas (com a ficha dos hóspedes) e a ligação com a FNRH.
  r.get('/hospedagem/meus', ({ user }) => {
    const c = companyOf(user.id);
    if (!c) return { empresa: null, anuncios: [], reservas: [], fnrh: null };
    apagarDadosVencidos();
    const anuncios = db.prepare(`${ASQL} WHERE a.company_id = ? AND a.status != 'removido' ORDER BY a.created_at`).all(c.id).map((a) => anuncioView(a));
    const reservas = db.prepare("SELECT * FROM hosp_reservas WHERE company_id = ? AND (status IN ('confirmada','hospedado') OR updated_at > ?) ORDER BY entrada LIMIT 300").all(c.id, now() - 60 * DIA).map((x) => reservaView(x, { anfitriao: true }));
    const log = db.prepare('SELECT * FROM hosp_fnrh_log WHERE company_id = ? ORDER BY at DESC LIMIT 20').all(c.id).map((l) => ({ acao: l.acao, ok: !!l.ok, mensagem: l.mensagem, reservaId: l.reserva_id, at: l.at }));
    return { empresa: { id: c.id, name: c.name }, anuncios, reservas, fnrh: fnrhView(c.id), fnrhLog: log, comodidades: COMODIDADES };
  });

  r.post('/hospedagem/anuncios', ({ user, body }) => {
    const c = minhaEmpresa(user);
    const d = dadosAnuncio(body);
    const id = newId('ha');
    db.prepare('INSERT INTO hosp_anuncios (id, company_id, tipo, nome, cidade, endereco, descricao, fotos, comodidades, preco, unidade, capacidade, unidades, regra_hospedes, aceita_menores, cadastur, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(
      id, c.id, d.tipo, d.nome, d.cidade, d.endereco, d.descricao, d.fotos, d.comodidades, d.preco, d.unidade, d.capacidade, d.unidades, d.regra, d.menores, d.cadastur, 'ativo', now(), now()
    );
    return anuncioView(db.prepare(`${ASQL} WHERE a.id = ?`).get(id));
  }, { status: 201 });

  const meuAnuncio = (user, id) => {
    const c = minhaEmpresa(user);
    const a = db.prepare("SELECT * FROM hosp_anuncios WHERE id = ? AND company_id = ? AND status != 'removido'").get(String(id || ''), c.id);
    if (!a) fail(404, 'Anúncio não encontrado.');
    return a;
  };
  r.put('/hospedagem/anuncios/:id', ({ user, params, body }) => {
    const a = meuAnuncio(user, params.id);
    const d = dadosAnuncio({ ...body, tipo: body.tipo || a.tipo });
    if (TIPOS[d.tipo].meio !== TIPOS[a.tipo].meio && db.prepare(`SELECT 1 FROM hosp_reservas WHERE anuncio_id = ? AND ${ATIVAS}`).get(a.id)) {
      fail(409, 'Este anúncio tem reservas em andamento. Troque entre hotel e temporada depois que elas terminarem.');
    }
    const status = body.status ? oneOf(body.status, 'a situação', ['ativo', 'pausado']) : a.status;
    db.prepare('UPDATE hosp_anuncios SET tipo=?, nome=?, cidade=?, endereco=?, descricao=?, fotos=?, comodidades=?, preco=?, unidade=?, capacidade=?, unidades=?, regra_hospedes=?, aceita_menores=?, cadastur=?, status=?, updated_at=? WHERE id = ?').run(
      d.tipo, d.nome, d.cidade, d.endereco, d.descricao, d.fotos, d.comodidades, d.preco, d.unidade, d.capacidade, d.unidades, d.regra, d.menores, d.cadastur, status, now(), a.id
    );
    return anuncioView(db.prepare(`${ASQL} WHERE a.id = ?`).get(a.id));
  });
  r.delete('/hospedagem/anuncios/:id', ({ user, params }) => {
    const a = meuAnuncio(user, params.id);
    if (db.prepare(`SELECT 1 FROM hosp_reservas WHERE anuncio_id = ? AND ${ATIVAS}`).get(a.id)) fail(409, 'Este anúncio tem reservas em andamento. Pause o anúncio e remova depois que elas terminarem.');
    db.prepare("UPDATE hosp_anuncios SET status = 'removido', updated_at = ? WHERE id = ?").run(now(), a.id);
    return { ok: true };
  });
  // Fechar ou abrir dias no calendário (manutenção, uso próprio, reserva feita por fora do Realyz).
  r.put('/hospedagem/anuncios/:id/bloqueios', ({ user, params, body }) => {
    const a = meuAnuncio(user, params.id);
    const datas = (Array.isArray(body.datas) ? body.datas : []).slice(0, 120).map((d) => data(d, 'a data'));
    const ins = db.prepare('INSERT OR IGNORE INTO hosp_bloqueios (anuncio_id, data) VALUES (?, ?)');
    const del = db.prepare('DELETE FROM hosp_bloqueios WHERE anuncio_id = ? AND data = ?');
    tx(db, () => datas.forEach((d) => (body.abrir ? del.run(a.id, d) : ins.run(a.id, d))));
    return { bloqueados: db.prepare('SELECT data FROM hosp_bloqueios WHERE anuncio_id = ? AND data >= ? ORDER BY data').all(a.id, hoje()).map((x) => x.data) };
  });

  // ── Hóspedes ──
  const docOk = (doc, quem) => {
    const tipo = oneOf(doc && doc.tipo, `o tipo de documento de ${quem}`, TIPOS_DOCUMENTO);
    const numero = str(doc && doc.numero, `o número do documento de ${quem}`, { max: 20 });
    if (tipo === 'CPF' && !validCpf(numero.replace(/\D/g, ''))) fail(400, `O CPF de ${quem} não confere.`);
    if (tipo === 'PASSAPORTE' && !/^[A-Za-z0-9]{5,15}$/.test(numero)) fail(400, `O passaporte de ${quem} não confere.`);
    return { tipo, numero: tipo === 'CPF' ? numero.replace(/\D/g, '') : numero.toUpperCase() };
  };
  const pais = (v, nome) => {
    const p = String(v || 'BR').trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(p)) fail(400, `Use a sigla do país em ${nome} (ex.: BR, AR, US).`);
    return p;
  };
  // Ficha completa (meio de hospedagem). base = o que já vem da conta (titular).
  const fichaCompleta = (h, quem, base = {}) => {
    const nome = base.nome || str(h.nome, `o nome completo de ${quem}`, { min: 5, max: 100 });
    const nascimento = base.nascimento || data(h.nascimento, `a data de nascimento de ${quem}`);
    if (diaN(nascimento) >= diaN(hoje())) fail(400, `A data de nascimento de ${quem} não confere.`);
    const genero = oneOf(h.genero || 'NAOINFORMADO', `o gênero de ${quem}`, Object.keys(GENEROS));
    const res = h.residencia || {};
    const paisRes = pais(res.pais, `o país onde ${quem} mora`);
    const residencia = { pais: paisRes };
    if (paisRes === 'BR') {
      const cep = String(res.cep || '').replace(/\D/g, '');
      if (cep.length !== 8) fail(400, `Informe o CEP de ${quem} (8 números).`);
      const ibge = String(res.cidadeIbge || '').replace(/\D/g, '');
      if (ibge.length !== 7) fail(400, `Confira o CEP de ${quem}: a cidade não foi encontrada.`);
      const uf = String(res.uf || '').toUpperCase();
      if (!/^[A-Z]{2}$/.test(uf)) fail(400, `Informe o estado (UF) de ${quem}.`);
      Object.assign(residencia, {
        cep, cidadeIbge: ibge, uf,
        cidade: str(res.cidade, `a cidade de ${quem}`, { optional: true, max: 60 }) || '',
        logradouro: str(res.logradouro, `a rua de ${quem}`, { optional: true, max: 120 }) || '',
        numero: str(res.numero, `o número da casa de ${quem}`, { optional: true, max: 10 }) || '',
        complemento: str(res.complemento, 'o complemento', { optional: true, max: 60 }) || '',
        bairro: str(res.bairro, `o bairro de ${quem}`, { optional: true, max: 60 }) || '',
      });
    } else {
      Object.assign(residencia, { cidade: str(res.cidade, `a cidade onde ${quem} mora`, { max: 60 }), cep: str(res.cep, 'o código postal', { optional: true, max: 12 }) || '' });
    }
    const raca = RACAS.includes(h.raca) ? h.raca : 'NAOINFORMAR';
    const deficiencia = DEFICIENCIA.includes(h.deficiencia) ? h.deficiencia : 'NAOINFORMAR';
    return {
      nome,
      nomeSocial: str(h.nomeSocial, 'o nome social', { optional: true, max: 100 }) || '',
      documento: base.documento || docOk(h.documento, quem),
      nascimento,
      genero,
      generoDescricao: genero === 'OUTRO' ? str(h.generoDescricao, `como ${quem} se identifica`, { max: 40 }) : '',
      nacionalidade: pais(h.nacionalidade, `a nacionalidade de ${quem}`),
      raca,
      deficiencia,
      tipoDeficiencia: deficiencia === 'SIM' && TIPOS_DEFICIENCIA.includes(h.tipoDeficiencia) ? h.tipoDeficiencia : '',
      residencia,
      email: base.email || '',
      telefone: str(h.telefone, 'o telefone', { optional: true, max: 20 }) || base.telefone || '',
    };
  };

  // ── Reservas ──
  const hospedesDe = (reservaId) => db.prepare('SELECT * FROM hosp_hospedes WHERE reserva_id = ? ORDER BY ordem').all(reservaId);
  const reservaView = (x, { anfitriao = false } = {}) => {
    const a = db.prepare(`${ASQL} WHERE a.id = ?`).get(x.anuncio_id);
    const cli = db.prepare('SELECT name, username FROM users WHERE id = ?').get(x.cliente_id) || {};
    const hosp = hospedesDe(x.id).map((h) => {
      const base = { nome: h.nome, principal: !!h.principal, menor: !!h.menor, verificado: !!h.user_id };
      if (!anfitriao) return base;
      // A recepção vê a ficha completa (precisa para o check-in e, sem a API ligada, para enviar à FNRH).
      return { ...base, ficha: x.dados_apagados ? null : abrir(h.dados) };
    });
    return {
      id: x.id, anuncioId: x.anuncio_id, anuncio: a ? a.nome : '', empresa: a ? a.company_name : '', cidade: a ? a.cidade : '', endereco: a ? a.endereco : '',
      tipo: a ? a.tipo : '', meioHospedagem: a ? !!(TIPOS[a.tipo] || {}).meio : false,
      cliente: { nome: cli.name || '', usuario: cli.username || '' },
      entrada: x.entrada, saida: x.saida, noites: x.noites, adultos: x.adultos, menores: x.menores,
      valor: toReais(x.valor), status: x.status, pagamento: x.pay_state,
      motivoViagem: x.motivo_viagem, meioTransporte: x.meio_transporte,
      fnrh: { status: x.fnrh_status, erro: x.fnrh_erro || null, reservaId: anfitriao ? x.fnrh_reserva_id : undefined },
      podeCancelarComEstorno: x.status === 'confirmada' && now() < entradaTs(x.entrada) - CANCELA_GRATIS_H * 3600000,
      hospedes: hosp, checkinAt: x.checkin_at, checkoutAt: x.checkout_at, dadosApagados: !!x.dados_apagados, createdAt: x.created_at,
    };
  };

  // O cliente faz a reserva. Corpo:
  // { anuncioId, entrada, saida, motivoViagem, meioTransporte, aceiteTermo: true, declaracaoMenores,
  //   titular: { genero, nacionalidade, residencia, telefone, nomeSocial, raca, deficiencia },
  //   acompanhantes: [ { nome, documento, nascimento, genero, nacionalidade, residencia, usuario } ] }
  r.post('/hospedagem/reservas', ({ user, body, roles }) => {
    if (!podeComprar(db, cfg, user, roles)) fail(403, MSG_SEM_BIOMETRIA, 'biometria');
    if (user.kind !== 'pessoa') fail(403, 'A reserva é feita pelo perfil pessoal de quem vai se hospedar (o titular).');
    const a = db.prepare(`${ASQL} WHERE a.id = ? AND a.status = 'ativo'`).get(String(body.anuncioId || ''));
    if (!a) fail(404, 'Hospedagem não encontrada.');
    const empresa = db.prepare('SELECT * FROM companies WHERE id = ?').get(a.company_id);
    if (empresa && empresa.owner_id === user.id) fail(400, 'Você não pode reservar a sua própria hospedagem.');
    if (body.aceiteTermo !== true) fail(400, 'Para reservar, aceite o termo: você responde pelo grupo e autoriza o envio dos dados ao anfitrião (e à FNRH, quando for hotel ou pousada).');
    const meio = !!TIPOS[a.tipo].meio;
    const entrada = data(body.entrada, 'a data de entrada');
    const saida = data(body.saida, 'a data de saída');
    const { noites, valor } = periodo(a, entrada, saida);
    const motivo = body.motivoViagem ? oneOf(body.motivoViagem, 'o motivo da viagem', Object.keys(MOTIVOS_VIAGEM)) : meio ? fail(400, 'Informe o motivo da viagem (pedido pela ficha do hóspede).') : null;
    const meioT = body.meioTransporte ? oneOf(body.meioTransporte, 'como você vai chegar', Object.keys(MEIOS_TRANSPORTE)) : meio ? fail(400, 'Informe como você vai chegar (pedido pela ficha do hóspede).') : null;

    // Titular: nome, CPF e nascimento vêm da conta verificada.
    const cpf = String(user.doc || '').replace(/\D/g, '');
    if (cpf.length !== 11) fail(400, 'Sua conta precisa ter CPF para ser titular de uma reserva.');
    if (!user.nascimento) fail(400, 'Confirme sua data de nascimento no Perfil para reservar.');
    if (idadeEm(user.nascimento, entrada) < 18) fail(403, 'O titular da reserva precisa ser maior de idade.');
    const tit = body.titular || {};
    const titular = meio
      ? fichaCompleta(tit, 'você', { nome: user.name, nascimento: user.nascimento, documento: { tipo: 'CPF', numero: cpf }, email: user.email || '', telefone: user.phone || '' })
      : { nome: user.name, documento: { tipo: 'CPF', numero: cpf }, nascimento: user.nascimento, telefone: str(tit.telefone, 'o telefone', { optional: true, max: 20 }) || user.phone || '' };

    const lista = Array.isArray(body.acompanhantes) ? body.acompanhantes.slice(0, 30) : [];
    const acomp = lista.map((h, i) => {
      const quem = `o acompanhante ${i + 2}`;
      if (meio) {
        const f = fichaCompleta(h || {}, quem);
        return { nome: f.nome, menor: idadeEm(f.nascimento, entrada) < 18, dados: f, userId: null };
      }
      const nome = str(h && h.nome, `o nome de ${quem}`, { min: 3, max: 100 });
      const menor = !!(h && h.menor);
      let userId = null;
      // Anfitrião que exige todos verificados: cada adulto entra com o usuário dele no Realyz.
      if (a.regra_hospedes === 'todos' && !menor) {
        const u = db.prepare("SELECT * FROM users WHERE username = ? AND kind = 'pessoa' AND status = 'ativo'").get(String((h && h.usuario) || '').replace(/^[*@]/, '').trim().toLowerCase());
        if (!u) fail(400, `Esta hospedagem pede todos os adultos verificados: informe o usuário do Realyz de ${nome}.`);
        if (!podeComprar(db, cfg, u, JSON.parse(u.roles || '[]'))) fail(400, `${nome} ainda não tem a biometria aprovada no Realyz.`);
        if (u.id === user.id) fail(400, 'Você já é o titular: não precisa entrar como acompanhante.');
        userId = u.id;
      }
      return { nome, menor, dados: { nome, menor }, userId };
    });
    const menores = acomp.filter((h) => h.menor).length;
    const adultos = 1 + acomp.length - menores;
    if (adultos + menores > a.capacidade) fail(400, `Cabem até ${a.capacidade} pessoas nesta hospedagem.`);
    if (menores && !a.aceita_menores) fail(400, 'Esta hospedagem não recebe menores de 18 anos.');
    if (menores && body.declaracaoMenores !== true) fail(400, 'Com menores de 18 anos, confirme que você é o responsável legal ou tem a autorização por escrito dos pais.');
    if (!livre(a, entrada, saida)) fail(409, 'Essas datas acabaram de ser reservadas. Escolha outras.');

    const id = newId('hr');
    const fnrhCfg = meio ? db.prepare('SELECT * FROM hosp_fnrh WHERE company_id = ? AND ligado = 1 AND teste_ok = 1').get(a.company_id) : null;
    const fnrhStatus = !meio ? 'nao_se_aplica' : fnrhCfg && fnrhCfg.automatico ? 'pendente' : 'manual';
    tx(db, () => {
      if (!livre(a, entrada, saida)) fail(409, 'Essas datas acabaram de ser reservadas. Escolha outras.');
      const { fromGift } = wallet.pay(user.id, valor, 'Hospedagem', `Reserva ${a.nome} (retida pela Garantia Realyz)`, id);
      wallet.move('realys', 'saldo', valor, 'Hospedagem retida', `Reserva ${id}`, id);
      db.prepare('INSERT INTO hosp_reservas (id, anuncio_id, company_id, cliente_id, entrada, saida, noites, adultos, menores, valor, from_gift, pay_state, status, motivo_viagem, meio_transporte, termo_em, fnrh_status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(
        id, a.id, a.company_id, user.id, entrada, saida, noites, adultos, menores, valor, fromGift, 'retida', 'confirmada', motivo, meioT, now(), fnrhStatus, now(), now()
      );
      const ins = db.prepare('INSERT INTO hosp_hospedes (id, reserva_id, principal, user_id, nome, menor, dados, ordem) VALUES (?,?,?,?,?,?,?,?)');
      ins.run(newId('hh'), id, 1, user.id, titular.nome, 0, lacrar(titular), 0);
      acomp.forEach((h, i) => ins.run(newId('hh'), id, 0, h.userId, h.nome, h.menor ? 1 : 0, lacrar(h.dados), i + 1));
    });
    const x = db.prepare('SELECT * FROM hosp_reservas WHERE id = ?').get(id);
    try {
      hub.send(empresa.owner_id, 'hospedagem', { tipo: 'nova', reservaId: id, anuncio: a.nome, entrada, saida, hospede: user.name });
    } catch (e) {}
    if (fnrhStatus === 'pendente') setImmediate(() => enviarFnrh(id).catch(() => {}));
    return reservaView(x);
  }, { status: 201 });

  r.get('/hospedagem/reservas/minhas', ({ user }) => {
    apagarDadosVencidos();
    return { reservas: db.prepare('SELECT * FROM hosp_reservas WHERE cliente_id = ? ORDER BY entrada DESC LIMIT 100').all(user.id).map((x) => reservaView(x)) };
  });

  const reservaDoAnfitriao = (user, id) => {
    const c = minhaEmpresa(user);
    const x = db.prepare('SELECT * FROM hosp_reservas WHERE id = ? AND company_id = ?').get(String(id || ''), c.id);
    if (!x) fail(404, 'Reserva não encontrada.');
    return x;
  };
  const estornar = (x, motivo) => {
    if (x.pay_state !== 'retida') return;
    wallet.move('realys', 'saldo', -x.valor, 'Hospedagem retida', `${motivo} (reserva ${x.id})`, x.id);
    wallet.move(x.cliente_id, 'presente', x.from_gift || 0, 'Estorno', `Hospedagem: ${motivo}`, x.id);
    wallet.move(x.cliente_id, 'saldo', x.valor - (x.from_gift || 0), 'Estorno', `Hospedagem: ${motivo}`, x.id);
    db.prepare("UPDATE hosp_reservas SET pay_state = 'devolvida' WHERE id = ?").run(x.id);
  };
  const liberar = (x) => {
    if (x.pay_state !== 'retida') return;
    const c = db.prepare('SELECT * FROM companies WHERE id = ?').get(x.company_id);
    const corte = Math.round((x.valor * feePct) / 100);
    wallet.move('realys', 'saldo', -(x.valor - corte), 'Hospedagem retida', `Hospedagem liberada ${x.id}`, x.id);
    wallet.move(c.owner_id, 'saldo', x.valor - corte, 'Hospedagem', `Reserva ${x.id}`, x.id);
    if (corte && fiscal) fiscal.registrar({ origem: 'comissao_hospedagem', ref: x.id, tomadorId: c.owner_id, valorCents: corte });
    db.prepare("UPDATE hosp_reservas SET pay_state = 'liberada' WHERE id = ?").run(x.id);
    try {
      hub.send(c.owner_id, 'payment', { hospedagemId: x.id, amount: toReais(x.valor - corte) });
    } catch (e) {}
  };

  // Cancelar: o hóspede até 48 h antes da entrada (estorno total); o anfitrião antes do check-in (estorno total).
  r.post('/hospedagem/reservas/:id/cancelar', ({ user, params }) => {
    let x = db.prepare('SELECT * FROM hosp_reservas WHERE id = ?').get(String(params.id || ''));
    const c = x && db.prepare('SELECT * FROM companies WHERE id = ?').get(x.company_id);
    const ehCliente = x && x.cliente_id === user.id;
    const ehAnfitriao = c && c.owner_id === user.id;
    if (!x || (!ehCliente && !ehAnfitriao)) fail(404, 'Reserva não encontrada.');
    if (x.status !== 'confirmada') fail(409, 'Esta reserva não pode mais ser cancelada pelo app.');
    if (ehCliente && !ehAnfitriao && now() > entradaTs(x.entrada) - CANCELA_GRATIS_H * 3600000) {
      fail(409, `O cancelamento pelo app vai até ${CANCELA_GRATIS_H} horas antes da entrada. Fale com a hospedagem pela conversa da reserva.`);
    }
    tx(db, () => {
      estornar(x, ehAnfitriao ? 'a hospedagem cancelou' : 'cancelada pelo hóspede');
      db.prepare("UPDATE hosp_reservas SET status = 'cancelada', updated_at = ? WHERE id = ?").run(now(), x.id);
    });
    x = db.prepare('SELECT * FROM hosp_reservas WHERE id = ?').get(x.id);
    try {
      hub.send(ehAnfitriao ? x.cliente_id : c.owner_id, 'hospedagem', { tipo: 'cancelada', reservaId: x.id });
    } catch (e) {}
    if (x.fnrh_reserva_id) setImmediate(() => avisarFnrh(x.id, 'cancelar').catch(() => {}));
    return reservaView(x, { anfitriao: ehAnfitriao });
  });

  // Check-in (hóspede chegou): libera o pagamento ao anfitrião e avisa a FNRH.
  r.post('/hospedagem/reservas/:id/checkin', ({ user, params }) => {
    const x = reservaDoAnfitriao(user, params.id);
    if (x.status !== 'confirmada') fail(409, 'Check-in só em reserva confirmada.');
    if (diaN(hoje()) < diaN(x.entrada) - 1) fail(409, 'O check-in abre na véspera da data de entrada.');
    tx(db, () => {
      liberar(x);
      db.prepare("UPDATE hosp_reservas SET status = 'hospedado', checkin_at = ?, updated_at = ? WHERE id = ?").run(now(), now(), x.id);
    });
    if (x.fnrh_reserva_id) setImmediate(() => avisarFnrh(x.id, 'checkin').catch(() => {}));
    try {
      hub.send(x.cliente_id, 'hospedagem', { tipo: 'checkin', reservaId: x.id });
    } catch (e) {}
    return reservaView(db.prepare('SELECT * FROM hosp_reservas WHERE id = ?').get(x.id), { anfitriao: true });
  });
  r.post('/hospedagem/reservas/:id/checkout', ({ user, params }) => {
    const x = reservaDoAnfitriao(user, params.id);
    if (x.status !== 'hospedado') fail(409, 'Check-out só depois do check-in.');
    db.prepare("UPDATE hosp_reservas SET status = 'concluida', checkout_at = ?, updated_at = ? WHERE id = ?").run(now(), now(), x.id);
    if (x.fnrh_reserva_id) setImmediate(() => avisarFnrh(x.id, 'checkout').catch(() => {}));
    return reservaView(db.prepare('SELECT * FROM hosp_reservas WHERE id = ?').get(x.id), { anfitriao: true });
  });
  // Não compareceu: depois do dia da entrada, o valor vai para o anfitrião (a diária estava garantida).
  r.post('/hospedagem/reservas/:id/noshow', ({ user, params }) => {
    const x = reservaDoAnfitriao(user, params.id);
    if (x.status !== 'confirmada') fail(409, 'Só reserva confirmada pode ser marcada como não compareceu.');
    if (diaN(hoje()) <= diaN(x.entrada)) fail(409, 'Marque "não compareceu" a partir do dia seguinte à entrada.');
    tx(db, () => {
      liberar(x);
      db.prepare("UPDATE hosp_reservas SET status = 'noshow', updated_at = ? WHERE id = ?").run(now(), x.id);
    });
    if (x.fnrh_reserva_id) setImmediate(() => avisarFnrh(x.id, 'noshow').catch(() => {}));
    return reservaView(db.prepare('SELECT * FROM hosp_reservas WHERE id = ?').get(x.id), { anfitriao: true });
  });

  // ── FNRH: ligação do hotel com a API ──
  const fnrhView = (companyId) => {
    const f = db.prepare('SELECT * FROM hosp_fnrh WHERE company_id = ?').get(companyId);
    if (!f) return { ligado: false };
    const cpf = abrir(f.cpf_solicitante) || '';
    return {
      ligado: !!f.ligado, ambiente: f.ambiente, usuario: f.usuario, automatico: !!f.automatico,
      cpfSolicitante: cpf ? `***.${cpf.slice(3, 6)}.***-${cpf.slice(9)}` : '',
      teste: f.teste_em ? { em: f.teste_em, ok: !!f.teste_ok, mensagem: f.teste_msg } : null,
    };
  };
  // Credenciais para enviar fichas: só com a FNRH ligada e a chave aprovada no teste.
  const credDe = (companyId, { paraTeste = false } = {}) => {
    const f = db.prepare('SELECT * FROM hosp_fnrh WHERE company_id = ? AND ligado = 1').get(companyId);
    if (!f || (!paraTeste && !f.teste_ok)) return null;
    return { ambiente: f.ambiente, usuario: f.usuario, senha: abrir(f.segredo), cpfSolicitante: abrir(f.cpf_solicitante) };
  };
  const registrarLog = (companyId, reservaId, acao, ok, e) =>
    db.prepare('INSERT INTO hosp_fnrh_log (id, company_id, reserva_id, acao, ok, http, mensagem, at) VALUES (?,?,?,?,?,?,?,?)').run(
      newId('hl'), companyId, reservaId, acao, ok ? 1 : 0, e && e.http ? e.http : null, ok ? null : String((e && e.message) || 'Falhou.').slice(0, 400), now()
    );

  // Cada chave (usuário, senha e ambiente) precisa passar no teste antes de enviar fichas: trocou a
  // chave ou o ambiente, o teste zera. Recomendado: testar primeiro no ambiente de homologação.
  r.put('/hospedagem/fnrh', ({ user, body }) => {
    const c = minhaEmpresa(user);
    const atual = db.prepare('SELECT * FROM hosp_fnrh WHERE company_id = ?').get(c.id);
    const ambiente = oneOf(body.ambiente || (atual && atual.ambiente) || 'homologacao', 'o ambiente', ['homologacao', 'producao']);
    const usuario = str(body.usuario || (atual && atual.usuario), 'o usuário da chave da API', { max: 120 });
    if (!body.senha && !atual) fail(400, 'Informe a senha da chave da API.');
    const senha = body.senha ? str(body.senha, 'a senha da chave da API', { max: 300 }) : null;
    let cpfLacrado = atual ? atual.cpf_solicitante : null;
    if (body.cpfSolicitante) {
      const cpf = String(body.cpfSolicitante).replace(/\D/g, '');
      if (!validCpf(cpf)) fail(400, 'O CPF de quem opera a FNRH não confere.');
      cpfLacrado = lacrar(cpf);
    } else if (!atual) fail(400, 'Informe o CPF de quem opera a FNRH no hotel (o mesmo do gov.br que gerou a chave).');
    const mudouChave = !atual || !!senha || usuario !== atual.usuario || ambiente !== atual.ambiente;
    const teste = mudouChave ? [null, null, null] : [atual.teste_em, atual.teste_ok, atual.teste_msg];
    db.prepare(`INSERT INTO hosp_fnrh (company_id, ambiente, usuario, segredo, cpf_solicitante, automatico, ligado, teste_em, teste_ok, teste_msg, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(company_id) DO UPDATE SET ambiente=excluded.ambiente, usuario=excluded.usuario, segredo=excluded.segredo, cpf_solicitante=excluded.cpf_solicitante, automatico=excluded.automatico, ligado=excluded.ligado,
      teste_em=excluded.teste_em, teste_ok=excluded.teste_ok, teste_msg=excluded.teste_msg, updated_at=excluded.updated_at`).run(
      c.id, ambiente, usuario, senha ? lacrar(senha) : atual.segredo, cpfLacrado, body.automatico === false ? 0 : 1, body.ligado === false ? 0 : 1, ...teste, now()
    );
    return fnrhView(c.id);
  });
  r.delete('/hospedagem/fnrh', ({ user }) => {
    const c = minhaEmpresa(user);
    db.prepare('DELETE FROM hosp_fnrh WHERE company_id = ?').run(c.id);
    return { ligado: false };
  });
  r.post('/hospedagem/fnrh/testar', async ({ user }) => {
    const c = minhaEmpresa(user);
    const cred = credDe(c.id, { paraTeste: true });
    if (!cred) fail(409, 'Cole primeiro a chave da API da FNRH.');
    let ok = false;
    let msg = 'Chave aceita pela FNRH.';
    try {
      await fnrh.testar(cred);
      ok = true;
    } catch (e) {
      msg = e instanceof FnrhError ? e.message : 'Não deu para testar agora.';
    }
    db.prepare('UPDATE hosp_fnrh SET teste_em = ?, teste_ok = ?, teste_msg = ? WHERE company_id = ?').run(now(), ok ? 1 : 0, msg, c.id);
    registrarLog(c.id, null, 'teste', ok, ok ? null : { message: msg });
    return fnrhView(c.id);
  });
  // Reenviar (ou enviar agora, quando a hospedagem prefere conferir antes).
  r.post('/hospedagem/reservas/:id/fnrh', async ({ user, params }) => {
    const x = reservaDoAnfitriao(user, params.id);
    const a = db.prepare('SELECT * FROM hosp_anuncios WHERE id = ?').get(x.anuncio_id);
    if (!TIPOS[a.tipo].meio) fail(409, 'Aluguel por temporada não usa a FNRH.');
    if (x.fnrh_reserva_id) fail(409, 'Esta reserva já está na FNRH.');
    if (x.dados_apagados) fail(409, 'Os dados desta reserva já foram apagados.');
    if (!credDe(x.company_id)) fail(409, 'Ligue a FNRH no painel (chave da API) e faça o teste da chave para enviar direto.');
    await enviarFnrh(x.id);
    return reservaView(db.prepare('SELECT * FROM hosp_reservas WHERE id = ?').get(x.id), { anfitriao: true });
  });

  // Envia a reserva com todos os hóspedes. Não trava a reserva: se a FNRH falhar, fica "erro" com o
  // motivo no painel e a recepção reenvia.
  async function enviarFnrh(reservaId) {
    const x = db.prepare('SELECT * FROM hosp_reservas WHERE id = ?').get(reservaId);
    if (!x || x.fnrh_reserva_id || x.dados_apagados) return;
    const cred = credDe(x.company_id);
    if (!cred) return;
    const hosp = hospedesDe(x.id);
    const lista = hosp.map((h) => ({ principal: !!h.principal, menor: !!h.menor, dados: abrir(h.dados) }));
    try {
      const r2 = await fnrh.registrar(cred, x, lista);
      tx(db, () => {
        db.prepare("UPDATE hosp_reservas SET fnrh_status = 'enviada', fnrh_reserva_id = ?, fnrh_erro = NULL, updated_at = ? WHERE id = ?").run(r2.reservaId, now(), x.id);
        hosp.forEach((h, i) => r2.hospedes[i] && db.prepare('UPDATE hosp_hospedes SET fnrh_hospede_id = ? WHERE id = ?').run(r2.hospedes[i], h.id));
      });
      registrarLog(x.company_id, x.id, 'registrar', true);
      // Hóspede já entrou (envio atrasado)? Manda o check-in também.
      if (x.status === 'hospedado' || x.status === 'concluida') await avisarFnrh(x.id, 'checkin');
      if (x.status === 'concluida') await avisarFnrh(x.id, 'checkout');
    } catch (e) {
      db.prepare("UPDATE hosp_reservas SET fnrh_status = 'erro', fnrh_erro = ?, updated_at = ? WHERE id = ?").run(String(e.message || 'Falhou.').slice(0, 400), now(), x.id);
      registrarLog(x.company_id, x.id, 'registrar', false, e);
    }
  }
  async function avisarFnrh(reservaId, acao) {
    const x = db.prepare('SELECT * FROM hosp_reservas WHERE id = ?').get(reservaId);
    if (!x || !x.fnrh_reserva_id) return;
    const cred = credDe(x.company_id);
    if (!cred) return;
    const quando = acao === 'checkin' ? x.checkin_at : acao === 'checkout' ? x.checkout_at : now();
    try {
      await fnrh[acao](cred, x.fnrh_reserva_id, quando);
      registrarLog(x.company_id, x.id, acao, true);
    } catch (e) {
      registrarLog(x.company_id, x.id, acao, false, e);
      db.prepare('UPDATE hosp_reservas SET fnrh_erro = ? WHERE id = ?').run(`${acao}: ${String(e.message || 'falhou').slice(0, 380)}`, x.id);
    }
  }

  // LGPD: dados pessoais dos hóspedes ficam só o tempo necessário. 90 dias depois do fim da reserva,
  // a ficha é apagada (fica só o nome, para o histórico do anfitrião e do hóspede).
  function apagarDadosVencidos() {
    const velhas = db.prepare("SELECT id FROM hosp_reservas WHERE dados_apagados = 0 AND status IN ('concluida','cancelada','noshow') AND updated_at < ? LIMIT 200").all(now() - GUARDA_DADOS_DIAS * DIA);
    if (!velhas.length) return;
    tx(db, () => {
      for (const { id } of velhas) {
        db.prepare('UPDATE hosp_hospedes SET dados = NULL WHERE reserva_id = ?').run(id);
        db.prepare('UPDATE hosp_reservas SET dados_apagados = 1 WHERE id = ?').run(id);
      }
    });
  }

  // Domínios para o formulário do app.
  r.get('/hospedagem/opcoes', () => ({
    motivos: MOTIVOS_VIAGEM, transportes: MEIOS_TRANSPORTE, generos: GENEROS, documentos: TIPOS_DOCUMENTO,
    tipos: Object.entries(TIPOS).map(([k, v]) => ({ key: k, label: v.label, meio: v.meio })), comodidades: COMODIDADES,
    cancelamentoGratisHoras: CANCELA_GRATIS_H, taxaPct: feePct,
  }), { auth: false });

  return { enviarFnrh, apagarDadosVencidos };
}
