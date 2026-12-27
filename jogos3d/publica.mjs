// Prepara os jogos para o site: node jogos3d/publica.mjs [lendas ascensao forte ...]
// public/<jogo>.html vira uma página pequena e o jogo de verdade vai para public/jogos/<jogo>-<versão>.js.
// O celular baixa esse arquivo uma vez só e guarda; só baixa de novo quando a versão muda.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs'; import { createHash } from 'node:crypto';
const R = new URL('../', import.meta.url), P = new URL('public/', R), J = new URL('public/jogos/', R); mkdirSync(J, { recursive: true });
const lista = process.argv.slice(2);
for (const k of lista.length ? lista : ['lendas', 'ascensao', 'forte', 'corrida', 'guardiao']) {
  const novo = new URL(`jogos3d/${k}.html`, R), s = readFileSync(existsSync(novo) ? novo : new URL(`${k}.html`, P), 'utf8');
  if (s.includes('/*GUARDADO*/')) { console.log(k, 'já está pronto'); continue; }
  const i = s.lastIndexOf('<script>'), f = s.indexOf('</script>', i), js = s.slice(i + 8, f), v = createHash('sha1').update(js).digest('hex').slice(0, 10), arq = `${k}-${v}.js`;
  for (const a of readdirSync(J)) if (a.startsWith(k + '-')) rmSync(new URL(a, J)); writeFileSync(new URL(arq, J), js);
  const carrega = `/*GUARDADO*/(async()=>{const K=${JSON.stringify(k)},U='/jogos/${arq}',N=${Buffer.byteLength(js)},H=${JSON.stringify('#app-')};if(K==='lendas')window.__verL='${v}';const roda=(t)=>{const s=document.createElement('script');s.textContent=t;document.body.append(s)};let c=null;try{c=await caches.open('realyz-jogos')}catch(e){}
try{const g=c&&await c.match(U);if(g){roda(await g.text());return}}catch(e){}
const a=document.createElement('div');a.style.cssText='position:fixed;inset:0;z-index:99;display:grid;place-content:center;gap:14px;text-align:center;font:700 18px Saira,sans-serif;background:#2b221c;color:#f4ead8';a.innerHTML='<div>Baixando o jogo</div><div style="width:240px;height:12px;border-radius:6px;background:#0006;overflow:hidden"><i style="display:block;height:100%;width:0;background:#e9c06a"></i></div><div style="font-weight:400;font-size:15px">É só desta vez. Ele fica guardado neste aparelho.</div>';document.body.append(a);const b=a.querySelector('i');
for(let n=0;n<3;n++){try{const r=await fetch(U,n?{cache:'reload'}:{});if(!r.ok||!/javascript/.test(r.headers.get('content-type')||''))throw 0;const p=[],l=r.body.getReader();let q=0;for(;;){const{done,value}=await l.read();if(done)break;p.push(value);q+=value.length;b.style.width=Math.min(100,q/N*100)+'%'}if(q!==N)throw 0;const m=new Blob(p,{type:'text/javascript'});try{if(c){for(const o of await c.keys())if(new URL(o.url).pathname.startsWith('/jogos/'+K+'-'))await c.delete(o);await c.put(U,new Response(m,{headers:{'Content-Type':'text/javascript'}}))}}catch(e){}a.remove();roda(await m.text());return}catch(e){await new Promise(z=>setTimeout(z,1200))}}
if(!/[?&]v=/.test(location.search)){location.replace(location.pathname+'?v='+Date.now()+location.hash);return}a.firstChild.textContent='Não deu para baixar o jogo';a.lastChild.textContent='Confira a internet e abra de novo.'})();
try{navigator.serviceWorker&&/realyz\\.com\\.br$/.test(location.hostname)&&navigator.serviceWorker.register('/sw.js').catch(()=>{})}catch(e){}`;
  const h = s.slice(0, i) + '<script>' + carrega + s.slice(f); writeFileSync(new URL(`${k}.html`, P), h); console.log(k, 'página', h.length >> 10, 'KB · jogo', js.length >> 10, 'KB', v);
}
