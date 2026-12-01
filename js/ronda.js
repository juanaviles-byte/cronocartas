// Ronda de ventajas que muestra el uroboros de la mesa: qué tipo es fuerte (y débil) contra cuál.
// Sale del mismo mapa de ventajas del motor; las razones de Historia van aquí y las de cada
// expansión son las frases de sus fuerzas (js/colecciones.js).
import { VENTAJA, DIMENSIONES } from './motor.js';
import { COLECCIONES } from './colecciones.js';
import { NOMBRE_DIMENSION } from './mazos.js';

const POR_QUE_HISTORIA = {
  Politica: 'Las leyes y los gobiernos ordenan cómo se produce y se reparte la riqueza.',
  Economia: 'El trabajo y la riqueza cambian la forma en que vive y se organiza la sociedad.',
  Sociedad: 'Las personas y los grupos crean, mantienen y transforman la cultura.',
  Cultura: 'Las ideas, creencias y técnicas cambian la forma de ocupar y usar el territorio.',
  Territorio: 'El territorio y sus recursos condicionan quién tiene el poder y cómo gobierna.',
};

const RONDAS = [
  { id: 'historia', nombre: 'Historia', dimensiones: DIMENSIONES, porque: d => POR_QUE_HISTORIA[d] },
  ...COLECCIONES.map(c => ({ id: c.id, nombre: c.nombre, dimensiones: Object.keys(c.fuerzas), porque: d => c.fuerzas[d].frase })),
];

// Orden de la serpiente: se parte de la primera y se sigue a quién le gana cada una.
function orden(dims) {
  const out = [dims[0]];
  while (out.length < dims.length) out.push(VENTAJA[out[out.length - 1]]);
  return out;
}

export function rondasDe(presentes) {
  return RONDAS.filter(r => r.dimensiones.some(d => presentes.includes(d))).map(r => {
    const o = orden(r.dimensiones);
    return {
      id: r.id, nombre: r.nombre, orden: o,
      tipos: o.map((d, i) => ({ id: d, nombre: NOMBRE_DIMENSION[d] || d, fuerteContra: o[(i + 1) % o.length],
        debilFrente: o[(i + o.length - 1) % o.length], porque: r.porque(d) || '' })),
    };
  });
}

export function rondasDePartida(e) {
  const dims = new Set();
  const ver = x => { const c = x && (x.carta || x); if (c && c.dimension) dims.add(c.dimension); };
  for (const j of Object.values(e.jugadores)) {
    ver(j.activo);
    for (const z of ['mazo', 'mano', 'reserva', 'descarte']) (j[z] || []).forEach(ver);
  }
  return rondasDe([...dims]);
}
