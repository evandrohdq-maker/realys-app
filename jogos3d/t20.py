import subprocess,time,urllib.request,json,sys
from t3 import *
P=subprocess.Popen(['node','--disable-warning=ExperimentalWarning','/home/claude/tools/srv2.mjs'],stdout=subprocess.DEVNULL,stderr=open('/tmp/srv2.err','w'));time.sleep(4)
def X(c):return json.loads(urllib.request.urlopen('http://127.0.0.1:4557',c.encode()).read())
class Tela:
    def __init__(s,b,i,w,h,pg='ascensao'):
        s.g=g=b.new_page(viewport={'width':w,'height':h});s.E=[];g.on('pageerror',lambda e:s.E.append(str(e)[:500]));g.on('console',lambda m:m.type=='error' and s.E.append(m.text[:400]));g.add_init_script("window.SEMVIGIA=1;window.TESTE=1;window.JOGO='ascensao';window.requestAnimationFrame=f=>1;window.ReactNativeWebView={postMessage:m=>{(window.__m=window.__m||[]).push(m)}}")
        g.goto(f'http://127.0.0.1:{srv.server_port}/{pg}.html');g.wait_for_function("window.__m&&__m.includes('rzjogo:bilhete')",timeout=90000,polling=300);s.liga(i)
    def liga(s,i):s.i=i;s.g.evaluate("k=>rzBilhete('http://127.0.0.1:4555',k)",X(f'X.g.bilhete(X.U[{i}])'));s.g.wait_for_timeout(1200)
    def monta(s):
        for _ in range(120):
            s.g.wait_for_timeout(250)
            if s.g.evaluate("!__j.montando&&document.getElementById('carga').hidden"):return
        print('NAO MONTOU',s.g.evaluate("[__j.G.tela,__j.montando,document.getElementById('carga').hidden]"),s.E)
    def q(s,n=12,d=1/30):s.g.evaluate(f"()=>{{for(let i=0;i<{n};i++)__j.ciclo({d},i<{n-1})}}")
    def foto(s,o,n=12):s.q(n);s.g.screenshot(path=o)
