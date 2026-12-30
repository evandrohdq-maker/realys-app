import sys;from playwright.sync_api import sync_playwright;import http.server,threading,json
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory='/tmp/pets/w',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=b.new_page(viewport={'width':1300,'height':1300});g.set_default_timeout(400000)
    g.on('pageerror',lambda e:print('ERRO',str(e)[:900]));g.on('console',lambda m:m.type=='error' and '404' not in m.text and print(m.text[:900]));g.goto(f'http://127.0.0.1:{sv.server_port}/i.html');g.wait_for_function('window.pronto')
    for nome,*a in json.loads(sys.argv[1]): g.evaluate('a=>foto(...a)',a);g.locator('canvas').screenshot(path=f'/tmp/pets/o_{nome}.png')
