# copia de foto.py que escribe en el directorio actual y usa un puerto dado
import asyncio, sys, base64, time, os
from playwright.async_api import async_playwright
port=sys.argv[1]; pagina=sys.argv[2]; salida=sys.argv[3]; ts=sys.argv[4:]
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg = await (await b.new_context(viewport={'width':1920,'height':1080})).new_page()
    pg.on('pageerror', lambda e: (print('ERROR', e), os._exit(1)))
    await pg.goto(f'http://localhost:{port}/{pagina}', wait_until='commit', timeout=120000); await pg.wait_for_function('window.listo === true', timeout=300000)
    for t in ts:
      n, tt = t.split(':')
      f = f'{salida}/{n}.jpg'
      if os.path.exists(f): continue
      d = await pg.evaluate(f"window.draw({tt})")
      open(f+'.tmp','wb').write(base64.b64decode(d.split(',')[1])); os.rename(f+'.tmp', f)
    await b.close()
asyncio.run(main())
