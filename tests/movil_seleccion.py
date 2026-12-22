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
    await pg.evaluate("__twin.loadSite('paranal')");await pg.wait_for_timeout(2500)
    for sc,id in [(0,'UT1'),(2500,'VISTA'),(900,'AT2'),(0,'VST')]:
      await pg.evaluate(f"window.scrollTo(0,{sc})");await pg.wait_for_timeout(300)
      await pg.evaluate(f"__twin.selectAsset(__twin.ALL_ASSETS.find(a=>a.id==='{id}'),false)");await pg.wait_for_timeout(1500)
      print(id,await pg.evaluate("Math.round(document.getElementById('right').getBoundingClientRect().top)+' (top bar '+document.getElementById('top').offsetHeight+')'"))
    await pg.screenshot(path=OUT+'/sel.png')
    print(errs);await b.close()
asyncio.run(main())
