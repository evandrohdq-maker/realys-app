# Medusa e Harpia pela arte de referência do Evandro (30/12/2026): python3 esculpe_monstras.py → mod/g_medusa.bin, g_harpia.bin e mod/monstras.json. Frente = +z.
F9=open('esculpe_brutos.py').read();exec(F9.split("if __name__")[0]);JS={}
def dama(P,S,cb,k): # tronco e braços de mulher guerreira, magra e forte; devolve a forma
    X=lambda p:np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);ox,oy=k['ox'],k['oy'];ex,ey,ez,px,py,pz=k['cot']+k['pul']
    def tr(p):
        q=X(p);y=k['y0'];d=cap(p,(0,y,k['z0']),(0,y+.2,k['z0']*.6),.125,.1);d=su(d,eli(p,(0,y+.36,.0),(.155,.17,.115)),.07);d=su(d,eli(q,(.068,y+.36,.085),(.066,.066,.06)),.022);d=su(d,cap(q,(.03,oy+.07,-.02),(ox-.01,oy,-.01),.04,.045),.035);d=su(d,cap(p,(0,oy,-.01),tuple(cb+A([0,-.07,-.01])),.05,.042),.03)
        for i in range(3): d=su(d,eli(q,(.034,y+.05+i*.06,k['z0']*(1-i*.15)+.1),(.028,.026,.016)),.012)
        return ss(d,cap(p,(0,y+.24,.12),(0,y-.02,k['z0']+.125),.006,.005),.012)
    def br(q):
        d=cap(q,(ox,oy,-.01),(ex,ey,ez),.05,.036);d=su(d,eli(q,(ox+.01,oy,-.01),(.055,.06,.055)),.02);d=su(d,eli(q,((ox+ex)/2,(oy+ey)/2+.01,ez*.5+.02),(.036,.08,.036)),.02);d=su(d,cap(q,(ex,ey,ez),(px,py,pz),.037,.025),.018);d=su(d,eli(q,(ex*.75+px*.25,ey*.75+py*.25,ez*.75+pz*.25),(.04,.07,.04)),.02)
        a=A([px-ex,py-ey,pz-ez]);a/=np.linalg.norm(a);b=A([0,0,1.])-a*a[2];b/=np.linalg.norm(b);c=np.cross(a,b);o=A([px,py,pz]);d=su(d,cap(q,tuple(o),tuple(o+a*.055),.024,.028),.015)
        for i in range(4): # dedos compridos, abertos em garra
            f=(i-1.5);o1=o+a*.07+b*f*.02;m=o1+a*.06+b*f*.02+c*.012*k['gar'];e=m+a*.03+b*f*.008-c*.035*k['gar'];d=su(d,cap(q,tuple(o1),tuple(m),.0115,.0095),.008);d=su(d,cap(q,tuple(m),tuple(e),.0095,.007),.005)
        t1=o+a*.02+b*.045;d=su(d,cap(q,tuple(o+a*.01),tuple(t1),.014,.011),.01);return su(d,cap(q,tuple(t1),tuple(t1+a*.045+b*.01),.0105,.007),.006)
    def garras(M):
        a=A([px-ex,py-ey,pz-ez]);a/=np.linalg.norm(a);b=A([0,0,1.])-a*a[2];b/=np.linalg.norm(b);c=np.cross(a,b);o=A([px,py,pz])
        for s,l in ((-1,'E'),(1,'D')):
            for i in range(5):
                f=(i-1.5);e=o+a*.16+b*f*.048-c*.023*k['gar'] if i<4 else o+a*.065+b*.055;g=A([s,1,1]);dentes(M,[(e-a*.01)*g,(e+a*.03-c*.008*k['gar'])*g,(e+a*.05-c*.032*k['gar'])*g],.0085,S,'ma'+l,0x1c1410,0x6a5a4a,5,6)
    return tr,br,garras,X
def rosto_dama(P,O,M,S,u,hs,tinta,k):
    def h(q,w):
        d=eli(w,(0,.035,-.015),(.078,.095,.095));d=su(d,eli(w,(0,-.04,.025),(.058,.075,.062)),.028);d=su(d,cap(q,(.006,.034,.078),(.064,.058,.05),.014,.01),.01);d=su(d,eli(q,(.05,-.012,.052),(.018,.014,.022)),.01);d=su(d,cap(w,(0,.025,.08),(0,-.018,.096),.008,.012),.009)
        d=su(d,eli(w,(0,-.1,.056),(.026,.018,.022)),.016);d=ss(d,eli(w,(0,-.062,.09),(.028,.012+k['ab'],.03)),.007);d=su(d,cap(q,(0,-.048+k['ab']*.2,.086),(.024,-.052,.072),.0065,.004),.004);d=su(d,cap(q,(0,-.077-k['ab'],.08),(.022,-.074-k['ab']*.6,.068),.007,.004),.004)
        d=ss(d,eli(q,(.028,.014,.082),(.018,.011,.018)),.007);d=ss(d,eli(q,(.05,-.048,.044),(.014,.022,.02)),.014);e=cap(q,(.074,.01,-.01),(.125,.06,-.05),.02,.003);return su(d,e,.012)
    rosto(P,O,M,S,u,hs,tinta,h,[(.028,.0135,.071,.0088,k['olho'])],k.get('cr') and k['cr'] or (lambda c,w,n,ao:mix(mix(c,rgb(0x2a0a0c),sm(1.1,.7,np.hypot(w[:,0]/.026,(w[:,1]+.062)/(.012+k['ab'])))*(w[:,2]>.06)),rgb(k['lab']),np.exp(-((np.abs(w[:,1]+.062)-.013-k['ab'])/.006)**2)*(np.abs(w[:,0])<.026)*(w[:,2]>.06)*.7)),m=.0095,lim=(.22,.22,.22))
    dfil(P,S,u,hs,-.05,.094,.018,5,.009+k['ab']*.4,-1,.0034)
    for s in (-1,1): a=u+A([s*.014,-.05,.09])*hs;dentes(P,[a,a+A([0,-.014,.003])*hs,a+A([0,-.028,.0])*hs],.0045*hs,S,'cabeca',n=5,k=6)
def escama(v,e=1.): # desenho de escama em losango
    a=np.arctan2(v[:,0],v[:,2])
    return a
def medusa():
    u=A([0,1.86,.05]);hs=1.12
    # cauda: sobe do rolo até a cintura; ossos ao longo dela
    ce=curva([(0,1.2,.02),(0,1.0,-.03),(.02,.78,.05),(.06,.5,.2),(-.05,.22,.3),(-.36,.15,.16),(-.47,.15,-.2),(-.2,.15,-.5),(.24,.15,-.48),(.5,.15,-.14),(.42,.14,.24),(.1,.12,.5),(-.3,.1,.62),(-.66,.07,.5),(-.86,.04,.2)],70);tt=np.linspace(0,1,70);ra=np.interp(tt,[0,.08,.16,.3,.45,.62,.8,.93,1],[.1,.15,.17,.185,.178,.155,.11,.055,.008])
    nb=9;idx=np.linspace(0,69,nb+1).round().astype(int);S=[('cauda%d'%i,tuple(ce[idx[i]]),tuple(ce[idx[i+1]]),float(ra[idx[i]])*.8) for i in range(nb)][::-1]
    S+=[('quadril',(0,1.2,.01),(0,1.28,.01),.1),('peito',(0,1.4,0),(0,1.62,0),.13),('cabeca',tuple(u+A([0,-.05,0])),tuple(u+A([0,.07,0])),.1)]
    for l,s in (('E',-1),('D',1)): S+=[('bc'+l,(s*.19,1.63,-.01),(s*.33,1.42,.0),.045),('ba'+l,(s*.35,1.4,.01),(s*.47,1.27,.15),.035),('ma'+l,(s*.49,1.25,.17),(s*.55,1.18,.26),.03)]
    P,O,M=Peca(),Pv(),Pv();tr,br,garras,X=dama(P,S,u,dict(ox=.185,oy=1.63,cot=(.34,1.41,.0),pul=(.48,1.26,.16),y0=1.2,z0=.015,gar=1.4))
    pele=lambda p:su(tr(p),br(X(p)),.025);v,n,t,ao=malha(pele,(-.68,1.12,-.25),(.68,1.86,.4),.0145)
    C0,C1,C2=rgb(0x3a4028),rgb(0x8c8a68),rgb(0xd0c49c);V0,V1,V2=rgb(0x18200e),rgb(0x46542a),rgb(0x90945a)
    def esc(v,n,ao,c=None): # escama pequena subindo pela barriga, pelo lado e pelo braço
        a=np.arctan2(v[:,0],v[:,2]);z=np.sin(v[:,1]*105+0)*np.sin(np.abs(v[:,0])*120+v[:,2]*60);c=mix(mix(np.broadcast_to(V0,v.shape),V1,np.clip(.5+z*.6,0,1)),V2,sm(.4,.9,z)*.6);return c*(.35+.75*ao)[:,None]
    def tinta(v,n,ao):
        m=rui(v,14,2);c=mix(mix(np.broadcast_to(C0,v.shape),C1,np.clip(sm(.35,.95,ao)*.8+(m-.4)*.6+n[:,2]*.15,0,1)),C2,np.clip(n[:,1]*.5+n[:,2]*.3+(rui(v,30,4)-.6),0,1)*.6);return c*(.28+.85*ao)[:,None]
    c=tinta(v,n,ao);k=np.clip(sm(1.36,1.22,v[:,1])+sm(.36,.44,np.abs(v[:,0]))+sm(.62,.8,rui(v,16,6))*.6+sm(-.02,-.09,v[:,2])*.8,0,1);c=mix(c,esc(v,n,ao),k);P.poe(v,n,t,c,pesa(v,S))
    # corpete de escama e metal, fechado
    f=lambda p:np.maximum(np.maximum(tr(p)-.013,-(tr(p)-.001)),np.maximum(np.maximum(p[...,1]-1.585-.02*np.abs(np.sin(p[...,0]*30)),1.245+.012*np.sin(np.arctan2(p[...,0],p[...,2])*7)-p[...,1]),np.abs(p[...,0])-.17));v,n,t,ao=malha(f,(-.2,1.22,-.2),(.2,1.65,.22),.0125);c=mix(mix(np.broadcast_to(rgb(0x1c1a10),v.shape),rgb(0x5c5430),np.clip(.5+np.sin(v[:,1]*95)*np.sin(v[:,0]*80)*.7,0,1)),rgb(0xb89a50),sm(.03,.0,1.585-v[:,1])*.8);M.poe(v,n,t,c*(.4+.7*ao)[:,None],um(v,S,'peito'))
    for s,l in ((-1,'E'),(1,'D')): # braçadeira
        a,b=A([s*.375,1.375,.035]),A([s*.455,1.285,.13]);v,n,t=tubo(np.stack([a+(b-a)*x for x in np.linspace(0,1,7)]),A([.047,.05,.045,.048,.043,.045,.04]),12);M.poe(v,n,t,mix(np.broadcast_to(rgb(0x3a2c18),v.shape),rgb(0xa8844a),rui(v,60,2)),um(v,S,'ba'+l))
    garras(P)
    # cauda com escamas grandes em relevo e barriga clara
    k=20;m=170;cc=curva(ce,m);tm=np.linspace(0,1,m);r9=np.interp(tm,tt,ra);T9=np.gradient(cc,axis=0);T9/=np.linalg.norm(T9,axis=1,keepdims=True);ref=A([0,0,1.]);V=[];NN=[];CC=[]
    nr=A([0,0,1.])
    for i in range(m):
        b=nr-T9[i]*(nr@T9[i]);b/=np.linalg.norm(b);nr=b;a=np.cross(T9[i],b)
        baixo=A([0,-1,0]) if cc[i][1]<.4 else A([0,0,1.])
        for j in range(k):
            q=j/k*2*np.pi;d=np.cos(q)*b+np.sin(q)*a;barr=sm(.45,.8,d@(baixo-T9[i]*(baixo@T9[i])));rel=(np.abs(((i*.5+(j%2)*.5)%1)-.5)*2);rr=r9[i]*(1+(1-barr)*.05*(1-rel)+barr*.03*(i%3==0))
            V.append(cc[i]+d*rr);NN.append(d);x=.5+.5*np.sin(i*.55+np.sin(j*1.3))*np.cos(j*.9+i*.08);c=mix(mix(V0[None],V1[None],A([1-rel*.8])),V2[None],A([max(0,x-.55)*1.5*(1-rel)]));c=mix(c,mix(rgb(0x5a5638)[None],rgb(0xb0a878)[None],A([.3+.7*(i%3>0)])),A([barr*.85]));CC.append(c[0]*(.62+.5*np.clip(d[1]*.6+.5,0,1)))
    V=A(V);T=[[i*k+j,i*k+(j+1)%k,(i+1)*k+j] for i in range(m-1) for j in range(k)]+[[i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j] for i in range(m-1) for j in range(k)];T=A(T);nl=lis(V,T)
    if (nl*A(NN)).sum()<0: T=T[:,::-1];nl=-nl
    # peso da cauda por posição ao longo dela
    pos=np.repeat(np.linspace(0,nb,m),k)-.5;i0=np.clip(np.floor(pos),0,nb-1).astype(int);i1=np.clip(i0+1,0,nb-1);f1=np.clip(pos-i0,0,1);nm=[s[0] for s in S];ii=np.zeros((len(V),4),int);w=np.zeros((len(V),4));ii[:,0]=[nm.index('cauda%d'%x) for x in i0];ii[:,1]=[nm.index('cauda%d'%x) for x in i1];w[:,0]=1-f1;w[:,1]=f1;P.poe(V,nl,T,A(CC),(ii,w))
    rosto_dama(P,O,M,S,u,hs,lambda v,n,ao:mix(tinta(v,n,ao),esc(v,n,ao),np.clip(sm(.03,.07,(v[:,1]-u[1])/hs)+sm(.05,.075,np.abs(v[:,0]-u[0])/hs)*.8,0,1)),dict(ab=.014,olho=0xe8ff3a,lab=0x3a1a14))
    json_pais={'peito':'quadril','cabeca':'peito','quadril':'cauda0',**{'cauda%d'%i:'cauda%d'%(i+1) for i in range(nb-1)},**{a+l:b+(l if b!='peito' else '') for l in 'ED' for a,b in (('bc','peito'),('ba','bc'),('ma','ba'))}};grava0('medusa',[P,O,M],S,json_pais)
def pena(P,S,o,d,n,l,w,osso,co,sec=5): # pena curva: haste no meio, borda dentada
    d=A(d)/np.linalg.norm(d);n=A(n);n=n-d*(n@d);n/=np.linalg.norm(n);s=np.cross(d,n);V=[];C=[];t9=np.linspace(0,1,sec+2)
    for i,t in enumerate(t9):
        g=w*(np.sin(np.clip(t*.9+.12,0,1)*np.pi)**.55) if t<1 else 0;c=A(o)+d*l*t-n*(l*.07*t*t);V+=[c-s*g-n*g*.22,c+n*.004,c+s*g*.82-n*g*.22]
        q=co*(1.25-.75*t if t<.95 else .5);C+=[q*.75,q*1.45+.012,q*.95]
    V=A(V);T=[]
    for i in range(sec+1): a=i*3;T+=[[a,a+1,a+3],[a+1,a+4,a+3],[a+1,a+2,a+4],[a+2,a+5,a+4]]
    T=A(T);k=lis(V,T)
    if (k@n).sum()<0: T=T[:,::-1];k=-k
    P.poe(V,k,T,A(C),um(V,S,osso) if isinstance(osso,str) else osso(V))
def harpia():
    u=A([0,1.72,.06]);hs=1.12;S=[('quadril',(0,.98,0),(0,1.08,.01),.12),('peito',(0,1.22,0),(0,1.45,0),.13),('cabeca',tuple(u+A([0,-.05,0])),tuple(u+A([0,.07,0])),.1)]
    for l,s in (('E',-1),('D',1)): S+=[('bc'+l,(s*.19,1.46,-.01),(s*.33,1.24,.03),.045),('ba'+l,(s*.35,1.22,.04),(s*.44,1.08,.2),.035),('ma'+l,(s*.45,1.06,.22),(s*.5,.98,.3),.03),('cx'+l,(s*.1,.9,.01),(s*.16,.62,.1),.1),('ca'+l,(s*.17,.56,.1),(s*.18,.28,-.06),.05),('pe'+l,(s*.18,.22,-.06),(s*.19,.06,.04),.04),
        ('a1'+l,(s*.07,1.5,-.12),(s*.42,1.78,-.24),.04),('a2'+l,(s*.46,1.8,-.25),(s*.92,1.98,-.2),.035),('a3'+l,(s*.96,1.97,-.2),(s*1.2,1.6,-.16),.03)]
    P,O,M=Peca(),Pv(),Pv();SB=[s for s in S if s[0][:2] not in('a1','a2','a3')];nm=[s[0] for s in S];mp=A([nm.index(s[0]) for s in SB])
    def ps(v): i,w=pesa(v,SB);return mp[i],w
    tr,br,garras,X=dama(P,S,u,dict(ox=.185,oy=1.46,cot=(.34,1.23,.03),pul=(.445,1.07,.21),y0=1.03,z0=.0,gar=1.2))
    def pernas(q):
        d=eli(q,(.085,.96,-.02),(.11,.13,.12));d=su(d,cap(q,(.1,.92,.0),(.165,.6,.1),.115,.066),.04);d=su(d,cap(q,(.165,.6,.1),(.18,.26,-.07),.058,.03),.03);d=su(d,cap(q,(.18,.26,-.07),(.185,.07,.02),.03,.028),.015)
        for a,b in ((-.42,.0),(.0,.0),(.42,.0)): o=A([.185,.045,.02]);e=o+A([np.sin(a)*.17,-.018,np.cos(a)*.17]);m=(o+e)/2+A([0,.02,0]);d=su(d,cap(q,tuple(o),tuple(m),.026,.021),.012);d=su(d,cap(q,tuple(m),tuple(e),.021,.015),.008)
        return su(d,cap(q,(.185,.05,.01),(.18,.028,-.09),.022,.014),.012)
    pele=lambda p:su(su(tr(p),br(X(p)),.025),pernas(X(p)),.04);v,n,t,ao=malha(pele,(-.64,-.005,-.22),(.64,1.7,.42),.0165);C0,C1,C2=rgb(0x4a2c1c),rgb(0xa8744e),rgb(0xe0b48c);E0,E1=rgb(0x0e0d10),rgb(0x34323a);A0,A1=rgb(0x4a2c0c),rgb(0xc08a34)
    def tinta(v,n,ao): m=rui(v,14,2);c=mix(mix(np.broadcast_to(C0,v.shape),C1,np.clip(sm(.35,.95,ao)*.85+(m-.45)*.6,0,1)),C2,np.clip(n[:,1]*.5+n[:,2]*.3+(rui(v,30,4)-.6),0,1)*.6);return c*(.28+.85*ao)[:,None]
    c=tinta(v,n,ao);pn=np.clip(sm(1.04,.98,v[:,1])+sm(.62,.82,rui(v,13,3))*sm(1.3,1.42,v[:,1])*sm(.12,.2,np.abs(v[:,0])),0,1);c=mix(c,mix(np.broadcast_to(E0,v.shape),E1,rui(v,45,2))*(.5+.6*ao)[:,None],pn);pt=sm(.4,.3,v[:,1])*(np.abs(v[:,0])<.42);c=mix(c,mix(np.broadcast_to(A0,v.shape),A1,np.clip(.5+.6*np.sin(v[:,1]*130)+n[:,1]*.2,0,1))*(.45+.65*ao)[:,None],pt);P.poe(v,n,t,c,ps(v))
    garras(P)
    for s,l in ((-1,'E'),(1,'D')): # esporões
        for a in (-.42,0,.42): e=A([s*(.185+np.sin(a)*.17),.032,.02+np.cos(a)*.17]);f=A([s*np.sin(a),0,np.cos(a)]);dentes(P,[e-f*.01,e+f*.035+A([0,.012,0]),e+f*.075-A([0,.026,0])],.016,S,'pe'+l,0x0c0a0a,0x4a4038,6,7)
        e=A([s*.18,.03,-.09]);dentes(P,[e,e+A([0,.008,-.03]),e+A([0,-.02,-.06])],.013,S,'pe'+l,0x0c0a0a,0x4a4038,5,6)
    r=np.random.default_rng(3);PN=[rgb(h) for h in (0x2c2a30,0x403d47,0x201e24,0x5a5560)]
    # corpete de penas e couro, fechado; saia de penas; calção de penas
    f=lambda p:np.maximum(np.maximum(tr(p)-.014,-(tr(p)-.001)),np.maximum(np.maximum(p[...,1]-1.42,1.235-p[...,1]),np.abs(p[...,0])-.17));v,n,t,ao=malha(f,(-.2,1.2,-.2),(.2,1.46,.22),.013);P.poe(v,n,t,mix(np.broadcast_to(rgb(0x1a1412),v.shape),rgb(0x5a4030),rui(v,40,2)*.8)*(.4+.7*ao)[:,None],um(v,S,'peito'))
    for y,nq,l9 in ((1.41,11,.085),(1.37,11,.085),(1.33,11,.08)):
        for i in range(nq): a=(i/(nq-1)-.5)*2.7+(y*50%1)*.1;q=next((x for x in np.linspace(.05,.3,60) if tr(A([[np.sin(a)*x,y,np.cos(a)*x]]))[0]>.015),.16);o=A([np.sin(a)*q,y,np.cos(a)*q]);pena(P,S,o,(np.sin(a)*.12,-1,np.cos(a)*.1),(np.sin(a),.15,np.cos(a)),l9,.024,'peito',PN[r.integers(4)],2)
    def pj(V): kd=sm(.98,.7,V[:,1])*.75;s9=sm(-.05,.05,V[:,0]);ii=np.zeros((len(V),4),int);w=np.zeros((len(V),4));ii[:,:3]=[nm.index('quadril'),nm.index('cxD'),nm.index('cxE')];w[:,0]=1-kd;w[:,1]=kd*s9;w[:,2]=kd*(1-s9);return ii,w
    for y,nq,l9 in ((1.0,20,.27),(1.03,20,.2),(1.055,20,.12)):
        for i in range(nq): a=(i+(y>1.02)*.5)/nq*6.283;q=next((x for x in np.linspace(.05,.35,60) if pele(A([[np.sin(a)*x,y,np.cos(a)*x]]))[0]>.012),.18);pena(P,S,(np.sin(a)*q,y,np.cos(a)*q),(np.sin(a)*.32,-1,np.cos(a)*.32),(np.sin(a),.2,np.cos(a)),l9*(.85+r.random()*.3),.032,pj,PN[r.integers(4)],3)
    for s,l in ((-1,'E'),(1,'D')):
        for y in np.linspace(.8,.44,7):
            for i in range(8): a=i/8*6.283+y*9;c=A([s*np.interp(y,[.44,.6,.9],[.172,.165,.1]),y,np.interp(y,[.44,.6,.9],[.02,.1,.0])]);q=np.interp(y,[.44,.6,.9],[.05,.068,.115]);pena(P,S,c+A([np.sin(a)*q,0,np.cos(a)*q]),(np.sin(a)*.15,-1,np.cos(a)*.15-.15),(np.sin(a),.1,np.cos(a)),.1,.022,('cx' if y>.58 else 'ca')+l,PN[r.integers(4)],2)
        # ASA: braço de verdade (úmero, antebraço, mão) e três camadas de penas
        pa=curva([(s*.06,1.48,-.12),(s*.26,1.64,-.2),(s*.44,1.79,-.25),(s*.7,1.93,-.24),(s*.95,1.98,-.2),(s*1.1,1.82,-.18),(s*1.2,1.6,-.16)],40);v,n,t=tubo(pa,np.interp(np.linspace(0,1,40),[0,.15,.35,.7,1],[.05,.052,.046,.036,.012]),9);oa=lambda f:('a1' if f<.36 else 'a2' if f<.72 else 'a3')+l
        ff=np.repeat(np.linspace(0,1,40),9);ii=np.zeros((len(v),4),int);w=np.zeros((len(v),4));g1,g2=sm(.33,.39,ff),sm(.69,.75,ff);ii[:,:3]=[nm.index('a1'+l),nm.index('a2'+l),nm.index('a3'+l)];w[:,0]=1-g1;w[:,1]=g1-g2;w[:,2]=g2;P.poe(v,n,t,np.broadcast_to(E0,v.shape)*1.3,(ii,w))
        for cam,(nq,lk,wk,dz) in enumerate(((21,1.,.058,-.012),(24,.6,.05,.006),(27,.34,.042,.022),(30,.17,.032,.036))): # remiges, coberteiras grandes, médias e pequenas
            for face in (1,-1):
                if face<0 and cam in(0,3): continue
                for i in range(nq):
                    f9=(i+.5)/nq;o=pa[int(f9*39)];lg=np.interp(f9,[0,.3,.7,.9,1],[.55,.78,1.0,1.18,1.0])*lk*(.95+r.random()*.1);an=np.interp(f9,[0,.36,.72,1],[.02,.1,.26,.42]) # abre em leque para a ponta
                    pena(P,S,o+A([0,-.01+cam*.008,dz*face-.0]),(s*np.sin(an),-np.cos(an),-.04),(0,.05,face),lg,wk*(1.15 if f9>.72 else 1),oa(f9),PN[r.integers(4)]*(1+.18*cam),5 if cam<2 else 2)
    # cabelo de penas e fios, jogado para trás
    for i in range(46): a=(r.random()-.5)*2.6;b=r.random();o=u+A([np.sin(a)*.082,.03+.09*np.cos(a*.7)*(1-b*.5)-b*.06,-.02-np.cos(a)*.05-b*.03])*hs;c=curva([o,o+A([np.sin(a)*.06,.02,-.1]),o+A([np.sin(a)*.09+(r.random()-.5)*.05,-.13,-.16]),o+A([np.sin(a)*.1+(r.random()-.5)*.09,-.3-r.random()*.12,-.14])],8);v,n,t=tubo(c,np.sin(np.linspace(.35,3.12,8))**.6*.017+.0008,5);P.poe(v,n,t,mix(np.broadcast_to(rgb(0x0c0b0f),v.shape),rgb(0x4a4652),rui(v,60,i)*.7),um(v,S,'cabeca'))
    for i in range(9): a=(i-4)*.2;o=u+A([np.sin(a)*.075,.105*np.cos(a*.6),.045-abs(a)*.02])*hs;pena(P,S,o,(np.sin(a)*.9,.5,-.95),(0,1,.4),.15,.017,'cabeca',PN[r.integers(4)]*1.5,3)
    rosto_dama(P,O,M,S,u,hs,tinta,dict(ab=.004,olho=0xffb01a,lab=0x5a2018,cr=lambda c,w,n,ao:mix(c,rgb(0x18141a),np.clip(sm(.05,.085,w[:,1])+np.exp(-((w[:,1]-.02)/.016)**2)*sm(.018,.035,np.abs(w[:,0]))*(w[:,2]>.02)*.9,0,1))))
    pais={'peito':'quadril','cabeca':'peito',**{a+l:b+(l if b not in('peito','quadril') else '') for l in 'ED' for a,b in (('bc','peito'),('ba','bc'),('ma','ba'),('cx','quadril'),('ca','cx'),('pe','ca'),('a1','peito'),('a2','a1'),('a3','a2'))}};grava0('harpia',[P,O,M],S,pais)
medusa();harpia();json.dump(JS,open('mod/monstras.json','w'))
