from t20 import *
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    X("X.bot(0,'mago','Luna',{pele:1,cabelo:4,pano:1,metal:0,olho:1});X.bot(1,'guerreiro','Thor',{pele:2,cabelo:3,pano:0,metal:1,olho:0});X.bot(2,'druida','Iris',{pele:3,cabelo:7,pano:3,metal:0,olho:3});X.bot(3,'necromante','Kael',{pele:0,cabelo:1,pano:2,metal:2,olho:2})")
    A=Tela(b,0,390,800);g=A.g;A.monta();g.evaluate("__j.fecha()")
    X("for(const i of [0,1,2,3]){const P=X.P(i);P.c.nivel=14;X._.refaz(P,true)};X.P(3).c.servos=[{tipo:'fenrir',nv:10},{tipo:'guardiao',nv:12}]")
    g.evaluate("__j.manda({t:'equipe',op:'cria'})");g.wait_for_timeout(400);X("for(const i of [1,2,3])X.d(i,{t:'equipe',op:'entra',id:X.P(0).eq})");g.wait_for_timeout(400);g.evaluate("__j.abrePainel('equipe')");A.foto('g1.png',20);g.evaluate("__j.fecha()")
    k=2
    for onde,h in [('pico',2),('cripta',1),('ninho',2),('covil',1)]:
        g.evaluate("o=>__j.manda({t:'aventura',onde:o,junto:true})",onde);g.wait_for_timeout(800);A.monta();print(onde,X("const S=X.P(0).sala,n=S.mapa.salas.length-1,s=S.mapa.salas[n];S.ab=n;[0,1,2,3].forEach(i=>{const P=X.P(i);P.x=s.x+[-1,2,-3.5,3.5][i];P.z=s.z+[5,1,6,6.5][i];P.inv=99;P.f.hp=P.hp=2000});for(const m of [...S.mon.values()]){if(m.sala<n&&!m.dono)S.mon.delete(m.id);if(m.dono){m.x=s.x+3;m.z=s.z+4}}[...S.mon.values()].map(m=>m.tipo).join()+' '+S.jog.size"))
        g.evaluate("__j.cen().abre(9);__j.manda({t:'a',v:true})");g.wait_for_timeout(500);A.q(30)
        X(f"[1,2,3].forEach(i=>{{X.d(i,{{t:'a',v:true}});X.d(i,{{t:'h',i:{h}}})}})");g.evaluate("h=>__j.manda({t:'h',i:h})",h)
        for _ in range(5):g.wait_for_timeout(180);A.q(5)
        A.foto(f'g{k}.png',4);k+=1;g.wait_for_timeout(1700);A.q(40);A.foto(f'g{k}.png',6);k+=1
        g.evaluate("__j.manda({t:'a',v:false});__j.manda({t:'volta'})");X("[1,2,3].forEach(i=>{X.d(i,{t:'a',v:false});X.d(i,{t:'volta'})})");g.wait_for_timeout(700);A.monta()
    print(A.E,g.evaluate("(()=>{const r=__j.E.rend.info;return [r.render.triangles,r.render.calls,r.memory.geometries]})()"))
finally:P.kill();print([l for l in open('/tmp/srv2.err').read().split('\n') if 'ascensao' in l or 'Error' in l][:6])
from PIL import Image
m=Image.new('RGB',(390*5,1600))
for i in range(9):
    try:m.paste(Image.open(f'g{i+1}.png').convert('RGB'),(i%5*390,i//5*800))
    except Exception as e:print(e)
m.save('g.png')
