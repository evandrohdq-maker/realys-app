# As feras das outras classes (Evandro, 02/01/2027, 11h32 a 11h37): leão (Guerreiro), cervo de guerra (Paladino), Rei Macaco (Monge), escorpião (Assassino), morcego (Necromante) e coruja (Mago).
# python3 esculpe_nove.py [leao cervo mac escor morc coru] → mod/m_gui*.bin (baixados só quando a fera aparece) e mod/feras_9.json. Frente = -z. Grupos: corpo, olho, corpo do pelo em fios.
import sys,os,re
F=open('esculpe_feras.py').read();exec(F.split("quadru('urso',")[0]);FUNDO=F
QUER=sys.argv[1:] or ['leao','cervo','mac','escor','morc','coru']
cl01=lambda x:np.clip(x,0,1);qs=lambda p:np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1)
def espelha(f): return lambda p:f(qs(p))
def junta(ds,k):
    d=ds[0]
    for e in ds[1:]: d=su(d,e,k)
    return d
def rig(v,S,o): return um(v,S,o) if isinstance(o,str) else pesa(v,S) if o is None else pesaE(v,S,o)
def pesaE(v,S,nomes):
    k=[s for s in S if s[0] in nomes];i,w=pesa(v,k);nm=[s[0] for s in S];mp=A([nm.index(s[0]) for s in k]);i=mp[i];n=4-i.shape[1];return np.pad(i,((0,0),(0,n))),np.pad(w,((0,0),(0,n)))
def casca(P,S,f,lo,hi,h,cor,o=None,ao0=.1,rep=None):
    v,n,t,ao=malha(f,lo,hi,h);c=cor(v,n) if callable(cor) else np.broadcast_to(cor,v.shape);P.poe(v,n,t,np.asarray(c)*np.clip(ao+ao0,0,1)[:,None],rig(v,S,o));return v,n
def pena(P,S,a,b,w,cor,osso,cima,arco=.06,barra=0,ponta=None,C2=None):
    """pena com raque, duas abas e listras escuras; cor da raiz até a ponta"""
    a,b=A(a,float),A(b,float);d=b-a;l=np.linalg.norm(d);d/=l;s=np.cross(d,A(cima,float));s/=np.linalg.norm(s)+1e-9;up=np.cross(s,d);V=[];C=[];U=(0,.14,.3,.46,.62,.78,.9,1) if barra else (0,.2,.5,.8,.94,1);K=(.42,.8,.95,1,.97,.84,.58,.04) if barra else (.45,.9,1,.92,.6,.04)
    for i,(u,k) in enumerate(zip(U,K)):
        c=a+d*l*u-up*arco*l*u*u;q=cor*(.78+.42*u)
        if barra and i%2: q=q*(1-barra)+(C2 if C2 is not None else cor*.3)*barra
        if ponta is not None and u>.7: q=mix(q,ponta,min(1,(u-.7)/.2))
        V+=[c-s*w*k,c+up*w*.17,c+s*w*k];C+=[q*.82,q*1.12,q*.92]
    V=A(V);t=[]
    for i in range(len(U)-1):
        for j in range(2): o=i*3+j;t+=[[o,o+1,o+4],[o,o+4,o+3]]
    t=A(t);n=lis(V,t)
    if (n@up).sum()<0: t=t[:,::-1];n=-n
    P.poe(V,n,t,A(C),rig(V,S,osso))
def chifre(P,S,pts,r,cor,o,m=12,k=8,pt=.05,anel=0):
    c=curva(pts,m);u=np.linspace(0,1,m);v,n,t=tubo(c,r*(1-(1-pt)*u**1.3)*(1+anel*np.sin(u*40)),k);P.poe(v,n,t,np.asarray(cor)*np.repeat(.7+.5*u,k)[:,None],rig(v,S,o))
class Ps(Pv): # como em esculpe_mont.py: o miúdo some e a silhueta fica
    alvo=None
    def sai(s):
        n=sum(map(len,s.t))
        if s.alvo and n>s.alvo:
            import fast_simplification as fs; from scipy.spatial import cKDTree
            v,no,c,i,w,t=[np.concatenate(k) for k in (s.v,s.n,s.c,s.i,s.w,s.t)];v2,t2=fs.simplify(v.astype('f4'),t.astype('i4'),target_reduction=1-s.alvo/n,agg=4);l=lis(v2.astype(float),t2);_,k=cKDTree(v).query(v2,k=6);m=(no[k]*l[:,None]).sum(-1);j=k[np.arange(len(k)),np.argmax(m-np.arange(6)*.08,1)]
            s.v,s.n,s.c,s.i,s.w,s.t,s.k=[v2.astype(float)],[no[j]],[c[j]],[i[j]],[w[j]],[t2],len(v2)
        return super().sai()
def guarda9(nome,ps,S,pais):
    for p in ps:
        if p.v: mx=abs(np.concatenate(p.v)).max();assert mx<2.73,(nome,mx)
    grava(nome,ps,S,pais);os.replace(f'mod/f_{nome}.bin',f'mod/m_{nome}.bin');print('  tri',[sum(map(len,p.t)) for p in ps])

# ═══ LEÃO: o da montaria, largo como as feras do nível 500, de boca aberta e juba mais farta
def leao():
    T5=open('esculpe_500.py').read();g5={'re':re};exec(T5[T5.index('def alarga'):T5.index('# ── lobo')],g5)
    T=open('esculpe_leao.py').read();T=T[:T.index("json.dump(JS,open('mod/feras_m.json'")]
    T=T.replace("exec(s2)\n","s2=alarga(s2,1.22,.026,.012)\nexec(s2)\n",1).replace("if 'urso' in sys.argv or len(sys.argv)<2: exec(UR)","")
    T=T.replace("quadru('leaom',dict(boca=0,presas=.45,eo=.0175,brava=.9,arm=1 and dict(x=1)","quadru('guileao',dict(boca=.085,presas=1.7,eo=.0165,brava=1.1").replace("x=.19,","x=.225,").replace("pa=.082","pa=.098").replace("garra=.03,","garra=.066,")
    T=T.replace("(1700,lambda p:.23+.07*(p[1]<.95),.045,.42)","(2100,lambda p:.27+.1*(p[1]<.95),.05,.5)")
    T=T.replace("rgb(0xf2b048),rgb(0xc87426),rgb(0x7a3c14)","rgb(0xffb040),rgb(0xc4601a),rgb(0x561c0a)")
    g={'alarga':g5['alarga'],'__name__':'x'};exec(compile(T,'leao','exec'),g);JS['guileao']=g['JS']['guileao'];os.replace('mod/f_guileao.bin','mod/m_guileao.bin')

# ═══ CERVO DE GUERRA: a base do cervo da montaria, com o pescoço e o peito de touro, perna grossa, casco de ferro e galhada de lâminas curtas e fechadas
def cervo():
    S=[('quadril',(0,1.33,.2),(0,1.33,.56),.24),('peito',(0,1.3,-.05),(0,1.34,-.45),.26),('pescoco',(0,1.5,-.55),(0,1.95,-.78),.2),('cabeca',(0,2.1,-.86),(0,1.98,-1.2),.1)];X=.27
    for l,s in (('E',-1),('D',1)):
        x=X*s;S+=[('fc'+l,(x,1.16,-.41),(x,.76,-.4),.09),('fb'+l,(x,.7,-.41),(x,.26,-.4),.045),('fp'+l,(x,.2,-.4),(x,.03,-.47),.045),('tc'+l,(x,1.2,.5),(x*1.05,.92,.42),.14),('tb'+l,(x*1.05,.88,.42),(x,.68,.7),.08),('tp'+l,(x,.62,.71),(x,.05,.6),.045)]
    S+=[('rabo1',(0,1.44,.78),(0,1.25,.98),.05),('rabo2',(0,1.2,1.0),(0,.95,1.1),.05)];P,O,M=Ps(),Peca(),Peca();P.alvo=36000
    PE,CL,ES,CA=rgb(0x94683c),rgb(0xf6e6c4),rgb(0x3e2614),rgb(0x2a2420)
    def f(p):
        q=qs(p);d=eli(p,(0,1.3,.08),(.37,.35,.56));d=su(d,eli(p,(0,1.28,-.34),(.42,.47,.38)),.1);d=su(d,eli(q,(.33,1.42,-.31),(.19,.33,.23)),.035);d=su(d,eli(q,(.37,1.2,-.42),(.14,.21,.16)),.025);d=su(d,eli(q,(.17,1.13,-.66),(.18,.24,.17)),.022);d=su(d,eli(p,(0,1.74,-.24),(.2,.2,.36)),.12);d=su(d,eli(p,(0,1.4,.5),(.36,.32,.35)),.09);d=su(d,eli(q,(.21,1.48,.54),(.19,.21,.28)),.03)
        c=curva([(0,1.36,-.46),(0,1.6,-.64),(0,1.84,-.76),(0,2.06,-.86)],6);r=[.47,.4,.315,.25,.205,.17]
        for i in range(5): d=su(d,cap(p*A([1.12,1,1]),c[i],c[i+1],r[i],r[i+1]),.07)
        d=ss(d,eli(p,(0,.9,.32),(.34,.12,.24)),.1)
        a=cap(q,(X+.03,1.18,-.4),(X,.76,-.4),.225,.13);a=su(a,eli(q,(X+.1,1.0,-.35),(.1,.22,.14)),.02);a=su(a,eli(q,(X-.02,.98,-.52),(.11,.2,.1)),.02);a=su(a,eli(q,(X,.7,-.42),(.092,.095,.092)),.02);a=su(a,cap(q,(X,.67,-.41),(X,.24,-.4),.08,.07),.025);a=su(a,eli(q,(X,.2,-.395),(.086,.07,.088)),.015)
        b=cap(q,(X*.9,1.3,.48),(X*1.1,.98,.4),.28,.235);b=su(b,eli(q,(X*1.25,1.17,.63),(.14,.3,.21)),.022);b=su(b,eli(q,(X*1.38,1.13,.36),(.12,.26,.17)),.02);b=su(b,cap(q,(X*1.1,.97,.42),(X,.68,.695),.2,.105),.045);b=su(b,eli(q,(X,.66,.712),(.085,.095,.095)),.02);b=su(b,cap(q,(X,.62,.705),(X,.24,.65),.082,.072),.025);b=su(b,eli(q,(X,.2,.645),(.086,.07,.088)),.015)
        d=su(d,a,.035);d=su(d,b,.035)
        for a,b,r1,r2,k in (((.5,1.62,-.13),(.53,1.02,-.17),.024,.032,.055),((.53,1.42,-.44),(.49,1.08,-.55),.02,.024,.04),((.38,1.5,.2),(.52,1.02,.22),.024,.028,.05),((.51,1.4,.49),(.52,.92,.5),.022,.026,.04),((0,1.42,-.86),(0,.98,-.78),.02,.026,.05)): d=ss(d,cap(q,a,b,r1,r2),k)
        for i in range(6): d=ss(d,cap(q,(.41,1.42,-.06+i*.07),(.36,1.08,.0+i*.07),.007,.007),.026)
        return su(d,cap(p,(0,1.42,.8),(0,1.22,1.0),.09,.05),.06)
    def cor(v,n=None):
        y=v[:,1];k=mix(np.broadcast_to(PE,v.shape),ES,cl01((y-1.5)/.2)*(v[:,2]>-.45)*.55);k=mix(k,CL,cl01((1.02-y)/.12)*(np.abs(v[:,0])<.2)*(y>.85)*.9);k=mix(k,CL,cl01((-.52-v[:,2]-(y-1.2)*.38)/.1)*cl01((y-1.0)/.1)*cl01((.24-np.abs(v[:,0]))/.08)*.9);return mix(k,ES*.75,cl01((.62-y)/.25)*.85)
    casca(P,S,f,(-.7,.1,-1.3),(.7,2.3,1.15),.026,cor);casca(M,S,f,(-.7,.4,-1.3),(.7,2.3,1.15),.05,cor,None,.25)
    K=1.5;CC=A([0,2.1,-.9])
    def cab(p):
        p=(p-CC)/K;w=qs(p);d=eli(p,(0,.02,-.02),(.088,.09,.12));d=su(d,eli(w,(.052,-.07,-.03),(.045,.08,.075)),.025);d=su(d,cap(p,(0,-.005,-.08),(0,-.12,-.265),.074,.052),.035);d=su(d,eli(p,(0,-.12,-.28),(.055,.048,.045)),.02);d=su(d,cap(p,(0,-.1,-.08),(0,-.185,-.235),.05,.036),.02);d=su(d,eli(p,(0,-.19,-.25),(.034,.022,.036)),.012)
        d=su(d,cap(w,(.03,.058,-.1),(.09,.035,-.06),.022,.018),.014);d=ss(d,eli(w,(.083,.007,-.106),(.018,.016,.03)),.009);d=ss(d,eli(w,(.022,-.126,-.338),(.01,.012,.012)),.005);d=ss(d,cap(w,(0,-.155,-.32),(.05,-.14,-.2),.006,.004),.006);d=su(d,cap(w,(.045,.09,0),(.055,.13,.01),.036,.036),.012)
        o=cap(w,(.07,.05,.04),(.17,.1,.07),.022,.038);o=su(o,cap(w,(.17,.1,.07),(.28,.13,.08),.038,.004),.02);o=ss(o,cap(w,(.1,.065,.015),(.25,.13,.045),.015,.012),.008);return su(d,o,.016)*K
    def corc(v,n=None):
        w=(v-CC)/K;k=mix(np.broadcast_to(PE*1.05,v.shape),CL,cl01((-.1-w[:,1])/.04)*.8);k=mix(k,ES,cl01(1-np.abs(w[:,0])/.035)*(w[:,2]<-.02)*(w[:,1]>-.12)*.55);k=mix(k,CA,cl01((-.285-w[:,2])/.02));return mix(k,CA,np.exp(-((np.abs(w[:,0])-.083)**2+(w[:,1]-.007)**2)/.0006)*.9)
    casca(P,S,cab,tuple(CC+A([-.5,-.42,-.62])),tuple(CC+A([.5,.3,.25])),.0175,corc,'cabeca')
    for s in (-1,1):
        bola(O,CC+A([s*.0765,.008,-.108])*K,.027,rgb(0xffc850),S,'cabeca',14,10);bola(P,CC+A([s*.085,.006,-.1135])*K,.0165,rgb(0x0a0604),S,'cabeca',10,8)
        casca(P,S,lambda p:cap(p,CC+A([s*.022,.045,-.128])*K,CC+A([s*.098,.078,-.06])*K,.028,.022),tuple(CC+A([-.2,-.1,-.3])),tuple(CC+A([.2,.25,.05])),.013,ES,'cabeca',.3) # sobrancelha baixa: olhar de briga
        for z0,o,zz in ((-.4,'fp',-.44),(.645,'tp',.6)): # casco partido, de ferro
            l='D' if s>0 else 'E'
            for e in (-1,1): casca(P,S,lambda p:np.maximum(cap(p,(s*X+e*.036,.15,z0-.01),(s*X+e*.044,.02,zz-.06),.052,.072),.004-p[...,1]),(s*X-.17,-.02,z0-.26),(s*X+.17,.24,z0+.14),.018,CA*1.6,o+l)
    guarda9('guicervo',[P,O,M],S,{'quadril':'peito','pescoco':'peito','cabeca':'pescoco','rabo1':'quadril','rabo2':'rabo1',**{a+b+l:(a+{'b':'c','p':'b'}[b]+l if b!='c' else ('peito' if a=='f' else 'quadril')) for a in 'ft' for b in 'cbp' for l in 'ED'}})

# ═══ REI MACACO: de pé, ombro de gorila, braço comprido, pelo dourado e rosto pelado; o bastão, a coroa e a armadura vão em gala9.js
def mac():
    S=[('quadril',(0,.84,.05),(0,.98,.03),.2),('peito',(0,1.1,.02),(0,1.42,-.02),.25),('pescoco',(0,1.55,-.07),(0,1.66,-.14),.13),('cabeca',(0,1.74,-.17),(0,1.9,-.19),.13)]
    for l,s in (('E',-1),('D',1)): S+=[('fc'+l,(s*.35,1.47,-.01),(s*.52,1.08,.02),.12),('fb'+l,(s*.53,1.03,.02),(s*.58,.68,-.06),.09),('fp'+l,(s*.58,.6,-.08),(s*.58,.47,-.1),.07),('tc'+l,(s*.18,.84,.03),(s*.26,.5,-.08),.13),('tb'+l,(s*.26,.45,-.08),(s*.25,.15,.05),.08),('tp'+l,(s*.25,.08,.04),(s*.28,.04,-.12),.06)]
    S+=[('rabo1',(0,.88,.24),(0,.55,.55),.05),('rabo2',(0,.52,.6),(0,.95,.95),.05)];P,O,M=Peca(),Peca(),Peca()
    PO,PC,PD,RO,RE=rgb(0xb8701c),rgb(0xf0b850),rgb(0x6a3410),rgb(0xe8a888),rgb(0xb83a2c);PEL=rgb(0xc08468)
    def f(p):
        q=qs(p);d=eli(p,(0,.92,.05),(.24,.2,.19));d=su(d,eli(p,(0,1.12,.02),(.24,.24,.19)),.08);d=su(d,eli(p,(0,1.36,.0),(.35,.26,.235)),.1);d=su(d,eli(p,(0,1.52,.06),(.28,.16,.17)),.08)
        d=su(d,eli(q,(.145,1.4,-.165),(.155,.115,.085)),.02)
        for y,r in ((1.2,.055),(1.11,.05),(1.02,.046)): d=su(d,eli(q,(.06,y,-.155),(.055,.042,.045)),.015)
        d=su(d,cap(p,(0,1.5,-.02),(0,1.7,-.12),.17,.13),.07)
        b=eli(q,(.37,1.47,.0),(.17,.165,.165));b=su(b,cap(q,(.39,1.42,.0),(.525,1.07,.02),.125,.095),.04);b=su(b,eli(q,(.455,1.26,-.065),(.085,.15,.085)),.02);b=su(b,eli(q,(.475,1.24,.085),(.08,.16,.08)),.02);b=su(b,cap(q,(.53,1.05,.02),(.58,.68,-.06),.105,.068),.03);b=su(b,eli(q,(.56,.92,-.03),(.098,.15,.1)),.025)
        m=eli(q,(.58,.565,-.085),(.062,.085,.085))
        for i in range(4): z=-.15+i*.042;m=su(m,cap(q,(.6,.53,z),(.56,.475,z-.004),.03,.028),.01);m=su(m,cap(q,(.56,.475,z-.004),(.53,.52,z),.027,.022),.008)
        m=su(m,cap(q,(.55,.6,-.14),(.525,.52,-.15),.028,.024),.012);b=su(b,m,.03);d=su(d,b,.045)
        t=cap(q,(.16,.86,.03),(.26,.5,-.08),.165,.115);t=su(t,eli(q,(.22,.7,-.09),(.11,.17,.09)),.025);t=su(t,eli(q,(.17,.74,.12),(.11,.16,.09)),.03);t=su(t,cap(q,(.26,.47,-.08),(.25,.14,.05),.098,.06),.03);t=su(t,eli(q,(.26,.34,.06),(.075,.13,.07)),.025);e=eli(q,(.27,.055,-.05),(.085,.055,.15))
        for i in (-1,0,1): e=su(e,eli(q,(.275+i*.05,.04,-.2+abs(i)*.02),(.028,.036,.055)),.012)
        e=su(e,cap(q,(.2,.05,-.04),(.165,.035,-.13),.032,.026),.015);t=su(t,np.maximum(e,.004-p[...,1]),.035);d=su(d,t,.045)
        c=curva([(0,.9,.18),(0,.7,.4),(0,.52,.58),(.04,.6,.78),(.06,.86,.93),(.02,1.06,.9),(-.02,1.1,.78)],14)
        for a,b in zip(c,c[1:]): d=su(d,cap(p,a,b,.048,.046),.02)
        return d
    def cor(v,n=None):
        x,y,z=np.abs(v[:,0]),v[:,1],v[:,2];k=mix(np.broadcast_to(PO,v.shape),PC,cl01((-.02-z)/.1)*(x<.3)*(y>.85)*.55);k=mix(k,PD,cl01((z-.02)/.12)*(y>.9)*.6);k=mix(k,PC,cl01((y-1.5)/.12)*(x>.2)*.4);pe=np.maximum(cl01((.62-y)/.05)*(x>.45),cl01((.12-y)/.05));k=mix(k,PEL,pe)
        return mix(k,PEL*1.05,cl01((-.145-z)/.05)*(x<.25)*(y>1.3)*(y<1.5)*.75)
    casca(P,S,f,(-.78,-.02,-.4),(.78,1.95,1.1),.0215,cor);casca(M,S,f,(-.78,.2,-.4),(.78,1.8,1.1),.042,cor,None,.25)
    K=1.22;CC=A([0,1.79,-.17])
    def cab(p):
        p=(p-CC)/K;w=qs(p);d=eli(p,(0,.045,.02),(.125,.125,.13));d=su(d,eli(p,(0,-.045,-.07),(.095,.08,.09)),.04);d=su(d,eli(p,(0,-.06,-.125),(.078,.055,.062)),.03);d=su(d,cap(w,(.012,.052,-.118),(.088,.05,-.088),.027,.026),.018);d=su(d,eli(w,(.072,-.005,-.085),(.038,.03,.035)),.02)
        d=su(d,eli(p,(0,-.012,-.14),(.022,.04,.026)),.015);d=su(d,eli(w,(.02,-.03,-.168),(.019,.014,.016)),.008);d=ss(d,eli(w,(.018,-.036,-.186),(.008,.007,.01)),.004);d=ss(d,eli(w,(.045,.02,-.128),(.024,.017,.022)),.01)
        bo=np.maximum(eli(p,(0,-.088,-.165),(.06,.028,.07)),-9);d=ss(d,bo,.01);d=su(d,cap(w,(0,-.128,-.145),(.045,-.118,-.1),.021,.022),.014)
        o=eli(w,(.142,.025,.01),(.03,.05,.018));o=su(o,eli(w,(.158,.03,.01),(.026,.045,.02)),.01);o=ss(o,eli(w,(.158,.028,-.012),(.018,.033,.014)),.008);return su(d,o,.015)*K
    def corc(v,n=None):
        w=(v-CC)/K;x,y,z=np.abs(w[:,0]),w[:,1],w[:,2];cara=cl01((1-np.hypot(x/.092,(y+.03)/.108))*7)*(z<-.03);cara=np.maximum(cara,(x>.128)*cl01((-z+.0)/.01)*.9);k=mix(np.broadcast_to(PO,v.shape),PC,cl01((-.02-y)/.05)*.8);k=mix(k,RO,cara);k=mix(k,RE,np.exp(-((x-.045)**2/.0011+(y-.028)**2/.0009))*cara*.85);k=mix(k,RE,np.exp(-(x**2/.0006+(y+.0)**2/.004))*cara*.7);dd=cl01(1.1-np.hypot(x/.056,(y+.088)/.024))*4*(z<-.08);return mix(k,rgb(0x3a0808),cl01(dd)*.95)
    casca(P,S,cab,tuple(CC+A([-.27,-.24,-.3])),tuple(CC+A([.27,.28,.24])),.0115,corc,'cabeca')
    for s in (-1,1):
        bola(O,CC+A([s*.044,.02,-.122])*K,.0205,rgb(0xffb020),S,'cabeca',14,10);bola(P,CC+A([s*.043,.018,-.1315])*K,.0125,rgb(0x0a0402),S,'cabeca',10,8);c=lambda *a:tuple(CC+A(a)*K)
        dente(P,[c(s*.036,-.072,-.19),c(s*.038,-.098,-.196),c(s*.036,-.126,-.188)],.0115,S,'cabeca');dente(P,[c(s*.03,-.112,-.168),c(s*.031,-.092,-.176),c(s*.031,-.076,-.174)],.009,S,'cabeca')
        for i in range(3): bola(P,CC+A([s*(.006+i*.0105),-.074,-.196+i*.004])*K,.0075,rgb(0xe8dfc6),S,'cabeca',6,5)
        for i in range(3): dente(P,[(s*(.27+(i-1)*.05),.05,-.24+abs(i-1)*.02),(s*(.275+(i-1)*.052),.055,-.29),(s*(.275+(i-1)*.052),.02,-.315)],.014,S,'tp'+('D' if s>0 else 'E'),0x2a1c14)
    # suíças e topete: mechas compridas que abrem para os lados, mais claras que o corpo
    v,n=pontos(cab,tuple(CC+A([-.27,-.24,-.3])),tuple(CC+A([.27,.28,.24])),.022);w=(v-CC)/K;x=np.abs(w[:,0]);k=(np.hypot(w[:,0]/.095,(w[:,1]+.03)/.115)>1)&(x<.135)&(w[:,2]<.09)&~((w[:,1]>.1)&(w[:,2]<-.06))
    tufos(P,S,v[k],n[k],lambda p:mix(PC,rgb(0xfff0c8),cl01((CC[1]-p[1])/.12))*.95,(620,lambda p:.13+.07*(p[1]<CC[1]),.024,.45),lambda p:A([(p-CC)[0]*2.6,(p-CC)[1]*1.5+(.25 if p[1]>CC[1]+.06 else -.12),.28]))
    v,n=pontos(f,(-.5,1.42,-.2),(.5,1.75,.3),.034);k=(np.abs(v[:,0])<.42);tufos(P,S,v[k],n[k],lambda p:mix(PO,PC,.5)*.95,(420,lambda p:.15,.03,.4),lambda p:A([p[0]*1.2,-.8,.4]))
    guarda9('guimac',[P,O,M],S,{'peito':'quadril','pescoco':'peito','cabeca':'pescoco','rabo1':'quadril','rabo2':'rabo1',**{a+b+l:(a+{'b':'c','p':'b'}[b]+l if b!='c' else ('peito' if a=='f' else 'quadril')) for a in 'ft' for b in 'cbp' for l in 'ED'}})

# ═══ ESCORPIÃO: couraça negra em placas, pinças de esmagar e a cauda armada por cima do corpo. Cada gomo é duro e gira no osso dele
def escor():
    NE,VE,CI,AC=rgb(0x15181e),rgb(0x0e5a48),rgb(0x39424c),rgb(0x1af0a8)
    CAU=[(0,.66,.72),(0,.84,1.04),(0,1.16,1.24),(0,1.54,1.24),(0,1.86,1.02),(0,2.02,.68),(0,1.98,.3)];S=[('corpo',(0,.56,.3),(0,.54,-.5),.3)]
    for i in range(6): S.append((f'cauda{i+1}',CAU[i],CAU[i+1],.12))
    pn={f'cauda{i+1}':'corpo' if i==0 else f'cauda{i}' for i in range(6)};PER=[(-.36,-.62,-.5),(-.14,-.16,-.1),(.08,.3,.36),(.28,.74,.86)]
    for l,s in (('E',-1),('D',1)):
        S+=[('fc'+l,(s*.26,.5,-.56),(s*.62,.6,-.78),.1),('fb'+l,(s*.62,.6,-.78),(s*.6,.52,-1.16),.1),('fp'+l,(s*.58,.5,-1.2),(s*.42,.44,-1.66),.13),('dedo'+l,(s*.7,.5,-1.42),(s*.5,.46,-1.88),.05)];pn.update({'fc'+l:'corpo','fb'+l:'fc'+l,'fp'+l:'fb'+l,'dedo'+l:'fp'+l})
        for i,(z0,z1,z2) in enumerate(PER): S+=[(f'pa{i}'+l,(s*.3,.5,z0),(s*.78,.8,(z0+z1)/2),.06),(f'pb{i}'+l,(s*.78,.8,(z0+z1)/2),(s*1.14,.02,z1),.05)];pn.update({f'pa{i}'+l:'corpo',f'pb{i}'+l:f'pa{i}'+l})
    P,O,M=Ps(),Peca(),Pv();P.alvo=40000;rg=np.random.default_rng(5);gran=lambda p:.006*np.sin(p[...,0]*47)*np.sin(p[...,1]*53)*np.sin(p[...,2]*49)
    def cor(v,n): k=mix(np.broadcast_to(NE,v.shape),CI,cl01(n[:,1]-.45)*.9);k=mix(k,VE,cl01(.15-n[:,1])*.75);return k*(.85+.3*np.sin(v[:,0]*31)*np.sin(v[:,2]*27))[:,None]
    def peca(f,c,R,o,h=.022): R=np.broadcast_to(A(R,float),(3,));casca(P,S,f,tuple(A(c)-R),tuple(A(c)+R),h,cor,o,.2)
    # cabeça-peito em escudo, com crista e quilha
    def esc(p): q=qs(p);d=eli(p,(0,.54,-.38),(.4,.2,.42));d=su(d,eli(p,(0,.62,-.3),(.3,.16,.34)),.05);d=su(d,cap(q,(.05,.74,-.2),(.14,.64,-.72),.05,.035),.03);d=ss(d,cap(q,(0,.79,-.1),(0,.66,-.78),.022,.016),.02);d=ss(d,cap(q,(.24,.76,-.1),(.3,.6,-.62),.02,.014),.02);d=ss(d,eli(p,(0,.52,-.86),(.13,.09,.09)),.03);return d-gran(p)
    peca(esc,(0,.55,-.38),(.5,.34,.56),'corpo')
    for i in range(6): # placas do dorso, uma por cima da outra, com espinhos na beira
        z=.0+i*.135;r=.42-.018*i*i*.6;c=(0,.56+.01*i,z);peca(lambda p:np.maximum(eli(p,c,(r,.235-i*.006,.15)),-9)-gran(p),c,(.52,.34,.24),'corpo');v,n,t=tubo(A([(np.cos(a)*r*.96,c[1]+np.sin(a)*.235,z+.085-.02*np.sin(a)) for a in np.linspace(.25,2.89,18)]),np.full(18,.017),6);P.poe(v,n,t,np.broadcast_to(CI*1.5,v.shape),um(v,S,'corpo'))
        for s in (-1,1): chifre(P,S,[(s*r*.86,.64,z+.02),(s*(r+.07),.7,z+.07),(s*(r+.15),.69,z+.17)],.036,CI,'corpo',7,6);chifre(P,S,[(s*.1,.77,z),(s*.12,.86,z+.05),(s*.12,.9,z+.13)],.026,CI,'corpo',7,6)
    for i in range(5): # gomos da cauda
        a,b=A(CAU[i],float),A(CAU[i+1],float);m=(a+b)/2;d=(b-a)/np.linalg.norm(b-a);w=.17-.009*i;up=np.cross(d,A([1,0,0]))
        peca(lambda p:su(su(cap(p,a+d*.04,b-d*.05,w*.82,w*.94),cap(qs(p),m-d*.13+up*w*.86+A([w*.45,0,0]),m+d*.14+up*w*1.02+A([w*.45,0,0]),.03,.036),.03),eli(p,b-d*.05,(w*1.1,w*1.0,w*1.0)),.04)-gran(p),m,(.3,.42,.42),f'cauda{i+1}',.021)
        for s in (-1,1): q=b-d*.06+up*w*1.0+A([s*w*.45,0,0]);chifre(P,S,[tuple(q),tuple(q+up*.07+d*.03),tuple(q+up*.11+d*.1)],.032,CI,f'cauda{i+1}',7,6)
    a=A(CAU[5]);b=A([0,1.99,.36]);peca(lambda p:su(eli(p,(0,2.02,.46),(.17,.18,.25)),cap(p,a,(0,2.03,.55),.1,.13),.05)-gran(p),(0,2.0,.45),(.28,.3,.42),'cauda6',.02)
    fe=curva([(0,2.0,.26),(0,1.98,.08),(0,1.86,-.08),(0,1.66,-.13)],14);v,n,t=tubo(fe,.1*(1-.97*np.linspace(0,1,14)**1.1),10);P.poe(v,n,t,mix(np.broadcast_to(NE*1.4,v.shape),AC,cl01((.0-v[:,2])/.1)[...]),um(v,S,'cauda6'))
    bola(O,(0,1.645,-.13),.03,AC,S,'cauda6');[bola(O,(s*.13,2.06,.42+j*.1),.034,AC,S,'cauda6') for s in (-1,1) for j in (0,1)]
    for l,s in (('E',-1),('D',1)):
        sx=lambda p:np.stack([p[...,0]*s,p[...,1],p[...,2]],-1)
        peca(lambda p:su(cap(sx(p),(.24,.5,-.56),(.6,.6,-.77),.1,.115),cap(sx(p),(.34,.6,-.6),(.6,.7,-.76),.03,.035),.03)-gran(p),(s*.43,.57,-.67),(.36,.28,.3),'fc'+l);peca(lambda p:su(cap(sx(p),(.62,.6,-.8),(.6,.53,-1.14),.115,.13),cap(sx(p),(.68,.7,-.84),(.66,.64,-1.12),.03,.035),.03)-gran(p),(s*.61,.57,-.97),(.27,.28,.36),'fb'+l)
        for i in range(3): chifre(P,S,[(s*.7,.62,-.84-i*.12),(s*.8,.68,-.84-i*.12),(s*.88,.69,-.9-i*.12)],.03,CI,'fb'+l,7,6)
        # pinça: palma inchada, dedo fixo por dentro e o que mexe por fora, com dentes
        def pin(p): p=sx(p);d=eli(p,(.56,.5,-1.36),(.2,.165,.24));d=su(d,eli(p,(.62,.52,-1.3),(.15,.15,.18)),.04);c=curva([(.47,.48,-1.5),(.37,.46,-1.68),(.37,.45,-1.84),(.47,.45,-1.97)],8);r=np.linspace(.1,.014,8);d=su(d,junta([cap(p,c[i],c[i+1],r[i],r[i+1]) for i in range(7)],.02),.05);d=su(d,cap(p,(.5,.66,-1.24),(.46,.58,-1.52),.03,.03),.03);return su(d,cap(p,(.64,.66,-1.24),(.62,.6,-1.5),.03,.03),.03)-gran(p)
        peca(pin,(s*.54,.5,-1.6),(.36,.28,.46),'fp'+l)
        def ded(p): p=sx(p);c=curva([(.7,.5,-1.44),(.76,.48,-1.6),(.72,.46,-1.8),(.57,.45,-1.97)],8);r=np.linspace(.095,.014,8);return junta([cap(p,c[i],c[i+1],r[i],r[i+1]) for i in range(7)],.02)-gran(p)
        peca(ded,(s*.68,.47,-1.7),(.26,.22,.4),'dedo'+l)
        for i in range(5): u=i/4;chifre(P,S,[(s*(.43-.03*np.sin(u*3)),.455,-1.62-u*.26),(s*(.49-.03*np.sin(u*3)),.45,-1.63-u*.26)],.026,CI*1.6,'fp'+l,4,6);chifre(P,S,[(s*(.68-.1*u*u),.465,-1.6-u*.26),(s*(.61-.1*u*u),.455,-1.61-u*.26)],.026,CI*1.6,'dedo'+l,4,6)
        for i,(z0,z1,z2) in enumerate(PER): # pernas: coxa chata e canela em lâmina
            zm=(z0+z1)/2;peca(lambda p:su(cap(sx(p),(.3,.5,z0),(.56,.72,(z0+zm)/2),.075,.07),cap(sx(p),(.56,.72,(z0+zm)/2),(.78,.8,zm),.066,.055),.03)-gran(p),(s*.54,.64,(z0+zm)/2),(.36,.28,.22),f'pa{i}'+l,.021);peca(lambda p:su(cap(sx(p),(.78,.8,zm),(.98,.46,(zm+z1)/2),.062,.046),cap(sx(p),(.98,.46,(zm+z1)/2),(1.14,.02,z1),.044,.01),.02),(s*.96,.41,(zm+z1)/2),(.3,.5,.24),f'pb{i}'+l,.021);chifre(P,S,[(s*.77,.84,zm),(s*.84,.93,zm),(s*.95,.96,zm)],.032,CI,f'pb{i}'+l,7,6)
        for x,y,z,r in ((.05,.745,-.6,.03),(.16,.66,-.74,.022),(.21,.645,-.7,.019),(.255,.63,-.65,.017)): bola(O,(s*x,y,z),r,AC,S,'corpo')
        chifre(P,S,[(s*.07,.5,-.76),(s*.1,.47,-.88),(s*.03,.42,-.95)],.055,CI,'corpo',8,7) # quelíceras
    guarda9('guiescor',[P,O,M],S,pn)

# ═══ ossos das que voam: os mesmos nomes da águia, para os movimentos servirem
AVS=lambda:[('corpo',(0,1.0,.25),(0,1.06,-.2),.16),('pescoco',(0,1.12,-.28),(0,1.24,-.4),.1),('cabeca',(0,1.29,-.46),(0,1.28,-.62),.09)]+[q for l,s in (('E',-1),('D',1)) for q in (('asa1'+l,(s*.14,1.12,-.1),(s*.62,1.2,-.16),.06),('asa2'+l,(s*.66,1.2,-.16),(s*1.15,1.14,-.06),.05),('asa3'+l,(s*1.18,1.14,-.06),(s*1.75,1.08,.12),.03),('perna'+l,(s*.1,.88,.08),(s*.11,.62,.02),.05))]+[('rabo',(0,1.0,.42),(0,.95,.95),.05)]
AVP={'pescoco':'corpo','cabeca':'pescoco','rabo':'corpo',**{'asa1'+l:'corpo' for l in 'ED'},**{'asa2'+l:'asa1'+l for l in 'ED'},**{'asa3'+l:'asa2'+l for l in 'ED'},**{'perna'+l:'corpo' for l in 'ED'}}

# ═══ MORCEGO: dedos compridos, couro esticado com beira em arcos, orelha enorme e boca de presas
def morc():
    S=AVS();P,O,M=Peca(),Peca(),Peca();PE,PC,CO,CV,RS=rgb(0x2c2038),rgb(0x6a5088),rgb(0x1c0c20),rgb(0x7a2c70),rgb(0x8a4a68)
    def f(p):
        q=qs(p);d=eli(p,(0,1.05,-.08),(.21,.21,.3));d=su(d,eli(p,(0,1.0,.22),(.15,.15,.26)),.08);d=su(d,eli(q,(.1,1.02,-.24),(.13,.15,.13)),.03);d=su(d,eli(q,(.16,1.14,-.1),(.13,.12,.15)),.04);d=su(d,cap(p,(0,1.14,-.26),(0,1.27,-.42),.16,.13),.06);d=su(d,cap(q,(.1,.92,.2),(.15,.76,.1),.075,.05),.04);return su(d,cap(q,(.15,.76,.1),(.12,.6,.16),.05,.03),.02)
    cor=lambda v,n=None:mix(mix(np.broadcast_to(PE,v.shape),PC,cl01((-.15-v[:,2])/.12)*.75),RS*.7,cl01((.84-v[:,1])/.08))
    casca(P,S,f,(-.42,.5,-.62),(.42,1.5,.56),.0185,cor,('corpo','pescoco','pernaE','pernaD'));casca(M,S,f,(-.42,.8,-.62),(.42,1.5,.56),.036,cor,('corpo','pescoco'),.25)
    CC=A([0,1.33,-.5]);K=1.25
    def cab(p):
        p=(p-CC)/K;w=qs(p);d=eli(p,(0,.01,.0),(.112,.105,.115));d=su(d,eli(p,(0,-.03,-.09),(.07,.058,.07)),.035);d=su(d,eli(w,(.06,-.04,-.05),(.045,.05,.06)),.025);d=su(d,cap(w,(.018,.045,-.1),(.085,.06,-.055),.02,.018),.014);d=ss(d,eli(w,(.055,.018,-.108),(.021,.016,.025)),.01);fo=eli(p,(0,.0,-.15),(.032,.05,.014));fo=su(fo,cap(p,(0,.03,-.145),(0,.085,-.14),.018,.004),.012);d=su(d,fo,.01);d=ss(d,eli(w,(.014,-.02,-.168),(.008,.01,.012)),.004);d=ss(d,eli(p,(0,-.085,-.13),(.052,.036,.085)),.01);d=su(d,cap(w,(0,-.142,-.12),(.045,-.118,-.05),.02,.024),.016)
        # orelha em folha, alta e aberta para a frente
        h=cl01((w[...,1]-.06)/.33);cx=.075+h*.075;rx=.062*np.sin(np.pi*cl01(h*.82+.18))**.8+.002;e=np.maximum(np.hypot(w[...,0]-cx,(w[...,2]+.005-h*.05)*1.5)-rx,np.maximum(.04-w[...,1],w[...,1]-.385))*.8;e=np.maximum(e,-(np.hypot(w[...,0]-cx+.002,(w[...,2]+.035-h*.05)*1.4)-rx*.8));return su(d,e,.018)*K
    def corc(v,n):
        w=(v-CC)/K;x,y,z=np.abs(w[:,0]),w[:,1],w[:,2];k=mix(np.broadcast_to(PE,v.shape),PC,cl01((y+.02)/-.06)*.5);k=mix(k,RS,cl01((-.105-z)/.03)*(y<.1)*.8);k=mix(k,RS*.95,cl01((y-.1)/.04)*cl01(-n[:,2]*2)*.85);return mix(k,rgb(0x3a0610),cl01((1.15-np.hypot(x/.05,(y+.085)/.034))*4)*(z<-.05))
    casca(P,S,cab,tuple(CC+A([-.36,-.26,-.3])),tuple(CC+A([.36,.55,.24])),.0135,corc,'cabeca')
    c=lambda *a:tuple(CC+A(a)*K)
    for l,s in (('E',-1),('D',1)):
        bola(O,CC+A([s*.054,.018,-.106])*K,.021,rgb(0xd070ff),S,'cabeca');dente(P,[c(s*.028,-.05,-.168),c(s*.03,-.085,-.178),c(s*.028,-.125,-.168)],.014,S,'cabeca');dente(P,[c(s*.024,-.128,-.145),c(s*.025,-.105,-.152),c(s*.024,-.082,-.15)],.01,S,'cabeca');[dente(P,[c(s*(.007+.009*i),-.05,-.172),c(s*(.007+.009*i),-.068,-.174)],.0065,S,'cabeca') for i in range(2)]
        om,co,pu=A([s*.16,1.14,-.12]),A([s*.62,1.24,-.2]),A([s*1.16,1.16,-.1]);T9=[A([s*2.1,1.08,-.04]),A([s*2.02,1.03,.5]),A([s*1.62,1.0,.92]),A([s*1.1,.98,1.06])]
        meio=[A([s*1.66,1.2,-.22]),A([s*1.66,1.14,.1]),A([s*1.46,1.12,.36]),A([s*1.16,1.11,.48])]
        for a,b,r1,r2,o in ((om,co,.07,.042,'asa1'),(co,pu,.045,.032,'asa2')): v,n,t=tubo(curva([tuple(a),tuple((a+b)/2+A([0,.02,.01])),tuple(b)],9),np.linspace(r1,r2,9)*(1+.25*np.sin(np.linspace(0,3.14,9))),10);P.poe(v,n,t,PE*1.5,pesaE(v,S,('asa1'+l,'asa2'+l,'asa3'+l,'corpo')))
        for j in (co,pu): bola(P,j,.052,PE*1.7,S,'asa2'+l)
        dente(P,[tuple(pu),tuple(pu+A([s*.03,.12,-.1])),tuple(pu+A([s*.1,.15,-.24]))],.034,S,'asa3'+l,0xc8b8d0)
        ded=[curva([tuple(pu),tuple(m),tuple(t)],13) for m,t in zip(meio,T9)]
        for d in ded: v,n,t=tubo(d,np.linspace(.03,.009,13)*(1+.35*np.exp(-((np.linspace(0,1,13)-.5)/.06)**2)),8);P.poe(v,n,t,PE*1.8,um(v,S,'asa3'+l));dente(P,[tuple(d[-1]),tuple(d[-1]+(d[-1]-d[-2])*.9)],.014,S,'asa3'+l,0xc8b8d0)
        def couro(A0,B0,pes,nu=9,arco=.2,sag=.07):
            m=len(A0);V=[];C=[];W=[]
            for i in range(m):
                v0=i/(m-1)
                for j in range(nu):
                    u=j/(nu-1);h=np.sin(np.pi*u);p=A0[i]*(1-u)+B0[i]*u;o=(A0[0]*(1-u)+B0[0]*u);p=p+(o-p)*h*arco*v0*v0;p=p+A([0,sag*h*np.sin(np.pi*min(1,v0*1.05)*.8),0]);V.append(p);nerv=.5+.5*np.sin(u*31+v0*9)*np.sin(v0*23);C.append(mix(mix(CV,CO,abs(u-.5)*1.7),CV*1.5,h*nerv*.35)*(1.05-.45*v0));W.append(pes(u,v0))
            t=[[i*nu+j,i*nu+j+1,(i+1)*nu+j] for i in range(m-1) for j in range(nu-1)]+[[i*nu+j+1,(i+1)*nu+j+1,(i+1)*nu+j] for i in range(m-1) for j in range(nu-1)];V=A(V);t=A(t);n=lis(V,t)
            if n[:,1].sum()<0: t=t[:,::-1];n=-n
            nm=[q[0] for q in S];I=A([[nm.index(k) for k,_ in w] for w in W]);P.poe(V,n,t,A(C),(I,A([[x for _,x in w] for w in W])))
        so3=lambda u,v:[('asa3'+l,1.),('corpo',0.),('corpo',0.),('corpo',0.)]
        for a,b in zip(ded,ded[1:]): couro(a,b,so3)
        # pano de dentro: do corpo até o quarto dedo, com a beira da frente seguindo o braço
        def dentro(u,v0): k=cl01((u-.02)/.16);b=cl01((u-.42)/.16);c=cl01((u-.8)/.2);return [('corpo',float(1-k)),('asa1'+l,float(k*(1-b))),('asa2'+l,float(k*b*(1-c))),('asa3'+l,float(k*b*c))]
        m,nu=13,17;V=[];C=[];W=[];qu=A([s*.12,.98,.5]);br=lambda u:om*(1-u/.46)+co*(u/.46) if u<.46 else co*(1-(u-.46)/.54)+pu*((u-.46)/.54)
        for i in range(m):
            v0=i/(m-1)
            for j in range(nu): u=j/(nu-1);h=np.sin(np.pi*u);fr=br(u);tr=qu*(1-u)+T9[3]*u;tr=tr+(fr-tr)*h*.24;md=(om*.4+qu*.6)*(1-u)+meio[3]*u;p=fr*(1-v0)**2+md*2*v0*(1-v0)+tr*v0*v0 if 0 else fr*(1-v0)+tr*v0;p=p+A([0,.07*h*np.sin(np.pi*v0)+.06*u*np.sin(np.pi*v0),0]);V.append(p);nerv=.5+.5*np.sin(u*40+v0*7)*np.sin(v0*19);C.append(mix(CV*.95,CV*1.5,nerv*.35)*(1.05-.4*v0)*(.75+.25*h));W.append(dentro(u,v0))
        t=[[i*nu+j,i*nu+j+1,(i+1)*nu+j] for i in range(m-1) for j in range(nu-1)]+[[i*nu+j+1,(i+1)*nu+j+1,(i+1)*nu+j] for i in range(m-1) for j in range(nu-1)];V=A(V);t=A(t);n=lis(V,t)
        if n[:,1].sum()<0: t=t[:,::-1];n=-n
        nm=[q[0] for q in S];P.poe(V,n,t,A(C),(A([[nm.index(k) for k,_ in w] for w in W]),A([[x for _,x in w] for w in W])))
        for i in range(4): a=A([s*.12+(i-1.5)*.028,.6,.15]);dente(P,[tuple(a),tuple(a+A([0,-.03,-.07])),tuple(a+A([0,-.11,-.085]))],.019,S,'perna'+l,0xc8b8d0)
    v,n=pontos(f,(-.4,.9,-.6),(.4,1.5,0),.026);k=v[:,2]<-.16;tufos(P,S,v[k],n[k],lambda p:mix(PC,rgb(0xb8a0d8),cl01((p[1]-1.1)/.2))*.85,(700,lambda p:.14,.024,.35),lambda p:A([p[0]*.8,-.55,.8]))
    guarda9('guimorc',[P,O,M],S,AVP)

# ═══ CORUJA ANCESTRAL: cabeção com disco no rosto, chifres de pluma, olho enorme de frente, peito largo e asa de três camadas listrada
def coru():
    S=AVS();P,O,M=Peca(),Peca(),Pv();BR,AZ,NO,GE,OU=rgb(0xb4bedc),rgb(0x34549e),rgb(0x0b1130),rgb(0x5c6a92),rgb(0x2a2c36);LU=rgb(0x58a8ff);up=A([0,1.,0]) # noite, prata velha e a ponta acesa
    def f(p):
        q=qs(p);d=eli(p,(0,1.03,.02),(.27,.27,.44));d=su(d,eli(p,(0,1.05,-.2),(.28,.29,.26)),.08);d=su(d,cap(p,(0,1.14,-.28),(0,1.29,-.44),.2,.19),.07);d=su(d,cap(q,(.14,1.12,-.12),(.62,1.2,-.17),.085,.055),.06);d=su(d,cap(q,(.62,1.2,-.17),(1.16,1.145,-.07),.055,.036),.03);d=su(d,cap(q,(1.16,1.145,-.07),(1.5,1.11,.03),.04,.016),.02);return su(d,cap(q,(.12,.88,.06),(.14,.66,.0),.11,.065),.05)
    casca(P,S,f,(-1.6,.5,-.72),(1.6,1.6,.6),.026,lambda v,n:mix(np.broadcast_to(GE*.8,v.shape),BR,cl01((-v[:,2]-.2)/.1)))
    CC=A([0,1.38,-.53])
    def cab(p):
        p=p-CC;w=qs(p);d=eli(p,(0,.01,.0),(.215,.195,.19));d=su(d,eli(w,(.085,.0,-.12),(.115,.14,.07)),.02)
        d=ss(d,eli(w,(.088,-.004,-.215),(.098,.118,.055)),.016);d=su(d,cap(w,(.008,.018,-.222),(.19,.16,-.135),.036,.03),.014);d=su(d,eli(p,(0,-.01,-.17),(.022,.07,.03)),.012);return d
    def corc(v,n):
        w=v-CC;x,y,z=np.abs(w[:,0]),w[:,1],w[:,2];r=np.hypot((x-.088)/.098,(y+.004)/.118);k=mix(np.broadcast_to(NO*1.5,v.shape),AZ*.6,cl01((-.02-y)/.1)*.6);d=(r<1.12)&(z<-.1);an=.5+.5*np.sin(np.arctan2(y+.004,x-.088)*26);di=mix(np.broadcast_to(GE*.9,v.shape),BR,an*cl01((r-.5)/.3)*.9);di=mix(di,NO*.5,cl01((.7-r)/.16));di=mix(di,NO,cl01((r-.96)/.05));so=np.abs(y-(.018+x*.78))<.05;return np.where((d&~(so&(x<.2)&(y>.0)&(z<-.17)))[:,None],di,np.where(so[:,None]&(z<-.1)[:,None],NO*1.2,k))
    casca(P,S,cab,tuple(CC+A([-.3,-.27,-.32])),tuple(CC+A([.3,.3,.26])),.0125,corc,'cabeca')
    v,n=pontos(cab,tuple(CC+A([-.3,-.27,-.32])),tuple(CC+A([.3,.3,.26])),.022);w=v-CC;k=(w[:,2]>-.13);tufos(P,S,v[k],n[k],lambda p:mix(NO*1.6,AZ*.8,cl01((CC[1]+.0-p[1])/.16))*.95,(720,lambda p:.1,.024,.12),lambda p:A([(p-CC)[0]*.6,(p-CC)[1]*.5-.25,.9]))
    for l,s in (('E',-1),('D',1)):
        e=CC+A([s*.085,-.004,-.176]);bola(P,e+A([0,0,.012]),.066,NO*.25,S,'cabeca',16,12);bola(O,e+A([0,-.004,-.006]),.056,rgb(0x3a80ff),S,'cabeca',18,14);casca(P,S,lambda p:eli(p,tuple(e+A([-s*.004,-.004,-.05])),(.0085,.036,.0165)),tuple(e+A([-.03,-.06,-.085])),tuple(e+A([.03,.06,.0])),.0045,rgb(0x010206),'cabeca')
        # sobrancelha e chifre de pluma: nascem no bico, sobem e abrem para trás
        for i in range(7): u=i/6;a=CC+A([s*(.02+u*.15),.045+u*.12,-.245+u*.08]);pena(P,S,a,a+A([s*(.1+u*.14),.1+u*.3,.03+u*.1]),.036+.02*u,mix(NO*1.6,AZ,.35*(i%2)),'cabeca',A([-s*.4,.3,-1.]),-.12,0,BR)
        for i in range(5): u=i/4;a=CC+A([s*(.13+u*.03),.13-u*.02,-.11+u*.05]);pena(P,S,a,a+A([s*(.2+u*.05),.44-u*.09,.14+u*.05]),.055,mix(NO*1.4,NO*2.2,u),'cabeca',A([-s*.6,.3,-.8]),-.1,0,AZ)
        for i in range(16): an=-1.9+i/15*3.0;a=CC+A([s*(.088+np.cos(an)*.092),-.004+np.sin(an)*.112,-.16]);pena(P,S,a,a+A([s*np.cos(an)*.075,np.sin(an)*.075,-.0]),.024,mix(BR,NO,.85*(i%2)),'cabeca',A([0,0,-1.]),.25,0,NO*1.5)
    b=curva([CC+A([0,-.005,-.19]),CC+A([0,-.03,-.275]),CC+A([0,-.1,-.315]),CC+A([0,-.19,-.275])],10);vv,nn,tt=tubo(b,A([.04,.046,.048,.046,.042,.036,.029,.02,.011,.001]),9);P.poe(vv,nn,tt,mix(np.broadcast_to(OU*1.1,vv.shape),rgb(0x08080c),cl01((CC[1]-.05-vv[:,1])/.04)),um(vv,S,'cabeca'))
    r=np.random.default_rng(2)
    for l,s in (('E',-1),('D',1)): # asa larga e arredondada
        for i in range(11): u=i/10;a=(s*(1.1+u*.38),1.145-u*.03,-.05+u*.05);g=.12+u*1.15;L=1.0+.26*np.sin(u*3);pena(P,S,a,(a[0]+s*np.sin(g)*L,a[1]-.03+u*.12,a[2]+np.cos(g)*L),.098,mix(BR,GE,.3)*.95,'asa3'+l,up,.05,.7,NO*.9,LU)
        for i in range(14): u=i/13;x=.2+u*.93;a=(s*x,1.15+np.sin(u*3)*.05,-.13+u*.05);L=.9+.08*np.sin(u*3.1);pena(P,S,a,(a[0]+s*(.02+u*.12),a[1]-.07,a[2]+L),.086,mix(BR,GE,.25+.3*(i%2)),'asa1'+l if u<.46 else 'asa2'+l,up,.05,.65,NO*.9,AZ*1.2)
        for z,(f0,L,w9,c9) in enumerate(((0,.6,.074,mix(GE,AZ,.35)),(.5,.42,.064,AZ*.7),(1,.27,.055,NO*2.2))):
            for i in range(16): u=i/15;x=.15+u*1.05;a=(s*x,1.19+z*.006+np.sin(u*3)*.045,-.2+u*.07);pena(P,S,a,(a[0]+s*.03,a[1]-.015,a[2]+L),w9,c9*(.88+r.random()*.24),'asa1'+l if u<.46 else 'asa2'+l,up,.05,0,BR)
        for d0,k in ((-.06,0),(0,-.04),(.06,0),(0,.09)): # pé de rapina emplumado, garra de ferro
            e=(s*.14+d0,.55,-.1+k*.5) if k<.05 else (s*.14,.57,.1);vv,nn,tt=tubo(curva([(s*.14,.7,.01),(s*.14+d0*.6,.61,(-.03 if k<.05 else .05)),e],6),np.linspace(.045,.032,6),7);P.poe(vv,nn,tt,OU*.9,um(vv,S,'perna'+l));dente(P,[e,tuple(A(e)+A([0,-.015,-.08 if k<.05 else .07])),tuple(A(e)+A([0,-.2,-.1 if k<.05 else .085]))],.04,S,'perna'+l,0x20242c)
    for i in range(11): u=i/10*2-1;pena(P,S,(u*.09,1.0,.38),(u*.5,.92,1.1-abs(u)*.1),.1,mix(BR,GE,.3),'rabo',up,.05,.65,NO*.9,LU)
    # o corpo é coberto de penas em fileiras, uma deitada na outra: peito de prata listrado, costas cor de noite com a ponta acesa
    v,n=pontos(f,(-.45,.55,-.75),(.45,1.62,.62),.05);k=(np.abs(v[:,0])<.34);v,n=v[k],n[k];q=np.argsort(-v[:,2]);rr=np.random.default_rng(4)
    for i in q:
        p,m=v[i],n[i];pe9=p[1]<.86 and abs(p[0])>.05;d=A([p[0]*.25,-.5 if not pe9 else -1.,.85 if not pe9 else .1]);d=d-m*(d@m);l=np.linalg.norm(d)
        if l<.15: continue
        d/=l;fr=p[2]<-.12 and m[2]<.25;L=(.15 if fr else .18)*(.9+rr.random()*.25)*(.75 if pe9 else 1);cor=mix(GE,BR,rr.random()*.35) if fr or pe9 else mix(NO*1.6,AZ*.45,rr.random()*.6)
        pena(P,S,p+m*.004,p+d*L+m*.022,.043,cor,('corpo','pescoco','pernaE','pernaD') if p[1]<1.2 else ('corpo','pescoco'),m,.12,.5 if fr and not pe9 else 0,(BR if fr and not pe9 else LU*.8 if rr.random()<.25 else AZ) if not pe9 else None,NO*.8)
    guarda9('guicoru',[P,O,M],S,AVP)
AQ='mod/feras_9.json';VE=json.load(open(AQ)) if os.path.exists(AQ) else {}
for q in QUER: globals()[q]()
VE.update(JS);json.dump({k:VE[k] for k in VE if k.startswith('gui')},open(AQ,'w'))
