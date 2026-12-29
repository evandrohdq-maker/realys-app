# Orc herói mais bruto (29/12/2026): entorta o corpo pronto (mod/g_orc.bin), troca as presas e mede as cicatrizes.
# Uso: python3 gente/orc_bruto.py corpo_antigo.bin  (o que homens.py gera). Grava mod/g_orc.bin, g_orc.json e src/marcas-orc.json.
import sys,struct,json,os,numpy as np
A=np.array;R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');GR=['rosto','pele','couro','metal','ouro','pano','cabelo','olho'];OS=6
OM0,QU0=.2619,.1;DOM,DQ=.026,.012
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
b=open(sys.argv[1],'rb').read();o=0;G={}
for g in GR:
    n,t=struct.unpack_from('<II',b,o);o+=8
    if not n: G[g]=None;continue
    P=np.frombuffer(b,'<i2',n*3,o).reshape(-1,3)/12000;o+=n*6+(n%2)*2;I=np.frombuffer(b,'<u2',t,o);o+=t*2+(t%2)*2;N=np.frombuffer(b,'i1',n*3,o).reshape(-1,3)/127;o+=n*3;C=np.frombuffer(b,'u1',n*3,o).reshape(-1,3);o+=n*3;si=np.frombuffer(b,'u1',n*4,o).reshape(-1,4);o+=n*4;sw=np.frombuffer(b,'u1',n*4,o).reshape(-1,4);o+=n*4;o+=(4-o%4)%4;uv=None
    if g in('rosto','cabelo'): uv=np.frombuffer(b,'<u2',n*2,o).reshape(-1,2);o+=n*4
    G[g]=dict(P=P,I=I,N=N,C=C,si=si,sw=sw,uv=uv)
ol=G['olho'];EY=float(ol['P'][ol['P'][:,1]>1.72][:,1].mean());print('olho',EY,{g:(len(q['P']),q['P'].min(0).round(2).tolist(),q['P'].max(0).round(2).tolist()) for g,q in G.items() if q})
def f(p):
    x,y,z=p.T;s=np.sign(x);ax=np.abs(x);y0,z0=y,z
    # tronco: peito fundo, ombros largos
    pe=np.exp(-((y-1.45)/.13)**2)*(1-ss(OM0-.03,OM0+.05,ax));z=-.01+(z+.01)*(1+.13*pe);ax=ax*(1+.05*pe)
    sob=ss(1.1,1.38,y0);ax=ax+DOM*ss(.05,OM0-.03,np.abs(x))*sob
    # trapézio e pescoço de touro
    y=y+.034*np.exp(-((np.abs(x)-.115)/.055)**2)*np.exp(-((y0-1.585)/.05)**2)
    r=np.hypot(x,z0-.006);k=1+.24*ss(1.5,1.58,y0)*(1-ss(1.665,1.715,y0))*(1-ss(.1,.17,r));ax=ax*k;z=.006+(z-.006)*k
    # braços: bíceps e antebraço
    L=.4675;t=(np.abs(x)-OM0)/L;ra=np.interp(t,[-.25,0,.2,.33,.47,.62,.82,1.,1.1,1.6],[1,1.1,1.24,1.26,1.15,1.24,1.15,1.1,1.14,1.14]);w=ss(OM0-.07,OM0+.03,np.abs(x))*ss(1.2,1.34,y0);ra=1+(ra-1)*w;cz=np.interp(t,[0,.47,1],[-.007,-.008,-.029]);y=1.536+(y-1.536)*ra;z=cz+(z-cz)*ra;m=ss(1.02,1.1,t)*w;ax=ax+m*(np.abs(x)-OM0-L)*.12
    # rosto: queixo quadrado para a frente, testa pesada, nariz largo
    fr=1-ss(-.06,.03,z0);q=(1-ss(EY-.062,EY-.022,y0))*ss(EY-.16,EY-.11,y0)*(1-ss(.1,.14,np.abs(x)))*(1-ss(.03,.08,z0));ax=ax*(1+.2*q);z=z-.013*q*fr;y=y-.007*q
    z=z-.0105*np.exp(-((y0-EY-.026)/.0135)**2)*np.exp(-(np.abs(x)/.062)**4)*fr;y=y-.003*np.exp(-((y0-EY-.026)/.014)**2)*np.exp(-(np.abs(x)/.04)**2)*fr
    nz=np.exp(-((y0-EY+.033)/.013)**2)*(1-ss(.018,.034,np.abs(x)))*fr*(z0<-.1);ax=ax*(1+.32*nz)
    ax=ax+.007*np.exp(-((y0-EY+.022)/.014)**2)*np.exp(-((np.abs(x)-.055)/.018)**2)*fr # maçã do rosto
    # pernas grossas
    pw=1-ss(1.0,1.14,y0);cx=np.interp(y0,[.12,.577,1.1],[.0585,.071,QU0]);cy=np.interp(y0,[0,.12,.35,.577,.85,1.1],[1.06,1.08,1.15,1.09,1.14,1.05]);b_=ss(0,.035,np.abs(x))*pw*(np.abs(x)<.32);cc=np.interp(y0,[.12,.577,1.1],[.039,.008,-.009]);ax=ax+((np.abs(x)-cx)*(cy-1)+DQ)*b_;z=z+(z0-cc)*(cy-1)*b_
    return np.stack([s*ax,y,z],-1)
def fn(P,N):
    e=1e-3;J=np.stack([(f(P+A(d)*e)-f(P-A(d)*e))/(2*e) for d in((1,0,0),(0,1,0),(0,0,1))],-1);c=np.stack([np.cross(J[:,1],J[:,2]),np.cross(J[:,2],J[:,0]),np.cross(J[:,0],J[:,1])],1);n=np.einsum('nij,nj->ni',c,N);bad=~np.isfinite(n).all(1);n[bad]=N[bad];return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
for g,q in G.items():
    if q: q['N']=fn(q['P'],q['N']);q['P']=f(q['P'])
# presas: tira as antigas (claras, abaixo dos olhos) e põe duas grossas que sobem do queixo e duas pequenas de cima
pr=ol['P'][:,1]<EY-.03;print('presas antigas',pr.sum());vivo=~pr;mapa=np.cumsum(vivo)-1;T=ol['I'].reshape(-1,3);T=T[vivo[T].all(1)];ol['I']=mapa[T].reshape(-1)
for k in('P','N','C','si','sw'): ol[k]=ol[k][vivo]
def tubo(Q,rr,k=9):
    Q=A(Q,float);T_=np.gradient(Q,axis=0);T_/=np.linalg.norm(T_,axis=1,keepdims=True);v=[];n=[]
    for i in range(len(Q)):
        a=np.cross(T_[i],A([0,0,1.]));a/=np.linalg.norm(a);c=np.cross(T_[i],a)
        for j in range(k): h=j/k*2*np.pi;d=np.cos(h)*a+np.sin(h)*c;v.append(Q[i]+d*rr[i]);n.append(d)
    t=[]
    for i in range(len(Q)-1):
        for j in range(k): a,b_=i*k+j,i*k+(j+1)%k;t+=[a,b_,a+k,b_,b_+k,a+k]
    v,n,t=A(v),A(n),A(t).reshape(-1,3);u=v[t];c=np.cross(u[:,1]-u[:,0],u[:,2]-u[:,0]);
    if (c*n[t[:,0]]).sum()<0: t=t[:,::-1]
    return v,n,t.reshape(-1)
ro=G['rosto']['P'];pl=G['pele']['P']
def frente(x,y):
    d=np.hypot(ro[:,0]-x,ro[:,1]-y);i=np.where(d<.007)[0];i=i if len(i) else np.argsort(d)[:6];return ro[i,2].min()
def curva(P,m):
    P=A(P,float);t=np.linspace(0,len(P)-1,m);o=[]
    for u in t:
        i=min(int(u),len(P)-2);h=u-i;p=[P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]];o.append(.5*(2*p[1]+(p[2]-p[0])*h+(2*p[0]-5*p[1]+4*p[2]-p[3])*h*h+(3*p[1]-p[0]-3*p[2]+p[3])*h**3))
    return A(o)
for l in(-1,1):
    x=l*.031;y=EY-.082;z=frente(x,y)
    for pts,r0,m in(([(x,y-.008,z+.008),(x*1.12,y+.008,z-.007),(x*1.3,y+.026,z-.0085),(x*1.34,y+.046,z+.001)],.0088,10),([(l*.0135,y+.001,frente(l*.0135,y)+.004),(l*.0145,y+.011,frente(l*.0135,y)-.003),(l*.0155,y+.019,frente(l*.0135,y)-.001)],.0044,6)):
        Q=curva(pts,m);u=np.linspace(0,1,m);v,n,t=tubo(Q,r0*(1-u**2.2)+.0005);c=np.repeat(A([[150,120,78]])+(A([[238,226,196]])-A([[150,120,78]]))*np.clip(u*1.7,0,1)[:,None],9,0);k0=len(ol['P']);ol['P']=np.concatenate([ol['P'],v]);ol['N']=np.concatenate([ol['N'],n]);ol['C']=np.concatenate([ol['C'],c.astype('u1')]);ol['I']=np.concatenate([ol['I'],t+k0]);a=np.zeros((len(v),4),'u1');a[:,0]=5;ol['si']=np.concatenate([ol['si'],a]);a=np.zeros((len(v),4),'u1');a[:,0]=255;ol['sw']=np.concatenate([ol['sw'],a])
out=b''
for g in GR:
    q=G[g]
    if not q: out+=struct.pack('<II',0,0);continue
    n,t=len(q['P']),len(q['I']);out+=struct.pack('<II',n,t)+(q['P']*12000).round().astype('<i2').tobytes()+(b'\0\0' if n%2 else b'')+q['I'].astype('<u2').tobytes()+(b'\0\0' if t%2 else b'')+(q['N']*127).round().astype('i1').tobytes()+q['C'].astype('u1').tobytes()+q['si'].astype('u1').tobytes()+q['sw'].astype('u1').tobytes();out+=b'\0'*((4-len(out)%4)%4)
    if q['uv'] is not None: out+=q['uv'].astype('<u2').tobytes()
open(R+'/mod/g_orc.bin','wb').write(out);json.dump({'om':round(OM0+DOM,4),'qu':round(QU0+DQ,4)},open(R+'/mod/g_orc.json','w'))
# cicatrizes e pintura de guerra, coladas na pele: [x,y,z,largura] em sequência
tudo=np.concatenate([ro,pl]);nor=np.concatenate([G['rosto']['N'],G['pele']['N']])
def cola(x,y,lado=-1): # ponto da pele em (x, y), do lado da frente (-1) ou de trás (1): média dos vizinhos mais próximos virados para lá
    ok=nor[:,2]*lado>.12;d=np.hypot(tudo[:,0]-x,tudo[:,1]-y)+(~ok)*9;i=np.argsort(d)[:24];z=tudo[i,2]*lado;i=i[z>z.max()-.03][:5];w=1/(d[i]+.0006)**2;return float((tudo[i,2]*w).sum()/w.sum())
def risco(pts,l,tipo,m=5,lado=-1):
    m=m+3
    Q=curva([(x,y,0) for x,y in pts],m);Q[:,2]=[cola(a,b_,lado) for a,b_,_ in Q];u=np.linspace(0,1,m);w=l*1.12*(.4+.6*np.sin(np.pi*np.clip(u,.08,.92)));return [[*map(lambda v:round(float(v),4),(*Q[i],w[i],*Q[i+1],w[i+1])),tipo] for i in range(m-1)]
e=EY;X=OM0+DOM
RO=[*risco([(-.052,e+.062),(-.045,e+.028),(-.037,e-.014),(-.024,e-.05)],.0034,0,6),*risco([(-.02,e-.014),(.004,e-.021),(.024,e-.017)],.0026,0,4),*risco([(.03,e-.058),(.037,e-.08),(.034,e-.104)],.003,0,4),*risco([(.024,e-.026),(.05,e-.018),(.074,e-.004)],.0062,1,4),*risco([(.026,e-.043),(.053,e-.036),(.078,e-.022)],.0056,1,4),*risco([(.0,e+.04),(.002,e+.062),(0,e+.085)],.006,1,3)]
PE=[r for d in(0,.026,.052) for r in risco([(-.045-d*.5,1.565-d*.35),(-.09-d*.4,1.53-d*.6),(-.125-d*.2,1.485-d*.55)],.0046,0,5)]+[*risco([(-X-.05,1.56),(-X-.09,1.535),(-X-.14,1.55)],.005,0,4),*risco([(X+.04,1.53),(X+.09,1.56),(X+.15,1.545)],.0055,0,4),*risco([(X+.07,1.51),(X+.11,1.53)],.004,0,3)]
json.dump({'rosto':RO,'pele':PE,'om':round(X,4)},open(R+'/src/marcas-orc.json','w'),separators=(',',':'));print(len(RO),len(PE),len(out)//1024,'KB')
