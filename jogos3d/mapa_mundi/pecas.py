import base64,io
from PIL import Image
from playwright.sync_api import sync_playwright
L=[('deserto',10.8,3.1,900,.5),('floresta',9.4,2.6,900,.5),('gelo',9.2,3,900,.5),('observatorio',10.4,4.6,900,.35),('monte1',6.6,3,420,0),('monte2',6.6,3,420,0),('monte3',6.6,3,420,0),('gelo1',6.6,3,420,0),('vulcao',6.6,3,420,0),('castelo',10.2,3.4,900,.42),('aldeia',9.2,2.6,900,.35),('ponte',10.2,2.2,1100,.5),('estatua',5.8,4.6,420,.3)]
open('p.html','w').write('<script src="cena.out.js"></script>')
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); g=b.new_page(); g.on('console',lambda m:print(m.text) if m.type=='error' else 0); g.on('pageerror',lambda e:print('ERRO',e)); g.goto('file:///home/claude/mapa/p.html'); fs=[]
    for n,v,c,w,a in L:
        u=g.evaluate(f"foto('{n}',{v},{c},{w},{a})"); im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA'); im.save(f'p_{n}.png'); fs.append(im)
    b.close()
f=Image.new('RGB',(1800,1500),(150,170,130))
for i,im in enumerate(fs[:4]): q=im.resize((600,600)); f.paste(q,((i%3)*600,(i//3)*600),q)
for i,im in enumerate(fs[4:]): q=im.resize((300,300)); f.paste(q,(i*300 if i<6 else 0,1200),q)
f.save('folha.png')
