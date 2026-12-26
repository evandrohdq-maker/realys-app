# Recorta os casais de cada raça e profissão. python3 corta_pares.py pintura.png
import sys,cv2,numpy as np
im=cv2.imread(sys.argv[1]);C=dict(r_anao=(0,262,58,384),r_orc=(252,520,5,384),r_humano=(505,772,2,384),r_elfo=(757,993,8,384),r_pequenino=(980,1252,68,384),c_mago=(0,222,474,800),c_necro=(216,412,474,800),c_druida=(408,592,474,800),c_ladrao=(570,762,486,800),c_assassino=(748,920,474,800),c_guerreiro=(912,1102,474,800),c_paladino=(1078,1254,474,800))
for k,(a,b,c,d) in C.items():
    q=im[c:d,a:b].copy();g=(q.max(2)<16).astype('uint8');n,l,s,_=cv2.connectedComponentsWithStats(g,connectivity=4);f=np.zeros_like(g)
    for i in range(1,n):
        if s[i,4]>400: f[l==i]=1
    o=cv2.morphologyEx(1-f,cv2.MORPH_OPEN,np.ones((3,3),np.uint8));n,l,s,_=cv2.connectedComponentsWithStats(o);m=np.isin(l,[i for i in range(1,n) if s[i,4]>900]).astype('uint8');m=cv2.erode(m,np.ones((3,3)));al=cv2.GaussianBlur(m*255.,(0,0),.8);h,w=al.shape
    al*=np.clip(np.minimum(np.arange(w),np.arange(w)[::-1])/14,0,1)[None]*np.clip((h-np.arange(h))/50,0,1)[:,None];cv2.imwrite(f'mod/par_{k}.webp',np.dstack([q,al.astype('uint8')]),[64,82])
