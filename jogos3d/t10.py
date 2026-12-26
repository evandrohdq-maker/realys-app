# regras das fases: 1ª letra longe do começo, nenhuma letra no poder, poder só com a palavra, fim da fase
from t3 import *
from PIL import Image
REG="""window.__r={ini:null,durante:0,podeSem:0,msgs:[]};window.__conf=()=>{const J=__j.J,L=J.L,l=J.pod.filter(p=>/letra/.test(p.tp));for(const p of l){if(p.tp==='letra0'&&__r.ini==null)__r.ini=Math.round(-p.z)}if(J.turbo>0&&l.length)__r.durante++;if(J.turbo>0&&!L.cheia)__r.podeSem++};0"""
GB="""(vivo)=>{const j=__j,J=j.J,o=[];const n0=j.F.n;__r.ini=null;j.comeca();J.tocou=true;J.auto=-99;let i=0;for(;i<60*240&&!J.L.fim&&!J.morto;i++){if(vivo)J.inv=9;const at=(dz)=>J.cam.find(q=>q[2]<J.z-dz)||[0,12,0];
 if(!(J.turbo>0)&&i%3==0){const a=at(9),c=at(16),f=J.rows.find(r=>r.z<J.z-1&&r.livre!=null),pf=f&&J.z-f.z<32,q=pf&&f.livre!=1?f.livre-1:(c[0]>=0?1:-1);if(!J.g&&(J.y+1<a[1]-.3&&J.vy<2||J.y<8))j.lanca(q);else if(J.g&&pf&&f.livre!=1&&J.g.l!==q)j.lanca(q);else if(J.g&&J.g.preso&&J.vy>0&&J.y+1+J.vy*.35>a[1]+1)j.larga(true)}
 j.passo(1/60);if(!J.L.fim){j.gera();j.faxina()}__conf()}return {fase:n0,m:Math.round(-J.z),seg:Math.round(J.t),fim:J.L.fim,morto:J.morto>0,letras:J.L.pegas.join(''),moedas:J.moedas,ini:__r.ini,durante:__r.durante,semPalavra:__r.podeSem}}"""
CB=BOT.replace("j.gera();j.faxina()}else","if(J.L.fim)break;j.gera();j.faxina();__conf()}else")
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);ims=[]
    for pg in ['guardiao','corrida']:
        E=[];g=b.new_page(viewport={'width':390,'height':800});g.on('pageerror',lambda e:E.append(str(e)[:400]));g.add_init_script("window.SEMVIGIA=1;window.requestAnimationFrame=f=>1;window.JOGO='x';window.ReactNativeWebView={postMessage:m=>(window.__m=window.__m||[]).push(m)}");g.goto(f'http://127.0.0.1:{srv.server_port}/{pg}.html')
        for _ in range(60):
            g.wait_for_timeout(1000)
            if g.evaluate("document.getElementById('carga').hidden"):break
        g.evaluate(REG);foto=lambda n:(g.evaluate("()=>{for(let i=0;i<30;i++)__j.ciclo(1/60,i<29)}"),g.screenshot(path=f'f_{n}.png'),ims.append(f'f_{n}.png'))
        foto(pg+'1')
        for k in range(6):
            if pg=='guardiao':print(g.evaluate(f"({GB})({'true' if k<4 else 'false'})"))
            else:
                g.evaluate("()=>{__r.ini=null;__j.comeca()}");r=g.evaluate(f"({CB})(200,null,true)");print(r,g.evaluate("(()=>{const J=__j.J;return {fase:__j.F.n,seg:Math.round(J.tempo),fim:J.L.fim,letras:J.L.pegas.join(''),ini:__r.ini,durante:__r.durante,semPalavra:__r.podeSem}})()"))
            if k==0:foto(pg+'2')
        # força completar a palavra
        g.evaluate("()=>{const J=__j.J;__j.comeca();J.L.li=5;J.L.pegas=[1,1,1,1,1,0];const o={tp:'letra5',i:5,x:J.x,y:(J.y||0)+1.2,z:J.z-4};J.L.ped=o;J.pod.push(o)}")
        print(g.evaluate("()=>{const J=__j.J;let t=0,on=0;for(let i=0;i<60*20&&!J.L.fim&&!J.morto;i++){J.inv=9;__j.passo(1/60);if(!J.L.fim){__j.gera();__j.faxina()}if(J.turbo>0)on++;t++;__conf()}return ['cheia',J.L.cheia,'poder s',on/60,'fim',J.L.fim,'letras no poder',__r.durante]}"))
        foto(pg+'3');print(g.evaluate("[window.__m,__j.tel,document.querySelector('#fim').innerText,JSON.stringify(localStorage)]"));g.wait_for_timeout(600)
        g.get_by_text('Próxima fase').click();print('agora fase',g.evaluate("[__j.F.n,__j.tel,__j.J.v0||__j.J.v]"));foto(pg+'4')
        g.evaluate("()=>{const o=__j.J;__j.J.z-=0}");print('erros',E);g.close()
m=Image.new('RGB',(390*8,800))
for i,f in enumerate(ims):m.paste(Image.open(f).convert('RGB'),(i*390,0))
m.resize((2340,600)).save('m.png')
