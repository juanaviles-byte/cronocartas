// Uroboros de la mesa: la ronda de ventajas (y debilidades) de los tipos que hay en la partida.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VENTAJA } from '../js/motor.js';
import { rondasDe, rondasDePartida } from '../js/ronda.js';

test('Historia: las cinco dimensiones en orden de la serpiente, cada una fuerte contra la siguiente', () => {
  const [r] = rondasDe(['Cultura', 'Politica']);
  assert.equal(r.id, 'historia');
  assert.deepEqual(r.orden, ['Politica', 'Economia', 'Sociedad', 'Cultura', 'Territorio']);
  r.orden.forEach((d, i) => assert.equal(VENTAJA[d], r.orden[(i + 1) % r.orden.length]));
  for (const t of r.tipos) {
    assert.equal(t.fuerteContra, VENTAJA[t.id]);
    assert.equal(VENTAJA[t.debilFrente], t.id);
    assert.ok(t.porque.length > 10, t.id);
  }
});

test('una expansión muestra su propia ronda, con la frase de cada fuerza', () => {
  const [r] = rondasDe(['Mar']);
  assert.equal(r.id, 'fin-del-mundo');
  assert.equal(r.orden.length, 4);
  assert.equal(r.tipos.find(t => t.id === 'Mar').fuerteContra, 'CieloViento');
  assert.match(r.tipos.find(t => t.id === 'Mar').porque, /bruma/);
});

test('curso contra expansión: dos rondas', () => {
  assert.deepEqual(rondasDe(['Politica', 'Mar']).map(r => r.id), ['historia', 'fin-del-mundo']);
});

test('lee los tipos de todas las cartas de la partida', () => {
  const c = d => ({ carta: { tipo: 'protagonista', dimension: d } });
  const j = (zona, d) => ({ mazo: [], mano: [], activo: null, reserva: [], descarte: [], [zona]: zona === 'activo' ? c(d) : [c(d)] });
  const e = { jugadores: { A: j('mazo', 'Economia'), B: j('activo', 'Jade') } };
  assert.deepEqual(rondasDePartida(e).map(r => r.id), ['historia', 'ocaso-de-los-dioses']);
});

test('la mesa tiene el botón del uroboros que abre la ronda', () => {
  const m = readFileSync('js/ui/mesa.js', 'utf8');
  assert.match(m, /boton-uroboros/);
  assert.match(m, /abrirRonda/);
});
