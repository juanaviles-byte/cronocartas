import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { canalActivo } from '../js/ui/sonido.js';

test('tres canales de sonido; los nuevos siguen al interruptor antiguo si nunca se tocaron', () => {
  assert.equal(canalActivo({}, 'musica'), true);
  assert.equal(canalActivo({ sonido: false }, 'musica'), false);   // quien había silenciado todo, sigue en silencio
  assert.equal(canalActivo({ sonido: false }, 'voces'), false);
  assert.equal(canalActivo({ sonido: false, musica: true }, 'musica'), true);
  assert.equal(canalActivo({ sonido: true, voces: false }, 'voces'), false);
  assert.equal(canalActivo({ musica: false }, 'efectos'), true);
});

test('la música (ambientes) y las voces automáticas usan su propio canal', () => {
  assert.match(readFileSync('js/ui/ambiente.js', 'utf8'), /crearAmbiente\(\{ activo: musicaActiva \}\)/);
  const mesa = readFileSync('js/ui/mesa.js', 'utf8');
  assert.match(mesa, /vocesActivas\(\) \? hablarPersonaje/);
  assert.match(mesa, /rutaCronista\(globo\.audio \|\| globo\.clave\) && vocesActivas\(\)/);
});

test('sonido y La Cronista pasan al menú: la franja central solo tiene la ronda y el menú', () => {
  const mesa = readFileSync('js/ui/mesa.js', 'utf8');
  assert.doesNotMatch(mesa, /h\('button', 'boton-sonido'/);
  assert.doesNotMatch(mesa, /h\('button', `boton-guia/);
  assert.match(mesa, /panelAjustes\(\{/);
  const app = readFileSync('js/ui/app.js', 'utf8');
  assert.match(app, /abrirAjustes\(/);
  const aj = readFileSync('js/ui/ajustes.js', 'utf8');
  for (const t of ['Música', 'Efectos', 'Voces', 'La Cronista']) assert.match(aj, new RegExp(t));
  assert.match(aj, /setAttribute\('role', 'switch'\)/);
});
