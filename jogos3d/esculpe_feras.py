# Formas do Druida: python3 esculpe_feras.py → mod/f_urso.bin, f_leao.bin, f_aguia.bin e mod/feras.json (ossos)
# Grupos: pelo, olho. A frente do bicho olha para -z.
import numpy as np, struct, json, esculpe
from esculpe import cap,eli,su,ss,malha,tubo,curva,Peca,A,lis
rgb=lambda h:A([((h>>s&255)/255)**2.2 for s in (16,8,0)]);mix=lambda a,b,k:a+(b-a)*np.asarray(k)[...,None]
JS={}
def pesa(v,S):
    W=np.zeros((len(v),len(S)))
    for i,(n,a,b,r) in enumerate(S):
        w=np.maximum(cap(v,a,b,r,r)+.06,.012)**-3.4
        if n[-1] in 'EDe' and n[-2:]!='ca': 
            w=np.where((v[:,0]>0)==(n[-1]=='D'),w,w*.0)
        W[:,i]=w
    i=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,i,1);return i,w/w.sum(1,keepdims=True)
def um(v,S,n): i=np.zeros((len(v),4),int);i[:,0]=[s[0] for s in S].index(n);w=np.zeros((len(v),4));w[:,0]=1;return i,w
def grava(nome,ps,S,pais):
    o=b''.join(p.sai() for p in ps);open(f'mod/f_{nome}.bin','wb').write(o);nm=[s[0] for s in S];JS[nome]=[[s[0],[round(float(q),3) for q in s[1]],nm.index(pais[s[0]]) if s[0] in pais else -1] for s in S];print(nome,len(o)//1024,'KB',[p.k for p in ps],max(abs(np.concatenate(p.v)).max() for p in ps if p.v))
def tufos(P,S,v,n,cor,q,fluxo,r=np.random.default_rng(3)):
    # mechas de pelo: gotas finas deitadas no corpo; q = (quantidade, comprimento, largura, soltura)
    N,L,W,so=q;ix=r.choice(len(v),N,replace=len(v)<N)
    for i in ix:
        p,m=v[i],n[i];f=fluxo(p);f=f-m*(f@m)*(1-so);f/=np.linalg.norm(f)+1e-9;f=f+m*so*.55+r.normal(0,.13,3);f/=np.linalg.norm(f);l=L(p)*(.7+r.random()*.6);w=W*(.7+r.random()*.6)
        s=np.cross(f,m);s/=np.linalg.norm(s)+1e-9;b=p-m*.012;pt=[b-s*w,b+m*w*.9,b+s*w];md=b+f*l*.55+m*w*.35;pt+=[md-s*w*.8,md+m*w*.6,md+s*w*.8,b+f*l-m*l*.12]
        V=A(pt);t=A([[0,1,4],[0,4,3],[1,2,5],[1,5,4],[3,4,6],[4,5,6]]);k=lis(V,t)
        if (k@m).sum()<0: t=t[:,::-1];k=-k
        c=A(cor(p));g=.72+r.random()*.5;P.poe(V,(k+m*.8)/np.linalg.norm(k+m*.8,axis=1,keepdims=True),t,c*g*A([.62,.62,.62,.95,.95,.95,1.2])[:,None],pesa(V,S))
class Pv(Peca):
    def sai(s): return super().sai() if s.v else struct.pack('<II',0,0)
def armadura(M,S,H,X,Tz,Fz,r,u,k):
    # placas de guerra: ombros, costas, testa e braçadeiras
    AC,OU=rgb(k['aco']),rgb(k['ouro'])
    def casca(f,lo,hi,osso,h=.02):
        v,n,t,ao=malha(f,lo,hi,h);m=osso if isinstance(osso,str) else None;e=np.clip(1-ao,0,1);c=np.broadcast_to(AC,v.shape)*(.75+.25*np.sin(v[:,0]*31+v[:,2]*23))[:,None];M.poe(v,n,t,c*np.clip(ao+.2,0,1)[:,None],um(v,S,osso))
    for s,l in ((-1,'E'),(1,'D')):
        for j in range(3): # três lâminas sobrepostas no ombro
            c=A([s*(X+.0+j*.012),H*.97-j*.105,Fz+.0]);R=A([.135+r*.16-j*.008,.15,.2-j*.022])
            casca(lambda p:np.maximum(np.maximum(eli(p,c,R),-eli(p,c,R-.055)),np.maximum((c[1]-.02-j*.02)-p[...,1],.02-(p[...,0]-c[0])*s-.03)),tuple(c-.32),tuple(c+.32),'fc'+l if j else 'peito',.026)
            q=np.linspace(-1.25,1.25,13);yy=c[1]-.02-j*.02+.0;P0=np.stack([c[0]+s*np.cos(q)*R[0]*.99,np.full(13,yy),c[2]+np.sin(q)*R[2]*.99],-1);v,n,t=tubo(P0,np.full(13,.0125),6);M.poe(v,n,t,OU,um(v,S,'fc'+l if j else 'peito'))
        for z,L in ((-.1,.15),(.0,.2),(.1,.15)): b=A([s*(X+.06),H*.97+.125,Fz+z]);dente(M,[b,b+A([s*.05,L*.5,.02]),b+A([s*.07,L,.06])],.03,S,'peito',k['ouro'])
        for y0 in (.3,.245,.19): # braçadeiras
            an=np.linspace(0,2*np.pi,16);rr=k['pa']*(.93 if y0>.28 else .87 if y0>.2 else .85);v,n,t=tubo(np.stack([s*X*1.03+np.cos(an)*rr,np.full(16,H*y0),Fz+.012+np.sin(an)*rr],-1),np.full(16,.026),6);M.poe(v,n,t,AC if y0<.24 or y0>.28 else OU,um(v,S,'fb'+l))
    for j in range(5): # costas
        z=Fz+.2+j*(Tz-Fz-.12)/4.4;c=A([0,H*.93,z]);R=A([r*(.86+.02*j)+.03,r*1.1+.045,.185-j*.004]);osso='peito' if z<.1 else 'quadril'
        casca(lambda p:np.maximum(np.maximum(eli(p,c,R),-eli(p,c,R-A([.055,.055,-.05]))),c[1]+r*.42-p[...,1]),(-.45,H*.9,z-.18),(.45,H*1.5,z+.18),osso,.027);b=A([0,c[1]+R[1]-.012,z+.01]);dente(M,[b,b+A([0,.07,.03]),b+A([0,.12,.09])],.028,S,osso,k['ouro'])
    c=u+A(k['mask'][0]);R=A(k['mask'][1]);casca(lambda p:np.maximum(np.maximum(eli(p,c,R),-eli(p,c,R-.012)),np.maximum(np.abs(p[...,0])-.03-np.clip(p[...,1]-c[1],0,1)*.75,np.maximum(c[1]-.05-p[...,1],p[...,2]-c[2]-.02))),tuple(c-.24),tuple(c+.24),'cabeca',.0125)
def bola(P,c,r,cor,S,o,k=10,m=8):
    L=np.linspace(-1,1,m);v,n,t=tubo(np.stack([L*0+c[0],L*0+c[1],c[2]+L*r],-1),np.sqrt(np.maximum(1-L**2,0))*r+.0003,k);P.poe(v,n,t,cor,um(v,S,o))
def dente(P,pts,r,S,o,cor=0xe8dfc6): v,n,t=tubo(curva(pts,6),np.linspace(r,.001,6),6);P.poe(v,n,t,rgb(cor)*np.repeat(np.linspace(.7,1,6),6)[:,None],um(v,S,o))
def quadru(nome,k):
    H=k['h'];X=k['x'];Fz,Tz=k['zf'],k['zt'];cab=A(k['cab'])
    S=[('quadril',(0,H*.92,Tz-.02),(0,H*.92,.12),k['r']*.7),('peito',(0,H*.95,.05),(0,H*.98,Fz-.02),k['r']*.75),('pescoco',(0,H*1.02,Fz-.1),tuple(cab+A([0,-.03,.12])),.17),('cabeca',tuple(cab+A([0,0,.06])),tuple(cab+A([0,-.06,-.24])),.12)]
    for l,s in (('E',-1),('D',1)):
        x=X*s;S+=[('fc'+l,(x,H*.82,Fz),(x*1.04,H*.46,Fz+.03),.1),('fb'+l,(x*1.04,H*.42,Fz+.03),(x*1.02,H*.14,Fz-.01),.07),('fp'+l,(x*1.02,H*.08,Fz-.02),(x*1.02,.05,Fz-.14),.05),
          ('tc'+l,(x,H*.8,Tz),(x*1.06,H*.46,Tz-.1),.12),('tb'+l,(x*1.06,H*.43,Tz-.1),(x*1.02,H*.15,Tz+.1),.07),('tp'+l,(x*1.02,H*.08,Tz+.07),(x*1.02,.05,Tz-.06),.05)]
    if k['rabo']: S+=[('rabo1',(0,H*.98,Tz+.2),(0,H*.72,Tz+.5),.04),('rabo2',(0,H*.68,Tz+.54),(0,H*.42,Tz+.72),.04)]
    P,O,M=Peca(),Peca(),Pv();r=k['r'];g=k['gordo'];op=k.get('boca',0);pz=k.get('presas',1);eo=k.get('eo',.021)
    def f(p):
        x=np.abs(p[...,0]);y,z=p[...,1],p[...,2];q=np.stack([x,y,z],-1)
        d=eli(p,(0,H*.9,Tz-.1),(r*.98,r*1.05,r*1.2));d=su(d,eli(p,(0,H*.86-g*.03,.02),(r*(.86+g*.16),r*(.88+g*.16),r*1.45)),.1);d=su(d,eli(p,(0,H*.93,Fz+.04),(r*1.02,r*1.15,r*1.15)),.1)
        if g: d=su(d,eli(p,(0,H*1.1,Fz+.02),(r*.6,r*.6,r*.75)),.1)
        d=su(d,cap(p,(0,H*1.0,Fz-.05),tuple(cab+A([0,-.03,.1])),r*.82,k['pes']),.1)
        for pr,z0 in (('f',Fz),('t',Tz)):
            if pr=='f': l=cap(q,(X*.95,H*.82,z0),(X*1.04,H*.44,z0+.035),r*.52,k['pa']);l=su(l,cap(q,(X*1.04,H*.44,z0+.035),(X*1.02,H*.1,z0-.01),k['pa']*.98,k['pa']*.72),.03)
            else: l=cap(q,(X*.9,H*.8,z0),(X*1.06,H*.46,z0-.1),r*.68,k['pa']*1.02);l=su(l,cap(q,(X*1.06,H*.46,z0-.1),(X*1.02,H*.17,z0+.09),k['pa']*.9,k['pa']*.62),.04);l=su(l,cap(q,(X*1.02,H*.17,z0+.09),(X*1.02,.07,z0+.05),k['pa']*.62,k['pa']*.7),.03)
            zp=z0-(.06 if pr=='f' else 0);l=su(l,eli(q,(X*1.02,.06,zp-.02),(k['pa']*1.0,.062,k['pa']*1.25)),.03)
            for i in (-1.5,-.5,.5,1.5): l=su(l,eli(q,(X*1.02+i*k['pa']*.48,.042,zp-k['pa']*1.15+abs(i)*.014),(k['pa']*.3,.04,k['pa']*.42)),.012)
            d=su(d,np.maximum(l,.004-y),.05)
        if not g: # músculos: coxa, ombro, costelas e barriga funda
            d=su(d,eli(q,(X*.98,H*.8,Tz-.02),(.105,.2,.17)),.02);d=su(d,eli(q,(X*1.02,H*.84,Fz+.05),(.1,.17,.115)),.018);d=su(d,eli(q,(X*1.02,H*.8,Fz-.09),(.085,.15,.07)),.015);d=ss(d,cap(q,(.33,H*.72,Tz-.24),(.3,H*1.02,Tz-.2),.028,.02),.05);d=ss(d,eli(p,(0,H*.56,.12),(.2,.1,.24)),.1)
            for i in range(5): d=ss(d,cap(q,(.36,H*.98,-.1+i*.07),(.27,H*.74,-.05+i*.07),.012,.012),.03)
        if k['rabo']: c=curva([(0,H*.98,Tz+.12),(0,H*.88,Tz+.38),(0,H*.62,Tz+.56),(0,H*.42,Tz+.72)],7);[d:=su(d,cap(p,a,b,.04,.034),.02) for a,b in zip(c,c[1:])]
        else: d=su(d,eli(p,(0,H*.98,Tz+.27),(.06,.07,.08)),.05)
        return d
    v,n,t,ao=malha(f,(-X-.28,-.01,Fz-.55),(X+.28,H*1.45,Tz+.85),k['malha']);cr=k['cor'](v);P.poe(v,n,t,cr*ao[:,None]*.85,pesa(v,S))
    u=A(cab);fc=k['foc']
    def fh(p):
        x=np.abs(p[...,0]);w=np.stack([x,p[...,1],p[...,2]],-1)-u;pc=p-u
        d=eli(pc,(0,.01,.02),k['cr']);d=su(d,eli(w,(k['cr'][0]*.55,-.03,-.02),(k['cr'][0]*.55,.1,.11)),.04);d=su(d,cap(pc,(0,-.02,-.1),(0,-.045,-.1-fc),k['fr'],k['fr']*.72),.05);d=su(d,cap(pc,(0,-.09-op*.35,-.05),(0,-.1-op,-.07-fc*.8),k['fr']*.72,k['fr']*.48),.025 if not op else .012);d=d if not op else ss(d,cap(pc,(0,-.075-op*.2,-.06),(0,-.082-op*.55,-.13-fc),k['fr']*.42,k['fr']*.55),.012)
        d=su(d,cap(w,(.02,.075,-.135),(k['ol'][0]+.035,.062,-.11),.02,.018),.02);d=su(d,eli(w,(k['fr']*.42,-.06,-.09-fc),(k['fr']*.5,k['fr']*.45,k['fr']*.5)),.015);d=ss(d,eli(w,(k['ol'][0],k['ol'][1],k['ol'][2]-.01),(.027,.02,.026)),.01)
        d=su(d,eli(pc,(0,-.022,-.1-fc-k['fr']*.72),(k['fr']*.42,k['fr']*.3,k['fr']*.32)),.01);d=ss(d,eli(w,(k['fr']*.2,-.025,-.1-fc-k['fr']*1.02),(.009,.008,.012)),.004);d=d if op else ss(d,cap(w,(0,-.088,-.13-fc),(k['fr']*.8,-.082,-.06-fc*.4),.006,.004),.006);d=su(d,cap(w,(.012,k['ol'][1]+.028,k['ol'][2]-.012),(k['ol'][0]+.035,k['ol'][1]+.05,k['ol'][2]+.03),.02*k.get('brava',0)+.001,.014*k.get('brava',0)+.001),.01)
        e=eli(w,k['oe'],k['ot']);e=ss(e,eli(w,A(k['oe'])+A([.0,.0,-.03]),A(k['ot'])*A([.62,.62,1.])),.01);return su(d,e,.02)
    v,n,t,ao=malha(fh,tuple(u+A([-.34,-.26,-.42])),tuple(u+A([.34,.36,.24])),.017);w=v-u;c=k['corc'](w,np.abs(w[:,0]));nr=np.clip(1-np.linalg.norm((w-A([0,-.022,-.1-fc-k['fr']*.72]))/(k['fr']*.55),axis=1),0,1)*4;c=mix(c,rgb(0x17100e),np.clip(nr,0,1));bo=np.clip(1-np.abs(w[:,1]+.086)/.012,0,1)*(w[:,2]<-.08)*(op==0);c=mix(c,rgb(0x1c100e),bo*.8);den=np.clip(1.2-np.sqrt((w[:,0]/(k['fr']*.72))**2+((w[:,1]+.082+op*.42)/(.03+op*.42))**2),0,1)*4*(w[:,2]<-.05)*(op>0)*(np.abs(n[:,1])>.25);c=mix(c,rgb(0x5a1210),np.clip(den,0,1)*(w[:,1]<-.055));c=mix(c,rgb(0x1a120e),np.clip(1.25-np.hypot(np.abs(w[:,0])-k['ol'][0],w[:,1]-k['ol'][1])/.032,0,1)*(w[:,2]<-.06)*.9);P.poe(v,n,t,c*ao[:,None],um(v,S,'cabeca'))
    for s in (-1,1):
        bola(O,u+A(k['ol'])*A([s,1,1])+A([0,0,(.021-eo)*.4]),eo,rgb(k['olho']),S,'cabeca');bola(P,u+A(k['ol'])*A([s,1,1])+A([s*.002,0,-.0165+(.021-eo)*1.1]),eo*.4,rgb(0x080606),S,'cabeca',7,6)
        a=u+A([s*k['fr']*.5,-.08,-.1-fc]);dente(P,[a,a+A([0,-.035*pz,-.004]),a+A([0,-.06*pz,.006])],.011*pz**.6,S,'cabeca');a=u+A([s*k['fr']*.34,-.09-op*.8,-.07-fc*.95]);dente(P,[a,a+A([0,.02*pz,-.004]),a+A([0,.036*pz,-.002])],.008*pz**.6,S,'cabeca')
        for pr,z0 in (('f',Fz),('t',Tz)):
            for i in (-1.5,-.5,.5,1.5):
                a=A([s*(X*1.02+i*k['pa']*.48),.05,z0-(.08 if pr=='f' else .02)-k['pa']*1.45+abs(i)*.014]);dente(P,[a,a+A([0,.004,-k['garra']*.6]),a+A([0,-.035,-k['garra']])],.0125,S,pr+'p'+('D' if s>0 else 'E'),k.get('cg',0x2a221c))
    if k.get('arm'): armadura(M,S,H,X,Tz,Fz,r,u,dict(k['arm'],pa=k['pa']))
    k['pelo'](P,S,f,fh,u,Tz,Fz,H);grava(nome,[P,O,M],S,{'pescoco':'peito','cabeca':'pescoco','quadril':'peito',**{a+b+l:(a+{'b':'c','p':'b'}[b]+l if b!='c' else ('peito' if a=='f' else 'quadril')) for a in 'ft' for b in 'cbp' for l in 'ED'},'rabo1':'quadril','rabo2':'rabo1'})
def pontos(f,lo,hi,h): v,n,t,ao=malha(f,lo,hi,h);return v,n
B1,B2,B3=rgb(0x4a2f1c),rgb(0x2a1a10),rgb(0x7a5636)
def cu(v): return mix(mix(np.broadcast_to(B1,v.shape),B3,np.clip((v[:,1]-1.05)/.35,0,1)*.75),B2,np.clip((.55-v[:,1])/.4,0,1))
def pu(P,S,f,fh,u,Tz,Fz,H):
    v,n=pontos(f,(-.6,.2,-1.0),(.6,1.7,1.0),.05);k=v[:,2]>Fz-.42;fl=lambda p:A([0,-.55,.85]) if p[1]>.75 else A([0,-1,.12])
    tufos(P,S,v[k],n[k],lambda p:cu(p[None])[0]*1.15,(1500,lambda p:.15 if p[1]>.6 else .09,.027,.3),fl)
    v,n=pontos(fh,tuple(u-.3),tuple(u+.3),.03);w=v-u;k=(w[:,2]>-.03)&(w[:,1]<.13);tufos(P,S,v[k],n[k],lambda p:mix(B1,B3,.35)*1.1,(260,lambda p:.1,.02,.4),lambda p:A([0,-.5,.8]))
quadru('urso',dict(boca=.05,presas=1.5,eo=.0165,brava=.9,arm=dict(aco=0x4a4c52,ouro=0x9a7a48,mask=((0,.1,-.03),(.15,.11,.15))),h=1.12,x=.25,zf=-.42,zt=.5,r=.37,gordo=1,cab=(0,1.16,-.98),pes=.2,pa=.125,rabo=0,malha=.034,foc=.13,cr=(.175,.165,.17),fr=.085,ol=(.068,.028,-.148),oe=(.13,.165,.03),ot=(.055,.06,.03),olho=0xffb43a,garra=.09,cg=0xb8a888,cor=cu,corc=lambda w,x:mix(np.broadcast_to(B1*1.1,w.shape),rgb(0xa07a52),np.clip((-w[:,2]-.1)/.08,0,1)*.8),pelo=pu))
L1,L2,L3,JU=rgb(0x9a6630),rgb(0xc09a62),rgb(0x5e3a1a),rgb(0x2c1408)
def cl(v):
    ct=np.zeros(len(v))
    for x0,z0,a in ((1,.12,.5),(1,.2,.5),(1,.28,.5),(-1,.3,-.4),(-1,.38,-.4)): ct=np.maximum(ct,np.clip(1-np.abs(v[:,2]-z0-(v[:,1]-.95)*a)/.016,0,1)*(v[:,0]*x0>.05)*(np.abs(v[:,1]-.98)<.16))
    return mix(cl0(v),rgb(0xc88a72),ct*.75)
def cl0(v): return mix(mix(np.broadcast_to(L1,v.shape),L2,np.clip((.72-v[:,1])/.2,0,1)*(np.abs(v[:,0])<.2)*.7),L3,np.clip((v[:,1]-1.1)/.15,0,1)*.5)
def pl(P,S,f,fh,u,Tz,Fz,H):
    v,n=pontos(lambda p:su(su(eli(p,tuple(u+A([0,.02,.15])),(.31,.33,.21)),cap(p,(0,1.08,-.68),(0,.92,-.5),.31,.28),.08),eli(p,(0,.74,-.62),(.2,.24,.17)),.08),(-.6,.3,-1.3),(.6,1.7,.1),.04)
    w=v-u;k=~((np.abs(w[:,0])<.125)&(w[:,1]<.15)&(w[:,1]>-.2)&(w[:,2]<.06));v,n=v[k],n[k]
    def cj(p): q=np.clip(np.linalg.norm((p-u)[:2])/.34,0,1);return mix(rgb(0x8a4a1c),JU*.6,np.clip(q*1.15+(p[2]+.95)*.6-.1,0,1))
    fl=lambda p:A([(p-u)[0]*1.6,(p-u)[1]*1.2-.35,.42]);tufos(P,S,v,n,cj,(1500,lambda p:.27,.042,.5),fl)
    v,n=pontos(f,(-.6,.25,-.5),(.6,1.6,1.0),.045);kk=v[:,1]>.42;tufos(P,S,v[kk],n[kk],lambda p:cl(p[None])[0]*1.02,(800,lambda p:.075,.022,.06),lambda p:A([0,-.6,.8]) if p[1]>.7 else A([0,-1,.15]))
    v,n=pontos(f,(-.1,.2,Tz+.6),(.1,.7,Tz+.9),.02);tufos(P,S,v,n,lambda p:JU*.8,(90,lambda p:.15,.022,.4),lambda p:A([0,-.7,.6]))
quadru('leao',dict(boca=.075,presas=1.75,eo=.0165,brava=1,arm=dict(aco=0x6a6e78,ouro=0xc8922e,mask=((0,.1,-.03),(.125,.1,.135))),h=1.06,x=.225,zf=-.47,zt=.5,r=.32,gordo=0,cab=(0,1.24,-.93),pes=.2,pa=.112,rabo=1,malha=.028,foc=.105,cr=(.15,.152,.16),fr=.088,ol=(.06,.03,-.138),oe=(.115,.16,.05),ot=(.045,.05,.025),olho=0xffc83a,garra=.055,cor=cl,corc=lambda w,x:mix(mix(np.broadcast_to(L1*1.05,w.shape),L2,np.clip((-w[:,2]-.12)/.08,0,1)*(w[:,1]<.0)*.85),L3,np.clip((w[:,1]-.05)/.1,0,1)*.4),pelo=pl))
# águia
def aguia():
    S=[('corpo',(0,1.0,.25),(0,1.06,-.2),.16),('pescoco',(0,1.12,-.28),(0,1.24,-.4),.1),('cabeca',(0,1.29,-.46),(0,1.28,-.62),.09)]
    for l,s in (('E',-1),('D',1)): S+=[('asa1'+l,(s*.14,1.12,-.1),(s*.62,1.2,-.16),.06),('asa2'+l,(s*.66,1.2,-.16),(s*1.15,1.14,-.06),.05),('asa3'+l,(s*1.18,1.14,-.06),(s*1.75,1.08,.12),.03),('perna'+l,(s*.1,.88,.08),(s*.11,.62,.02),.05)]
    S+=[('rabo',(0,1.0,.42),(0,.95,.95),.05)];P,O=Peca(),Peca();D1,D2,BR=rgb(0x3c2412),rgb(0x7c5226),rgb(0xb07a34);AM=rgb(0xd8a028);CZ=rgb(0x24211f)
    def f(p):
        x=np.abs(p[...,0]);q=np.stack([x,p[...,1],p[...,2]],-1);d=eli(p,(0,1.03,.05),(.19,.19,.42));d=su(d,eli(p,(0,1.07,-.2),(.18,.18,.2)),.08);d=su(d,cap(p,(0,1.13,-.3),(0,1.27,-.44),.13,.1),.06)
        d=su(d,cap(q,(.12,1.12,-.12),(.62,1.2,-.17),.06,.04),.05);d=su(d,cap(q,(.62,1.2,-.17),(1.16,1.145,-.07),.04,.028),.03);d=su(d,cap(q,(1.16,1.145,-.07),(1.5,1.11,.03),.033,.014),.02);return su(d,cap(q,(.09,.93,.1),(.11,.7,.03),.085,.045),.05)
    v,n,t,ao=malha(f,(-1.6,.55,-.65),(1.6,1.5,.6),.026);c=mix(np.broadcast_to(D1,v.shape),BR,np.clip((-v[:,2]-.27)/.05,0,1)*(np.abs(v[:,0])<.2));P.poe(v,n,t,c*ao[:,None],pesa(v,S))
    def fh(p): x=np.abs(p[...,0]);q=np.stack([x,p[...,1],p[...,2]],-1);d=eli(p,(0,1.3,-.5),(.098,.098,.125));d=su(d,cap(q,(.016,1.34,-.622),(.082,1.362,-.53),.019,.02),.01);return ss(d,eli(q,(.068,1.318,-.585),(.022,.018,.024)),.008)
    v,n,t,ao=malha(fh,(-.15,1.15,-.7),(.15,1.45,-.35),.013);P.poe(v,n,t,mix(np.broadcast_to(D2,v.shape),BR,np.clip((v[:,1]-1.32)/.05,0,1))*ao[:,None],um(v,S,'cabeca'));kk=(v[:,2]>-.5)&(v[:,1]>1.24);tufos(P,S,v[kk],n[kk],lambda p:BR*1.1,(220,lambda p:.12,.017,.06),lambda p:A([0,-.25,.95]))
    b=curva([(0,1.295,-.57),(0,1.3,-.66),(0,1.27,-.745),(0,1.205,-.765)],10);vv,nn,tt=tubo(b,A([.056,.057,.056,.053,.048,.041,.033,.024,.013,.002]),9);P.poe(vv,nn,tt,mix(np.broadcast_to(AM,vv.shape),CZ,np.clip((-vv[:,2]-.635)/.03,0,1)),um(vv,S,'cabeca'));vv,nn,tt=tubo(curva([(0,1.262,-.57),(0,1.25,-.65),(0,1.24,-.7)],5),A([.036,.032,.025,.016,.002]),8);P.poe(vv,nn,tt,AM*.75,um(vv,S,'cabeca'))
    def pena(a,b,w,cor,osso,cima,arco=.06,pt=None):
        a,b=A(a,float),A(b,float);d=b-a;l=np.linalg.norm(d);d/=l;s=np.cross(d,cima);s/=np.linalg.norm(s);up=np.cross(s,d);V=[];C=[]
        for i,(u,k) in enumerate(zip((0,.18,.5,.8,.94,1),(.45,.9,1,.92,.6,.04))):
            c=a+d*l*u-up*arco*l*u*u;V+=[c-s*w*k,c+up*w*.16,c+s*w*k];C+=[cor*(.8+.4*u)*(1 if pt is None or u<.75 else pt)*m for m in (.8,1.15,.9)]
        V=A(V);t=[]
        for i in range(5):
            for j in range(2): o=i*3+j;t+=[[o,o+1,o+4],[o,o+4,o+3]]
        t=A(t);n=lis(V,t)
        if (n@up).sum()<0: t=t[:,::-1];n=-n
        P.poe(V,n,t,A(C),um(V,S,osso))
    up=A([0,1.,0]);r=np.random.default_rng(2)
    for l,s in (('E',-1),('D',1)):
        for i in range(10): # penas longas da ponta, abertas como dedos
            u=i/9;a=(s*(1.12+u*.36),1.145-u*.03,-.05+u*.06);g=.18+u*1.12;L=.78+.24*np.sin(u*3);pena(a,(a[0]+s*np.sin(g)*L,a[1]-.02+u*.1,a[2]+np.cos(g)*L),.07,mix(D1,D2,.2)*.8,'asa3'+l,up,.05,.55)
        for i in range(13):
            u=i/12;x=.2+u*.95;a=(s*x,1.15+np.sin(u*3)*.05,-.13+u*.05);L=.72+.08*np.sin(u*3.1);pena(a,(a[0]+s*(.02+u*.12),a[1]-.06,a[2]+L),.066,mix(D1,D2,.25+.2*(i%2)),'asa1'+l if u<.46 else 'asa2'+l,up,.05,.6)
        for f0,L,w,k in ((0,.46,.06,.55),(.5,.32,.052,.8),(1,.2,.046,1.25)):
            for i in range(15): u=i/14;x=.15+u*1.05;a=(s*x,1.185+np.sin(u*3)*.045,-.2+u*.07);pena(a,(a[0]+s*.03,a[1]-.015,a[2]+L),w,mix(D1,D2,k)*(.85+r.random()*.3),'asa1'+l if u<.46 else 'asa2'+l,up,.05)
        for d0,k in ((-.045,0),(0,-.03),(.045,0),(0,.07)): e=(s*.11+d0,.545,-.07+k*.5) if k<.05 else (s*.11,.56,.09);vv,nn,tt=tubo(curva([(s*.11,.66,.02),(s*.11+d0*.6,.59,(-.02 if k<.05 else .05)),e],6),np.linspace(.031,.022,6),6);P.poe(vv,nn,tt,AM,um(vv,S,'perna'+l));dente(P,[e,A(e)+A([0,-.012,-.055 if k<.05 else .05]),A(e)+A([0,-.095,-.06 if k<.05 else .055])],.021,S,'perna'+l,0x181210)
        bola(O,(s*.07,1.318,-.592),.017,rgb(0xffc21a),S,'cabeca');bola(P,(s*.078,1.318,-.604),.0085,rgb(0x050404),S,'cabeca',7,6)
    for i in range(9): u=i/8*2-1;pena((u*.07,1.0,.4),(u*.36,.93,.98-abs(u)*.08),.08,mix(D1,D2,.45),'rabo',up,.05,.4)
    v,n=pontos(f,(-.3,.6,-.6),(.3,1.45,.6),.03);k=np.abs(v[:,0])<.2;tufos(P,S,v[k],n[k],lambda p:mix(D2,BR,np.clip((p[1]-1.05)/.12,0,1)*1.) if p[2]<-.2 and p[1]>1.0 else mix(D1,D2,.4),(1100,lambda p:.13 if p[2]<-.2 else .11,.024,.07),lambda p:A([0,-.35,.9]))
    grava('aguia',[P,O,Pv()],S,{'pescoco':'corpo','cabeca':'pescoco','rabo':'corpo',**{'asa1'+l:'corpo' for l in 'ED'},**{'asa2'+l:'asa1'+l for l in 'ED'},**{'asa3'+l:'asa2'+l for l in 'ED'},**{'perna'+l:'corpo' for l in 'ED'}})
aguia();json.dump(JS,open('mod/feras.json','w'))
