# Elfo da pintura: armadura de aço azulado gravada, frisos de ouro, capa e túnica azul-marinho, cabelo louro solto.
from feitos import *
ACO,ACE,NOI,MAR=rgb(0x8096c0),rgb(0x34446c),rgb(0x10141f),rgb(0x3a2415)
def placa(s,F,nu,nv,W,g='metal',cor=ACO,esp=.004,friso=.0036,lados='ubdf',tom=None,dentro=.35):
    """chapa lisa: F(u,v) com u,v de 0 a 1 dá o ponto; friso de ouro nas beiradas"""
    U,V_=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv),indexing='ij');P=F(U.ravel(),V_.ravel());t=[]
    for i in range(nu-1):
        for j in range(nv-1): a=i*nv+j;t+=[[a,a+1,a+nv],[a+1,a+nv+1,a+nv]]
    t=A(t);n=normais(P,t);ct=P.mean(0) if callable(W) else P.mean(0);w=W(P) if callable(W) else np.repeat(W,len(P),0);return P,t,n,w,U.ravel(),V_.ravel()
def poe_placa(s,F,nu,nv,W,centro,g='metal',cor=ACO,esp=.004,friso=.0036,tom=None):
    P,t,n,w,U,V_=placa(s,F,nu,nv,W);c=centro(P)
    if (n*(P-c)).sum()<0: t=t[:,::-1];n=-n
    b=np.minimum(np.minimum(U,1-U)*nu,np.minimum(V_,1-V_)*nv);so=(.5+.5*ss(0,3,b)) if tom is None else tom(U,V_);co=np.outer(so,cor) if np.ndim(cor)==1 else cor;s.poe(g,P,n,t,co,w);s.poe(g,P-n*esp,-n,t[:,::-1],co*.3,w)
    if friso:
        I=np.arange(nu*nv).reshape(nu,nv);k=np.concatenate([I[0,:],I[1:,-1],I[-1,-2::-1],I[-2::-1,0]]);s.tubo('ouro',P[k]-n[k]*esp*.5,friso,A([.95]*3),6,w[k],1.,n[k])
    return P.reshape(nu,nv,3)
def linha(s,P,larg=.0042,off=.021,g='ouro',cor=(.95,.95,.95),m=30,esp=.7): return tira(s,P,larg*2,g,0xffffff,off,None,m,esp)
def elfo(nome='elfo'):
    s=Gente(nome,**P[nome]);pele=0xe6b896;hz=s.J['C_Head'][2];r=s.r;R_=lambda a,b:a+(b-a)*r.random()
    def pinta(s):
        y=s.ey
        for l in(-1,1): # sobrancelha reta e firme
            s.traco([(l*.0115,y+.0135),(l*.026,y+.0185),(l*.042,y+.0235),(l*.058,y+.0195)],[.0034,.0062,.0046,.0004],0x5a4026,.85,40);s.traco([(l*.0135,y+.0148),(l*.028,y+.0195),(l*.042,y+.0236),(l*.055,y+.0205)],[.0012,.0036,.0026,.0003],0x35230f,.75,40)
            s.traco([(l*.012,y+.004),(l*.0165,y+.0105),(l*.028,y+.0125),(l*.045,y+.0092)],[.0006,.0034,.003,.0004],0x7a4632,.5) # sombra da pálpebra
            s.traco([(l*.0085,y+.004),(l*.0095,y-.012),(l*.0085,y-.026)],[.0004,.002,.0006],0xb07a5c,.22) # nariz
        olhar(s,0x140a08,1.,.0034,.0045,.0058);s.linha_boca(0x5a2a22,.0016,.85);s.traco([(-.014,y-.081),(0,y-.083),(.014,y-.081)],[.0004,.0024,.0004],0x9a5c46,.4)
        s.traco([(0,y+.004),(.0004,y-.022)],[.0008,.0026],0xffe2c8,.35)
    s.rosto(pele,pinta,boca=0xb0675a,rubor=.32,liso=1.);s.olhos(0x3f86c8,gr=1.22,branco=0xcfc6bc)
    ix,_=maos(s);m=np.zeros(NB,bool);m[ix]=1;m|=(np.abs(s.v[:,0])>s.J['Hand'][0]-.03);pele_corpo(s,m,pele)
    v=s.v;x,y,z=v.T;ax=np.abs(x);T=tronco(s)+s.w[:,4];J=s.J
    # por baixo: túnica escura e calça
    s.casca('pano',((T+braco(s)>.5)&(y<J['C_Neck'][1])&(y>1.05)&(ax<J['Hand'][0]-.01)),.006,tecido(.34),.003,liso=2)
    s.casca('couro',(perna(s)>.3)&(y<1.16)&(y>.3)|((T>.5)&(y<1.16)&(y>1.0)),.0045,couro(0x1c2130,90))
    # peitoral inteiro, com quilha no meio
    pe=(T+braco(s)>.6)&(y>1.15)&(y<J['C_Neck'][1]-.02)&(ax<J['UpperArm'][0]*.84)&~((z<0)&(y>1.535)&(ax<.6*(y-1.525)));qui=lambda p:.0155+.008*np.exp(-(p[:,0]/.018)**2)*(p[:,2]<0)
    def aco(p,cv): f=np.clip((p[:,1]-1.13)/.42,0,1);return ACE*(1-f[:,None])+ACO*.8*f[:,None]*(1-.6*np.clip(cv,0,1))[:,None]
    s.casca('metal',pe,qui,aco,.008,liso=7)
    for l in(-1,1): # desenho do peito: frisos em curva
        linha(s,[(l*.012,1.452,-.15),(l*.05,1.5,-.13),(l*.105,1.54,-.08)],.0044,.024)
        linha(s,[(0,1.335,-.16),(l*.05,1.318,-.15),(l*.105,1.345,-.11),(l*.142,1.41,-.07)],.0042,.0225);linha(s,[(l*.02,1.44,-.15),(l*.035,1.395,-.15),(l*.02,1.36,-.15),(0,1.335,-.16)],.0034,.0245)
        linha(s,[(l*.05,1.318,-.15),(l*.075,1.38,-.14),(l*.115,1.42,-.1)],.0026,.0215);linha(s,[(0,1.285,-.15),(l*.055,1.262,-.14),(l*.12,1.285,-.08)],.0032,.0215);linha(s,[(0,1.235,-.15),(l*.055,1.212,-.14),(l*.118,1.23,-.08)],.0032,.021);linha(s,[(0,1.335,-.16),(0,1.25,-.15),(0,1.17,-.14)],.003,.0265)
    c0=s.rente(A([[0,1.455,-.15]]),.03)[0][0];s.bola('ouro',c0,(.021,.027,.010),A([.95]*3),None,6,5);s.bola('olho',c0+A([0,0,-.008]),(.0105,.0145,.008),rgb(0x2f78d8),None,8,6)
    # gola alta: tecido escuro por dentro, chapa por fora
    g=gola(s,.085,.018,'pano',0x55565a,.42,ry=.088,rz=.088);s.tubo('ouro',g[-1],.0036,A([.9]*3),6);barra(s,J['C_Neck'][1]-.012,.01,.022,'pano',0x505058)
    g=gola(s,.05,.03,'metal',0x8d9bb5,.75,ry=.108,rz=.104,cy=-.012);s.tubo('ouro',g[-1],.004,A([.95]*3),6)
    # ombreiras: capa grande virada para cima e três lâminas descendo o braço
    o=J['UpperArm']
    for l in(-1,1):
        B=('L' if l<0 else 'R')+'_UpperArm'
        for i in(3,2,1,0):
            x0=o[0]-.052+i*.047;L=[.098,.078,.074,.07][i];ra=[.092,.0865,.0805,.075][i];a0=1.75-.1*i;alto=[.017,.004,.002,0][i]
            def F(U,V,x0=x0,L=L,ra=ra,a0=a0,i=i):
                a=(V-.5)*2*a0;bico=np.exp(-(a/.55)**2)*.022*(1 if i else 1.3);X=x0+L*U+bico*U*U;f=ra*(1+.10*np.sin(U*np.pi*.75))-(.010*(1-U)**2 if i else .034*(1-U)**2.2);f=f+.016*U**5+(.02*(1-U)**6*np.exp(-(a/.8)**2) if i==0 else 0)
                return np.stack([l*X,o[1]-.006+np.cos(a)*f*1.02,o[2]+np.sin(a)*f*1.08],-1)
            W=(lambda P:(lambda f:np.stack([np.where(q==OS.index('C_UpperChest'),1-f,np.where(q==OS.index(B),f,0)) for q in range(18)],-1))(ss(o[0]-.06,o[0]+.03,np.abs(P[:,0])))) if i==0 else s.fixo(A([[0,0,0]]),B)
            Q=poe_placa(s,F,11,31,W,lambda P:np.stack([P[:,0],np.full(len(P),o[1]-.03),np.full(len(P),o[2])],-1),cor=ACO,friso=.0042,tom=lambda U,V:.42+.58*U**1.5)
            if i==0:
                for vv in(.32,.68): q=np.stack([F(np.linspace(.08,.96,14),np.full(14,vv+(.5-vv)*k)) for k in(0,)])[0];s.tubo('ouro',q,.003,A([.95]*3),5,W(q))
        # cotoveleira e braçadeira que abre em ponta
        e0,e1=J['LowerArm'][0],J['Hand'][0];ey_,ez=J['LowerArm'][1],J['LowerArm'][2];Wb=s.fixo(A([[0,0,0]]),('L' if l<0 else 'R')+'_LowerArm');K=s.corte(0,l*(e0+(e1-e0)*.3),braco(s)>.9);cy,cz=K[:,1].mean(),K[:,2].mean();K2=s.corte(0,l*(e0+(e1-e0)*.9),braco(s)>.9);dy,dz=K2[:,1].mean(),K2[:,2].mean();ra=np.linalg.norm(K[:,1:]-[cy,cz],axis=1).max()+.013;rb=np.linalg.norm(K2[:,1:]-[dy,dz],axis=1).max()+.012
        def Fb(U,V):
            a=(V-.5)*2*3.0;p=np.exp(-(a/.7)**2);u=U;X=e0+(e1-e0)*(.12+.84*u)-(1-u)**3*.06*p;f=ra+(rb-ra)*ss(0,1,u)+.022*(1-u)**3+.008*u**6;return np.stack([l*X,cy+(dy-cy)*u+np.cos(a)*f,cz+(dz-cz)*u+np.sin(a)*f],-1)
        poe_placa(s,Fb,14,29,Wb,lambda P:np.stack([P[:,0],np.full(len(P),cy),np.full(len(P),cz)],-1),friso=.0042,tom=lambda U,V:.55+.45*np.sin(U*np.pi))
        for uu in(.36,.74): q=Fb(np.full(29,uu),np.linspace(0,1,29));q=q+(q-A([0,cy,cz]))*A([0,.03,.03]);s.tubo('ouro',q,.003,A([.95]*3),5,np.repeat(Wb,29,0))
        q=Fb(np.linspace(.05,.36,8),np.full(8,.5));s.tubo('ouro',q,.0035,A([.95]*3),5,np.repeat(Wb,8,0))
        # joelheira pontuda e greva
        Wp=s.fixo(A([[0,0,0]]),('L' if l<0 else 'R')+'_LowerLeg');kp=(s.v[:,0]*l>0)&(perna(s)>.8);yy=np.linspace(.13,.56,9);C=[];Rr=[]
        for q in yy: K=s.corte(1,q,kp);c=(K.max(0)+K.min(0))/2;C.append(c);Rr.append([np.abs(K[:,0]-c[0]).max()+.013,np.abs(K[:,2]-c[2]).max()+.013])
        C,Rr=A(C),A(Rr);it=lambda h,M,k:np.interp(h,yy,M[:,k])
        def Fg(U,V): # greva
            a=(V-.5)*2*2.2;p=np.exp(-(a/.6)**2);h=.135+U*.29+p*.035*U**3;return np.stack([it(h,C,0)+np.sin(a)*(it(h,Rr,0)+.004+.008*U**6),h-(1-U)**4*.02*(1-p),it(h,C,2)-np.cos(a)*(it(h,Rr,1)+.004+.008*U**6+.007*p)],-1)
        poe_placa(s,Fg,14,25,Wp,lambda P:np.stack([it(P[:,1],C,0),P[:,1],it(P[:,1],C,2)],-1),friso=.004,tom=lambda U,V:.45+.55*U)
        q=Fg(np.linspace(.04,.97,14),np.full(14,.5));s.tubo('ouro',q,.0034,A([.95]*3),5,np.repeat(Wp,14,0))
        def Fj(U,V): # joelho
            a=(V-.5)*2*1.55;p=np.exp(-(a/.62)**2);h=.415+U*.105+p*(.075*U**2-.03*(1-U)**2);hh=np.clip(h,.13,.56);return np.stack([it(hh,C,0)+np.sin(a)*(it(hh,Rr,0)+.012),h,it(hh,C,2)-np.cos(a)*(it(hh,Rr,1)+.016+.02*np.sin(np.pi*np.clip(U,0,1))*p)],-1)
        Wj=s.fixo(A([[0,0,0]]),('L' if l<0 else 'R')+'_LowerLeg',('L' if l<0 else 'R')+'_UpperLeg');poe_placa(s,Fj,11,19,Wj,lambda P:np.stack([it(np.clip(P[:,1],.13,.56),C,0),P[:,1],it(np.clip(P[:,1],.13,.56),C,2)],-1),friso=.0042,tom=lambda U,V:.5+.5*U)
    # túnica comprida aberta na frente, azul-marinho com barra dourada
    for l in(-1,1):
        aba(s,1.13,.4,l*.5,l*1.35,.085,cor2=.8,ponta=.12,onda=.006,off=.016);aba(s,1.13,.27,l*1.25,l*2.25,.1,cor2=.72,ponta=.06,onda=.009,off=.014);aba(s,1.13,.24,l*2.15,l*3.12,.1,cor2=.66,ponta=.05,onda=.009,off=.012)
    aba(s,1.13,.6,-.27,.27,.04,cor2=.75,ponta=.22,k=15,off=.024,onda=.002)
    # placas do quadril (duas camadas) e cinto com fivela
    for l in(-1,1):
        for a0,a1,y1,of in((.95,1.75,.85,.03),(.42,1.1,.88,.036)):
            an=lambda V:l*(a0+(a1-a0)*V);cz=J['C_Hips'][2];kk=s.corte(1,1.09,braco(s)<.3)
            def Fq(U,V,a0=a0,a1=a1,y1=y1,of=of):
                a=l*(a0+(a1-a0)*V);d=np.stack([np.sin(a),0*a,-np.cos(a)],-1);rr=((kk-A([0,1.09,cz]))@d.T).max(0)+of+.05*U**1.3;u=(V-.5)*2;return A([0,0,cz])+d*rr[:,None]+np.stack([0*a,1.12-(1.12-y1)*U*(1-.42*np.abs(u)**1.6*U),0*a],-1)
            w=s.fixo(A([[0,0,0]]),'C_Hips')*.6+s.fixo(A([[0,0,0]]),('L' if l<0 else 'R')+'_UpperLeg')*.4;poe_placa(s,Fq,11,13,w,lambda P:np.stack([0*P[:,0],P[:,1],np.full(len(P),cz)],-1),friso=.0042,tom=lambda U,V:.4+.6*U)
            q=Fq(np.linspace(.15,.97,10),np.full(10,.5));s.tubo('ouro',q,.003,A([.95]*3),5,np.repeat(w,10,0))
    cinto(s,1.135,.062,cor=0x4a2c18,off=.03,fiv=None,furos=12);cinto(s,1.135,.012,g='ouro',cor=0xffffff,off=.034,fiv=None,furos=0)
    p=A([0,1.135,s.corte(1,1.135,braco(s)<.3)[:,2].min()-.04]);Wc=s.fixo(p[None],'C_Hips','C_Spine')
    for rr,gg,cc,dd in(((.05,.044,.012),'ouro',[.95]*3,0),((.037,.032,.012),'metal',ACO*.6,-.004),((.019,.024,.01),'ouro',[.95]*3,-.009)): s.bola(gg,p+A([0,0,dd]),rr,A(cc),Wc,4,5)
    # bota de aço
    bota(s,.3,0x20242e,tiras=0,fiv=False)
    # ───── cabelo solto: nasce mais alto na testa, vai para trás e cai em ondas nos ombros ─────
    s.couro_cab([(0,.083),(.3,.083),(.55,.084),(.8,.074),(1.0,.058),(1.3,.03),(1.6,.018),(2.2,-.02),(3.15,-.055)],.0025,.6);nk=J['C_Neck'][1]
    lh=lambda a:s.ey+np.interp(abs(a),[0,.16,.42,.7,.95,1.2,1.45],[.066,.071,.079,.072,.056,.036,.022])
    for cam in range(5): # testa para trás, até as costas
        n=[34,32,30,26,22][cam];ex=[0,.004,.008,.012,.016][cam]
        for i in range(n):
            a=((i+.5*(cam%2))/(n-1)-.5)*2*1.28+R_(-.03,.03);b=A([np.sin(a)*.09,lh(a)+R_(-.003,.011)+cam*.004,hz-np.cos(a)*.09]);sd=np.sign(a) if abs(a)>.02 else 1
            md=A([np.sin(a)*.082,max(b[1],s.ey+.07)+.045*np.cos(a*.8),hz-np.cos(a)*.03+.015]);tr=A([np.sin(a)*.088,s.ey+.045+.02*np.cos(a),hz+.085-abs(np.sin(a))*.035]);L=R_(1.2,1.34);w=R_(-.02,.02)
            q=[b,b*.5+md*.5+A([0,.010,-.004]),md,tr,A([np.sin(a)*.1,nk-.01,hz+.105-abs(np.sin(a))*.03]),A([np.sin(a)*.135+w,1.42,.115+R_(0,.02)]),A([np.sin(a)*.15-w,L,.135+R_(0,.02)])]
            s.carta(q,R_(.0115,.0165),int(r.integers(0,3)),R_(.95,1.2),22,off=[.001,.008+ex,.011+ex,.010+ex,np.nan,np.nan,np.nan],W=s.solta(curva(q,22)),abre=.2,arq=.2,**(dict(v0=.93-.12*r.random(),v1=.0) if cam<3 else dict(v1=.95)))
    for l in(-1,1):
        for cam in range(3): # mechas da frente: descem na frente da orelha e caem no peito
            for i in range(13):
                u=i/12;w=R_(-.014,.014);e=.004*cam;a=.62+.5*u;b=A([l*np.sin(a)*.088,lh(a)+R_(-.004,.004),hz-np.cos(a)*.09])
                q=[b,b+A([l*(.014+e),-.012,.006]),A([l*(.080+.003*u+e),s.ey+.012,hz-.07+.016*u]),A([l*(.088+.003*u+e),s.ey-.05,hz-.066+.012*u]),A([l*(.108+.012*u)+w*.5,nk-.03,-.075-.012*(1-u)]),A([l*(.128-.03*u)+w,1.45,-.155-.008*cam]),A([l*(.105-.012*u)-w,1.35+R_(-.03,.03),-.178-.006*cam]),A([l*(.12-.02*u)+w,R_(1.17,1.28),-.172])]
                s.carta(q,R_(.0095,.0145),int(r.integers(0,3)),R_(.92,1.2),26,W=s.solta(curva(q,26)),abre=-.35,gira=R_(-.45,.45),arq=.28)
        for i in range(9): # atrás da orelha, sobre o ombro
            q=[A([l*.074,s.ey+.04,hz+.02]),A([l*.088,s.ey-.02,hz+.035]),A([l*(.105+.004*i),nk,hz+.02+.01*i]),A([l*(.14+.006*i),1.5,.02+.012*i]),A([l*(.15+R_(-.02,.02)),R_(1.3,1.38),.11+.006*i])];s.carta(q,R_(.014,.02),int(r.integers(0,3)),R_(.8,1.1),16,W=s.solta(curva(q,16)),abre=.1,gira=R_(-.4,.4),arq=.25)
        t=np.linspace(0,1,34);P_=curva([(l*.052,s.ey+.077,hz-.074),(l*.082,s.ey+.07,hz-.01),(l*.076,s.ey+.066,hz+.06),(l*.012,s.ey+.062,hz+.1)],34);Q,n=s.rente(P_,.019);sd=np.cross(np.gradient(Q,axis=0),n);sd/=np.linalg.norm(sd,axis=1,keepdims=True)+1e-9
        for k in range(3): f=t*36+k*2.094;q=Q+sd*(np.sin(f)*.0052)[:,None]+n*(np.cos(f*2)*.0022)[:,None];s.tubo('cabelo',q,.0048,np.repeat((.68+.16*np.cos(f))[:,None],3,1),6,s.fixo(q,'C_Head'))
    s.salva()
if __name__=='__main__': elfo()
