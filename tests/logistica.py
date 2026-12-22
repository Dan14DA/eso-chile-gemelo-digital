import os,pathlib
ROOT=pathlib.Path(__file__).resolve().parent.parent
URL=(ROOT/'index.html').as_uri()
OUT=os.environ.get('OUT','/tmp/eso-shots');os.makedirs(OUT,exist_ok=True)
import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':1300,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(3000)
    for s in ['lasilla','paranal','armazones','chajnantor','osf','ctao','vitacura']:
      await pg.evaluate(f"__twin.loadSite('{s}')");await pg.wait_for_timeout(1500)
      await pg.evaluate("openLog()");await pg.wait_for_timeout(300)
      t=await pg.evaluate("(()=>{const m=document.getElementById('mbody');return m.querySelector('h3').textContent+' | secciones: '+[...m.querySelectorAll('h4')].length+' | fuentes rotas: '+[...m.querySelectorAll('a')].filter(a=>!a.href).length})()")
      print(t)
      if s in('lasilla','armazones','chajnantor'):await pg.screenshot(path=OUT+f'/log_{s}.png')
      await pg.evaluate("document.getElementById('mclose').click()")
    print(errs);await b.close()
asyncio.run(main())
