# Bichos de caça mansos (Evandro, 30/12/2026): python3 esculpe_caca.py → mod/caca.bin e mod/caca.json (ossos). A frente olha para -z.
# Cada bicho tem 2 grupos: corpo (cor pintada em cada ponto) e olhos/cascos/presas (com brilho)
import numpy as np, json, esculpe_mont as M
from esculpe_mont import rgb,mix,cl,pesa,um,Pv,bolaS,ponta,A,eli,cap,su,ss,malha,curva,tubo,lis
JS={};SA=[]
def fecha(nome,ps,S,pais,k=1.):
    for p in ps: p.v=[v*k for v in p.v]
    S=[(a,tuple(A(b)*k),c,d) for a,b,c,d in S];nm=[s[0] for s in S];o=b''.join(p.sai() for p in ps);SA.append(o)
    JS[nome]=[[s[0],[round(float(q),3) for q in s[1]],nm.index(pais[s[0]]) if s[0] in pais else -1] for s in S];print(nome,len(o)//1024,'KB',[sum(map(len,p.t)) for p in ps])
def ms(v,a=21,b=17): return np.sin(v[:,0]*a+np.sin(v[:,1]*b)*2)*np.sin(v[:,2]*a*1.1+v[:,1]*b)*.5+.5
def mechas(P,S,v,n,c,N,L,W,cai=.25,sel=None,R=np.random.default_rng(5)): # mechas de pelo deitadas para trás
    ix=np.arange(len(v)) if sel is None else np.where(sel)[0]
    for i in R.choice(ix,N,replace=len(ix)<N):
        p,m=v[i],n[i];f=A([0,-cai,1.])+R.normal(0,.14,3);f-=m*(f@m)*.8;f/=np.linalg.norm(f)+1e-9;l=L*(.7+R.random()*.6);w=W*(.8+R.random()*.4);s=np.cross(f,m);s/=np.linalg.norm(s)+1e-9;b=p-m*.008
        V=A([b-s*w,b+m*w*.8,b+s*w,b+f*l+m*w*.5]);t=A([[0,1,3],[1,2,3]]);k=lis(V,t)
        if (k@m).sum()<0: t=t[:,::-1]
        P.poe(V,np.repeat(m[None],4,0),t,c[i]*A([.8,.95,.8,1.18])[:,None],pesa(V,S))
PQ={**{a+l:b for l in 'ED' for a,b in (('fc','peito'),('tc','quadril'))},**{a+l:b+l for l in 'ED' for a,b in (('fb','fc'),('tb','tc'))},'quadril':'peito','pesc':'peito','cabeca':'pesc','rabo':'quadril','orE':'cabeca','orD':'cabeca'}
def coelho():
    S=[('peito',(0,.34,-.06),(0,.34,-.2),.13),('quadril',(0,.36,.1),(0,.34,.3),.17),('pesc',(0,.44,-.24),(0,.52,-.3),.08),('cabeca',(0,.56,-.34),(0,.54,-.5),.1),('rabo',(0,.34,.44),(0,.36,.52),.05)]
    for l,s in (('E',-1),('D',1)): S+=[('fc'+l,(.09*s,.27,-.2),(.09*s,.14,-.21),.05),('fb'+l,(.09*s,.12,-.21),(.09*s,.02,-.26),.03),('tc'+l,(.14*s,.3,.2),(.16*s,.14,.12),.1),('tb'+l,(.16*s,.08,.24),(.16*s,.02,.02),.04),('or'+l,(.05*s,.66,-.32),(.1*s,.98,-.22),.03)]
    P,O=Pv(),Pv();P.alvo=5200
    def f(p):
        q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);d=eli(p,(0,.35,.16),(.2,.215,.27));d=su(d,eli(p,(0,.34,-.12),(.145,.17,.2)),.1);d=su(d,eli(p,(0,.28,-.2),(.11,.13,.11)),.05);d=su(d,cap(p,(0,.4,-.2),(0,.54,-.32),.1,.09),.06)
        d=su(d,eli(q,(.14,.25,.2),(.085,.17,.17)),.03);d=su(d,cap(q,(.165,.045,.27),(.165,.035,.0),.045,.04),.03);d=su(d,cap(q,(.09,.28,-.2),(.09,.06,-.21),.05,.034),.03);d=su(d,eli(q,(.09,.03,-.24),(.036,.03,.06)),.02)
        return su(d,eli(p,(0,.36,.47),(.07,.075,.07)),.012)
    def c(p):
        q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);d=eli(p,(0,.58,-.36),(.108,.112,.13));d=su(d,eli(p,(0,.545,-.47),(.066,.06,.07)),.05);d=su(d,eli(q,(.045,.525,-.47),(.045,.042,.05)),.02);d=ss(d,eli(q,(.098,.6,-.41),(.03,.034,.034)),.012);d=ss(d,cap(p,(0,.5,-.56),(0,.53,-.545),.004,.004),.006)
        o=cap(q,(.045,.65,-.32),(.075,.8,-.29),.026,.052);o=su(o,cap(q,(.075,.8,-.29),(.1,1.0,-.22),.052,.012),.02);o=np.maximum(o,np.abs((p[...,2]+.32)-(p[...,1]-.65)*.29)-.02);o=ss(o,cap(q,(.055,.7,-.345),(.092,.93,-.28),.018,.026),.012);return su(d,o,.015)
    CA,ES,CL,RO=rgb(0xa8845a),rgb(0x5e4326),rgb(0xf0e4cc),rgb(0xd89a88)
    def cor(v,ao,cab):
        y,x,z=v[:,1],np.abs(v[:,0]),v[:,2];k=mix(np.broadcast_to(CA,v.shape),ES,ms(v)*.45);k=mix(k,ES,cl((y-.47)/.1)*(z>-.15)*.55)
        if not cab: k=mix(k,CL,np.maximum(cl((.25-y)/.07)*(x<.12),cl((z-.44)/.02)));k=mix(k,CL,cl((.05-y)/.04)*.6)
        else: k=mix(k,CL,np.maximum(cl((-.47-z)/.04)*cl((.56-y)/.03),cl((.045-np.linalg.norm(np.stack([x-.095,y-.6,z+.41],-1),axis=-1)+.012)/.02)*.9));k=mix(k,RO,cl((y-.7)/.04)*cl((.032-np.abs(x-(.05+(y-.65)*.17)))/.012)*(v[:,2]<-.32+(y-.65)*.29-.003)*.9);k=mix(k,ES,cl((y-.93)/.05)*.9);k=mix(k,RO*.7,(z<-.528)*cl((y-.545)/.01)*(x<.022))
        return k*(cl(ao)**.8)[:,None]
    v,n,t,ao=malha(f,(-.3,-.02,-.45),(.3,.7,.6),.014);C=cor(v,ao,0);P.poe(v,n,t,C,pesa(v,[s if s[0] not in('cabeca','orE','orD') else (s[0],(0,9,0),(0,9.1,0),.01) for s in S]));mechas(P,S[:5]+S[5:],v,n,C,420,.06,.013,sel=(v[:,1]>.2)&(np.abs(v[:,0])>.03));mechas(P,S,v,n,C,160,.05,.014,-.6,sel=v[:,2]>.44)
    v,n,t,ao=malha(c,(-.18,.42,-.6),(.18,1.06,-.12),.011);y=v[:,1];i,w=um(v,S,'cabeca');k=cl((y-.68)/.05);oe=[s[0] for s in S].index('orE');od=[s[0] for s in S].index('orD');i[:,1]=np.where(v[:,0]<0,oe,od);w[:,1]=k;w[:,0]=1-k;P.poe(v,n,t,cor(v,ao,1),(i,w))
    for s in (-1,1): bolaS(O,(s*.093,.602,-.412),.03,(.035,.018,.01),S,'cabeca');bolaS(O,(s*.112,.614,-.425),.008,(1,1,1),S,'cabeca',6,5)
    fecha('coelho',[P,O],S,PQ)
def corca(): # filhote de cervo
    S=[('peito',(0,.82,-.05),(0,.84,-.28),.13),('quadril',(0,.84,.12),(0,.84,.34),.14),('pesc',(0,.92,-.32),(0,1.14,-.47),.08),('cabeca',(0,1.2,-.5),(0,1.14,-.74),.08),('rabo',(0,.9,.46),(0,.8,.55),.04)]
    for l,s in (('E',-1),('D',1)): S+=[('fc'+l,(.1*s,.72,-.25),(.1*s,.42,-.24),.05),('fb'+l,(.1*s,.4,-.25),(.1*s,.03,-.25),.03),('tc'+l,(.11*s,.74,.32),(.11*s,.46,.4),.07),('tb'+l,(.11*s,.43,.42),(.11*s,.03,.36),.03),('or'+l,(.08*s,1.28,-.48),(.22*s,1.38,-.44),.03)]
    P,O=Pv(),Pv();P.alvo=7600
    def f(p):
        q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);d=eli(p,(0,.82,.04),(.15,.165,.36));d=su(d,eli(p,(0,.83,-.22),(.15,.19,.17)),.07);d=su(d,eli(p,(0,.86,.32),(.145,.16,.17)),.07);d=su(d,cap(p,(0,.9,-.28),(0,1.18,-.49),.115,.07),.08)
        d=su(d,cap(q,(.095,.76,-.25),(.1,.42,-.24),.072,.034),.04);d=su(d,eli(q,(.1,.41,-.245),(.038,.045,.04)),.015);d=su(d,cap(q,(.1,.4,-.245),(.1,.1,-.245),.028,.024),.015);d=su(d,cap(q,(.1,.1,-.245),(.1,.05,-.27),.028,.032),.01)
        d=su(d,cap(q,(.1,.8,.32),(.11,.55,.33),.115,.06),.05);d=su(d,cap(q,(.11,.55,.33),(.11,.44,.42),.055,.034),.03);d=su(d,cap(q,(.11,.43,.425),(.11,.1,.37),.03,.024),.015);d=su(d,cap(q,(.11,.1,.37),(.11,.05,.34),.028,.032),.01)
        return su(d,cap(p,(0,.92,.44),(0,.8,.53),.04,.03),.025)
    def c(p):
        q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);d=eli(p,(0,1.23,-.52),(.095,.1,.125));d=su(d,cap(p,(0,1.2,-.6),(0,1.145,-.74),.062,.04),.05);d=su(d,eli(p,(0,1.14,-.755),(.042,.036,.036)),.02);d=su(d,cap(p,(0,1.2,-.48),(0,1.08,-.42),.07,.075),.03);d=ss(d,eli(q,(.09,1.235,-.57),(.026,.034,.036)),.012);d=ss(d,cap(q,(0,1.12,-.8),(.04,1.125,-.72),.004,.003),.005)
        o=cap(q,(.07,1.29,-.47),(.15,1.35,-.45),.026,.058);o=su(o,cap(q,(.15,1.35,-.45),(.26,1.42,-.43),.058,.008),.02);o=np.maximum(o,np.abs(p[...,2]+.465)-.021);o=ss(o,cap(q,(.1,1.315,-.495),(.22,1.395,-.47),.016,.024),.012);return su(d,o,.015)
    CA,ES,CL=rgb(0xb0713a),rgb(0x5c3218),rgb(0xf4e6cc);R=np.random.default_rng(4);pin=[A([s*.2,y,z]) for s in (-1,1) for y,z in [(.97-.055*(j%3)+R.random()*.02,-.3+.066*j) for j in range(12)]+[(.86-.05*(j%2),-.2+.075*j) for j in range(8)]]
    def cor(v,ao,cab):
        y,x,z=v[:,1],np.abs(v[:,0]),v[:,2];k=mix(np.broadcast_to(CA,v.shape),ES,ms(v,13,11)*.25)
        if not cab:
            k=mix(k,ES,cl((y-.95)/.05)*(z>-.3)*.7);k=mix(k,CL,np.maximum(cl((.74-y)/.06)*(x<.1)*(y>.6),np.maximum(cl((z-.47)/.03)*(y<.9),cl((-.3-z)/.06)*cl((.055-x)/.03)*(y<1.1)*.8)))
            for p in pin: k=mix(k,CL,cl((.026-np.hypot(y-p[1],z-p[2]))/.008)*((v[:,0]>0)==(p[0]>0))*(x>.05)*.95)
            k=mix(k,ES*.5,cl((.09-y)/.02))
        else: k=mix(k,CL,np.maximum(cl((1.13-y)/.03)*(z<-.5),cl((.05-np.linalg.norm(np.stack([x-.088,y-1.235,z+.57],-1),axis=-1))/.015)*.8));k=mix(k,rgb(0x1c120e),cl((-.765-z)/.012)*cl((y-1.13)/.01));k=mix(k,rgb(0xe8b8a0),cl((y-1.3)/.02)*(x>.1)*(z<-.478)*.85);k=mix(k,ES,cl((x-.21)/.03)*.7)
        return k*(cl(ao)**.8)[:,None]
    v,n,t,ao=malha(f,(-.3,.0,-.62),(.3,1.3,.62),.0165);C=cor(v,ao,0);P.poe(v,n,t,C,pesa(v,[s if s[0] not in('cabeca','orE','orD') else (s[0],(0,9,0),(0,9.1,0),.01) for s in S]));mechas(P,S,v,n,C,260,.07,.012,.2,sel=(v[:,1]>.72));mechas(P,S,v,n,C,60,.08,.014,1.,sel=(v[:,2]>.46))
    v,n,t,ao=malha(c,(-.32,1.0,-.84),(.32,1.48,-.34),.0125);i,w=um(v,S,'cabeca');k=cl((np.abs(v[:,0])-.09)/.03)*(v[:,1]>1.26);nm=[s[0] for s in S];i[:,1]=np.where(v[:,0]<0,nm.index('orE'),nm.index('orD'));w[:,1]=k;w[:,0]=1-k;P.poe(v,n,t,cor(v,ao,1),(i,w))
    for s in (-1,1): bolaS(O,(s*.082,1.236,-.572),.031,(.03,.015,.01),S,'cabeca');bolaS(O,(s*.104,1.25,-.584),.009,(1,1,1),S,'cabeca',6,5)
    fecha('corca',[P,O],S,PQ)
def javali():
    S=[('peito',(0,.68,-.08),(0,.7,-.34),.24),('quadril',(0,.64,.14),(0,.62,.42),.2),('pesc',(0,.7,-.42),(0,.68,-.56),.18),('cabeca',(0,.68,-.6),(0,.52,-1.0),.1),('rabo',(0,.7,.6),(0,.5,.7),.03)]
    for l,s in (('E',-1),('D',1)): S+=[('fc'+l,(.17*s,.5,-.32),(.17*s,.26,-.32),.07),('fb'+l,(.17*s,.24,-.32),(.17*s,.03,-.34),.05),('tc'+l,(.16*s,.52,.4),(.17*s,.28,.46),.09),('tb'+l,(.17*s,.25,.47),(.17*s,.03,.42),.05),('or'+l,(.12*s,.86,-.6),(.2*s,1.0,-.56),.04)]
    P,O=Pv(),Pv();P.alvo=7800
    def f(p):
        q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);d=eli(p,(0,.62,.12),(.26,.27,.46));d=su(d,eli(p,(0,.68,-.24),(.275,.33,.3)),.1);d=su(d,eli(p,(0,.62,.4),(.23,.24,.24)),.08);d=su(d,cap(p,(0,.7,-.36),(0,.68,-.6),.25,.18),.08)
        d=su(d,cap(q,(.17,.56,-.31),(.17,.28,-.32),.115,.065),.05);d=su(d,cap(q,(.17,.27,-.32),(.17,.08,-.32),.055,.045),.02);d=su(d,eli(q,(.17,.04,-.345),(.05,.045,.065)),.01)
        d=su(d,cap(q,(.15,.58,.4),(.17,.36,.42),.16,.08),.05);d=su(d,cap(q,(.17,.34,.42),(.17,.25,.48),.07,.05),.03);d=su(d,cap(q,(.17,.25,.48),(.17,.08,.43),.05,.044),.02);d=su(d,eli(q,(.17,.04,.405),(.05,.045,.065)),.01);return d
    def c(p):
        q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);d=eli(p,(0,.7,-.64),(.17,.185,.19));d=su(d,cap(p,(0,.66,-.72),(0,.54,-1.0),.125,.075),.07);d=su(d,eli(q,(.1,.6,-.72),(.07,.09,.1)),.04);a=eli(p,(0,.525,-1.045),(.088,.08,.03));d=su(d,a,.015);d=ss(d,eli(q,(.034,.528,-1.08),(.016,.024,.02)),.006);d=ss(d,cap(q,(0,.455,-1.02),(.085,.5,-.84),.007,.006),.01);d=su(d,cap(q,(.09,.77,-.77),(.13,.76,-.7),.03,.03),.02);d=ss(d,eli(q,(.125,.725,-.76),(.02,.022,.026)),.01)
        o=cap(q,(.11,.83,-.6),(.16,.93,-.58),.035,.055);o=su(o,cap(q,(.16,.93,-.58),(.21,1.05,-.55),.055,.008),.02);o=np.maximum(o,np.abs(p[...,2]+.59-(p[...,1]-.83)*.15)-.024);o=ss(o,cap(q,(.13,.87,-.625),(.19,1.0,-.6),.016,.022),.012);return su(d,o,.02)
    CA,ES,CL=rgb(0x6a4a32),rgb(0x2a1c14),rgb(0xa8845e)
    def cor(v,ao,cab):
        y,x,z=v[:,1],np.abs(v[:,0]),v[:,2];k=mix(np.broadcast_to(CA,v.shape),ES,ms(v,17,13)*.5)
        if not cab: k=mix(k,ES,np.maximum(cl((y-.82)/.08)*.8,cl((.34-y)/.12)*.85));k=mix(k,CL,cl((.5-y)/.08)*(y>.36)*(x<.16)*.6)
        else: k=mix(k,CL,cl((-.8-z)/.1)*cl((.62-y)/.05)*.6);k=mix(k,rgb(0x8a5a50),cl((-1.045-z)/.01));k=mix(k,ES,cl((y-.95)/.06));k=mix(k,rgb(0x9a6a58),(z<-.6+(y-.83)*.15)*cl((y-.86)/.03)*(x>.1)*.6)
        return k*(cl(ao)**.8)[:,None]
    v,n,t,ao=malha(f,(-.36,.0,-.78),(.36,1.1,.72),.02);C=cor(v,ao,0);P.poe(v,n,t,C,pesa(v,[s if s[0] not in('cabeca','orE','orD') else (s[0],(0,9,0),(0,9.1,0),.01) for s in S]));mechas(P,S,v,n,C,520,.1,.016,.35,sel=(v[:,1]>.45))
    R=np.random.default_rng(2)
    for z in np.linspace(-.66,.36,46): # crina em pé no lombo
        h=.2*np.sin(np.pi*cl((z+.75)/1.25))**.7;yb=.9 if z<-.45 else 1.0 if z<.0 else .96-max(0,z-.05)*.35
        for s in (-1,0,1): a=A([s*.03+R.normal(0,.008),yb-.05,z]);ponta(P,[a,a+A([s*.012,h*.6,.05]),a+A([s*.02+R.normal(0,.012),h+R.normal(0,.02),.15])],.02,S,lambda v:pesa(v*A([1,0,1])+A([0,.72,0]),[q for q in S if q[0] in('peito','quadril','pesc')]) if False else um(v,S,'pesc' if z<-.42 else 'peito' if z<.05 else 'quadril'),ES*(1.1+R.random()*.8),4,4)
    ponta(P,[(0,.72,.6),(0,.66,.7),(0,.52,.72),(0,.44,.7)],.022,S,'rabo',ES,6,5)
    for i in range(7): ponta(P,[(0,.47,.7),(R.normal(0,.02),.4,.71),(R.normal(0,.03),.33,.7+R.normal(0,.02))],.012,S,'rabo',ES,4,4)
    v,n,t,ao=malha(c,(-.28,.38,-1.12),(.28,1.1,-.42),.0155);C=cor(v,ao,1);i,w=um(v,S,'cabeca');k=cl((v[:,1]-.86)/.03);nm=[s[0] for s in S];i[:,1]=np.where(v[:,0]<0,nm.index('orE'),nm.index('orD'));w[:,1]=k;w[:,0]=1-k;P.poe(v,n,t,C,(i,w))
    for s in (-1,1):
        bolaS(O,(s*.122,.727,-.768),.021,(.06,.02,.008),S,'cabeca');bolaS(O,(s*.136,.735,-.78),.006,(1,1,1),S,'cabeca',6,5)
        ponta(O,[(s*.075,.5,-.93),(s*.125,.54,-.965),(s*.14,.62,-.965),(s*.125,.69,-.94)],.02,S,'cabeca',rgb(0xf0e4c4),7,6)
    fecha('javali',[P,O],S,PQ,.9)
def galinha(): # galinha do mato: corpo redondo, topete, cauda em leque
    S=[('peito',(0,.42,-.04),(0,.4,.14),.18),('pesc',(0,.52,-.18),(0,.66,-.25),.06),('cabeca',(0,.7,-.27),(0,.7,-.36),.06),('rabo',(0,.48,.24),(0,.62,.42),.06)]
    for l,s in (('E',-1),('D',1)): S+=[('as'+l,(.16*s,.48,-.06),(.2*s,.38,.18),.05),('tc'+l,(.075*s,.28,.02),(.075*s,.18,.04),.05),('tb'+l,(.075*s,.16,.05),(.075*s,.02,.0),.02)]
    P,O=Pv(),Pv();P.alvo=5600;nm=[s[0] for s in S]
    def f(p):
        q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);d=eli(p,(0,.4,.04),(.185,.18,.25));d=su(d,eli(p,(0,.43,-.12),(.15,.16,.14)),.06);d=su(d,cap(p,(0,.48,-.16),(0,.68,-.27),.1,.062),.06);d=su(d,eli(p,(0,.72,-.285),(.068,.07,.078)),.02);d=su(d,cap(p,(0,.44,.2),(0,.56,.32),.11,.05),.06);return su(d,cap(q,(.075,.28,.03),(.075,.19,.04),.065,.03),.03)
    A1,A2,A3,A4=rgb(0x7a4420),rgb(0x2a1810),rgb(0xd8a860),rgb(0x1c3a34)
    v,n,t,ao=malha(f,(-.26,.12,-.4),(.26,.82,.42),.0125);y,z=v[:,1],v[:,2];k=mix(np.broadcast_to(A1,v.shape),A2,ms(v,26,20)*.5);k=mix(k,A3,cl((y-.52)/.1)*(z<-.08)*.75);k=mix(k,A2,cl((.3-y)/.08)*.6);C=k*(cl(ao)**.8)[:,None];SW=[s for s in S if s[0][:2] not in('as','tb')];i,w=pesa(v,SW);mp=A([nm.index(s[0]) for s in SW]);P.poe(v,n,t,C,(mp[i],w))
    def pn(a,b,w,osso,c1,c2,cima,arco=.03): # uma pena: larga no meio, com risco no centro
        a,b=A(a,float),A(b,float);m=7;u=np.linspace(0,1,m);d=b-a;L=np.linalg.norm(d);d/=L;U=A(cima,float);U-=d*(U@d);U/=np.linalg.norm(U);s=np.cross(d,U);c=a+d*L*u[:,None]+U*(np.sin(u*np.pi)*arco)[:,None];W=w*np.sin(np.pi*cl(u*.86+.1))**.7
        V=np.concatenate([c-s*W[:,None],c+U*.008,c+s*W[:,None]]);t=[];[t.extend([[j*m+i,(j+1)*m+i,j*m+i+1],[(j+1)*m+i,(j+1)*m+i+1,j*m+i+1]]) for j in (0,1) for i in range(m-1)];t=A(t);k=lis(V,t)
        if (k@U).sum()<0: t=t[:,::-1];k=-k
        C=mix(np.broadcast_to(c1,(m,3)),c2,cl((u-.62)/.2));C=np.concatenate([C*.85,C*1.25,C*.85]);P.poe(V,k,t,C,um(V,S,osso))
    R=np.random.default_rng(9)
    for i in R.choice(np.where((v[:,1]>.27)&(v[:,2]<.3)&(v[:,2]>-.24)&(v[:,1]<.62))[0],210): # penas do corpo
        p,m=v[i],n[i];g=A([0,-.35,1.]);g-=m*(g@m)*.92;g/=np.linalg.norm(g);pn(p-m*.004,p+g*(.075+.03*R.random())+m*.008,.024,'pesc' if p[1]>.54 and p[2]<-.1 else 'peito',C[i]*.95,C[i]*1.0+A3*.22,m,.01)
    for l,s in (('E',-1),('D',1)):
        for j in range(4):
            for q in range(6): x=.172-.008*j+q*.0;pn((s*(x+.012),.5-j*.035-q*.004,-.1+q*.045),(s*(x+.03),.43-j*.045-q*.008,.06+q*.05+j*.012),.032,'as'+l,[A1,A2,A1*.8,A3*.7][j],[A3,A3,A2,A2][j],(s,.35,0),.014)
    for j,a in enumerate(np.linspace(-1.05,1.05,11)): pn((np.sin(a)*.04,.5,.26),(np.sin(a)*.24,.52+np.cos(a)*.27,.46-abs(a)*.03),.045,'rabo',A4*1.4 if j%2 else A2*1.4,A3 if j%2 else A1*1.3,(0,.45,-1),.03)
    for s in (-1,1):
        bolaS(O,(s*.06,.735,-.315),.014,(.03,.015,.01),S,'cabeca');bolaS(O,(s*.07,.74,-.322),.0045,(1,1,1),S,'cabeca',6,5);l='E' if s<0 else 'D'
        LA=rgb(0xc8842a);ve,ne,te=tubo(curva([(s*.075,.2,.04),(s*.075,.12,.055),(s*.075,.02,.01)],6),np.full(6,.0125),6);O.poe(ve,ne,te,LA,um(ve,S,'tb'+l))
        for dx,dz in ((-.045,-.075),(0,-.095),(.045,-.075),(0,.05)): ponta(O,[(s*.075,.022,.01),(s*.075+dx*.6,.026,.01+dz*.6),(s*.075+dx,.006,.01+dz)],.012,S,'tb'+l,LA,4,5)
        ponta(O,[(s*.02,.68,-.345),(s*.026,.65,-.35),(s*.022,.615,-.345)],.018,S,'cabeca',rgb(0xb82418),5,6)
    ponta(O,[(0,.722,-.34),(0,.72,-.385),(0,.695,-.42)],.024,S,'cabeca',rgb(0xe0a030),6,7)
    for j,(z,h) in enumerate(((-.33,.045),(-.305,.07),(-.275,.075),(-.245,.055))): ponta(O,[(0,.77,z),(0,.78+h*.6,z+.004),(0,.78+h,z+.02)],.024,S,'cabeca',rgb(0xc82a1c),5,6)
    fecha('galinha',[P,O],S,{'pesc':'peito','cabeca':'pesc','rabo':'peito',**{a+l:b+l if a=='tb' else b for l in 'ED' for a,b in (('as','peito'),('tc','peito'),('tb','tc'))}})
if __name__=='__main__':
    for f in (coelho,galinha,corca,javali): f()
    open('mod/caca.bin','wb').write(b''.join(SA));json.dump(JS,open('mod/caca.json','w'),separators=(',',':'))
