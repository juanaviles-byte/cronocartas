# Saca cuadros sueltos (PNG) del tráiler para revisar: python3 cuadros.py 3 12 50 ...
import asyncio, sys, base64
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
    pg=await (await b.new_context(viewport={'width':1920,'height':1080})).new_page()
    err=[]; pg.on('pageerror',lambda e: err.append(str(e)))
    await pg.goto('file:///home/claude/trailer/escena.html'); await pg.evaluate('listo')
    for t in sys.argv[1:]:
      d=await pg.evaluate(f"(draw({t}), document.getElementById('c').toDataURL('image/jpeg',.9))")
      open(f'/home/claude/trailer/cuadro-{t}.jpg','wb').write(base64.b64decode(d.split(',')[1]))
    print('total', await pg.evaluate('TOTAL'), err)
    await b.close()
asyncio.run(main())
