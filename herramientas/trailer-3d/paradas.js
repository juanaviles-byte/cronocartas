// Maquetas de arquitectura real para cada parada, con sus materiales y el orden en que se levantan.
// Unidades: metros reales multiplicados por la escala de cada grupo.
let THREE, mergeGeometries, mergeVertices, ANISO = 8;
const TEX = 2048;   // resolución de las texturas de material
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
const easeBack = x => { x = clamp(x); const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

// ---------- Texturas generadas (ruido fractal): nada copiado de terceros ----------
function ruido2D(semilla) {
  const P = new Uint8Array(512); let s = semilla;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const p = [...Array(256).keys()].sort(() => r() - .5); for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  const g = (h, x, y) => ((h & 1) ? x : -x) + ((h & 2) ? y : -y);
  const f = t => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y, per = 256) => {
    const X = Math.floor(x), Y = Math.floor(y), xf = x - X, yf = y - Y, u = f(xf), v = f(yf);
    const A = (i, j) => P[(P[((X + i) % per + per) % per] + ((Y + j) % per + per) % per) & 511];
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(g(A(0, 0), xf, yf), g(A(1, 0), xf - 1, yf), u), l(g(A(0, 1), xf, yf - 1), g(A(1, 1), xf - 1, yf - 1), u), v);
  };
}
function fbm(n, x, y, oct, per) { let a = .5, s = 0, f = 1; for (let o = 0; o < oct; o++) { s += a * n(x * f, y * f, per * f); a *= .5; f *= 2; } return s; }
function textura(tam, semilla, pintar, repetir = 1) {
  const c = document.createElement('canvas'); c.width = c.height = tam;
  const g = c.getContext('2d'), img = g.createImageData(tam, tam), n = ruido2D(semilla);
  for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) {
    const [r, gg, b] = pintar(n, x / tam, y / tam); const i = (y * tam + x) * 4;
    img.data[i] = r; img.data[i + 1] = gg; img.data[i + 2] = b; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repetir, repetir);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return t;
}
const PER = 8;
function marmolPentelico() {   // mármol del Pentélico: blanco cálido con vetas grises, pátina dorada y picaduras
  const mapa = textura(TEX, 11, (n, u, v) => {
    const q = fbm(n, u * PER, v * PER, 7, PER);
    const veta = Math.pow(1 - Math.abs(Math.sin((u * 3 + v * 9 + q * 4) * Math.PI)), 14) * .35;
    const patina = clamp(fbm(n, u * 2 + 9, v * 2, 3, 2) * 1.2 + .25) * .22;
    const picado = clamp(fbm(n, u * 16 + 3, v * 16 + 7, 4, 16) * 2.4 - .3) * .12;   // desgaste
    const k = 1 - veta - q * .06 - picado;
    return [232 * k - patina * 30 + 6, 224 * k - patina * 38, 206 * k - patina * 62];
  });
  return new THREE.MeshStandardMaterial({ map: mapa, roughness: .5, metalness: 0 });
}
// Cada tambor y cada bloque sale de una cantera distinta: tonos levemente diferentes
const TINTES = [[1, 1, 1], [.96, .93, .87], [.92, .91, .9], [1, .96, .89], [.88, .86, .81], [.98, .95, .9], [.85, .84, .81], [1, .98, .95], [.94, .9, .82], [.9, .88, .86]];
function paletaMarmol(base, semilla) {
  let s = semilla; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const mats = TINTES.map(t => { const m = base.clone(); m.color = new THREE.Color(...t); m.roughness = .42 + az() * .18; return m; });
  return () => mats[Math.floor(az() * mats.length)];
}
// Paramento de sillares (8 m × 8 m): hileras de ~0,52 m, bloques de largo variable, cada uno con su tono,
// juntas finas, aristas gastadas y chorreado de pátina bajo cada junta horizontal.
function sillares(semilla) {
  const M = 8, filas = 15, altoF = M / filas;
  let s = semilla * 97 + 13; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const div = [], off = []; for (let f = 0; f < filas; f++) { div.push(4 + Math.floor(az() * 4)); off.push(az() * M); }
  const hash = (a, b) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
  const mapa = textura(TEX, semilla, (n, u, v) => {
    const x = u * M, y = (1 - v) * M, f = Math.floor(y / altoF) % filas, fy = y / altoF - Math.floor(y / altoF);
    const L = M / div[f], xx = x + off[f], bi = Math.floor(xx / L) % div[f], fx = xx / L - Math.floor(xx / L);
    const j = Math.min(Math.min(fx, 1 - fx) * L, Math.min(fy, 1 - fy) * altoF);   // distancia a la junta (m)
    const junta = 1 - .42 * clamp(1 - j / .012) - .08 * clamp(1 - j / .05);
    const th = hash(f, bi), tono = .9 + .12 * th;
    const calido = (hash(bi, f + 7) - .5) * .06;
    const q = fbm(n, u * PER, v * PER, 7, PER);
    const veta = Math.pow(1 - Math.abs(Math.sin((u * 5 + v * 11 + q * 4 + th * 3) * Math.PI)), 16) * .3;
    const chorreo = Math.pow(fy, 5) * clamp(n(u * 64, .5 + f * 3.1, 64) * 1.6 + .35) * .16;
    const picado = clamp(fbm(n, u * 16 + 5, v * 16 + 1, 4, 16) * 2.4 - .3) * .1;
    const k = tono * junta * (1 - veta - q * .05 - chorreo - picado);
    return [234 * k * (1 + calido), 225 * k, 205 * k * (1 - calido)];
  });
  return new THREE.MeshStandardMaterial({ map: mapa, roughness: .55, metalness: 0 });
}
// UV en metros reales proyectadas según la cara (así los sillares no se estiran en cajas largas)
function uvMetros(geo, M = 8) {
  const p = geo.attributes.position, nn = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i)), az = Math.abs(nn.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (ay >= ax && ay >= az) uv.setXY(i, x / M, z / M);
    else if (ax >= az) uv.setXY(i, z / M, y / M);
    else uv.setXY(i, x / M, y / M);
  }
  uv.needsUpdate = true; return geo;
}
// ---------- Utilidades de geometría ----------
function columnaDorica(alto, rb, rt, flautas = 20, tramos = 1, t0 = 0) {
  // fuste con éntasis y 20 acanaladuras de arista viva; solo la porción [t0, t0+tramos] del fuste (para tambores)
  const geo = new THREE.CylinderGeometry(1, 1, alto * tramos, flautas * 6, 12, false);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), yy = p.getY(i);
    const t = t0 + (yy / (alto * tramos) + .5) * tramos;      // 0 base del fuste .. 1 bajo el capitel
    const th = Math.atan2(z, x);
    const r0 = rb + (rt - rb) * t + .022 * rb * Math.sin(Math.PI * t);   // éntasis
    const fl = 1 - .045 * Math.pow(Math.abs(Math.sin(th * flautas / 2)), .7);
    const len = Math.hypot(x, z) || 1;
    if (len > .01) { p.setX(i, x / len * r0 * fl); p.setZ(i, z / len * r0 * fl); }
  }
  geo.computeVertexNormals();
  return geo;
}
function equino(rAbajo, rArriba, alto) {
  const pts = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(rAbajo + (rArriba - rAbajo) * Math.pow(t, .55), t * alto)); }
  return new THREE.LatheGeometry(pts, 48);
}

// Una pieza de maqueta: posición final, cuándo entra (d) y cómo se mueve al subir
function pieza(lista, malla, d, dur = .16, modo = 'sube') {
  malla.castShadow = true; malla.receiveShadow = true;
  lista.push({ malla, d, dur, modo, pos: malla.position.clone(), rot: malla.rotation.clone(), esc: malla.scale.clone() });
  return malla;
}
function animar(lista, k, hundido) {
  for (const p of lista) {
    const e = clamp((k - p.d) / p.dur), m = p.malla;
    m.visible = e > 0;
    if (!m.visible) continue;
    m.position.copy(p.pos); m.rotation.copy(p.rot); m.scale.copy(p.esc);
    if (p.modo === 'sube') { const s = easeBack(e); m.position.y = p.pos.y - (1 - s) * hundido; m.rotation.y = p.rot.y + (1 - easeOut(e)) * 1.2; }
    else if (p.modo === 'baja') { const s = easeOut(e); m.position.y = p.pos.y + (1 - s) * hundido * .8; }
    else if (p.modo === 'gira') { const s = easeBack(e); m.position.y = p.pos.y - (1 - s) * hundido * .6; m.rotation.x = p.rot.x + (1 - s) * p.signo * 1.4; }
    else if (p.modo === 'emerge') { const s = easeOut(e); m.scale.y = p.esc.y * Math.max(.001, s); }
    else if (p.modo === 'coloca') { const s = easeOut(e), d = p.desde || { x: 0, y: -2, z: 0 };   // llega desde un costado y encaja
      m.position.set(p.pos.x + d.x * (1 - s), p.pos.y + d.y * (1 - s), p.pos.z + d.z * (1 - s)); }
    else if (p.modo === 'iza') { const s = easeOut(e); m.rotation.z = p.rot.z + (1 - s) * 1.45; }   // el mástil se levanta desde tumbado
    else if (p.modo === 'despliega') { const s = easeOut(e); m.scale.y = p.esc.y * Math.max(.001, s); }   // la vela cae desde la verga
  }
}

// ---------- Grecia: el Partenón (447–432 a. C.) sobre la roca de la Acrópolis ----------
function partenon() {
  const grupo = new THREE.Group(), lista = [];
  const marmol = marmolPentelico(), muro = sillares(41);
  const tono = paletaMarmol(marmol, 7), tonoMuro = paletaMarmol(muro, 3);
  const ESC = .24;
  const edificio = new THREE.Group(); edificio.scale.setScalar(ESC); grupo.add(edificio);
  // (la roca de la Acrópolis ahora es parte del terreno: ver rocaAcropolis)
  // crepidoma: tres gradas
  const L = 69.5, A = 30.9;
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(L + (2 - i) * 1.4, .5, A + (2 - i) * 1.4)), tonoMuro());
    m.position.y = -1.25 + i * .5; pieza(lista, m, .12 + i * .04, .14); edificio.add(m);
  }
  // peristilo: 8 × 17 columnas dóricas hechas de tambores
  const ejesX = [], ejesZ = [];
  for (let i = 0; i < 17; i++) ejesX.push(-33.55 + i * 67.1 / 16);
  for (let j = 0; j < 8; j++) ejesZ.push(-14.25 + j * 28.5 / 7);
  const cols = [];
  ejesX.forEach((x, i) => ejesZ.forEach((z, j) => { if (i === 0 || i === 16 || j === 0 || j === 7) cols.push([x, z]); }));
  const FUSTE = 9.57, TAMB = 4;
  const geoT = []; for (let k = 0; k < TAMB; k++) geoT.push(columnaDorica(FUSTE, .95, .74, 20, 1 / TAMB, k / TAMB));
  const geoEq = equino(.76, 1.0, .5), geoAb = new THREE.BoxGeometry(2.03, .36, 2.03);
  cols.forEach(([x, z]) => {
    const orden = (x + 34) / 68;   // la ola avanza de oriente a poniente
    for (let k = 0; k < TAMB; k++) {
      const m = new THREE.Mesh(geoT[k], tono()); m.position.set(x, FUSTE * (k + .5) / TAMB, z); m.rotation.y = Math.sin(x * 7.1 + z * 3.3 + k) * Math.PI;
      pieza(lista, m, .22 + k * .07 + orden * .12, .12); edificio.add(m);
    }
    const eq = new THREE.Mesh(geoEq, tono()); eq.position.set(x, FUSTE, z); pieza(lista, eq, .52 + orden * .08, .1); edificio.add(eq);
    const ab = new THREE.Mesh(geoAb, tono()); ab.position.set(x, FUSTE + .5 + .18, z); pieza(lista, ab, .55 + orden * .08, .1); edificio.add(ab);
  });
  // naos (cella) al interior
  const naos = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(59, 10.4, 21.7)), muro); naos.position.y = 5.2; pieza(lista, naos, .2, .25); edificio.add(naos);
  // entablamento: arquitrabe, friso de triglifos y metopas, cornisa
  const y0 = 10.43;
  const arq = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(69.1, 1.35, 30.5)), tonoMuro()); arq.position.y = y0 + .675; pieza(lista, arq, .66, .1, 'baja'); edificio.add(arq);
  const fri = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(68.7, 1.35, 30.1)), tonoMuro()); fri.position.y = y0 + 1.35 + .675; pieza(lista, fri, .72, .1, 'baja'); edificio.add(fri);
  const trig = [];
  const geoTr = new THREE.BoxGeometry(.85, 1.35, .14);
  const ranura = new THREE.BoxGeometry(.1, 1.15, .02);
  const geoTrig = mergeGeometries([geoTr, ...[-.21, 0, .21].map(dx => ranura.clone().translate(dx, -.05, .075))]);
  const marmolSombra = marmol.clone(); marmolSombra.color = new THREE.Color(.74, .72, .68);
  const ponerTrig = (x, z, ry) => { const m = new THREE.Mesh(geoTrig, marmolSombra); m.position.set(x, y0 + 2.025, z); m.rotation.y = ry; trig.push(m); };
  for (let i = 0; i < 33; i++) { const x = -33.55 + i * 67.1 / 32; ponerTrig(x, 15.12, 0); ponerTrig(x, -15.12, Math.PI); }
  for (let j = 0; j < 15; j++) { const z = -14.25 + j * 28.5 / 14; ponerTrig(34.42, z, Math.PI / 2); ponerTrig(-34.42, z, -Math.PI / 2); }
  trig.forEach((m, i) => { pieza(lista, m, .74 + (i % 33) * .002, .08, 'baja'); edificio.add(m); });
  const cor = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(70.3, .62, 31.7)), tonoMuro()); cor.position.y = y0 + 2.7 + .31; pieza(lista, cor, .8, .08, 'baja'); edificio.add(cor);
  // frontones (inclinación de unos 13,5°) y tejado de tejas de mármol
  const yC = y0 + 3.32, semi = 15.85, altoF = Math.tan(13.5 * Math.PI / 180) * semi;
  const tri = new THREE.Shape([new THREE.Vector2(-semi, 0), new THREE.Vector2(semi, 0), new THREE.Vector2(0, altoF)]);
  [-1, 1].forEach(s => {
    const g = new THREE.ExtrudeGeometry(tri, { depth: 1.0, bevelEnabled: false }); g.rotateY(Math.PI / 2);
    const m = new THREE.Mesh(g, tono()); m.position.set(s * 34.6 - (s > 0 ? 1.0 : 0), yC, 0); pieza(lista, m, .84, .1, 'baja'); edificio.add(m);
    const g2 = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-semi + 1.1, .35), new THREE.Vector2(semi - 1.1, .35), new THREE.Vector2(0, altoF - .5)]), { depth: .3, bevelEnabled: false });
    g2.rotateY(Math.PI / 2);
    const t = new THREE.Mesh(g2, marmolSombra); t.position.set(s * 35.1 - (s > 0 ? .3 : 0), yC, 0); pieza(lista, t, .86, .1, 'baja'); edificio.add(t);
  });
  const tejas = textura(TEX, 31, (n, u, v) => { const k = .82 + .18 * Math.pow(Math.abs(Math.sin(u * Math.PI * 16)), .3) - .08 * (Math.sin(v * Math.PI * 24) > .9 ? 1 : 0) + n(u * 8, v * 8, 8) * .05; return [228 * k, 220 * k, 202 * k]; });
  tejas.repeat.set(6, 3);
  const matTejas = new THREE.MeshStandardMaterial({ map: tejas, roughness: .6 });
  const larg = Math.hypot(semi, altoF);
  [-1, 1].forEach(s => {
    const g = new THREE.BoxGeometry(70.3, .25, larg + .3); g.translate(0, 0, s * (larg + .3) / 2);
    const m = new THREE.Mesh(g, matTejas); m.position.set(0, yC + altoF, 0); m.rotation.x = s * Math.atan2(altoF, semi);
    const pz = pieza(lista, m, .9, .1, 'gira'); lista[lista.length - 1].signo = s; edificio.add(m);
  });
  return { grupo, lista, armar: k => animar(lista, k, 16), escala: ESC, levante: .45 };
}

// ---------- La roca de la Acrópolis como parte del terreno ----------
// Una malla local sobre el mapa: en el borde coincide con el suelo (misma textura satelital, misma altura) y
// hacia adentro sube en talud de derrubios, paredes con estratos, aristas y grietas, hasta una meseta plana.
// Su color sale del terreno que la rodea. reg: utilidades de la región (escena3d.html).
const suave = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function rocaAcropolis(reg, centro, { a = 11.5, b = 6.5, H = 2.8, paso = .1 } = {}) {
  const n = ruido2D(5), n2 = ruido2D(17), n3 = ruido2D(29), EX = 1.85;
  const geo = new THREE.PlaneGeometry(2 * a * EX, 2 * b * EX, Math.round(2 * a * EX / paso), Math.round(2 * b * EX / paso));
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, uv = geo.attributes.uv, cnt = p.count;
  const base = new Float32Array(cnt), alto = new Float32Array(cnt);
  const col = new Float32Array(cnt * 4), mez = new Float32Array(cnt);
  const nivel = centro.y, techo = nivel + H;
  // contorno de la roca (óvalo casi rectangular con borde irregular)
  const radio = (X, Z) => Math.pow(Math.pow(Math.abs(X / a), 3.2) + Math.pow(Math.abs(Z / b), 3.2), 1 / 3.2)
    * (1 + .11 * n(X * .09 + 3, Z * .09 + 3) + .05 * n(X * .33 + 9, Z * .33) + .02 * n(X * 1.1, Z * 1.1));
  // bajo la roca el suelo se nivela: los cerros de alrededor no la atraviesan
  const suelo = (X, Z, t) => { const k = suave(1.55, 1.05, radio(X, Z)); return t - k * Math.max(0, t - nivel); };
  const cb = reg.colorMedio(centro.x, centro.z, a * 1.9);          // color medio del suelo alrededor (sRGB 0–255)
  const c = new THREE.Color();
  for (let i = 0; i < cnt; i++) {
    const X = p.getX(i), Z = p.getZ(i), wx = centro.x + X, wz = centro.z + Z;
    base[i] = suelo(X, Z, reg.alturaXZ(wx, wz));
    const [u, v] = reg.uvXZ(wx, wz); uv.setXY(i, u, v);
    const rr = radio(X, Z);
    const dentro = suave(1.04, .7, rr);                               // 1 sobre la meseta
    const T = Math.max(0, techo + .1 * n2(X * .3, Z * .3) - base[i]);
    // estratos: repisas horizontales con aristas vivas
    const q = dentro * T / .45, fq = q - Math.floor(q);
    let h = .45 * dentro * T + .55 * (Math.floor(q) + Math.pow(fq, 2.1)) * .45;
    // grietas: líneas finas de ruido en cresta, hondas en las paredes y someras en la meseta
    const pared = 4 * dentro * (1 - dentro);
    const g1 = Math.pow(1 - Math.abs(n3(X * .42 + Z * .14, Z * .42 - X * .08)), 14);
    const g2 = Math.pow(1 - Math.abs(n3(X * .95 + 40, Z * .95 + 40)), 18);
    const grieta = clamp(g1 * pared * 1.1 + g2 * (.3 * dentro + .7 * pared));
    h = Math.max(0, h - grieta * .5);
    // talud de derrubios que se funde con el suelo
    const talud = H * .2 * Math.pow(suave(1.8, .95, rr), 1.7) * (1 + .4 * n2(X * .5 + 2, Z * .5 + 5));
    h = Math.max(h, talud) * reg.tierraXZ(wx, wz, 2.5);
    alto[i] = h;
    // color: el del suelo; en las paredes la caliza asoma algo más clara y gris; grietas y pie, en sombra
    // bandas de estratos horizontales en la pared + manchas
    const yAbs = base[i] + h;
    const tono = (1 + .09 * n(X * .6 + 11, Z * .6 + 5) + .05 * n(X * 2.2, Z * 2.2)) * (1 + .07 * pared * Math.sin(yAbs * 11 + n2(X * .2, Z * .2) * 3));
    const osc = (1 - .5 * grieta) * (1 - .16 * suave(.92, 1.02, rr) * suave(1.35, 1.02, rr));
    // el suelo medio de Atenas es claro y gris (ciudad): se le da un poco del ocre de la caliza local
    const k = .35 * pared + .2 * dentro + .15;
    c.setRGB(clamp((cb[0] * (1 - k) + 168 * k) * .9 * tono * osc / 255), clamp((cb[1] * (1 - k) + 150 * k) * .9 * tono * osc / 255),
             clamp((cb[2] * (1 - k) + 122 * k) * .9 * tono * osc / 255), THREE.SRGBColorSpace);
    const w = suave(.04, .7, h); mez[i] = w;
    // el borde de la malla se desvanece para que no se note la costura con el terreno
    const borde = Math.min(1 - Math.abs(X) / (a * EX), 1 - Math.abs(Z) / (b * EX));
    col[i * 4] = c.r; col[i * 4 + 1] = c.g; col[i * 4 + 2] = c.b;
    col[i * 4 + 3] = suave(0, .14, borde);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  geo.setAttribute('mezcla', new THREE.BufferAttribute(mez, 1));
  const mat = new THREE.MeshStandardMaterial({ map: reg.colorTex, vertexColors: true, transparent: true, roughness: .95,
    normalMap: reg.detalle, normalScale: new THREE.Vector2(1.4, 1.4), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  mat.onBeforeCompile = sh => {   // textura satelital donde la roca no ha subido; color de roca donde sí
    sh.vertexShader = 'attribute float mezcla;\nvarying float vMezcla;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMezcla = mezcla;');
    sh.fragmentShader = 'varying float vMezcla;\n' + sh.fragmentShader.replace('#include <map_fragment>',
      '#ifdef USE_MAP\n vec4 sampledDiffuseColor = texture2D( map, vMapUv );\n diffuseColor.rgb *= mix( sampledDiffuseColor.rgb, vColor.rgb, vMezcla );\n#endif')
      .replace('#include <color_fragment>', 'diffuseColor.a *= vColor.a;');   // mezcla lineal: sin aclarar la transición
  };
  const malla = new THREE.Mesh(geo, mat); malla.position.set(centro.x, 0, centro.z);
  malla.castShadow = true; malla.receiveShadow = true; malla.renderOrder = 1;
  let ult = -1;
  const armar = e => {
    e = easeOut(e); if (Math.abs(e - ult) < 1e-4) return; ult = e;
    for (let i = 0; i < cnt; i++) p.setY(i, base[i] + alto[i] * e + .03);
    p.needsUpdate = true; geo.computeVertexNormals();
    malla.visible = true;
  };
  armar(1);
  // nivelar también el terreno de la región bajo la roca, para que no asome por encima
  reg.aplanar((x, z) => { const X = x - centro.x, Z = z - centro.z;
    return Math.abs(X) > a * 1.7 || Math.abs(Z) > b * 1.7 ? null : suelo(X, Z, reg.alturaXZ(x, z)) - .02; });
  return { malla, armar, techo };
}


// ---------- Egipto: Guiza (c. 2560–2510 a. C.) ----------
// Caliza local del núcleo (amarillo pardo, hiladas de bloques), revestimiento de caliza fina de Tura (crema),
// granito rosado de Asuán en la base de Micerinos, y la Esfinge tallada en los estratos de la roca madre.
function bloques(semilla, { M = 16, alto = 1.25, largo = [1.3, 2.6], base = [196, 170, 124], var_ = .16, junta = .5, ancho = .03 } = {}) {
  const filas = Math.round(M / alto), altoF = M / filas;
  let s = semilla * 131 + 7; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const cortes = []; for (let f = 0; f < filas; f++) { const c = [0]; let x = 0;
    while (x < M) { x += largo[0] + az() * (largo[1] - largo[0]); c.push(Math.min(x, M)); } c[c.length - 1] = M; cortes.push({ c, off: az() * M }); }
  const hash = (a, b) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
  const mapa = textura(TEX, semilla, (n, u, v) => {
    const y = (1 - v) * M, f = Math.floor(y / altoF) % filas, fy = y / altoF - Math.floor(y / altoF);
    const { c, off } = cortes[f]; const x = ((u * M + off) % M + M) % M;
    let bi = 0; while (c[bi + 1] < x) bi++;
    const L = c[bi + 1] - c[bi], fx = (x - c[bi]) / L;
    const j = Math.min(Math.min(fx, 1 - fx) * L, Math.min(fy, 1 - fy) * altoF);
    const jn = 1 - junta * clamp(1 - j / ancho) - .1 * clamp(1 - j / (ancho * 4));
    const th = hash(f, bi), tono = 1 - var_ / 2 + var_ * th;
    const q = fbm(n, u * PER, v * PER, 7, PER);
    const picado = clamp(fbm(n, u * 16 + 2, v * 16 + 9, 4, 16) * 2.6 - .35) * .18;
    const gast = Math.pow(1 - Math.min(fx, 1 - fx) * 2, 6) * .06 + Math.pow(fy, 6) * .05;   // aristas gastadas
    const k = tono * jn * (1 - q * .09 - picado - gast);
    return [base[0] * k * (1 + (hash(bi, f) - .5) * .05), base[1] * k, base[2] * k * (1 - (hash(bi + 3, f) - .5) * .08)];
  });
  return mapa;
}
const matCalizaNucleo = () => new THREE.MeshStandardMaterial({ map: bloques(51, { M: 16, alto: 1.3, base: [196, 168, 120], var_: .2, junta: .55 }), roughness: .92 });
function matTura() {   // caliza fina de Tura: crema cálido; hiladas finas con su propio tono, juntas en relieve y polvo hacia la base
  const mapa = bloques(53, { M: 16, alto: 1.25, largo: [1.4, 3], base: [222, 204, 170], var_: .16, junta: .45, ancho: .03 });
  const m = new THREE.MeshStandardMaterial({ map: mapa, bumpMap: mapa, bumpScale: 2.5, roughness: .8 });
  m.onBeforeCompile = sh => {
    sh.vertexShader = 'varying float vAltoLocal;\nvarying vec2 vCara;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAltoLocal = position.y; vCara = vec2(uv.x * 16.0, position.y);');
    sh.fragmentShader = 'varying float vAltoLocal;\nvarying vec2 vCara;\nfloat hsh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float hilada = floor(vAltoLocal / 1.25);
      float tono = 0.95 + 0.09 * hsh(vec2(hilada, 3.0)) + 0.06 * (hsh(vec2(hilada, floor(vCara.x / 7.0))) - 0.5);
      float mancha = hsh(vec2(floor(vCara.x / 23.0), floor(vAltoLocal / 9.0)));
      diffuseColor.rgb *= tono * (0.96 + 0.06 * mancha);
      float polvo = 1.0 - smoothstep(0.0, 26.0, vAltoLocal);
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.9, 0.8, 0.64), polvo * 0.9);`);
  };
  return m;
}
function matGranitoBloques() {   // sillares grandes de granito rojizo de Asuán, cada uno con su tono, y grano moteado
  const mapa = bloques(61, { M: 16, alto: 2.2, largo: [2.4, 5.2], base: [150, 108, 96], var_: .2, junta: .5, ancho: .03 });
  const det = textura(1024, 63, (n, u, v) => { const g = n(u * 512, v * 512, 512), g2 = n(u * 211 + 5, v * 211, 256);
    const k = (g > .35 ? .7 : 1) * (g2 > .45 ? 1.18 : 1); return [255 * k, 255 * k, 255 * k]; });
  const m = new THREE.MeshStandardMaterial({ map: mapa, roughness: .6, bumpMap: mapa, bumpScale: 2 });
  m.onBeforeCompile = sh => {   // moteado del granito multiplicado sobre los bloques
    sh.uniforms.texMota = { value: det };
    sh.fragmentShader = 'uniform sampler2D texMota;\n' + sh.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n diffuseColor.rgb *= texture2D( texMota, vMapUv * 6.0 ).rgb;');
  };
  return m;
}
function matGranito() {
  const mapa = textura(TEX, 57, (n, u, v) => {
    const q = fbm(n, u * PER * 4, v * PER * 4, 4, PER * 4), g = n(u * 256, v * 256, 256), g2 = n(u * 97 + 3, v * 97, 256);
    const negro = g > .38 ? .45 : 1, blanco = g2 > .42 ? 1.25 : 1;
    const k = (.92 + q * .12) * negro * blanco;
    return [142 * k, 117 * k, 109 * k];
  });
  mapa.repeat.set(2, 2);
  return new THREE.MeshStandardMaterial({ map: mapa, roughness: .55 });
}
function matEsfinge() {   // estratos de la Formación Mokattam: bandas duras y blandas, erosionadas
  const mapa = textura(TEX, 59, (n, u, v) => {
    const q = fbm(n, u * PER, v * PER, 7, PER);
    const y = (1 - v) * 24 + q * .9;   // 24 m por repetición
    const banda = Math.sin(y * 1.3) * .5 + Math.sin(y * 3.1 + 1) * .25;
    const dura = banda > .35;
    const er = clamp(fbm(n, u * 32 + 5, v * 4, 4, 32) * 2 + .2);
    const k = (dura ? 1.02 : .95) * (1 - q * .1) * (1 - er * .08);
    return dura ? [216 * k, 196 * k, 154 * k] : [209 * k, 189 * k, 149 * k];
  });
  return new THREE.MeshStandardMaterial({ map: mapa, roughness: .95 });
}
// banda de revestimiento (tronco de pirámide) entre las alturas y0 e y1; UV en metros sobre cada cara
function bandaPiramide(B, H, y0, y1, M = 16) {
  const s = y => B / 2 * (1 - y / H), incl = Math.hypot(H, B / 2) / H;   // largo inclinado por metro de altura
  const pos = [], uv = [], idx = [];
  for (let c = 0; c < 4; c++) {
    const a = c * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
    const P = (t, y) => { const h = s(y); const x = h, z = t * h; return [x * ca - z * sa, y, x * sa + z * ca]; };
    const b = pos.length / 3;
    for (const [t, y] of [[-1, y0], [1, y0], [1, y1], [-1, y1]]) {
      pos.push(...P(t, y)); uv.push(t * s(y) / M, y * incl / M);
    }
    idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Una pirámide que se levanta hilada por hilada (núcleo escalonado) y luego se reviste de abajo arriba
function piramide(lista, padre, { B, H, capas, x = 0, z = 0, d0, d1, revest, bajo = null, bajoHasta = 0, nucleo }) {
  const g = new THREE.Group(); g.position.set(x, 0, z); padre.add(g);
  const h = H / capas, durC = (d1 - d0) * .62;
  for (let i = 0; i < capas - 1; i++) {
    const y1 = (i + 1) * h, mitad = B / 2 * (1 - y1 / H) - .6;
    const m = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(2 * mitad + 1.2, h, 2 * mitad + 1.2), 16), nucleo);
    m.position.y = i * h + h / 2; g.add(m);
    pieza(lista, m, d0 + durC * i / capas, .05);
  }
  const bandas = 6, dB = d0 + durC + .01;
  for (let j = 0; j < bandas; j++) {
    const y0 = H * j / bandas, y1 = H * (j + 1) / bandas * (j === bandas - 1 ? .965 : 1);
    const mat = bajo && y1 <= bajoHasta + 1e-6 ? bajo : revest;
    const m = new THREE.Mesh(bandaPiramide(B + .15, H, y0, y1), mat); g.add(m);
    pieza(lista, m, dB + (d1 - dB - .04) * j / bandas, .05, 'sube');
  }
  const top = new THREE.Mesh(new THREE.ConeGeometry(B / 2 * .035 * Math.SQRT2, H * .035, 4), revest);
  top.rotation.y = Math.PI / 4; top.position.y = H * .965 + H * .035 / 2; g.add(top);
  pieza(lista, top, d1 - .03, .04, 'baja');
  return g;
}
function esfinge(lista, padre, { x, z, d0, d1, esc = 1 }) {   // 73 m de largo, 20 m de alto, mirando al este; rostro erosionado, sin rasgos
  const mat = matEsfinge(), g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(esc); padre.add(g);   // esc: algo más grande que la real, para que se lea junto a las pirámides
  const partes = [];
  const elip = (sx, sy, sz, px, py, pz) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mat); m.scale.set(sx, sy, sz); m.position.set(px, py, pz); return m; };
  partes.push(new THREE.Mesh(new THREE.BoxGeometry(80, 1.2, 24), mat)); partes[0].position.set(-2, .6, 0);                      // lecho de roca
  // cuerpo de león echado: secciones transversales a lo largo del cuerpo (alto y ancho reales), unidas en una
  // superficie suave: anca redondeada, lomo largo, hombros y pecho más altos
  const interp = (pts, x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; const t = (x - x0) / (x1 - x0); return y0 + (y1 - y0) * (t * t * (3 - 2 * t)); } return pts[pts.length - 1][1]; };
  const ALTO = [[-32, .6], [-31, 5], [-28, 9.6], [-22, 11.4], [-10, 11.8], [4, 12.4], [9, 13.6], [13, 13], [16, 9.6], [17.6, 4], [18, .6]];
  const ANCHO = [[-32, 2.5], [-30, 7], [-24, 8.8], [-14, 7.8], [-2, 8], [8, 9.2], [14, 8.4], [17, 6], [18, 2.5]];
  const NX = 70, NA = 28, pos = [], idx = [];
  for (let i = 0; i <= NX; i++) {
    const x_ = -32 + 50 * i / NX, h = interp(ALTO, x_), w = interp(ANCHO, x_);
    for (let j = 0; j <= NA; j++) { const th = Math.PI * j / NA, c = Math.cos(th), sn = Math.sin(th);
      pos.push(x_, h * Math.pow(sn, .7), w * Math.sign(c) * Math.pow(Math.abs(c), .75)); }
  }
  for (let i = 0; i < NX; i++) for (let j = 0; j < NA; j++) { const a_ = i * (NA + 1) + j, b_ = a_ + NA + 1; idx.push(a_, b_, a_ + 1, a_ + 1, b_, b_ + 1); }
  const gc = new THREE.BufferGeometry(); gc.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gc.setIndex(idx);
  // UV planas (lado y altura) para los estratos
  const uvs = []; for (let k = 0; k < pos.length; k += 3) uvs.push((pos[k] + pos[k + 2]) / 24, pos[k + 1] / 24);
  gc.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); gc.computeVertexNormals();
  const cuerpo = new THREE.Mesh(gc, mat); cuerpo.material.side = THREE.DoubleSide; partes.push(cuerpo);
  for (const sz of [-8.6, 8.6]) partes.push(elip(8.5, 3, 1.8, -21, 3, sz));                     // patas traseras recogidas
  for (const sz of [-5.2, 5.2]) { const p = new THREE.Mesh(new THREE.CapsuleGeometry(2.8, 21, 8, 16), mat); p.rotation.z = Math.PI / 2; p.position.set(27, 2.9, sz); partes.push(p); }   // patas delanteras
  partes.push(elip(2.9, 3.4, 3, 18.4, 16.6, 0));                                                 // rostro, erosionado y sin rasgos
  partes.push(elip(3.4, 3.4, 3.7, 16.4, 18.2, 0));                                               // nemes: copa
  const caida = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 6.2, 7, 28), mat); caida.scale.set(.75, 1, 1); caida.position.set(16, 13.8, 0); partes.push(caida);   // nemes: paños sobre los hombros
  for (const sz of [-3.6, 3.6]) { const l = new THREE.Mesh(new THREE.BoxGeometry(2.4, 7.5, 1), mat); l.position.set(18.3, 13.2, sz); partes.push(l); }        // nemes: bandas que caen junto al rostro
  partes.forEach((m, i) => { g.add(m); pieza(lista, m, d0 + (d1 - d0 - .04) * i / partes.length, .06, i === 0 ? 'emerge' : 'sube'); });
  return g;
}
function guiza() {
  const grupo = new THREE.Group(), lista = [];
  const ESC = .06, C = .62;   // escala de los edificios (unidades por metro) y compresión de las distancias entre ellos
  const sitio = new THREE.Group(); sitio.scale.setScalar(ESC); grupo.add(sitio);
  const nucleo = matCalizaNucleo(), tura = matTura(), granito = matGranito();
  const P = (dx, dz) => [dx * C, dz * C];   // metros reales desde Keops (este, sur), comprimidos
  // Disposición real: diagonal suroeste–noreste. Keops al noreste, Kefrén al centro (sobre terreno unos 10 m más alto),
  // Micerinos al suroeste con sus tres pirámides de reinas al sur, en fila de este a oeste. La Esfinge al este de Kefrén,
  // al borde del valle, mirando al este, junto a la calzada de Kefrén y su templo del valle.
  const huellas = [], edificios = [], sobre = [];   // sobre: altura de la base respecto de Keops, en metros reales (null = suelo natural)
  const pir = (o, s_ = 0) => { edificios.push(piramide(lista, sitio, o)); huellas.push([o.x, o.z, o.B / 2 + 12, o.B / 2 + 12]); sobre.push(s_); };
  pir({ B: 230.3, H: 146.6, capas: 30, x: 0, z: 0, d0: .0, d1: .55, revest: tura, nucleo });                                    // Keops
  const [kx, kz] = P(-328, 344);
  pir({ B: 215.3, H: 143.5, capas: 29, x: kx, z: kz, d0: .12, d1: .68, revest: tura, nucleo }, 10);                             // Kefrén
  const [mx, mz] = P(-588, 744);
  pir({ B: 104.6, H: 65.5, capas: 16, x: mx, z: mz, d0: .3, d1: .8, revest: tura, bajo: granito, bajoHasta: 65.5 / 6, nucleo }, 4);   // Micerinos: hiladas inferiores de granito de Asuán
  [[62, 28.4], [0, 21.2], [-62, 21.2]].forEach(([dx, H], i) =>                                                                 // reinas G3-a, b, c al sur
    pir({ B: H > 25 ? 44.3 : 31.5, H, capas: 8, x: mx + dx, z: mz + 52 + 22 + 30, d0: .6 + i * .05, d1: .8 + i * .05, revest: tura, nucleo }, 4));
  // reinas de Keops G1-a, b, c: en fila de norte a sur frente a la mitad sur de la cara este (posición aproximada)
  // (G1-b: 29,97833 N 31,13611 E → 187 m al este y 93 m al sur del centro de Keops; G1-a 10 m al norte, G1-c al sur)
  [[187, 33, 49.5, 30.3], [187, 93, 50, 30.0], [182, 152, 46.3, 29.6]].forEach(([qx, qz, B, H], i) => {
    pir({ B, H, capas: 9, x: qx, z: qz, d0: .5 + i * .05, d1: .72 + i * .05, revest: tura, nucleo }, 0); });
  const [ex, ez] = P(328, 433); const ESF = 2.2;
  edificios.push(esfinge(lista, sitio, { x: ex, z: ez, d0: .72, d1: .96, esc: ESF })); huellas.push([ex, ez, 40 * ESF + 8, 14 * ESF + 6]); sobre.push(null);
  // templo del valle de Kefrén, al sur de la Esfinge: núcleo de caliza revestido de granito
  const tv = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(45, 13, 45), 16), matGranitoBloques()); tv.position.set(ex - 34, 6.5, ez + 14 * ESF + 40);
  const gtv = new THREE.Group(); gtv.add(tv); sitio.add(gtv); pieza(lista, tv, .7, .08);
  edificios.push(gtv); huellas.push([ex - 34, ez + 14 * ESF + 40, 30, 30]); sobre.push(null);
  const iTV = edificios.length - 1;
  // templos funerarios al pie de la cara este de Keops y de Kefrén (planta rectangular baja, medidas aproximadas)
  const templo = (x, z, a, b, h, d) => { const m = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(a, h, b), 16), nucleo); m.position.set(x, h / 2, z);
    const g_ = new THREE.Group(); g_.add(m); sitio.add(g_); pieza(lista, m, d, .08, 'emerge'); return g_; };
  edificios.push(templo(230.3 / 2 + 24, 0, 48, 40, 8, .7)); huellas.push([230.3 / 2 + 24, 0, 30, 26]); sobre.push(0);
  const iTK = edificios.length - 1;
  edificios.push(templo(kx + 215.3 / 2 + 28, kz, 56, 46, 9, .74)); huellas.push([kx + 215.3 / 2 + 28, kz, 34, 29]); sobre.push(10);
  const iTF = edificios.length - 1;
  // templo del valle de Keops (bajo el pueblo actual; solo se conocen restos): bloque bajo de caliza, aproximado
  const ang = THREE.MathUtils.degToRad(14), LK = 330, kvx = 230.3 / 2 + 52 + Math.cos(ang) * LK * C, kvz = -Math.sin(ang) * LK * C;
  edificios.push(templo(kvx, kvz, 40, 40, 9, .78)); huellas.push([kvx, kvz, 26, 26]); sobre.push(null);
  const iVK = edificios.length - 1;
  // calzadas: de cada templo funerario al templo del valle (la escena las inclina según los niveles)
  // terraplén: la calzada baja en línea recta; donde el suelo queda más bajo, sus muros llegan hasta el suelo (no flota)
  const caja = L => { const g_ = new THREE.BoxGeometry(L, 40, 9); g_.translate(0, -18.5, 0); return uvMetros(g_, 16); };
  const calzada = (d) => { const m = new THREE.Mesh(caja(1), nucleo); sitio.add(m);
    m.userData.rehacer = L => { m.geometry.dispose(); m.geometry = caja(L); };
    pieza(lista, m, d, .1, 'emerge'); return m; };
  const calzadas = [
    { malla: calzada(.8), de: iTF, a: iTV, p0: [kx + 215.3 / 2 + 56, kz], p1: [ex - 34 - 22, ez + 14 * ESF + 40] },     // Kefrén
    { malla: calzada(.76), de: iTK, a: iVK, p0: [230.3 / 2 + 52, 0], p1: [kvx - 20 * Math.cos(ang), kvz + 20 * Math.sin(ang)] } ];   // Keops
  return { grupo, lista, armar: k => animar(lista, k, 70), escala: ESC, edificios, sobre, calzadas,
    huellas: huellas.map(([x, z, a, b]) => [x * ESC, z * ESC, a * ESC, b * ESC]) };
}
function xz([x, z]) { return { x, z }; }

// ---------- Japón: pagoda de cinco pisos (gojū-no-tō) y torii, al pie del Fuji ----------
// Madera de ciprés (hinoki) envejecida, teja de barro gris (hongawara), aguja de bronce (sōrin) de nueve anillos;
// el torii de estilo myōjin, laqueado en bermellón con el travesaño superior negro.
function matMadera() {   // madera oscura con veta vertical y tablas
  const mapa = textura(TEX, 71, (n, u, v) => {
    const tabla = Math.floor(u * 24), h = Math.sin(tabla * 12.9898) * 43758.5453, th = h - Math.floor(h);
    const veta = fbm(n, u * 64, v * 4, 5, 64) * .5 + n(u * 256, v * 8, 256) * .25;
    const junta = Math.abs((u * 24) % 1 - .5) > .47 ? .55 : 1;
    const k = (.8 + th * .25 + veta * .3) * junta;
    return [96 * k, 64 * k, 42 * k];
  });
  return new THREE.MeshStandardMaterial({ map: mapa, roughness: .82 });
}
function matMuroPagoda() {   // tres vanos por lado: yeso blanco entre postes y vigas bermellón; el vano central, puerta de tablas
  const mapa = textura(1024, 79, (n, u, v) => {
    const ver = [178, 56, 34], yeso = [214, 208, 194], puerta = [140, 44, 28];
    const vy = 1 - v, poste = Math.min(Math.abs(u % (1 / 3)), Math.abs(1 / 3 - u % (1 / 3))) < .025;
    const viga = vy < .07 || vy > .9 || Math.abs(vy - .5) < .02;
    let c = poste || viga ? ver : (u > 1 / 3 && u < 2 / 3 && vy < .82 ? puerta : yeso);
    if (c === puerta && (Math.abs((u * 3 - 1) - .5) < .02 || ((vy * 14) % 1) < .08)) c = [120, 38, 24];   // tablas
    const k = .94 + fbm(n, u * 16, v * 16, 4, 16) * .1;
    return [c[0] * k, c[1] * k, c[2] * k];
  });
  return new THREE.MeshStandardMaterial({ map: mapa, roughness: .7 });
}
function matMensulas() {   // ménsulas (kumimono): bloques bermellón con sombras entre ellos y cantos blancos
  const mapa = textura(1024, 81, (n, u, v) => {
    const x = (u * 18) % 1, y = 1 - v, hueco = x > .7 && y < .75, canto = y > .86 || (y > .4 && y < .46);
    const c = hueco ? [34, 14, 10] : canto ? [120, 44, 28] : [168, 54, 32];
    const k = .92 + fbm(n, u * 8, v * 8, 4, 8) * .12; return [c[0] * k, c[1] * k, c[2] * k];
  });
  return new THREE.MeshStandardMaterial({ map: mapa, roughness: .7 });
}
function matCabios() {     // bajo el alero: cabios (taruki) bermellón con las puntas blancas
  const mapa = textura(1024, 83, (n, u, v) => {
    const x = (u * 60) % 1, cabio = x < .55, punta = v > .93;
    const c = punta && cabio ? [168, 150, 120] : cabio ? [92, 40, 26] : [36, 18, 12];
    return c;
  });
  return new THREE.MeshStandardMaterial({ map: mapa, roughness: .75, side: THREE.DoubleSide });
}
function matTeja() {      // teja curva: canales en el sentido de la caída y juntas de hiladas
  const mapa = textura(TEX, 73, (n, u, v) => {
    const canal = Math.pow(Math.abs(Math.sin(u * Math.PI * 40)), .5), hil = (v * 30) % 1 < .06 ? .7 : 1;
    const k = (.62 + canal * .3) * hil * (.92 + fbm(n, u * 8, v * 8, 4, 8) * .2);
    return [54 * k, 56 * k, 62 * k];
  });
  return new THREE.MeshStandardMaterial({ map: mapa, roughness: .55, side: THREE.DoubleSide });
}
const matBermellon = () => new THREE.MeshStandardMaterial({ map: textura(1024, 75, (n, u, v) => {
  const k = .9 + fbm(n, u * 8, v * 8, 5, 8) * .12 - clamp(fbm(n, u * 32, v * 2, 3, 32) * 2 - .6) * .1;
  return [214 * k, 66 * k, 38 * k]; }), roughness: .45 });
const matNegroLaca = () => new THREE.MeshStandardMaterial({ color: 0x1b1714, roughness: .4 });
const matBronce = () => new THREE.MeshStandardMaterial({ color: 0x5b5a3e, roughness: .45, metalness: .65 });
const matPiedra = () => new THREE.MeshStandardMaterial({ map: bloques(77, { M: 8, alto: .45, largo: [.6, 1.2], base: [150, 146, 136], var_: .18, junta: .5 }), roughness: .9 });
// techo de alero profundo con las esquinas levantadas (sori): cuatro faldones curvos
function techoJapones(sIn, sOut, yTop, caida, levanta, segU = 24, segT = 10) {
  const pos = [], uv = [], idx = [];
  for (let c = 0; c < 4; c++) {
    const a = c * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), b0 = pos.length / 3;
    for (let j = 0; j <= segT; j++) for (let i = 0; i <= segU; i++) {
      const t = j / segT, u = i / segU * 2 - 1, s = sIn + (sOut - sIn) * t;
      const x = s, z = u * s;
      const y = yTop - caida * (1 - Math.pow(1 - t, 1.6)) + levanta * Math.pow(Math.abs(u), 6) * Math.pow(t, 1.5);
      pos.push(x * ca - z * sa, y, x * sa + z * ca); uv.push(u * s / 6, t * (sOut - sIn) / 6);
    }
    for (let j = 0; j < segT; j++) for (let i = 0; i < segU; i++) {
      const p0 = b0 + j * (segU + 1) + i; idx.push(p0, p0 + segU + 1, p0 + 1, p0 + 1, p0 + segU + 1, p0 + segU + 2);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function pagoda(lista, padre, { x = 0, z = 0, d0 = 0, d1 = .7 }) {   // unos 33 m con la aguja; planta de 6,4 m
  // Mandan los aleros: muy anchos y oscuros; cada piso más angosto; los muros apenas asoman; aguja de bronce alta.
  const g = new THREE.Group(); g.position.set(x, 0, z); padre.add(g);
  const muro = matMuroPagoda(), mens = matMensulas(), cabios = matCabios(), teja = matTeja(), piedra = matPiedra();
  const bronce = new THREE.MeshStandardMaterial({ color: 0x8c7a45, roughness: .35, metalness: .75 });
  const ver = new THREE.MeshStandardMaterial({ color: 0xa8361f, roughness: .6 });
  const piezas = [];
  const zocalo = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(12, 1.2, 12), 8), piedra); zocalo.position.y = .6; piezas.push([zocalo, 'emerge']);
  let y = 1.2; const pisos = 5;
  for (let i = 0; i < pisos; i++) {
    const w = 6.4 - i * .75, h = i === 0 ? 2.6 : 1.7;
    const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), muro); cuerpo.position.y = y + h / 2; piezas.push([cuerpo, 'sube']);
    if (i > 0) for (let k = 0; k < 4; k++) {   // baranda del balcón
      const b = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, .1, .1), ver), a = k * Math.PI / 2;
      b.position.set(Math.sin(a) * (w / 2 + .7), y + .7, Math.cos(a) * (w / 2 + .7)); b.rotation.y = a; piezas.push([b, 'sube']); }
    const banda = new THREE.Mesh(new THREE.BoxGeometry(w + 1.6, .8, w + 1.6), mens); banda.position.y = y + h + .4; piezas.push([banda, 'sube']);
    const vuelo = 4.3 - i * .22, yt = y + h + .8;
    const alero = new THREE.Mesh(techoJapones(w / 2 + .8, w / 2 + vuelo - .05, yt + .35, 1.5, 1.2), cabios); piezas.push([alero, 'baja']);
    const techo = new THREE.Mesh(techoJapones(w / 2 + .5, w / 2 + vuelo, yt + 1.0, 1.75, 1.3), teja); piezas.push([techo, 'baja']);
    y = yt + 1.0;
  }
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, .9, 1.4), bronce); base.position.y = y + .3; piezas.push([base, 'baja']);
  const asta = new THREE.Mesh(new THREE.CylinderGeometry(.2, .3, 10, 12), bronce); asta.position.y = y + 5.4; piezas.push([asta, 'sube']);
  for (let r = 0; r < 9; r++) { const anillo = new THREE.Mesh(new THREE.TorusGeometry(.82 - r * .03, .15, 8, 24), bronce); anillo.rotation.x = Math.PI / 2; anillo.position.y = y + 1.8 + r * .7; piezas.push([anillo, 'baja']); }
  const llama = new THREE.Mesh(new THREE.SphereGeometry(.5, 16, 12), bronce); llama.scale.y = 1.6; llama.position.y = y + 10.6; piezas.push([llama, 'baja']);
  piezas.forEach(([m, modo], i) => { m.castShadow = m.receiveShadow = true; g.add(m); pieza(lista, m, d0 + (d1 - d0 - .05) * i / piezas.length, .05, modo); });
  return g;
}
function patio(padre, radio = 34) {   // explanada de tierra apisonada y grava suelta; el borde se deshace en el musgo
  const n = 1024, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d');
  const img = g.createImageData(n, n), r2 = ruido2D(91), r3 = ruido2D(37);
  for (let yy = 0; yy < n; yy++) for (let xx = 0; xx < n; xx++) {
    const u = xx / n * 2 - 1, v = yy / n * 2 - 1, r = Math.hypot(u, v);
    const q = r2(xx / 7, yy / 7) * .5 + .5, q2 = r2(xx / 40 + 7, yy / 40) * .5 + .5, q3 = r3(xx / 110, yy / 110) * .5 + .5;
    const rr = r + (q3 - .5) * .38 + (q2 - .5) * .12;                     // borde irregular, nunca un círculo
    const grava = (1 - suave(.25, .62, rr)) * (.55 + .45 * q2);          // grava suelta en el centro, a manchas
    const piedra = q > .78 ? .82 : 1;                                     // guijarros
    const gc = [128 * piedra, 121 * piedra, 106 * piedra], tierra = [96 + 14 * q2, 86 + 12 * q2, 66 + 8 * q2], musgo = [64 + 22 * q2, 74 + 20 * q2, 48 + 12 * q2];
    const tm = suave(.45, .95, rr);
    const k = .9 + q * .16, i4 = 4 * (yy * n + xx);
    for (let ch = 0; ch < 3; ch++) img.data[i4 + ch] = ((gc[ch] * grava + tierra[ch] * (1 - grava)) * (1 - tm) + musgo[ch] * tm) * k;
    img.data[i4 + 3] = 255 * (1 - suave(.55, 1.05, rr)) * .92;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO;
  const m = new THREE.Mesh(new THREE.CircleGeometry(radio, 64), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  m.rotation.x = -Math.PI / 2; m.position.y = .01; m.receiveShadow = true; m.renderOrder = 2; padre.add(m);   // casi al ras: sin escalón que la oclusión marque como anillo
  return m;
}
function torii(lista, padre, { x = 0, z = 0, rot = 0, d0 = .5, d1 = .8, alto = 12 }) {   // estilo myōjin
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; padre.add(g);
  const ver = matBermellon(), negro = matNegroLaca();
  const luz = alto * .82, r = alto * .045, piezas = [];
  for (const sx of [-1, 1]) {
    const pilar = new THREE.Mesh(new THREE.CylinderGeometry(r * .92, r, alto, 24), ver);
    pilar.position.set(sx * luz / 2, alto / 2, 0); pilar.rotation.z = sx * .025; piezas.push([pilar, 'sube']);
    const pie = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.15, r * 1.2, alto * .08, 24), negro); pie.position.set(sx * luz / 2, alto * .04, 0); piezas.push([pie, 'sube']);
  }
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(luz * 1.25, alto * .07, r * 1.1), ver); nuki.position.y = alto * .72; piezas.push([nuki, 'baja']);
  const gaku = new THREE.Mesh(new THREE.BoxGeometry(alto * .06, alto * .12, r * .9), ver); gaku.position.y = alto * .82; piezas.push([gaku, 'baja']);
  const shimaki = new THREE.Mesh(new THREE.BoxGeometry(luz * 1.42, alto * .06, r * 1.5), ver); shimaki.position.y = alto * .9; piezas.push([shimaki, 'baja']);
  // kasagi: travesaño superior negro con los extremos curvados hacia arriba
  const L = luz * 1.6, seg = 40, pts = [];
  for (let i = 0; i <= seg; i++) { const u = i / seg * 2 - 1; pts.push(new THREE.Vector3(u * L / 2, alto * .965 + Math.pow(Math.abs(u), 3) * alto * .06, 0)); }
  const kasagi = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, alto * .04, 8), negro); kasagi.scale.z = 1.6; piezas.push([kasagi, 'baja']);
  piezas.forEach(([m, modo], i) => { g.add(m); pieza(lista, m, d0 + (d1 - d0 - .05) * i / piezas.length, .07, modo); });
  return g;
}
function cedros(lista, padre, lugares, d0) {   // cedros japoneses (sugi): tronco recto rojizo y follaje en capas irregulares
  const corteza = new THREE.MeshStandardMaterial({ color: 0x5a3a2a, roughness: .95 });
  const hoja = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95, vertexColors: true });
  const gs = [];
  lugares.forEach(([x, z, h], i) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); padre.add(g); gs.push(g);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(h * .012, h * .03, h * .96, 8), corteza); t.position.y = h * .48; g.add(t);
    const capas = []; let s_ = i * 977 + 13; const az = () => (s_ = (s_ * 16807) % 2147483647) / 2147483647;
    const N = 15;
    for (let k = 0; k < N; k++) {
      const tt = k / (N - 1), yk = h * (.32 + .66 * tt), r = h * (.15 * Math.pow(1 - tt, .85) + .025);
      let ge = new THREE.IcosahedronGeometry(1, 3); ge.deleteAttribute('uv'); ge.deleteAttribute('normal'); ge = mergeVertices(ge);
      const p = ge.attributes.position, f1 = az() * 6, f2 = az() * 6, f3 = az() * 6;
      for (let q = 0; q < p.count; q++) {   // abultado suave (sin picos por vértice): copa de follaje redondeada
        const X = p.getX(q), Y = p.getY(q), Z = p.getZ(q);
        const f = .9 + .1 * Math.sin(2.3 * X + f1) * Math.sin(2.1 * Z + f2) + .07 * Math.sin(3.7 * Y + 2.9 * X + f3);
        p.setXYZ(q, X * f, Y * f, Z * f); }
      ge.scale(r, r * .8, r); ge.translate((az() - .5) * r * .25, yk, (az() - .5) * r * .25);
      const col = new Float32Array(p.count * 3), c = new THREE.Color().setRGB(.11 + az() * .03, .17 + az() * .04, .12 + az() * .03, THREE.SRGBColorSpace);
      for (let q = 0; q < p.count; q++) { const d = .85 + .3 * (p.getY(q) - yk + r * .5) / r; col[q * 3] = c.r * d; col[q * 3 + 1] = c.g * d; col[q * 3 + 2] = c.b * d; }
      ge.setAttribute('color', new THREE.BufferAttribute(col, 3)); capas.push(ge);
    }
    const copa = new THREE.Mesh(mergeGeometries(capas), hoja); copa.geometry.computeVertexNormals();
    g.add(copa); t.castShadow = copa.castShadow = true;
    pieza(lista, t, d0 + i * .005, .06, 'emerge'); pieza(lista, copa, d0 + .015 + i * .005, .06, 'emerge');
  });
  return gs;
}
function fuji() {
  const grupo = new THREE.Group(), lista = [];
  const ESC = .045;   // la pagoda queda pequeña a los pies del Fuji
  const sitio = new THREE.Group(); sitio.scale.setScalar(ESC); grupo.add(sitio);
  const edificios = [], huellas = [], sobre = [];
  const gp = new THREE.Group(); sitio.add(gp); patio(gp);
  edificios.push(gp); huellas.push([0, 0, 40, 40]); sobre.push(0);
  pagoda(lista, gp, { x: 0, z: 0, d0: .12, d1: 1 });
  edificios.push(torii(lista, sitio, { x: 24, z: 5, rot: -1.05, alto: 15, d0: 0, d1: .18 })); huellas.push([24, 5, 10, 10]); sobre.push(0);   // a un lado del camino, de frente a la cámara
  const lug = []; let s_ = 9;
  for (let i = 0; i < 16; i++) { const a = .15 + i * .2 + Math.sin(i * 7) * .08, rr = 24 + (i % 4) * 6; s_ = (s_ * 16807) % 2147483647;   // detrás y a los lados (el sur)
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr, rx = x - 24, rz = z - 5, along = rx * -.5 + rz * .87, lat = Math.abs(rx * .87 + rz * .5);
    if (along > -4 && lat < 11) continue;   // el vano del torii queda despejado (detrás de él, visto desde la cámara del armado)
    lug.push([x, z, 10 + (s_ % 6)]); }   // más bajos que la pagoda
  cedros(lista, sitio, lug, 0).forEach((g, i) => { edificios.push(g); huellas.push([lug[i][0], lug[i][1], 3, 3]); sobre.push('libre'); });   // los árboles siguen el suelo
  return { grupo, lista, armar: k => animar(lista, k, 14), escala: ESC, edificios, sobre,
    huellas: huellas.map(([x, z, a, b]) => [x * ESC, z * ESC, a * ESC, b * ESC]) };
}

// ---------- Escandinavia: Kaupanger, Sognefjord (siglos IX–X) ----------
// Casa larga de muros curvos de tablas verticales y techo de tejuelas de madera; drakkar de roble a la manera del
// barco de Gokstad (23 m, tracas solapadas, roda y codaste altos, vela de lana, escudos amarillos y negros); muelle.
function hashN(i) { const h = Math.sin(i * 127.1 + 311.7) * 43758.5453; return h - Math.floor(h); }
function matTablaSola() {   // una tabla de pino embreada: veta a lo largo, nudos, bordes más oscuros
  const mapa = textura(512, 111, (n, u, v) => {
    const veta = fbm(n, u * 3, v * 40, 4, 3) * .35 + Math.sin(v * 90 + fbm(n, u * 6, v * 4, 3, 6) * 8) * .04;
    const borde = Math.min(u, 1 - u) < .06 ? .55 : 1;
    const nudo = Math.hypot((u - .5) * 3, (v - .37) * 18) < .5 ? .6 : 1;
    const k = (.72 + veta) * borde * nudo;
    return [74 * k, 54 * k, 38 * k];
  });
  return new THREE.MeshStandardMaterial({ map: mapa, bumpMap: mapa, bumpScale: 1.5, roughness: .82, vertexColors: true });
}
function matTejuelas() { // tejuelas de madera gris parda en hileras solapadas (unos 50 cm), puntas redondeadas y sombra bajo cada hilera
  const mapa = textura(1024, 103, (n, u, v) => {
    const F = 12, C = 18, fila = Math.floor(v * F), x = u * C + (fila % 2) * .5, fx = x % 1, fy = (v * F) % 1;
    const punta = fy < .16 * Math.sqrt(Math.max(0, 1 - Math.pow(fx * 2 - 1, 2))) + .015;
    const sombra = fy < .2 ? .55 + fy * 2.2 : 1;                       // la hilera de arriba sombrea a la de abajo
    const borde = fx < .04 || fx > .96 ? .5 : 1;
    const th = hashN(Math.floor(x) * 13 + fila * 71);
    const k = (punta ? .45 : 1) * sombra * borde * (.72 + th * .4) * (.9 + fbm(n, u * 64, v * 12, 4, 64) * .25);
    const musgo = fbm(n, u * 6, v * 6, 3, 6) > .62 ? 1 : 0;           // manchas de liquen
    return [86 * k + musgo * 6, 80 * k + musgo * 10, 72 * k];
  });
  return new THREE.MeshStandardMaterial({ map: mapa, bumpMap: mapa, bumpScale: 3, roughness: .9, side: THREE.DoubleSide });
}
function matCasco() {    // roble embreado, oscuro y gastado; remaches de hierro a lo largo del borde inferior de cada traca
  const mapa = textura(1024, 105, (n, u, v) => {
    const veta = fbm(n, u * 60, v * 3, 4, 60) * .3 + Math.sin(u * 900 + fbm(n, u * 20, v * 2, 3, 20) * 10) * .03;
    const solape = v < .14 ? .25 + v * 5.3 : 1;                        // sombra marcada del solape de la traca de arriba
    const remache = v > .12 && v < .2 && ((u * 19) % 1) < .09 ? .5 : 1;
    const k = (.72 + veta) * solape * remache;
    return [64 * k, 46 * k, 32 * k];
  }, 1);
  return new THREE.MeshStandardMaterial({ map: mapa, bumpMap: mapa, bumpScale: 2, roughness: .62, side: THREE.DoubleSide });
}
function matVela() {     // lana teñida rojo pardo, en paños verticales cosidos, con refuerzos y algo de suciedad
  const mapa = textura(1024, 107, (n, u, v) => {
    const pano = Math.floor(u * 12), costura = ((u * 12) % 1) < .025 ? .78 : 1, refuerzo = Math.abs(v - .5) < .006 ? .85 : 1;
    const k = (.86 + hashN(pano) * .1 + fbm(n, u * 24, v * 24, 4, 24) * .14) * costura * refuerzo * (1 - .15 * v * v);
    return [142 * k, 56 * k, 38 * k];
  });
  return new THREE.MeshStandardMaterial({ map: mapa, roughness: .95, side: THREE.DoubleSide });
}
function cuerda(a, b, r = .035, mat) {   // cabo o vara entre dos puntos
  const d = new THREE.Vector3().subVectors(b, a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 6), mat);
  m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m;
}
function texHumo() {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), img = g.createImageData(n, n), r2 = ruido2D(5);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n * 2 - 1, v = y / n * 2 - 1, r = Math.hypot(u, v), q = r2(x / 22, y / 22) * .5 + .5, i = 4 * (y * n + x);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = 255 * Math.max(0, 1 - r) ** 1.6 * (.55 + .45 * q);
  }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function casaLarga(lista, padre, { x = 0, z = 0, rot = 0, L = 36, Wc = 8.6, We = 5.4, d0 = 0, d1 = 1 }) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; padre.add(g);
  const tabla = matTablaSola(), tejuelas = matTejuelas(), piedra = matPiedra(); piedra.color.set(0x77706a);
  const oscura = new THREE.MeshStandardMaterial({ color: 0x2b2018, roughness: .9 });
  const ancho = xx => We + (Wc - We) * (1 - Math.pow(Math.min(1, Math.abs(xx) / (L / 2)), 2));   // planta de barco
  const piezas = [];   // [malla, modo, orden 0..1, desde?]
  const zoc = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(L + .5, .4, Wc + .5), 2), piedra); zoc.position.y = .1; piezas.push([zoc, 'emerge', 0]);
  // muros: tablas verticales de verdad (cada una con su tono y un poco de juego), en tramos que se levantan uno a uno
  const T = 9, HM = 1.7;   // muros bajos
  const tramo = (cols, orden) => { const geos = [];
    cols.forEach(([px, pz, ang, h, k]) => { const b = new THREE.BoxGeometry(.3, h, .09); b.rotateY(ang); b.translate(px, .3 + h / 2, pz);
      const c = new Float32Array(b.attributes.position.count * 3).fill(.78 + k * .35); b.setAttribute('color', new THREE.BufferAttribute(c, 3)); geos.push(b); });
    const m = new THREE.Mesh(mergeGeometries(geos), tabla); piezas.push([m, 'sube', orden]); };
  let semilla = 1;
  for (let k = 0; k < T; k++) for (const lado of [-1, 1]) {
    const x0 = -L / 2 + L * k / T, x1 = -L / 2 + L * (k + 1) / T, cols = [];
    for (let xx = x0 + .15; xx < x1; xx += .29) {
      const zz = lado * ancho(xx) / 2, dz = (ancho(xx + .01) - ancho(xx - .01)) / .02 * lado / 2;
      cols.push([xx, zz, -Math.atan(dz), HM + (hashN(semilla) - .5) * .12, hashN(semilla++ + 7)]);
    }
    tramo(cols, .05 + .3 * (k + (lado > 0 ? .5 : 0)) / T);
  }
  for (const s_ of [-1, 1]) { const cols = [];   // hastiales
    for (let zz = -We / 2 + .15; zz < We / 2; zz += .29) cols.push([s_ * L / 2, zz, Math.PI / 2, HM, hashN(semilla++)]);
    tramo(cols, .36);
  }
  // contrafuertes inclinados contra los muros (como en las casas de Trelleborg)
  for (const lado of [-1, 1]) for (let xx = -L / 2 + 2; xx <= L / 2 - 2; xx += 3.2) {
    const w = ancho(xx) / 2, a = new THREE.Vector3(xx, 0, lado * (w + 1.5)), b = new THREE.Vector3(xx, HM + .1, lado * (w + .1));
    piezas.push([cuerda(a, b, .14, oscura), 'sube', .02 + .3 * (xx / L + .5)]);
  }
  // puerta en el muro largo, con marco y dintel
  const xp = L / 2 - 7, wp = ancho(xp) / 2;
  const rotP = -Math.atan((ancho(xp + .01) - ancho(xp - .01)) / .04);
  const puerta = new THREE.Mesh(new THREE.BoxGeometry(.5, 1.95, .12), new THREE.MeshStandardMaterial({ map: tabla.map, color: 0x6a5a4a, roughness: .9 }));
  puerta.position.set(xp - .3, .3 + .98, wp + .08); puerta.rotation.y = rotP;   // entreabierta: por el resto del vano sale la luz del fogón
  piezas.push([puerta, 'emerge', .4]);
  const vano = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.95), new THREE.MeshBasicMaterial({ color: 0xff9a48, transparent: true, opacity: 0, depthWrite: false }));
  vano.position.set(xp, .3 + .98, wp + .03); vano.rotation.y = rotP; vano.userData.sinAO = true; g.add(vano);
  for (const sx of [-.68, .68]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.22, 2.3, .22), oscura); p.position.set(xp + sx, .3 + 1.15, wp + .14); piezas.push([p, 'sube', .4]); }
  const dintel = new THREE.Mesh(new THREE.BoxGeometry(1.8, .25, .25), oscura); dintel.position.set(xp, .3 + 2.2, wp + .14); piezas.push([dintel, 'baja', .41]);
  // techo a cuatro aguas sobre la planta curva; la cumbrera se curva como un casco invertido
  const ALERO = .3 + HM, CUMBRE = 8.8, vuelo = .9, Lt = L / 2 + vuelo;   // techo alto y empinado (≈55°)
  const cumbre = xx => { const a = Math.abs(xx) / Lt, c = CUMBRE - 1.7 * a * a;
    return a < .8 ? c : c - (c - ALERO) * Math.pow((a - .8) / .2, 1.15); };
  for (let k = 0; k < T; k++) for (const lado of [-1, 1]) {
    const x0 = -Lt + 2 * Lt * k / T, x1 = -Lt + 2 * Lt * (k + 1) / T, seg = 8, sv = 8, pos = [], uv = [], idx = [];
    for (let i = 0; i <= seg; i++) for (let j = 0; j <= sv; j++) {
      const xx = x0 + (x1 - x0) * i / seg, t = j / sv, w = ancho(clamp(xx, -L / 2, L / 2)) / 2 + vuelo;
      const yy = ALERO + (cumbre(xx) - ALERO) * t, zz = lado * w * (1 - t);
      pos.push(xx, yy, zz); uv.push(xx / 6, Math.hypot(w, cumbre(xx) - ALERO) * (1 - t) / 6);
    }
    for (let i = 0; i < seg; i++) for (let j = 0; j < sv; j++) { const a = i * (sv + 1) + j, b = a + sv + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    piezas.push([new THREE.Mesh(geo, tejuelas), 'baja', .46 + .38 * (k + (lado > 0 ? .5 : 0)) / T]);
  }
  // tabla de cumbrera y la lumbrera por donde sale el humo del fogón
  const pts = []; for (let i = 0; i <= 30; i++) { const xx = -Lt * .8 + 1.6 * Lt * i / 30; pts.push(new THREE.Vector3(xx, cumbre(xx) + .08, 0)); }
  piezas.push([new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .2, 6), oscura), 'baja', .88]);
  const xl = 3, lumbrera = new THREE.Mesh(new THREE.BoxGeometry(1.1, .7, 1.1), oscura); lumbrera.position.set(xl, cumbre(xl) + .25, 0);
  piezas.push([lumbrera, 'baja', .9]);
  piezas.forEach(([m, modo, o]) => { m.castShadow = m.receiveShadow = true; g.add(m); pieza(lista, m, d0 + (d1 - d0 - .05) * o, .05, modo); });
  // humo: bocanadas que suben y se tuercen con el viento; aparece cuando la casa está terminada
  const mh = new THREE.SpriteMaterial({ map: texHumo(), color: 0xcfc8c0, transparent: true, depthWrite: false, opacity: 0 });
  const humo = [];
  for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(mh.clone()); s.userData.sinAO = true; g.add(s); humo.push(s); }
  const salida = new THREE.Vector3(xl, cumbre(xl) + .6, 0);
  // el fogón de noche: luz por la puerta entreabierta, reflejo sobre el suelo y el humo encendido sobre la lumbrera
  const luzFuego = new THREE.PointLight(0xff8a3a, 0, 9, 2); luzFuego.position.set(xp + .2, 1.2, wp + 2.2); g.add(luzFuego);
  const brasa = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHumo(), color: 0xff8a40, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending }));
  brasa.position.set(xl, cumbre(xl) + .9, 0); brasa.scale.setScalar(3.2); brasa.userData.sinAO = true; g.add(brasa);
  g.userData.hogar = (v, k) => { const on = v * clamp((k - d1) / .05 + .3);
    vano.material.opacity = on; luzFuego.intensity = on * 1.6; brasa.material.opacity = on * .5;
    humo.forEach((s, i) => s.material.color.setRGB(.55 + .45 * (1 - v), .5 + .3 * (1 - v), .5 + .3 * (1 - v))); };
  g.userData.humo = (t, k) => {
    const on = clamp((k - d1) / .05 + .2);
    humo.forEach((s, i) => {
      const f = (t * .22 + i / humo.length) % 1;
      s.position.set(salida.x + f * f * 9 + Math.sin(i * 2.1 + t) * .3, salida.y + f * 16, salida.z + f * 3);
      s.scale.setScalar(1.4 + f * 7); s.material.opacity = on * .42 * Math.min(1, f * 8) * (1 - f) ** 1.3;
      s.visible = on > 0;
    });
  };
  return g;
}

function drakkar(lista, padre, { x = 0, z = 0, rot = 0, d0 = 0, d1 = 1, braceo = .5 }) {   // a la manera del barco de Gokstad
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; padre.add(g);
  const vela = matVela(), madera = matTablaSola(), cabo = new THREE.MeshStandardMaterial({ color: 0x3a3128, roughness: .9 });
  madera.vertexColors = false;
  const LH = 11.6, B = 2.6, piezas = [];   // [malla, modo, orden, desde]
  const manga = xx => B * Math.pow(Math.max(0, 1 - Math.pow(xx / LH, 2)), .75);
  const borda = xx => 1.3 + 2.2 * Math.pow(Math.abs(xx) / LH, 3.2);
  const quilla = xx => -1.0 * (1 - Math.pow(xx / LH, 2)) + .1;
  const P = (xx, s, lado) => { const a = s * Math.PI / 2;
    return [xx, quilla(xx) + (borda(xx) - quilla(xx)) * (1 - Math.cos(a)), lado * manga(xx) * Math.pow(Math.sin(a), .6)]; };
  // quilla
  const kq = []; for (let i = 0; i <= 40; i++) { const xx = -LH + 2 * LH * i / 40; kq.push(new THREE.Vector3(xx, quilla(xx) - .08, 0)); }
  piezas.push([new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(kq), 80, .17, 6), madera), 'coloca', 0, [0, -3, 0]]);
  // roda y codaste: siguen la curva del casco y rematan en una voluta (sin cabeza de dragón)
  for (const sx of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 30; i++) { const t = i / 30, a = t * Math.PI * .9;
      pts.push(new THREE.Vector3(sx * (LH - .1 + Math.sin(a) * 1.4 - (t > .7 ? Math.pow((t - .7) / .3, 2) * 1.1 : 0)), quilla(sx * LH) - .08 + 5.4 * (1 - Math.cos(a)) * .5 + t * 1.6, 0)); }
    piezas.push([new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 50, .17, 8), madera), 'coloca', .05, [0, -4, 0]]);
  }
  // tracas solapadas: 10 por banda, cada una se coloca de la quilla hacia la borda
  const NT = 10, NX = 56, NS = 3, TH = .07;
  for (let k = 0; k < NT; k++) for (const lado of [-1, 1]) {
    const mat = matCasco(); mat.color.setScalar((.74 + hashN(k * 3 + lado) * .34) * (k < 2 ? .55 : 1));   // brea oscura bajo la flotación
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= NX; i++) for (let j = 0; j <= NS; j++) {
      const xx = -LH + 2 * LH * i / NX, sj = (k + j / NS * 1.12) / NT;   // cada traca monta un poco sobre la anterior
      const [px, py, pz] = P(xx, Math.min(sj, 1), lado), sal = TH * (1 - j / NS);
      pos.push(px, py - sal * .4, pz + lado * sal); uv.push((xx / LH + 1) * 3, 1 - j / NS);
    }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j, b = a + NS + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    piezas.push([new THREE.Mesh(geo, mat), 'coloca', .1 + .34 * (k + (lado > 0 ? .5 : 0)) / NT, [0, -1.2, lado * 2.2]]);
  }
  // cuadernas por dentro y la cubierta de tablas
  for (let i = 0; i < 15; i++) {
    const xx = -LH * .8 + LH * 1.6 * i / 14, pts = [];
    for (let j = 0; j <= 16; j++) { const s = -1 + 2 * j / 16, [px, py, pz] = P(xx, Math.abs(s) * .97, Math.sign(s) || 1); pts.push(new THREE.Vector3(px, py + .05, pz * .93)); }
    piezas.push([new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .08, 5), madera), 'emerge', .46 + i * .004]);
  }
  { // cubierta de tablas de roda a codaste, ajustada al casco por dentro: tapa la sentina y no deja ver el agua dentro del barco
    const pos = [], uv = [], idx = [], yd = .72, N = 60;   // por encima de la flotación (≈.5)
    const ancho = xx => { const q = quilla(xx), b = borda(xx); if (yd <= q) return 0; const r = Math.min(1, (yd - q) / (b - q)); return manga(xx) * Math.pow(Math.sin(Math.acos(1 - r)), .6); };
    for (let i = 0; i <= N; i++) { const xx = -LH + 2 * LH * i / N, w = ancho(xx) * .99; pos.push(xx, yd, -w, xx, yd, w); uv.push(xx / 3, 0, xx / 3, w / 1.5); }
    for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const cub = new THREE.MeshStandardMaterial({ map: matCasco().map, color: 0xb8a890, roughness: .8, side: THREE.DoubleSide });
    piezas.push([new THREE.Mesh(geo, cub), 'coloca', .45, [0, 3, 0]]); }
  // mástil: se iza desde tumbado
  const gm = new THREE.CylinderGeometry(.16, .22, 13, 12); gm.translate(0, 6.5, 0);
  const mastil = new THREE.Mesh(gm, madera); mastil.position.set(0, .3, 0); piezas.push([mastil, 'iza', .57]);
  // verga y vela braceadas; la vela baja desplegándose desde la verga, hinchada por el viento
  const ap = new THREE.Group(); ap.position.set(0, 0, 0); ap.rotation.y = braceo; g.add(ap);
  const verga = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, 11.4, 10), madera); verga.rotation.x = Math.PI / 2; verga.position.set(0, 12.3, 0);
  verga.userData.padre = ap; piezas.push([verga, 'baja', .63]);
  const AV = 10.6, HV = 7.6, gv = new THREE.PlaneGeometry(AV, HV, 24, 18); gv.translate(0, -HV / 2, 0);
  const pv = gv.attributes.position, bolsa = 2.7;
  for (let i = 0; i < pv.count; i++) { const u = pv.getX(i) / (AV / 2), v = -pv.getY(i) / HV;
    pv.setX(i, pv.getX(i) * (1 + .05 * Math.sin(Math.PI * v)));                            // las relingas se abomban hacia afuera
    pv.setY(i, pv.getY(i) + .55 * (1 - u * u) * Math.pow(v, 3));                          // el pujamen sube al centro, tirado por las escotas
    pv.setZ(i, bolsa * Math.pow(1 - u * u, .7) * Math.pow(Math.sin(Math.PI * (.05 + .85 * v)), .6) * (v < .02 ? v / .02 : 1)); }
  gv.computeVertexNormals(); gv.rotateY(Math.PI / 2);
  const vl = new THREE.Mesh(gv, vela); vl.position.set(.25, 12.2, 0); vl.userData.padre = ap; piezas.push([vl, 'despliega', .68]);
  // jarcia: obenques, estay, brazas y escotas
  const tope = new THREE.Vector3(0, 13, 0);
  for (const lado of [-1, 1]) for (const xx of [-1.2, -2.6, -4]) piezas.push([cuerda(tope, new THREE.Vector3(xx, borda(xx), lado * manga(xx)), .03, cabo), 'emerge', .62]);
  piezas.push([cuerda(tope, new THREE.Vector3(LH - .6, borda(LH - .6) + .3, 0), .03, cabo), 'emerge', .62]);
  piezas.push([cuerda(tope, new THREE.Vector3(-LH + .6, borda(-LH + .6) + .3, 0), .03, cabo), 'emerge', .62]);
  const enAp = (px, py, pz) => new THREE.Vector3(px, py, pz).applyAxisAngle(new THREE.Vector3(0, 1, 0), braceo);
  for (const lado of [-1, 1]) {
    piezas.push([cuerda(enAp(.25 + .3, 12.2 - HV, lado * AV / 2), new THREE.Vector3(-5.5, borda(-5.5) + .1, lado * manga(-5.5)), .03, cabo), 'emerge', .74]);
    piezas.push([cuerda(enAp(0, 12.3, lado * 5.6), new THREE.Vector3(-8, borda(-8) + .2, lado * manga(-8)), .025, cabo), 'emerge', .74]);
  }
  // escudos colgados en la borda, amarillos y negros, apenas solapados
  const amarillo = new THREE.MeshStandardMaterial({ color: 0xb98f2e, roughness: .7 }), negro = new THREE.MeshStandardMaterial({ color: 0x1c1a18, roughness: .7 });
  const hierro = new THREE.MeshStandardMaterial({ color: 0x4a4742, roughness: .45, metalness: .7 });
  const gd = new THREE.CylinderGeometry(.46, .46, .05, 24); gd.rotateX(Math.PI / 2);
  for (const lado of [-1, 1]) for (let i = 0; i < 22; i++) {
    const xx = -LH * .74 + LH * 1.48 * i / 21, e = new THREE.Group();
    e.add(new THREE.Mesh(gd, i % 2 ? negro : amarillo));
    const umbo = new THREE.Mesh(new THREE.SphereGeometry(.11, 10, 8), hierro); umbo.position.z = lado * .04; e.add(umbo);
    e.position.set(xx, borda(xx) - .22, lado * (manga(xx) + .08));
    piezas.push([e, 'coloca', .78 + .14 * i / 21, [0, .6, lado * 1.5]]);
  }
  // timón de espadilla a estribor, en la popa
  const timon = new THREE.Mesh(new THREE.BoxGeometry(.9, 4.2, .18), madera); timon.position.set(-LH + 2.6, .6, manga(-LH + 2.6) + .35); timon.rotation.z = -.35;
  piezas.push([timon, 'coloca', .94, [0, 0, 2]]);
  piezas.forEach(([m, modo, o, desde]) => { m.castShadow = true; m.receiveShadow = true; (m.userData.padre || g).add(m);
    pieza(lista, m, d0 + (d1 - d0 - .05) * o, .06, modo); if (desde) lista[lista.length - 1].desde = new THREE.Vector3(...desde); });
  return g;
}
function muelle(lista, padre, { x0, z0, x1, z1, d0 }) {   // muelle de tablas sobre pilotes
  const g = new THREE.Group(); padre.add(g); const mad = matTablaSola(); mad.vertexColors = false; mad.color.set(0x9a8a74);
  const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0);
  const tab = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(L, .25, 3), 1), mad); tab.position.set((x0 + x1) / 2, 1.1, (z0 + z1) / 2); tab.rotation.y = -a; g.add(tab);
  pieza(lista, tab, d0 + .05, .06, 'baja');
  for (let i = 0; i <= 8; i++) for (const s_ of [-1.3, 1.3]) {
    const t = i / 8, p = new THREE.Mesh(new THREE.CylinderGeometry(.16, .18, 4.4, 8), mad);
    p.position.set(x0 + (x1 - x0) * t - Math.sin(a) * s_, -1, z0 + (z1 - z0) * t + Math.cos(a) * s_); g.add(p); pieza(lista, p, d0 + t * .05, .05, 'sube');
  }
  return g;
}
function kaupanger() {
  const grupo = new THREE.Group(), lista = [];
  const ESC = .045;
  const sitio = new THREE.Group(); sitio.scale.setScalar(ESC); grupo.add(sitio);
  const edificios = [], huellas = [], sobre = [];
  // el fiordo queda al sur: la casa larga baja de norte a sur hacia la orilla; el drakkar, amarrado de costado al muelle
  const casa = casaLarga(lista, sitio, { x: 0, z: 4, rot: 0, d0: .6, d1: .97 });   // de este a oeste: de perfil desde el fiordo
  edificios.push(casa); huellas.push([0, 4, 21, 7]); sobre.push({ agua: .12, bajar: true });   // solo rebaja el suelo: sin plataforma que sobresalga al agua   // en la terraza costera, junto al muelle
  const patio = new THREE.Group(); sitio.add(patio); edificios.push(patio); huellas.push([6, 26, 16, 6]); sobre.push({ agua: .07, bajar: true });
  const gb = new THREE.Group(); sitio.add(gb); edificios.push(gb); huellas.push([12, 55, 1, 1]); sobre.push('agua');
  drakkar(lista, gb, { x: 12, z: 55, rot: 0, d0: 0, d1: .72, braceo: .3 });   // proa al este, estribor (con el timón) hacia el fiordo
  edificios.push(muelle(lista, sitio, { x0: 4, z0: 25, x1: 4, z1: 51, d0: .38 })); huellas.push([4, 36, 1, 1]); sobre.push('agua');
  return { grupo, lista, escala: ESC, edificios, sobre,
    armar: k => animar(lista, k, 14),
    cuadro: (t, k, ps) => { casa.userData.humo(t, k); casa.userData.hogar(ps.hogarAhora ?? 0, k); },
    huellas: huellas.map(([x, z, a, b]) => [x * ESC, z * ESC, a * ESC, b * ESC]) };
}

// ---------- Mesoamérica: Teotihuacan (ca. 200–250 d. C.) ----------
// Pirámide del Sol (≈222 × 225 m, 64 m, cinco cuerpos en talud, escalinata al oeste y plataforma adosada), Calzada de
// los Muertos (40 m de ancho, 15,5° al este del norte) con plataformas de talud-tablero, y Pirámide de la Luna (≈140 × 150 m,
// 43 m) con su edificio adosado y la Plaza de la Luna. Núcleo de tierra y piedra; fachadas de piedra volcánica (tezontle,
// basalto) con enlucido de cal pintado de rojo, en parte perdido.
function matTezontle(semilla = 61, { cal = -.02, rojo = .32, M = 16 } = {}) {   // piedra volcánica con enlucido de cal que se conserva a manchas
  const mapa = textura(TEX, semilla, (n, u, v) => {
    const F = 22, fila = Math.floor(v * F), x = u * 18 + hashN(fila) * 3, fx = x % 1, fy = (v * F) % 1;
    const j = Math.min(fx, 1 - fx) * 2.2, jy = Math.min(fy, 1 - fy) * 2;
    const junta = (j < .1 || jy < .14) ? .8 : 1, th = hashN(Math.floor(x) * 7 + fila * 13 + semilla);
    const piedra = th < .25 ? [84, 64, 56] : th < .8 ? [78, 74, 70] : [92, 80, 70];       // tezontle rojizo, basalto gris
    const q = fbm(n, u * 2, v * 2, 5, 2), q2 = fbm(n, u * 30, v * 30, 3, 30);
    const ss = (a0, b0, x0) => { const t = clamp((x0 - a0) / (b0 - a0)); return t * t * (3 - 2 * t); };
    const enlucido = ss(cal - .12, cal + .12, q + q2 * .25 - .12 * (1 - v));                // la cal se conserva a grandes manchas, de bordes gastados
    const pintura = ss(rojo - .1, rojo + .1, fbm(n, u * 2 + 7, v * 2, 4, 2)) * .8;
    const sucio = (.84 + q2 * .28) * (1 - .2 * Math.pow(1 - v, 3));                          // polvo y escurrimientos en la base
    const pz = piedra.map(z => z * junta * (.92 + th * .16) * (.85 + fbm(n, u * 9, v * 9, 3, 9) * .35) * 1.15);
    const cal_ = [156, 148, 132].map((z, i) => z + ([124, 86, 72][i] - z) * pintura * .7);   // pintura roja muy gastada
    const c = pz.map((z, i) => z + (cal_[i] - z) * enlucido);
    return c.map(z => z * sucio);
  });
  mapa.repeat.set(1, 1);
  return new THREE.MeshStandardMaterial({ map: mapa, bumpMap: mapa, bumpScale: 1.4, roughness: .94 });
}
function matPiedraSol(semilla = 81, tono = 1) {   // mampostería de tezontle y basalto: grano fino (las piedras miden ~0,4 m: a esta distancia son textura),
  // manchas grandes y suaves de tono, chorreados verticales y restos tenues de cal; sin bloques ni cuadrícula
  const mapa = textura(TEX, semilla, (n, u, v) => {
    const g1 = fbm(n, u * 64, v * 64, 3, 64), g2 = fbm(n, u * 220, v * 220, 2, 220);   // piedras y su sombra
    const m = fbm(n, u * 3, v * 3, 5, 3);                                                 // manchas grandes
    const chorro = fbm(n, u * 40, v * 2.5, 4, 40);                                        // escurrimientos verticales
    const rojo = clamp((fbm(n, u * 4 + 9, v * 4, 4, 4) - .55) * 3);                       // tezontle rojizo a manchas
    const cal = clamp((fbm(n, u * 5 + 3, v * 5 + 1, 5, 5) - .6) * 2.5) * .5;               // restos de enlucido
    const k = (.78 + g1 * .3 + g2 * .16 + (m - .5) * .22 - (chorro - .5) * .12) * tono;
    const base = [124, 114, 102].map((z, i) => z + ([140, 100, 84][i] - z) * rojo * .6);
    return base.map((z, i) => (z + ([176, 168, 152][i] - z) * cal) * k);
  });
  mapa.repeat.set(1, 1);
  return new THREE.MeshStandardMaterial({ map: mapa, bumpMap: mapa, bumpScale: 2.2, roughness: .96 });
}
function matEstucoPiso() {   // piso de la calzada y las plazas: cal apisonada, gastada, con juntas de losas
  const mapa = textura(TEX, 67, (n, u, v) => {
    const x = u * 10, y = v * 10, j = (x % 1 < .02 || y % 1 < .02) ? .82 : 1;
    const k = (.7 + fbm(n, u * 12, v * 12, 5, 12) * .32 + fbm(n, u * 2, v * 2, 3, 2) * .22) * j;   // cal gastada, con polvo y manchas
    const tierra = fbm(n, u * 3 + 5, v * 3, 4, 3) > .58 ? .82 : 1;                                   // tierra arrastrada sobre el piso
    return [172 * k * tierra, 160 * k * tierra, 136 * k];
  });
  return new THREE.MeshStandardMaterial({ map: mapa, bumpMap: mapa, bumpScale: .8, roughness: .97 });
}
function tronco(w, d, h, sw, sd = sw) {   // cuerpo en talud: base w×d, techo reducido sw/sd por lado
  const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) - Math.sign(p.getX(i)) * sw); p.setZ(i, p.getZ(i) - Math.sign(p.getZ(i)) * sd); }
  g.computeVertexNormals(); return g;
}
function escalinata(ancho, alto, largo, mat, alf = { h: .8, w: 1.6 }) {   // peldaños macizos apilados: el frente queda hacia -x, el respaldo en x = 0
  const n = Math.max(6, Math.round(alto / .9)), h = alto / n, geos = [];
  for (let i = 0; i < n; i++) { const len = largo * (n - i) / n, b = new THREE.BoxGeometry(len, h, ancho); b.translate(-len / 2, (i + .5) * h, 0); geos.push(b); }
  // alfardas (balaustradas) a los lados
  for (const s_ of [-1, 1]) { const a = new THREE.BoxGeometry(largo * 1.02, alf.h, alf.w), p = a.attributes.position;
    for (let k = 0; k < p.count; k++) { const xx = p.getX(k) - largo * 1.02 / 2; p.setX(k, xx); p.setY(k, p.getY(k) + alto * (1 + xx / largo) + alf.h / 2); }
    a.translate(0, 0, s_ * (ancho / 2 + alf.w / 2)); a.computeVertexNormals(); geos.push(a); }
  return new THREE.Mesh(uvMetros(mergeGeometries(geos.map(g => g.index ? g.toNonIndexed() : g)), 24), mat);
}
function ponerEscalera(e, lado, mitad, y) {   // mitad: distancia del centro al borde superior del cuerpo por ese lado
  if (lado === 'oeste') e.position.set(-mitad + .5, y, 0);
  else if (lado === 'este') { e.rotation.y = Math.PI; e.position.set(mitad - .5, y, 0); }
  else { e.rotation.y = Math.PI / 2; e.position.set(0, y, mitad - .5); }
}
function taludTablero(lista, padre, { x, z, w, d, cuerpos = 2, hT = 2.2, hTab = 3.2, mat, matTab = null, d0, d1, escalera = 'sur', rot = 0 }) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; padre.add(g);
  let y = 0, W = w, D = d; const piezas = [];
  for (let c = 0; c < cuerpos; c++) {
    const tal = new THREE.Mesh(uvMetros(tronco(W, D, hT, hT * .55), 30), mat); tal.position.y = y + hT / 2; piezas.push(tal);
    const Wt = W - hT * 1.1 + .6, Dt = D - hT * 1.1 + .6;
    const tab = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(Wt, hTab, Dt), 30), matTab || mat); tab.position.y = y + hT + hTab / 2; piezas.push(tab);   // tablero: panel vertical enmarcado
    const marco = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(Wt + .5, .5, Dt + .5), 6), mat); marco.position.y = y + hT + hTab - .25; piezas.push(marco);
    y += hT + hTab; W -= hT * 1.6 + 2; D -= hT * 1.6 + 2;
  }
  if (escalera) { const e = escalinata(Math.min(w, d) * .3, y, y * 1.15, mat); ponerEscalera(e, escalera, (escalera === 'sur' ? d : w) / 2 - y * .55, 0); piezas.push(e); }
  piezas.forEach((m, i) => { m.castShadow = m.receiveShadow = true; g.add(m); pieza(lista, m, d0 + (d1 - d0 - .03) * i / piezas.length, .04, 'coloca'); });
  return g;
}
function piramideEscalonada(lista, padre, { x = 0, z = 0, cuerpos, mat, cuerpoMat = null, frente = 'oeste', anchoEsc = 18, d0, d1 }) {
  // cuerpos: [ancho, fondo, alto, retranqueo por lado del talud, terraza] de abajo hacia arriba
  const g = new THREE.Group(); g.position.set(x, 0, z); padre.add(g); const piezas = [];
  let y = 0;
  cuerpos.forEach(([w, d, h, s, ter], i) => {
    const m = new THREE.Mesh(uvMetros(tronco(w, d, h, s), 110), cuerpoMat ? cuerpoMat[i % cuerpoMat.length] : mat); m.position.y = y + h / 2; piezas.push([m, i]);
    // escalinata de este cuerpo, por la cara del frente
    const esc = escalinata(anchoEsc, h, h * 1.15, mat); ponerEscalera(esc, frente, (frente === 'oeste' ? w : d) / 2 - s, y);
    piezas.push([esc, i + .5]);
    y += h;
  });
  const tope = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(cuerpos.at(-1)[0] - 2 * cuerpos.at(-1)[3] - 4, 1.2, cuerpos.at(-1)[1] - 2 * cuerpos.at(-1)[3] - 4), 8), mat);
  tope.position.y = y + .6; piezas.push([tope, cuerpos.length]);
  const N = cuerpos.length + 1;
  piezas.forEach(([m, o]) => { m.castShadow = m.receiveShadow = true; g.add(m); pieza(lista, m, d0 + (d1 - d0 - .05) * o / N, .06, 'coloca'); lista.at(-1).desde = new THREE.Vector3(0, -6, 0); });
  return g;
}
function teotihuacan() {
  const grupo = new THREE.Group(), lista = [];
  const ESC = .006;   // los edificios conservan sus proporciones y su disposición relativa reales
  const sitio = new THREE.Group(); sitio.scale.setScalar(ESC); sitio.rotation.y = -15.5 * Math.PI / 180; grupo.add(sitio);   // eje de la ciudad: 15,5° al este del norte
  const edificios = [], huellas = [], sobre = [];
  const ps0 = matPiedraSol(81), piedraSol = [0, 1, 2, 3, 4].map(i => { const m = ps0.clone(); m.color.setScalar(1 - i * .025); return m; });
  const piedras = piedraSol.map(m => { const c = m.clone(); c.color.multiplyScalar(.92); return c; }), piedra = piedras[0], piedra2 = piedras[1];
  const tablero = ps0.clone(); tablero.color.setRGB(1.05, 1.0, .96); const piso = matEstucoPiso();
  const EJE = -240, LUNA = -751;   // la calzada pasa 240 m al oeste del centro del Sol; la Luna, 751 m al norte por el eje
  const gp = new THREE.Group(); sitio.add(gp);
  // calzada en tramos que suben al norte, con muros transversales entre tramo y tramo (como la real)
  for (let v = LUNA + 90; v < 560; v += 100) {
    const t = new THREE.Group(); sitio.add(t); const m = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(40, 9, 101), 40), piso); m.position.set(EJE, -3.9, v + 50);
    m.receiveShadow = true; t.add(m); pieza(lista, m, .02 * (v - LUNA) / 1300, .05, 'emerge');
    const muro = new THREE.Mesh(uvMetros(tronco(44, 4, 9, .6), 8), piedras[2]); muro.position.set(EJE, -3.2, v + 100); muro.castShadow = muro.receiveShadow = true; t.add(muro);
    pieza(lista, muro, .03 + .02 * (v - LUNA) / 1300, .05, 'emerge');
    edificios.push(t); huellas.push([EJE, v + 50, 45, 50]); sobre.push('medio');   // la huella abarca hasta las plataformas: sin zanjas entre terrazas
  }
  // Pirámide del Sol: cinco cuerpos en talud, escalinata al poniente; su plaza, hundida entre plataformas bajas
  const baseIdx = edificios.length;
  const plazaSol = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(330, 8, 340), 40), piso); plazaSol.position.set(-30, -3.8, 0);
  // cinco cuerpos en talud (≈48°) con terrazas de 6–7 m entre uno y otro; 222 × 225 m de base y 64 m de alto
  const sol = piramideEscalonada(lista, sitio, { x: 0, z: 0, mat: piedraSol[0], cuerpoMat: piedraSol, frente: 'oeste', anchoEsc: 18, d0: .06, d1: .5,
    cuerpos: [[222, 225, 20, 18], [172, 175, 17, 14], [130, 133, 12, 10], [98, 101, 9, 7], [72, 75, 6, 5]] });
  sol.add(plazaSol); plazaSol.position.x = -30; plazaSol.receiveShadow = true; pieza(lista, plazaSol, 0, .06, 'emerge');
  for (const [px, pz, w, d] of [[-30, -175, 330, 26], [-30, 175, 330, 26], [140, 0, 26, 330]]) {
    const m = new THREE.Mesh(uvMetros(tronco(w, d, 6, 3), 110), piedraSol[2]); m.position.set(px, 3, pz); m.castShadow = m.receiveShadow = true; sol.add(m); pieza(lista, m, .5, .06, 'coloca'); }
  edificios.push(sol); huellas.push([-30, 0, 168, 172]); sobre.push(0);
  // plataforma adosada al pie de la escalinata (dos cuerpos; dimensiones aproximadas)
  edificios.push(taludTablero(lista, sitio, { x: -130, z: 0, w: 38, d: 72, cuerpos: 2, hT: 3, hTab: 3, mat: piedras[4], matTab: tablero, escalera: 'oeste', d0: .48, d1: .56 }));
  huellas.push([-130, 0, 22, 38]); sobre.push(0);
  // plataformas de talud-tablero en hileras casi continuas a ambos lados de la calzada, con escalinata hacia ella (disposición aproximada)
  let k = 0;
  for (const lado of [-1, 1]) {   // conjuntos de distinto tamaño, con vacíos entre grupos (disposición aproximada)
    let v = LUNA + 225;
    while (v < 520) {
      const largo = 34 + 30 * hashN(k * 3.1 + lado), hueco = hashN(k * 7.7 + lado) < .3 ? 40 : 8;
      const c = v + largo / 2;
      if (!(lado > 0 && c > -200 && c < 200)) {
        const ancho = 26 + 12 * hashN(k * 1.9);
        edificios.push(taludTablero(lista, sitio, { x: EJE + lado * (20 + 4 + ancho / 2), z: c, w: ancho, d: largo, cuerpos: largo > 50 ? 3 : 2, mat: piedras[k % 5], matTab: tablero,
          escalera: lado < 0 ? 'este' : 'oeste', d0: .56 + .14 * (k % 14) / 14, d1: .62 + .14 * (k % 14) / 14 }));
        huellas.push([EJE + lado * (24 + ancho / 2), c, ancho / 2 + 3, largo / 2 + 3]); sobre.push('medio');
      }
      v += largo + hueco; k++;
    }
  }
  // Plaza de la Luna (hundida), Pirámide de la Luna con su edificio adosado, doce plataformas alrededor y el altar central
  const tp = new THREE.Group(); sitio.add(tp); const plazaLuna = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(204, 8, 140), 40), piso);
  plazaLuna.position.set(EJE, -3.8, LUNA + 150); plazaLuna.receiveShadow = true; tp.add(plazaLuna); pieza(lista, plazaLuna, .03, .06, 'emerge');
  edificios.push(tp); huellas.push([EJE, LUNA + 150, 102, 70]); sobre.push('medio');
  const luna = piramideEscalonada(lista, sitio, { x: EJE, z: LUNA, mat: piedra2, cuerpoMat: piedras, frente: 'sur', anchoEsc: 16, d0: .72, d1: .9,
    cuerpos: [[140, 150, 14, 12], [112, 120, 12, 10], [88, 94, 9, 8], [68, 72, 8, 6]] });
  edificios.push(luna); huellas.push([EJE, LUNA, 76, 81]); sobre.push('medio');
  edificios.push(taludTablero(lista, sitio, { x: EJE, z: LUNA + 88, w: 64, d: 34, cuerpos: 4, hT: 2, hTab: 2.6, mat: piedra, matTab: tablero, escalera: 'sur', d0: .88, d1: .95 }));
  huellas.push([EJE, LUNA + 88, 34, 19]); sobre.push('medio');
  const plaza12 = [[-92, 100], [-92, 135], [-92, 170], [-92, 205], [92, 100], [92, 135], [92, 170], [92, 205], [-55, 225], [-18, 225], [18, 225], [55, 225]];
  plaza12.forEach(([px, pz], i) => {
    const lado = px < -60 ? 'este' : px > 60 ? 'oeste' : 'norte';
    edificios.push(taludTablero(lista, sitio, { x: EJE + px, z: LUNA + pz, w: 26, d: 26, cuerpos: 2, mat: piedras[i % 5], matTab: tablero, escalera: lado === 'norte' ? null : lado, d0: .9 + i * .004, d1: .96 + i * .002 }));
    huellas.push([EJE + px, LUNA + pz, 15, 15]); sobre.push('medio');
  });
  edificios.push(taludTablero(lista, sitio, { x: EJE, z: LUNA + 160, w: 18, d: 18, cuerpos: 1, mat: piedras[3], matTab: tablero, escalera: null, d0: .96, d1: .98 }));   // altar central
  huellas.push([EJE, LUNA + 160, 10, 10]); sobre.push('medio');
  return { grupo, lista, armar: k_ => animar(lista, k_, 30), escala: ESC, edificios, sobre, baseIdx, rotHuellas: -15.5 * Math.PI / 180,
    huellas: huellas.map(([x, z, a, b]) => [x * ESC, z * ESC, a * ESC, b * ESC]) };
}


// ---------- China: Wudang, Palacio Zixiao (dinastía Ming, 1413) ----------
// Pabellón de estela de planta cuadrada y doble alero (tipología de los pabellones de estela imperial de Wudang):
// terraza de piedra con balaustrada, muros de cal roja, columnas lacadas, ménsulas (dougong) pintadas en verde azulado,
// teja vidriada verde con caballetes y remates; delante, un disco bi de jade sobre su pedestal (elemento simbólico añadido).
function matTejaVidriada() {   // teja curva vidriada verde: canales, juntas, brillo desigual y algo de suciedad en los canales bajos
  const mapa = textura(TEX, 131, (n, u, v) => {
    const canal = Math.pow(Math.abs(Math.sin(u * Math.PI * 22)), .45), hil = (v * 18) % 1 < .08 ? .6 : 1;
    const sucio = (.78 + fbm(n, u * 6, v * 6, 4, 6) * .3) * (.9 + hashN(Math.floor(u * 22) * 3 + Math.floor(v * 18)) * .2), oscuro = 1 - .22 * v;
    const k = (.55 + canal * .45) * hil * sucio * oscuro;
    return [60 * k, 118 * k, 92 * k];   // verde jade
  });
  return new THREE.MeshStandardMaterial({ map: mapa, bumpMap: mapa, bumpScale: .35, roughness: .5, metalness: .0, side: THREE.DoubleSide });
}
function matMuroRojo() {   // enlucido de cal pintado de rojo óxido, desteñido y con manchas de humedad abajo
  const mapa = textura(1024, 133, (n, u, v) => {
    const k = (.82 + fbm(n, u * 6, v * 6, 5, 6) * .2) * (1 - .25 * clamp(fbm(n, u * 20, v * 3, 3, 20) * 2 - .3) * (1 - v));
    const sal = clamp(fbm(n, u * 9 + 4, v * 9, 4, 9) - .45) * .9;   // eflorescencia y cal que asoma bajo la pintura
    return [118 * k + 60 * sal, 52 * k + 50 * sal, 44 * k + 44 * sal];
  });
  return new THREE.MeshStandardMaterial({ map: mapa, roughness: .9 });
}
function matDougong() {   // ménsulas pintadas: bloques verde azulados y azules con líneas claras, gastados
  const mapa = textura(1024, 135, (n, u, v) => {
    const b = Math.floor(u * 24), fx = (u * 24) % 1, fy = (v * 3) % 1;
    const azul = b % 2 ? [40, 66, 78] : [44, 80, 70], linea = (fx < .05 || fy < .06) ? 1.25 : 1, som = fy > .6 ? .5 : 1;   // pintura gastada, en sombra bajo el alero
    const k = (.85 + fbm(n, u * 30, v * 4, 3, 30) * .25) * som;
    return azul.map(c => Math.min(255, c * k * linea));
  });
  return new THREE.MeshStandardMaterial({ map: mapa, roughness: .7 });
}
function matMarmol() {   // piedra blanca (hanbaiyu) gastada, con líquenes
  const mapa = textura(1024, 137, (n, u, v) => {
    const k = .82 + fbm(n, u * 10, v * 10, 5, 10) * .2, liq = fbm(n, u * 5 + 3, v * 5, 4, 5) > .55 ? .82 : 1;
    return [204 * k * liq, 200 * k * liq, 188 * k];
  });
  return new THREE.MeshStandardMaterial({ map: mapa, roughness: .8 });
}
function matJade() {   // nefrita verde con vetas claras y oscuras
  const mapa = textura(1024, 139, (n, u, v) => {
    const veta = Math.sin(u * 30 + fbm(n, u * 4, v * 4, 5, 4) * 10) * .5 + .5;
    const k = .75 + veta * .3;
    return [70 * k + veta * 30, 132 * k + veta * 25, 98 * k + veta * 18];
  });
  return new THREE.MeshStandardMaterial({ map: mapa, roughness: .18, metalness: .0 });
}
// Techo chino de teja rígida: faldones con perfil cóncavo (juzhe: tendido abajo, empinado arriba), esquinas que se levantan
// (qiqiao), hileras de tejas canal (tongwa) en relieve, aristas (chuiji) y borde de alero con su espesor.
// Planta rectangular: semiejes A (x) y B (z) en el alero. 'gablete' (xieshan): los faldones laterales terminan a la distancia g
// del alero y arriba queda el hastial vertical (shanhua) integrado al techo; sin gablete es a cuatro aguas.
// 'anillo': solo hasta la distancia D del alero (alero inferior de un techo de doble alero).
function techoChino({ A, B, alto, yAlero, g = null, anillo = null, levanta = .9, paso = .9 }) {
  const P = d => yAlero + alto * Math.pow(Math.max(0, d) / B, 2.2);   // perfil cóncavo a lo largo del faldón (d: distancia al alero)
  const sube = (u, d) => levanta * Math.pow(Math.abs(u), 5) * Math.max(0, 1 - d / 2.2);   // las esquinas se levantan cerca del alero
  const lim = anillo ?? B;                     // hasta dónde sube cada faldón
  const caras = [], tejas = [];
  const pos = [], uv = [], idx = [];
  const NU = 28, NT = 14;
  // faldones largos (frente y fondo, normal ±z) y cortos (lados, normal ±x)
  for (const [eje, semi, otro] of [['z', B, A], ['x', A, B]]) {
    const dMax = eje === 'x' && g !== null ? Math.min(g, lim) : lim;
    for (const s of [-1, 1]) {
      const b0 = pos.length / 3;
      for (let j = 0; j <= NT; j++) for (let i = 0; i <= NU; i++) {
        const d = dMax * j / NT;
        // ancho del faldón a esta distancia: hasta la arista (d) o, en un xieshan, hasta el plano del hastial
        let w = otro - d; if (eje === 'z' && g !== null && d > g) w = otro - g; w = Math.max(w, .001);
        const u = i / NU * 2 - 1, t = u * w;
        const y = P(d) + sube(t / otro, d);
        const x = eje === 'z' ? t : s * (semi - d), z = eje === 'z' ? s * (semi - d) : t;
        pos.push(x, y, z); uv.push(t / 3, d / 3);
      }
      for (let j = 0; j < NT; j++) for (let i = 0; i < NU; i++) { const q = b0 + j * (NU + 1) + i;
        if (s > 0) idx.push(q, q + 1, q + NU + 1, q + 1, q + NU + 2, q + NU + 1); else idx.push(q, q + NU + 1, q + 1, q + 1, q + NU + 1, q + NU + 2); }
      // tejas canal: hileras que bajan por el faldón, siguiendo su curva
      for (let t = -otro + paso / 2; t < otro; t += paso) {
        const pts = [];
        for (let j = 0; j <= NT; j++) { const d = dMax * j / NT; let w = otro - d; if (eje === 'z' && g !== null && d > g) w = otro - g;
          if (Math.abs(t) > w - .15) { if (pts.length) break; else continue; }
          const y = P(d) + sube(t / otro, d) + .14;
          pts.push(new THREE.Vector3(eje === 'z' ? t : s * (semi - d), y, eje === 'z' ? s * (semi - d) : t)); }
        if (pts.length >= 3) tejas.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, .13, 5, false));
      }
    }
  }
  const sup = new THREE.BufferGeometry(); sup.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  sup.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sup.setIndex(idx); sup.computeVertexNormals();
  // aristas (chuiji) en las cuatro esquinas, del alero hacia arriba
  const aristas = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const pts = [], dMax = g !== null ? Math.min(g, lim) : lim;
    for (let j = 0; j <= NT; j++) { const d = dMax * j / NT; pts.push(new THREE.Vector3(sx * (A - d), P(d) + sube(1, d) + .25, sz * (B - d))); }
    aristas.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .2, 6, false)); }
  // espesor del alero: una banda vertical bajo el borde, con las puntas de las tejas
  const borde = [];
  for (const [eje, semi, otro] of [['z', B, A], ['x', A, B]]) for (const s of [-1, 1]) {
    const pts = []; for (let i = 0; i <= 40; i++) { const t = (i / 40 * 2 - 1) * otro; pts.push(new THREE.Vector3(eje === 'z' ? t : s * semi, P(0) + sube(t / otro, 0) - .2, eje === 'z' ? s * semi : t)); }
    borde.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .18, 4, false)); }
  const res = { superficie: sup, tejas: mergeGeometries(tejas), aristas: mergeGeometries(aristas), borde: mergeGeometries(borde), P };
  if (g !== null && !anillo) {   // hastial (shanhua): triángulo curvo vertical en el plano x = ±(A − g), integrado al faldón; tablas de borde (bofeng)
    const yg = P(g), ws = B - g, hast = [], bof = [];
    for (const s of [-1, 1]) {
      const sh = new THREE.Shape(); sh.moveTo(-ws, 0); for (let i = 0; i <= 24; i++) { const z = -ws + 2 * ws * i / 24; sh.lineTo(z, P(B - Math.abs(z)) - yg + .05); } sh.lineTo(ws, 0); sh.closePath();
      const gg = new THREE.ShapeGeometry(sh, 24); gg.rotateY(Math.PI / 2); gg.translate(s * (A - g), yg, 0); hast.push(gg);
      for (const sz of [-1, 1]) { const pts = []; for (let i = 0; i <= 16; i++) { const z = sz * ws * i / 16; pts.push(new THREE.Vector3(s * (A - g + .12), P(B - Math.abs(z)) + .12, z)); }
        bof.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .22, 4, false)); }
    }
    res.hastial = mergeGeometries(hast); res.bofeng = mergeGeometries(bof);
    // caballete principal y caballetes del hastial
    res.cumbrera = new THREE.BoxGeometry(2 * (A - g) + .6, .9, .7); res.cumbrera.translate(0, P(B) + .45, 0);
    res.yCumbre = P(B) + .9; res.largoCumbre = 2 * (A - g);
  }
  return res;
}
function bixiEstela(mat, matEstela) {   // estela imperial sobre una tortuga (bixi), sobre su zócalo; ≈ 7,5 m de alto
  const g = new THREE.Group(), partes = [];
  const zoc = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(6.2, .5, 3.4), 3), mat); zoc.position.y = .25; partes.push(zoc);
  const capa = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), mat); capa.scale.set(2.5, 1.25, 1.45); capa.position.set(-.2, .5, 0); partes.push(capa);   // caparazón
  const cab = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat); cab.scale.set(.85, .6, .55); cab.position.set(2.75, 1.15, 0); partes.push(cab);   // cabeza alzada, sin rasgos
  const cue = new THREE.Mesh(new THREE.CylinderGeometry(.42, .5, .9, 16), mat); cue.rotation.z = -1.1; cue.position.set(2.15, .95, 0); partes.push(cue);
  for (const [px, pz] of [[1.3, 1.25], [1.3, -1.25], [-1.6, 1.2], [-1.6, -1.2]]) { const p = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), mat); p.scale.set(.6, .35, .45); p.position.set(px, .62, pz); partes.push(p); }
  const base = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(1.9, .35, 1.1), 2), matEstela); base.position.set(-.2, 1.85, 0); partes.push(base);
  const cuerpo = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(2.0, 6.0, .8), 2), matEstela); cuerpo.position.set(-.2, 2.0 + 3.0, 0); partes.push(cuerpo);
  const copete = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, .75, 28, 1, false, 0, Math.PI), matEstela); copete.rotation.x = Math.PI / 2; copete.rotation.y = Math.PI / 2; copete.scale.set(1, 1, 1);
  copete.position.set(-.2, 8.0, 0); copete.scale.set(1.12, 1, 1.1); partes.push(copete);   // remate semicircular (beishou), sin el relieve de dragones
  partes.forEach(m => { m.castShadow = m.receiveShadow = true; g.add(m); });
  g.rotation.y = -Math.PI / 2;   // la tortuga mira al sur, hacia la puerta principal
  return { g, partes };
}
function pabellonEstela(lista, padre, { x = 0, z = 0, d0 = 0, d1 = 1 }) {
  // Pabellón de estela imperial (beiting) de planta cuadrada, muros de cal roja con puertas en arco en los cuatro lados y techo
  // de doble alero a media cola (chongyan xieshan) de teja vidriada verde; adentro, la estela sobre su tortuga.
  // Proporciones de los beiting Ming: muro ≈ 1/3 de la altura total, el techo manda; ≈ 14 m de alto y 17 m de alero a alero.
  const g = new THREE.Group(); g.position.set(x, 0, z); padre.add(g);
  const teja = matTejaVidriada(), muro = matMuroRojo(), dou = matDougong(), marmol = matMarmol(), piedra = matPiedra(); piedra.color.set(0x4e4c46); marmol.color.set(0x6e6c66);
  const tejaRollo = teja.clone(); tejaRollo.map = teja.map; tejaRollo.color.set(0xc8d8c8);
  const caballete = new THREE.MeshStandardMaterial({ color: 0x24483a, roughness: .45 }), oscuro = new THREE.MeshStandardMaterial({ color: 0x1c1512, roughness: .9 });
  const estelaMat = new THREE.MeshStandardMaterial({ map: matMarmol().map, color: 0x9a968e, roughness: .75 });
  const piezas = [];   // [malla, modo, orden]
  const T = 1.2;   // terraza
  const ter = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(20, 3.6, 20), 6), piedra); ter.position.y = T - 1.8; piezas.push([ter, 'emerge', 0]);
  const borde = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(20.4, .3, 20.4), 6), marmol); borde.position.y = T - .1; piezas.push([borde, 'emerge', .03]);
  for (const s of [-1, 1]) { const e = escalinata(4.2, T, 2.6, piedra, { h: .25, w: .6 }); e.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; e.position.set(0, 0, s * 10); piezas.push([e, 'coloca', .05]); }
  // la estela y su tortuga, lo primero que se levanta
  const bixiMat = piedra.clone(); bixiMat.color.set(0x5a5650); const be = bixiEstela(bixiMat, estelaMat); be.g.position.y = T; g.add(be.g);
  be.partes.forEach((m, i) => piezas.push([m, i < 7 ? 'emerge' : 'sube', .08 + i * .012, true]));
  // muros rojos (13 m de lado, 5 m de alto) con su zócalo de piedra y puertas en arco en los cuatro lados
  const W = 13, HM = 5.0;
  const zoc = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(W + .4, .8, W + .4), 4), piedra); zoc.position.y = T + .4; piezas.push([zoc, 'emerge', .2]);
  const lados = [];
  for (let k = 0; k < 4; k++) {   // cada muro con su vano en arco (forma recortada), así se ve el interior en sombra
    const sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, HM); sh.lineTo(-W / 2, HM); sh.closePath();
    const h = new THREE.Path(); h.moveTo(-1.4, 0); h.lineTo(-1.4, 2.6); h.absarc(0, 2.6, 1.4, Math.PI, 0, true); h.lineTo(1.4, 0); h.closePath(); sh.holes.push(h);
    const ge = new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false, curveSegments: 16 }); ge.translate(0, 0, -.6);
    uvMetros(ge, 6); const m = new THREE.Mesh(ge, muro); const a = k * Math.PI / 2;
    m.position.set(Math.sin(a) * (W / 2 - .6), T + .8, Math.cos(a) * (W / 2 - .6)); m.rotation.y = a; m.scale.x = (W - 1.2) / W; piezas.push([m, 'sube', .24 + k * .015]); }
  // ménsulas (dougong) bajo el alero inferior y el alero inferior (anillo): sube del alero al cuerpo alto
  const yM = T + .8 + HM;
  const dou6 = [dou, dou, oscuro, oscuro, dou, dou];
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(W + 1.4, 1.0, W + 1.4), dou6); b1.position.y = yM + .5; piezas.push([b1, 'sube', .34]);
  const W2 = 9.0;   // cuerpo alto (tambor entre los dos aleros)
  const r1 = techoChino({ A: W / 2 + 2.6, B: W / 2 + 2.6, alto: 3.2, yAlero: yM + 1.0, anillo: W / 2 + 2.6 - W2 / 2 + .2, levanta: .8 });
  const pon = (geo, mat, modo, o) => piezas.push([new THREE.Mesh(geo, mat), modo, o]);
  pon(r1.superficie, teja, 'baja', .42); pon(r1.tejas, tejaRollo, 'baja', .43); pon(r1.aristas, caballete, 'baja', .44); pon(r1.borde, oscuro, 'baja', .41);
  const yC = r1.P(W / 2 + 2.6 - W2 / 2 + .2) - .3;
  for (let k = 0; k < 4; k++) {   // cuerpo alto: cuatro muros (abierto arriba hasta que llega el techo: se ve la estela adentro)
    const a = k * Math.PI / 2, m = new THREE.Mesh(uvMetros(new THREE.BoxGeometry(W2, 1.6, .8), 6), muro);
    m.position.set(Math.sin(a) * (W2 / 2 - .4), yC + .8, Math.cos(a) * (W2 / 2 - .4)); m.rotation.y = a; piezas.push([m, 'sube', .52]); }
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, m = new THREE.Mesh(new THREE.BoxGeometry(W2 + 1.2, .9, 1.4), dou6);
    m.position.set(Math.sin(a) * (W2 / 2 - .1), yC + 1.6 + .45, Math.cos(a) * (W2 / 2 - .1)); m.rotation.y = a; piezas.push([m, 'sube', .56]); }
  // techo alto a media cola (xieshan), cumbrera de este a oeste, hastiales al este y al oeste
  const A2 = W2 / 2 + 2.5, r2 = techoChino({ A: A2, B: A2, alto: 5.0, yAlero: yC + 2.5, g: 2.7, levanta: .9 });
  pon(r2.superficie, teja, 'baja', .74); pon(r2.tejas, tejaRollo, 'baja', .76); pon(r2.aristas, caballete, 'baja', .78); pon(r2.borde, oscuro, 'baja', .73);
  pon(r2.hastial, muro, 'emerge', .8); pon(r2.bofeng, oscuro, 'emerge', .82); pon(r2.cumbrera, caballete, 'baja', .85);
  for (const s of [-1, 1]) {   // remates (zhengwen) en los extremos de la cumbrera: pieza alta y curvada hacia adentro, simplificada
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(1.0, 0); sh.quadraticCurveTo(1.25, 1.2, .6, 1.8); sh.quadraticCurveTo(.2, 1.9, .1, 1.5); sh.quadraticCurveTo(.5, 1.2, .3, .7); sh.lineTo(0, .6); sh.closePath();
    const gz = new THREE.ExtrudeGeometry(sh, { depth: .4, bevelEnabled: false }); gz.translate(-.5, 0, -.2); if (s < 0) gz.rotateY(Math.PI);
    gz.translate(s * (r2.largoCumbre / 2 + .1), r2.yCumbre - .1, 0); pon(gz, caballete, 'baja', .88); }
  piezas.forEach(([m, modo, o, ya]) => { m.castShadow = m.receiveShadow = true; if (!ya) g.add(m); pieza(lista, m, d0 + (d1 - d0 - .05) * o, .06, modo); });
  return g;
}
function wudang() {
  const grupo = new THREE.Group(), lista = [];
  const ESC = .07;
  const sitio = new THREE.Group(); sitio.scale.setScalar(ESC); grupo.add(sitio);
  const edificios = [pabellonEstela(lista, sitio, { x: 0, z: 0, d0: 0, d1: 1 })];
  return { grupo, lista, armar: k => animar(lista, k, 14), escala: ESC, edificios, sobre: [0], huellas: [[0, 0, 10.5 * ESC, 10.5 * ESC]] };
}


export async function construirParadas(three, util) {
  THREE = three; mergeGeometries = util.mergeGeometries; mergeVertices = util.mergeVertices; ANISO = util.aniso || 8;
  const solo = util.solo;   // construir solo la parada que se va a ver (ahorra memoria y tiempo)
  const P = {};
  if (!solo || solo === 'olimpo') P.olimpo = { ...partenon(), lon: 23.79, lat: 38.03,   // Atenas: el punto de tierra firme más cercano a la Acrópolis real donde cabe la maqueta
    // olivares en llanos y lomas bajas, cipreses sueltos, matorral mediterráneo en las laderas
    vegetacion: { R: 46, ralo: 30, margen: .2, especies: [
      { modelo: 'olivo', alto: .45, paso: .3, alt: [.12, 1.5], pend: 1.3, verde: [.0, 1], denso: .5, prob: .95, semilla: 3 },
      { modelo: 'cipres', alto: .8, paso: .9, alt: [.12, 1.8], pend: 1.3, verde: [.01, 1], prob: .45, semilla: 5 },
      { modelo: 'matorral', alto: .22, paso: .2, alt: [.15, 3.4], pend: 3, verde: [-.03, 1], prob: .55, agrupar: false, sombra: false, semilla: 7 } ] },
    region: 'grecia', base: 'roca', sol: [24, 98], niebla: 0xa9bccf,   // de mañana: el sol bajo desde el este
    // tomas aéreas oblicuas (≈45°): el Partenón se arma visto desde arriba y la cámara se abre a la Ática (≈30°)
    cam: { claves: [
      { t: 0, ang: 70, dist: 62, alto: 58, fov: 34, mira: [-1.5, .8, -8] },
      { t: 4.4, ang: 62, dist: 72, alto: 64, fov: 34, mira: [-1.5, 1, -8] },
      { t: 7.8, ang: 48, dist: 190, alto: 118, fov: 36, mira: [-6, 0, -24] } ] },
    titulo: 'Olimpo', fuente: 'OC Olimpo', colorTitulo: '#E4EEFA', sub: 'Grecia · Partenón, Atenas' };
  if (!solo || solo === 'nilo') P.nilo = { ...guiza(), lon: 30.994, lat: 29.975,   // Guiza: al borde del desierto, con el valle del Nilo al este
    // solo en la franja verde del Nilo: palmeras datileras, papiros y juncos en las orillas, campos; el desierto vacío
    vegetacion: { R: 48, ralo: 40, margen: .3, aguaOscura: true, especies: [
      { modelo: 'palmera', alto: .62, paso: .18, verde: [.07, 1], brillo: [0, .64], agua: [.3, 1.4], pend: .8, prob: .42, escGrupo: 6, semilla: 3 },        // palmeras sueltas entre los campos
      { modelo: 'palmera', alto: .62, paso: .14, verde: [.07, 1], brillo: [0, .64], agua: [.26, .42], pend: .8, prob: .5, semilla: 4 },   // a una copa de distancia del agua: ninguna sobre el cauce   // palmerales a la orilla del río y los canales
      { modelo: 'papiro', alto: .22, paso: .11, verde: [.03, 1], agua: [.05, .22], pend: 1, prob: .95, sombra: false, semilla: 5 } ],
      parcelas: { tipo: 'campo', R: 40, tam: .6, paso: .62, rot: .2, verde: [.095, 1], brillo: [0, .6], prob: .8, desnivel: .02, grupo: 2.6, umbral: .42, opacidad: .62, semilla: 9 } },
    region: 'egipto', base: 'meseta', sol: [40, 338], bandaTitulo: true, niebla: 0xcbbfa4, cielo: 0xe8d9b8, suelo: 0x8a6a44, luzCielo: .12, luzSol: 7.5, agua: 0x2a5864, exterior: 0xcdb48a, densidadNiebla: .0018, exposicion: .58, tonoObra: .86, gradacion: 'contrast(1.3) saturate(.95) brightness(.94)', vineta: .3, dunas: 1.7,   // pleno día, sol a 40° desde el sur-suroeste: caras con luz y sombra, sombras cortas
    cam: { claves: [   // ≈45° sobre las pirámides mientras se arman; al final se abre al desierto y al valle del Nilo (≈32°)
      { t: 0, ang: 100, dist: 90, alto: 70, fov: 34, mira: [-1, 1.5, 12] },
      { t: 4.4, ang: 92, dist: 100, alto: 76, fov: 34, mira: [-1, 1.5, 12] },
      { t: 7.8, ang: 97, dist: 128, alto: 92, fov: 31, mira: [-3, 0, 14] } ] },
    titulo: 'Nilo', fuente: 'OC Nilo', colorTitulo: '#F4E6C2', sub: 'Egipto · Pirámides de Guiza y la Esfinge' };
  if (!solo || solo === 'yokai') P.yokai = { ...fuji(), lon: 138.80, lat: 35.485,   // Fujiyoshida, en la falda norte del Fuji
    // bosque denso de cedros (sugi) y pinos en las laderas; arrozales en el fondo plano del valle
    vegetacion: { R: 24, ralo: 12, margen: .45, especies: [   // claro alrededor de la pagoda y el torii
      { modelo: 'sugi', alto: .14, paso: .1, alt: [1.25, 2.9], pend: 3, verde: [.16, 1], denso: .6, prob: .9, semilla: 3 },
      { modelo: 'pino', alto: .13, paso: .16, alt: [1.0, 3.0], pend: 3, verde: [.12, 1], prob: .45, semilla: 5 } ],
      parcelas: { tipo: 'arrozal', R: 18, tam: .26, paso: .25, rot: .35, alt: [0, 1.3], verde: [.13, 1], prob: .85, desnivel: .008, grupo: 2.2, umbral: .63, opacidad: .35, semilla: 9 } },
    region: 'japon', base: 'meseta', nivelMedio: true, transicion: 1.2, hundir: 0, sol: [45, 40], gradacion: 'saturate(1.12) contrast(1.05)', niebla: 0xb9c6d2, cieloPlano: true, densidadNiebla: .002, cielo: 0xc6d4e2, suelo: 0x4b5a3a, luzCielo: .8, luzSol: 6.8, exposicion: 1.05,
    construccion: [.2, 3.6], sombra: 22, aoRadio: .12,
    obraFija: [.46, .3, .1, 1.65], fraccionObra: .34,   // pagoda + torii (x, y, z respecto de la pagoda; ancho): ocupan ≥30 % del cuadro mientras se levantan
    // de mañana; el sol sube hasta el cenit. Al terminar, la cámara sube desde el Fuji hacia el sol (el cierre)
    luces: [
      { t: 0, sol: [42, 105], colorSol: 0xfff0dc, luzSol: 7.2, cielo: 0xd0dce8, luzCielo: 1.0, niebla: 0xc4ced6, exposicion: 1.15,
        cupula: { cenit: 0x7f9cc4, horiz: 0xc2ceda, bajo: 0xb9c6d2, brillo: 0x000000, fuerza: 0, disco: 0, estrellas: 0 } },
      { t: 7.8, sol: [72, 160], colorSol: 0xfff8ee, luzSol: 7.6, cielo: 0xd4e0ec, luzCielo: 1.0, niebla: 0xc8d2da, exposicion: 1.12,
        cupula: { cenit: 0x7898c4, horiz: 0xc4d0dc, bajo: 0xbcc8d2, brillo: 0xfff4e0, anchoBrillo: .2, altoBrillo: .2, fuerza: .6, disco: 1, estrellas: 0 } },
      { t: 13.0, sol: [87, 175], colorSol: 0xfffaf2, luzSol: 7.8, cielo: 0xd8e2ee, luzCielo: 1.0, niebla: 0xccd6de, exposicion: 1.12,
        cupula: { cenit: 0x7898c4, horiz: 0xc6d2de, bajo: 0xbec9d4, brillo: 0xfff6e4, anchoBrillo: .25, altoBrillo: .25, fuerza: 1.2, disco: 1, estrellas: 0 } } ],
    cam: { claves: [   // t (s), ángulo, distancia, altura, lente, punto mirado (respecto de la pagoda)
      { t: 0, ang: -58, dist: 23, alto: 23, fov: 34, mira: [0, .7, 0] },             // de lado: el torii a la derecha de la pagoda, sin taparla             // ≈45° sobre la pagoda mientras se arma (altura mínima de la regla)
      { t: 3.9, ang: -64, dist: 23, alto: 22.5, fov: 34, mira: [0, .78, 0] },
      { t: 7.8, ang: -54, dist: 30, alto: 17, fov: 28, mira: [-1, 2.2, 8] },         // se abre hacia el Fuji (≈25°)
      { t: 9.6, ang: -8.4, dist: 30.7, alto: 4.5, fov: 30, mira: [-5.8, 3.85, 12.4] } ] },  // el Fuji de frente; desde aquí la cámara sube hacia el sol del cenit
    titulo: 'Yōkai', fuente: 'OC Yokai', colorTitulo: '#F3E9E4', sub: 'Japón · Pagoda y torii al pie del Fuji' };
  if (!solo || solo === 'asgard') P.asgard = { ...kaupanger(), lon: 7.2252, lat: 61.1843,   // Kaupanger, orilla norte del Sognefjord
    // pinos y abedules en las laderas bajas del fiordo (bajo ~500 m); arriba, fjell sin árboles
    vegetacion: { R: 13, ralo: 8, margen: .4, tono: .5, especies: [
      { modelo: 'pinoNorte', alto: .1, paso: .045, alt: [.12, .95], pend: 2.4, verde: [.03, 1], denso: .8, prob: .8, semilla: 3 },
      { modelo: 'abedul', alto: .085, paso: .065, alt: [.07, .6], pend: 1.6, verde: [.04, 1], prob: .45, semilla: 5 } ] },
    region: 'noruega', terrenoLejano: 'noruega-lejos', base: 'meseta', exterior: 0x0e1828, nivelMedio: true, transicion: 1.0, hundir: .5,
    ladera: { lod: 3, fino: .5, umbral: [.16, .42] }, zonas: [1.53, 2.07, .85, .6],   // (exageración 2)   // bosque hasta ~850 m, roca sobre ~1150 m, nieve desde ~1400 m (exageración 3)   // bosque hasta ~850 m, roca sobre ~1150 m, nieve desde ~1400 m (alturas reales)   // bosque oscuro hasta ~600 m; roca gris en paredes y sobre ~1000 m
    recortes: [[1.0, 4.9, 1.3, 1.6, .8]],   // el espolón cónico frente al sitio se abre en fiordo: atrás queda la pared sur
    cascadas: [[2.75, 1.78, .05, 2.75, 2.3], [6.1, 1.38, .06, 6.1, 2.08]],   // saltos desde la arista de la pared norte hasta el fiordo
    // atardecer de verano: sol bajo y dorado desde el oeste, sombras azules, bruma baja, agua quieta que refleja
    cerca: .03, lejos: 1500,
    exposicion: 1.56, degradado: ['rgba(70,92,130,.85)', 'rgba(214,170,120,.35)', 'rgba(240,200,150,0)'],
    sol: [20, 316], colorSol: 0xffc68a, luzSol: 7.5, cielo: 0x7d9ad0, suelo: 0x39402f, luzCielo: 1.5,
    niebla: 0xc4beb4, densidadNiebla: .0034, agua: 0x0f2236, reflejo: { tam: 7, distorsion: .1, rf0: .12 }, brilloCascada: .25, gradacion: 'saturate(.8)',
    bruma: { R: 16, alturas: [.14, .3], opacidad: .08, color: 0x8a9ab4, corte: [.55, .95] },
    construccion: [.2, 5.0], sombra: 22, aoRadio: .12,
    // noche de luna: luz fría desde el sur-suroeste, aurora boreal al norte, estrellas; el fogón encendido en la casa larga
    luces: [
      { t: 0, sol: [30, 250], colorSol: 0xa8c0ee, luzSol: 5.2, sombraInt: .55, cielo: 0x34497c, suelo: 0x0e131c, luzCielo: 1.8, entorno: .7,
        niebla: 0x0e1828, densidadNiebla: .0055, banda: ['rgba(20,32,52,.7)', .05], exposicion: 2.12, brilloAgua: 0x9db4e6, hogar: 1.6,
        degradado: ['rgba(2,6,16,.55)', 'rgba(8,18,36,.2)', 'rgba(14,26,46,0)'],
        cupula: { cenit: 0x01040b, horiz: 0x0b1628, bajo: 0x070c16, brillo: 0x000000, estrellas: 1, aurora: 2.6, dirAurora: 180, luna: 1, dirLuna: [26, 262], fuerza: 0, disco: 0 } },
      { t: 7.8, sol: [30, 250], colorSol: 0xa8c0ee, luzSol: 5.2, sombraInt: .55, cielo: 0x34497c, suelo: 0x0e131c, luzCielo: 1.8, entorno: .7,
        niebla: 0x0e1828, densidadNiebla: .0055, banda: ['rgba(20,32,52,.7)', .05], exposicion: 2.12, brilloAgua: 0x9db4e6, hogar: 1.6,
        degradado: ['rgba(2,6,16,.55)', 'rgba(8,18,36,.2)', 'rgba(14,26,46,0)'],
        cupula: { cenit: 0x01040b, horiz: 0x0b1628, bajo: 0x070c16, brillo: 0x000000, estrellas: 1, aurora: 3.0, dirAurora: 180, luna: 1, dirLuna: [26, 262], fuerza: 0, disco: 0 } } ],
    // la cámara va sobre el agua, baja (pocos metros sobre el fiordo), al oeste del barco y mirando al este: el sol a la espalda
    // tomas aéreas oblicuas (≈45° sobre el barco y la casa); al final sube y mira al noreste, hacia Hurrungane (2.000–2.400 m)
    // tomas aéreas a ≈45° desde el oeste-suroeste, a la altura mínima de la regla (el terreno nítido); al final baja
    // a ≈18° sobre el fiordo y mira al norte: la casa y el barco al centro, las montañas nevadas y la aurora arriba
    cam: { claves: [
      { t: 0, ang: 150, dist: 15, alto: 12, fov: 34, mira: [.5, 0, 2] },        // el drakkar se arma
      { t: 3.2, ang: 140, dist: 15, alto: 12, fov: 34, mira: [.3, 0, 1.4] },
      { t: 4.7, ang: 128, dist: 15, alto: 11.8, fov: 34, mira: [0, 0, .6] },      // la casa larga
      { t: 7.8, ang: 102, dist: 11.5, alto: 5.4, fov: 44, mira: [.3, 2.6, -.8] } ] },  // la casa y el barco al centro; la aurora sobre las montañas del norte
    titulo: 'Asgard', fuente: 'OC Asgard', colorTitulo: '#E6EEF2', sub: 'Escandinavia · Casa larga y drakkar en Kaupanger, Sognefjord' };
  if (!solo || solo === 'quintosol') P.quintosol = { ...teotihuacan(), lon: -98.8438, lat: 19.6925,   // centro de la Pirámide del Sol
    // nopales, magueyes y pirules en el valle seco; milpas (maíz) alrededor de la ciudad, siguiendo su orientación
    vegetacion: { R: 11, ralo: 9, margen: .06, tono: .55, especies: [
      { modelo: 'nopal', alto: .045, paso: .07, pend: 1.2, verde: [-.03, 1], prob: .07, sombra: false, semilla: 3 },
      { modelo: 'maguey', alto: .05, paso: .07, pend: 1.2, verde: [-.03, 1], prob: .07, sombra: false, semilla: 5 },
      { modelo: 'pirul', alto: .08, paso: .14, pend: 1, verde: [0, 1], prob: .14, semilla: 7 } ],
      parcelas: { tipo: 'milpa', R: 8, tam: .2, paso: .23, rot: THREE.MathUtils.degToRad(15.5), pend: .1, prob: .55, desnivel: .008, grupo: 1.1, umbral: .6, opacidad: .38, semilla: 9 } },
    focoRadio: 1.6,   // la cámara se acerca a la Pirámide del Sol mientras se levanta (no a toda la ciudad)
    region: 'teotihuacan', terrenoLejano: 'teotihuacan-lejos', base: 'meseta', transicion: .3, hundir: 2.6, exterior: 0x4a4038,
    suavizado: [-.6, -.83, 1.95, 4.5, .5],   // la ciudad nivelada: sin la quebrada bajo la calzada
    sol: [7, 112], colorSol: 0x7c86b8, luzSol: 1.4, cielo: 0x2b3858, suelo: 0x1a1a22, luzCielo: .5, niebla: 0x2c3448, densidadNiebla: .004,
    exposicion: 1.25, construccion: [.2, 5.2], sombra: 12, aoRadio: .14, gradacion: 'contrast(1.1) saturate(.9)',
    // antes del alba: la ciudad en la oscuridad azul, un resplandor naranja en el horizonte al este-noreste; al final
    // el primer rayo del sol (el Quinto Sol, según el mito) roza los taludes desde el horizonte
    luces: [
      { t: 0, sol: [30, 140], sombraInt: .6, cieloSol: [-6, 112], colorSol: 0x7f9cd6, luzSol: 7, cielo: 0x3a5488, suelo: 0x151b29, luzCielo: 1.7, entorno: .75,
        niebla: 0x222a3c, densidadNiebla: .004, exposicion: 1.94, resplandor: ['rgba(200,110,60,1)', .25, .5, .1], degradado: ['rgba(6,10,24,.7)', 'rgba(20,28,50,.3)', 'rgba(40,50,70,0)'],
        cupula: { cenit: 0x050a18, horiz: 0x223050, bajo: 0x12172a, brillo: 0xb0562a, anchoBrillo: .14, altoBrillo: .07, estrellas: .9, fuerza: 1, disco: 0 } },
      { t: 3.6, sol: [20, 118], sombraInt: .35, solTerreno: 1, cieloSol: [-3, 112], colorSol: 0x86a2d6, luzSol: 8, cielo: 0x46649c, luzCielo: 2.2, entorno: .9,
        niebla: 0x3a3c50, densidadNiebla: .006, exposicion: 2.0, resplandor: ['rgba(220,120,60,1)', .4, .55, .12], degradado: ['rgba(8,14,30,.6)', 'rgba(40,40,60,.25)', 'rgba(80,70,80,0)'],
        cupula: { cenit: 0x0a1428, horiz: 0x3a3a58, bajo: 0x181c2c, brillo: 0xe07a3a, anchoBrillo: .18, altoBrillo: .08, estrellas: .5, fuerza: 1.2, disco: 0 } },
      { t: 6.4, sol: [13, 112], sombraInt: .45, solTerreno: .12, cieloSol: [-.3, 112], colorSol: 0xffa060, luzSol: 7.5, cielo: 0x3c5488, luzCielo: 1.0, entorno: .5,
        niebla: 0x7a5e64, densidadNiebla: .007, exposicion: 1.56, resplandor: ['rgba(255,140,60,1)', .6, .6, .13], degradado: ['rgba(8,16,40,.6)', 'rgba(30,40,70,.25)', 'rgba(60,60,90,0)'],
        cupula: { cenit: 0x0a1630, horiz: 0x7a5e64, bajo: 0x2a2a3a, brillo: 0xff9040, anchoBrillo: .1, altoBrillo: .045, estrellas: .2, fuerza: 2.2, disco: 0 } },
      { t: 7.8, sol: [13, 112], sombraInt: .45, solTerreno: .08, cieloSol: [.45, 112], colorSol: 0xffa868, luzSol: 9, cielo: 0x3e5890, luzCielo: 1.0, entorno: .5,
        niebla: 0x946a60, densidadNiebla: .007, exposicion: 1.56, resplandor: ['rgba(255,150,70,1)', .7, .62, .14], degradado: ['rgba(8,16,40,.6)', 'rgba(30,40,70,.25)', 'rgba(60,60,90,0)'],
        cupula: { cenit: 0x0c1a36, horiz: 0x946a60, bajo: 0x2e2c3a, brillo: 0xffa048, anchoBrillo: .12, altoBrillo: .05, estrellas: .05, fuerza: 3, disco: 1 } } ],
    cam: { claves: [
      { t: 0, ang: 48, dist: 9.8, alto: 9.8, fov: 34, mira: [0, .1, -.2] },        // la Pirámide del Sol se levanta (≈45°, desde el sureste: la cara este recibe la luz del alba)
      { t: 3.4, ang: 70, dist: 10.2, alto: 10.2, fov: 34, mira: [-.2, .1, -.4] },
      { t: 7.8, ang: 196, dist: 10.2, alto: 4.0, fov: 42, mira: [.9, .6, -1.2] } ] },  // desde el oeste-noroeste mirando al este: la calzada cruza adelante, la Luna a la izquierda y el sol nace por el tercio izquierdo
    titulo: 'Quinto Sol', fuente: 'OC Quinto Sol', colorTitulo: '#F3E6CF', sub: 'Mesoamérica · Pirámide del Sol y Calzada de los Muertos, Teotihuacan' };
  if (!solo || solo === 'jade') P.jade = { ...wudang(), lon: 111.0145, lat: 32.4373,   // Palacio Zixiao, Wudang (Hubei)
    // pinos en las crestas, bambú en las laderas
    vegetacion: { R: 19, ralo: 14, margen: .1, especies: [
      { modelo: 'pino', alto: .085, paso: .07, alt: [1.5, 3.4], pend: 2.6, verde: [.05, 1], prob: .55, semilla: 3 },
      { modelo: 'bambu', alto: .065, paso: .055, alt: [.6, 1.75], pend: 2.2, verde: [.08, 1], denso: .6, prob: .85, semilla: 5 } ] },
    region: 'china', terrenoLejano: 'china-lejos', base: 'meseta', nivelMedio: true, transicion: 1.0, hundir: 1.2, sinNieve: true,
    ladera: { lod: 3, fino: .5, umbral: [.2, .5] }, zonas: [2.6, 3.6, .45, 3.0],   // bosque denso en laderas y llanos, roca en los farallones
    sol: [4, 100], colorSol: 0xffb27a, luzSol: 6, cielo: 0x9aa8c4, suelo: 0x3e4636, luzCielo: 1.2, niebla: 0xc6c2c4, densidadNiebla: .006,
    exposicion: 1.25, degradado: ['rgba(70,92,140,.45)', 'rgba(200,170,160,.2)', 'rgba(230,200,180,0)'],
    construccion: [.2, 4.6], sombra: 8, aoRadio: .2,
    // amanecer: el sol recién salido por el este (a la izquierda del cuadro final, que mira al sur), niebla en los valles
    bruma: { R: 22, alturas: [.72, .86, 1.0, 1.14], opacidad: .5, color: 0xf4e4d8, corte: [.4, .86], cerca: [3, 8], borde: .45, escala: [1.4, 3.4] },
    luces: [
      { t: 0, sol: [10, 100], colorSol: 0xffa86e, luzSol: 6, cielo: 0x8c98bc, luzCielo: 2.0, sombraInt: .75, niebla: 0xb8aab4, exposicion: 1.3,
        degradado: ['rgba(60,80,130,.5)', 'rgba(230,160,140,.3)', 'rgba(240,190,160,0)'] },
      { t: 7.8, sol: [12, 102], colorSol: 0xffbc88, luzSol: 7.5, cielo: 0xa4b2cc, luzCielo: 2.0, sombraInt: .75, niebla: 0xc0b0b4, exposicion: 1.4,
        degradado: ['rgba(80,104,150,.45)', 'rgba(236,176,150,.3)', 'rgba(240,200,170,0)'] } ],
    cam: { claves: [
      { t: 0, ang: 50, dist: 8.8, alto: 8.8, fov: 34, mira: [0, .5, 0] },           // el pabellón se arma (≈45°, desde el sureste)
      { t: 4.4, ang: 30, dist: 9.2, alto: 9.0, fov: 34, mira: [0, .6, 0] },
      { t: 7.8, ang: -98, dist: 9.5, alto: 6.2, fov: 40, mira: [-.6, 1.2, 2.2] } ] },  // hacia el sur: el pico Tianzhu (Cumbre Dorada) en el eje
    titulo: 'Jade', fuente: 'OC Jade', colorTitulo: '#E3EFE6', sub: 'China · Pabellón de estela en el Palacio Zixiao, montes Wudang' };
  return P;
}
