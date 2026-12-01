// Modo estudio (pantallas del estudiante): curso → número de lista → unidad → desafíos → resultado.
// La lógica (armar, corregir, retroalimentar) está en ../estudio.js.
import { almacen, CLAVES } from '../almacen.js';
import { crearRng } from '../rng.js';
import { esc } from '../html.js';
import { sonidos } from './sonido.js';
import { textoAnio } from './tiempo.js';
import {
  CURSOS_POR_DEFECTO, nivelDeCurso, armarSesion, corregirPregunta, corregirOrdenados, corregirConceptos,
  retroalimentacion, registrarSesion,
  MINIJUEGOS, minijuegosDe, armarMinijuego, corregirAntesDespues, corregirClasificar, diferenciaAnios, retroMinijuego, registrarPractica,
} from '../estudio.js';

const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
// Chrome 74 (tablets del colegio) no tiene replaceChildren.
const vaciar = el => { while (el.firstChild) el.removeChild(el.firstChild); };
// Que la retroalimentación y su botón queden a la vista en pantallas bajas.
const verAbajo = el => { try { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch { /* sin efecto */ } };
const boton = (texto, cls, fn) => { const b = h('button', cls, texto); b.type = 'button'; if (fn) b.onclick = fn; return b; };

export const leerEstudio = () => {
  const e = almacen.leer(CLAVES.estudio, null);
  return { ajustes: (e && e.ajustes) || {}, sesiones: (e && Array.isArray(e.sesiones)) ? e.sesiones : [] };
};
export const cursosDe = est => (est.ajustes.cursos && est.ajustes.cursos.length ? est.ajustes.cursos : CURSOS_POR_DEFECTO);

const bancos = {};
export function cargarBanco(nivel) {
  if (!bancos[nivel]) bancos[nivel] = fetch(`data/estudio-${nivel}.json`).then(r => { if (!r.ok) throw new Error('No se pudo cargar el material de estudio.'); return r.json(); });
  return bancos[nivel];
}

const NOMBRE_DESAFIO = { preguntas: 'Preguntas', linea: 'Línea de tiempo', conceptos: 'Conceptos', orden: 'Ordenar', segunda: 'Segunda oportunidad' };

export async function vistaEstudio({ volver }) {
  const v = h('div', 'pantalla estudio forjada');
  const cab = h('header', 'forjada-cabecera');
  const titulos = h('div', 'forjada-titulos');
  const titulo = h('h1', '', 'Modo estudio');
  const quienCab = h('p', 'quien-cab', '');
  titulos.append(volver, titulo, quienCab);
  const logo = h('img', 'forjada-logo');
  logo.src = 'img/logo.webp'; logo.alt = ''; logo.width = 1400; logo.height = 973;
  cab.append(titulos, logo);
  const cuerpo = h('main', 'estudio-cuerpo');
  v.append(cab, cuerpo);
  const quien = texto => { quienCab.textContent = texto || ''; };
  // Cada pantalla va en un panel con el marco del tema, como en Nueva partida.
  const panel = (cls, titulo2, ...nodos) => {
    const g = h('section', `grupo ${cls || ''}`);
    if (titulo2) g.appendChild(h('h2', '', titulo2));
    nodos.forEach(n => g.appendChild(n));
    return g;
  };

  const poner = (...nodos) => {
    vaciar(cuerpo);
    nodos.forEach(n => cuerpo.appendChild(n));
    v.scrollTop = 0;
    try { window.scrollTo(0, 0); } catch { /* sin efecto */ }
  };

  // ---- 1. Curso ----
  function pasoCurso() {
    const est = leerEstudio();
    quien('');
    const grilla = h('div', 'opciones cursos estudio-cursos');
    for (const c of cursosDe(est)) {
      const nivel = nivelDeCurso(c.id);
      grilla.appendChild(boton(`<b>${esc(c.id)}</b><span>${nivel}° básico</span>`, `opcion curso-${nivel}`, () => { sonidos.toque(); pasoNumero(c); }));
    }
    poner(panel('', '¿En qué curso estás?',
      h('p', 'estudio-intro', 'Repasa una unidad con preguntas y desafíos cortos. Tus resultados le llegan a tu profesor o profesora.'), grilla));
  }

  // ---- 2. Número de lista ----
  function pasoNumero(curso) {
    quien(curso.id);
    const grilla = h('div', 'estudio-numeros');
    for (let n = 1; n <= (curso.estudiantes || 40); n++) {
      grilla.appendChild(boton(`<b>${n}</b>`, 'opcion numero-lista', () => { sonidos.toque(); pasoConfirmar(curso, n); }));
    }
    poner(panel('', `${esc(curso.id)} · Toca tu número de lista`, grilla, boton('Cambiar de curso', 'enlace', pasoCurso)));
  }

  // ---- 3. ¿Eres tú? ----
  function pasoConfirmar(curso, n) {
    const caja = panel('estudio-confirmar', '');
    caja.insertAdjacentHTML('beforeend', `<p class="quien"><span>N.º</span>${n}<small>${esc(curso.id)}</small></p><p class="pregunta-quien">¿Eres tú?</p>`);
    const si = boton('Sí, soy yo', 'boton-forjado', () => { sonidos.confirmar(); pasoUnidad({ curso: curso.id, n }); });
    const no = boton('<b>No, cambiar número</b>', 'opcion', () => pasoNumero(curso));
    const fila = h('div', 'fila-botones');
    fila.append(no, si);
    caja.appendChild(fila);
    poner(caja);
    si.focus();
  }

  const ponerQuien = q => quien(`N.º ${q.n} · ${q.curso}`);

  // ---- 4. Unidad ----
  async function pasoUnidad(quien) {
    const nivel = nivelDeCurso(quien.curso);
    const banco = await cargarBanco(nivel);
    const est = leerEstudio();
    const fija = est.ajustes.unidadFija && est.ajustes.unidadFija[quien.curso];
    ponerQuien(quien);
    if (Number.isInteger(fija) && banco.unidades[fija]) { pasoModo(quien, banco.unidades[fija]); return; }
    const lista = h('div', 'estudio-unidades');
    for (const u of banco.unidades) {
      const b = boton(`<b>U${u.unidad + 1} · ${esc(u.nombre)}</b><small>${esc(u.texto)}</small>`, 'opcion-tablero', () => { sonidos.toque(); pasoModo(quien, u); });
      b.style.backgroundImage = `url("img/tableros/T-${nivel}-${u.unidad + 1}.jpg")`;
      lista.appendChild(b);
    }
    poner(panel('', '¿Qué unidad vas a estudiar?', lista, boton('No soy yo: volver', 'enlace', pasoCurso)));
  }

  // ---- 4b. ¿Evaluación o minijuegos? ----
  function pasoModo(quien, u) {
    ponerQuien(quien);
    const evaluar = boton('<b>Evaluación de la unidad</b><span>Preguntas y desafíos · unos 10 minutos · queda en la bitácora</span>', 'opcion modo-evaluar',
      () => { sonidos.toque(); sesion(quien, u); });
    const grilla = h('div', 'estudio-minijuegos');
    for (const id of minijuegosDe(u)) {
      const m = MINIJUEGOS.find(x => x.id === id);
      grilla.appendChild(boton(`<b>${esc(m.nombre)}</b><span>${esc(m.detalle)}</span>`, `opcion minijuego-${id}`, () => { sonidos.toque(); minijuego(quien, u, id); }));
    }
    const fija = leerEstudio().ajustes.unidadFija;
    const nodos = [evaluar, h('h2', 'sub-estudio', 'Minijuegos para reforzar'), grilla];
    if (!(fija && Number.isInteger(fija[quien.curso]))) nodos.push(boton('Cambiar de unidad', 'enlace', () => pasoUnidad(quien)));
    poner(panel('', esc(u.nombre), ...nodos));
  }

  // ---- Minijuego suelto: se juega, se registra como práctica y se muestra una retroalimentación breve ----
  async function minijuego(quien, u, id) {
    const rng = crearRng(((Date.now() % 1e9) ^ Math.floor(Math.random() * 1e9)) >>> 0);
    const d = armarMinijuego(u, id, rng);
    const m = MINIJUEGOS.find(x => x.id === id);
    const marco = h('section', 'grupo desafio');
    const arriba = h('div', 'desafio-arriba');
    const barra = h('ol', 'pasos-estudio');
    barra.appendChild(h('li', 'actual', esc(m.nombre)));
    arriba.append(barra, h('p', 'unidad-estudio', esc(u.nombre)));
    marco.appendChild(arriba);
    poner(marco);
    let r;
    if (id === 'causas') r = await unir(marco, d, { titulo: 'Une cada causa con su consecuencia', explicar: true });
    else if (id === 'conceptos') r = await unir(marco, d);
    else if (id === 'linea') {
      r = await ordenar(marco, {
        titulo: 'Ordena del más antiguo al más reciente', items: d.hitos.map(x => x.texto), correcto: d.correcto,
        etiqueta: t => { const x = d.hitos.find(y => y.texto === t); return x ? textoAnio({ anio: x.anio }) : ''; }, extremos: ['Más antiguo', 'Más reciente'],
      });
    } else if (id === 'orden') r = await ordenar(marco, { titulo: d.titulo, items: d.items, correcto: d.correcto, extremos: ['Primero', 'Último'] });
    else if (id === 'antesDespues') r = await antesDespues(marco, d);
    else if (id === 'clasificar') r = await clasificar(marco, d);
    const g = almacen.guardar(CLAVES.estudio, registrarPractica(leerEstudio(), { curso: quien.curso, n: quien.n, unidad: u.unidad, juego: id, ok: r.ok, total: r.total }));
    const f = retroMinijuego(id, r);
    const caja = panel('resultado-estudio resultado-minijuego', esc(m.nombre));
    caja.insertAdjacentHTML('beforeend', `<div class="logro"><b>${r.ok}/${r.total}</b></div><p class="consejo">${esc(f.texto)} ${esc(f.consejo)}</p>` +
      (g.ok ? '' : '<p class="aviso-error">No se pudo guardar en esta tablet (memoria llena o bloqueada).</p>'));
    const fila = h('div', 'fila-botones');
    fila.append(
      boton('<b>Jugar de nuevo</b>', 'opcion', () => minijuego(quien, u, id)),
      boton('<b>Otro minijuego</b>', 'opcion', () => pasoModo(quien, u)),
      boton('Terminé: que pase el siguiente', 'boton-forjado', () => siguienteEstudiante(quien)));
    caja.appendChild(fila);
    poner(caja);
  }

  function siguienteEstudiante(quien) {
    sonidos.toque();
    const c = cursosDe(leerEstudio()).find(x => x.id === quien.curso);
    if (c) pasoNumero(c); else pasoCurso();
  }

  // ¿Antes o después?: dos hechos; se toca el que ocurrió primero.
  function antesDespues(marco, d) {
    return new Promise(listo => {
      const zona = h('div', 'zona-antes');
      marco.appendChild(zona);
      let i = 0, ok = 0, racha = 0;
      const fallas = [];
      function ronda() {
        vaciar(zona);
        const par = d.rondas[i];
        zona.appendChild(h('p', 'contador', `Ronda ${i + 1} de ${d.rondas.length}${racha > 1 ? ` · racha de ${racha}` : ''}`));
        zona.appendChild(h('h2', 'enunciado', '¿Qué ocurrió primero?'));
        const fila = h('div', 'par-hechos');
        const botones = par.map((x, k) => {
          const b = boton(`<b>${esc(x.texto)}</b><span class="anio-oculto"></span>`, 'opcion hecho', () => elegir(k));
          fila.appendChild(b);
          return b;
        });
        zona.appendChild(fila);
        const retro = h('div', 'retro-estudio');
        retro.setAttribute('aria-live', 'polite');
        zona.appendChild(retro);
        function elegir(k) {
          const bien = corregirAntesDespues(par, k);
          if (bien) { ok++; racha++; sonidos.confirmar(); } else { racha = 0; fallas.push(par); sonidos.error(); }
          const primero = par[0].anio < par[1].anio ? 0 : 1;
          botones.forEach((b, j) => {
            b.disabled = true;
            b.querySelector('.anio-oculto').textContent = textoAnio({ anio: par[j].anio });
            if (j === primero) b.classList.add('bien');
            else if (j === k) b.classList.add('mal');
          });
          const n = diferenciaAnios(par[0].anio, par[1].anio);
          retro.className = `retro-estudio ${bien ? 'bien' : 'mal'}`;
          retro.innerHTML = `<b>${bien ? 'Correcto.' : 'No.'}</b> «${esc(par[primero].texto)}» ocurrió ${n === 1 ? 'un año' : `${n.toLocaleString('es-CL')} años`} antes.`;
          const ultima = i === d.rondas.length - 1;
          const sig = boton(ultima ? 'Continuar' : 'Siguiente', 'boton-forjado', () => {
            if (ultima) listo({ ok, total: d.rondas.length, fallas });
            else { i++; ronda(); }
          });
          retro.appendChild(sig);
          sig.focus({ preventScroll: true });
          verAbajo(retro);
        }
      }
      ronda();
    });
  }

  // Clasificar: un elemento a la vez; se toca el grupo donde va.
  function clasificar(marco, d) {
    return new Promise(listo => {
      const zona = h('div', 'zona-clasificar');
      marco.appendChild(zona);
      zona.appendChild(h('h2', 'enunciado', esc(d.titulo)));
      const contador = h('p', 'contador', '');
      const actual = h('div', 'elemento-actual');
      const grupos = h('div', `grupos-clasificar g${d.grupos.length}`);
      const retro = h('div', 'retro-estudio');
      retro.setAttribute('aria-live', 'polite');
      zona.append(contador, actual, grupos, retro);
      const listas = {};
      const bGrupos = d.grupos.map(nombre => {
        const col = h('div', 'grupo-clasificar');
        const b = boton(`<b>${esc(nombre)}</b>`, 'opcion destino', () => elegir(nombre));
        const ul = h('ul', 'elementos-grupo');
        listas[nombre] = ul;
        col.append(b, ul);
        grupos.appendChild(col);
        return b;
      });
      let i = 0, ok = 0;
      function mostrar() {
        contador.textContent = `Elemento ${i + 1} de ${d.items.length}`;
        actual.innerHTML = `<b>${esc(d.items[i].texto)}</b>`;
        retro.className = 'retro-estudio vacio';
        retro.innerHTML = '';
        bGrupos.forEach(b => { b.disabled = false; });
      }
      function avanzar() {
        if (i === d.items.length - 1) listo({ ok, total: d.items.length });
        else { i++; mostrar(); }
      }
      function elegir(nombre) {
        const it = d.items[i];
        const bien = corregirClasificar(it, nombre);
        bGrupos.forEach(b => { b.disabled = true; });
        listas[it.grupo].appendChild(h('li', bien ? 'bien' : 'mal', esc(it.texto)));
        if (bien) { ok++; sonidos.confirmar(); setTimeout(avanzar, 550); return; }
        sonidos.error();
        retro.className = 'retro-estudio mal';
        retro.innerHTML = `<b>No.</b> «${esc(it.texto)}» va en «${esc(it.grupo)}».`;
        const sig = boton(i === d.items.length - 1 ? 'Continuar' : 'Siguiente', 'boton-forjado', avanzar);
        retro.appendChild(sig);
        sig.focus({ preventScroll: true });
        verAbajo(retro);
      }
      mostrar();
    });
  }

  // ---- 5. La sesión ----
  async function sesion(quien, u) {
    const rng = crearRng(((Date.now() % 1e9) ^ Math.floor(Math.random() * 1e9)) >>> 0);
    const s = armarSesion(u, rng);
    const pasos = s.desafios.map(d => d.tipo);
    const resultado = {};
    let fallas = [];
    for (let i = 0; i < s.desafios.length; i++) {
      const d = s.desafios[i];
      const marco = encabezado(pasos, i, u.nombre);
      if (d.tipo === 'preguntas') {
        const r = await preguntas(marco, d.preguntas, false);
        resultado.preguntas = { ok: r.ok, total: r.total, detalle: r.detalle };
        fallas = d.preguntas.filter(q => r.detalle[q.id] === false);
      } else if (d.tipo === 'linea') {
        resultado.linea = await ordenar(marco, {
          titulo: 'Ordena del más antiguo al más reciente', items: d.hitos.map(x => x.texto), correcto: d.correcto,
          etiqueta: t => { const x = d.hitos.find(y => y.texto === t); return x ? textoAnio({ anio: x.anio }) : ''; },
          extremos: ['Más antiguo', 'Más reciente'],
        });
      } else if (d.tipo === 'conceptos') {
        resultado.conceptos = await unir(marco, d);
      } else if (d.tipo === 'orden') {
        resultado.orden = await ordenar(marco, { titulo: d.titulo, items: d.items, correcto: d.correcto, extremos: ['Primero', 'Último'] });
      }
    }
    if (fallas.length) {
      const marco = encabezado(pasos.concat(['segunda']), pasos.length, u.nombre);
      const r = await preguntas(marco, fallas.map(q => (q.tipo === 'opcion' ? { ...q, orden: q.orden.slice().reverse() } : q)), true);
      resultado.segunda = { ok: r.ok, total: r.total };
    }
    final(quien, u, resultado);
  }

  // Barra de pasos arriba de cada desafío.
  function encabezado(pasos, actual, unidad) {
    const marco = h('section', 'grupo desafio');
    const barra = h('ol', 'pasos-estudio');
    barra.setAttribute('aria-label', `Paso ${actual + 1} de ${pasos.length}`);
    pasos.forEach((p, i) => barra.appendChild(h('li', i < actual ? 'hecho' : i === actual ? 'actual' : '', esc(NOMBRE_DESAFIO[p]))));
    const arriba = h('div', 'desafio-arriba');
    arriba.append(barra, h('p', 'unidad-estudio', esc(unidad)));
    marco.appendChild(arriba);
    poner(marco);
    return marco;
  }

  // Preguntas de a una, con retroalimentación inmediata.
  function preguntas(marco, lista, segunda) {
    return new Promise(listo => {
      const detalle = {};
      let ok = 0, i = 0;
      const zona = h('div', 'zona-pregunta');
      marco.appendChild(zona);
      if (segunda) marco.insertBefore(h('p', 'aviso-segunda', 'Vuelve a intentar las preguntas que fallaste. Esta ronda no cambia tu porcentaje.'), zona);
      function mostrar() {
        const q = lista[i];
        vaciar(zona);
        zona.appendChild(h('p', 'contador', `Pregunta ${i + 1} de ${lista.length}`));
        zona.appendChild(h('h2', 'enunciado', esc(q.pregunta)));
        const ops = h('div', q.tipo === 'vf' ? 'opciones-estudio vf' : 'opciones-estudio');
        const valores = q.tipo === 'vf' ? [true, false] : q.orden;
        const botones = valores.map(val => {
          const texto = q.tipo === 'vf' ? (val ? 'Verdadero' : 'Falso') : q.opciones[val];
          const b = boton(`<b>${esc(texto)}</b>`, 'opcion opcion-estudio', () => responder(val, b));
          b.dataset.valor = String(val);
          return b;
        });
        botones.forEach(b => ops.appendChild(b));
        zona.appendChild(ops);
        const retro = h('div', 'retro-estudio');
        retro.setAttribute('aria-live', 'polite');
        zona.appendChild(retro);

        function responder(val, b) {
          const bien = corregirPregunta(q, val);
          detalle[q.id] = bien;
          if (bien) { ok++; sonidos.confirmar(); } else sonidos.error();
          botones.forEach(x => { x.disabled = true; if (x.dataset.valor === String(q.correcta)) x.classList.add('bien'); });
          if (!bien) b.classList.add('mal');
          retro.className = `retro-estudio ${bien ? 'bien' : 'mal'}`;
          retro.innerHTML = `<b>${bien ? '¡Correcto!' : 'No es correcto.'}</b> ${esc(q.explica)} <span class="pag">Texto, p. ${q.pag}</span>`;
          const ultima = i === lista.length - 1;
          const sig = boton(ultima ? 'Continuar' : 'Siguiente', 'boton-forjado', () => {
            if (ultima) listo({ ok, total: lista.length, detalle });
            else { i++; mostrar(); }
          });
          retro.appendChild(sig);
          sig.focus({ preventScroll: true });
          verAbajo(retro);
        }
      }
      mostrar();
    });
  }

  // Ordenar tocando: cada ficha va a la primera ranura libre; tocar una ranura la devuelve.
  function ordenar(marco, { titulo: t, items, correcto, etiqueta, extremos }) {
    return new Promise(listo => {
      const zona = h('div', 'zona-ordenar');
      zona.appendChild(h('h2', 'enunciado', esc(t)));
      const ranuras = h('ol', 'ranuras');
      const puestos = correcto.map(() => null);
      const fichas = h('div', 'fichas-orden');
      const revisar = boton('Revisar', 'boton-forjado', null);
      revisar.disabled = true;
      const lis = correcto.map((_, k) => {
        const li = h('li', 'ranura vacia');
        li.innerHTML = `<span class="num">${k + 1}</span><span class="txt">${k === 0 ? esc(extremos[0]) : k === correcto.length - 1 ? esc(extremos[1]) : ''}</span>`;
        li.onclick = () => {
          if (revisar.dataset.hecho || puestos[k] === null) return;
          sonidos.toque();
          const f = fichasPorTexto.get(puestos[k]);
          f.hidden = false;
          puestos[k] = null;
          pintar();
        };
        ranuras.appendChild(li);
        return li;
      });
      const fichasPorTexto = new Map();
      for (const it of items) {
        const f = boton(`<b>${esc(it)}</b>`, 'opcion ficha-orden', () => {
          const k = puestos.indexOf(null);
          if (k < 0) return;
          sonidos.toque();
          puestos[k] = it;
          f.hidden = true;
          pintar();
        });
        fichasPorTexto.set(it, f);
        fichas.appendChild(f);
      }
      function pintar() {
        lis.forEach((li, k) => {
          const lleno = puestos[k] !== null;
          li.className = `ranura${lleno ? ' llena' : ' vacia'}`;
          li.querySelector('.txt').textContent = lleno ? puestos[k] : k === 0 ? extremos[0] : k === correcto.length - 1 ? extremos[1] : '';
        });
        revisar.disabled = puestos.indexOf(null) >= 0;
      }
      revisar.onclick = () => {
        revisar.dataset.hecho = '1';
        const r = corregirOrdenados(correcto, puestos);
        (r.ok === r.total ? sonidos.confirmar : sonidos.error)();
        lis.forEach((li, k) => {
          const bien = puestos[k] === correcto[k];
          li.classList.add(bien ? 'bien' : 'mal');
          if (etiqueta) li.insertAdjacentHTML('beforeend', `<span class="anio">${esc(etiqueta(puestos[k]))}</span>`);
        });
        const retro = h('div', `retro-estudio ${r.ok === r.total ? 'bien' : 'mal'}`);
        retro.innerHTML = r.ok === r.total
          ? `<b>${r.ok} de ${r.total} en su lugar.</b>`
          : `<b>${r.ok} de ${r.total} en su lugar.</b> El orden correcto es: ${correcto.map(x => esc(x) + (etiqueta ? ` (${esc(etiqueta(x))})` : '')).join(' → ')}.`;
        retro.appendChild(boton('Continuar', 'boton-forjado', () => listo(r)));
        revisar.replaceWith(retro);
        verAbajo(retro);
      };
      zona.append(ranuras, fichas, revisar);
      marco.appendChild(zona);
    });
  }

  // Unir conceptos con su definición: tocar un concepto y luego su definición.
  function unir(marco, d, { titulo: t = 'Une cada concepto con su definición', explicar = false } = {}) {
    return new Promise(listo => {
      const zona = h('div', `zona-unir${explicar ? ' causas' : ''}`);
      zona.appendChild(h('h2', 'enunciado', esc(t)));
      const cols = h('div', 'columnas-unir');
      const izq = h('div', 'col-terminos'), der = h('div', 'col-definiciones');
      izq.appendChild(h('h3', 'titulo-col', explicar ? 'Causas' : 'Conceptos'));
      der.appendChild(h('h3', 'titulo-col', explicar ? 'Consecuencias' : 'Definiciones'));
      cols.append(izq, der);
      const asign = {};
      let elegido = null;
      const revisar = boton('Revisar', 'boton-forjado', null);
      revisar.disabled = true;
      const bTer = new Map(), bDef = new Map();
      const numero = t => d.pares.findIndex(p => p.termino === t) + 1;
      for (const p of d.pares) {
        const b = boton(`<i class="marca"></i><b>${esc(p.termino)}</b>`, 'opcion concepto', () => {
          if (revisar.dataset.hecho) return;
          sonidos.toque();
          if (asign[p.termino]) { delete asign[p.termino]; elegido = null; }
          else elegido = elegido === p.termino ? null : p.termino;
          pintar();
        });
        bTer.set(p.termino, b);
        izq.appendChild(b);
      }
      for (const def of d.definiciones) {
        const b = boton(`<i class="marca"></i><b>${esc(def)}</b>`, 'opcion definicion', () => {
          if (revisar.dataset.hecho || !elegido) return;
          sonidos.toque();
          for (const t of Object.keys(asign)) if (asign[t] === def) delete asign[t];
          asign[elegido] = def;
          elegido = null;
          pintar();
        });
        bDef.set(def, b);
        der.appendChild(b);
      }
      function pintar() {
        for (const [t, b] of bTer) {
          b.classList.toggle('elegido', elegido === t);
          b.classList.toggle('unido', !!asign[t]);
          b.querySelector('.marca').textContent = asign[t] ? String(numero(t)) : '';
        }
        for (const [def, b] of bDef) {
          const t = Object.keys(asign).find(x => asign[x] === def);
          b.classList.toggle('unido', !!t);
          b.classList.toggle('esperando', !!elegido && !t);
          b.querySelector('.marca').textContent = t ? String(numero(t)) : '';
        }
        revisar.disabled = Object.keys(asign).length < d.pares.length;
      }
      revisar.onclick = () => {
        revisar.dataset.hecho = '1';
        const r = corregirConceptos(d.pares, asign);
        (r.ok === r.total ? sonidos.confirmar : sonidos.error)();
        for (const p of d.pares) {
          const bien = asign[p.termino] === p.definicion;
          const b = bTer.get(p.termino);
          b.classList.add(bien ? 'bien' : 'mal');
          if (!bien) b.insertAdjacentHTML('beforeend', `<small>${explicar ? '→ ' : ''}${esc(p.definicion)}${explicar && p.explica ? `. ${esc(p.explica)}` : ''}</small>`);
          b.disabled = true;
        }
        for (const b of bDef.values()) b.disabled = true;
        const retro = h('div', `retro-estudio ${r.ok === r.total ? 'bien' : 'mal'}`);
        retro.innerHTML = r.ok === r.total ? `<b>${r.ok} de ${r.total} bien unidos.</b>`
          : `<b>${r.ok} de ${r.total} bien unidos.</b> ${explicar ? 'Bajo cada causa con error está su consecuencia y por qué.' : 'Bajo cada concepto con error está su definición correcta.'}`;
        retro.appendChild(boton('Continuar', 'boton-forjado', () => listo(r)));
        revisar.replaceWith(retro);
        verAbajo(retro);
      };
      zona.append(cols, revisar);
      marco.appendChild(zona);
    });
  }

  // ---- 6. Resultado: se guarda y se muestra la retroalimentación ----
  function final(quien, u, resultado) {
    const est = leerEstudio();
    const nuevo = registrarSesion(est, { curso: quien.curso, n: quien.n, unidad: u.unidad, resultado });
    const g = almacen.guardar(CLAVES.estudio, nuevo);
    const f = retroalimentacion(resultado, u);
    const caja = h('section', `grupo resultado-estudio nivel-${f.nivel.id}`);
    caja.innerHTML = `
      <p class="unidad-estudio">${esc(u.nombre)}</p>
      <div class="logro"><b>${f.pct}%</b><span>${esc(f.nivel.nombre)}</span></div>
      ${f.fortalezas.length ? `<h2>Lo que dominas</h2><ul>${f.fortalezas.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${f.repasar.length ? `<h2>Para repasar en tu texto</h2><ul class="repasar">${f.repasar.map(x => `<li><b>p. ${x.pag}</b> ${esc(x.tema)}</li>`).join('')}</ul>` : ''}
      ${resultado.segunda ? `<p class="nota-segunda">En la segunda oportunidad corregiste ${resultado.segunda.ok} de ${resultado.segunda.total}.</p>` : ''}
      <p class="consejo">${esc(f.consejo)}</p>
      ${g.ok ? '' : '<p class="aviso-error">No se pudo guardar el resultado en esta tablet (memoria llena o bloqueada). Avísale a tu profesor o profesora.</p>'}`;
    const fila = h('div', 'fila-botones');
    const otraVez = boton('<b>Reforzar con minijuegos</b>', 'opcion', () => pasoModo(quien, u));
    const siguiente = boton('Terminé: que pase el siguiente', 'boton-forjado', () => siguienteEstudiante(quien));
    fila.append(otraVez, siguiente);
    caja.appendChild(fila);
    ponerQuien(quien);
    poner(caja);
  }

  pasoCurso();
  return v;
}
