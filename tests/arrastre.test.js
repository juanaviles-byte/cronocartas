import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Con ilustraciones <img>, el mouse inicia el arrastre nativo de imagen y cancela el arrastre del juego.
test('el arrastre de cartas bloquea el arrastre nativo de imágenes', () => {
  const js = readFileSync('js/ui/arrastre.js', 'utf8');
  assert.match(js, /addEventListener\('dragstart',\s*ev\s*=>\s*ev\.preventDefault\(\)\)/);
  const css = readFileSync('css/estilos.css', 'utf8');
  assert.match(css, /\.carta img\s*\{[^}]*-webkit-user-drag:\s*none/);
});

// Soltar una carta sobre la mano (o un poco alrededor) la devuelve sin jugarla.
test('la mano es zona de cancelar al arrastrar', async () => {
  const { dentroDe } = await import('../js/ui/arrastre.js');
  const r = { left: 100, top: 500, right: 700, bottom: 640 };
  assert.equal(dentroDe(r, 400, 560), true);
  assert.equal(dentroDe(r, 400, 492, 12), true);    // borde ampliado sobre la mano
  assert.equal(dentroDe(r, 400, 470, 12), false);   // ya en la mesa
  assert.equal(dentroDe(null, 1, 1), false);
  const js = readFileSync('js/ui/arrastre.js', 'utf8');
  assert.match(js, /const nuevo = cancela \? null/);
  assert.match(js, /classList\.toggle\('zona-cancelar'/);
  assert.match(js, /Suelta para cancelar/);
});
