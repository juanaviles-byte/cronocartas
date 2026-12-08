# Renderiza los cuadros del video de prueba (1280x720, 30 cuadros/s) con dos procesos en paralelo por tramo.
import subprocess, os, sys, time
FPS = 30
# (nombre, página, t_local inicial, duración incluida la cola de 0,4 s para el fundido con el tramo siguiente)
TRAMOS = [('1-grecia', 'escena3d.html?parada=olimpo', 0.0, 8.6), ('2-egipto', 'escena3d.html?parada=nilo', 0.0, 8.6),
  ('3-japon', 'escena3d.html?parada=yokai', 0.2, 9.8), ('4-vuelo', 'globo.html?tramo=vuelo', 0.0, 4.8),
  ('5-escandinavia', 'escena3d.html?parada=asgard', 0.0, 8.7), ('6-teotihuacan', 'escena3d.html?parada=quintosol', 0.0, 8.7),
  ('7-china', 'escena3d.html?parada=jade', 0.0, 8.6), ('8-cierre', 'globo.html?tramo=cierre', 0.0, 9.0)]
BASE = '/home/claude/t3d/video'
for nombre, pag, t0, dur in TRAMOS:
  d = f'{BASE}/{nombre}'; os.makedirs(d, exist_ok=True)
  n = round(dur * FPS); cuadros = [f'{i:04d}:{t0 + i / FPS:.4f}' for i in range(n)]
  faltan = [c for c in cuadros if not os.path.exists(f'{d}/{c.split(":")[0]}.jpg')]
  if not faltan: continue
  sep = '&' if '?' in pag else '?'; url = f'{pag}{sep}ss=0.6667&sal=0.6667'
  mitad = len(faltan) // 2; partes = [faltan[:mitad], faltan[mitad:]] if len(faltan) > 20 else [faltan]
  t = time.time()
  ps = [subprocess.Popen(['python3', '/tmp/f2.py', '8770', url, d] + p, cwd='/home/claude/t3d') for p in partes if p]
  for p in ps: p.wait()
  print(nombre, len(faltan), 'cuadros', f'{time.time() - t:.0f}s', flush=True)
print('LISTO', flush=True)
