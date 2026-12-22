import os,pathlib
ROOT=pathlib.Path(__file__).resolve().parent.parent
URL=(ROOT/'index.html').as_uri()
OUT=os.environ.get('OUT','/tmp/eso-shots');os.makedirs(OUT,exist_ok=True)
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':1400,'height':820})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(URL);pg.wait_for_timeout(2500)
    pg.screenshot(path=OUT+'/s_map.png')
    for sid in ['lasilla','paranal','armazones','chajnantor','osf','ctao','vitacura']:
        try:
            r=pg.evaluate("""(id)=>{__twin.loadSite(id);const C=__twin.CLK;C.hour=22;C.play=false;if(id==='armazones'||id==='ctao'){C.day=1}return __twin.ALL_ASSETS.length}""",sid)
            pg.wait_for_timeout(2500)
            pg.screenshot(path=OUT+f'/s_{sid}.png')
            print(sid,r,errs[-3:])
        except Exception as e: print(sid,'ERR',e)
    print('ERRORS',errs)
    b.close()
