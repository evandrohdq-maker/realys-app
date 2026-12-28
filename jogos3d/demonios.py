# Família do Azrakar: esculpe os demônios menores e grava jogos3d/mod/demo_*.bin (mesmo formato do azmarot.bin).
# Todos são feitos no tamanho do Azrakar (uns 4,7 de altura) e diminuídos no jogo (azmarot.js, FAMILIA).
import numpy as np, struct, sys
from skimage.measure import marching_cubes
from scipy.spatial import cKDTree
V=lambda *a:np.array(a,float)
OSSOS=['quadril','cintura','peito','cabeca','bracoE','antebracoE','maoE','coxaE','canelaE','peE','bracoD','antebracoD','maoD','coxaD','canelaD','peD']
PR=[] # (osso, tipo, dados, k)
def cap(o,a,b,r1,r2): PR.append((o,'c',(V(*a),V(*b),r1,r2)))
def eli(o,c,r,rot=0): PR.append((o,'e',(V(*c),V(*r),rot)))
def par(f):
    n=len(PR);f()
    for o,t,d in PR[n:]:
        m=V(-1,1,1);q=o[:-1]+'E' if o.endswith('D') else o
        PR.append((q,t,(d[0]*m,d[1]*m,d[2],d[3]) if t=='c' else (d[0]*m,d[1],-d[2])))
def dist(P,t,d):
    if t=='c':
        a,b,r1,r2=d;ab=b-a;h=np.clip(((P-a)@ab)/(ab@ab),0,1);return np.linalg.norm(P-a-h[:,None]*ab,axis=1)-(r1+(r2-r1)*h)
    c,r,ro=d;q=P-c
    if ro: co,s=np.cos(ro),np.sin(ro);q=np.stack([q[:,0]*co-q[:,1]*s,q[:,0]*s+q[:,1]*co,q[:,2]],1)
    k0=np.linalg.norm(q/r,axis=1);k1=np.linalg.norm(q/(r*r),axis=1);return k0*(k0-1)/np.maximum(k1,1e-9)
# rachaduras: pontos iguais aos do jogo (azmarot.js), bloco de 4x4x4 pedras que se repete
CEL=.36;N=4
def pontos():
    s=7;l=[]
    for i in range(N**3*3): s=(s*16807)%2147483647;l.append(s/2147483647)
    return np.array(l).reshape(N**3,3)
PT=pontos();TODOS=[]
for z in range(-1,N+1):
    for y in range(-1,N+1):
        for x in range(-1,N+1):
            i=(z%N)*N*N+(y%N)*N+(x%N);TODOS.append(V(x,y,z)+.12+.76*PT[i])
KD=cKDTree(np.array(TODOS))
def racha(P):
    q=(P/CEL)%N;d,_=KD.query(q,k=2);return d[:,1]-d[:,0]
def smin(D,k):
    m=D.min(0);return m-k*np.log(np.exp(-(D-m)/k).sum(0))
def corpo(P,rel=True):
    D=np.stack([dist(P,t,d) for _,t,d in PR]);f=smin(D,.035)
    if rel: r=racha(P);f=f-.03*np.clip(r/.35,0,1)+.03
    return f,D
def malha(f,lo,hi,h):
    ax=[np.arange(a,b+h,h) for a,b in zip(lo,hi)];sh=tuple(len(a) for a in ax);G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3);F=np.concatenate([f(G[i:i+150000]) for i in range(0,len(G),150000)]).reshape(sh)
    v,t,_,_=marching_cubes(F,0,spacing=(h,)*3);v+=np.array(lo)
    # normais pela conta exata
    e=h*.5;n=np.stack([f(v+np.eye(3)[i]*e)-f(v-np.eye(3)[i]*e) for i in range(3)],1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    c=v[t];fn=np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0]);w=(fn*n[t[:,0]]).sum(1)<0;t[w]=t[w][:,::-1];return v,n,t
def quente(P,ls): 
    h=np.zeros(len(P))
    for c,r,f in ls: h=np.maximum(h,f*np.exp(-(((P-V(*c))/r)**2).sum(1)))
    return h
def cabeca(P):
    x=np.abs(P[:,0]);Q=np.stack([x,P[:,1],P[:,2]],1);d=lambda t,*a:dist(Q,t,a if t=='c' else (*a,)+((0,) if len(a)<3 else ()))
    L=[d('e',V(0,4.24,.24),V(.24,.25,.27)),d('c',V(0,4.12,.42),V(0,3.83,.52),.13,.035),d('c',V(.13,4.17,.38),V(.05,3.92,.47),.085,.04),d('c',V(.02,4.29,.52),V(.27,4.4,.36),.055,.05),d('c',V(0,4.36,.5),V(0,4.52,.2),.06,.05),d('c',V(.2,4.4,.3),V(.34,4.44,.1),.1,.09),d('c',V(0,4.24,.5),V(0,4.08,.56),.045,.02)]
    f=smin(np.stack(L),.022);ol=dist(Q,'e',(V(.105,4.215,.5),V(.075,.034,.09),-.42));bo=np.minimum(dist(Q,'e',(V(.035,3.985,.55),V(.016,.06,.07),0)),dist(Q,'e',(V(.085,4.0,.5),V(.014,.05,.07),0)));na=dist(Q,'e',(V(.025,4.1,.575),V(.014,.03,.05),.3))
    return np.maximum(np.maximum(f,-ol),np.maximum(-bo,-na))-.0
def corno(o,pts,r,lados=8,seg=7,anel=0,mat=2):
    pts=np.array(pts,float);T_=np.linspace(0,1,seg+1);k=len(pts)-1
    def cv(u): # Catmull-Rom
        i=min(int(u*k),k-1);f=u*k-i;p=[pts[max(0,i-1)],pts[i],pts[i+1],pts[min(k,i+2)]];return .5*((2*p[1])+(-p[0]+p[2])*f+(2*p[0]-5*p[1]+4*p[2]-p[3])*f*f+(-p[0]+3*p[1]-3*p[2]+p[3])*f**3)
    C=np.array([cv(u) for u in T_]);vs=[];hs=[];up=None
    for i,u in enumerate(T_):
        tg=C[min(i+1,seg)]-C[max(i-1,0)];tg/=np.linalg.norm(tg)
        if up is None: up=np.cross(tg,V(.3,.2,1));
        up=up-tg*(up@tg);up/=np.linalg.norm(up);sd=np.cross(tg,up);ra=r*(1-u)**.8*(1+anel*(.1 if i%2 else -.06))+.004
        for j in range(lados): a=j/lados*2*np.pi;vs.append(C[i]+(np.cos(a)*up+np.sin(a)*sd*.8)*ra);hs.append(max(0,.75-u*2.4))
    vs=np.array(vs);t=[]
    for i in range(seg):
        for j in range(lados): a=i*lados+j;b=i*lados+(j+1)%lados;t+=[[a,b,a+lados],[b,b+lados,a+lados]]
    t=np.array(t);fv=vs[t].reshape(-1,3);fn=np.cross(fv[1::3]-fv[0::3],fv[2::3]-fv[0::3]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-9;cn=np.repeat(C,lados,0)[t[:,0]]
    if ((fn*(vs[t[:,0]]-cn)).sum(1)>0).mean()<.5: t=t[:,::-1];fn=-fn
    nn=np.zeros_like(vs)
    for q in range(3): np.add.at(nn,t[:,q],fn)
    nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9;b=OSSOS.index(o);junta(vs,nn,t,np.tile([b,0,0,0],(len(vs),1)),np.tile([1.,0,0,0],(len(vs),1)),mat,np.array(hs))

H0=V(0,3.95,.14);W0=V(1.76,1.92,.16);F0=V(.88,.34,-.08)
def espelha(o): return o[:-1]+'E' if o.endswith('D') else o
def dois(o,pts,*a,**k): corno(o,pts,*a,**k);corno(espelha(o),[(-p[0],p[1],p[2]) for p in pts],*a,**k)
def junta(v,n,t,b,w,m,h):
    global off;TV.append(v);TN.append(n);TT.append(t+off);TB.append(b);TW.append(w);TM.append(np.full(len(v),m) if np.isscalar(m) else m);TH.append(h);off+=len(v)
def rig(o,v,n,t,m,h): b=OSSOS.index(o);junta(v,n,t,np.tile([b,0,0,0],(len(v),1)),np.tile([1.,0,0,0],(len(v),1)),m,h)
def placa(o,pol,esp,f,m=2,h=0.,fio=0): # chapa recortada: pol = pontos 2D; f leva (x, y, z) para o lugar
    from scipy.spatial import Delaunay
    P=np.array(pol,float);n=len(P);c=P.mean(0);v=[];t=[]
    for z,e in ((esp,.0),(-esp,.0)): v+=[(x,y,z*.25) for x,y in P]+[(c[0],c[1],z)]
    for q in range(n): r=(q+1)%n;t+=[[q,r,n],[n+1+r,n+1+q,2*n+1],[q,n+1+q,r],[r,n+1+q,n+1+r]]
    v=np.array([f(*q) for q in v]);t=np.array(t);fv=v[t].reshape(-1,3);tt=np.arange(len(fv)).reshape(-1,3);fn=np.cross(fv[1::3]-fv[0::3],fv[2::3]-fv[0::3]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-9
    rig(o,fv,np.repeat(fn,3,0),tt,m,np.full(len(fv),h) if not fio else np.where(np.abs(np.array(pol)[(t.reshape(-1))%(n+1)%n][:,0])>.7,fio,h))
def faz(nome,hip,cin,pei,cb,om,cot,pul,cox,joe,torn,tt=1.,tz=1.,ta=1.,tl=1.,th=1.,tm=1.,tf=1.,vox=.062,manto=0,juba=1.,extra=None,quentes=1.):
    global TV,TN,TT,TB,TW,TM,TH,off;TV,TN,TT,TB,TW,TM,TH=[],[],[],[],[],[],[];off=0;PR.clear()
    J={'quadril':V(*hip),'cintura':V(*cin),'peito':V(*pei),'cabeca':V(*cb),'bracoD':V(*om),'antebracoD':V(*cot),'maoD':V(*pul),'coxaD':V(*cox),'canelaD':V(*joe),'peD':V(*torn)}
    for k in list(J):
        if k.endswith('D'): J[espelha(k)]=J[k]*V(-1,1,1)
    ys=lambda y:np.interp(y,[2.15,3.0,3.95],[hip[1],pei[1],cb[1]]);sy=(cb[1]-hip[1])/1.8;zs=lambda y:np.interp(y,[2.15,3.0,3.95],[hip[2],pei[2],cb[2]-.14])
    def T(c): return (c[0]*tt,ys(c[1]),c[2]*tz+zs(c[1]))
    def tor(o,c,r,rot=0): eli(o,T(c),(r[0]*tt,r[1]*sy,r[2]*tz),rot)
    tor('peito',(0,3.38,-.04),(.8,.52,.46));tor('cintura',(0,2.72,0),(.44,.46,.32));tor('quadril',(0,2.17,-.02),(.54,.32,.38));cap('peito',T((0,3.7,-.02)),T((0,4.0,.12)),.34*tt,.24*th**.5)
    H=J['cabeca'];TH_=lambda p:tuple((V(*p)-H0)*th+H);W=J['maoD'];TWp=lambda p:tuple((V(*p)-W0)*tm+W);F=J['peD'];TF=lambda p:tuple((V(*p)-F0)*tf+F);S_,E_,K_,C_=J['bracoD'],J['antebracoD'],J['canelaD'],J['coxaD']
    ang=lambda a,b:-np.arctan2(b[0]-a[0],a[1]-b[1])
    def lado():
        tor('peito',(.38,3.5,.3),(.42,.29,.27),.12);tor('peito',(.6,3.1,-.08),(.3,.6,.36),-.22);cap('peito',T((.18,3.95,-.02)),tuple(S_+V(-.13,.13,-.04)),.24*tt,.27*ta)
        for i,y in enumerate((3.05,2.83,2.6)): tor('cintura' if i else 'peito',(.155,y,.29-i*.012),(.155,.115,.13))
        tor('cintura',(.4,2.72,.08),(.14,.34,.2),-.15);tor('peito',(.42,3.45,-.36),(.4,.4,.2))
        eli('bracoD',tuple(S_+V(.06,0,0)),(.42*ta,.42*ta,.4*ta));cap('bracoD',tuple(S_),tuple(E_),.31*ta,.23*ta);g=ang(S_,E_);m=(S_+E_)/2;L=np.linalg.norm(S_-E_)
        eli('bracoD',tuple(m+V(.02,0,.14*ta)),(.23*ta,.34*L,.22*ta),g);eli('bracoD',tuple(m+V(.03,-.04,-.18*ta)),(.22*ta,.36*L,.22*ta),g)
        cap('antebracoD',tuple(E_),tuple(W+(E_-W)*.1),.25*ta,.18*ta);L=np.linalg.norm(W-E_);eli('antebracoD',tuple(E_*.68+W*.32),(.3*ta,.42*L,.29*ta),ang(E_,W))
        eli('maoD',TWp((1.79,1.74,.2)),(.17*tm,.24*tm,.24*tm))
        for i,(dz,l) in enumerate(((-.03,.3),(.1,.36),(.23,.36),(.35,.3))):
            a=V(1.84,1.62,.06+dz*1.05);b=a+V(.1,-l*.62,.05);c=b+V(-.05,-l*.6,.1);cap('maoD',TWp(a),TWp(b),.085*tm,.075*tm);cap('maoD',TWp(b),TWp(c),.075*tm,.055*tm)
        a=V(1.66,1.72,.36);b=a+V(-.08,-.17,.15);cap('maoD',TWp(a),TWp(b),.09*tm,.07*tm);cap('maoD',TWp(b),TWp(b+V(-.01,-.18,.08)),.07*tm,.05*tm)
        if manto: return
        cap('coxaD',tuple(C_),tuple(K_),.4*tl,.27*tl);g=ang(C_,K_);L=np.linalg.norm(C_-K_);m=C_*.6+K_*.4;eli('coxaD',tuple(m+V(.03,0,.17*tl)),(.27*tl,.5*L,.25*tl),g);eli('coxaD',tuple(m+V(-.03,0,-.18*tl)),(.27*tl,.48*L,.24*tl),g)
        eli('canelaD',tuple(K_+V(0,0,.04)),(.22*tl,.24*tl,.2*tl));cap('canelaD',tuple(K_),tuple(F),.25*tl,.17*tl);L=np.linalg.norm(K_-F);eli('canelaD',tuple(K_*.62+F*.38+V(0,0,-.12*tl)),(.24*tl,.4*L,.24*tl),ang(K_,F))
        eli('peD',TF((.89,.24,0)),(.24*tf,.24*tf,.32*tf))
        for dx in (-.16,0,.16): cap('peD',TF((.9+dx*.7,.16,.16)),TF((.92+dx*1.25,.1,.46)),.14*tf,.09*tf)
    par(lado)
    def saia(P): # manto comprido do necromante: cone com dobras fundas
        y=P[:,1];k=np.clip((hip[1]+.35-y)/(hip[1]+.35),0,1.05);a=np.arctan2(P[:,0],P[:,2]);r=(.42+.75*k**1.25)*tt*1.35*(1+.09*np.sin(a*9+np.sin(a*2)*1.5)*k);d=np.hypot(P[:,0],P[:,2]-hip[2]*(1-k))-r;return np.maximum(np.maximum(d*.75,y-hip[1]-.35),.03+.07*np.sin(a*13)*k-y)
    def corpo(P):
        D=np.stack([dist(P,t,d) for _,t,d in PR]);f=smin(D,.035);r=racha(P);f=f-.03*np.clip(r/.35,0,1)+.03
        return f,D
    lim=max(abs(W[0])+.45*tm+.2,F[0]+.6);v,n,t=malha(lambda P:corpo(P)[0],(-lim,-.02,-1.),(lim,cb[1]+.35,1.25),vox)
    _,D=corpo(v);B=np.zeros((len(v),16))
    for i,(o,_,_) in enumerate(PR): B[:,OSSOS.index(o)]=np.maximum(B[:,OSSOS.index(o)],np.exp(-(D[i]-D.min(0))/.055))
    ix=np.argsort(-B,1)[:,:4];w=np.take_along_axis(B,ix,1);w/=w.sum(1,keepdims=True)
    q=[(T((0,3.42,.45)),(.2,.36,.3),1.),(T((0,2.8,.36)),(.24,.5,.3),.85)]
    for l in (1,-1): q+=[((l*E_[0],E_[1],.05),(.3,.28,.4),.8),((l*W[0],W[1],W[2]),(.3,.25,.4),.75),((l*K_[0],K_[1],.2),(.32,.3,.4),.8),((l*F[0],F[1],.1),(.35,.35,.5),.7)]
    junta(v,n,t,ix,w,0,np.clip((.3+quente(v,q)*.8)*quentes,0,1))
    if manto:
        v,n,t=malha(saia,(-1.7,-.12,-1.6),(1.7,hip[1]+.4,1.6),vox*1.15);k=np.clip((hip[1]-v[:,1])/hip[1],0,1);x=v[:,0];d=1/(1+np.exp(-x*7));B=np.stack([np.full(len(v),0),np.full(len(v),OSSOS.index('coxaD')),np.full(len(v),OSSOS.index('coxaE')),np.zeros(len(v))],1);w=np.stack([1-k*.45,k*.45*d,k*.45*(1-d),np.zeros(len(v))],1);junta(v,n,t,B,w,4,np.clip(k*1.05-.05,0,1)**9)
    inv=lambda P:(P-H)/th+H0
    if manto<2:
        v,n,t=malha(lambda P:cabeca(inv(P))*th,tuple(H+(V(-.46,3.76,-.08)-H0)*th),tuple(H+(V(.46,4.62,.66)-H0)*th),.043*th);p=inv(v);x=np.abs(p[:,0]);h=quente(np.stack([x,p[:,1],p[:,2]],1),[((.105,4.2,.46),(.09,.05,.12),1.),((.05,3.98,.5),(.07,.09,.12),.9),((0,4.4,.45),(.035,.14,.2),.75)]);rig('cabeca',v,n,t,1,h)
    if extra: extra(dict(J=J,T=T,TH=TH_,TW=TWp,TF=TF,th=th,tm=tm,tf=tf,ta=ta))
    # garras das mãos e dos pés
    for i,(dz,l) in enumerate(((-.03,.3),(.1,.36),(.23,.36),(.35,.3))): a=V(1.84,1.62,.06+dz*1.05)+V(.05,-l*1.18,.14);dois('maoD',[TWp(a),TWp(a+V(0,-.2,.09)),TWp(a+V(-.1,-.36,.2))],.075*tm,5,4)
    a=V(1.57,1.39,.58);dois('maoD',[TWp(a),TWp(a+V(0,-.16,.08)),TWp(a+V(.06,-.28,.16))],.065*tm,5,3)
    if not manto:
        for dx in (-.16,0,.16): a=V(.92+dx*1.25,.1,.5);dois('peD',[TF(a),TF(a+V(dx*.2,.02,.14)),TF(a+V(dx*.4,-.06,.28))],.08*tf,5,3)
    if juba:
        for y,r,l in ((3.72,.13,.5),(3.42,.14,.55),(3.1,.12,.46),(2.8,.1,.36)): c=T((0,y,-.36));corno('peito' if y>3 else 'cintura',[c,(0,c[1]+.1*juba,c[2]-l*.6*juba),(0,c[1]+.34*juba,c[2]-l*juba)],r*juba,5,4)
    v=np.concatenate(TV);n=np.concatenate(TN);t=np.concatenate(TT);b=np.concatenate(TB);w=np.concatenate(TW);m=np.concatenate(TM);h=np.concatenate(TH);w8=np.round(w*255).astype(int);w8[:,0]+=255-w8.sum(1);assert len(v)<65536 and np.abs(v).max()<6
    with open(f'{sys.path[0]}/mod/demo_{nome}.bin','wb') as f:
        f.write(struct.pack('<II',len(v),len(t)*3));f.write(np.round(v/6*32767).astype('<i2').tobytes());f.write(t.astype('<u2').tobytes());f.write(np.round(n*127).astype('i1').tobytes());f.write(b.astype('u1').tobytes());f.write(w8.astype('u1').tobytes());f.write(m.astype('u1').tobytes());f.write(np.round(np.clip(h,0,1)*255).astype('u1').tobytes());z=f.tell()
    print(nome,len(t),'faces',z//1024,'KB',{k:[round(float(q),3) for q in J[k]] for k in ('quadril','cintura','peito','cabeca','bracoD','antebracoD','maoD','coxaD','canelaD','peD')})
def chifres(g,l): 
    for pts,r,la,se,an in l: dois('cabeca',[g['TH'](p) for p in pts],r*g['th'],la,se,an)
# ── Diabrete: pequeno, corcunda, cabeçudo e orelhudo ──
def x1(g):
    chifres(g,[([(.13,4.46,.3),(.26,4.62,.24),(.3,4.82,.12),(.22,4.98,.02)],.075,7,8,1),([(.22,4.22,.2),(.46,4.3,.06),(.72,4.44,-.06)],.095,5,4,0)])
    S=g['J']['bracoD'];dois('bracoD',[tuple(S+V(.08,.2,0)),tuple(S+V(.22,.4,-.05)),tuple(S+V(.26,.58,-.14))],.09,5,4);E=g['J']['antebracoD'];dois('antebracoD',[tuple(E+V(.04,0,-.12)),tuple(E+V(.1,.1,-.32)),tuple(E+V(.12,.26,-.46))],.07,5,3)
    q=g['J']['quadril'];corno('quadril',[(0,q[1],-.25),(.1,q[1]-.3,-.75),(.3,q[1]-.2,-1.2),(.45,q[1]+.25,-1.45)],.11,6,9);placa('quadril',[(0,.26),(.16,0),(0,-.1),(-.16,0)],.05,lambda x,y,z:(.45+x*.9,q[1]+.3+y,-1.47+z),2,.5)
faz('diabrete',(0,1.7,-.05),(0,2.0,0),(0,2.42,.12),(0,3.02,.5),(.74,2.86,.12),(1.14,2.12,-.12),(1.36,1.42,.25),(.34,1.66,-.05),(.64,1.02,.3),(.66,.36,-.16),tt=.66,tz=.8,ta=.62,tl=.62,th=1.75,tm=1.05,tf=.95,vox=.092,juba=.6,extra=x1,quentes=.95)
# ── Guerreiro Infernal: armadura de placas e machado de guerra ──
def machado(g):
    W=g['TW'];c=V(1.8,1.62,.3);eixo=lambda p:W(tuple(c+V(0,p[1]*.35,p[1]*.95)+V(p[0]*0+p[2],p[0]*.95,-p[0]*.35)))
    corno('maoD',[eixo((0,-1.0,0)),eixo((0,.2,0)),eixo((0,1.5,0)),eixo((0,2.0,0))],.075,6,6,0,3)
    for l in (1,-1): placa('maoD',[(l*.06,1.6),(l*.34,1.72),(l*.72,2.0),(l*.82,1.72),(l*.86,1.42),(l*.82,1.12),(l*.72,.84),(l*.34,1.12),(l*.06,1.24)][::l],.11,lambda x,y,z:eixo((x,y,z)),3,.0,.8)
def x2(g):
    chifres(g,[([(.18,4.4,.16),(.42,4.42,.12),(.62,4.62,.1),(.62,4.94,.14)],.13,8,10,1),([(0,4.44,.36),(0,4.66,.3),(0,4.84,.16)],.06,5,4,0)])
    S=g['J']['bracoD']
    for a,b,c,r in [((.1,.25,0),(.42,.5,-.02),(.6,.86,-.1),.17),((.3,.08,.08),(.68,.2,.08),(.95,.12,.12),.15),((.22,.14,-.22),(.5,.36,-.38),(.62,.6,-.54),.12)]: dois('bracoD',[tuple(S+V(*a)),tuple(S+V(*b)),tuple(S+V(*c))],r,6,4,0,3)
    # ombreiras, peitoral e braçadeiras em lâminas
    for k,(dx,dy,rr) in enumerate(((.02,.16,.52),(.2,-.02,.46),(.33,-.2,.38))):
        for l in (1,-1): placa('bracoD' if l>0 else 'bracoE',[(np.cos(a)*rr,np.sin(a)*rr*.85) for a in np.linspace(0,2*np.pi,9)[:-1]][::l],.16,lambda x,y,z,l=l,dx=dx,dy=dy:(l*(S[0]+dx+x*.45+z*.9),S[1]+dy+.06-x*.55+z*.8,S[2]+y),3,.0)
    for y,r in ((3.6,.3),(3.3,.34),(3.0,.26)):
        c=g['T']((0,y,.5));placa('peito',[(-r*1.5,.12),(0,.2),(r*1.5,.12),(r*1.2,-.13),(0,-.26),(-r*1.2,-.13)][::-1],.07,lambda x,yy,z,c=c:(x,c[1]+yy,c[2]+.03-abs(x)*.3+z),3,.25)
    E=g['J']['antebracoD'];W=g['J']['maoD'];K=g['J']['canelaD'];F=g['J']['peD']
    for o,a,b in (('antebracoD',E,W),('canelaD',K,F)):
        for l in (1,-1):
            m=a*.6+b*.4;d=(b-a)*.42;of=V(.2,.03,.05) if o[0]=='a' else V(0,.05,.27);sd=V(0,0,1) if o[0]=='a' else V(1,0,0)
            placa(o if l>0 else espelha(o),[(-.9,-.1),(-.5,-.24),(.6,-.18),(1,0),(.6,.18),(-.5,.24),(-.9,.1)][::l],.07,lambda x,y,z,l=l,m=m,d=d,of=of,sd=sd:tuple((m+d*x+of*(1+z*4)+sd*y)*V(l,1,1)),3,.0)
    q=g['J']['quadril']
    for a in (-1.15,-.55,0,.55,1.15): placa('quadril',[(-.2,.18),(.2,.18),(.17,-.35),(0,-.62),(-.17,-.35)][::-1],.05,lambda x,y,z,a=a:(np.sin(a)*(.55-y*.2+z)+np.cos(a)*x,q[1]+.12+y,np.cos(a)*(.44-y*.2+z)-np.sin(a)*x),3,.05)
    machado(g)
faz('guerreiro',(0,2.15,0),(0,2.5,0),(0,3.0,-.02),(0,3.92,.14),(.86,3.58,-.02),(1.3,2.72,-.1),(1.5,1.94,.2),(.38,2.08,0),(.64,1.18,.16),(.72,.34,-.08),tt=.84,tz=.86,ta=.8,tl=.86,th=1.12,tm=.95,tf=.95,vox=.086,juba=.7,extra=x2)
# ── Bruto do Abismo: braços de gorila, punhos de pedra e costas de espinhos ──
def x3(g):
    chifres(g,[([(.18,4.36,.2),(.52,4.22,.24),(.78,4.2,.5),(.8,4.36,.82)],.17,9,12,1),([(.1,4.46,.28),(.2,4.66,.2),(.24,4.82,.06)],.075,6,5,0)])
    S=g['J']['bracoD'];E=g['J']['antebracoD'];W=g['J']['maoD']
    for a,b,c,r in [((.1,.34,0),(.36,.72,-.06),(.44,1.12,-.2),.22),((.4,.16,.05),(.85,.36,0),(1.08,.68,-.1),.2),((.0,.36,-.3),(.12,.7,-.62),(.12,.98,-.94),.17),((.45,-.1,-.1),(.88,-.06,-.2),(1.1,.12,-.34),.15)]: dois('bracoD',[tuple(S+V(*a)),tuple(S+V(*b)),tuple(S+V(*c))],r,7,5)
    for k in range(4): p=E*(1-k*.24)+W*k*.24;dois('antebracoD',[tuple(p+V(.2,0,-.06)),tuple(p+V(.5,.12,-.16)),tuple(p+V(.62,.34,-.26))],.13-k*.012,6,4)
    for x,y,z,r,l in ((.34,3.6,-.4,.15,.62),(.42,3.25,-.42,.14,.58),(.36,2.9,-.36,.12,.46)): c=V(*g['T']((x,y,z)));dois('peito',[tuple(c),tuple(c+V(.1,.12,-l*.6)),tuple(c+V(.16,.4,-l))],r,6,4)
faz('bruto',(0,1.78,-.08),(0,2.1,-.02),(0,2.62,.06),(0,3.5,.56),(1.2,3.36,.1),(1.86,2.42,-.02),(2.08,1.5,.3),(.48,1.72,-.06),(.86,.98,.2),(.94,.34,-.06),tt=1.12,tz=1.12,ta=1.3,tl=1.04,th=1.0,tm=1.5,tf=1.15,vox=.092,juba=1.25,extra=x3,quentes=1.05)
# ── Necromante do Abismo: manto comprido, capuz, cajado com a alma presa ──
def x4(g):
    H=g['J']['cabeca']
    def capuz(P):
        q=(P-H)/g['th']+H0;Q=np.stack([np.abs(q[:,0]),q[:,1],q[:,2]],1);f=smin(np.stack([dist(Q,'e',(V(0,4.24,.16),V(.36,.42,.42),0)),dist(Q,'c',(V(0,4.5,.0),V(0,4.62,-.38),.17,.04)),dist(Q,'c',(V(.1,3.95,-.02),V(.5,3.62,-.1),.24,.24))]),.05);b=dist(Q,'e',(V(0,4.18,.42),V(.25,.33,.42),0));return np.maximum(f,-b)*g['th']
    lo=H+(V(-.85,3.3,-.55)-H0)*g['th'];hi=H+(V(.85,4.8,.66)-H0)*g['th'];v,n,t=malha(capuz,tuple(lo),tuple(hi),.072*g['th']);w=np.clip((v[:,1]-(H[1]-.15))/.3,0,1);z=np.zeros(len(v));junta(v,n,t,np.tile([3,2,0,0],(len(v),1)),np.stack([w,1-w,z,z],1),4,np.zeros(len(v)))
    chifres(g,[([(.3,4.42,.1),(.62,4.5,.04),(.86,4.78,.06),(.8,5.16,.14)],.12,8,12,1)])
    S=g['J']['bracoD']
    for a,b,c,r in [((.0,.22,0),(.26,.5,-.04),(.32,.82,-.12),.13),((.18,.12,-.1),(.5,.3,-.16),(.66,.54,-.26),.11)]: dois('bracoD',[tuple(S+V(*a)),tuple(S+V(*b)),tuple(S+V(*c))],r,6,4)
    W=g['TW'];c=V(1.8,1.62,.32);p=lambda y,x=0,z=0:W(tuple(c+V(x,y,z)));corno('maoD',[p(3.0),p(1.2),p(-.4),p(-1.75)],.07,6,8,1,3)
    for a in range(5): u=a/5*6.283;s,k=np.sin(u),np.cos(u);corno('maoD',[p(2.7,s*.05,k*.05),p(3.0,s*.3,k*.3),p(3.42,s*.3,k*.3),p(3.72,s*.08,k*.08)],.06,5,6,0,3)
    v,n,t=malha(lambda P:dist(P,'e',(V(*p(3.2)),V(.21,.25,.21)*g['tm'],0)),tuple(V(*p(3.2))-.34),tuple(V(*p(3.2))+.34),.07);rig('maoD',v,n,t,5,np.ones(len(v)))
faz('necro',(0,2.15,0),(0,2.5,0),(0,3.0,0),(0,3.85,.2),(.72,3.46,0),(1.08,2.72,.02),(1.3,2.2,.5),(.3,2.0,0),(.34,1.1,.1),(.36,.3,0),tt=.68,tz=.78,ta=.56,tl=.6,th=1.05,tm=.82,tf=.8,vox=.084,manto=1,juba=0,extra=x4,quentes=.85)
