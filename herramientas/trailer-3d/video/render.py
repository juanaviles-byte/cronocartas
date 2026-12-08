# Renderiza los cuadros del video de prueba (1280x720, 30 cuadros/s) según linea-de-tiempo.json,
# con dos procesos en paralelo por tramo. Los cuadros quedan en video/cuadros/NN-tramo/NNNN.jpg.
import subprocess, os, json, time
BASE = '/home/claude/t3d'
L = json.load(open(f'{BASE}/linea-de-tiempo.json')); FPS = L['fps']
for i, tr in enumerate(L['tramos']):
  nombre = f"{i:02d}-" + tr['tramo'].replace(' ', '-').replace('→', '-')
  d = f'{BASE}/video/cuadros/{nombre}'; os.makedirs(d, exist_ok=True)
  n = round((tr['hasta'] - tr['desde']) * FPS); t0 = tr['local'][0]
  faltan = [f'{j:04d}:{t0 + j / FPS:.4f}' for j in range(n) if not os.path.exists(f'{d}/{j:04d}.jpg')]
  if not faltan: continue
  url = tr['pagina'] + '&ss=0.6667&sal=0.6667'
  m = len(faltan) // 2; partes = [faltan[:m], faltan[m:]] if len(faltan) > 20 else [faltan]
  t = time.time(); ps = [subprocess.Popen(['python3', f'{BASE}/video/f2.py', '8770', url, d] + p, cwd=BASE) for p in partes]
  for p in ps: p.wait()
  print(nombre, len(faltan), 'cuadros', f'{time.time() - t:.0f}s', flush=True)
print('LISTO', flush=True)
