// Modo estudio: material por unidad, armado de la sesión, corrección, retroalimentación y bitácora docente.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearRng } from '../js/rng.js';
import {
  CURSOS_POR_DEFECTO, nivelDeCurso, armarSesion, corregirPregunta, corregirOrdenados, corregirConceptos,
  puntaje, nivelLogro, retroalimentacion, registrarSesion, MAX_SESIONES, resumenCurso,
  exportarSesiones, importarSesiones, fusionarSesiones, csvCurso,
  MINIJUEGOS, minijuegosDe, armarMinijuego, corregirAntesDespues, diferenciaAnios, corregirClasificar, retroMinijuego, registrarPractica,
} from '../js/estudio.js';

const banco = c => JSON.parse(readFileSync(new URL(`../data/estudio-${c}.json`, import.meta.url), 'utf8'));
const mazo = c => JSON.parse(readFileSync(new URL(`../data/mazo-${c}.json`, import.meta.url), 'utf8'));

test('material: cada nivel trae sus 4 unidades del juego, en orden y con el nombre del mazo', () => {
  for (const c of [5, 6, 7, 8]) {
    const b = banco(c);
    assert.equal(b.curso, c);
    assert.deepEqual(b.unidades.map(u => u.unidad), [0, 1, 2, 3]);
    assert.deepEqual(b.unidades.map(u => u.nombre), mazo(c).unidades);
  }
});

test('material: preguntas bien formadas, con id único, retroalimentación y página del texto', () => {
  const ids = new Set();
  for (const c of [5, 6, 7, 8]) {
    for (const u of banco(c).unidades) {
      assert.ok(u.preguntas.length >= 10, `${c}-${u.unidad}: pocas preguntas`);
      assert.match(u.texto, /p[aá]ginas/);
      for (const q of u.preguntas) {
        assert.ok(!ids.has(q.id), `id repetido ${q.id}`);
        ids.add(q.id);
        assert.match(q.id, new RegExp(`^${c}-${u.unidad}-\\d{2}$`));
        assert.ok(q.pregunta.length > 10 && q.explica.length > 10, q.id);
        assert.ok(Number.isInteger(q.pag) && q.pag > 0, q.id);
        if (q.tipo === 'vf') assert.equal(typeof q.correcta, 'boolean', q.id);
        else {
          assert.equal(q.tipo, 'opcion', q.id);
          assert.equal(q.opciones.length, 4, q.id);
          assert.equal(new Set(q.opciones).size, 4, `${q.id}: opciones repetidas`);
          assert.ok(q.correcta >= 0 && q.correcta < 4, q.id);
        }
      }
    }
  }
});

test('material: hitos con año, conceptos sin repetir y secuencias de al menos 3 pasos', () => {
  for (const c of [5, 6, 7, 8]) {
    for (const u of banco(c).unidades) {
      for (const h of u.hitos) assert.ok(Number.isInteger(h.anio) && h.texto, `${c}-${u.unidad} ${h.texto}`);
      assert.ok(u.conceptos.length >= 5, `${c}-${u.unidad}: pocos conceptos`);
      assert.equal(new Set(u.conceptos.map(x => x.termino)).size, u.conceptos.length);
      assert.equal(new Set(u.conceptos.map(x => x.definicion)).size, u.conceptos.length);
      for (const s of u.secuencias) assert.ok(s.items.length >= 3 && s.titulo);
      // Cada unidad tiene al menos un desafío para ordenar (línea de tiempo o secuencia).
      assert.ok(u.hitos.length >= 4 || u.secuencias.length, `${c}-${u.unidad}: nada que ordenar`);
    }
  }
});

test('cursos por defecto de la escuela y nivel de cada uno', () => {
  assert.deepEqual(CURSOS_POR_DEFECTO.map(c => c.id), ['5°A', '6°A', '6°B', '7°A', '8°A', '8°B']);
  assert.ok(CURSOS_POR_DEFECTO.every(c => c.estudiantes === 40));
  assert.equal(nivelDeCurso('6°B'), 6);
  assert.equal(nivelDeCurso('8° A'), 8);
  assert.equal(nivelDeCurso('xx'), null);
});

test('la sesión arma preguntas, línea de tiempo, conceptos y orden según lo que tenga la unidad', () => {
  const u = banco(7).unidades[1];   // Antigüedad clásica: tiene hitos y secuencia
  const s = armarSesion(u, crearRng(3));
  assert.deepEqual(s.desafios.map(d => d.tipo), ['preguntas', 'linea', 'conceptos', 'orden']);
  const [p, l, k, o] = s.desafios;
  assert.equal(p.preguntas.length, 8);
  assert.equal(new Set(p.preguntas.map(q => q.id)).size, 8);
  // Las opciones se barajan, pero se recuerda qué índice original muestra cada botón.
  for (const q of p.preguntas.filter(x => x.tipo === 'opcion')) assert.deepEqual([...q.orden].sort(), [0, 1, 2, 3]);
  assert.equal(l.hitos.length, 5);
  assert.equal(new Set(l.hitos.map(h => h.anio)).size, 5, 'años distintos para que el orden sea único');
  assert.equal(k.pares.length, 5);
  assert.deepEqual([...k.definiciones].sort(), k.pares.map(x => x.definicion).sort());
  assert.deepEqual([...o.items].sort(), [...o.correcto].sort());
});

test('unidad sin hitos: no hay línea de tiempo; misma semilla, misma sesión', () => {
  const u = banco(5).unidades[2];   // zonas naturales
  const a = armarSesion(u, crearRng(9)), b = armarSesion(u, crearRng(9));
  assert.deepEqual(a.desafios.map(d => d.tipo), ['preguntas', 'conceptos', 'orden']);
  assert.deepEqual(a, b);
});

test('corregir: opción por índice original, verdadero/falso, orden por posiciones y conceptos por pares', () => {
  assert.equal(corregirPregunta({ tipo: 'opcion', correcta: 0 }, 0), true);
  assert.equal(corregirPregunta({ tipo: 'opcion', correcta: 0 }, 2), false);
  assert.equal(corregirPregunta({ tipo: 'vf', correcta: false }, false), true);
  assert.equal(corregirPregunta({ tipo: 'vf', correcta: false }, true), false);
  assert.deepEqual(corregirOrdenados(['a', 'b', 'c', 'd'], ['a', 'c', 'b', 'd']), { ok: 2, total: 4 });
  const pares = [{ termino: 'Polis', definicion: 'Ciudad' }, { termino: 'Imperio', definicion: 'Dominio' }];
  assert.deepEqual(corregirConceptos(pares, { Polis: 'Ciudad', Imperio: 'Ciudad' }), { ok: 1, total: 2 });
});

test('puntaje y nivel: la segunda oportunidad no cambia el porcentaje', () => {
  const r = { preguntas: { ok: 6, total: 8 }, linea: { ok: 5, total: 5 }, conceptos: { ok: 3, total: 5 }, orden: { ok: 2, total: 2 }, segunda: { ok: 2, total: 2 } };
  assert.equal(puntaje(r), 80);
  assert.equal(nivelLogro(80).id, 'logrado');
  assert.equal(nivelLogro(79).id, 'medio');
  assert.equal(nivelLogro(60).id, 'medio');
  assert.equal(nivelLogro(59).id, 'porLograr');
  assert.equal(nivelLogro(59).nombre, 'Por lograr');
});

test('retroalimentación: fortalezas, qué repasar con página (sin repetir) y consejo', () => {
  const u = banco(5).unidades[0];
  const [a, b, c] = u.preguntas;
  const r = {
    preguntas: { ok: 5, total: 8, detalle: { [a.id]: false, [b.id]: false, [c.id]: false } },
    linea: { ok: 5, total: 5 }, conceptos: { ok: 2, total: 5 },
  };
  const f = retroalimentacion(r, u);
  assert.equal(f.pct, Math.round(100 * 12 / 18));
  assert.equal(f.nivel.id, 'medio');
  assert.ok(f.fortalezas.some(t => /línea de tiempo/i.test(t)));
  assert.ok(f.repasar.length >= 1 && f.repasar.length <= 4);
  assert.ok(f.repasar.every(x => x.pag && x.tema));
  assert.equal(new Set(f.repasar.map(x => x.pag)).size, f.repasar.length);
  assert.match(f.consejo, /concepto/i);
});

test('registrar sesiones: se agregan con id y se guardan solo las últimas', () => {
  let e = { ajustes: {}, sesiones: [] };
  e = registrarSesion(e, { curso: '7°A', n: 12, unidad: 1, resultado: { preguntas: { ok: 8, total: 8 } } }, new Date('2026-12-01T12:00:00Z'));
  assert.equal(e.sesiones.length, 1);
  const s = e.sesiones[0];
  assert.ok(s.id && s.fecha && s.nivel === 7 && s.pct === 100);
  const lleno = { ajustes: {}, sesiones: Array.from({ length: MAX_SESIONES }, (_, i) => ({ id: 'x' + i })) };
  const despues = registrarSesion(lleno, { curso: '5°A', n: 1, unidad: 0, resultado: { preguntas: { ok: 0, total: 8 } } });
  assert.equal(despues.sesiones.length, MAX_SESIONES);
  assert.equal(despues.sesiones[0].id, 'x1');
});

test('bitácora del curso: por número de lista, preguntas difíciles y quiénes están por lograr', () => {
  const u = banco(7).unidades[1];
  const q1 = u.preguntas[0].id, q2 = u.preguntas[1].id;
  const ses = (n, pct, det, fecha) => ({ id: `${n}-${fecha}`, curso: '7°A', nivel: 7, n, unidad: 1, fecha, pct,
    resultado: { preguntas: { ok: 0, total: 2, detalle: det } } });
  const sesiones = [
    ses(3, 40, { [q1]: false, [q2]: true }, '2026-12-01T10:00:00Z'),
    ses(3, 90, { [q1]: true, [q2]: true }, '2026-12-02T10:00:00Z'),
    ses(5, 50, { [q1]: false, [q2]: false }, '2026-12-01T10:00:00Z'),
    { ...ses(9, 100, {}, '2026-12-01T10:00:00Z'), curso: '8°A' },
  ];
  const r = resumenCurso(sesiones, '7°A', 1, u);
  assert.deepEqual(r.estudiantes.map(e => e.n), [3, 5]);
  const e3 = r.estudiantes[0];
  assert.deepEqual([e3.intentos, e3.ultimo, e3.mejor, e3.nivel.id], [2, 90, 90, 'logrado']);
  assert.deepEqual(r.porLograr, [5]);
  assert.equal(r.preguntasDificiles[0].id, q1);
  assert.equal(r.preguntasDificiles[0].logro, 33);
  assert.ok(r.preguntasDificiles[0].pag);
  assert.match(r.consejo, /reforzar|repasar/i);
});

test('exportar e importar sesiones entre tablets, sin duplicar', () => {
  const a = [{ id: 'a1', curso: '6°B', nivel: 6, n: 4, unidad: 2, fecha: '2026-12-01T10:00:00Z', pct: 75,
    resultado: { preguntas: { ok: 6, total: 8, detalle: { '6-2-01': true } } } }];
  const codigo = exportarSesiones(a);
  assert.match(codigo, /^CCE1:/);
  const r = importarSesiones(codigo);
  assert.equal(r.ok, true);
  assert.deepEqual(r.sesiones, a);
  assert.equal(importarSesiones('hola').ok, false);
  assert.equal(importarSesiones('CCE1:@@@').ok, false);
  const { sesiones, nuevas } = fusionarSesiones(a, [...r.sesiones, { ...a[0], id: 'b2' }]);
  assert.equal(nuevas, 1);
  assert.deepEqual(sesiones.map(s => s.id), ['a1', 'b2']);
});

test('importar descarta sesiones dañadas o con datos de más (nada de nombres)', () => {
  const codigo = exportarSesiones([
    { id: 'ok', curso: '5°A', nivel: 5, n: 2, unidad: 0, fecha: '2026-12-01T10:00:00Z', pct: 50, nombre: 'Ana',
      resultado: { preguntas: { ok: 4, total: 8, detalle: {} } } },
    { id: 'mal', curso: '5°A', n: 'dos', unidad: 0 },
  ]);
  const r = importarSesiones(codigo);
  assert.equal(r.sesiones.length, 1);
  assert.equal('nombre' in r.sesiones[0], false);
});

test('planilla CSV del curso: una fila por número de lista', () => {
  const s = { id: 'a', curso: '6°A', nivel: 6, n: 7, unidad: 0, fecha: '2026-12-01T10:00:00Z', pct: 62, resultado: { preguntas: { ok: 5, total: 8 } } };
  const csv = csvCurso([s], '6°A', 0).split('\n');
  assert.equal(csv[0], 'N° de lista;Intentos;Último %;Mejor %;Nivel;Última vez;Minijuegos');
  assert.equal(csv[1], '7;1;62;62;Medianamente logrado;01-12-2026;0');
});

// ---------- Minijuegos para reforzar ----------

test('material de minijuegos: 5 causas y al menos una clasificación por unidad, sin repetir', () => {
  for (const c of [5, 6, 7, 8]) {
    for (const u of banco(c).unidades) {
      const id = `${c}-${u.unidad}`;
      assert.ok(u.causas.length >= 5, id);
      for (const x of u.causas) assert.ok(x.causa && x.consecuencia && x.explica, id);
      assert.equal(new Set(u.causas.map(x => x.consecuencia)).size, u.causas.length, `${id}: consecuencias repetidas`);
      assert.ok(u.clasificar.length >= 1, id);
      for (const k of u.clasificar) {
        assert.ok(k.titulo && k.grupos.length >= 2 && k.grupos.length <= 3, id);
        const items = k.grupos.flatMap(g => g.items);
        assert.ok(items.length >= 6, `${id}: pocos elementos para clasificar`);
        assert.equal(new Set(items).size, items.length, `${id}: elemento en dos grupos`);
      }
    }
  }
});

test('cada unidad ofrece minijuegos según su material', () => {
  assert.deepEqual(MINIJUEGOS.map(m => m.id), ['causas', 'antesDespues', 'clasificar', 'linea', 'conceptos', 'orden']);
  assert.deepEqual(minijuegosDe(banco(7).unidades[1]), ['causas', 'antesDespues', 'clasificar', 'linea', 'conceptos', 'orden']);
  // Zonas naturales: sin hitos, no hay ¿antes o después? ni línea de tiempo.
  assert.deepEqual(minijuegosDe(banco(5).unidades[2]), ['causas', 'clasificar', 'conceptos', 'orden']);
});

test('causa y consecuencia: 4 pares con su explicación y las consecuencias barajadas', () => {
  const d = armarMinijuego(banco(6).unidades[0], 'causas', crearRng(2));
  assert.equal(d.tipo, 'causas');
  assert.equal(d.pares.length, 4);
  assert.ok(d.pares.every(p => p.termino && p.definicion && p.explica));
  assert.deepEqual([...d.definiciones].sort(), d.pares.map(p => p.definicion).sort());
  assert.deepEqual(corregirConceptos(d.pares, Object.fromEntries(d.pares.map(p => [p.termino, p.definicion]))), { ok: 4, total: 4 });
});

test('¿antes o después?: 6 rondas de dos hechos con años distintos', () => {
  const d = armarMinijuego(banco(7).unidades[1], 'antesDespues', crearRng(5));
  assert.equal(d.rondas.length, 6);
  for (const [a, b] of d.rondas) assert.notEqual(a.anio, b.anio);
  const [a, b] = d.rondas[0];
  const primero = a.anio < b.anio ? 0 : 1;
  assert.equal(corregirAntesDespues(d.rondas[0], primero), true);
  assert.equal(corregirAntesDespues(d.rondas[0], 1 - primero), false);
});

test('diferencia de años sin año cero: de 27 a.C. a 14 d.C. hay 40 años', () => {
  assert.equal(diferenciaAnios(-27, 14), 40);
  assert.equal(diferenciaAnios(1810, 1818), 8);
  assert.equal(diferenciaAnios(-508, -404), 104);
});

test('clasificar: todos los elementos de un conjunto, barajados, y corrección por elemento', () => {
  const u = banco(5).unidades[2];
  const d = armarMinijuego(u, 'clasificar', crearRng(1));
  const k = u.clasificar.find(x => x.titulo === d.titulo);
  assert.deepEqual(d.grupos, k.grupos.map(g => g.nombre));
  assert.equal(d.items.length, k.grupos.flatMap(g => g.items).length);
  const it = d.items[0];
  assert.equal(corregirClasificar(it, it.grupo), true);
  assert.equal(corregirClasificar(it, d.grupos.find(g => g !== it.grupo)), false);
});

test('los desafíos de la evaluación también se juegan sueltos', () => {
  const u = banco(8).unidades[2];
  assert.equal(armarMinijuego(u, 'linea', crearRng(4)).tipo, 'linea');
  assert.equal(armarMinijuego(u, 'conceptos', crearRng(4)).tipo, 'conceptos');
  assert.equal(armarMinijuego(banco(8).unidades[3], 'orden', crearRng(4)).tipo, 'orden');
  assert.equal(armarMinijuego(banco(5).unidades[2], 'antesDespues', crearRng(4)), null);
});

test('retroalimentación del minijuego: específica y con una estrategia, sin elogios vacíos', () => {
  const a = retroMinijuego('antesDespues', { ok: 3, total: 6, fallas: [[{ anio: -500 }, { anio: -100 }]] });
  assert.match(a.consejo, /a\. ?C\./);
  const b = retroMinijuego('antesDespues', { ok: 3, total: 6, fallas: [[{ anio: 1810 }, { anio: 1818 }]] });
  assert.doesNotMatch(b.consejo, /a\. ?C\./);
  const c = retroMinijuego('causas', { ok: 4, total: 4, fallas: [] });
  assert.match(c.texto, /4 de 4/);
  for (const r of [a, b, c]) assert.doesNotMatch(r.texto + r.consejo, /excelente|genial|eres/i);
});

test('práctica con minijuegos: se registra aparte y no cambia el logro de la evaluación', () => {
  const u = banco(7).unidades[1];
  let e = { ajustes: {}, sesiones: [] };
  e = registrarSesion(e, { curso: '7°A', n: 4, unidad: 1, resultado: { preguntas: { ok: 4, total: 8 } } }, new Date('2026-12-01T10:00:00Z'));
  e = registrarPractica(e, { curso: '7°A', n: 4, unidad: 1, juego: 'causas', ok: 4, total: 4 }, new Date('2026-12-01T11:00:00Z'));
  e = registrarPractica(e, { curso: '7°A', n: 9, unidad: 1, juego: 'clasificar', ok: 5, total: 8 }, new Date('2026-12-01T11:00:00Z'));
  const p = e.sesiones[1];
  assert.deepEqual([p.tipo, p.juego, p.pct, p.nivel], ['practica', 'causas', 100, 7]);
  const r = resumenCurso(e.sesiones, '7°A', 1, u);
  assert.deepEqual(r.estudiantes.map(x => [x.n, x.intentos, x.ultimo, x.minijuegos]), [[4, 1, 50, 1], [9, 0, null, 1]]);
  assert.equal(r.estudiantes[1].nivel, null);
  assert.deepEqual(r.minijuegos.map(m => [m.juego, m.veces, m.logro]), [['causas', 1, 100], ['clasificar', 1, 63]]);
  const csv = csvCurso(e.sesiones, '7°A', 1).split('\n');
  assert.equal(csv[2], '9;0;—;—;Sin evaluación;01-12-2026;1');
  // Viajan entre tablets.
  const imp = importarSesiones(exportarSesiones(e.sesiones));
  assert.equal(imp.sesiones.length, 3);
  assert.equal(imp.sesiones[2].juego, 'clasificar');
});
