# Criaturas de duas pernas pela arte de referência do Evandro (30/12/2026): orc, goblin, troll, minotauro, ciclope e zumbi brutal.
# python3 esculpe_brutos.py [nome...] → mod/g_<nome>.bin e mod/brutos.json. Frente = +z. Grupos: 0 corpo e roupa, 1 olho aceso, 2 metal.
import sys
F=open('esculpe_feras.py').read();exec(F.split("def armadura(")[0]);exec('class Pv(Peca):'+F.split('class Pv(Peca):')[1].split('def armadura(')[0])
import os
sm=lambda a,b,v:(lambda k:k*k*(3-2*k))(np.clip((v-a)/(b-a),0,1))
LEVE=1.42 # malha mais aberta que a do rosto: criatura leve para o celular
def rui(v,e,s=0): # manchas largas, de 0 a 1
    x,y,z=(v*e).T;return .5+.25*(np.sin(x+1.7*np.sin(y*.9+s)+s)+np.sin(y*1.3+1.9*np.sin(z*1.1+s*2)+2.1*s))*np.cos(z*.8+np.sin(x*1.2)+s)
def dentes(P,pts,r,S,o,c0=0x8a7048,c1=0xe8dcb8,n=6,k=6):
    c=curva(pts,n);v,q,t=tubo(c,np.linspace(1,0,n)**.75*r+.0008,k);h=np.repeat(np.linspace(0,1,n),k)[:len(v)];P.poe(v,q,t,mix(np.broadcast_to(rgb(c0),v.shape),rgb(c1),h),um(v,S,o))
def bola(P,c,r,cor,S,o,k=12,m=9):
    L=np.linspace(-1,1,m);v,n,t=tubo(np.stack([L*0+c[0],L*0+c[1],c[2]+L*r],-1),np.sqrt(np.maximum(1-L**2,0))*r+.0003,k);P.poe(v,n,t,cor,um(v,S,o))

def pontos(f,lo,hi,h): v,n,t,ao=malha(f,lo,hi,h);return v,n
def bruto(nome,k):
    A_=k.get('alt',1.);W=k['w'];Bz=k.get('braco',1.);Pn=k.get('perna',1.);Mo=k.get('mao',1.);Co=k.get('corc',.1);Bl=k.get('barriga',0.);Cp=k.get('cp',1.);hs=k['hs'];malh=k.get('malha',.0185)*LEVE
    ox=.3*W;oy=1.5;ex,ey=ox+.13*Bz+.02,1.17;px,py=ex+.03,1.17-.33*Cp;Z=lambda y:Co*sm(1.0,1.7,np.asarray(y)) # corcunda: o tronco vai para a frente quanto mais alto
    zo=float(Z(oy))-.02;cb=A([0,k.get('cy',1.7),float(Z(1.7))+k.get('cz',.1)])
    S=[('quadril',(0,.98,0),(0,1.08,0),.2),('peito',(0,1.28,.02),(0,1.52,float(Z(1.5))),.27*W),('cabeca',tuple(cb+A([0,-.03,0])),tuple(cb+A([0,.08,.02])),.12*hs)]
    for l,s in (('E',-1),('D',1)):
        S+=[('bc'+l,(s*(ox+.03),oy-.03,zo),(s*ex,ey+.05,zo-.02),.09*Bz),('ba'+l,(s*ex,ey-.03,zo-.02),(s*px,py+.03,zo+.08),.07*Bz),('ma'+l,(s*px,py-.06,zo+.1),(s*(px-.01),py-.2,zo+.13),.05*Mo),
            ('cx'+l,(s*.13*W,.88,.0),(s*.19*W,.55,.05),.11*Pn),('ca'+l,(s*.19*W,.45,.045),(s*.2*W,.14,-.03),.08*Pn),('pe'+l,(s*.2*W,.06,-.02),(s*.215*W,.05,.14),.05*Pn)]
    P,O,M,PL=Peca(),Pv(),Pv(),Pv();X=lambda p:np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1)
    def braco(q):
        B=Bz;d=eli(q,(ox+.035,oy+.0,zo),(.125*B,.14*B,.13*B));d=su(d,cap(q,(ox+.05,oy-.06,zo),(ex,ey,zo-.02),.088*B,.07*B),.03)
        d=su(d,eli(q,(ox+.085*B+.015,oy-.17,zo+.045*B),(.058*B,.12,.05*B)),.018);d=su(d,eli(q,(ox+.09*B+.02,oy-.15,zo-.055*B),(.062*B,.14,.052*B)),.018)
        d=su(d,cap(q,(ex,ey,zo-.02),(px,py,zo+.08),.066*B,.048*Mo),.025);d=su(d,eli(q,(ex+.02,ey-.09*Cp,zo+.02),(.07*B,.12*Cp,.066*B)),.022);d=su(d,eli(q,(ex-.02,ey-.1*Cp,zo+.0),(.05*B,.11*Cp,.06*B)),.02);return d
    def mao(q):
        c=A([px,py-.07*Mo,zo+.1]);w=(q-c)/Mo;d=eli(w,(0,0,0),(.042,.072,.066));d=su(d,cap(w,(0,.07,-.01),(0,.0,0),.042,.045),.03)
        for i in range(4): # dedos fechando, como quem vai agarrar
            z=-.05+i*.035;l=1.-.12*abs(i-1.4);d=su(d,cap(w,(.012,-.05,z+.012),(.022,-.105*l,z+.02),.0205,.019),.01);d=su(d,cap(w,(.022,-.105*l,z+.02),(-.012,-.152*l,z+.028),.0185,.014),.007)
        d=su(d,cap(w,(-.01,-.005,.055),(-.035,-.055,.09),.024,.02),.015);d=su(d,cap(w,(-.035,-.055,.09),(-.05,-.1,.085),.019,.014),.008);return d*Mo
    def perna(q):
        w=W;p=Pn;d=cap(q,(.125*w,.9,.0),(.19*w,.52,.05),.13*p,.085*p);d=su(d,eli(q,(.165*w+.01,.74,.055),(.09*p,.19,.085*p)),.03);d=su(d,eli(q,(.225*w,.73,-.01),(.055*p,.2,.08*p)),.025);d=su(d,eli(q,(.12*w,.7,.03),(.06*p,.16,.075*p)),.025)
        d=su(d,eli(q,(.19*w,.49,.088),(.058*p,.06,.045*p)),.02);d=su(d,cap(q,(.19*w,.5,.045),(.2*w,.12,-.03),.078*p,.052*p),.03);d=su(d,eli(q,(.205*w,.34,-.045),(.07*p,.13,.06*p)),.025)
        if k.get('casco'): # casco fendido
            c=eli(q,(.205*w,.07,.02),(.085*p,.11,.11*p));c=np.maximum(c,.0-q[...,1]);c=ss(c,cap(q,(.205*w,.0,.2),(.205*w,.12,.12),.012,.008),.01);return su(d,c,.02)
        d=su(d,cap(q,(.2*w,.075,-.05),(.212*w,.055,.1),.062*p,.058*p),.035)
        for i in range(4): d=su(d,eli(q,(.212*w+(i-1.5)*.038*p,.036,.165+.012*(1.5-abs(i-1.2))),(.022*p,.034,.045*p)),.012)
        return np.maximum(d,.002-q[...,1])
    def tronco(p,q):
        z=p[...,2]-Z(p[...,1]);r=np.stack([p[...,0],p[...,1],z],-1);a=np.stack([q[...,0],q[...,1],z],-1);w=W
        d=eli(r,(0,.97,0),(.2*w,.14,.15));d=su(d,cap(r,(0,1.0,0),(0,1.3,-.01),.165*w+.03*Bl,.18*w),.06);d=su(d,eli(r,(0,1.36,-.02),(.285*w,.24,.2)),.07);d=su(d,eli(r,(0,1.52,-.07),(.27*w,.15,.16)),.07)
        if Bl: d=su(d,eli(r,(0,1.12,.08),(.21*w,.17,.15*Bl+.06)),.07)
        d=su(d,eli(a,(.125*w,1.44,.13),(.125*w,.095,.075)),.022);d=su(d,eli(a,(.215*w,1.34,-.06),(.075*w,.17,.11)),.045);d=su(d,cap(a,(.05,1.66,-.06),(ox-.02,oy+.07,-.03),.08,.075),.05);d=su(d,eli(r,(0,1.58,-.1),(.17*w,.15,.13)),.06) # fecha as costas, embaixo da nuca
        for i in range(4): d=su(d,eli(a,(.05*w,1.07+i*.075,.155+.012*i+(.05*Bl)),(.044*w,.034,.028)),.012)
        for i in range(3): d=su(d,eli(a,(.17*w,1.17+i*.07,.09),(.03,.022,.075)),.014) # serrátil e costela
        d=su(d,eli(a,(.12*w,.93,-.09),(.11*w,.12,.09)),.03);d=ss(d,cap(r,(0,1.55,.21),(0,1.05,.175+.05*Bl),.011,.008),.018);pass
        d=su(d,cap(p,(0,1.56,float(Z(1.56))-.02),tuple(cb+A([0,-.05*hs,-.03])),.115*k.get('pesc',1.),.085*k.get('pesc',1.)),.05);return d
    rel=k.get('relevo',0)
    def pele(p):
        q=X(p);d=su(tronco(p,q),braco(q),.04);d=su(d,perna(q),.045);d=su(d,mao(q),.018)
        if rel: d=d+rel*(np.sin(p[...,0]*31+np.sin(p[...,1]*23)*1.5)*np.sin(p[...,1]*29+np.sin(p[...,2]*27))*np.sin(p[...,2]*33+p[...,0]*9))
        return d
    L=px+.2*Mo+.05;v,n,t,ao=malha(pele,(-L,-.005,-.55),(L,1.85,.62),malh)
    def tinta(v,n,ao,cb0=None): # mistura: sombra na dobra, claro no alto do músculo, mancha, veia e sujeira
        c0,c1,c2,mc=[rgb(h) for h in k['pele']];m=rui(v,9,1.3);f=rui(v,27,4.);c=np.broadcast_to(c0,v.shape)*1.;c=mix(c,c1,np.clip(sm(.35,.95,ao)*.85+n[:,1]*.28+(m-.5)*.7,0,1));c=mix(c,c2,np.clip(n[:,1]*.75+n[:,2]*.25+(f-.5)*.9-.05,0,1)*sm(.55,1,ao)*.85)
        c=mix(c,mc,sm(.62,.8,rui(v,13,7.7))*.55);vb=np.abs(np.sin(v[:,1]*21+3*np.sin(v[:,0]*17+v[:,2]*13)));c=mix(c,mc,(vb<.09)*.16);c=mix(c,rgb(0x2a1e14),sm(.35,.0,v[:,1])*.4);return c*(.2+.92*ao**1.25)[:,None]
    P.poe(v,n,t,(k['cor'](v,n,ao,tinta) if 'cor' in k else tinta(v,n,ao)),pesa(v,S))
    # ── roupa: casca grossa em volta do corpo, na região pedida
    CO,CB,FE,FC,FR=rgb(0x4a3020),rgb(0x8a6238),rgb(0x5a5650),rgb(0xa8a298),rgb(0x7a3c1a)
    def casca(g,esp,reg,cor,osso,lo,hi,h=.016,met=0,ond=0,base=None):
        def f(p):
            b=(base or pele)(p);e=esp+(ond*np.sin(p[...,0]*60)*np.sin(p[...,1]*55+p[...,2]*40) if ond else 0);return np.maximum(np.maximum(b-e,-(b-.002)),reg(p))
        v,n,t,ao=malha(f,lo,hi,h*LEVE)
        if not len(v): return
        r1,r2=rui(v,17,2.),rui(v,41,5.);bo=sm(.02,.0,-reg(v))
        if met: c=mix(np.broadcast_to(FE*.55,v.shape),FC,np.clip(n[:,1]*.4+r2*.55+bo*.5-.1,0,1));c=mix(c,FR,sm(.5,.78,r1)*.75);c=c*(.4+.65*ao)[:,None]
        else: c=mix(np.broadcast_to(cor*.6,v.shape),cor*1.5,np.clip(r2*.7+n[:,1]*.25,0,1));c=mix(c,CB,bo*.6);c=mix(c,rgb(0x1c120c),sm(.55,.8,r1)*.6);c=c*(.4+.7*ao)[:,None]
        (M if met else g).poe(v,n,t,c,um(v,S,osso) if isinstance(osso,str) else pesa(v,S))
    if k.get('pelo'): # base grossa para as camadas de fio
        v,n,t,ao=malha(pele,(-L,.1,-.55),(L,1.85,.62),.036);c=k['pelo'](v,n,ao);PL.poe(v,n,t,c,pesa(v,S))
    R=k.get('roupa',{});yb=1.0
    if 'calca' in R: casca(P,.026,lambda p:np.maximum(np.maximum(p[...,1]-1.0,.3-p[...,1]),np.abs(p[...,0])-.45),rgb(R['calca']),None,(-.5,.27,-.35),(.5,1.03,.35),.017,0,.003)
    if 'cinto' in R:
        casca(P,.03,lambda p:np.abs(p[...,1]-yb-.01*np.sin(p[...,0]*9))-.05,CO,None,(-.45,.9,-.4),(.45,1.1,.45))
        fz=[z for z in np.linspace(.1,.45,36) if pele(A([[0,yb,z]]))[0]<0];z=(fz[-1] if fz else .2)+.034;an=np.linspace(0,6.283,9);v=[];
        def fiv(p): r=np.hypot(p[...,0],p[...,1]-yb);oc=np.maximum(r-.075,np.abs(p[...,2]-z)-.016);return su(np.minimum(oc,np.maximum(np.abs(r-.066)-.011,np.abs(p[...,2]-z-.008)-.02)),eli(p,(0,yb,z+.012),(.03,.03,.022)),.006)
        v,n,t,ao=malha(fiv,(-.1,yb-.1,z-.05),(.1,yb+.1,z+.06),.0115);r2=rui(v,60,3.);M.poe(v,n,t,mix(mix(np.broadcast_to(FE,v.shape),FC,r2),FR,sm(.55,.8,rui(v,35,8.))*.7)*(.45+.6*ao)[:,None],um(v,S,'quadril'))
    if 'saia' in R: # tiras rasgadas de couro e pano, em camadas, cada uma com sua ponta
        rg=np.random.default_rng(k.get('sem',4));co=[rgb(h) for h in R['saia']];q0=lambda a:next((r for r in np.linspace(.1,.45,60) if su(tronco(A([[np.sin(a)*r,yb-.04,np.cos(a)*r]]),A([[abs(np.sin(a)*r),yb-.04,np.cos(a)*r]])),perna(A([[abs(np.sin(a)*r),yb-.04,np.cos(a)*r]])),.045)[0]>0),.2)
        for cam,(n9,lar,cmp,fo) in enumerate(((13,.105,.24,.02),(3,.16,.44,.04),(2,.15,.4,.036))):
            for i in range(n9):
                a=(i/n9*6.283+.2) if cam==0 else ((i-1)*.42 if cam==1 else 3.14+(i-.5)*.5);r=q0(a)+fo;l=cmp*(.8+rg.random()*.4)*(1. if cam or abs(np.sin(a))>.5 else 1.);m,nn=5,8;V=[];
                for y in range(nn):
                    t9=y/(nn-1)
                    for x in range(m):
                        u=x/(m-1)-.5;aa=a+u*lar/r*2*(1-.25*t9);raio=r+.02*np.sin(t9*3)+.05*t9+.006*np.sin(u*14+i);yy=yb-.02-l*t9-(.05*rg.random() if y==nn-1 else 0)-(.05*(x%2) if y==nn-1 else 0);V.append([np.sin(aa)*raio,yy,np.cos(aa)*raio*.92])
                V=A(V);T=[]
                for y in range(nn-1):
                    for x in range(m-1): e=y*m+x;T+=[[e,e+m,e+1],[e+1,e+m,e+m+1]]
                T=A(T).astype(int);nl=lis(V,T);t9=np.repeat(np.linspace(0,1,nn),m);c=co[(i+cam)%len(co)];cc=mix(np.broadcast_to(c*.65,V.shape),c*1.5,rui(V,33,i))*(1.05-.45*t9)[:,None];cc=mix(cc,CB,(np.tile(np.arange(m),nn)%(m-1)==0)*.35)
                w=np.zeros((len(V),4));ii=np.zeros((len(V),4),int);nm=[s[0] for s in S];kd=sm(.1,.5,t9*l/.3)*.6;s9=sm(-.06,.06,V[:,0]);ii[:,0]=nm.index('quadril');ii[:,1]=nm.index('cxD');ii[:,2]=nm.index('cxE');w[:,0]=1-kd;w[:,1]=kd*s9;w[:,2]=kd*(1-s9)
                P.poe(V,nl,T,cc,(ii,w));P.poe(V-nl*.006,-nl,T[:,::-1],cc*.6,(ii,w))
    for lado in R.get('brac',()): # braçadeira
        s=1 if lado=='D' else -1;met=R.get('bmet',0);casca(P,.022,lambda p:np.maximum(np.maximum(np.abs(p[...,1]-(ey+py)/2+.015)-.115*Cp,.12-p[...,0]*s),(ex-.13*Bz)-p[...,0]*s),CO,'ba'+lado,(min(s*(ex-.16*Bz),s*L),py,zo-.2),(max(s*(ex-.16*Bz),s*L),ey+.05,zo+.25),.015,met,.0 if met else .003)
        for j in (-1,0,1):
            yy=(ey+py)/2-.015+j*.085*Cp;casca(P,.032,lambda p:np.maximum(np.abs(p[...,1]-yy)-.013,(ex-.13*Bz)-p[...,0]*s),CB*.7,'ba'+lado,(min(s*(ex-.16*Bz),s*L),yy-.05,zo-.2),(max(s*(ex-.16*Bz),s*L),yy+.05,zo+.25),.012,met)
        if met:
            for j in range(3): a=A([s*(ex+.075*Bz+.01),ey-.08-j*.08*Cp,zo+.03]);dentes(M,[a,a+A([s*.035,.004,0]),a+A([s*.075,.012,0])],.016,S,'ba'+lado,0x4a4640,0xb8b0a4,5,6)
    if 'bota' in R:
        for s,l in ((-1,'E'),(1,'D')):
            casca(P,.02,lambda p:np.maximum(np.maximum(p[...,1]-.33,.065-p[...,1]),.02-p[...,0]*s),CO*.8,'ca'+l,(min(0,s*.5),.0,-.25),(max(0,s*.5),.4,.25),.017,0,.004)
            for y0 in (.31,.22,.13): casca(P,.031,lambda p:np.maximum(np.abs(p[...,1]-y0-.02*np.sin(p[...,2]*20))-.012,.02-p[...,0]*s),CB*.6,'ca'+l,(min(0,s*.5),y0-.06,-.25),(max(0,s*.5),y0+.06,.25),.013)
    if 'joelho' in R:
        for s,l in ((-1,'E'),(1,'D')):
            c=A([s*.19*W,.49,.1*Pn+.035]);f9=lambda p:np.maximum(np.maximum(eli(p,tuple(c),(.082*Pn,.1,.045)),-eli(p,tuple(c-A([0,0,.012])),(.076*Pn,.094,.04))),c[2]-.02-p[...,2]);v,n,t,ao=malha(f9,tuple(c-.13),tuple(c+.13),.02);r=rui(v,30,2);M.poe(v,n,t,mix(mix(np.broadcast_to(FE*.6,v.shape),FC,rui(v,60,1)),FR,sm(.5,.75,r)*.7),um(v,S,'ca'+l));dentes(M,[c+A([0,0,.035]),c+A([0,.008,.055]),c+A([0,.02,.075])],.015,S,'ca'+l,0x4a4640,0xb8b0a4,5,6)
    if 'alca' in R: # correia atravessada no peito
        a9=R['alca'];nx=A([.62*a9,-.78]);casca(P,.024,lambda p:np.maximum(np.abs(p[...,0]*nx[1]*-1+(p[...,1]-1.36)*nx[0]*1.)-.032,np.maximum(np.abs(p[...,0])-ox+.0,1.03-p[...,1])),CO*1.1,'peito',(-ox-.05,1.0,-.35),(ox+.05,1.72,.5),.015,0,0,lambda p:tronco(p,X(p)))
    for lado,n9 in R.get('ombro',{}).items(): # ombreira em lâminas com cravos
        s=1 if lado=='D' else -1
        for j in range(n9):
            c=A([s*(ox+.045+j*.022),oy+.05-j*.075,zo]);r=A([.155*Bz-j*.004,.15*Bz,.17*Bz-j*.008]);f9=lambda p:np.maximum(np.maximum(eli(p,tuple(c),tuple(r)),-eli(p,tuple(c),tuple(r-.016))),np.maximum(c[1]-.045-p[...,1],-.045-(p[...,0]-c[0])*s));v,n,t,ao=malha(f9,tuple(c-.24),tuple(c+.24),.024)
            bo=sm(.03,.0,v[:,1]-c[1]+.045);cc=mix(np.broadcast_to(FE*.5,v.shape),FC,np.clip(rui(v,45,j)*.7+bo*.6-.1,0,1));cc=mix(cc,FR,sm(.48,.75,rui(v,15,3+j))*.8);M.poe(v,n,t,cc*(.45+.6*ao)[:,None],um(v,S,'bc'+lado if j else 'peito'))
            for q in np.linspace(-1.,1.,5): a=c+A([s*r[0]*.86,-.02,0])*A([np.cos(q)*1.02,1,1])+A([0,.0,np.sin(q)*r[2]*.98]);bola(M,a,.014,FC*.8,S,'bc'+lado if j else 'peito',7,6)
        for q in (-.08,.05): a=A([s*(ox+.08),oy+.05+.14*Bz,zo+q]);dentes(M,[a,a+A([s*.03,.05,0]),a+A([s*.07,.09,0])],.026,S,'peito',0x4a4640,0xc0b8ac,6,7)
    k['cab'](P,O,M,S,cb,hs,tinta,k)
    if 'extra' in k: k['extra'](P,O,M,S,dict(pele=pele,ox=ox,oy=oy,zo=zo,px=px,py=py,Mo=Mo,cb=cb,hs=hs,Z=Z,tinta=tinta,W=W))
    pais={'peito':'quadril','cabeca':'peito',**{a+l:b+(l if b not in('peito','quadril') else '') for l in 'ED' for a,b in (('bc','peito'),('ba','bc'),('ma','ba'),('cx','quadril'),('ca','cx'),('pe','ca'))}};grava0(nome,[P,O,M]+([PL] if k.get('pelo') else []),S,pais)
def grava0(nome,ps,S,pais):
    o=b''.join(p.sai() for p in ps);open(f"mod/g_{'orcb' if nome=='orc' else nome}.bin",'wb').write(o);nm=[s[0] for s in S];JS[nome]=[[s[0],[round(float(q),3) for q in s[1]],nm.index(pais[s[0]]) if s[0] in pais else -1] for s in S];print(nome,len(o)//1024,'KB',[p.k for p in ps])
def rosto(P,O,M,S,u,hs,tinta,h,olhos,cores=None,m=.0122,lim=(.34,.26,.3)):
    f=lambda p:(lambda w:h(np.stack([np.abs(w[...,0]),w[...,1],w[...,2]],-1),w)*hs)((p-u)/hs)
    v,n,t,ao=malha(f,tuple(u-A(lim)*hs),tuple(u+A(lim)*hs),m*hs**.6);w=(v-u)/hs;c=tinta(v,n,ao)
    for e in olhos: c=mix(c,rgb(0x120a08),sm(1.7,.8,np.linalg.norm((np.stack([np.abs(w[:,0]),w[:,1],w[:,2]],-1)-A(e[:3]))/A([e[3]*1.5,e[3]*1.2,e[3]*2.4]),axis=1))*.85)
    if cores is not None: c=cores(c,w,n,ao)
    P.poe(v,n,t,c,um(v,S,'cabeca'))
    for x,y,z,r,cor in olhos:
        for s in ((-1,1) if x else (1,)): p=u+A([x*s,y,z])*hs;bola(O,p,r*hs,rgb(cor),S,'cabeca');bola(P,p+A([-s*x*.02,0,r*.62])*hs,r*.45*hs,rgb(0x0a0504),S,'cabeca',8,6)
boca=lambda c,w,n,ao,y,rx,ry,z:mix(c,rgb(0x3a0c0a),sm(1.15,.75,np.hypot(w[:,0]/rx,(w[:,1]-y)/ry))*(w[:,2]>z)*.95)

def cab_orc(P,O,M,S,u,hs,tinta,k):
    def h(q,w):
        d=eli(w,(0,.035,-.015),(.098,.115,.118));d=su(d,eli(w,(0,-.045,.03),(.092,.08,.085)),.03);d=su(d,cap(q,(.004,.042,.106),(.082,.068,.066),.026,.018),.014);d=su(d,eli(q,(.068,-.012,.066),(.032,.026,.032)),.016)
        d=su(d,cap(w,(0,.035,.1),(0,-.02,.128),.013,.022),.012);d=su(d,eli(q,(.022,-.026,.118),(.017,.014,.018)),.008);d=su(d,eli(w,(0,-.1,.05),(.094,.044,.076)),.022);d=su(d,eli(w,(0,-.115,.1),(.05,.03,.034)),.016);d=su(d,eli(q,(.07,-.085,.03),(.034,.045,.05)),.016)
        d=ss(d,cap(q,(0,-.062,.14),(.062,-.07,.094),.0095,.007),.008);d=ss(d,eli(q,(.038,.028,.108),(.024,.015,.022)),.009);d=ss(d,eli(q,(.02,-.037,.136),(.007,.006,.012)),.004)
        e=cap(q,(.09,.01,-.01),(.18,.075,-.05),.03,.004);e=ss(e,cap(q,(.1,.012,.012),(.165,.064,-.026),.018,.003),.01);return su(d,e,.014)
    rosto(P,O,M,S,u,hs,tinta,h,[(.038,.021,.0985,.0092,0xff9a1a)],lambda c,w,n,ao:boca(c,w,n,ao,-.065,.07,.012,.08))
    for s in (-1,1):
        a=u+A([s*.044,-.082,.112])*hs;dentes(P,[a,a+A([s*.008,.03,.018])*hs,a+A([s*.006,.066,.014])*hs],.0135*hs,S,'cabeca')
        for x in (.012,.027): a=u+A([s*x,-.075,.128])*hs;dentes(P,[a,a+A([0,.012,.003])*hs,a+A([0,.021,.002])*hs],.006*hs,S,'cabeca',n=5,k=6)
    # rabo de cavalo preto
    v=[]
    for i in range(16):
        g=np.random.default_rng(i);a=u+A([(g.random()-.5)*.05,.135+(g.random())*.02,-.035+(g.random()-.5)*.05])*hs;x=(g.random()-.5)*.14;c=curva([a-A([0,.03,0])*hs,a+A([x*.3,.055,-.05])*hs,a+A([x*.8,.02,-.15])*hs,a+A([x,-.16-g.random()*.1,-.19])*hs],10);w,n,t=tubo(c,np.sin(np.linspace(.25,3.1,10))**.6*.017*hs+.001,6);P.poe(w,n,t,mix(np.broadcast_to(rgb(0x0e0b0b),w.shape),rgb(0x4a3c34),rui(w,70,i)*.6),um(w,S,'cabeca'))
    w,n,t=tubo(np.stack([np.cos(np.linspace(0,6.283,14))*.036*hs+u[0],np.full(14,u[1]+.128*hs),np.sin(np.linspace(0,6.283,14))*.036*hs+u[2]-.035*hs],-1),np.full(14,.011*hs),6);M.poe(w,n,t,rgb(0x8a7a5a),um(w,S,'cabeca'))
def dfil(P,S,u,hs,y,z,rx,n,l,s0=1,r=.0062): # fileira de dentes
    for a in np.linspace(-1,1,n): c=u+A([np.sin(a*1.15)*rx,y,z-(1-np.cos(a*1.15))*rx*.9])*hs;q=l*(1.6 if abs(abs(a)-.6)<.2 else 1);dentes(P,[c,c+A([0,s0*q*.5,.002])*hs,c+A([0,s0*q,0])*hs],r*hs*(1.35 if q>l else 1),S,'cabeca',n=5,k=6)
def cab_goblin(P,O,M,S,u,hs,tinta,k):
    def h(q,w):
        d=eli(w,(0,.04,-.02),(.088,.1,.11));d=su(d,eli(w,(0,-.03,.035),(.072,.08,.078)),.03);d=su(d,cap(q,(.004,.034,.098),(.076,.066,.06),.02,.014),.012);d=su(d,eli(q,(.06,-.006,.066),(.026,.024,.03)),.014)
        d=su(d,cap(w,(0,.03,.1),(0,-.018,.165),.012,.018),.012);d=su(d,cap(w,(0,-.018,.165),(0,-.044,.172),.017,.009),.01);d=su(d,eli(q,(.017,-.026,.138),(.012,.012,.016)),.008)
        d=su(d,cap(w,(0,-.12,.03),(0,-.135,.085),.05,.028),.024);d=ss(d,eli(w,(0,-.078,.118),(.046,.026,.05)),.01);d=ss(d,eli(q,(.034,.018,.102),(.02,.013,.02)),.008)
        for i in range(3): d=ss(d,cap(w,(-.045,.085+i*.02,.09-i*.02),(.045,.085+i*.02,.09-i*.02),.0035,.0035),.007)
        e=cap(q,(.075,.02,-.02),(.3,.09,-.085),.052,.003);e=np.maximum(e,np.abs(q[...,2]+.02+(q[...,0]-.075)*.29)-.014);e=ss(e,cap(q,(.095,.022,.0),(.26,.078,-.055),.034,.003),.008);return su(d,e,.014)
    rosto(P,O,M,S,u,hs,tinta,h,[(.033,.014,.0935,.0088,0xffb020)],lambda c,w,n,ao:mix(boca(c,w,n,ao,-.078,.046,.024,.07),rgb(0x8a3a28),sm(.1,.14,np.abs(w[:,0]))*sm(.0,.4,n[:,2])*.75),lim=(.36,.26,.32))
    dfil(P,S,u,hs,-.058,.134,.036,7,.017,-1);dfil(P,S,u,hs,-.1,.124,.033,6,.015,1)
def cab_troll(P,O,M,S,u,hs,tinta,k):
    def h(q,w):
        d=eli(w,(0,.03,-.02),(.1,.105,.115));d=su(d,eli(w,(0,-.05,.035),(.1,.08,.085)),.03);d=su(d,cap(q,(.0,.04,.108),(.084,.05,.066),.032,.022),.014);d=su(d,eli(q,(.07,-.02,.066),(.034,.03,.034)),.014)
        d=su(d,cap(w,(0,.03,.108),(0,-.022,.14),.018,.03),.012);d=su(d,eli(q,(.03,-.03,.122),(.02,.016,.02)),.008);d=su(d,eli(w,(0,-.105,.06),(.1,.044,.08)),.02);d=su(d,eli(w,(0,-.118,.115),(.06,.028,.032)),.014)
        d=ss(d,cap(q,(0,-.07,.15),(.074,-.08,.09),.009,.006),.008);d=ss(d,eli(q,(.04,.016,.11),(.022,.012,.022)),.008);d=ss(d,eli(q,(.022,-.036,.146),(.009,.007,.012)),.004)
        e=eli(q,(.12,.0,-.03),(.03,.055,.02));e=ss(e,eli(q,(.118,.0,-.012),(.016,.036,.012)),.008);return su(d,e,.014)
    rosto(P,O,M,S,u,hs,tinta,h,[(.039,.011,.101,.0085,0xffc850)],lambda c,w,n,ao:boca(c,w,n,ao,-.074,.075,.011,.08))
    for s in (-1,1): a=u+A([s*.045,-.088,.124])*hs;dentes(P,[a,a+A([s*.004,.022,.012])*hs,a+A([s*.004,.042,.01])*hs],.012*hs,S,'cabeca')
def cab_touro(P,O,M,S,u,hs,tinta,k):
    def h(q,w):
        d=eli(w,(0,.03,-.01),(.1,.1,.11));d=su(d,cap(w,(0,.0,.05),(0,-.085,.175),.084,.06),.035);d=su(d,eli(w,(0,-.09,.185),(.064,.05,.045)),.02);d=su(d,cap(w,(0,.05,.09),(0,-.055,.2),.032,.034),.02);d=su(d,cap(q,(.03,.044,.088),(.092,.062,.05),.022,.018),.014)
        d=su(d,cap(w,(0,-.07,.02),(0,-.14,.13),.05,.036),.024);d=ss(d,cap(q,(0,-.128,.205),(.052,-.118,.12),.007,.005),.007);d=ss(d,eli(q,(.032,-.078,.216),(.014,.012,.02)),.007);d=ss(d,eli(q,(.062,.02,.088),(.02,.014,.022)),.008)
        e=cap(q,(.1,.03,-.02),(.2,-.005,-.06),.026,.006);e=ss(e,cap(q,(.115,.028,.004),(.18,.002,-.03),.014,.003),.008);return su(d,e,.014)
    rosto(P,O,M,S,u,hs,tinta,h,[(.064,.016,.084,.0095,0xff5a1a)],lambda c,w,n,ao:mix(c,rgb(0x2a1a14),sm(.17,.215,w[:,2])*sm(-.02,-.06,w[:,1])*.85),lim=(.3,.26,.34))
    for s in (-1,1):
        c=curva([u+A([s*x,y,z])*hs for x,y,z in ((.06,.08,-.01),(.17,.1,-.02),(.29,.115,.02),(.375,.19,.07),(.4,.3,.09))],18);v,n,t=tubo(c,np.linspace(1,0,18)**.6*.047*hs+.001,12,.05);h9=np.repeat(np.linspace(0,1,18),12);P.poe(v,n,t,mix(mix(np.broadcast_to(rgb(0x3a2a1c),v.shape),rgb(0xb09468),sm(.05,.6,h9)),rgb(0xefe2c0),sm(.7,1,h9))*(.75+.4*rui(v,40,3))[:,None],um(v,S,'cabeca'))
    an=np.linspace(0,6.283,16);v,n,t=tubo(np.stack([u[0]+np.cos(an)*.026*hs,u[1]+(-.112+np.sin(an)*.026)*hs,np.full(16,u[2]+.224*hs)],-1),np.full(16,.0062*hs),7);M.poe(v,n,t,rgb(0xb8944a),um(v,S,'cabeca'))
def cab_ciclope(P,O,M,S,u,hs,tinta,k):
    def h(q,w):
        d=eli(w,(0,.045,-.02),(.1,.115,.115));d=su(d,eli(w,(0,-.03,.03),(.085,.08,.08)),.03);d=su(d,cap(q,(0,.112,.076),(.066,.07,.076),.021,.02),.014);d=su(d,cap(q,(0,.002,.1),(.056,.03,.084),.013,.013),.012);d=ss(d,eli(w,(0,.056,.118),(.05,.042,.04)),.01)
        d=su(d,eli(q,(.062,-.026,.062),(.03,.028,.034)),.014);d=su(d,cap(w,(0,-.004,.1),(0,-.036,.122),.012,.022),.012);d=su(d,eli(q,(.02,-.038,.112),(.015,.012,.016)),.007);d=su(d,cap(w,(0,-.135,.02),(0,-.15,.075),.066,.036),.026);d=ss(d,eli(w,(0,-.092,.106),(.044,.028,.05)),.01)
        e=eli(q,(.108,.0,-.02),(.026,.045,.018));e=ss(e,eli(q,(.107,.0,-.004),(.013,.028,.012)),.007);return su(d,e,.012)
    rosto(P,O,M,S,u,hs,tinta,h,[],lambda c,w,n,ao:mix(boca(c,w,n,ao,-.092,.045,.027,.07),rgb(0x3a1c18),sm(1.25,.9,np.hypot(w[:,0]/.052,(w[:,1]-.056)/.044))*(w[:,2]>.06)*.8))
    e=u+A([0,.056,.076])*hs;bola(P,e,.038*hs,rgb(0xd8d0c0),S,'cabeca',20,16)
    for q,(f,co) in enumerate(((.026,0x2a8ae0),(.0125,0x04060a))): # íris por cima do branco
        an=np.linspace(0,6.283,20,endpoint=False);z=lambda r:np.sqrt(max(.0386**2-r*r,0))+.0006*(q+1);V=[e+A([0,0,z(0)])*hs]+[e+A([np.cos(a)*f*g,np.sin(a)*f*g,z(f*g)])*hs for g in (.55,1) for a in an];V=A(V);T=[[0,1+i,1+(i+1)%20] for i in range(20)]+[t for i in range(20) for t in ([1+i,21+i,21+(i+1)%20],[1+i,21+(i+1)%20,1+(i+1)%20])];N=(V-e)/np.linalg.norm(V-e,axis=1,keepdims=True);(P if q else O).poe(V,N,T,rgb(co)*np.linspace(1.3,.5,len(V))[:,None],um(V,S,'cabeca'))
    dfil(P,S,u,hs,-.07,.128,.034,7,.013,-1,.0075);dfil(P,S,u,hs,-.116,.112,.032,6,.013,1,.0075)
def cab_zumbi(P,O,M,S,u,hs,tinta,k):
    def h(q,w):
        d=eli(w,(0,.045,-.025),(.092,.105,.112));d=su(d,eli(w,(0,-.03,.025),(.07,.08,.075)),.026);d=su(d,cap(q,(.006,.038,.09),(.072,.058,.058),.018,.014),.012);d=su(d,eli(q,(.06,-.012,.058),(.022,.018,.028)),.01);d=ss(d,eli(q,(.062,-.055,.04),(.02,.03,.03)),.02)
        d=su(d,cap(w,(0,.02,.092),(0,-.02,.106),.01,.014),.01);d=ss(d,eli(q,(.009,-.024,.118),(.007,.012,.014)),.005);d=su(d,cap(w,(0,-.14,.015),(0,-.152,.07),.056,.032),.026);d=ss(d,eli(w,(0,-.092,.1),(.04,.036,.05)),.01);d=ss(d,eli(q,(.034,.018,.094),(.022,.017,.024)),.009)
        e=eli(q,(.098,.0,-.02),(.018,.036,.014));return su(d,e,.01)
    rosto(P,O,M,S,u,hs,tinta,h,[(.034,.017,.081,.0088,0xfff2a0)],lambda c,w,n,ao:boca(c,w,n,ao,-.092,.042,.036,.06))
    dfil(P,S,u,hs,-.062,.12,.032,7,.014,-1,.006);dfil(P,S,u,hs,-.124,.106,.03,6,.014,1,.006)
def musgo(P,O,M,S,G): # tufos de musgo nos ombros, cabeça, braços e quadril: folhinhas em camadas, caindo
    f=G['pele'];r=np.random.default_rng(6);u,hs,ox,oy,zo=G['cb'],G['hs'],G['ox'],G['oy'],G['zo']
    X9=lambda p:np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);on=lambda p:.014*np.sin(p[...,0]*38+np.sin(p[...,2]*31))*np.sin(p[...,1]*34+p[...,2]*22)
    def al(p): q=X9(p);g=np.maximum(np.minimum(f(p),eli(p,tuple(u),(.112*hs,.128*hs,.13*hs)))-.034,-(f(p)-.0)*.0-9);z=np.minimum(np.minimum(eli(q,(ox*.8,oy+.2,zo-.07),(.36,.2,.27)),eli(p,tuple(u+A([0,.12,-.05])*hs),(.11*hs,.07*hs,.12*hs))),eli(q,(G['px']-.0,G['py']+.24,G['zo']+.0),(.17,.1,.17)));return np.maximum(g,z)+on(p)
    v,n,t,ao=malha(al,(-1.,.7,-.7),(1.,2.05,.7),.036);P.poe(v,n,t,mix(mix(np.broadcast_to(rgb(0x1e2e0a),v.shape),rgb(0x5a7a1c),np.clip(ao*.8+n[:,1]*.4-.2,0,1)),rgb(0xa8ae3a),sm(.55,.85,rui(v,24,3))*.7)*(.35+.7*ao)[:,None],pesa(v,S));vm,nm=v,n;v,n=pontos(f,(-.95,.3,-.6),(.95,1.85,.6),.05);u,hs=G['cb'],G['hs'];x,y=np.abs(v[:,0]),v[:,1];w=(n[:,1]>.12)&((y>1.42)|((x>.5)&(y>.98)&(y<1.22))|((y>.9)&(y<1.02)))|((y>1.3)&(n[:,2]<-.35))|((y>.86)&(y<1.02)&(n[:,1]>-.3)&(x<.4))
    v,n=v[w],n[w];hv=u+np.stack([r.normal(0,.075,90),.11+r.random(90)*.03,-.04+r.normal(0,.055,90)],-1)*hs;hn=(hv-u)/np.linalg.norm(hv-u,axis=1,keepdims=True);v,n=np.concatenate([v,hv]),np.concatenate([n,hn]);ii=r.choice(len(vm),1500);v,n=np.concatenate([v[::3],vm[ii]]),np.concatenate([n[::3],nm[ii]]);W=[0x2c4410,0x4f6e18,0x8a9a28,0x3a5414]
    for i in r.choice(len(v),1300):
        p,m=v[i]+r.normal(0,.02,3),n[i];d=m*.35+A([0,-.95,0])+r.normal(0,.3,3);d/=np.linalg.norm(d);l=.028+r.random()*.034;s=np.cross(d,m);s/=np.linalg.norm(s)+1e-9;b=.008+r.random()*.007;c=rgb(W[r.integers(4)])*(.7+r.random()*.7);b0=p+m*.004;V=A([b0-s*b*.4,b0+s*b*.4,b0+d*l*.55+m*.02-s*b,b0+d*l*.55+m*.02+s*b,b0+d*l+m*.004]);t=A([[0,1,2],[1,3,2],[2,3,4]]);k=lis(V,t)
        if (k@m).sum()<0: t=t[:,::-1];k=-k
        P.poe(V,(k+m*1.5)/np.linalg.norm(k+m*1.5,axis=1,keepdims=True),t,c*A([.5,.5,.95,.95,1.35])[:,None],pesa(V,S))
def cabo(P,M,S,G,l0,l1,r0,r1,cor=0x5a3a20): # arma na mão direita: cabo passa pela palma e vai para a frente
    c=A([-G['px'],G['py']-.09*G['Mo'],G['zo']+.1]);v,n,t=tubo(np.stack([np.full(14,c[0]),np.linspace(0,0,14)+c[1],np.linspace(c[2]-l0,c[2]+l1,14)],-1),np.linspace(r0,r1,14),10,.05);P.poe(v,n,t,mix(np.broadcast_to(rgb(cor)*.55,v.shape),rgb(cor)*1.6,rui(v,30,4)),um(v,S,'maE'));return c
def clava(P,O,M,S,G):
    c=cabo(P,M,S,G,.24,.6,.032,.05);e=c+A([0,0,.78]);r=np.random.default_rng(2);nos=[(e+r.normal(0,.075,3)*A([1,1,1.5]),.05+r.random()*.035) for _ in range(12)]
    def f(p):
        d=cap(p,tuple(c+A([0,0,.45])),tuple(e+A([0,0,.12])),.055,.135)
        for a,b in nos: d=su(d,eli(p,tuple(a),(b,b,b)),.018)
        return d+.008*np.sin(np.arctan2(p[...,0]-c[0],p[...,1]-c[1])*13+p[...,2]*9)
    v,n,t,ao=malha(f,tuple(c+A([-.32,-.32,.3])),tuple(c+A([.32,.32,1.15])),.027);P.poe(v,n,t,mix(mix(np.broadcast_to(rgb(0x2c1a0c),v.shape),rgb(0x8a5a30),np.clip(rui(v,30,2)*.8+ao*.4-.2,0,1)),rgb(0xc89a5a),sm(.6,.9,rui(v,55,6))*.5)*(.3+.75*ao)[:,None],um(v,S,'maE'))
    for a,b in nos[:9]: m=(a-e)*A([1,1,.6]);m/=np.linalg.norm(m)+1e-9;q=a+m*b*.8;dentes(M,[q,q+m*.04,q+m*.085],.018,S,'maE',0x4a4640,0xc0b8ac,5,6)
def machado(P,O,M,S,G):
    c=cabo(P,M,S,G,.3,.82,.028,.03);z0=c[2]+.7
    def f(p): # lâmina larga em meia-lua para baixo, bico atrás
        x,y,z=p[...,0]-c[0],p[...,1]-c[1],p[...,2]-z0;g=np.clip(-y/.36,0,1);d=np.maximum(np.hypot(y+.06,z)-.34,-(np.hypot(y-.05,z-.33)-.2));d=np.maximum(d,-(np.hypot(y-.05,z+.33)-.2));d=np.maximum(d,y-.05);d=np.maximum(d,np.abs(x)-(.034*(1-g)+.004));b=cap(p,tuple(c+A([0,.03,.7])),tuple(c+A([0,.19,.74])),.038,.006);b=su(b,np.maximum(np.maximum(np.abs(x)-.05,np.abs(y)-.055),np.abs(z)-.07),.01);return np.minimum(d,b)
    v,n,t,ao=malha(f,tuple(c+A([-.09,-.45,.3])),tuple(c+A([.09,.25,1.1])),.019);y=c[1]-v[:,1];fio=sm(.3,.375,np.hypot(y-.06,v[:,2]-z0));C=mix(mix(np.broadcast_to(rgb(0x3a3834),v.shape),rgb(0x8c8a84),rui(v,28,3)),rgb(0x6a3a1c),sm(.55,.8,rui(v,15,9))*.6);M.poe(v,n,t,mix(C,rgb(0xd8d6d0),fio),um(v,S,'maE'))
def pelo_mino(v,n,ao): k=rui(v,10,2);return mix(mix(np.broadcast_to(rgb(0x241610),v.shape),rgb(0x5e4028),k),rgb(0x96703e),sm(.6,.9,rui(v,19,5))*.4)
def cor_mino(v,n,ao,t): c=t(v,n,ao);k=np.clip(sm(.75,.6,v[:,1])+sm(1.6,1.72,v[:,1]),0,1);c=mix(c,pelo_mino(v,n,ao)*(.4+.6*ao)[:,None],k);return mix(c,rgb(0x15110f)*(.8+n[:,1:2]),sm(.16,.13,v[:,1]))
def ferida(v,n,ao,t): c=t(v,n,ao);r=rui(v,16,11.);c=mix(c,rgb(0x5a1a16),sm(.7,.86,r)*.75);c=mix(c,rgb(0x34382a),sm(.5,.8,rui(v,8,3.3))*.6);return mix(c,rgb(0x2a1a16),sm(.6,.75,rui(v,33,1.3))*.35)
CR={'orc':dict(w=1.18,braco=1.22,perna=1.16,mao=1.28,corc=.12,hs=1.02,cz=.12,cy=1.72,pesc=1.15,pele=(0x26340f,0x5f7430,0xaeb060,0x7a5a34),cab=cab_orc,roupa=dict(cinto=1,calca=0x241c18,saia=(0x4a3424,0x2c221c,0x5e4630),brac='ED',bmet=1,bota=1,joelho=1,alca=1,ombro={'E':3})),
'goblin':dict(w=.86,braco=.82,perna=.86,mao=1.12,corc=.2,hs=1.2,cz=.17,cy=1.62,pesc=.8,pele=(0x32400e,0x74852c,0xb8c060,0x5a4a1c),cab=cab_goblin,roupa=dict(cinto=1,saia=(0x4a3424,0x5e4630,0x3a2a1c),brac='ED',bota=1,alca=1),malha=.0165),
'troll':dict(w=1.36,braco=1.5,perna=1.36,mao=1.75,corc=.24,hs=1.12,cz=.2,cy=1.62,pesc=1.3,barriga=.3,cp=1.16,relevo=.0045,pele=(0x34372c,0x74786a,0xb4b6a0,0x4c4e30),cab=cab_troll,roupa=dict(saia=(0x3a4418,0x2c3414,0x4a4a20)),extra=musgo,malha=.021,sem=9),
'minotauro':dict(w=1.22,braco=1.24,perna=1.22,mao=1.25,corc=.18,hs=1.22,cz=.17,cy=1.71,pesc=1.45,casco=1,pele=(0x241710,0x5c4330,0x9c7c58,0x3a281c),cor=cor_mino,cab=cab_touro,pelo=pelo_mino,roupa=dict(cinto=1,saia=(0x4a3424,0x5e4630,0x33241a),brac='ED',alca=1,ombro={'E':2}),extra=machado),
'ciclope':dict(w=1.28,braco=1.32,perna=1.2,mao=1.36,corc=.14,hs=1.06,cz=.13,cy=1.74,pesc=1.1,barriga=.35,pele=(0x44302a,0x967a62,0xd6b896,0x5e4034),cab=cab_ciclope,roupa=dict(cinto=1,saia=(0x4a3424,0x5e4630,0x33241a),brac='ED',bota=1,alca=1),extra=clava,malha=.0195),
'zumbib':dict(w=1.3,braco=1.36,perna=1.18,mao=1.5,corc=.26,hs=1.0,cz=.2,cy=1.62,pesc=1.0,cp=1.08,pele=(0x2c2824,0x7c7466,0xc2b8a4,0x4e2a22),cor=ferida,cab=cab_zumbi,roupa=dict(cinto=1,saia=(0x2c2620,0x443a30,0x382c22),brac='ED',bota=1),malha=.0195,sem=7)}
if __name__=='__main__':
    ARQ='mod/brutos.json';JS=json.load(open(ARQ)) if os.path.exists(ARQ) else {}
    for n in (sys.argv[1:] or CR): bruto(n,CR[n])
    json.dump(JS,open(ARQ,'w'))
