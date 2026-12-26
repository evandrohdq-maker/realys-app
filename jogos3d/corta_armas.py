# Recorta as armas das pinturas (feitas para o Realyz) e junta tudo numa folha só, em pé, com o cabo para baixo.
# python3 corta_armas.py folha1.png folha2.png  →  mod/armas.webp + src/armas-folha.json
import sys,json,cv2,numpy as np
A,B=[cv2.imread(p) for p in sys.argv[1:3]] # A = heróis + armas; B = armas por profissão
# id: folha, cabo (x,y), ponta (x,y), largura para cada lado
W={
'treino':(A,(83,899),(56,1206),24,24),'portao':(B,(222,549),(146,851),38,38),'machado':(B,(40,850),(121,548),74,66),'estrela':(B,(221,852),(311,552),36,40),'montanha':(B,(361,853),(361,552),63,60),'sede':(A,(127,899),(92,1172),22,22),'lua':(A,(165,898),(130,1219),29,27),'chama':(B,(934,535),(864,850),50,50),
'escudeiro':(A,(43,897),(10,1201),22,24),'peregrino':(B,(680,1004),(801,922),16,16),'alvorada':(B,(761,848),(757,573),52,52),'juramento':(B,(484,859),(498,543),44,44),'sol':(B,(698,845),(672,546),54,54),'inverno':(B,(987,848),(1044,541),46,46),
'caca':(B,(64,1005),(131,896),42,16),'besta':(B,(410,1002),(410,896),96,94),'arcosol':(A,(352,1220),(432,894),38,42),'selva':(B,(944,459),(974,98),70,28),'geada':(A,(436,1222),(512,891),6,42),'vazio':(B,(1206,845),(1417,532),30,75),
'aprendiz':(A,(733,1083),(744,896),28,28),'aurora':(B,(198,457),(238,96),38,36),'ametista':(B,(124,455),(154,103),37,36),'mare':(B,(42,459),(63,82),50,50),'astral':(B,(262,453),(334,134),56,58),'punho':(B,(1452,848),(1460,560),58,58),
'vigilia':(A,(627,1202),(647,893),22,22),'ossos':(B,(409,458),(438,84),56,48),'grimorio':(B,(612,446),(646,250),66,66),'colheita':(B,(548,412),(606,96),24,118),'ceifa':(B,(1110,847),(1152,540),52,135),
'galho':(A,(664,1230),(688,894),24,24),'riacho':(A,(588,1232),(608,888),24,24),'mata':(B,(742,458),(764,85),50,50),'cervo':(B,(800,456),(858,94),50,52),'coracao':(B,(506,456),(544,98),46,42),
'faca':(B,(648,945),(517,990),24,24),'sica':(B,(1050,106),(1032,322),34,34),'presa':(B,(1141,105),(1104,315),30,30),'garra':(B,(1196,312),(1240,104),26,40),'rubra':(B,(1298,304),(1371,108),30,34),'corrente':(B,(1370,449),(1452,246),24,86),'ferrao':(B,(1312,457),(1404,106),26,26),'sangue':(B,(1476,237),(1476,110),48,48),
'escleao':(B,(599,850),(588,600),72,72),
}
P=[];
for k,(im,c,t,l,r) in W.items():
    c,t=np.array(c,float),np.array(t,float);d=t-c;L=np.hypot(*d);u=d/L;s=np.array([-u[1],u[0]]);h=int(L)+8;w=l+r+4;o=c-s*(l+2)-u*4 # canto de baixo à esquerda
    M=np.float32([[s[0],-u[0],o[0]+u[0]*h],[s[1],-u[1],o[1]+u[1]*h]]);q=cv2.warpAffine(im,M,(w,h),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
    if k=='montanha': q[:112,:46]=0
    if k in('juramento','sol'): q[60:170,-26:]=0
    if k=='alvorada': q[:45,:18]=0
    g=q.max(2).astype(np.float32);sat=g-q.min(2);lim=62 if im is B else 40;oco=k in('caca','besta','arcosol','selva','geada','vazio','colheita','ceifa','sangue');frio=(q[...,0]>q[...,2]+15)|((q[...,1]>q[...,2]+30)&(k!='selva'));luz=k in('chama','juramento','alvorada','sol')
    bom=(g>lim)&((sat<60)|np.where(frio|luz,g>160,g>(72 if im is B else 40)))&~((k=='montanha')&(g<85)&(sat>25));b=cv2.morphologyEx(bom.astype('uint8'),cv2.MORPH_CLOSE,np.ones((3,3) if oco else (5,5),np.uint8));n,lb,st,_=cv2.connectedComponentsWithStats(b)
    eixo=set(np.unique(lb[int(h*.04):int(h*.98),max(0,l-6):l+10]))-{0};eixo={i for i in eixo if st[i,4]>60}|({i for i in range(1,n) if st[i,4]>500} if k=='ceifa' else set());core=np.isin(lb,list(eixo)).astype('uint8')
    n2,l2,s2,_=cv2.connectedComponentsWithStats((1-core).astype('uint8'),connectivity=4)
    for i in range(1,n2):
        x_,y_,a_,b_,ar=s2[i]
        if ar<(110 if oco else 420 if k in('cervo','ossos','coracao','corrente') else 2600) and x_>0 and y_>0 and x_+a_<w and y_+b_<h: core[l2==i]=1
    fora=np.isin(lb,[i for i in range(1,n) if i not in eixo and st[i,4]>90]);fora=cv2.dilate(fora.astype('uint8'),np.ones((5,5)))*(1-core)
    al=np.clip(cv2.GaussianBlur(core.astype(np.float32),(0,0),.7)*1.5-.35,0,1);br=np.clip((sat-75)/130,0,.75)*(im is B)*(1-fora)*np.clip((g-120)/110,0,1);cl=np.clip(q/np.maximum(g,1)[...,None]*np.maximum(g,205)[...,None],0,255);k_=np.clip(al,0,1)[...,None];q=(q*k_+cl*(1-k_)).astype('uint8');al=np.maximum(al,br)
    e=np.minimum(np.minimum(np.arange(w),np.arange(w)[::-1])[None]/4,np.minimum(np.arange(h),np.arange(h)[::-1])[:,None]/3);al*=np.clip(e,0,1);P.append((k,np.dstack([q,(al*255).astype('uint8')]),l+2))
P.sort(key=lambda p:-p[1].shape[0]);LG=1400;x=y=al_=0;R={};F=np.zeros((2600,LG,4),'uint8')
for k,q,ex in P:
    h,w=q.shape[:2]
    if x+w+2>LG: x=0;y+=al_+2;al_=0
    F[y:y+h,x:x+w]=q;R[k]=[x,y,w,h,ex];x+=w+2;al_=max(al_,h)
F=F[:y+al_];cv2.imwrite('mod/armas.webp',F,[64,80]);json.dump({'w':LG,'h':F.shape[0],'r':R},open('src/armas-folha.json','w'),separators=(',',':'));print(F.shape)
bg=np.full(F.shape[:2]+(3,),(150,170,180),'uint8');a=F[...,3:]/255.;cv2.imwrite('/home/claude/teste/q.png',(bg*(1-a)+F[...,:3]*a).astype('uint8'))
