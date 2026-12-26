# Peças de armadura e cabelo usadas por todas as raças (as mesmas formas do Elfo, com medidas e cores próprias).
from elfo import * ; from elfo import poe_placa as _pp
def lado(l): return 'L' if l<0 else 'R'
def placa_(s,F,nu,nv,W,centro,cor,friso,fg,tom): # fg = grupo do friso ('ouro' ou 'metal')
    P=_pp(s,F,nu,nv,W,centro,cor=cor,friso=0,tom=tom)
    if friso:
        I=np.arange(nu*nv).reshape(nu,nv);k=np.concatenate([I[0,:],I[1:,-1],I[-1,-2::-1],I[-2::-1,0]]);q=P.reshape(-1,3);c=centro(q);n=q-c;n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;w=W(q) if callable(W) else np.repeat(W,len(q),0);s.tubo(fg,q[k],friso,A([.95]*3),6,w[k],1.,n[k])
    return P
def cone(s,g,p,d,h,r,cor,W): # espinho
    p,d=A(p,float),A(d,float);d/=np.linalg.norm(d);s.tubo(g,A([p-d*.01,p+d*h*.25,p+d*h*.65,p+d*h]),[r,r*.8,r*.42,.0008],cor,7,np.repeat(W,4,0) if len(W)==1 else W)
def ombro(s,l,n=4,k=1.,cor=ACO,friso=.0042,fg='ouro',esp=0,base=1.,a0=1.75,redondo=0.): # ombreira de lâminas; k = tamanho; esp = quantos espinhos
    o=s.J['UpperArm'];B=lado(l)+'_UpperArm'
    for i in range(n)[::-1]:
        x0=o[0]-.052*k+i*.047*k;L=[.098,.078,.074,.07,.066][i]*k;ra=[.092,.0865,.0805,.075,.072][i]*k*base;a_=a0-.1*i
        def F(U,V,x0=x0,L=L,ra=ra,a_=a_,i=i):
            a=(V-.5)*2*a_;bico=np.exp(-(a/.55)**2)*.022*k*(1 if i else 1.3)*(1-redondo);X=x0+L*U+bico*U*U;f=ra*(1+(.10+.1*redondo)*np.sin(U*np.pi*.75))-(.010*(1-U)**2 if i else .034*k*(1-U)**2.2);f=f+.016*k*U**5+(.02*k*(1-U)**6*np.exp(-(a/.8)**2) if i==0 else 0);return np.stack([l*X,o[1]-.006+np.cos(a)*f*1.02,o[2]+np.sin(a)*f*1.08],-1)
        W=(lambda P:(lambda f:np.stack([np.where(q==OS.index('C_UpperChest'),1-f,np.where(q==OS.index(B),f,0)) for q in range(18)],-1))(ss(o[0]-.06,o[0]+.03,np.abs(P[:,0])))) if i==0 else s.fixo(A([[0,0,0]]),B);ce=lambda P:np.stack([P[:,0],np.full(len(P),o[1]-.03),np.full(len(P),o[2])],-1)
        placa_(s,F,10,27,W,ce,cor,friso,fg,lambda U,V:.42+.58*U**1.5)
        if i==0 and friso:
            for vv in(.32,.68): q=F(np.linspace(.08,.96,12),np.full(12,vv));s.tubo(fg,q,.003,A([.95]*3),5,W(q))
        if esp and i<2:
            for vv in np.linspace(.22,.78,esp): u=.55 if i==0 else .7;p=F(A([u]),A([vv]))[0];c=A([p[0]-l*.05,o[1]-.03,o[2]]);cone(s,'metal',p,p-c,(.075 if i==0 else .05)*k,.0135*k,A([.8,.8,.84]),W(p[None]) if callable(W) else W)
def punho(s,l,cor=ACO,friso=.0042,fg='ouro',k=1.,esp=0,ini=.12): # braçadeira que abre no cotovelo
    e0,e1=s.J['LowerArm'][0],s.J['Hand'][0];W=s.fixo(A([[0,0,0]]),lado(l)+'_LowerArm');m=braco(s)>.9;K=s.corte(0,l*(e0+(e1-e0)*.3),m);cy,cz=K[:,1].mean(),K[:,2].mean();K2=s.corte(0,l*(e0+(e1-e0)*.9),m);dy,dz=K2[:,1].mean(),K2[:,2].mean();ra=np.linalg.norm(K[:,1:]-[cy,cz],axis=1).max()+.012;rb=np.linalg.norm(K2[:,1:]-[dy,dz],axis=1).max()+.011
    def F(U,V): a=(V-.5)*6.;p=np.exp(-(a/.7)**2);X=e0+(e1-e0)*(ini+(.96-ini)*U)-(1-U)**3*.06*p*k;f=ra+(rb-ra)*ss(0,1,U)+.022*k*(1-U)**3+.008*U**6;return np.stack([l*X,cy+(dy-cy)*U+np.cos(a)*f,cz+(dz-cz)*U+np.sin(a)*f],-1)
    placa_(s,F,12,25,W,lambda P:np.stack([P[:,0],np.full(len(P),cy),np.full(len(P),cz)],-1),cor,friso,fg,lambda U,V:.55+.45*np.sin(U*np.pi))
    for uu in(.36,.74): q=F(np.full(25,uu),np.linspace(0,1,25));q=q+(q-A([0,cy,cz]))*A([0,.03,.03]);s.tubo(fg,q,.003,A([.95]*3),5,np.repeat(W,25,0))
    for i in range(esp): p=F(A([.12+.62*i/max(1,esp-1)]),A([.5]))[0];cone(s,'metal',p,A([-l*.35,1,0]),.05*k,.011*k,A([.8,.8,.84]),W)
def perna_(s,l,cor=ACO,friso=.004,fg='ouro',greva=True,joelho=True,k=1.):
    W=s.fixo(A([[0,0,0]]),lado(l)+'_LowerLeg');kp=(s.v[:,0]*l>0)&(perna(s)>.8);yy=np.linspace(.13,.56,9);C=[];Rr=[]
    for q in yy: K=s.corte(1,q,kp);c=(K.max(0)+K.min(0))/2;C.append(c);Rr.append([np.abs(K[:,0]-c[0]).max()+.013,np.abs(K[:,2]-c[2]).max()+.013])
    C,Rr=A(C),A(Rr);it=lambda h,M,j:np.interp(h,yy,M[:,j]);ce=lambda P:np.stack([it(np.clip(P[:,1],.13,.56),C,0),P[:,1],it(np.clip(P[:,1],.13,.56),C,2)],-1)
    if greva:
        def F(U,V): a=(V-.5)*4.4;p=np.exp(-(a/.6)**2);h=.135+U*.29+p*.035*U**3;return np.stack([it(h,C,0)+np.sin(a)*(it(h,Rr,0)+.004+.008*U**6),h-(1-U)**4*.02*(1-p),it(h,C,2)-np.cos(a)*(it(h,Rr,1)+.004+.008*U**6+.007*p)],-1)
        placa_(s,F,12,21,W,ce,cor,friso,fg,lambda U,V:.45+.55*U);q=F(np.linspace(.04,.97,12),np.full(12,.5));s.tubo(fg,q,.0034,A([.95]*3),5,np.repeat(W,12,0))
    if joelho:
        def F(U,V): a=(V-.5)*3.1;p=np.exp(-(a/.62)**2);h=.415+U*.105+p*(.075*U**2-.03*(1-U)**2);hh=np.clip(h,.13,.56);return np.stack([it(hh,C,0)+np.sin(a)*(it(hh,Rr,0)+.012*k),h,it(hh,C,2)-np.cos(a)*(it(hh,Rr,1)+.016*k+.02*k*np.sin(np.pi*np.clip(U,0,1))*p)],-1)
        placa_(s,F,10,17,s.fixo(A([[0,0,0]]),lado(l)+'_LowerLeg',lado(l)+'_UpperLeg'),ce,cor,friso,fg,lambda U,V:.5+.5*U)
def quadril_(s,l,L,cor=ACO,friso=.0042,fg='ouro',y=1.12): # placas penduradas no cinto: L = [(a0,a1,y1,off)]
    cz=s.J['C_Hips'][2];kk=s.corte(1,y-.03,braco(s)<.3);w=s.fixo(A([[0,0,0]]),'C_Hips')*.6+s.fixo(A([[0,0,0]]),lado(l)+'_UpperLeg')*.4
    for a0,a1,y1,of in L:
        def F(U,V): a=l*(a0+(a1-a0)*V);d=np.stack([np.sin(a),0*a,-np.cos(a)],-1);rr=((kk-A([0,y-.03,cz]))@d.T).max(0)+of+.05*U**1.3;u=(V-.5)*2;return A([0,0,cz])+d*rr[:,None]+np.stack([0*a,y-(y-y1)*U*(1-.42*np.abs(u)**1.6*U),0*a],-1)
        placa_(s,F,9,11,w,lambda P:np.stack([0*P[:,0],P[:,1],np.full(len(P),cz)],-1),cor,friso,fg,lambda U,V:.4+.6*U);q=F(np.linspace(.15,.97,9),np.full(9,.5))
        if friso: s.tubo(fg,q,.003,A([.95]*3),5,np.repeat(w,9,0))
def fivela(s,y,k=1.,cor=ACO*.6,g1='ouro',off=.04):
    p=A([0,y,s.corte(1,y,braco(s)<.3)[:,2].min()-off]);W=s.fixo(p[None],'C_Hips','C_Spine')
    for rr,gg,cc,dd in(((.05,.044,.012),g1,[.95]*3,0),((.037,.032,.012),'metal',cor,-.004),((.019,.024,.01),g1,[.95]*3,-.009)): s.bola(gg,p+A([0,0,dd]),A(rr)*k,A(cc),W,4,5)
def peito(s,y0,y1,ax1,off,cor,dec=None,quilha=.008,g='metal',liso=7,rel=None): # peitoral; dec = decote (y mais baixo, abertura)
    x,y,z=s.v.T;ax=np.abs(x);T=tronco(s)+s.w[:,4];m=(T+braco(s)>.6)&(y>y0)&(y<y1)&(ax<ax1)
    if dec: m&=~((z<0)&(y>dec[0])&(ax<dec[1]*(y-dec[0])))
    c0=A(cor);f_=lambda p,cv:(lambda f:c0*(.42+.58*f)[:,None]*(1-.55*np.clip(cv,0,1))[:,None])(np.clip((p[:,1]-y0)/(y1-y0),0,1));s.casca(g,m,lambda p:off+quilha*np.exp(-(p[:,0]/.018)**2)*(p[:,2]<0),f_ if g!='couro' else (rel or couro(cor)),.007,liso=liso)
def pelo(s,pts,n,L,cores,larg=.011,seed=3,W=None,cai=A([0,-.6,0])): # tufos de pele de bicho: pts(u,t) -> (ponto, normal)
    r=np.random.default_rng(seed)
    for i in range(n): p,nn=pts(r.random(),r.random());p,nn=A(p,float),A(nn,float);nn/=np.linalg.norm(nn)+1e-9;q=L*(.6+.7*r.random());d=nn*.8+cai+(r.random(3)-.5)*.7;w=s.perto(p[None]) if W is None else W;c=mix(rgb(cores[0]),rgb(cores[1]),r.random()**1.4)*(.75+.4*r.random());s.tubo('couro',curva([p-nn*.004,p+nn*q*.45,p+nn*q*.5+d*q*.6],4),[larg,larg*1.1,larg*.7,.0006],c,4,np.repeat(w,4,0),.5)
def tranca_(s,P_,r0,W=None,off=None,voltas=36,m=30,tom=.68,fim=.35): # trança de três mechas
    P_=curva(P_,m);n=None
    if off is not None: P_,n=s.rente(P_,off)
    T_=np.gradient(P_,axis=0);T_/=np.linalg.norm(T_,axis=1,keepdims=True)+1e-9;n=np.tile(A([[0,0,-1.]]),(m,1)) if n is None else n;sd=np.cross(T_,n);sd/=np.linalg.norm(sd,axis=1,keepdims=True)+1e-9;t=np.linspace(0,1,m);k=(1-(1-fim)*t)
    for j in range(3): f=t*voltas+j*2.094;Q=P_+sd*(np.sin(f)*r0*1.08*k)[:,None]+n*(np.cos(f*2)*r0*.46*k)[:,None];s.tubo('cabelo',Q,r0*k,np.repeat((tom+.18*np.cos(f))[:,None],3,1),6,s.fixo(Q,'C_Head') if W=='cab' else s.solta(Q) if W is None else np.repeat(W,m,0))
