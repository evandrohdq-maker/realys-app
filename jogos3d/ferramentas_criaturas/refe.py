import sys,cv2,numpy as np;sys.path.insert(0,'/home/claude/evandrohdq-maker/realys-app/jogos3d');import copia_arte as A
n=sys.argv[1];I=cv2.imread(f'/tmp/w/copia/{n}_4x.png');m=A.mascara(I,A.CR.get(n,{}));a=cv2.GaussianBlur((m*255).astype(np.uint8),(0,0),1.2);cv2.imwrite(f'/tmp/w/hp/{n}/ref.png',np.dstack([I,a]))
b=I.copy();b[~m]=255;cv2.imwrite('/tmp/w/hp/refver.png',cv2.resize(b,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA))
