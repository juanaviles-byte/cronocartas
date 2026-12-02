// Ajustes compartidos por el inicio y el menú de la partida: los tres canales de sonido y La Cronista.
import { canalActivo, ponerCanal, sonidos } from './sonido.js';
import { almacen, CLAVES } from '../almacen.js';

const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

// Un interruptor accesible: botón con role="switch" y aria-checked.
function interruptor(titulo, detalle, activo, alCambiar) {
  const b = h('button', `interruptor${activo ? ' activo' : ''}`, `<span class="interruptor-texto"><b>${titulo}</b>${detalle ? `<small>${detalle}</small>` : ''}</span><i class="interruptor-pista" aria-hidden="true"></i>`);
  b.type = 'button';
  b.setAttribute('role', 'switch');
  b.setAttribute('aria-checked', String(activo));
  b.onclick = () => {
    activo = !activo;
    b.classList.toggle('activo', activo);
    b.setAttribute('aria-checked', String(activo));
    alCambiar(activo);
    sonidos.toque();
  };
  return b;
}

/**
 * @param {object} op
 *   cronista            true/false: muestra el interruptor de La Cronista; null: no se muestra (tutorial)
 *   alCambiarCronista   se llama con el nuevo valor (ya guardado)
 *   alCambiarSonido     se llama tras cambiar un canal (para refrescar el ambiente)
 */
export function panelAjustes({ cronista = null, alCambiarCronista = () => {}, alCambiarSonido = () => {} } = {}) {
  const leer = () => almacen.leer(CLAVES.ajustes, {}) || {};
  const a = leer();
  const caja = h('section', 'ajustes-juego');
  caja.setAttribute('aria-label', 'Ajustes');
  caja.appendChild(h('h3', '', 'Sonido'));
  for (const [canal, titulo, detalle] of [
    ['musica', 'Música', 'Temas y ambientes de los escenarios'],
    ['efectos', 'Efectos', 'Sonidos de las cartas y vibración'],
    ['voces', 'Voces', 'La Cronista y los Personajes hablan'],
  ]) {
    caja.appendChild(interruptor(titulo, detalle, canalActivo(a, canal), v => { ponerCanal(canal, v); alCambiarSonido(canal, v); }));
  }
  if (cronista !== null) {
    caja.appendChild(h('h3', '', 'Ayuda'));
    caja.appendChild(interruptor('La Cronista', 'Consejos durante la partida', !!cronista, v => {
      almacen.guardar(CLAVES.ajustes, { ...leer(), cronista: v });
      alCambiarCronista(v);
    }));
  }
  return caja;
}

// Ventana de ajustes para el inicio (fuera de una partida).
export function abrirAjustes({ alCambiarSonido = () => {} } = {}) {
  if (document.querySelector('.capa-ajustes')) return;
  sonidos.abrir();
  const capa = h('div', 'capa capa-ajustes');
  const panel = h('div', 'panel-aviso menu-partida panel-ajustes');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Ajustes');
  panel.appendChild(h('div', 'titulo-sabias', 'Ajustes'));
  panel.appendChild(panelAjustes({ cronista: (almacen.leer(CLAVES.ajustes, {}) || {}).cronista !== false, alCambiarSonido }));
  const listo = h('button', 'boton-principal', 'Listo');
  const cerrar = () => { capa.remove(); sonidos.cerrar(); };
  listo.onclick = cerrar;
  capa.onclick = ev => { if (ev.target === capa) cerrar(); };
  panel.appendChild(listo);
  capa.appendChild(panel);
  document.body.appendChild(capa);
  listo.focus({ preventScroll: true });
}
