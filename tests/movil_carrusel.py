import os,pathlib
ROOT=pathlib.Path(__file__).resolve().parent.parent
URL=(ROOT/'index.html').as_uri()
OUT=os.environ.get('OUT','/tmp/eso-shots');os.makedirs(OUT,exist_ok=True)
import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    ctx=await b.new_context(viewport={'width':390,'height':800},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(3000)
    await pg.screenshot(path=OUT+'/q0.png')
    await pg.evaluate("__twin.loadSite('paranal')");await pg.wait_for_timeout(2500)
    await pg.click('#btnDay');await pg.wait_for_timeout(1000)
    lbl=await pg.evaluate("(()=>{const a=__twin.ALL_ASSETS.find(a=>a.lbl&&a.lbl.classList.contains('hc')&&a.lbl.style.display!=='none'&&a.lbl.getBoundingClientRect().width);const r=a.lbl.getBoundingClientRect();return [a.id,r.left+r.width/2,r.top+r.height/2]})()")
    print('label',lbl)
    await pg.touchscreen.tap(lbl[1],lbl[2]);await pg.wait_for_timeout(1200)
    print('pinned',await pg.evaluate("document.getElementById('hovc').className+' '+document.getElementById('hovc').style.display"))
    await pg.wait_for_timeout(1500)
    print('still',await pg.evaluate("document.getElementById('hovc').style.display"))
    await pg.tap('#hcN');await pg.wait_for_timeout(500);print(await pg.evaluate("document.getElementById('hcF').textContent.slice(0,5)"))
    await pg.screenshot(path=OUT+'/q1.png')
    await pg.tap('#hcX');await pg.wait_for_timeout(300);print('closed',await pg.evaluate("document.getElementById('hovc').style.display"))
    await pg.tap('#mMap');await pg.wait_for_timeout(800);await pg.evaluate("window.scrollTo(0,0)");await pg.screenshot(path=OUT+'/q2.png')
    print(errs);await b.close()
asyncio.run(main())
