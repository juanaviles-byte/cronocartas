// Paso por las nubes: lo comparten la escena de cada parada y el globo, para que el corte entre ambos quede oculto.
// fase 0 → 1: la cámara entra en la capa de nubes (al subir desde la parada o al bajar desde la órbita);
// fase 1: el cuadro queda cubierto del todo (aquí va el corte, idéntico en ambos lados);
// fase 1 → 2: la cámara sale de la capa. Las capas de nube vienen hacia la cámara a lo largo de toda la fase.
// El ruido es determinista (semilla fija): en la fase 1 las dos páginas dibujan exactamente lo mismo.

// tinte de las nubes al entrar (fin) y al salir (inicio) de cada parada, según su luz
export const TINTES = {
  asgard:    { inicio: [52, 62, 90], fin: [52, 62, 90] },         // noche de luna (aurora y fogón)
  quintosol: { inicio: [52, 60, 88], fin: [198, 156, 128] },      // antes del alba → primer resplandor
  jade:      { inicio: [196, 176, 164], fin: [212, 204, 196] },   // amanecer con niebla → mañana
  olimpo:    { inicio: [228, 226, 222], fin: [228, 230, 236] },   // mañana
  nilo:      { inicio: [234, 226, 212], fin: [234, 226, 212] },   // pleno día
  yokai:     { inicio: [222, 228, 234], fin: [250, 244, 228] },   // el sol sube hasta el cenit (cierre)
};
// orden del tráiler (la rueda de ventajas desde Asgard) y la parada donde termina: el cierre sube hacia el sol
export const ORDEN = ['asgard', 'quintosol', 'jade', 'olimpo', 'nilo', 'yokai'];
export const CIERRE = { parada: 'yokai', climax: 13.0, logo: 13.1, titulo: 13.9, creditos: 14.6, fundido: [16.7, 17.5] };   // tiempos locales de Yōkai
// créditos (los comparten el cierre y la documentación)
export const CREDITOS = [
  'Datos del mapa: Natural Earth · NASA (Blue Marble) · AWS Terrain Tiles (Mapzen / Tilezen)',
  'Imagen satelital: Sentinel-2 cloudless 2016 de EOX IT Services GmbH, CC BY 4.0',
  '(contiene datos modificados de Copernicus Sentinel 2016)',
  'Música: «Ignis», Scott Buckley (CC BY 4.0)',
];

// tiempo local de cada parada que se ve entre nubes: [inicio, fin]; después de 'fin' la cámara sube 0,6 s hacia las nubes
export const TRAMOS_PARADA = { olimpo: [0, 8.2], nilo: [0, 8.2], yokai: [.2, 9.6], asgard: [0, 8.3], quintosol: [0, 8.3], jade: [0, 8.2] };
export const PASO = .6;   // segundos de cada paso por las nubes (subida al final de la parada, bajada al inicio)

function ruidoValor(sem) {
  const h = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7 + sem * 74.7) * 43758.5453; return v - Math.floor(v); };
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return (h(i, j) * (1 - sx) + h(i + 1, j) * sx) * (1 - sy) + (h(i, j + 1) * (1 - sx) + h(i + 1, j + 1) * sx) * sy; };
}

// capas de nube: blanco con alfa (fbm), bordes que se desvanecen hacia los lados para que no se vean los cantos
function capa(sem, n = 384) {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n);
  const r = ruidoValor(sem);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let f = 0, a = .5, s = 4 / n * 1.0;
    for (let o = 0; o < 5; o++) { f += a * r(x * s + o * 17.3, y * s + o * 9.1); a *= .5; s *= 2.03; }
    const dx = x / n - .5, dy = y / n - .5, borde = Math.max(0, 1 - Math.pow(Math.hypot(dx, dy) * 2.05, 3));
    const al = Math.max(0, Math.min(1, (f - .42) / .22)) * borde, i = (y * n + x) * 4;
    const luz = 60 + 195 * Math.pow(Math.max(0, Math.min(1, (f - .42) / .24)), .8);   // núcleos claros, bordes en sombra: la nube tiene forma también de noche
    d.data[i] = d.data[i + 1] = d.data[i + 2] = luz; d.data[i + 3] = al * 255;
  }
  g.putImageData(d, 0, 0); return c;
}

export function crearPasoNubes(W, H) {
  const capas = [11, 23, 37, 41, 53, 67].map(s => capa(s));
  const off = document.createElement('canvas'); off.width = W; off.height = H; const og = off.getContext('2d');
  const suave = t => t * t * (3 - 2 * t), cl = x => Math.min(1, Math.max(0, x));
  // capas teñidas con la luz del momento (se guardan por tinte)
  const cache = new Map();
  const tenidas = tinte => { const key = tinte.join(','); if (cache.has(key)) return cache.get(key);
    const v = capas.map(cp => { const c = document.createElement('canvas'); c.width = cp.width; c.height = cp.height; const g = c.getContext('2d');
      // de noche (tinte oscuro) los topes de las nubes reciben la luna: más claros que el fondo, así la nube tiene forma
      const lum = (tinte[0] + tinte[1] + tinte[2]) / 3, alza = lum < 110 ? 2.6 : 1, tt = tinte.map(v => Math.min(255, (lum < 110 ? lum + (v - lum) * .6 : v) * alza | 0));   // de noche, algo menos saturado (más nocturno, menos lila)
      g.drawImage(cp, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${tt})`; g.fillRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = 'destination-in'; g.drawImage(cp, 0, 0); return c; });
    cache.set(key, v); return v; };
  // tinte: [r,g,b] de las nubes (iluminadas por el momento del día)
  return function dibujar(ctx, fase, tinte) {
    if (fase <= 0 || fase >= 2) return;
    const k = suave(cl(1 - Math.abs(fase - 1)));          // densidad: 0 lejos del corte, 1 en el corte
    const [r, g, b] = tinte;
    og.clearRect(0, 0, W, H);
    // velo de fondo: en el corte cubre todo
    og.globalCompositeOperation = 'source-over';
    const os = (r + g + b) / 3 < 110 ? .55 : .78;   // de noche el fondo de la nube más oscuro que sus topes con luna
    og.fillStyle = `rgba(${r * os | 0},${g * os | 0},${b * (os + .04) | 0},${Math.pow(k, 2.2)})`; og.fillRect(0, 0, W, H);
    // capas que vienen hacia la cámara (zoom desde el centro, cada una girada)
    const L = capas.length, tc = tenidas(tinte);
    for (let i = 0; i < L; i++) {
      const z = ((fase * .9 + i / L) % 1), esc = .5 + z * z * 5.5, al = Math.sin(Math.PI * z) * Math.min(1, k * 1.8);
      if (al <= .01) continue;
      const lado = Math.max(W, H) * esc;
      og.save(); og.globalAlpha = al; og.translate(W / 2 + (i - 2.5) * W * .04 * z, H / 2 + ((i * 37) % 5 - 2) * H * .03 * z);
      og.rotate(i * 1.31); og.drawImage(tc[i], -lado / 2, -lado / 2, lado, lado); og.restore();
    }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(off, 0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore();
  };
}
