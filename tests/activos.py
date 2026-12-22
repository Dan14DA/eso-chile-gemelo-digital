import os,pathlib
ROOT=pathlib.Path(__file__).resolve().parent.parent
URL=(ROOT/'index.html').as_uri()
OUT=os.environ.get('OUT','/tmp/eso-shots');os.makedirs(OUT,exist_ok=True)
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':1400,'height':820})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(URL);pg.wait_for_timeout(1500)
    for sid,aid in [('paranal','UT1'),('paranal','VLTI'),('paranal','VISTA'),('chajnantor','APEX'),('chajnantor','ALMA12'),('armazones','ELT'),('ctao','MST1'),('vitacura','VITMAIN'),('lasilla','T36')]:
        pg.evaluate("(id)=>{__twin.loadSite(id);__twin.CLK.hour=22;__twin.CLK.play=false}",sid)
        pg.wait_for_timeout(600)
        pg.evaluate("(a)=>{const x=__twin.ALL_ASSETS.find(q=>q.id===a);__twin.selectAsset(x,true)}",aid)
        pg.wait_for_timeout(2200)
        pg.evaluate("()=>{const e=document.getElementById('exp');e.value=100;e.dispatchEvent(new Event('input'))}")
        pg.wait_for_timeout(2500)
        pg.screenshot(path=OUT+f'/t_{aid}.png')
        pg.evaluate("()=>{const e=document.getElementById('xr');e.checked=true;e.dispatchEvent(new Event('change'))}")
        pg.wait_for_timeout(800)
        print(sid,aid,'parts',pg.evaluate("(a)=>__twin.ALL_ASSETS.find(q=>q.id===a).obj.userData.parts.length",aid),errs[-2:])
    # tour
    pg.evaluate("()=>{__twin.loadSite('paranal')}");pg.click('#btnTour');pg.wait_for_timeout(9000);print('tour ok',errs[-2:])
    print('ERRORS',errs)
    b.close()
