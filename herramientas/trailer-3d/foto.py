# python3 foto.py pagina.html t1 t2 ...  -> cuadro-<t>.jpg (escena three.js con window.draw(t) asíncrono)
import asyncio, sys, base64, subprocess, time, os
from playwright.async_api import async_playwright
os.chdir('/home/claude/t3d')
srv = subprocess.Popen(['python3','-m','http.server','8770'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(.8)
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg = await (await b.new_context(viewport={'width':1920,'height':1080})).new_page()
    pg.on('console', lambda m: print('consola:', m.text) if m.type in ('error','warning') else None)
    pg.on('pageerror', lambda e: (print('ERROR', e), os._exit(1)))
    await pg.goto(f'http://localhost:8770/{sys.argv[1]}', wait_until='commit', timeout=120000); await pg.wait_for_function('window.listo === true', timeout=300000)
    for t in sys.argv[2:]:
      if t.startswith("mapa:"):
        R, n = t[5:].split(","); open("/tmp/mapa.json","w").write(await pg.evaluate(f"window.mapa({R},{n})")); continue
      if t.startswith("js:"): print(t, await pg.evaluate(t[3:])); continue
      if t == "horiz": print("horizonte", await pg.evaluate("window.horizY")); continue
      if t == "sondeo": print(await pg.evaluate("window.sondeo()")); continue
      if t.startswith("rayo:"):
        px, py = t[5:].split(','); print(t, await pg.evaluate(f"window.rayo({px},{py})")); continue
      t0 = time.time()
      d = await pg.evaluate(f"window.draw({t})")
      open(f'cuadro-{t}.jpg','wb').write(base64.b64decode(d.split(',')[1])); print(t, f'{time.time()-t0:.1f}s')
    await b.close()
try: asyncio.run(main())
finally: srv.terminate()
