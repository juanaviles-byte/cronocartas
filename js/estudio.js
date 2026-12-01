// Modo estudio: repaso de una unidad con desafíos cortos y bitácora para el docente.
// Todo lo de aquí es puro (sin pantalla) para poder probarlo; las pantallas están en ui/estudio.js.
// El material viene de data/estudio-N.json (ver docs/superpowers/specs/2026-12-01-modo-estudio-design.md).
import { barajar } from './rng.js';

export const CURSOS_POR_DEFECTO = ['5°A', '6°A', '6°B', '7°A', '8°A', '8°B'].map(id => ({ id, estudiantes: 40 }));
export const MAX_SESIONES = 3000;
const DESAFIOS = ['preguntas', 'linea', 'conceptos', 'orden'];   // los que cuentan para el porcentaje

export function nivelDeCurso(curso) {
  const m = /^\s*([5-8])\s*°/.exec(String(curso || ''));
  return m ? Number(m[1]) : null;
}

// Si al barajar quedó justo en el orden correcto, se invierte: ordenar debe tener algo que hacer.
function desordenar(lista, rng) {
  const a = barajar(lista, rng);
  return a.every((x, i) => x === lista[i]) ? a.slice().reverse() : a;
}

/**
 * Arma la ruta de desafíos de una unidad.
 * preguntas: las de opción traen `orden`, el índice original que muestra cada botón.
 * linea: hitos de años distintos; `correcto` son los textos ordenados del más antiguo al más reciente.
 */
export function armarSesion(u, rng, { preguntas = 8, hitos = 5, conceptos = 5 } = {}) {
  const desafios = [];
  desafios.push({
    tipo: 'preguntas',
    preguntas: barajar(u.preguntas, rng).slice(0, preguntas)
      .map(q => (q.tipo === 'opcion' ? { ...q, orden: barajar([0, 1, 2, 3], rng) } : { ...q })),
  });
  const l = desafioLinea(u, rng, hitos);
  if (l) desafios.push(l);
  const k = desafioUnir(u.conceptos || [], rng, conceptos, 'conceptos');
  if (k) desafios.push(k);
  const o = desafioOrden(u, rng);
  if (o) desafios.push(o);
  return { desafios };
}

// Hitos de años distintos, en orden al azar.
function hitosDistintos(u, rng, max) {
  const elegidos = [], anios = new Set();
  for (const h of barajar(u.hitos || [], rng)) {
    if (elegidos.length >= max) break;
    if (!anios.has(h.anio)) { anios.add(h.anio); elegidos.push(h); }
  }
  return elegidos;
}

function desafioLinea(u, rng, n = 5) {
  const elegidos = hitosDistintos(u, rng, n);
  if (elegidos.length < 4) return null;
  const correcto = elegidos.slice().sort((a, b) => a.anio - b.anio);
  const textos = correcto.map(h => h.texto);
  const mostrados = desordenar(textos, rng);
  return { tipo: 'linea', hitos: mostrados.map(t => correcto.find(h => h.texto === t)), correcto: textos };
}

// Unir de a pares (conceptos con definición, o causas con consecuencia).
function desafioUnir(lista, rng, n, tipo) {
  if (lista.length < 3) return null;
  const pares = barajar(lista, rng).slice(0, n);
  return { tipo, pares, definiciones: barajar(pares.map(p => p.definicion), rng) };
}

function desafioOrden(u, rng) {
  if (!(u.secuencias || []).length) return null;
  const s = u.secuencias[Math.floor(rng.siguiente() * u.secuencias.length)];
  return { tipo: 'orden', titulo: s.titulo, items: desordenar(s.items, rng), correcto: s.items.slice() };
}

// ---- Minijuegos para reforzar (no cuentan para el logro de la evaluación) ----
export const MINIJUEGOS = [
  { id: 'causas', nombre: 'Causa y consecuencia', detalle: 'Une cada hecho con lo que provocó' },
  { id: 'antesDespues', nombre: '¿Antes o después?', detalle: 'Elige qué ocurrió primero' },
  { id: 'clasificar', nombre: 'Clasificar', detalle: 'Ubica cada elemento en su grupo' },
  { id: 'linea', nombre: 'Línea de tiempo', detalle: 'Ordena los hechos en el tiempo' },
  { id: 'conceptos', nombre: 'Unir conceptos', detalle: 'Cada concepto con su definición' },
  { id: 'orden', nombre: 'Ordenar', detalle: 'Pon los pasos en su orden' },
];
const ID_JUEGOS = MINIJUEGOS.map(m => m.id);

export function minijuegosDe(u) {
  const ok = {
    causas: (u.causas || []).length >= 4,
    antesDespues: hitosDistintos(u, { siguiente: () => 0 }, 99).length >= 4,
    clasificar: (u.clasificar || []).length > 0,
    linea: hitosDistintos(u, { siguiente: () => 0 }, 99).length >= 4,
    conceptos: (u.conceptos || []).length >= 3,
    orden: (u.secuencias || []).length > 0,
  };
  return ID_JUEGOS.filter(id => ok[id]);
}

export function armarMinijuego(u, id, rng) {
  if (minijuegosDe(u).indexOf(id) < 0) return null;
  if (id === 'causas') {
    return desafioUnir(u.causas.map(c => ({ termino: c.causa, definicion: c.consecuencia, explica: c.explica })), rng, 4, 'causas');
  }
  if (id === 'antesDespues') {
    const h = hitosDistintos(u, rng, 99), rondas = [];
    for (let i = 0; i < Math.min(6, h.length); i++) {
      const par = [h[i], h[(i + 1 + Math.floor(rng.siguiente() * (h.length - 1))) % h.length]];
      if (par[0].anio === par[1].anio) par[1] = h[(i + 1) % h.length];
      rondas.push(rng.siguiente() < 0.5 ? par : [par[1], par[0]]);
    }
    return { tipo: 'antesDespues', rondas };
  }
  if (id === 'clasificar') {
    const k = u.clasificar[Math.floor(rng.siguiente() * u.clasificar.length)];
    const items = [];
    for (const g of k.grupos) for (const t of g.items) items.push({ texto: t, grupo: g.nombre });
    return { tipo: 'clasificar', titulo: k.titulo, grupos: k.grupos.map(g => g.nombre), items: barajar(items, rng) };
  }
  if (id === 'linea') return desafioLinea(u, rng);
  if (id === 'conceptos') return desafioUnir(u.conceptos, rng, 5, 'conceptos');
  if (id === 'orden') return desafioOrden(u, rng);
  return null;
}

// ronda: [hitoA, hitoB]; elegido: 0 o 1, el que el estudiante cree que ocurrió primero.
export const corregirAntesDespues = (ronda, elegido) => ronda[elegido].anio < ronda[1 - elegido].anio;
export const corregirClasificar = (item, grupo) => item.grupo === grupo;

// Años entre dos fechas; no existe el año 0 (del 1 a.C. se pasa al 1 d.C.).
export function diferenciaAnios(a, b) {
  const d = Math.abs(a - b);
  return (a < 0) !== (b < 0) ? d - 1 : d;
}

const ESTRATEGIA = {
  causas: 'Para cada par pregúntate: ¿esto ocurrió por aquello? La causa siempre ocurre antes que su consecuencia.',
  antesDespues: 'Antes de elegir, piensa en qué siglo ocurrió cada hecho y compáralos.',
  clasificar: 'Antes de ubicar un elemento, piensa qué tienen en común los que ya están en cada grupo.',
  linea: 'Busca primero el hecho más antiguo y el más reciente; después ubica los del medio.',
  conceptos: 'Une primero los conceptos que conoces mejor; así quedan menos opciones para los difíciles.',
  orden: 'Piensa qué paso necesita que otro haya ocurrido antes.',
};

// Retroalimentación al terminar un minijuego: el resultado y una estrategia concreta (sin elogios vacíos).
export function retroMinijuego(id, { ok, total, fallas = [] }) {
  const texto = `${ok} de ${total} ${id === 'causas' || id === 'conceptos' ? 'bien unidos' : 'correctas'}.`;
  if (ok === total) return { texto, consejo: 'Sin errores. Prueba otro minijuego o haz la evaluación de la unidad.' };
  let consejo = ESTRATEGIA[id] || '';
  if (id === 'antesDespues' && fallas.some(p => p.some(h => h.anio < 0))) {
    consejo = 'Ojo con las fechas antes de Cristo: el número mayor es el más antiguo (500 a. C. es anterior a 100 a. C.).';
  }
  return { texto, consejo };
}

export function registrarPractica(estado, p, ahora = new Date()) {
  const sesion = {
    id: nuevoId(ahora), tipo: 'practica', curso: p.curso, nivel: nivelDeCurso(p.curso), n: p.n, unidad: p.unidad,
    fecha: ahora.toISOString(), juego: p.juego, ok: p.ok, total: p.total, pct: p.total ? Math.round(100 * p.ok / p.total) : 0,
  };
  const sesiones = ((estado && estado.sesiones) || []).concat([sesion]).slice(-MAX_SESIONES);
  return { ...(estado || {}), sesiones };
}

// respuesta: índice original de la opción elegida, o true/false en verdadero o falso.
export const corregirPregunta = (q, respuesta) => respuesta === q.correcta;

export function corregirOrdenados(correcto, elegido) {
  return { ok: correcto.filter((x, i) => elegido[i] === x).length, total: correcto.length };
}

// asignaciones: { termino: definición elegida }
export function corregirConceptos(pares, asignaciones) {
  return { ok: pares.filter(p => asignaciones[p.termino] === p.definicion).length, total: pares.length };
}

// Porcentaje de logro. La segunda oportunidad se informa aparte: no sube ni baja el porcentaje.
export function puntaje(r) {
  let ok = 0, total = 0;
  for (const d of DESAFIOS) if (r && r[d] && r[d].total) { ok += r[d].ok; total += r[d].total; }
  return total ? Math.round(100 * ok / total) : 0;
}

const NIVELES = [
  { id: 'logrado', nombre: 'Logrado', desde: 80 },
  { id: 'medio', nombre: 'Medianamente logrado', desde: 60 },
  { id: 'porLograr', nombre: 'Por lograr', desde: 0 },
];
export const nivelLogro = pct => NIVELES.find(n => pct >= n.desde);

const FORTALEZA = {
  preguntas: 'Respondiste bien la mayoría de las preguntas.',
  linea: 'Ordenaste bien la línea de tiempo.',
  conceptos: 'Dominas los conceptos clave de la unidad.',
  orden: 'Ordenaste correctamente la secuencia.',
};
const CONSEJO = {
  preguntas: 'Vuelve a leer las páginas del texto que aparecen aquí y repite el modo estudio.',
  linea: 'Practica la línea de tiempo: fíjate en el año de cada hecho y recuerda que antes de Cristo los años van hacia atrás.',
  conceptos: 'Repasa los conceptos clave: escribe cada uno con tus palabras en el cuaderno.',
  orden: 'Repasa el orden de los procesos de la unidad, paso a paso.',
};

const razon = x => (x && x.total ? x.ok / x.total : null);

// Lo que ve el estudiante al terminar.
export function retroalimentacion(r, u) {
  const pct = puntaje(r), nivel = nivelLogro(pct);
  const fortalezas = DESAFIOS.filter(d => razon(r[d]) !== null && razon(r[d]) >= 0.8).map(d => FORTALEZA[d]);

  const fallas = Object.keys((r.preguntas && r.preguntas.detalle) || {}).filter(id => r.preguntas.detalle[id] === false);
  const vistas = new Set(), repasar = [];
  for (const q of u.preguntas.filter(x => fallas.indexOf(x.id) >= 0).sort((a, b) => a.pag - b.pag)) {
    if (vistas.has(q.pag) || repasar.length >= 4) continue;
    vistas.add(q.pag);
    repasar.push({ tema: q.pregunta, pag: q.pag });
  }

  let debil = null;
  for (const d of DESAFIOS) {
    const x = razon(r[d]);
    if (x !== null && x < 0.8 && (debil === null || x < razon(r[debil]))) debil = d;
  }
  const inicio = { logrado: '¡Muy bien! ', medio: 'Vas bien. ', porLograr: 'Te falta practicar esta unidad. ' }[nivel.id];
  const consejo = inicio + (debil ? CONSEJO[debil] : 'Dominas esta unidad: prueba otra o ayuda a un compañero.');
  return { pct, nivel, fortalezas, repasar, consejo };
}

const nuevoId = ahora => ahora.getTime().toString(36) + Math.floor(Math.random() * 1e6).toString(36);

// Agrega una sesión terminada. No modifica el estado recibido.
export function registrarSesion(estado, s, ahora = new Date()) {
  const sesion = {
    id: nuevoId(ahora), curso: s.curso, nivel: nivelDeCurso(s.curso), n: s.n, unidad: s.unidad,
    fecha: ahora.toISOString(), pct: puntaje(s.resultado), resultado: s.resultado,
  };
  const sesiones = ((estado && estado.sesiones) || []).concat([sesion]).slice(-MAX_SESIONES);
  return { ...(estado || {}), sesiones };
}

// Bitácora del docente para un curso y una unidad.
export function resumenCurso(sesiones, curso, unidad, u) {
  const todas = sesiones.filter(s => s.curso === curso && s.unidad === unidad)
    .slice().sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0));
  const del = todas.filter(s => s.tipo !== 'practica');
  const practicas = todas.filter(s => s.tipo === 'practica');
  const porN = new Map(), practicaN = new Map();
  for (const s of del) {
    if (!porN.has(s.n)) porN.set(s.n, []);
    porN.get(s.n).push(s);
  }
  for (const s of practicas) {
    if (!practicaN.has(s.n)) practicaN.set(s.n, []);
    practicaN.get(s.n).push(s);
  }
  const numeros = [...new Set([...porN.keys(), ...practicaN.keys()])].sort((a, b) => a - b);
  const estudiantes = numeros.map(n => {
    const lista = porN.get(n) || [], ultima = lista[lista.length - 1], pr = practicaN.get(n) || [];
    const fecha = [ultima && ultima.fecha, pr.length && pr[pr.length - 1].fecha].filter(Boolean).sort().pop();
    return {
      n, intentos: lista.length, ultimo: ultima ? ultima.pct : null, mejor: lista.length ? Math.max(...lista.map(s => s.pct)) : null,
      nivel: ultima ? nivelLogro(ultima.pct) : null, fecha, sesion: ultima || null, minijuegos: pr.length, practicas: pr,
    };
  });
  const porLograr = estudiantes.filter(e => e.nivel && e.nivel.id === 'porLograr').map(e => e.n);
  const minijuegos = ID_JUEGOS.map(juego => {
    const ps = practicas.filter(s => s.juego === juego);
    const ok = ps.reduce((t, s) => t + s.ok, 0), total = ps.reduce((t, s) => t + s.total, 0);
    return ps.length ? { juego, nombre: MINIJUEGOS.find(m => m.id === juego).nombre, veces: ps.length, logro: total ? Math.round(100 * ok / total) : 0 } : null;
  }).filter(Boolean);

  const cuenta = new Map();
  for (const s of del) {
    const det = (s.resultado && s.resultado.preguntas && s.resultado.preguntas.detalle) || {};
    for (const id of Object.keys(det)) {
      const c = cuenta.get(id) || { ok: 0, total: 0 };
      c.total++;
      if (det[id] === true) c.ok++;
      cuenta.set(id, c);
    }
  }
  const preguntas = (u && u.preguntas) || [];
  const preguntasDificiles = [...cuenta.entries()]
    .map(([id, c]) => {
      const q = preguntas.find(x => x.id === id);
      return q ? { id, pregunta: q.pregunta, pag: q.pag, logro: Math.round(100 * c.ok / c.total), respuestas: c.total } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.logro - b.logro || b.respuestas - a.respuestas)
    .slice(0, 5);

  const partes = [];
  const flojas = preguntasDificiles.filter(p => p.logro < 60);
  if (flojas.length) partes.push(`Conviene reforzar en clase: ${flojas.slice(0, 3).map(p => `p. ${p.pag}`).join(', ')} del texto.`);
  if (porLograr.length) partes.push(`${porLograr.length === 1 ? 'Un estudiante está' : `${porLograr.length} estudiantes están`} por lograr: conviene repasar con ellos en grupo pequeño.`);
  if (!partes.length) partes.push(del.length ? 'El curso va bien en esta unidad.' : estudiantes.length ? 'Hay práctica con minijuegos, pero todavía nadie hace la evaluación de esta unidad.' : 'Todavía no hay sesiones de este curso en esta unidad.');
  const flojo = minijuegos.filter(m => m.logro < 60).sort((a, b) => a.logro - b.logro)[0];
  if (flojo) partes.push(`En los minijuegos, «${flojo.nombre}» es el que más cuesta (${flojo.logro}%).`);
  return { estudiantes, porLograr, preguntasDificiles, minijuegos, consejo: partes.join(' ') };
}

// ---- Pasar resultados entre tablets ----
const PREFIJO = 'CCE1:';

function aBase64(texto) {
  const bytes = new TextEncoder().encode(texto);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
function deBase64(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

const entero = (v, min, max) => (Number.isInteger(v) && v >= min && v <= max ? v : null);

function sanearConteo(x) {
  if (!x || typeof x !== 'object') return null;
  const ok = entero(x.ok, 0, 99), total = entero(x.total, 0, 99);
  return ok === null || total === null || ok > total ? null : { ok, total };
}

// Rehace la sesión solo con los campos conocidos (nunca viaja un nombre ni texto libre).
function sanearSesion(s) {
  if (!s || typeof s !== 'object') return null;
  const id = typeof s.id === 'string' && /^[a-z0-9-]{1,40}$/i.test(s.id) ? s.id : null;
  const curso = typeof s.curso === 'string' && /^[5-8]°\s?[A-Za-z]{0,2}$/.test(s.curso) ? s.curso : null;
  const n = entero(s.n, 1, 99), unidad = entero(s.unidad, 0, 3);
  const fecha = typeof s.fecha === 'string' && !isNaN(Date.parse(s.fecha)) ? s.fecha : null;
  const pct = entero(s.pct, 0, 100);
  if (s.tipo === 'practica') {
    const ok = entero(s.ok, 0, 99), total = entero(s.total, 1, 99);
    if (!id || !curso || n === null || unidad === null || !fecha || pct === null || ID_JUEGOS.indexOf(s.juego) < 0 || ok === null || total === null || ok > total) return null;
    return { id, tipo: 'practica', curso, nivel: nivelDeCurso(curso), n, unidad, fecha, juego: s.juego, ok, total, pct };
  }
  if (!id || !curso || n === null || unidad === null || !fecha || pct === null || !s.resultado) return null;
  const resultado = {};
  for (const d of DESAFIOS.concat(['segunda'])) {
    if (!s.resultado[d]) continue;
    const c = sanearConteo(s.resultado[d]);
    if (!c) return null;
    resultado[d] = c;
  }
  const det = s.resultado.preguntas && s.resultado.preguntas.detalle;
  if (det && typeof det === 'object' && resultado.preguntas) {
    resultado.preguntas.detalle = {};
    for (const k of Object.keys(det)) if (/^[5-8]-[0-3]-\d{2}$/.test(k) && typeof det[k] === 'boolean') resultado.preguntas.detalle[k] = det[k];
  }
  return { id, curso, nivel: nivelDeCurso(curso), n, unidad, fecha, pct, resultado };
}

export const exportarSesiones = sesiones => PREFIJO + aBase64(JSON.stringify(sesiones.map(sanearSesion).filter(Boolean)));

export function importarSesiones(codigo) {
  const t = String(codigo || '').trim();
  if (t.indexOf(PREFIJO) !== 0) return { ok: false, error: 'No es un código de resultados del Modo estudio (empieza con CCE1:).' };
  let lista;
  try { lista = JSON.parse(deBase64(t.slice(PREFIJO.length))); } catch { return { ok: false, error: 'El código está incompleto o dañado.' }; }
  if (!Array.isArray(lista)) return { ok: false, error: 'El código está dañado.' };
  return { ok: true, sesiones: lista.map(sanearSesion).filter(Boolean) };
}

export function fusionarSesiones(existentes, nuevas) {
  const ids = new Set(existentes.map(s => s.id));
  const agregar = nuevas.filter(s => !ids.has(s.id) && ids.add(s.id));
  return { sesiones: existentes.concat(agregar).slice(-MAX_SESIONES), nuevas: agregar.length };
}

const dos = n => String(n).padStart(2, '0');
export function fechaCorta(iso) {
  const d = new Date(iso);
  return `${dos(d.getDate())}-${dos(d.getMonth() + 1)}-${d.getFullYear()}`;
}

export function csvCurso(sesiones, curso, unidad) {
  const filas = ['N° de lista;Intentos;Último %;Mejor %;Nivel;Última vez;Minijuegos'];
  for (const e of resumenCurso(sesiones, curso, unidad, null).estudiantes) {
    filas.push([e.n, e.intentos, e.ultimo === null ? '—' : e.ultimo, e.mejor === null ? '—' : e.mejor,
      e.nivel ? e.nivel.nombre : 'Sin evaluación', fechaCorta(e.fecha), e.minijuegos].join(';'));
  }
  return filas.join('\n');
}
