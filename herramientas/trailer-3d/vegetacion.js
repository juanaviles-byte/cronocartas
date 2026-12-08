// Vegetación por especie: instancias de árboles y plantas sobre el terreno de cada parada.
// Dónde va cada especie lo deciden la imagen satelital (índice de verde y brillo), la altura, la pendiente y la distancia
// al agua; nunca en el agua, sobre los edificios ni sobre las calzadas. Los árboles están exagerados de tamaño (como los
// edificios) para que se lean desde la cámara aérea: a la distancia de cada parada miden unos pocos píxeles.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// ---------- modelos (altura 1, base en y = 0; colores por vértice) ----------
function pintar(g, c) { const col = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
const limpiar = g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
function bola(r, x, y, z, sx = 1, sy = 1, sz = 1, c, det = 1) { const g = new THREE.IcosahedronGeometry(r, det); g.scale(sx, sy, sz); g.translate(x, y, z); return pintar(limpiar(g), c); }
function tronco(r0, r1, h, c, x = 0, z = 0, inc = 0) { const g = new THREE.CylinderGeometry(r1, r0, h, 5, 1, true); g.translate(0, h / 2, 0); if (inc) g.rotateZ(inc); g.translate(x, 0, z); return pintar(limpiar(g), c); }
function cono(r, h, y, c, seg = 7) { const g = new THREE.ConeGeometry(r, h, seg, 1); g.translate(0, y + h / 2, 0); return pintar(limpiar(g), c); }
const unir = partes => { const g = mergeGeometries(partes); g.computeVertexNormals(); return g; };
let semilla = 7; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;

const MODELOS = {
  // ciprés (Grecia): huso alto y angosto, verde muy oscuro
  cipres: () => unir([tronco(.04, .03, .12, 0x3b2e22), bola(.5, 0, .55, 0, .17, .9, .17, 0x1f3a22, 2)]),
  // olivo: tronco corto y torcido, copa ancha gris verdosa en tres masas
  olivo: () => unir([tronco(.07, .05, .35, 0x5a4a3a, 0, 0, .15), bola(.42, -.12, .62, .05, 1, .6, 1, 0x7a8a62), bola(.36, .2, .66, -.08, 1, .55, 1, 0x6e7e58), bola(.3, .02, .82, .12, 1, .5, 1, 0x84946c)]),
  // matorral mediterráneo / arbusto bajo
  matorral: () => unir([bola(.5, 0, .35, 0, 1, .6, 1, 0x5d6a40), bola(.35, .3, .3, .2, 1, .6, 1, 0x6b7448)]),
  // palmera datilera: tronco fino algo curvo y corona de hojas largas que cuelgan
  palmera: () => { const p = [tronco(.035, .03, .82, 0x7a6448, 0, 0, .06)];
    for (let i = 0; i < 15; i++) { const a = i / 15 * Math.PI * 2 + azar() * .3, inc = .25 + azar() * .55;
      const h = new THREE.BoxGeometry(.6, .012, .1); h.translate(.3, 0, 0); h.rotateZ(-inc); h.rotateY(a); h.translate(.05, .84, 0); p.push(pintar(limpiar(h), i % 2 ? 0x4e6a34 : 0x5f7a3c)); }
    p.push(bola(.06, .05, .84, 0, 1, 1, 1, 0x6a5a3a)); return unir(p); },
  // papiro y juncos: manojo de tallos con penacho
  papiro: () => { const p = []; for (let i = 0; i < 7; i++) { const x = (azar() - .5) * .5, z = (azar() - .5) * .5, h = .7 + azar() * .3;
    p.push(tronco(.018, .012, h, 0x6a8a3a, x, z, (azar() - .5) * .2)); p.push(bola(.1, x, h, z, 1, .45, 1, 0x7f9a48, 0)); } return unir(p); },
  // cedro japonés (sugi): cono alto y oscuro de capas
  sugi: () => unir([tronco(.05, .04, .2, 0x4a3426), cono(.3, .5, .15, 0x22402a), cono(.24, .42, .4, 0x274a30), cono(.16, .36, .64, 0x2c5034)]),
  // pino (Japón, China): tronco alto y copa en masas planas irregulares
  pino: () => unir([tronco(.05, .035, .6, 0x5a4232, 0, 0, .08), bola(.32, .06, .66, 0, 1, .38, 1, 0x2e4a2a), bola(.24, -.2, .78, .1, 1, .35, 1, 0x34522e), bola(.2, .18, .9, -.08, 1, .35, 1, 0x2a4626)]),
  // pino silvestre (Escandinavia): copa más estrecha y alta
  pinoNorte: () => unir([tronco(.04, .03, .45, 0x6a4a34), cono(.26, .55, .35, 0x263c26, 6), bola(.18, 0, .78, 0, 1, 1.2, 1, 0x2c4428)]),
  // abedul: tronco blanco y copa ovalada verde clara
  abedul: () => unir([tronco(.035, .025, .5, 0xd8d4c8), bola(.26, 0, .7, 0, 1, 1.25, 1, 0x58723a), bola(.18, .1, .86, .05, 1, 1.1, 1, 0x627c3e)]),
  // nopal: palas ovaladas en grupo
  nopal: () => { const p = []; for (let i = 0; i < 6; i++) { const a = azar() * 6.28, y = .2 + (i % 3) * .2;
    const g = new THREE.SphereGeometry(.17, 6, 4); g.scale(1, 1.3, .3); g.rotateZ((azar() - .5) * .8); g.rotateY(a); g.translate(Math.cos(a) * .12, y, Math.sin(a) * .12); p.push(pintar(limpiar(g), 0x4e6a3c)); }
    return unir(p); },
  // maguey: roseta de hojas carnosas en punta, verde azulado
  maguey: () => { const p = []; for (let i = 0; i < 13; i++) { const a = i / 13 * 6.28 + azar() * .3, inc = .5 + (i % 3) * .25;
    const g = new THREE.ConeGeometry(.07, .75, 4); g.translate(0, .375, 0); g.rotateZ(-inc); g.rotateY(a); p.push(pintar(limpiar(g), i % 2 ? 0x55706a : 0x627c76)); }
    return unir(p); },
  // pirul (pirú): copa llorona e irregular, verde claro
  pirul: () => unir([tronco(.06, .04, .4, 0x5a4636, 0, 0, .1), bola(.36, 0, .62, 0, 1.1, .7, 1, 0x5a7a3e), bola(.28, .26, .52, .1, 1, .7, 1, 0x668646), bola(.26, -.24, .5, -.12, 1, .7, 1, 0x54723a)]),
  // bambú: macolla de cañas altas con follaje plumoso
  bambu: () => { const p = []; for (let i = 0; i < 9; i++) { const x = (azar() - .5) * .3, z = (azar() - .5) * .3, h = .8 + azar() * .25, inc = (azar() - .5) * .35;
    p.push(tronco(.016, .012, h, 0x76884a, x, z, inc)); p.push(bola(.13, x - Math.sin(inc) * h, h * .92, z, .8, 1.6, .8, 0x6a8a3e, 1)); } return unir(p); },
};

// ---------- parcelas (campos, arrozales, milpas): paños que siguen el terreno, bordes suaves, se funden con la imagen satelital ----------
function texParcela(tipo) {
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d');
  const base = { campo: [128, 150, 70], arrozal: [96, 128, 84], milpa: [126, 128, 66] }[tipo];
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, n, n);
  const surcos = tipo === 'arrozal' ? 0 : 14;
  for (let i = 0; i < surcos; i++) { g.fillStyle = `rgba(${tipo === 'milpa' ? '74,62,34' : '86,72,44'},.35)`; g.fillRect(0, i * n / surcos, n, n / surcos * .4); }
  if (tipo === 'arrozal') { g.fillStyle = 'rgba(120,140,130,.25)'; g.fillRect(10, 10, n - 20, n - 20); }
  // bordes: un bordo oscuro fino y luego el paño se desvanece hacia el terreno (sin cantos de baldosa)
  const d = g.getImageData(0, 0, n, n);
  // borde irregular: la distancia al borde se perturba con ruido suave (los paños no son rectángulos)
  const G = 9, rnd = Array.from({ length: G * G }, () => Math.random());
  const rv = (x, y) => { const X = x / n * (G - 1), Y = y / n * (G - 1), i = Math.floor(X), j = Math.floor(Y), fx = X - i, fy = Y - j, q = (a, b) => rnd[Math.min(G - 1, b) * G + Math.min(G - 1, a)];
    return (q(i, j) * (1 - fx) + q(i + 1, j) * fx) * (1 - fy) + (q(i, j + 1) * (1 - fx) + q(i + 1, j + 1) * fx) * fy; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const e = Math.min(x, y, n - 1 - x, n - 1 - y) / 12 - .8 + rv(x, y) * 2.2, i = (y * n + x) * 4;
    const bordo = Math.max(0, 1 - Math.abs(e - .7) * 3) * .35; for (let k = 0; k < 3; k++) d.data[i + k] *= 1 - bordo;
    d.data[i + 3] = 255 * Math.min(1, Math.max(0, e)); }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// ruido de valor suave: agrupa las parcelas en manchas (aldeas, vegas) en vez de una cuadrícula pareja
function ruido(x, z, esc, sem) {
  const h = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7 + sem * 74.7) * 43758.5453; return v - Math.floor(v); };
  const X = x / esc, Z = z / esc, i = Math.floor(X), j = Math.floor(Z), fx = X - i, fz = Z - j, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  return (h(i, j) * (1 - sx) + h(i + 1, j) * sx) * (1 - sz) + (h(i, j + 1) * (1 - sx) + h(i + 1, j + 1) * sx) * sz;
}

// ---------- plantar ----------
// opciones: { R, especies: [{ modelo, alto, paso, prob, verde:[a,b], brillo:[a,b], alt:[a,b], pend, agua:[dmin,dmax], sombra }],
//            parcelas: { tipo, tam, paso, rot, prob, verde, alt, pend, agua } }
export function plantarVegetacion({ escena, reg, ps, pos, aguaY, excluir, sinAO }) {
  const V = ps.vegetacion, R = V.R || 20, grupo = new THREE.Group(); grupo.name = 'vegetacion';
  const enAgua = (x, z) => { if (reg.alturaXZ(x, z) < aguaY + .004) return true;
    const cx = reg.colorXZ(x, z); if (cx[3] < 140) return true;
    if (V.aguaOscura && cx[0] + cx[1] + cx[2] < 170 && cx[2] >= cx[0] * .9) return true;   // el cauce oscuro en la imagen satelital (Nilo)
    return reg.rioXZ ? reg.rioXZ(x, z) > .35 : false; };
  const pendiente = (x, z) => { const d = .03, a = reg.alturaXZ(x + d, z) - reg.alturaXZ(x - d, z), b = reg.alturaXZ(x, z + d) - reg.alturaXZ(x, z - d); return Math.hypot(a, b) / (2 * d); };
  const distAgua = (x, z, max) => { if (enAgua(x, z)) return 0; for (const f of [.25, .5, .75, 1]) { const r = max * f;
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; if (enAgua(x + Math.cos(a) * r, z + Math.sin(a) * r)) return r; } } return 1e9; };
  const indices = (x, z) => { const [r, g, b] = reg.colorXZ(x, z), s = r + g + b + 1; return { verde: (2 * g - r - b) / s, brillo: s / 765 }; };
  const enRango = (v, rg) => !rg || (v >= rg[0] && v <= rg[1]);
  const prohibido = (x, z, m) => excluir(x, z, m);
  let total = 0;
  const ocupado = new Set();   // celdas cubiertas por parcelas: allí no se planta (los árboles quedan en los bordes y caminos)
  if (V.parcelas) for (const P of [].concat(V.parcelas)) {
    semilla = P.semilla || 23;
    const texs = [0, 1, 2].map(() => texParcela(P.tipo)), mats = texs.map(tex => new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: .95, metalness: 0,
      transparent: true, opacity: P.opacidad ?? .72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    const juegos = mats.map(() => ({ pos3: [], uv: [], col: [], idx: [] })); let nP = 0;
    const rot = P.rot || 0, cr = Math.cos(rot), sr = Math.sin(rot), N = 3, c = new THREE.Color();
    for (let gz = -P.R; gz <= P.R; gz += P.paso) {
      const corr = (azar() - .5) * P.paso;   // cada hilera corrida: no se alinean como baldosas
      for (let gx = -P.R; gx <= P.R; gx += P.paso * (.8 + azar() * .5)) {
        if (Math.hypot(gx, gz) > P.R) continue;
        const lx = gx + corr, lz = gz + (azar() - .5) * P.paso * .2;
        const x = pos.x + lx * cr + lz * sr, z = pos.z - lx * sr + lz * cr;
        if (P.grupo && ruido(x, z, P.grupo, semilla) < (P.umbral ?? .45)) continue;
        if (azar() > (P.prob ?? 1)) continue;
        const largo = P.tipo === 'campo' ? 1.5 : .7, a = P.tam * (.55 + azar() * largo), b = P.tam * (.4 + azar() * .5), rl = rot + (azar() - .5) * .12, ca = Math.cos(rl), sa = Math.sin(rl);   // en el Nilo, franjas alargadas
        let mn = 1e9, mx = -1e9, mal = false;
        for (const [u, v] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5], [0, 0]]) { const X = x + (u * a) * ca + (v * b) * sa, Z = z - (u * a) * sa + (v * b) * ca;
          const h = reg.alturaXZ(X, Z); mn = Math.min(mn, h); mx = Math.max(mx, h); if (enAgua(X, Z)) mal = true; }
        if (mal || mx - mn > (P.desnivel || .006)) continue;
        if (!enRango(mx, P.alt)) continue;
        const ix = indices(x, z); if (!enRango(ix.verde, P.verde) || !enRango(ix.brillo, P.brillo)) continue;
        if (P.agua) { const d = distAgua(x, z, P.agua[1]); if (d < P.agua[0] || d > P.agua[1]) continue; }
        if (prohibido(x, z, Math.max(a, b) * .6)) continue;
        // color: sembrada, madura o en barbecho (los arrozales, verdes con agua)
        const v = (.8 + azar() * .3) * (V.tono ?? 1), k = azar();
        if (P.tipo === 'arrozal') c.setRGB(v * .95, v, v * 1.02); else if (P.tipo === 'milpa') c.setRGB(v * (.82 + k * .12), v * .86, v * .7); else if (k < .5) c.setRGB(v * .95, v * 1.04, v * .9); else if (k < .8) c.setRGB(v * 1.18, v * 1.08, v * .78); else c.setRGB(v * 1.25, v * 1.02, v * .74);
        // paño de NxN celdas que sigue el relieve (sin flotar ni enterrarse)
        const { pos3, uv, col, idx } = juegos[nP % juegos.length], base = pos3.length / 3;
        // vértices algo corridos: los lados se tuercen y el paño deja de ser un rectángulo
        for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N - .5 + (azar() - .5) * .16, w = j / N - .5 + (azar() - .5) * .16;
          const X = x + (u * a) * ca + (w * b) * sa, Z = z - (u * a) * sa + (w * b) * ca;
          pos3.push(X, reg.alturaXZ(X, Z) + (P.alzar ?? .006), Z); uv.push(i / N, j / N); col.push(c.r, c.g, c.b); }
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = base + j * (N + 1) + i; idx.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); }
        nP++; const kc = Math.max(a, b) * .5; for (let u = -kc; u <= kc; u += .08) for (let w = -kc; w <= kc; w += .08) ocupado.add(Math.round((x + u) / .08) + ',' + Math.round((z + w) / .08));
      }
    }
    juegos.forEach(({ pos3, uv, col, idx }, k) => { if (!idx.length) return;
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos3, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      const me = new THREE.Mesh(geo, mats[k]); me.receiveShadow = true; me.renderOrder = 1; me.userData.sinAO = true; grupo.add(me); });
    total += nP;
  }
  for (const E of V.especies || []) {
    semilla = E.semilla || 11;
    const geo = MODELOS[E.modelo]();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0 });
    const pts = [];
    const paso0 = E.paso * (E.agrupar === false ? 1 : .78), escG = E.paso * (E.escGrupo || 10);
    for (let gz = -R; gz <= R; gz += paso0) for (let gx = -R; gx <= R; gx += paso0) {
      const r = Math.hypot(gx, gz); if (r > R) continue;
      // más ralo lejos del sitio (allí cada árbol mide menos de un píxel)
      const ralo = 1 + r / (V.ralo || 1e9); if (azar() * ralo > 1) continue;
      const x = pos.x + gx + (azar() - .5) * paso0 * .9, z = pos.z + gz + (azar() - .5) * paso0 * .9;
      if (Math.abs(x) > reg.ancho / 2 - .2 || Math.abs(z) > reg.fondo / 2 - .2) continue;
      const h = reg.alturaXZ(x, z); if (!enRango(h, E.alt)) continue;
      if (E.pend !== undefined && pendiente(x, z) > E.pend) continue;
      const ix = indices(x, z); if (!enRango(ix.verde, E.verde) || !enRango(ix.brillo, E.brillo)) continue;
      if (enAgua(x, z)) continue;
      if (E.agua) { const d = distAgua(x, z, E.agua[1]); if (d < E.agua[0] || d > E.agua[1]) continue; }
      // probabilidad: más densa donde la imagen es más verde (bosque), según la especie
      let p = E.prob ?? 1;
      // bosquetes: la especie se agrupa en manchas con claros entre ellas, y se desvanece hacia el borde del área (sin corte circular)
      const g = E.agrupar === false ? .6 : ruido(x, z, escG, (E.semilla || 1) * 3.1);
      if (E.agrupar !== false) p *= clamp((g - .32) / .3) * 1.5;
      p *= 1 - clamp((r - R * .62) / (R * .38));
      if (E.verde && E.denso) p *= clamp((ix.verde - E.verde[0]) / Math.max(1e-3, (E.verde[1] - E.verde[0]) * E.denso));
      if (azar() > p) continue;
      if (prohibido(x, z, E.alto * .6)) continue;
      if (!E.enParcela && ocupado.has(Math.round(x / .08) + ',' + Math.round(z / .08))) continue;
      pts.push([x, h, z, g]);
    }
    if (!pts.length) continue;
    const ins = new THREE.InstancedMesh(geo, mat, pts.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p3 = new THREE.Vector3(), c = new THREE.Color();
    pts.forEach(([x, y, z, g], i) => { const k = E.alto * (.5 + azar() * .75) * (.8 + .45 * g); s.set(k * (.85 + azar() * .3), k, k * (.85 + azar() * .3));
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), azar() * 6.283); p3.set(x, y - k * .03, z); m.compose(p3, q, s); ins.setMatrixAt(i, m);
      const v = (.68 + azar() * .38) * (V.tono ?? 1), t = (azar() - .5) * .22; c.setRGB(v * (1 + t), v * (1 - t * .2), v * (1 - t * .6)); ins.setColorAt(i, c); });
    ins.castShadow = E.sombra !== false; ins.receiveShadow = true; ins.frustumCulled = false; grupo.add(ins); total += pts.length;
  }
  escena.add(grupo);
  return { grupo, total };
}
