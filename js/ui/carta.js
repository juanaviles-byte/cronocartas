// Dibuja una carta al estilo de un TCG: marco de color según el tipo, ventana de
// ilustración, acciones con íconos de Saber, debilidad, retirada y el dato.
// Tamaños: mini (mano y mesa), normal (colección) y grande (detalle).
import { arteCarta, temaCarta, claveTema, iconoTipo } from './arte.js';
import { VENTAJA } from '../motor.js';
import { NOMBRE_DIMENSION } from '../mazos.js';
import { coleccion } from '../colecciones.js';
import { esc, pips } from '../html.js';

const DEBIL_ANTE = Object.fromEntries(Object.entries(VENTAJA).map(([a, b]) => [b, a]));
const ETIQUETA = { personaje: 'Personaje', acontecimiento: 'Acontecimiento', lugar: 'Lugar', aula: 'Aula · MBE' };
const NOMBRE_BUSQUEDA = { lugar: 'un Lugar', protagonista: 'un Protagonista', acontecimiento: 'un Acontecimiento', cualquiera: 'la carta que quieras' };

export const nombreDim = d => NOMBRE_DIMENSION[d] || d;

export function textoHabilidad(h) {
  if (!h) return '';
  switch (h.tipo) {
    case 'resistente': return `Recibe ${h.n} menos de daño.`;
    case 'fuerzaReserva': return `+${h.n} de daño por cada Protagonista en tu reserva.`;
    case 'sanador': return `Si es tu activo, recupera ${h.n} al inicio de tu turno.`;
    case 'inspirador': return 'Al entrar en juego, robas 1 carta.';
    case 'saberAlEntrar': return `Entra en juego con ${h.n || 1} de Saber.`;
    case 'contraataque': return `Si recibe daño y no cae, el atacante recibe ${h.n} (sin bajar de 10).`;
    case 'tenaz': return 'La primera vez que caería, queda con 10 de resistencia.';
    case 'legado': return `Si cae, tu próximo activo entra con +${h.n || 1} de Saber.`;
    case 'alianza': return `+${h.n} de daño por cada Protagonista de su misma dimensión en tu reserva.`;
    default: return '';
  }
}

// Texto para leer la carta en voz alta: lo mismo que dice el narrador grabado (nombre y dato), sin reglas.
export function textoParaLeer(c) {
  const nombre = String(c.nombre || '').replace(/[.\s]+$/, '');
  return c.dato ? nombre + '. ' + c.dato : nombre + '.';
}

// Cómo empieza la frase del respaldo, según lo que le falta al efecto principal.
const SI_NO = { anularLugar: 'Si no hay,', moverSaberTodo: 'Si no tienes Saber en la reserva,', moverSaber: 'Si no tienes Saber en la reserva,', bonusDanio: 'Si no,' };

export function textoEfecto(ef) {
  if (!ef) return '';
  if (Array.isArray(ef)) return ef.map(textoEfecto).join(' Luego, ').replace(/ Luego, (\w)/g, (m, l) => ` Luego, ${l.toLowerCase()}`);
  if (ef.respaldo) {
    const r = textoEfecto(ef.respaldo);
    return `${textoEfecto({ ...ef, respaldo: undefined })} ${SI_NO[ef.tipo] || 'Si no se puede,'} ${r.charAt(0).toLowerCase()}${r.slice(1)}`;
  }
  switch (ef.tipo) {
    case 'buscar': return `Mira las ${ef.n || 3} primeras cartas de tu mazo y toma ${NOMBRE_BUSQUEDA[ef.cartaTipo] || 'una carta'}. El resto va al fondo.`;
    case 'retiroGratis': return 'Cambia tu activo por un Protagonista de tu reserva, sin pagar retirada.';
    case 'saberExtra': return `Tu activo recibe ${ef.n || 1} de Saber extra.`;
    case 'curarTodos': return `Todos tus Protagonistas recuperan ${ef.n} de resistencia.`;
    case 'moverSaberTodo': return 'Pasa todo el Saber de un Protagonista de tu reserva a tu activo.';
    case 'robar': return `Roba ${ef.n} carta${ef.n > 1 ? 's' : ''}.`;
    case 'curar': return `Tu activo recupera ${ef.n} de resistencia.`;
    case 'proteger': return ef.n ? `El próximo ataque contra tu activo hace ${ef.n} menos de daño (hasta tu próximo turno).` : 'Tu activo no recibe daño hasta tu próximo turno.';
    case 'bonusDanio': return ef.dimension ? `Si tu activo es de ${nombreDim(ef.dimension)}, su próxima acción hace +${ef.n} de daño.` : `Tu próxima acción hace +${ef.n} de daño.`;
    case 'moverSaber': return 'Pasa 1 de Saber de tu reserva a tu activo.';
    case 'anularLugar': return 'Quita el Lugar en juego.';
    case 'robarPorReserva': return 'Roba 1 carta por cada Protagonista en tu reserva.';
    case 'buscarProtagonista': return `Mira las ${ef.n || 3} primeras cartas de tu mazo y toma un Protagonista. El resto va al fondo.`;
    case 'bonusDimension': return `Mientras esté en juego, los Protagonistas de ${nombreDim(ef.dimension)} hacen +${ef.n} de daño.`;
    case 'curaDimension': return `Mientras esté en juego, el activo de ${nombreDim(ef.dimension)} recupera ${ef.n} al inicio de su turno.`;
    case 'escudoDimension': return `Mientras esté en juego, los Protagonistas de ${nombreDim(ef.dimension)} reciben ${ef.n} menos de daño.`;
    case 'recuperar': return 'Toma a tu mano la última carta de tu descarte (que no sea otra que recupera).';
    case 'asedio': return `Cada Protagonista de la reserva rival recibe ${ef.n} de daño (sin bajar de 10).`;
    case 'debilitar': return `El próximo ataque del activo rival hace ${ef.n} menos de daño.`;
    case 'quitarSaber': return `El activo rival pierde ${ef.n || 1} de Saber.`;
    case 'saberReserva': return `Cada Protagonista de tu reserva recibe ${ef.n || 1} de Saber.`;
    case 'epidemia': return `Todos los Protagonistas en juego, tuyos y del rival, reciben ${ef.n} de daño (sin bajar de 10).`;
    case 'ciclo': return ef.a === 'noche' ? 'Cae la noche: las cartas de sombra hacen +10 de daño.' : 'Llega el día: las cartas de luz hacen +10 de daño.';
    default: return '';
  }
}

// Efecto de una acción, en pocas palabras (va bajo el nombre de la acción).
export function textoEfectoAccion(ef) {
  if (!ef) return '';
  if (Array.isArray(ef)) return ef.map(textoEfectoAccion).filter(Boolean).join(' y ');
  switch (ef.tipo) {
    case 'robar': return `roba ${ef.n}`;
    case 'curar': return `cura ${ef.n}`;
    case 'curarTodos': return `cura ${ef.n} a todos los tuyos`;
    case 'proteger': return ef.n ? `escudo de ${ef.n} hasta tu turno` : 'te protege hasta tu turno';
    case 'asedio': return `${ef.n} a cada uno de la reserva rival`;
    case 'debilitar': return `su próximo ataque hace −${ef.n}`;
    case 'quitarSaber': return `el rival pierde ${ef.n || 1} de Saber`;
    case 'saberReserva': return `+${ef.n || 1} de Saber a tu reserva`;
    default: return textoEfecto(ef).replace(/\.$/, '').toLowerCase();
  }
}

// Imágenes por código de carta (las registra datos.js al cargar un curso).
const IMAGENES = new Map();
export function registrarImagenes(mapa) {
  for (const [id, img] of Object.entries(mapa || {})) IMAGENES.set(id, img);
}

// Escenarios de mesa de las cartas Lugar (data/escenarios.json, los registra datos.js).
const ESCENARIOS = new Map();
export function registrarEscenarios(mapa) {
  for (const [id, ruta] of Object.entries(mapa || {})) ESCENARIOS.set(id, ruta);
}
export const escenarioCarta = carta => (carta && ESCENARIOS.get(carta.id)) || null;

// Ruta de la ilustración de una carta (la subida por el docente o la del juego), o null.
export const imagenCarta = carta => (carta && (carta.imagen || IMAGENES.get(carta.id))) || null;

function imagenDe(carta) {
  const img = imagenCarta(carta);
  return img ? `<img src="${esc(img)}" alt="">` : arteCarta(carta);
}

function miniaturaBase(carta) {
  if (!carta.evolucionaDe) return '';
  const base = { id: carta.evolucionaDe, tipo: 'protagonista', dimension: carta.baseDimension || carta.dimension, emblema: carta.baseEmblema || 'estrella' };
  return `<div class="miniatura-base" title="Viene de ${esc(carta.baseNombre || '')}">${imagenDe(base)}</div>`;
}

function aplicarTema(el, carta) {
  const t = temaCarta(carta);
  el.style.setProperty('--c', t.base);
  el.style.setProperty('--c-claro', t.claro);
  el.style.setProperty('--c-oscuro', t.oscuro);
  el.style.setProperty('--c-papel', t.papel);
  // Marco forjado del tipo (imagen con la ventana transparente), relativo a la página.
  el.style.setProperty('--marco', `url("${MARCOS}${claveTema(carta)}.webp")`);
}
const MARCOS = typeof location !== 'undefined' ? new URL('img/marcos/', location.href).href : 'img/marcos/';

// Cartas de una expansión: su colección y su fuerza (Lugar: la que favorece; Personaje: presencia
// sagrada; Acontecimiento: relato). El CSS dibuja con eso los marcos propios de cada fuerza,
// y con el arquetipo (si lo trae) usa la tipografía de esa cultura.
function clasesColeccion(c) {
  if (!c.coleccion) return '';
  const f = c.tipo === 'protagonista' ? c.dimension : c.tipo === 'lugar' ? c.efecto && c.efecto.dimension : c.tipo === 'personaje' ? 'sagrado' : 'relato';
  return ` col-${c.coleccion} fuerza-${f}${c.arquetipo ? ` arq-${c.arquetipo}` : ''}`;
}

// Clases de tamaño según el largo del texto: así nada se monta sobre nada.
// Las letras de cada arquetipo de la expansión son más anchas o más angostas: el largo se corrige.
const ANCHO_ARQ = { cristiana: 1.3, yokai: 1.2, nilo: 1.2, 'quinto-sol': 1.1, india: 1.1 };
// Estados de un Protagonista en la mesa (escudo, daño extra, debilitado): apilados para que ninguno tape a otro.
function sellosDe(inst) {
  if (!inst) return '';
  const s = [];
  if (inst.protegido) s.push(`<div class="sello">${inst.protegido === true ? 'Protegido' : `Escudo ${esc(inst.protegido)}`}</div>`);
  if (inst.bonus) s.push(`<div class="sello sello-bonus" title="Su próxima acción hace más daño">+${esc(inst.bonus)} de daño</div>`);
  if (inst.debil) s.push(`<div class="sello sello-debil" title="Su próximo ataque hace menos daño">−${esc(inst.debil)}</div>`);
  return s.length ? `<div class="sellos">${s.join('')}</div>` : '';
}

const claseNombre = (n, arq) => { const l = n.length * (ANCHO_ARQ[arq] || 1); return l <= 14 ? 'n1' : l <= 20 ? 'n2' : l <= 26 ? 'n3' : 'n4'; };
const claseCategoria = t => (t.length <= 10 ? 'k1' : 'k2');
const fraseDe = c => c.frase || (c.dato && c.dato.length > 80 ? c.dato.slice(0, 77).replace(/\s+\S*$/, '') + '…' : c.dato || '');
const ICONO_PERSONAJE_DERECHA = '1×';

export function renderCarta(carta, { tamano = 'normal', instancia = null, unidades = null } = {}) {
  const esProt = carta.tipo === 'protagonista';
  const res = carta.resistencia;
  const vida = instancia ? Math.max(0, res - instancia.danio) : res;
  const claveTipo = esProt ? carta.dimension : carta.tipo;
  // En una expansión, los Personajes son presencias sagradas (no combaten ni se dibujan como personas).
  const categoria = esProt ? nombreDim(carta.dimension) : carta.coleccion && carta.tipo === 'personaje' ? 'Presencia sagrada' : ETIQUETA[carta.tipo];

  const el = document.createElement('div');
  el.className = `carta carta-${tamano} tipo-${carta.tipo}${carta.comunidad ? ' comunidad' : ''}${clasesColeccion(carta)}`;
  aplicarTema(el, carta);

  if (tamano === 'mini') {
    el.innerHTML = `
      <div class="m-ventana">${imagenDe(carta)}</div>
      <div class="m-disco">${iconoTipo(claveTipo, 40)}</div>
      ${esProt ? `<div class="m-res${instancia && instancia.danio ? ' herido' : ''}">${esc(vida)}</div>` : ''}
      ${carta.evolucionaDe ? '<div class="etapa">2</div>' : ''}
      ${esProt && instancia ? `<div class="mini-saber${instancia.saber ? '' : ' cero'}" title="Saber"><span class="pip"></span><b>${esc(instancia.saber)}</b></div>` : ''}
      ${sellosDe(instancia)}
      <div class="m-banda">
        ${carta.habilidad ? '<span class="m-hab" title="Tiene habilidad">◆</span>' : ''}
        <span class="m-nombre">${esc(carta.nombre)}</span>
        ${esProt && instancia && instancia.danio ? `<span class="barra"><span style="width:${(vida / res) * 100}%"></span></span>` : ''}
      </div>`;
    return el;
  }

  // Recuadro de texto (pergamino)
  const partes = [];
  if (carta.evolucionaDe && carta.baseNombre) partes.push(`<div class="t-evo">Evoluciona de ${esc(carta.baseNombre)}</div>`);
  if (carta.habilidad) partes.push(`<div class="t-linea"><b>${esc(carta.habilidad.nombre)}.</b> ${esc(textoHabilidad(carta.habilidad))}</div>`);
  if (esProt) {
    partes.push(carta.acciones.map(a => `<div class="t-accion"><span class="t-costo">${pips(a.costo)}</span><span class="t-an">${esc(a.nombre)}${a.efecto ? `<small class="t-aef">${esc(textoEfectoAccion(a.efecto))}</small>` : ''}</span><b>${esc(a.danio)}</b></div>`).join(''));
  } else {
    const rotulo = carta.tipo !== 'personaje' ? 'Efecto.' : carta.coleccion ? 'Presencia sagrada.' : 'Personaje.';
    partes.push(`<div class="t-linea"><b>${rotulo}</b> ${esc(carta.texto || textoEfecto(carta.efecto))}</div>`);
  }
  const conex = (carta.conexiones || []).filter(x => x.causaNombre).map(x => esc(x.causaNombre));
  if (conex.length) partes.push(`<div class="t-conexion"><b>Conexión:</b> ${conex.join(' o ')} → +1 Saber</div>`);
  // Cada renglón ocupa espacio aunque sea corto: se suman letras y renglones.
  const renglones = (carta.evolucionaDe ? 1 : 0) + (carta.habilidad ? 1 : 0) + (esProt ? carta.acciones.length + carta.acciones.filter(a => a.efecto).length : 1) + (conex.length ? 1 : 0);
  const largoTexto = partes.join('').replace(/<[^>]+>/g, '').length + renglones * 12;
  const claseTexto = renglones >= 5 ? 'tx4' : largoTexto <= 90 ? 'tx1' : largoTexto <= 120 ? 'tx2' : 'tx3';

  const unidad = carta.unidad && unidades ? unidades[carta.unidad - 1] : null;
  const claseN = claseNombre(carta.nombre, carta.arquetipo);   // n1–n4 según el largo del nombre
  const col = carta.coleccion ? coleccion(carta.coleccion) : null;   // carta de una expansión
  const refPie = carta.oa || (carta.mbe ? 'MBE ' + carta.mbe.dominio + '·' + carta.mbe.estandar : '') || carta.zona || '';
  const pie = esProt
    ? `<span>Débil ${iconoTipo(DEBIL_ANTE[carta.dimension], 14)}×2 · Retirada ${carta.retirada === 0 ? 'libre' : pips(carta.retirada != null ? carta.retirada : 1)}</span><span>${esc(carta.oa || carta.zona || '')}</span>`
    : `<span>${esc(carta.id || '')}</span><span>${esc(refPie)}</span>`;
  const sello = carta.curso ? `${esc(carta.curso)}°` : carta.mbe ? esc(carta.mbe.dominio) : col ? esc(col.sigla) : '';

  const tarjeta = `
    <div class="myl">
      <div class="myl-arte">${imagenDe(carta)}</div>
      <div class="myl-disco">${iconoTipo(claveTipo, 64)}</div>
      <div class="myl-cat ${claseCategoria(categoria)}">${esc(categoria)}</div>
      ${esProt ? `<div class="myl-res">${esc(vida)}${instancia && instancia.danio ? `<small>/${esc(res)}</small>` : ''}</div>`
               : carta.tipo === 'personaje' ? `<div class="myl-res myl-res-pj" title="1 por turno">${ICONO_PERSONAJE_DERECHA}</div>` : ''}
      ${carta.evolucionaDe ? '<div class="myl-etapa">Etapa 2</div>' : ''}
      ${esProt && instancia ? `<div class="myl-saber" title="Saber"><span class="pip"></span><b>${esc(instancia.saber)}</b></div>` : ''}
      <div class="myl-nombre ${claseN}"><span>${esc(carta.nombre)}</span></div>
      <div class="myl-frase">${esc(fraseDe(carta))}</div>
      ${sello ? `<div class="myl-sello">${sello}</div>` : ''}
      <div class="myl-texto ${claseTexto}">${partes.join('')}</div>
      <div class="myl-pie">${pie}</div>
      ${carta.comunidad ? `<div class="myl-autor">★ ${esc(carta.autor || 'Estudiante')}</div>` : ''}
    </div>`;

  if (tamano !== 'grande') { el.innerHTML = tarjeta; return el; }

  // Grande: la carta y, debajo, el dato completo (el que no cabe sobre la imagen).
  el.innerHTML = tarjeta;
  const envoltura = document.createElement('div');
  envoltura.className = 'carta-grande-envoltura';
  envoltura.appendChild(el);
  const ficha = document.createElement('div');
  ficha.className = 'ficha-dato';
  ficha.innerHTML = `<small>${esc(carta.etiquetaDato || (col ? col.etiquetaDato : 'Dato histórico'))}</small><p>${esc(carta.dato)}</p>
    <div class="ficha-ref">${col ? `${esc(carta.zona || '')} · ${esc(col.nombre)}` : ''}${carta.curso ? `${esc(carta.curso)}° básico` : ''}${unidad ? ` · Unidad ${esc(carta.unidad)}: ${esc(unidad)}` : ''}${carta.oa ? ` · ${esc(carta.oa)}` : ''}${carta.mbe ? `Marco para la Buena Enseñanza · Dominio ${esc(carta.mbe.dominio)} · Estándar ${esc(carta.mbe.estandar)}: ${esc(carta.mbe.nombre)}` : ''}</div>`;
  envoltura.appendChild(ficha);
  return envoltura;
}
