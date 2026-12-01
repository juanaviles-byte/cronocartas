// Panel docente → «Modo estudio»: bitácora por curso y unidad, consejos, planilla, pasar resultados
// entre tablets y ajustes de cursos. Solo números de lista: nunca nombres.
import { almacen, CLAVES } from '../almacen.js';
import { esc } from '../html.js';
import { confirmar } from './confirmar.js';
import { leerEstudio, cursosDe, cargarBanco } from './estudio.js';
import {
  nivelDeCurso, resumenCurso, retroalimentacion, exportarSesiones, importarSesiones, fusionarSesiones, csvCurso, fechaCorta,
} from '../estudio.js';

const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const boton = (texto, cls, fn) => { const b = h('button', cls, texto); b.type = 'button'; if (fn) b.onclick = fn; return b; };

let cursoSel = null, unidadSel = 0;

async function copiarDe(area, msg) {
  if (!area.value) return;
  try { await navigator.clipboard.writeText(area.value); msg.textContent = 'Copiado.'; }
  catch { area.focus(); area.select(); msg.textContent = 'Selecciona el texto y cópialo manteniendo presionado.'; }
}

export async function bitacoraEstudio(zona) {
  const pintar = () => { zona.innerHTML = ''; bitacoraEstudio(zona); };
  const est = leerEstudio();
  const cursos = cursosDe(est);
  if (!cursoSel || !cursos.some(c => c.id === cursoSel)) cursoSel = cursos[0].id;
  const banco = await cargarBanco(nivelDeCurso(cursoSel));
  const u = banco.unidades[unidadSel] || banco.unidades[0];

  zona.appendChild(h('p', 'nota', 'Resultados del Modo estudio guardados en esta tablet. Los estudiantes se identifican solo por curso y número de lista.'));

  // Curso y unidad
  const selCurso = h('div', 'opciones');
  for (const c of cursos) {
    selCurso.appendChild(boton(esc(c.id), `opcion chica${c.id === cursoSel ? ' elegida' : ''}`, () => { cursoSel = c.id; pintar(); }));
  }
  const selUnidad = h('div', 'opciones');
  for (const x of banco.unidades) {
    selUnidad.appendChild(boton(`${x.unidad + 1}. ${esc(x.nombre)}`, `opcion chica${x.unidad === u.unidad ? ' elegida' : ''}`, () => { unidadSel = x.unidad; pintar(); }));
  }
  zona.append(selCurso, selUnidad);

  // Unidad fija para el curso
  const fija = est.ajustes.unidadFija && est.ajustes.unidadFija[cursoSel];
  const filaFija = h('div', 'fila-fija');
  const esFija = fija === u.unidad;
  filaFija.appendChild(h('span', 'nota', esFija ? `Los estudiantes de ${esc(cursoSel)} entran directo a esta unidad.`
    : Number.isInteger(fija) ? `${esc(cursoSel)} tiene fija la unidad ${fija + 1}.` : `${esc(cursoSel)} elige la unidad libremente.`));
  filaFija.appendChild(boton(esFija ? 'Dejar elegir la unidad' : 'Fijar esta unidad para el curso', 'boton-secundario', () => {
    const e = leerEstudio();
    const mapa = { ...(e.ajustes.unidadFija || {}) };
    if (esFija) delete mapa[cursoSel]; else mapa[cursoSel] = u.unidad;
    almacen.guardar(CLAVES.estudio, { ...e, ajustes: { ...e.ajustes, unidadFija: mapa } });
    pintar();
  }));
  zona.appendChild(filaFija);

  // Resumen del curso
  const r = resumenCurso(est.sesiones, cursoSel, u.unidad, u);
  const cuenta = { logrado: 0, medio: 0, porLograr: 0 };
  r.estudiantes.forEach(e => { if (e.nivel) cuenta[e.nivel.id]++; });
  const sec = h('section', 'bitacora');
  sec.appendChild(h('h2', '', `${esc(cursoSel)} · ${esc(u.nombre)}`));
  if (r.estudiantes.length) {
    sec.appendChild(h('p', 'resumen-niveles',
      `<b>${r.estudiantes.length}</b> estudiantes con sesiones · <span class="logrado">Logrado ${cuenta.logrado}</span> · <span class="medio">Medianamente logrado ${cuenta.medio}</span> · <span class="porLograr">Por lograr ${cuenta.porLograr}</span>`));
  }
  sec.appendChild(h('p', 'consejo-docente', esc(r.consejo)));

  if (r.minijuegos.length) {
    sec.appendChild(h('h2', '', 'Minijuegos para reforzar'));
    const ul = h('ul', 'preguntas-dificiles');
    for (const m of r.minijuegos) ul.appendChild(h('li', '', `<b>${m.logro}%</b> ${esc(m.nombre)} <small>(${m.veces} ${m.veces === 1 ? 'vez' : 'veces'})</small>`));
    sec.appendChild(ul);
  }

  if (r.preguntasDificiles.length) {
    sec.appendChild(h('h2', '', 'Preguntas con menor logro'));
    const ul = h('ul', 'preguntas-dificiles');
    for (const p of r.preguntasDificiles) ul.appendChild(h('li', '', `<b>${p.logro}%</b> <span class="pag">p. ${p.pag}</span> ${esc(p.pregunta)} <small>(${p.respuestas} resp.)</small>`));
    sec.appendChild(ul);
  }

  if (r.estudiantes.length) {
    sec.appendChild(h('h2', '', 'Por número de lista'));
    const t = h('table', 'tabla tabla-bitacora');
    t.innerHTML = '<thead><tr><th>N.º</th><th>Evaluaciones</th><th>Último</th><th>Mejor</th><th>Nivel</th><th>Minijuegos</th><th>Última vez</th><th></th></tr></thead>';
    const tb = h('tbody');
    for (const e of r.estudiantes) {
      const tr = h('tr', e.nivel ? `nivel-${e.nivel.id}` : 'sin-evaluacion', `<td><b>${e.n}</b></td><td>${e.intentos}</td><td>${e.ultimo === null ? '—' : `${e.ultimo}%`}</td><td>${e.mejor === null ? '—' : `${e.mejor}%`}</td><td class="nivel">${e.nivel ? esc(e.nivel.nombre) : 'Sin evaluación'}</td><td>${e.minijuegos}</td><td>${fechaCorta(e.fecha)}</td>`);
      const td = h('td');
      if (!e.sesion) { tr.appendChild(td); tb.appendChild(tr); continue; }
      const ver = boton('Detalle', 'enlace-chico', () => {
        const abierta = tr.nextSibling && tr.nextSibling.classList && tr.nextSibling.classList.contains('detalle-estudiante');
        if (abierta) { tr.parentNode.removeChild(tr.nextSibling); return; }
        const f = retroalimentacion(e.sesion.resultado, u);
        const fila = h('tr', 'detalle-estudiante');
        const desafios = ['preguntas', 'linea', 'conceptos', 'orden', 'segunda']
          .filter(k => e.sesion.resultado[k])
          .map(k => `${{ preguntas: 'Preguntas', linea: 'Línea de tiempo', conceptos: 'Conceptos', orden: 'Ordenar', segunda: 'Segunda oportunidad' }[k]}: ${e.sesion.resultado[k].ok}/${e.sesion.resultado[k].total}`);
        fila.appendChild(h('td', '', ''));
        const c = h('td', '', `<p>${esc(desafios.join(' · '))}</p>` +
          (f.repasar.length ? `<p>Falló: ${f.repasar.map(x => `<span class="pag">p. ${x.pag}</span> ${esc(x.tema)}`).join('<br>')}</p>` : '') +
          `<p class="consejo-docente">${esc(f.consejo)}</p>`);
        if (e.practicas.length) c.insertAdjacentHTML('beforeend', `<p>Minijuegos: ${e.practicas.map(p => `${esc({ causas: 'Causa y consecuencia', antesDespues: '¿Antes o después?', clasificar: 'Clasificar', linea: 'Línea de tiempo', conceptos: 'Conceptos', orden: 'Ordenar' }[p.juego] || p.juego)} ${p.ok}/${p.total}`).join(' · ')}</p>`);
        c.colSpan = 7;
        fila.appendChild(c);
        tr.parentNode.insertBefore(fila, tr.nextSibling);
      });
      td.appendChild(ver);
      tr.appendChild(td);
      tb.appendChild(tr);
    }
    t.appendChild(tb);
    sec.appendChild(t);

    const csv = h('details', 'paso');
    csv.appendChild(h('summary', '', 'Planilla para Excel (CSV)'));
    const area = h('textarea', 'codigo'); area.readOnly = true;
    area.value = csvCurso(est.sesiones, cursoSel, u.unidad);
    const msg = h('div', 'mensaje', '');
    const fila = h('div', 'opciones');
    fila.appendChild(boton('Copiar', 'boton-principal', () => copiarDe(area, msg)));
    try {
      const a = h('a', 'boton-secundario', 'Descargar');
      a.href = URL.createObjectURL(new Blob(['﻿' + area.value], { type: 'text/csv;charset=utf-8' }));
      a.download = `estudio-${cursoSel.replace(/[^0-9A-Za-z]/g, '')}-unidad${u.unidad + 1}.csv`;
      fila.appendChild(a);
    } catch { /* sin descarga: queda copiar */ }
    csv.append(area, fila, msg);
    sec.appendChild(csv);
  }
  zona.appendChild(sec);

  // Juntar resultados de varias tablets
  const mover = h('details', 'paso');
  mover.appendChild(h('summary', '', 'Juntar resultados de varias tablets'));
  mover.appendChild(h('p', 'nota', 'En cada tablet de estudiantes copia el código de resultados y pégalo en la tablet del docente. Las sesiones repetidas no se duplican.'));
  const exp = h('textarea', 'codigo'); exp.readOnly = true;
  const msgExp = h('div', 'mensaje', '');
  const filaExp = h('div', 'opciones');
  filaExp.appendChild(boton('Generar código de esta tablet', 'boton-secundario', () => {
    const e = leerEstudio();
    exp.value = e.sesiones.length ? exportarSesiones(e.sesiones) : '';
    msgExp.textContent = e.sesiones.length ? `${e.sesiones.length} sesiones en el código.` : 'Esta tablet no tiene sesiones.';
  }));
  filaExp.appendChild(boton('Copiar código', 'boton-principal', () => copiarDe(exp, msgExp)));
  const imp = h('textarea', 'codigo'); imp.placeholder = 'Pega aquí el código de otra tablet (empieza con CCE1:)';
  const msgImp = h('div', 'mensaje', '');
  const importar = boton('Importar resultados', 'boton-principal', () => {
    const res = importarSesiones(imp.value);
    if (!res.ok) { msgImp.textContent = res.error; msgImp.className = 'mensaje error'; return; }
    const e = leerEstudio();
    const f = fusionarSesiones(e.sesiones, res.sesiones);
    const g = almacen.guardar(CLAVES.estudio, { ...e, sesiones: f.sesiones });
    if (!g.ok) { msgImp.textContent = 'No se pudo guardar: la tablet no tiene espacio.'; msgImp.className = 'mensaje error'; return; }
    msgImp.textContent = `${f.nuevas} sesiones nuevas importadas${res.sesiones.length - f.nuevas ? `; ${res.sesiones.length - f.nuevas} ya estaban` : ''}.`;
    msgImp.className = 'mensaje ok';
    imp.value = '';
  });
  mover.append(filaExp, exp, msgExp, imp, importar, msgImp);
  zona.appendChild(mover);

  // Cursos de la tablet
  const aj = h('details', 'paso');
  aj.appendChild(h('summary', '', 'Cursos y número de estudiantes'));
  const lista = h('div', 'lista-cursos');
  cursos.forEach(c => {
    const f = h('div', 'fila-curso');
    const nom = h('input'); nom.value = c.id; nom.maxLength = 5; nom.setAttribute('aria-label', 'Curso');
    const num = h('input'); num.type = 'number'; num.min = '1'; num.max = '99'; num.value = String(c.estudiantes || 40); num.setAttribute('aria-label', 'Estudiantes');
    const quitar = boton('Quitar', 'enlace-chico', () => { f.remove(); });
    f.append(nom, num, h('span', 'nota', 'estudiantes'), quitar);
    lista.appendChild(f);
  });
  const agregar = boton('Agregar curso', 'boton-secundario', () => {
    const f = h('div', 'fila-curso');
    const nom = h('input'); nom.placeholder = 'Ej. 7°B'; nom.maxLength = 5;
    const num = h('input'); num.type = 'number'; num.min = '1'; num.max = '99'; num.value = '40';
    f.append(nom, num, h('span', 'nota', 'estudiantes'), boton('Quitar', 'enlace-chico', () => f.remove()));
    lista.appendChild(f);
    nom.focus();
  });
  const msgAj = h('div', 'mensaje', '');
  const guardar = boton('Guardar cursos', 'boton-principal', () => {
    const nuevos = [];
    for (const f of lista.querySelectorAll('.fila-curso')) {
      const [nom, num] = f.querySelectorAll('input');
      const id = nom.value.trim().replace(/\s+/g, '').replace(/^(\d)(?!°)/, '$1°');
      const n = Math.max(1, Math.min(99, parseInt(num.value, 10) || 40));
      if (!id) continue;
      if (!nivelDeCurso(id)) { msgAj.textContent = `«${id}» no es un curso de 5° a 8° (ejemplo: 7°B).`; msgAj.className = 'mensaje error'; return; }
      if (!nuevos.some(x => x.id === id)) nuevos.push({ id, estudiantes: n });
    }
    if (!nuevos.length) { msgAj.textContent = 'Debe quedar al menos un curso.'; msgAj.className = 'mensaje error'; return; }
    const e = leerEstudio();
    almacen.guardar(CLAVES.estudio, { ...e, ajustes: { ...e.ajustes, cursos: nuevos } });
    pintar();
  });
  aj.append(lista, agregar, guardar, msgAj);
  zona.appendChild(aj);

  // Borrar
  const borrar = boton(`Borrar resultados de ${esc(cursoSel)} en esta unidad`, 'boton-secundario boton-peligro', async () => {
    const si = await confirmar({ titulo: '¿Borrar estos resultados?', texto: `Se borran las sesiones de ${cursoSel} en «${u.nombre}» guardadas en esta tablet. No se puede deshacer.`, si: 'Sí, borrar' });
    if (!si) return;
    const e = leerEstudio();
    almacen.guardar(CLAVES.estudio, { ...e, sesiones: e.sesiones.filter(s => !(s.curso === cursoSel && s.unidad === u.unidad)) });
    pintar();
  });
  if (r.estudiantes.length) zona.appendChild(borrar);
}
