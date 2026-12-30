# Cabeça da Morte (Evandro, 30/12/2026): python3 esculpe_morte.py → mod/morte.bin. Grupos: crânio, queixo, capuz. Olha para +z; 1 = raio da cabeça
import numpy as np
from esculpe_mont import rgb,mix,cl,Pv,ponta,A,eli,cap,su,ss,malha,curva,tubo,lis
Z=lambda v:(np.zeros((len(v),4),int),np.tile(A([1.,0,0,0]),(len(v),1)))
def q9(p): return np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1)
def cranio(p):
    q=q9(p);d=eli(p,(0,.3,-.14),(.7,.72,.86));d=su(d,eli(p,(0,-.12,.34),(.52,.56,.44)),.16);d=su(d,cap(q,(.04,.1,.8),(.52,.36,.56),.085,.1),.07);d=su(d,cap(q,(.44,-.26,.62),(.68,-.12,.02),.085,.05),.05);d=su(d,eli(p,(0,-.52,.52),(.32,.24,.3)),.08)
    d=ss(d,eli(q,(.8,.12,.2),(.17,.32,.32)),.08);d=ss(d,eli(q,(.56,-.52,.42),(.19,.24,.32)),.07)
    w=q.copy();a=.42;x=q[...,0]-.275;y=q[...,1]+.02;w[...,0]=x*np.cos(a)+y*np.sin(a);w[...,1]=-x*np.sin(a)+y*np.cos(a);w[...,2]=q[...,2];d=ss(d,eli(w,(0,0,.82),(.215,.145,.42)),.045)
    d=ss(d,cap(q,(.075,-.4,.86),(.0,-.17,.86),.062,.03),.03);d=ss(d,eli(p,(0,-.35,.72),(.08,.1,.16)),.03)
    for P in ([(.1,.62,.62),(.16,.8,.42),(.1,.98,.1),(.24,1.02,-.15)],[(.16,.8,.42),(.32,.84,.3)],[(-.36,.66,.42),(-.42,.8,.2),(-.36,.93,-.04)]):
        c=curva(P,7)
        for i in range(6): d=ss(d,cap(p,c[i],c[i+1],.02,.02),.018)
    return d
def queixo(p):
    q=q9(p);d=cap(q,(.56,-.3,.0),(.47,-.86,.16),.065,.085);d=su(d,cap(q,(.47,-.86,.16),(.2,-1.05,.62),.085,.105),.05);d=su(d,eli(p,(0,-1.07,.68),(.24,.13,.13)),.07);d=su(d,cap(q,(.13,-1.12,.76),(.12,-1.18,.74),.05,.03),.04);return d
def dentes(P,y,s,n,R,abre=1.):
    for i in range(n):
        a=(i-(n-1)/2)/(n-1)*2.0*abre;x=np.sin(a)*.3;z=.5+np.cos(a)*.3;L=(.17+.05*np.cos(i*2.7))*(1.35 if abs(abs(i-(n-1)/2)-2.5)<.6 else 1);b=A([x,y,z]);ponta(P,[b,b+A([0,-s*L*.55,.012]),b+A([0,-s*L,-.01])],.052,None,Z,rgb(0xe4d8b0)*.9,5,6)
OS,ES=rgb(0xd8cba4),rgb(0x4a3a2a)
C,Q,H=Pv(),Pv(),Pv();C.alvo=5200;Q.alvo=1500;H.alvo=5200
def pinta(v,ao): m=np.sin(v[:,0]*11+np.sin(v[:,1]*9)*2)*np.sin(v[:,2]*10+v[:,1]*7)*.5+.5;k=mix(np.broadcast_to(OS,v.shape),ES,cl((1-ao)*1.05)*.9);k=mix(k,ES,m*.28+cl((-.3-v[:,1])/.5)*.25);return k*(cl(ao)**1.4)[:,None]
v,n,t,ao=malha(cranio,(-.95,-.95,-1.15),(.95,1.2,1.15),.036);c=pinta(v,ao);S=np.stack([np.abs(v[:,0]),v[:,1],v[:,2]],-1);c*=(1-cl((.34-np.linalg.norm((S-A([.275,-.02,.62]))*A([1.25,1.7,1.]),axis=1))/.1)*.93)[:,None];c*=(1-cl((.15-np.linalg.norm(S-A([.02,-.32,.72]),axis=1))/.05)*.9)[:,None];C.poe(v,n,t,c,Z(v));dentes(C,-.68,1,11,None)
v,n,t,ao=malha(queixo,(-.8,-1.35,-.2),(.8,-.1,1.),.036);Q.poe(v,n,t,pinta(v,ao),Z(v));dentes(Q,-.98,-1,10,None,.92)
def capuz(p):
    x,y,z=p[...,0],p[...,1],p[...,2];an=np.arctan2(x,-z);fo=np.sin(an*9+np.sin(y*3)*.8)*.035*np.clip((.7-y)/1.2,0,1)+np.sin(an*4+y*2.2)*.03;q=q9(p)
    f=eli(p,(0,.22,-.2),(1.06,1.2,1.22));f=su(f,cap(p,(0,1.0,-.1),(0,1.34,.5),.42,.16),.3);f=su(f,cap(p,(0,.95,-.7),(0,.7,-1.5),.5,.09),.3);f=su(f,eli(p,(0,-1.25,-.2),(1.5,.8,1.05)),.35)+fo # bico da frente cai sobre a testa, ponta atrás
    d=np.maximum(f,-(f+.075));ab=np.maximum(eli(q,(-.42,-.25,1.12),(1.12,1.42,1.12)),-(z-.02));d=ss(d,ab,.05);ab2=eli(p,(0,-1.5,1.),(.62,.85,.75));d=ss(d,ab2,.06);return np.maximum(d,-1.62+.12*np.sin(an*7)+.07*np.sin(an*17)-y)
v,n,t,ao=malha(capuz,(-1.75,-1.95,-1.9),(1.75,1.75,1.35),.05);H.poe(v,n,t,np.repeat((cl(ao)**1.2*(.75+.25*cl((v[:,1]+1.6)/1.5)))[:,None],3,1),Z(v))
o=b''.join(p.sai() for p in (C,Q,H));open('mod/morte.bin','wb').write(o);print(len(o)//1024,'KB',[sum(map(len,p.t)) for p in (C,Q,H)])
