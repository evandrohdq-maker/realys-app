"""Encaixa as cascas do Meshy nas casas e no castelo de dentro. python3 encaixa_cidade.py estilo pasta/prefixo_ medidas.json[,mais.json] '{"casap":{"soleira":.05}}' alturaPortao
Gera mod/b_c_<estilo>castelo|portao|casap|casam|casag e escreve o bloco em src/encaixe9.json (porta, degrau, altura e rampa do castelo)."""
import sys,json,math,subprocess,os,struct,numpy as np
from concurrent.futures import ThreadPoolExecutor
A=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));est,pre=sys.argv[1:3];M={}
for f in sys.argv[3].split(','):M.update(json.load(open(f)))
nome=os.path.basename(pre);X=json.loads(sys.argv[4]) if len(sys.argv)>4 else {};hp=float(sys.argv[5]) if len(sys.argv)>5 else 20
W=[(8.4,6.4),(10.4,7.4),(15.2,6.2)];F=[2.2,3.15,.6];OX=[.1,-.4,0];BASE=[12,15.24,16.38];K=1.2;casas=[None];tar=[];alts={}
for i,n in enumerate(['casap','casam','casag']):
    m={**M[nome+n],**X.get(n,{})};w=W[i][0]*K+.7;dp=W[i][1]*K+.5;hx=w/(2*m['hw']);h=m.get('h') or max(BASE[i],round(math.sqrt(hx*BASE[i]),1));fr=max(m['frente'],m['porta']) if m['porta']-m['frente']<.05 else m['frente']
    hz=min(dp/(fr-m['tras']),h*1.5,hx*1.35);hz=max(hz,h*.8);oz=F[i]*K+.1-m['porta']*hz;ox=OX[i]*K-m['cx']*hx
    casas.append({'du':round(OX[i]+m.get('px',0)*hx/K,2),'y':round(max(.15,m['soleira']*h/K),2),'deg':round(max(.8,min(4.4,(m['fim']-m['porta'])*hz/K)),2)});alts[n]=h
    tar.append(['predio9.py',est+n,pre+n+'.glb',str([4500,5000,7000][i]),str([1024,1024,1280][i]),f'{hx/h:.4f},{hz/h:.4f},{ox/h:.4f},{oz/h:.4f}'])
m={**M[nome+'castelo'],**X.get('castelo',{})};hx=25/(2*m['hw']);h=m.get('h') or min(42,max(32,4.66/max(m['soleira'],.05)));dy=4.66-m['soleira']*h;hz=min(10.3/(m['porta']-m['tras']),7.8/(m['fim']-m['porta']));oz=1.3-m['porta']*hz;alts['castelo']=round(h,1)
tar.append(['predio9.py',est+'castelo',pre+'castelo.glb','14000','2048',f'{hx/h:.4f},{hz/h:.4f},{-m["cx"]*hx/h:.4f},{oz/h:.4f},{dy/h:.4f}'])
tar.append(['predio9.py',est+'portao',pre+'portao.glb','6000','1024']);alts['portao']=hp
print(casas,alts,'castelo hx hz dy',round(hx,1),round(hz,1),round(dy,2))
def faz(t):r=subprocess.run(['python3']+t,cwd=A,capture_output=True,text=True);return (r.stdout+r.stderr[-300:]).strip()
with ThreadPoolExecutor(2) as p:
    for r in p.map(faz,tar):print(r)
b=open(f'{A}/mod/b_c_{est}castelo.bin','rb').read();L=struct.unpack('<I',b[:4])[0];q=json.loads(b[4:4+L]);o=4+L;P=np.frombuffer(b,'<i2',q['nv']*3,o).reshape(-1,3)/20000*alts['castelo']
for k in(q['nv']*6,q['nv']*3,q['nv']*4):o+=k+(-k%4)
o+=q['nv']*4;T=np.frombuffer(b,'<u2',q['nt']*3,o).reshape(-1,3).astype(int);V=P[T];r=np.random.default_rng(1).random((len(T),80,2));f=r.sum(2)>1;r[f]=1-r[f];Q=(V[:,None,0]+r[...,:1]*(V[:,None,1]-V[:,None,0])+r[...,1:]*(V[:,None,2]-V[:,None,0])).reshape(-1,3)
fim=1.3+(m['fim']-m['porta'])*hz;perf=[[round(fim,2),0]];z=math.floor(fim*2)/2;ant=0
while z>=1.4:
    k=Q[(np.abs(Q[:,2]-z)<.22)&(np.abs(Q[:,0])<1)&(Q[:,1]<5.4)&(Q[:,1]>-.2)];y=float(np.percentile(k[:,1],95)) if len(k)>5 else ant;teto=max(0,(fim-z)/(fim-1.2)*4.66+1.2);y=max(ant,min(y,teto,4.66));perf.append([z,round(y,2)]);ant=y;z-=.5
perf.append([1.1,4.66]);print('rampa',perf)
arq=A+'/src/encaixe9.json';J=json.load(open(arq)) if os.path.exists(arq) else {};J[est]={'casas':casas,'alts':alts,'rampa':perf};json.dump(J,open(arq,'w'),separators=(',',':'))
