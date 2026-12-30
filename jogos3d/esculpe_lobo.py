# Lobo (Evandro, 30/12/2026): python3 esculpe_lobo.py → mod/f_lobo9.bin e mod/feras_l.json. Corpo próprio: peito fundo, barriga recolhida, perna comprida, focinho longo, juba no pescoço e cauda cheia.
# A cor sai em tons de cinza; cada tipo de lobo recebe a sua no jogo. Frente = -z.
F=open('esculpe_feras.py').read();exec(F.split("quadru('urso',")[0])
src=F[F.index('def quadru('):F.index('def pontos(')]
corpo='''    def f(p):
        x=np.abs(p[...,0]);y,z=p[...,1],p[...,2];q=np.stack([x,y,z],-1)
        d=eli(p,(0,.9,-.36),(.165,.25,.25));d=su(d,eli(p,(0,.93,-.08),(.15,.19,.34)),.08);d=su(d,eli(p,(0,.99,.22),(.11,.125,.28)),.08);d=su(d,eli(p,(0,.97,.47),(.135,.165,.2)),.07);d=su(d,eli(p,(0,.76,-.42),(.09,.14,.15)),.06);d=su(d,cap(p,(0,1.08,-.3),(0,1.08,.4),.055,.05),.05)
        d=su(d,cap(p,(0,1.0,-.45),tuple(cab+A([0,-.02,.1])),.165,.11),.09)
        d=su(d,eli(q,(.14,.92,-.38),(.055,.17,.12)),.02);d=su(d,eli(q,(.155,.79,-.36),(.05,.11,.08)),.018)
        l=cap(q,(.14,.8,-.41),(.15,.47,-.37),.068,.046);l=su(l,cap(q,(.15,.47,-.37),(.145,.13,-.41),.043,.033),.018);l=su(l,eli(q,(.15,.46,-.36),(.042,.05,.045)),.015)
        t=eli(q,(.125,.83,.48),(.075,.2,.155));t=su(t,cap(q,(.135,.78,.45),(.15,.52,.36),.085,.05),.035);t=su(t,cap(q,(.15,.52,.36),(.15,.27,.6),.047,.03),.02);t=su(t,cap(q,(.15,.27,.6),(.15,.08,.54),.031,.036),.015)
        for a,zp in ((0,-.44),(1,.51)):
            c=eli(q,(.147,.05,zp),(.054,.05,.08))
            for i in (-1.5,-.5,.5,1.5): c=su(c,eli(q,(.147+i*.026,.034,zp-.075+abs(i)*.01),(.018,.03,.038)),.007)
            if a: t=su(t,c,.02)
            else: l=su(l,c,.02)
        d=su(d,np.maximum(l,.004-y),.03);d=su(d,np.maximum(t,.004-y),.03)
        for i in range(5): d=ss(d,cap(q,(.18,1.0,-.14+i*.06),(.14,.79,-.09+i*.055),.007,.007),.018)
        c=curva([(0,1.03,.6),(0,.95,.78),(0,.74,.93),(0,.52,1.06)],8)
        R=[.045,.055,.068,.078,.082,.078,.062,.036]
        for i,(a,b) in enumerate(zip(c,c[1:])): d=su(d,cap(p,a,b,R[i],R[i+1]),.03)
        j=su(cap(p,(0,.99,-.4),tuple(cab+A([0,-.035,.1])),.205,.14),eli(p,(0,.86,-.47),(.15,.2,.15)),.07);j=su(j,cap(p,(0,1.13,-.45),(0,1.12,-.1),.09,.05),.08)
        an=np.arctan2(p[...,0],p[...,1]-1.0);j=j-.009*np.sin(an*9+z*16)*np.sin(z*21+an*3);d=su(d,j,.04)
        d=su(d,eli(q,(.12,.8,.5),(.075,.17,.12)),.07)
        # força: ombro, peito e coxa saltados, tudo mais grosso acima da pata
        d=su(d,eli(q,(.16,.93,-.38),(.085,.19,.15)),.035);d=su(d,eli(q,(.17,.74,-.38),(.062,.13,.09)),.03);d=su(d,eli(q,(.075,.8,-.56),(.085,.13,.08)),.04);d=su(d,eli(q,(.145,.84,.45),(.085,.18,.15)),.035);d=su(d,eli(p,(0,1.08,-.33),(.13,.09,.2)),.06)
        d=d-.021*np.clip((y-.09)/.12,0,1)
        return d
'''
s2=src[:src.index('    def f(p):')]+corpo+src[src.index("    v,n,t,ao=malha(f,"):]
# cabeça de lobo: testa larga, focinho reto e comprido, bochecha, lábio marcado
s2=s2.replace("return su(d,e,.02)",'''d=su(d,cap(pc,(0,.012,-.1),(0,-.03,-.3),.036,.03),.03);d=su(d,eli(pc,(0,.062,.0),(.088,.062,.1)),.04);d=su(d,eli(w,(.036,.046,-.085),(.03,.016,.03)),.025);d=su(d,eli(w,(.055,-.035,-.02),(.045,.06,.08)),.03);d=su(d,cap(w,(.03,-.03,-.13),(.026,-.045,-.27),.034,.026),.025);d=su(d,cap(w,(.022,.046,-.122),(.082,.064,-.078),.009,.009),.012);d=ss(d,cap(w,(0,-.074,-.31),(.058,-.07,-.15),.006,.005),.009);return su(d,e,.018)''')
# orelha em triângulo, larga embaixo, pontuda e com a concha aberta para a frente
i=s2.index("        e=eli(w,k['oe'],k['ot'])");j=s2.index('d=su(d,cap(pc,(0,.012',i)
s2=s2[:i]+'''        h=np.clip((w[...,1]-.055)/.16,0,1);cx=.066+h*.026;rx=.046*(1-h)+.003;e=np.maximum(np.hypot((w[...,0]-cx),(w[...,2]-.03-h*.012)*1.9)-rx,np.maximum(.04-w[...,1],w[...,1]-.215))*.8
        e=np.maximum(e,-(np.hypot((w[...,0]-cx+.002),(w[...,2]-.008-h*.012)*1.6)-rx*.68));
        '''+s2[j:]
s2=s2.replace("k['pa']*1.45+abs(i)*.014])","k['pa']*1.45+.034+abs(i)*.008])").replace("a=A([s*(X*1.02+i*k['pa']*.48),.05,","a=A([s*(X*1.02+i*k['pa']*.48),.036,")
s2=s2.replace('grava(nome,[P,O,M]','grava(nome,[P,O,M9]')
exec(s2)
g=lambda k:A([k,k,k]);ES,ME,CL=g(.13),g(.34),g(.86)
def cl(v):
    return _cl(v)
def _cl(v):
    k=mix(np.broadcast_to(ME,v.shape),ES,np.clip((v[:,1]-.98)/.1,0,1)*.9);k=mix(k,CL,np.clip((.82-v[:,1])/.1,0,1)*np.clip((.15-np.abs(v[:,0]))/.05,0,1)*(v[:,1]>.6)*.8);k=mix(k,CL,np.clip((.96-v[:,1])/.12,0,1)*np.clip((-.42-v[:,2])/.08,0,1)*np.clip((.17-np.abs(v[:,0]))/.06,0,1)*(v[:,1]>.62)*.8);k=mix(k,CL,np.clip((.45-v[:,1])/.3,0,1)*.5);return mix(k,ES,np.clip((v[:,2]-.85)/.2,0,1)*.9)
def cc(w,x):
    k=mix(np.broadcast_to(ME,w.shape),ES,np.clip((w[:,1]-.02)/.07,0,1)*.9);k=mix(k,CL,np.clip((-.035-w[:,1])/.03,0,1)*.95);k=mix(k,ES,np.clip(1-np.abs(x-.02)/.03,0,1)*(w[:,2]<-.12)*(w[:,1]>-.03)*.55);return mix(k,CL,np.exp(-((x-.052)**2+(w[:,1]-.074)**2)/.00035)*(w[:,2]<-.05)*.9)
# pelo macio: nada de lasca solta. O volume da juba, da cauda e do culote faz parte do corpo; por cima vão poucas mechas grossas, deitadas e arredondadas. O fio fino é pintado no jogo (pelo9 em feras.js)
def pl(P,S,f,fh,u,Tz,Fz,H):
    v,n,t,ao=malha(f,(-.45,-.01,-1.0),(.45,1.5,1.25),.034);M9.poe(v,n,t,cl(v)*np.clip(ao+.25,0,1)[:,None],pesa(v,S))
    v,n,t,ao=malha(fh,tuple(u+A([-.3,-.26,-.42])),tuple(u+A([.3,.36,.24])),.026);w=v-u;M9.poe(v,n,t,cc(w,np.abs(w[:,0]))*np.clip(ao+.25,0,1)[:,None],um(v,S,'cabeca'))
M9=Peca()
def cj(p):
    k=mix(ME,ES,np.clip((p[1]-1.02)/.14,0,1)*.9);return mix(k,CL,np.clip((.97-p[1])/.12,0,1)*(abs(p[0])<.17)*.85)
quadru('lobo9',dict(boca=.026,presas=.72,eo=.0135,brava=.35,h=1.06,x=.145,zf=-.41,zt=.48,r=.23,gordo=0,cab=(0,1.26,-.86),pes=.12,pa=.056,rabo=1,malha=.0165,foc=.17,cr=(.1,.1,.125),fr=.047,ol=(.049,.028,-.107),oe=(.078,.15,.03),ot=(.036,.085,.022),olho=0xffffff,garra=.032,cor=cl,corc=cc,pelo=pl))
json.dump(JS,open('mod/feras_l.json','w'))
