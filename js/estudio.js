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

  const elegidos = [], anios = new Set();
  for (const h of barajar(u.hitos || [], rng)) {
    if (elegidos.length >= hitos) break;
    if (!anios.has(h.anio)) { anios.add(h.anio); elegidos.push(h); }
  }
  if (elegidos.length >= 4) {
    const correcto = elegidos.slice().sort((a, b) => a.anio - b.anio);
    const textos = correcto.map(h => h.texto);
    const mostrados = desordenar(textos, rng);
    desafios.push({ tipo: 'linea', hitos: mostrados.map(t => correcto.find(h => h.texto === t)), correcto: textos });
  }

  if ((u.conceptos || []).length >= 3) {
    const pares = barajar(u.conceptos, rng).slice(0, conceptos);
    desafios.push({ tipo: 'conceptos', pares, definiciones: barajar(pares.map(p => p.definicion), rng) });
  }

  if ((u.secuencias || []).length) {
    const s = u.secuencias[Math.floor(rng.siguiente() * u.secuencias.length)];
    desafios.push({ tipo: 'orden', titulo: s.titulo, items: desordenar(s.items, rng), correcto: s.items.slice() });
  }
  return { desafios };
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
  const del = sesiones.filter(s => s.curso === curso && s.unidad === unidad)
    .slice().sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0));
  const porN = new Map();
  for (const s of del) {
    if (!porN.has(s.n)) porN.set(s.n, []);
    porN.get(s.n).push(s);
  }
  const estudiantes = [...porN.keys()].sort((a, b) => a - b).map(n => {
    const lista = porN.get(n), ultima = lista[lista.length - 1];
    return {
      n, intentos: lista.length, ultimo: ultima.pct, mejor: Math.max(...lista.map(s => s.pct)),
      nivel: nivelLogro(ultima.pct), fecha: ultima.fecha, sesion: ultima,
    };
  });
  const porLograr = estudiantes.filter(e => e.nivel.id === 'porLograr').map(e => e.n);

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
  if (!partes.length) partes.push(estudiantes.length ? 'El curso va bien en esta unidad.' : 'Todavía no hay sesiones de este curso en esta unidad.');
  return { estudiantes, porLograr, preguntasDificiles, consejo: partes.join(' ') };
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
  const filas = ['N° de lista;Intentos;Último %;Mejor %;Nivel;Última vez'];
  for (const e of resumenCurso(sesiones, curso, unidad, null).estudiantes) {
    filas.push([e.n, e.intentos, e.ultimo, e.mejor, e.nivel.nombre, fechaCorta(e.fecha)].join(';'));
  }
  return filas.join('\n');
}
