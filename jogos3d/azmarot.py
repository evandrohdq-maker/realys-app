# Esculpe o corpo do Azmarot (chefe da Ilha dos Demônios) e grava jogos3d/mod/azmarot.bin
import numpy as np, struct, sys
from skimage.measure import marching_cubes
from scipy.spatial import cKDTree
V=lambda *a:np.array(a,float)
OSSOS=['quadril','cintura','peito','cabeca','bracoE','antebracoE','maoE','coxaE','canelaE','peE','bracoD','antebracoD','maoD','coxaD','canelaD','peD']
J={'quadril':V(0,2.15,0),'cintura':V(0,2.5,0),'peito':V(0,3.0,-.02),'cabeca':V(0,3.95,.14),
 'bracoD':V(.98,3.62,-.02),'antebracoD':V(1.5,2.74,-.08),'maoD':V(1.76,1.92,.16),'coxaD':V(.42,2.08,0),'canelaD':V(.76,1.18,.16),'peD':V(.88,.34,-.08)}
for k in list(J):
    if k.endswith('D') : J[k[:-1]+'E']=J[k]*V(-1,1,1)
PR=[] # (osso, tipo, dados, k)
def cap(o,a,b,r1,r2): PR.append((o,'c',(V(*a),V(*b),r1,r2)))
def eli(o,c,r,rot=0): PR.append((o,'e',(V(*c),V(*r),rot)))
def par(f):
    n=len(PR);f()
    for o,t,d in PR[n:]:
        m=V(-1,1,1);q=o[:-1]+'E' if o.endswith('D') else o
        PR.append((q,t,(d[0]*m,d[1]*m,d[2],d[3]) if t=='c' else (d[0]*m,d[1],-d[2])))
eli('peito',(0,3.38,-.04),(.8,.52,.46)); eli('cintura',(0,2.72,0),(.44,.46,.32)); eli('quadril',(0,2.17,-.02),(.54,.32,.38)); cap('peito',(0,3.7,-.02),(0,4.0,.12),.34,.24)
def lado():
    eli('peito',(.38,3.5,.3),(.42,.29,.27),.12); eli('peito',(.6,3.1,-.08),(.3,.6,.36),-.22); cap('peito',(.18,3.95,-.02),(.85,3.75,-.06),.24,.27)
    for i,y in enumerate((3.05,2.83,2.6)): eli('cintura' if i else 'peito',(.155,y,.29-i*.012),(.155,.115,.13))
    eli('cintura',(.4,2.72,.08),(.14,.34,.2),-.15); eli('peito',(.42,3.45,-.36),(.4,.4,.2))
    eli('bracoD',(1.04,3.62,-.02),(.42,.42,.4)); cap('bracoD',(1.0,3.55,-.02),(1.48,2.8,-.08),.31,.23); eli('bracoD',(1.26,3.18,.12),(.23,.34,.22),-.55); eli('bracoD',(1.27,3.12,-.2),(.22,.36,.22),-.55)
    cap('antebracoD',(1.5,2.72,-.06),(1.74,2.0,.14),.25,.18); eli('antebracoD',(1.6,2.48,.02),(.3,.36,.29),-.3)
    eli('maoD',(1.79,1.74,.2),(.17,.24,.24)); 
    for i,(dz,l) in enumerate(((-.03,.3),(.1,.36),(.23,.36),(.35,.3))):
        a=V(1.84,1.62,.06+dz*1.05);b=a+V(.1,-l*.62,.05);c=b+V(-.05,-l*.6,.1);cap('maoD',a,b,.085,.075);cap('maoD',b,c,.075,.055)
    a=V(1.66,1.72,.36);b=a+V(-.08,-.17,.15);cap('maoD',a,b,.09,.07);cap('maoD',b,b+V(-.01,-.18,.08),.07,.05)
    cap('coxaD',(.42,2.05,0),(.74,1.24,.13),.4,.27); eli('coxaD',(.6,1.72,.2),(.27,.46,.25),-.36); eli('coxaD',(.52,1.75,-.18),(.27,.44,.24),-.36)
    eli('canelaD',(.76,1.16,.2),(.22,.24,.2)); cap('canelaD',(.76,1.12,.12),(.88,.4,-.08),.25,.17); eli('canelaD',(.82,.86,-.08),(.24,.34,.24),-.15)
    eli('peD',(.89,.24,.0),(.24,.24,.32)); 
    for dx in (-.16,.0,.16): cap('peD',(.9+dx*.7,.16,.16),(.92+dx*1.25,.1,.46),.14,.09)
par(lado)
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
TV,TN,TT,TB,TW,TM,TH=[],[],[],[],[],[],[];off=0
def junta(v,n,t,b,w,m,h):
    global off;TV.append(v);TN.append(n);TT.append(t+off);TB.append(b);TW.append(w);TM.append(np.full(len(v),m) if np.isscalar(m) else m);TH.append(h);off+=len(v)
v,n,t=malha(lambda P:corpo(P)[0],(-2.35,-.02,-.75),(2.35,4.25,.95),float(sys.argv[1]) if len(sys.argv)>1 else .05)
_,D=corpo(v,False);B=np.zeros((len(v),16))
for i,(o,_,_) in enumerate(PR): B[:,OSSOS.index(o)]=np.maximum(B[:,OSSOS.index(o)],np.exp(-(D[i]-D.min(0))/.055))
ix=np.argsort(-B,1)[:,:4];w=np.take_along_axis(B,ix,1);w/=w.sum(1,keepdims=True)
# onde a lava aparece mais: no meio do peito, na barriga e nas juntas
def quente(P,ls): 
    h=np.zeros(len(P))
    for c,r,f in ls: h=np.maximum(h,f*np.exp(-(((P-V(*c))/r)**2).sum(1)))
    return h
JU=[((0,3.42,.45),(.2,.36,.3),1.),((0,2.8,.36),(.24,.5,.3),.85),((0,2.3,.3),(.6,.25,.4),.55)]
for l in(1,-1): JU+=[((l*1.5,2.75,.05),(.32,.28,.4),.85),((l*1.76,1.92,.2),(.3,.25,.4),.8),((l*.78,1.1,.2),(.34,.32,.4),.85),((l*.75,3.68,.2),(.22,.3,.4),.6),((l*.88,.3,.1),(.35,.35,.5),.8)]
junta(v,n,t,ix,w,0,np.clip(.3+quente(v,JU)*.8,0,1))
# cabeça de caveira com queixo em ponta, feita mais fina
def cabeca(P):
    x=np.abs(P[:,0]);Q=np.stack([x,P[:,1],P[:,2]],1);d=lambda t,*a:dist(Q,t,a if t=='c' else (*a,)+((0,) if len(a)<3 else ()))
    L=[d('e',V(0,4.24,.24),V(.24,.25,.27)),d('c',V(0,4.12,.42),V(0,3.83,.52),.13,.035),d('c',V(.13,4.17,.38),V(.05,3.92,.47),.085,.04),d('c',V(.02,4.29,.52),V(.27,4.4,.36),.055,.05),d('c',V(0,4.36,.5),V(0,4.52,.2),.06,.05),d('c',V(.2,4.4,.3),V(.34,4.44,.1),.1,.09),d('c',V(0,4.24,.5),V(0,4.08,.56),.045,.02)]
    f=smin(np.stack(L),.022);ol=dist(Q,'e',(V(.105,4.215,.5),V(.075,.034,.09),-.42));bo=np.minimum(dist(Q,'e',(V(.035,3.985,.55),V(.016,.06,.07),0)),dist(Q,'e',(V(.085,4.0,.5),V(.014,.05,.07),0)));na=dist(Q,'e',(V(.025,4.1,.575),V(.014,.03,.05),.3))
    return np.maximum(np.maximum(f,-ol),np.maximum(-bo,-na))-.0
v,n,t=malha(cabeca,(-.46,3.76,-.08),(.46,4.62,.66),.024);x=np.abs(v[:,0]);h=quente(np.stack([x,v[:,1],v[:,2]],1),[((.105,4.2,.46),(.09,.05,.12),1.),((.05,3.98,.5),(.07,.09,.12),.9),((0,4.4,.45),(.035,.14,.2),.75)])
junta(v,n,t,np.tile([3,2,0,0],(len(v),1)),np.tile([1.,0,0,0],(len(v),1)),1,h)
# chifres, espinhos e garras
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
def dois(o,pts,*a,**k):
    corno(o,pts,*a,**k);corno(o[:-1]+'E' if o.endswith('D') else o,[(-p[0],p[1],p[2]) for p in pts],*a,**k)
dois('cabeca',[(.2,4.4,.16),(.52,4.34,.14),(.9,4.4,.12),(1.12,4.72,.12),(1.1,5.14,.16),(.9,5.5,.22)],.175,10,18,1)
dois('cabeca',[(.12,4.46,.3),(.3,4.62,.22),(.46,4.82,.2),(.44,5.0,.26)],.085,7,7)
dois('cabeca',[(.2,4.22,.2),(.38,4.16,.12),(.5,4.2,0)],.06,6,4); corno('cabeca',[(0,4.44,.38),(0,4.62,.28),(0,4.74,.12)],.06,6,5)
S=[((1.05,3.9,0),(1.42,4.2,-.02),(1.6,4.52,-.1),.17),((1.28,3.72,.06),(1.78,3.86,.06),(2.12,3.72,.12),.19),((.82,3.98,-.02),(1.02,4.3,-.08),(1.06,4.56,-.18),.13),((1.2,3.74,-.24),(1.58,4.0,-.42),(1.72,4.26,-.6),.14),((1.12,3.8,.28),(1.36,4.04,.4),(1.46,4.26,.44),.11),((1.36,3.5,.0),(1.72,3.5,-.04),(1.94,3.34,-.06),.12)]
for a,b,c,r in S: dois('bracoD',[a,b,c],r,7,5)
for a,b,c,r in [((1.66,2.72,-.14),(1.94,2.9,-.26),(2.06,3.14,-.34),.12),((1.74,2.48,-.08),(2.02,2.6,-.18),(2.16,2.82,-.24),.11),((1.8,2.26,.0),(2.04,2.34,-.08),(2.18,2.52,-.12),.09),((1.5,2.74,-.3),(1.5,2.82,-.56),(1.52,2.98,-.74),.12)]: dois('antebracoD',[a,b,c],r,6,4)
for a,b,c,r in [((.78,1.3,.32),(.84,1.46,.52),(.86,1.7,.58),.13),((.94,1.24,.16),(1.14,1.4,.18),(1.22,1.6,.14),.09)]: dois('canelaD',[a,b,c],r,6,4)
for y,r,l in ((3.72,.13,.5),(3.42,.14,.55),(3.1,.12,.46),(2.8,.1,.36)): corno('peito' if y>3 else 'cintura',[(0,y,-.36),(0,y+.1,-.36-l*.6),(0,y+.34,-.36-l)],r,6,4)
for i,(dz,l) in enumerate(((-.03,.3),(.1,.36),(.23,.36),(.35,.3))):
    a=V(1.84,1.62,.06+dz*1.05)+V(.05,-l*1.18,.14);dois('maoD',[tuple(a),tuple(a+V(.0,-.2,.09)),tuple(a+V(-.1,-.36,.2))],.075,6,5)
a=V(1.57,1.39,.58);dois('maoD',[tuple(a),tuple(a+V(.0,-.16,.08)),tuple(a+V(.06,-.28,.16))],.065,6,4)
for dx in (-.16,0,.16): a=V(.92+dx*1.25,.1,.5);dois('peD',[tuple(a),tuple(a+V(dx*.2,.02,.14)),tuple(a+V(dx*.4,-.08,.28))],.08,6,4)
# cinto de placas e caveiras
def caveira(c,e,o):
    def f(P):
        Q=(P-V(*c))/e;Q=np.stack([np.abs(Q[:,0]),Q[:,1],Q[:,2]],1);L=[dist(Q,'e',(V(0,.15,0),V(.5,.5,.45),0)),dist(Q,'c',(V(.14,-.2,.18),V(.05,-.78,.24),.22,.07)),dist(Q,'c',(V(.3,.1,.3),V(.5,.3,.1),.14,.1))]
        return np.maximum(np.maximum(smin(np.stack(L),.05),-dist(Q,'e',(V(.2,.05,.42),V(.15,.12,.22),-.3))),-dist(Q,'e',(V(0,-.2,.46),V(.05,.1,.12),0)))*e
    v,n,t=malha(f,np.array(c)-e*V(.8,1.,.65),np.array(c)+e*V(.8,.85,.7),e*.1);q=np.exp(-(((np.abs(v-V(*c))/e-V(.2,.05,.4))/V(.16,.13,.2))**2).sum(1));b=OSSOS.index(o);junta(v,n,t,np.tile([b,0,0,0],(len(v),1)),np.tile([1.,0,0,0],(len(v),1)),3,q)
caveira((0,2.3,.46),.3,'quadril');caveira((.42,2.27,.36),.19,'quadril');caveira((-.42,2.27,.36),.19,'quadril')
for a,b,c,r in [((.52,2.36,.2),(.76,2.2,.3),(.86,1.92,.38),.17),((.6,2.36,-.06),(.9,2.22,-.08),(1.04,1.92,-.1),.18),((.44,2.36,-.28),(.62,2.2,-.44),(.68,1.9,-.54),.17),((.22,2.4,.36),(.3,2.2,.5),(.3,1.96,.52),.12)]: dois('quadril',[a,b,c],r,5,4,0,3)
v=np.concatenate(TV);n=np.concatenate(TN);t=np.concatenate(TT);b=np.concatenate(TB);w=np.concatenate(TW);m=np.concatenate(TM);h=np.concatenate(TH)
w8=np.round(w*255).astype(int);w8[:,0]+=255-w8.sum(1)
assert len(v)<65536
with open('/home/claude/realys-app/jogos3d/mod/azmarot.bin','wb') as f:
    f.write(struct.pack('<II',len(v),len(t)*3));f.write(np.round(v/6*32767).astype('<i2').tobytes());f.write((t.astype('<u2')).tobytes());
    f.write(np.round(n*127).astype('i1').tobytes());f.write(b.astype('u1').tobytes());f.write(w8.astype('u1').tobytes());f.write(m.astype('u1').tobytes());f.write(np.round(h*255).astype('u1').tobytes())
print(len(v),'pontos',len(t),'faces',f'{f.tell() if not f.closed else 0}',{k:[round(float(q),3) for q in J[k]] for k in OSSOS})
