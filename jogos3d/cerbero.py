# Esculpe o Cérbero (chefe da Boca do Inferno): cão de três cabeças em pedra e lava. Grava jogos3d/mod/cerbero.bin
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'demonios.py')).read().split('# ── Diabrete')[0])
import math
OS={'corpo':(0,2.1,-.2),'peito':(0,2.25,.6),'anca':(0,2.1,-1.1),'cM':(0,2.65,1.05),'hM':(0,3.4,1.75),'cE':(-.5,2.5,1.0),'hE':(-1.12,2.85,1.72),'cD':(.5,2.5,1.0),'hD':(1.12,2.85,1.72),'jM':0,'jE':0,'jD':0,
 'fE1':(-.62,2.05,.8),'fE2':(-.72,1.2,.55),'fE3':(-.72,.32,.78),'fD1':(.62,2.05,.8),'fD2':(.72,1.2,.55),'fD3':(.72,.32,.78),'tE1':(-.52,2.05,-1.15),'tE2':(-.66,1.3,-.78),'tE3':(-.66,.72,-1.42),'tD1':(.52,2.05,-1.15),'tD2':(.66,1.3,-.78),'tD3':(.66,.72,-1.42),'r1':(0,2.3,-1.65),'r2':(0,2.35,-2.35)}
OSSOS[:]=list(OS)
CAB={'M':((0,3.4,1.75),0.,.12,1.3),'E':((-1.12,2.85,1.72),-.5,.1,1.18),'D':((1.12,2.85,1.72),.5,.1,1.18)} # lugar, giro, inclinação, tamanho
def mat(k):
    p,y,x,e=CAB[k];cy,sy,cx,sx=math.cos(y),math.sin(y),math.cos(x),math.sin(x);R=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]);return np.array(p),R,e
DOB=(0,-.13,.04)
for k in CAB: p,R,e=mat(k);OS['j'+k]=tuple(p+R@(np.array(DOB)*e))
TV,TN,TT,TB,TW,TM,TH=[],[],[],[],[],[],[];off=0
# corpo
cap('peito',(0,2.2,.75),(0,2.2,.1),.66,.6);cap('corpo',(0,2.15,.1),(0,2.15,-.7),.58,.45);cap('anca',(0,2.18,-.75),(0,2.15,-1.25),.48,.46);cap('r1',(0,2.3,-1.5),(0,2.4,-2.3),.2,.13);cap('r2',(0,2.4,-2.3),(0,2.85,-2.95),.13,.05);cap('peito',(0,1.95,1.05),(0,2.2,1.15),.4,.45)
for k,s in (('M',0),('E',-1),('D',1)):
    p,R,e=mat(k);n=np.array(OS['c'+k]);h=p+R@(np.array((0,-.06,-.12))*e);cap('c'+k,tuple(n-np.array((s*.1,.1,.2))),tuple(n*.45+h*.55),.46,.36);cap('c'+k,tuple(n*.5+h*.5),tuple(h),.36,.3*e/1.2)
    cap('c'+k,tuple(n+np.array((0,-.12,.18))),tuple(h+np.array((0,-.16,-.02))),.28,.2)
def lado():
    cap('fD1',(.5,2.35,.72),(.66,1.75,.78),.38,.33);cap('fD1',(.64,1.9,.8),(.72,1.2,.55),.31,.2);cap('fD1',(.62,1.85,.55),(.72,1.35,.45),.22,.17);cap('fD2',(.72,1.22,.55),(.72,.38,.76),.21,.145);cap('fD2',(.74,1.05,.62),(.73,.7,.7),.2,.16);cap('fD3',(.72,.3,.78),(.72,.17,.95),.2,.17)
    cap('tD1',(.4,2.25,-1.1),(.62,1.55,-.9),.42,.32);cap('tD1',(.55,1.8,-1.25),(.66,1.35,-.8),.33,.23);cap('tD2',(.66,1.32,-.8),(.66,.76,-1.38),.23,.13);cap('tD2',(.67,1.15,-1.05),(.66,.9,-1.25),.19,.14);cap('tD3',(.66,.74,-1.4),(.67,.24,-1.2),.14,.13);cap('tD3',(.67,.2,-1.18),(.67,.16,-.98),.18,.16)
    for o,z in (('fD3',.95),('tD3',-.98)):
        for dx in (-.15,0,.15): cap(o,(.7+dx*.6,.17,z),(.7+dx*1.2,.11,z+.27),.12,.09)
def esp2(o): return o.replace('D','E')
n0=len(PR);lado()
for o,t,d in PR[n0:]: m=V(-1,1,1);PR.append((esp2(o),t,(d[0]*m,d[1]*m,d[2],d[3])))
def corpo(P):
    D=np.stack([dist(P,t,d) for _,t,d in PR]);f=smin(D,.045);r=racha(P);return f-.03*np.clip(r/.35,0,1)+.03,D
v,n,t=malha(lambda P:corpo(P)[0],(-1.75,-.02,-3.1),(1.75,4.0,2.2),.082)
_,D=corpo(v);B=np.zeros((len(v),len(OSSOS)))
for i,(o,_,_) in enumerate(PR): B[:,OSSOS.index(o)]=np.maximum(B[:,OSSOS.index(o)],np.exp(-(D[i]-D.min(0))/.07))
ix=np.argsort(-B,1)[:,:4];w=np.take_along_axis(B,ix,1);w/=w.sum(1,keepdims=True)
q=[((0,2.1,1.35),(.5,.4,.4),1.),((0,1.65,.1),(.5,.3,1.),.8)]
for l in (1,-1): q+=[((l*.72,1.2,.55),(.3,.3,.35),.85),((l*.72,.3,.8),(.35,.3,.4),.8),((l*.66,1.3,-.8),(.35,.35,.4),.85),((l*.66,.6,-1.35),(.3,.4,.4),.8),((l*.62,2.1,.95),(.3,.45,.3),.65),((l*.9,2.62,1.5),(.35,.3,.35),.85)]
q+=[((0,3.0,1.55),(.3,.35,.3),.85),((0,2.6,-2.6),(.3,.5,.6),.8)]
junta(v,n,t,ix,w,0,np.clip(.3+quente(v,q)*.8,0,1))
sm=lambda L,k:smin(np.stack(L),k)
FOC=.72
def estica(Q): z=Q[:,2];return np.stack([Q[:,0],Q[:,1],np.where(z>.1,.1+(z-.1)/FOC,z)],1)
def cranio(Q):
    Q=estica(Q)
    A=np.stack([np.abs(Q[:,0]),Q[:,1],Q[:,2]],1);d=lambda t,*a:dist(A,t,a)
    f=sm([d('e',V(0,.05,0),V(.34,.29,.38),0),d('c',V(0,.02,.2),V(0,-.0,.8),.245,.175),d('c',V(.07,.15,.3),V(.25,.24,.02),.075,.09),d('e',V(.2,-.06,.03),V(.2,.2,.26),0),d('c',V(.13,-.05,.3),V(.115,-.06,.78),.1,.085),d('c',V(0,.13,.3),V(0,.06,.72),.05,.04)],.028);f=np.minimum(f,sm([d('e',V(0,.05,.96),V(.115,.08,.08),0),f],.02))
    for i in range(4): f=np.maximum(f,-d('c',V(.15,.11,.4+i*.1),V(.25,-.04,.43+i*.1),.016,.016)) # focinho franzido
    f=np.maximum(f,-d('e',V(.2,.125,.3),V(.09,.036,.11),-.45));f=np.maximum(f,-d('e',V(.055,.05,1.03),V(.03,.026,.04),0));ceu=np.where(A[:,2]>.12,-(A[:,1]+.125),-9.);return np.maximum(f,ceu)
def queixo(Q):
    Q=estica(Q)
    A=np.stack([np.abs(Q[:,0]),Q[:,1],Q[:,2]],1);d=lambda t,*a:dist(A,t,a);f=sm([d('c',V(.2,-.14,.03),V(.11,-.2,.74),.1,.075),d('c',V(0,-.23,.3),V(0,-.22,.78),.09,.075),d('c',V(0,-.25,.1),V(0,-.24,.4),.1,.09)],.03);return np.maximum(f,np.where(A[:,2]>.1,A[:,1]+.165,-9.))
for k in CAB:
    p,R,e=mat(k);inv=lambda P:((P-p)@R)/e;fora=lambda L:tuple(p+R@(np.array(L)*e))
    for fn,o,lo,hi in ((cranio,'h'+k,(-.5,-.4,-.45),(.5,.5,1.1)),(queixo,'j'+k,(-.35,-.42,-.12),(.35,0,.95))):
        C=np.array([p+R@(np.array((x,y,z))*e) for x in (lo[0],hi[0]) for y in (lo[1],hi[1]) for z in (lo[2],hi[2])]);v,n,t=malha(lambda P:fn(inv(P))*e,C.min(0),C.max(0),.046)
        Q=estica(inv(v));x=np.abs(Q[:,0]);h=quente(np.stack([x,Q[:,1],Q[:,2]],1),[((.2,.125,.28),(.1,.045,.14),1.),((0,-.13,.4),(.15,.05,.5),1.),((.12,0,.55),(.05,.07,.3),.5),((0,.22,.05),(.05,.12,.25),.6)]) if o[0]=='h' else quente(Q,[((0,-.16,.4),(.13,.04,.5),1.)]);h=np.maximum(h,.22);rig(o,v,n,t,1,h)
    dz=lambda q:(q[0],q[1],.1+(q[2]-.1)*FOC if q[2]>.1 else q[2]);c=lambda o,pts,r,*a:corno(o,[fora(dz(q)) for q in pts],r*e,*a)
    for l in (1,-1):
        placa('h'+k,[(-.15,0),(.15,0),(.17,.2),(.08,.44),(-.02,.62),(-.12,.4),(-.18,.18)][::l],.06,lambda x,y,z,l=l:fora((l*(.24+x*.62+y*.28),.18+y*.86-abs(x)*.1,-.12+x*.75-y*.42+z*1.6)),1,.42);c('h'+k,[(l*.1,.27,.06),(l*.17,.46,-.04),(l*.17,.62,-.22),(l*.1,.7,-.42)],.065,7,8,1)
        c('h'+k,[(l*.27,-.1,-.06),(l*.42,-.14,-.2),(l*.5,-.1,-.4)],.075,5,3);c('h'+k,[(l*.24,.02,-.14),(l*.42,.06,-.32),(l*.48,.16,-.52)],.075,5,3)
        for z,g,x in ((.84,.24,.12),(.7,.11,.14),(.57,.15,.155),(.45,.1,.17),(.35,.11,.18)): c('h'+k,[(l*x,-.1,z),(l*(x+.01),-.1-g*.6,z+.01),(l*x,-.1-g,z-.02)],.026+g*.05,5,3,0,3)
        for z,g,x in ((.78,.2,.09),(.63,.09,.11),(.51,.11,.13),(.4,.09,.15)): c('j'+k,[(l*x,-.18,z),(l*(x+.012),-.18+g*.6,z),(l*x,-.18+g,z-.02)],.024+g*.05,5,3,0,3)
    # coleira de ferro com pontas e resto da corrente
    N=np.array(OS['c'+k])*.42+np.array(fora((0,-.06,-.12)))*.58;ax=np.array(fora((0,-.06,-.12)))-np.array(OS['c'+k]);ax/=np.linalg.norm(ax);u=np.cross(ax,V(0,1,0) if abs(ax[1])<.95 else V(1,0,0));u/=np.linalg.norm(u);w_=np.cross(ax,u);ra=.4
    def coleira(P): q=P-N;a=q@ax;r=np.hypot(q@u,q@w_);return np.maximum(np.abs(r-ra)-.045,np.abs(a)-.09)
    v,n,t=malha(coleira,N-.52,N+.52,.062);rig('c'+k,v,n,t,3,np.zeros(len(v)))
    for i in range(8): a=i/8*2*math.pi;d=u*math.cos(a)+w_*math.sin(a);corno('c'+k,[tuple(N+d*.42),tuple(N+d*.54),tuple(N+d*.68)],.065,5,3,0,3)
    # crina de espinhos no pescoço
    for i in range(3): s=np.array(OS['c'+k])*(1-i*.24)+p*i*.24;up=V(0,1,-.55)+(V(.35,0,0)*(1 if k=='D' else -1) if k!='M' else 0);corno('c'+k,[tuple(s+up*.22),tuple(s+up*.5+V(0,0,-.06)),tuple(s+up*.7+V(0,-.02,-.24))],.12-i*.012,6,4)
for i,(z,r,l) in enumerate(((.55,.16,.62),(.15,.17,.68),(-.25,.15,.58),(-.65,.14,.5),(-1.05,.13,.44),(-1.42,.11,.36))): y=2.62 if z>.3 else 2.56-abs(z)*.02;corno('peito' if z>.3 else 'corpo' if z>-.8 else 'anca',[(0,y,z),(0,y+l*.6,z-.1),(0,y+l,z-.36)],r,6,4)
for i in range(4): z=-1.75-i*.3;y=2.42+max(0,i-1)*.13;corno('r1' if i<2 else 'r2',[(0,y,z),(0,y+.22,z-.06),(0,y+.36,z-.2)],.075-i*.01,5,3)
for l,L in ((1,'D'),(-1,'E')):
    corno('r2',[(l*.02,2.82,-2.9),(l*.12,3.05,-3.1),(l*.1,3.3,-3.12)],.07,5,4)
    for a in [((.78,2.5,.7),(1.08,2.78,.6),(1.16,3.0,.4),.14),((.88,2.2,.72),(1.18,2.34,.62),(1.32,2.52,.46),.12)]: corno('f'+L+'1',[(l*q[0],q[1],q[2]) for q in a[:3]],a[3],6,4)
    corno('f'+L+'2',[(l*.72,1.12,.38),(l*.74,1.2,.12),(l*.75,1.4,-.06)],.09,5,3);corno('t'+L+'2',[(l*.66,.84,-1.52),(l*.67,.95,-1.75),(l*.68,1.12,-1.86)],.08,5,3)
    for o,z in (('f'+L+'3',.95),('t'+L+'3',-.98)):
        for dx in (-.15,0,.15): corno(o,[(l*(.7+dx*1.2),.12,z+.3),(l*(.7+dx*1.35),.13,z+.42),(l*(.7+dx*1.45),.02,z+.55)],.07,5,3)
v=np.concatenate(TV);n=np.concatenate(TN);t=np.concatenate(TT);b=np.concatenate(TB);w=np.concatenate(TW);m=np.concatenate(TM);h=np.concatenate(TH);w8=np.round(w*255).astype(int);w8[:,0]+=255-w8.sum(1);assert len(v)<65536 and np.abs(v).max()<6
with open(f'{sys.path[0]}/mod/cerbero.bin','wb') as f:
    f.write(struct.pack('<II',len(v),len(t)*3));f.write(np.round(v/6*32767).astype('<i2').tobytes());f.write(t.astype('<u2').tobytes());f.write(np.round(n*127).astype('i1').tobytes());f.write(b.astype('u1').tobytes());f.write(w8.astype('u1').tobytes());f.write(m.astype('u1').tobytes());f.write(np.round(np.clip(h,0,1)*255).astype('u1').tobytes());z=f.tell()
print(len(t),'faces',z//1024,'KB');print({k:[round(float(q),3) for q in p] for k,p in OS.items()})
