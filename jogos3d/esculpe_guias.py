# Avatares (Evandro, 01/01/2027): pantera sombria, corvo espectral e a caveira que o rodeia. python3 esculpe_guias.py → mod/f_pantera.bin, mod/f_corvo9.bin, mod/caveira9.bin, mod/feras_g.json. Frente = -z.
F=open('esculpe_feras.py').read();exec(F.split("quadru('urso',")[0])
L=open('esculpe_leao.py').read()
src=F[F.index('def quadru('):F.index('def pontos(')]
corpo=L[L.index("corpo='''")+9:L.index("'''\ns2=")]
# felino magro: peito menor, barriga recolhida, pescoço mais fino, cauda comprida que sobe na ponta
corpo=corpo.replace("(.215,.29,.27)","(.185,.255,.26)").replace("(.19,.22,.36)","(.16,.19,.36)").replace("(.145,.155,.3)","(.12,.13,.3)").replace("(.17,.2,.22)","(.15,.18,.22)").replace("(.13,.16,.13)),.06)","(.1,.12,.11)),.06)").replace(",.2,.15),.09)",",.165,.125),.09)")
corpo=corpo.replace("curva([(0,1.03,.7),(0,.93,.93),(0,.66,1.08),(0,.44,1.25)],8)","curva([(0,1.02,.68),(0,.92,.9),(0,.62,1.06),(0,.38,1.28),(0,.4,1.52),(0,.52,1.66)],14)").replace("cap(p,a,b,.032,.026)","cap(p,a,b,.038,.034)")
s2=src[:src.index('    def f(p):')]+corpo+src[src.index("    v,n,t,ao=malha(f,"):]
s2=s2.replace("Tz+.85)","Tz+1.3)")
# cabeça: crânio redondo e largo, focinho curto e quadrado, bochecha do maxilar, sobrancelha baixa
s2=s2.replace("return su(d,e,.02)",'''d=su(d,eli(w,(.04,-.05,-.19),(.052,.045,.06)),.022);d=su(d,eli(pc,(0,-.115-op*.5,-.14),(.05,.032,.07)),.02);d=su(d,eli(w,(.088,-.035,-.045),(.06,.08,.09)),.035);d=su(d,cap(pc,(0,.07,-.1),(0,.005,-.225),.042,.038),.03);d=su(d,cap(w,(.022,.05,-.165),(.105,.085,-.1),.017,.019),.012);d=su(d,cap(w,(.045,.0,-.15),(.1,.012,-.11),.014,.014),.012);return su(d,e,.016)''')
i=s2.index("        e=eli(w,k['oe'],k['ot'])");j=s2.index('d=su(d,eli(w,(.04,-.05,-.19)',i)
s2=s2[:i]+'''        h=np.clip((w[...,1]-.07)/.12,0,1);cx=.1+h*.012;rx=.052*np.sqrt(np.clip(1-h*h,0,1))+.002;e=np.maximum(np.hypot((w[...,0]-cx),(w[...,2]-.03-h*.008)*1.7)-rx,np.maximum(.04-w[...,1],w[...,1]-.186))*.8
        e=np.maximum(e,-(np.hypot((w[...,0]-cx+.002),(w[...,2]-.006-h*.008)*1.5)-rx*.7));
        '''+s2[j:]
exec(s2)
g=lambda k:A([k,k,k]);ES,ME,CL=g(.1),g(.3),g(.62)
def cl(v):
    k=mix(np.broadcast_to(ME,v.shape),ES,np.clip((v[:,1]-.9)/.2,0,1)*.7)
    # rosetas apagadas, como na pantera de verdade: só aparecem na luz
    q=np.sin(v[:,2]*23+np.sin(v[:,1]*17)*1.4)*np.sin(v[:,1]*25+v[:,2]*6);k=mix(k,ES*.5,np.clip(1-np.abs(q-.45)/.16,0,1)*(v[:,1]>.5)*.55)
    return k
def cc(w,x): k=mix(np.broadcast_to(ME,w.shape),ES,np.clip((w[:,1]-.0)/.1,0,1)*.7);return mix(k,CL,np.clip((-w[:,1]-.03)/.03,0,1)*np.clip((-w[:,2]-.15)/.04,0,1)*.5)
def nada(*a): pass
quadru('pantera',dict(boca=.06,presas=1.25,eo=.0165,brava=.8,h=1.06,x=.17,zf=-.47,zt=.56,r=.27,gordo=0,cab=(0,1.2,-.98),pes=.16,pa=.078,rabo=1,malha=.02,foc=.075,cr=(.132,.128,.14),fr=.072,ol=(.062,.03,-.118),oe=(.1,.14,.03),ot=(.05,.05,.025),olho=0xffffff,garra=.045,cg=0xa09a94,cor=cl,corc=cc,pelo=nada))
GZ=g
# corvo: o corpo da águia, com a cabeça de corvo (bico comprido, grosso e escuro), crista de penas e barba no pescoço
a=F[F.index('def aguia():'):F.index("aguia();json")]
a=a.replace("D1,D2,BR=rgb(0x3c2412),rgb(0x7c5226),rgb(0xb07a34);AM=rgb(0xd8a028);CZ=rgb(0x24211f)","D1,D2,BR=GZ(.09),GZ(.26),GZ(.2);AM=GZ(.12);CZ=GZ(.07)").replace("rgb(0xffc21a)","GZ(1.)").replace("grava('aguia'","grava('corvo9'")
i=a.index("    b=curva([(0,1.295,-.57)");j=a.index("    def pena(")
a=a[:i]+'''    b=curva([(0,1.315,-.56),(0,1.325,-.66),(0,1.318,-.78),(0,1.285,-.88),(0,1.235,-.935)],14);vv,nn,tt=tubo(b,A([.05,.054,.054,.052,.05,.047,.043,.039,.034,.028,.022,.015,.008,.001]),10);P.poe(vv,nn,tt,np.broadcast_to(CZ*1.6,vv.shape),um(vv,S,'cabeca'));vv,nn,tt=tubo(curva([(0,1.262,-.56),(0,1.245,-.68),(0,1.225,-.8),(0,1.215,-.86)],8),A([.04,.038,.035,.03,.025,.018,.01,.001]),8);P.poe(vv,nn,tt,np.broadcast_to(CZ*1.2,vv.shape),um(vv,S,'cabeca'))
'''+a[j:]
a=a.replace("    for i in range(9): u=i/8*2-1;pena(",'''    for i in range(15): u=i/14;s=(i%3-1);pena((s*.035,1.375-u*.05,-.56+u*.16),(s*.075,1.47-u*.1,-.36+u*.3),.022,mix(D1,D2,.3),'cabeca',up,.1)
    for i in range(26): s=((i*7)%13)/6-1;u=i/25;pena((s*.1,1.2-u*.1,-.47+u*.1),(s*.15,1.03-u*.12,-.44+u*.06),.026,mix(D1,D2,.5*(i%2)),'pescoco',A([0,.2,-1.]),.08)
    for i in range(9): u=i/8*2-1;pena(''')
def pontos(f,lo,hi,h): v,n,t,ao=malha(f,lo,hi,h);return v,n
exec(a);aguia()
# caveira: testa redonda, órbitas fundas, maçã do rosto, nariz, dentes e queixo. Tamanho: uns 30 cm, centro na origem, olha para +z
def cv(p):
    x=np.abs(p[...,0]);q=np.stack([x,p[...,1],p[...,2]],-1)
    d=eli(p,(0,.045,-.02),(.106,.108,.12));d=su(d,eli(p,(0,.07,.05),(.088,.07,.07)),.03);d=su(d,eli(q,(.06,-.03,.075),(.035,.03,.04)),.02);d=su(d,cap(q,(.066,-.028,.08),(.098,-.02,.0),.014,.012),.012);d=su(d,eli(p,(0,-.055,.085),(.045,.04,.038)),.018);d=su(d,cap(q,(.014,.028,.112),(.072,.032,.092),.013,.013),.01)
    d=ss(d,eli(q,(.041,.0,.112),(.029,.027,.045)),.008);d=ss(d,np.maximum(eli(p,(0,-.032,.13),(.017,.022,.035)),-.05-p[...,1]),.005);d=ss(d,eli(q,(.098,-.01,.045),(.022,.035,.04)),.02)
    m=su(cap(q,(.0,-.135,.085),(.05,-.125,.06),.02,.018),cap(q,(.05,-.125,.06),(.082,-.055,-.01),.018,.013),.012);m=su(m,eli(p,(0,-.118,.09),(.042,.018,.025)),.012)
    for i in range(4):
        u=.007+i*.0125;zz=.118-i*i*.0035;d=su(d,eli(q,(u,-.087,zz),(.0062,.014,.0075)),.003);m=su(m,eli(q,(u,-.105,zz-.004),(.0058,.012,.007)),.003)
    return su(d,m,.004)
v,n,t,ao=malha(cv,(-.16,-.19,-.19),(.16,.19,.19),.0072);P=Peca();c=mix(g(.8)*1.,g(.1),np.clip((.62-ao)/.4,0,1));fu=np.clip(1.25-np.hypot((np.abs(v[:,0])-.041)/.03,v[:,1]/.028),0,1)*(v[:,2]<.108)*(v[:,2]>.04);c=mix(c,g(.03),np.clip(fu*4,0,1));P.poe(v,n,t,c*np.clip(ao+.15,0,1)[:,None],(np.zeros((len(v),4),int),np.tile([1.,0,0,0],(len(v),1))));open('mod/caveira9.bin','wb').write(P.sai());print('caveira',P.k)
json.dump(JS,open('mod/feras_g.json','w'))
