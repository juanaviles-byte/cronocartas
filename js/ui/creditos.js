// Pantalla «Créditos»: autores y licencias de la música y los sonidos (data/creditos.json, armado con gen/creditos.py).
import { esc } from '../html.js';

const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

function item(c) {
  const li = h('li', 'credito');
  if (c.texto) { li.innerHTML = `<b>${esc(c.para)}</b><span>${esc(c.texto)}</span>`; return li; }
  const obra = c.titulo ? `«${esc(c.titulo)}»` : 'Sonido';
  const autor = c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.autor)}</a>` : esc(c.autor);
  li.innerHTML = `<b>${esc(c.para)}</b><span>${obra}, de ${autor}. <a href="${esc(c.urlLicencia)}" target="_blank" rel="noopener">${esc(c.licencia)}</a>. ${esc(c.cambios || '')}</span>`;
  return li;
}

export async function vistaCreditos({ volver }) {
  const v = h('div', 'pantalla creditos');
  const cab = h('header', 'cabecera-creditos');
  cab.append(volver, h('h1', '', 'Créditos'));
  v.appendChild(cab);
  let datos;
  try { datos = await fetch('data/creditos.json').then(r => r.json()); } catch { datos = null; }
  if (!datos) { v.appendChild(h('p', 'nota', 'No se pudieron cargar los créditos.')); return v; }
  for (const [titulo, lista] of [['Música', datos.musica], ['Ambientes de los escenarios', datos.ambientes], ['Voces y efectos', datos.otros]]) {
    v.appendChild(h('h2', '', titulo));
    const ul = h('ul', 'lista-creditos');
    lista.forEach(c => ul.appendChild(item(c)));
    v.appendChild(ul);
  }
  v.appendChild(h('p', 'nota', 'Cronocartas · Escuela Gabriela Mistral, Mostazal.'));
  return v;
}
