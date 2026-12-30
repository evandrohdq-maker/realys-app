// Seguir (29/12/2026, pedido do Evandro): o alvo (follow attack) e o companheiro de equipe, nas estradas, na cidade e nas masmorras.
// anda(d, mao) diz para onde o herói vai sozinho neste quadro: [direção, velocidade de 0 a 1] ou null. mao = o jogador está andando com a própria mão.
// Alvo: vai até ficar no alcance e bate até a criatura cair. Companheiro: anda pelos lugares por onde ele passou; longe, usa a rota das estradas; noutro andar, pega a escada.
export function criaSegue(d) { const { J } = d; let co = null, liga = d.ler() === true, man = 0, pre = { x: 0, z: 0, t: 0 }, lado = 0, ladoT = 0;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), rumo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  // travou num canto: tenta contornar por um lado e depois pelo outro
  function solto(dt, a, v) { if (ladoT > 0) { ladoT -= dt; return [a + lado, v]; } if ((pre.t += dt) > .5) { const q = Math.hypot(J.x - pre.x, J.z - pre.z), par = pre.on && q < .45; pre.x = J.x; pre.z = J.z; pre.t = 0; pre.on = true; if (par) { pre.n = (pre.n || 0) + 1; lado = pre.n % 2 ? 1.1 : -1.1; ladoT = .5; } else pre.n = 0; } return [a, v]; }
  const parou = () => { pre.on = false; pre.t = 0; ladoT = 0; pre.x = J.x; pre.z = J.z; return null; };
  // dá para ir reto? no mapa, sonda o chão; na masmorra, a linha de visão
  function reto(b) { if (!J.mundo) return d.mas().livre(J, b); const L = dist(J, b), n = Math.ceil(L / .7), t = d.terra(); for (let i = 1; i < n; i++) { const x = J.x + (b.x - J.x) * i / n, z = J.z + (b.z - J.z) * i / n, q = { x, z }; t.limita(q, .42); if (Math.hypot(q.x - x, q.z - z) > .12) return false; } return true; }
  const para = (msg) => { if (!co) return; co = null; parou(); d.pinta(); if (msg) d.dica(msg, 3); };
  function noAlvo(dt) { const e = d.alvo(liga); if (!e) return null; const q = dist(e, J), c = d.modo(), alc = Math.min(c.alc * (c.longe ? .8 : .72), 8) + e.raio, ve = d.mesma(e); if (q <= alc && ve) { d.bate(e); parou(); return [rumo(J, e), 0]; } if (J.mundo || ve) return solto(dt, rumo(J, e), 1); const r = d.mas().rumoL(J, e, d.tG(), 'trA'); return r ? solto(dt, r.a, 1) : null; }
  function noAmigo(dt) { const g = d.grupo(), o = d.outros.get(co.id); if (!g || !g.membros.some((p) => p.id === co.id)) return para(`${co.nome} não está mais na equipe.`); const aqui = o && !o.novo && (J.time && o.dentro || J.mundo) && d.tG() - o.visto < 4;
    const onde = J.mundo ? 'm' : 'd' + J.fase + ':' + J.sem; if (co.onde !== onde) { co.onde = onde; co.l = null; co.ult = null; } if (!aqui) { if ((co.some += dt) > 20) return para(`${co.nome} sumiu de vista. Você parou de seguir.`); } else co.some = 0;
    if (!J.mundo) { if (!aqui) return parou(); const m = d.mas(), kj = m.nivel(J.x).k, ko = m.nivel(o.x).k; let b = o; if (kj !== ko) { const quer = ko > kj ? 'desce' : 'sobe'; b = m.pass.find((p) => p.k === kj && p.tipo === quer) || m.pass.find((p) => p.k === kj && p.para && m.nivel(p.para.x).k === ko); if (!b) return parou(); if (dist(J, b) < b.r * .6) { if ((co.pas = (co.pas || 0) - dt) <= 0) { co.pas = 1.5; d.passa(b); } return parou(); } } else { const q = dist(J, o); if (q < (co.per ? 3.4 : 2.3)) { co.per = true; return parou(); } co.per = false; }
      if (reto(b)) return solto(dt, rumo(J, b), 1); const r = m.rumoL(J, b, d.tG(), 'trS'); return r ? solto(dt, r.a, 1) : parou(); }
    // mapa aberto: a fila de lugares por onde ele passou
    co.rec = (co.rec || 0) - dt; if (aqui) { if (co.ult && dist(co.ult, o) > 14) co.l = null; const q = dist(J, o); if (q < (co.per ? 3.6 : 2.4)) { co.per = true; co.l = [{ x: o.x, z: o.z }]; co.ult = co.l[0]; return parou(); } co.per = false; if ((!co.l || pre.n > 3) && co.rec <= 0) { co.rec = 3; pre.n = 0; co.l = q < 14 && reto(o) ? [] : d.rota([J.x, J.z], [o.x, o.z]).slice(1).map(([x, z]) => ({ x, z })); co.l.push({ x: o.x, z: o.z }); co.ult = co.l[co.l.length - 1]; } if (co.l && dist(co.ult, o) > 1.5) { co.l.push(co.ult = { x: o.x, z: o.z }); if (co.l.length > 900) co.l.shift(); } if (q < 11 && (co.rt = (co.rt || 0) - dt) <= 0) { co.rt = .3; if (reto(o)) { co.l = [co.ult = { x: o.x, z: o.z }]; } } }
    if (!co.l) return parou(); while (co.l.length && (dist(J, co.l[0]) < 1.1 || co.l[1] && dist(J, co.l[1]) < dist(co.l[0], co.l[1]))) co.l.shift(); return co.l.length ? solto(dt, rumo(J, co.l[0]), 1) : parou(); }
  return { get ligado() { return liga; }, get id() { return co && co.id; }, para,
    liga(on) { liga = !!on; d.guarda(liga); parou(); d.pinta(); },
    segue(id, nome) { co = { id, nome, l: null, some: 0 }; man = 0; parou(); d.pinta(); d.dica(`Seguindo ${nome}: seu herói só cura, não ataca. Para parar, ande ou toque no nome de novo.`, 5); },
    anda(dt, mao) { if (!liga && !co) return null; if (mao) { parou(); if (co && (man += dt) > .4) para(`Você andou e parou de seguir ${co.nome}.`); return null; } man = 0;
      if (J.morto || J.tranca || J.troca || J.queda || J.sobe || J.fresta || J.pulo || J.rola > 0 || J.emp > 0 || J.mont) return null;
      // seguindo um companheiro o herói só se cura e cura os aliados: não vai atrás de criatura nem ataca (Evandro, 29/12/2026)
      return co ? noAmigo(dt) : J.folha ? null : noAlvo(dt); } }; }
