# Leão e Urso de montaria (Evandro, 30/12/2026): python3 esculpe_leao.py → mod/f_leaom.bin, mod/f_ursom.bin e mod/feras_m.json. Terceiro grupo = sela (some no bicho solto).
# Aproveita as peças de esculpe_feras.py; o corpo do leão é outro: peito fundo, cintura fina, ombro e coxa marcados. Frente = -z.
import sys
F=open('esculpe_feras.py').read();exec(F.split("quadru('urso',")[0])
UR="quadru('ursom',"+F.split("quadru('urso',")[1].split('\n')[0]
CO,PA,OU,TC=rgb(0x7a4626),rgb(0x3c2214),rgb(0xe0b040),rgb(0x2f5fae)
def selaria(f,M,S,z0,z1,yb,topo,X,cab,pano=TC,foc=.3):
    def peca(g,cor,lo=(-.6,.1,-.5),hi=(.6,1.75,.7),h=.019,o=None):
        v,n,t,ao=malha(g,lo,hi,h);c=cor(v) if callable(cor) else np.broadcast_to(cor,v.shape);M.poe(v,n,t,c*np.clip(ao+.15,0,1)[:,None],pesa(v,S) if o is None else um(v,S,o))
    zm,zr=(z0+z1)/2,(z1-z0)/2;bor=lambda v:np.maximum(np.abs(v[:,2]-zm)-(zr-.045),(yb+.05)-v[:,1])
    peca(lambda p:np.maximum(np.maximum(f(p)-SEL.get('of',.026),.004-f(p)),np.maximum(np.abs(p[...,2]-zm)-zr,yb-p[...,1])),lambda v:mix(np.broadcast_to(pano,v.shape),OU,np.clip(bor(v)/.008,0,1)*(np.clip(bor(v)/.008,0,1)<1.1)))
    # assento de couro, com a frente e o encosto altos
    zs=zm+.0;y=topo;peca(lambda p:su(su(np.maximum(np.maximum(f(p)-.062,.015-f(p)),np.maximum(np.abs(p[...,2]-zs)-zr*.62,(y-.15)-p[...,1])),eli(p,(0,y+.07,zs-zr*.62),(.085,.085,.05)),.05),eli(p,(0,y+.065,zs+zr*.66),(.16,.09,.05)),.06),lambda v:mix(np.broadcast_to(CO,v.shape),PA,np.clip((np.abs(v[:,0])-.1)/.12,0,1)*.6))
    peca(lambda p:np.maximum(np.maximum(f(p)-.03,.004-f(p)),np.maximum(np.abs(p[...,2]-zs+zr*.3)-.032,p[...,1]-(yb+.05))),PA) # barrigueira
    for s in (-1,1): # estribo e rédea
        a=A([s*(X+.1),yb+.06,zs-.02]);v,n,t=tubo(curva([a+A([-s*.02,.14,0]),a,a+A([s*.012,-.16,0])],6),np.full(6,.012),6);M.poe(v,n,t,PA,um(v,S,'peito'));an=np.linspace(0,2*np.pi,14);v,n,t=tubo(np.stack([np.full(14,a[0]+s*.012),a[1]-.215+np.cos(an)*.055,a[2]+np.sin(an)*.05],-1),np.full(14,.009),6);M.poe(v,n,t,OU,um(v,S,'peito'))
SEL={}
def armadura(M,S,H,X,Tz,Fz,r,u,k):
    k=SEL;selaria(k['f'],M,S,*k['z'],k['yb'],k['topo'],k['X'],u)
src=F[F.index('def quadru('):F.index('def pontos(')]
# guarda a forma do corpo para a sela encostar nela
src=src.replace("    if k.get('arm'): armadura(","    SEL['f']=f\n    if k.get('arm'): armadura(")
grava0=grava
def grava(nome,ps,S,pais): grava0(nome,[Pv(),Pv(),ps[2]] if nome=='ursom' else ps,S,pais) # o corpo do urso é o mesmo de f_urso.bin: aqui vai só a sela
exec(src);SEL.update(z=(-.3,.3),yb=.82,topo=1.44,X=.36,of=.058);SEL['sel']=1
if 'urso' in sys.argv or len(sys.argv)<2: exec(UR)
corpo='''    def f(p):
        x=np.abs(p[...,0]);y,z=p[...,1],p[...,2];q=np.stack([x,y,z],-1)
        d=eli(p,(0,.94,-.4),(.215,.29,.27));d=su(d,eli(p,(0,.945,-.08),(.19,.22,.36)),.08);d=su(d,eli(p,(0,.975,.24),(.145,.155,.3)),.08);d=su(d,eli(p,(0,.975,.54),(.17,.2,.22)),.08);d=su(d,eli(p,(0,1.135,-.36),(.085,.07,.2)),.06);d=su(d,eli(p,(0,.8,-.56),(.13,.16,.13)),.06)
        d=su(d,cap(p,(0,1.02,-.5),tuple(cab+A([0,-.03,.1])),.2,.15),.09)
        d=su(d,eli(q,(.175,.95,-.43),(.075,.2,.15)),.022);d=su(d,eli(q,(.195,.8,-.36),(.066,.13,.1)),.018);d=su(d,eli(q,(.18,.79,-.52),(.06,.12,.07)),.018)
        l=cap(q,(.185,.82,-.47),(.195,.47,-.45),.092,.062);l=su(l,eli(q,(.2,.44,-.445),(.056,.07,.058)),.02);l=su(l,cap(q,(.198,.44,-.45),(.195,.11,-.505),.056,.044),.02);l=su(l,eli(q,(.205,.33,-.455),(.045,.1,.05)),.02)
        t=eli(q,(.155,.84,.53),(.1,.235,.185));t=su(t,cap(q,(.17,.78,.5),(.195,.49,.44),.115,.068),.04);t=su(t,cap(q,(.195,.48,.44),(.195,.21,.655),.064,.04),.025);t=su(t,eli(q,(.197,.4,.54),(.042,.1,.05)),.02);t=su(t,cap(q,(.195,.2,.655),(.195,.07,.6),.042,.05),.02)
        for a,zp in ((0,-.53),(1,.57)):
            c=eli(q,(.195,.06,zp),(.078,.062,.105))
            for i in (-1.5,-.5,.5,1.5): c=su(c,eli(q,(.195+i*.036,.044,zp-.09+abs(i)*.012),(.025,.04,.045)),.01)
            if a: t=su(t,c,.03)
            else: l=su(l,c,.03)
        d=su(d,np.maximum(l,.004-y),.035);d=su(d,np.maximum(t,.004-y),.035)
        for i in range(5): d=ss(d,cap(q,(.235,1.03,-.17+i*.065),(.2,.8,-.1+i*.06),.009,.009),.022)
        c=curva([(0,1.03,.7),(0,.93,.93),(0,.66,1.08),(0,.44,1.25)],8)
        for a,b in zip(c,c[1:]): d=su(d,cap(p,a,b,.032,.026),.02)
        return d
'''
s2=src[:src.index('    def f(p):')]+corpo+src[src.index("    v,n,t,ao=malha(f,"):]
s2=s2.replace("return su(d,e,.02)",'''d=su(d,eli(w,(.05,-.055,-.215),(.068,.058,.075)),.03);d=su(d,eli(pc,(0,-.125,-.17),(.062,.045,.07)),.03);d=su(d,eli(w,(.1,-.02,-.06),(.07,.09,.1)),.04);d=su(d,cap(pc,(0,.06,-.13),(0,.012,-.25),.052,.05),.03);d=ss(d,cap(pc,(0,-.05,-.31),(0,-.1,-.29),.006,.006),.01);d=ss(d,cap(w,(0,-.1,-.29),(.085,-.092,-.2),.006,.005),.01);d=su(d,cap(w,(.028,.066,-.172),(.118,.092,-.118),.02,.022),.014);d=su(d,cap(w,(.05,.008,-.165),(.115,.022,-.125),.016,.018),.012);return su(d,e,.02)''')
exec(s2)
PE,BA,DO=rgb(0xc88a42),rgb(0xf0d4a0),rgb(0x9a5f28);J1,J2,J3=rgb(0xf2b048),rgb(0xc87426),rgb(0x7a3c14)
def cl(v):
    k=mix(np.broadcast_to(PE,v.shape),DO,np.clip((v[:,1]-1.04)/.12,0,1)*.6);k=mix(k,BA,np.clip((.83-v[:,1])/.08,0,1)*(np.abs(v[:,0])<.13)*(v[:,1]>.55)*(v[:,2]<.62)*.9);k=mix(k,BA,np.clip((.13-v[:,1])/.1,0,1)*.35);return mix(k,J3,np.clip((v[:,2]-1.12)/.05,0,1)*(v[:,1]<.7))
def pl(P,S,f,fh,u,Tz,Fz,H):
    ju=lambda p:su(su(eli(p,tuple(u+A([0,.03,.16])),(.285,.3,.17)),cap(p,(0,1.13,-.76),(0,1.03,-.52),.28,.215),.08),eli(p,(0,.76,-.64),(.17,.24,.15)),.08)
    def cj(p): q=np.clip(np.linalg.norm((p-u)[:2])/.36,0,1);z=np.clip((p[2]-u[2])/.6,0,1);b=np.clip((.95-p[1])/.35,0,1);return mix(mix(J1,J2,np.clip(q*1.1+z*.5-.35,0,1)),J3,np.clip(z*.9+b*.7-.35,0,1))
    v,n,t,ao=malha(lambda p:ss(ju(p)+.035,eli(p,tuple(u+A([0,-.02,-.12])),(.17,.2,.24)),.03),(-.5,.35,-1.35),(.5,1.75,-.1),.03);P.poe(v,n,t,np.stack([cj(p)*.7 for p in v])*np.clip(ao+.2,0,1)[:,None],pesa(v,S))
    v,n=pontos(ju,(-.6,.3,-1.4),(.6,1.8,0),.038);w=v-u;k=~((np.abs(w[:,0])<.165)&(w[:,1]<.19)&(w[:,1]>-.23)&(w[:,2]<.1));v,n=v[k],n[k]
    fl=lambda p:A([(p-u)[0]*1.7,(p-u)[1]*1.3-.38,.5]);tufos(P,S,v,n,lambda p:cj(p)*1.06,(1700,lambda p:.23+.07*(p[1]<.95),.045,.42),fl)
    v,n=pontos(f,(-.1,.3,1.14),(.1,.7,1.35),.02);tufos(P,S,v,n,lambda p:J3*1.25,(130,lambda p:.17,.026,.45),lambda p:A([0,-.7,.6]))
SEL.update(z=(-.2,.34),yb=.8,topo=1.13,X=.17,of=.026)
quadru('leaom',dict(boca=0,presas=.45,eo=.0175,brava=.9,arm=1 and dict(x=1),h=1.06,x=.19,zf=-.47,zt=.56,r=.3,gordo=0,cab=(0,1.3,-1.0),pes=.2,pa=.082,rabo=1,malha=.022,foc=.1,cr=(.168,.165,.16),fr=.1,ol=(.078,.04,-.137),oe=(.15,.165,.03),ot=(.052,.055,.028),olho=0xffb830,garra=.03,cor=cl,corc=lambda w,x:mix(mix(np.broadcast_to(PE*1.08,w.shape),BA,np.clip((-w[:,2]-.1)/.07,0,1)*(w[:,1]<-.015)*.95),DO,np.clip((w[:,1]-.05)/.1,0,1)*.35),pelo=pl))
json.dump(JS,open('mod/feras_m.json','w'))
