# Feras do nível 500 (Evandro, 02/01/2027, 09h34: "têm que ser feras, e não um bichinho pra andar do lado"). python3 esculpe_500.py → mod/f_guilobo.bin, mod/f_guipant.bin, mod/feras_500.json
# Parte do lobo e da pantera de sempre: peito largo, perna grossa, pescoço de touro, pata grande com garra comprida, boca aberta com presa de verdade. Os ossos ficam no mesmo lugar, então os movimentos servem.
import re,json
def alarga(s,lx,gordo,pe):
    # alarga o corpo para os lados e engorda tudo por igual, menos a pata e a ponta da cauda
    i=s.index("    def f(p):\n")+len("    def f(p):\n");j=s.index("        return d\n",i)
    c=s[i:j]
    return s[:i]+f"        p=p*A([1/{lx},1,1])\n"+c+f"        ca=np.clip((1.25-p[...,2])/.5,0,1)\n        d=d-({gordo}*np.clip((p[...,1]-.1)/.35,0,1)+{pe}*np.clip((p[...,1]-.02)/.06,0,1))*(.35+.65*ca)\n        # corcova de músculo nos ombros, peito que desce e nuca grossa\n        d=su(d,eli(p,(0,1.15,-.3),(.17,.15,.3)),.09);d=su(d,eli(p,(0,.78,-.5),(.17,.23,.17)),.08);qq=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);d=su(d,eli(qq,(.17,.95,-.4),(.11,.22,.19)),.05);d=su(d,eli(qq,(.15,.86,.47),(.1,.23,.2)),.05)\n"+s[j:]
# ── lobo
T=open('esculpe_lobo.py').read();T=T[:T.index("json.dump(JS,open('mod/feras_l.json'")]
T=T.replace("exec(s2)\n","s2=alarga(s2,1.3,.03,.012)\nexec(s2)\n",1)
T=T.replace("quadru('lobo9',dict(boca=.026,presas=.72,eo=.0135,brava=.35","quadru('guilobo',dict(boca=.05,presas=1.35,eo=.0155,brava=1.0").replace("x=.145,","x=.19,").replace("pa=.056","pa=.078").replace("garra=.032","garra=.062").replace("fr=.047","fr=.06").replace("cr=(.1,.1,.125)","cr=(.115,.105,.13)")
T=T.replace("(.45,1.5,1.25),.034)","(.62,1.6,1.3),.034)").replace("(-.45,-.01,-1.0)","(-.62,-.01,-1.05)")
# a pata acompanha a largura
g={'alarga':alarga,'__name__':'x'};exec(compile(T,'lobo','exec'),g);L=dict(g['JS'])
# ── pantera
T=open('esculpe_guias.py').read();T=T[:T.index("# corvo: o corpo")]
T=T.replace("exec(s2)\n","s2=alarga(s2,1.24,.022,.01)\nexec(s2)\n",1)
T=T.replace("quadru('pantera',dict(boca=.06,presas=1.25","quadru('guipant',dict(boca=.082,presas=1.6").replace("brava=.8","brava=1.1").replace("x=.17,","x=.205,").replace("pa=.078","pa=.092").replace("garra=.045","garra=.07")
g={'alarga':alarga,'__name__':'x'};exec(compile(T,'pant','exec'),g);L.update(g['JS'])
json.dump({k:L[k] for k in ('guilobo','guipant')},open('mod/feras_500.json','w'))
