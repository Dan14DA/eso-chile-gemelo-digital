import os,pathlib
ROOT=pathlib.Path(__file__).resolve().parent.parent
URL=(ROOT/'index.html').as_uri()
OUT=os.environ.get('OUT','/tmp/eso-shots');os.makedirs(OUT,exist_ok=True)
import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    for name,vp in [('p',{'width':390,'height':800}),('l',{'width':844,'height':390})]:
      ctx=await b.new_context(viewport=vp,device_scale_factor=2,is_mobile=True,has_touch=True)
      pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.goto(URL);await pg.wait_for_timeout(3000)
      await pg.evaluate("__twin.loadSite('paranal')");await pg.wait_for_timeout(2500)
      await pg.evaluate("__twin.selectAsset(__twin.ALL_ASSETS.find(a=>a.id==='UT1'),false)");await pg.wait_for_timeout(1500)
      await pg.screenshot(path=OUT+f'/{name}0.png')
      if name=='p':
        await pg.screenshot(path=OUT+f'/{name}full.png',full_page=True)
      print(name,await pg.evaluate("document.documentElement.scrollWidth+'x'+document.documentElement.scrollHeight+' cv '+document.getElementById('cv').clientWidth+'x'+document.getElementById('cv').clientHeight"),errs)
      await ctx.close()
    await b.close()
asyncio.run(main())
