// Botões do celular conforme o que o herói está fazendo: andando, nadando, montado, no leme, no canhão ou viajando (Evandro, 01/01/2027, 19h46)
const sv = (d) => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`, IC = {
  desce: 'M12 3v11M7 10l5 5 5-5M4 20h16', pula: 'M5 20c2-9 12-9 14 0M12 12V3M8 7l4-4 4 4', ancora: 'M12 8v13M5 13c0 5 3 8 7 8s7-3 7-8M8 11h8M12 8a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  canhao: 'M4 13L17 5l3 5-13 8zM8 21a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM20 3l1.500-1.500M21.500 6h2', larga: 'M6 6l12 12M18 6L6 18' };
const BOTS = { monta: [['desce', 'Descer', 'm1'], ['pula', 'Pular', 'm2']], leme: [['ancora', 'Âncora', 'm0'], ['canhao', 'Canhões', 'm1']], canhao: [['larga', 'Largar', 'm1']] };
const CSS = `#mod9:empty{display:none}.cel #mod9 button{color:#ffe9b0}.cel #mod9 svg{width:28px;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.cel #mod9 b,.mo-nado #corre::after{position:absolute;left:50%;bottom:-8px;transform:translateX(-50%);padding:0 6px;border-radius:7px;background:#16100c;box-shadow:0 0 0 1px #c9a35e;color:#ffe9b0;font:700 11.5px/16px Saira,sans-serif;white-space:nowrap}
.cel #mod9 .m0{right:0;bottom:0;width:86px;height:86px}.cel #mod9 .m0 svg{width:42px}.cel #mod9 .m1{right:102px;bottom:6px;width:60px;height:60px}.cel #mod9 .m2{right:40px;bottom:104px;width:60px;height:60px}
.cel #mod9 .on{box-shadow:0 0 0 1.5px #16100c,0 0 0 4px #ffd04a,0 0 14px #ffb84a90!important}
.cel:is(.mo-monta,.mo-leme,.mo-canhao,.mo-viagem) :is(#pods,#rola,#corre,#btr,#bel9,#cole,#brn,#formas){display:none!important}
.cel:is(.mo-leme,.mo-viagem) #atk{display:none}.cel:is(.mo-leme,.mo-canhao,.mo-viagem,.mo-nado) #bmt{display:none}.cel:is(.mo-nado,.mo-barco) #rola{display:none}.cel.mo-barco #bmt{display:none}
.cel.mo-leme #nvp9 :is(.an,.ca),.cel.mo-canhao #nvp9 .ca{display:none}.cel.mo-canhao #atk .n{display:none}
.cel.mo-canhao #atk svg{display:none}.cel.mo-canhao #atk::before{content:"";width:46px;height:46px;background:#fff6dc;-webkit-mask:var(--ca9) center/contain no-repeat;mask:var(--ca9) center/contain no-repeat}
.cel.mo-nado #nado9{right:192px;bottom:134px;top:auto;gap:12px}.cel.mo-nado #nado9 button{width:58px;height:58px;box-shadow:0 0 0 1.5px #06222c,0 4px 9px #000a}.cel.mo-nado #nado9 svg{width:31px}
.cel.mo-nado #corre{right:166px;bottom:4px}.cel.mo-nado.rtc9 #corre{right:102px;bottom:8px}.mo-nado #corre::after{content:"Rápido"}.pc.mo-nado #corre::after{content:none}
.cel.mo-nado #btr,.cel.mo-nado #btr.br{right:120px;bottom:230px}.cel.mo-nado #bel9{right:178px;bottom:230px}.cel.mo-nado #bel9.dr{right:178px;bottom:230px}
@media (max-height:560px){.cel.mo-nado #nado9{right:232px;bottom:26px}.cel.mo-nado #btr,.cel.mo-nado #btr.br{right:178px;bottom:120px}.cel.mo-nado #bel9{right:178px;bottom:174px}.cel.mo-nado #bel9.dr{right:178px;bottom:174px}.cel.mo-nado #com{right:166px;bottom:180px}}`;
let cx = null, era = null, pai = null;
/** liga uma vez; f = { desce, pula, ancora, canhao, larga } */
export function ligaModos9(acao, f) { pai = acao; const e = document.createElement('style'); e.textContent = CSS; document.head.append(e); document.body.style.setProperty('--ca9', `url('data:image/svg+xml,${encodeURIComponent(sv(IC.canhao).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'))}')`);
  cx = document.createElement('div'); cx.id = 'mod9'; acao.append(cx); cx.onclick = (ev) => { const b = ev.target.closest('button'); if (b) f[b.dataset.m9](); }; }
/** troca só quando muda; anc = âncora lançada */
export function modo9(m, anc) { if (!cx) return; if (m !== era) { if (era) document.body.classList.remove('mo-' + era); era = m; document.body.classList.add('mo-' + m); cx.innerHTML = (BOTS[m] || []).map(([k, n, c]) => `<button class="${c}" data-m9="${k}" aria-label="${n}">${sv(IC[k])}<b>${n}</b></button>`).join(''); }
  const a = m === 'leme' && cx.querySelector('[data-m9=ancora]'); if (a && a.classList.contains('on') !== !!anc) { a.classList.toggle('on', !!anc); a.lastChild.textContent = anc ? 'Içar' : 'Âncora'; } }
