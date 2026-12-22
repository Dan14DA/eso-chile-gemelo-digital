import os,pathlib
ROOT=pathlib.Path(__file__).resolve().parent.parent
URL=(ROOT/'index.html').as_uri()
OUT=os.environ.get('OUT','/tmp/eso-shots');os.makedirs(OUT,exist_ok=True)
import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':1300,'height':800});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    calls=[]
    async def h(route):
      calls.append(route.request.url)
      import datetime;t=datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M')
      await route.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps({'current':{'time':t,'temperature_2m':12.3,'relative_humidity_2m':21,'wind_speed_10m':5.4,'wind_gusts_10m':9.1,'cloud_cover':10}}))
    await pg.route('https://api.open-meteo.com/**',h)
    await pg.goto(URL);await pg.wait_for_timeout(3000)
    await pg.evaluate("__twin.loadSite('paranal')");await pg.wait_for_timeout(3000)
    await pg.wait_for_timeout(2000)
    print(await pg.evaluate("JSON.stringify({lw:liveWx(),sv:siteVal('SITE-TEMP',0,0),err:LIVE_ERR,sim:simUTC().toISOString(),now:new Date().toISOString(),site:SITE.id})"))
    print(await pg.evaluate("document.getElementById('hud').innerText.replace(/\\n/g,' | ')"))
    print('manual:',await pg.evaluate("(()=>{try{updateHUD(sunState(),clockT());return document.getElementById('hud').innerText.replace(/\\n/g,' | ')}catch(e){return 'ERR '+e}})()"))
    await pg.screenshot(path=OUT+'/wx.png',clip={'x':300,'y':40,'width':800,'height':70})
    await pg.click('#btnNight');await pg.wait_for_timeout(800)
    print('night:',await pg.evaluate("document.getElementById('hud').innerText.replace(/\\n/g,' | ')"))
    print(len(calls),calls[:1],errs)
    await b.close()
asyncio.run(main())
