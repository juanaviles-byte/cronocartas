# Modo estudio — diseño

Fecha: 2026-12-01 · Estado: aprobado para implementar (fase 1)

## Para qué

Una colega preguntó cómo evaluar formativamente el proceso con el juego. El Modo estudio responde a eso:
el estudiante repasa una unidad con desafíos cortos (preguntas, línea de tiempo, conceptos, ordenar) y
el docente recibe una bitácora por curso y número de lista, con retroalimentación y consejos.

No pone notas: es evaluación formativa. Muestra porcentaje de logro y nivel
(Logrado ≥ 80 %, Medianamente logrado 60–79 %, Por lograr < 60 %).

## Material

`data/estudio-5.json` … `estudio-8.json`, redactados a partir de los Textos del Estudiante de Historia
(Mineduc) de cada nivel. Las preguntas, definiciones y retroalimentaciones son de redacción propia (no se
copia texto del libro); cada pregunta indica la página del texto donde se estudia el tema.

Las unidades siguen el orden del juego (`mazo-N.json → unidades`), no el del libro; cada unidad dice a qué
unidad y páginas del texto corresponde.

```json
{ "curso": 7, "fuente": "…", "unidades": [ {
  "unidad": 1, "nombre": "La Antigüedad clásica", "texto": "Unidad 2 del texto · páginas 46 a 87",
  "preguntas":  [ { "id": "7-1-03", "tipo": "opcion", "pregunta": "…", "opciones": ["correcta", "…"], "correcta": 0, "explica": "…", "pag": 54 },
                  { "id": "7-1-05", "tipo": "vf", "pregunta": "…", "correcta": true, "explica": "…", "pag": 62 } ],
  "hitos":      [ { "texto": "Reforma de Clístenes", "anio": -508 } ],
  "secuencias": [ { "titulo": "Ordena las etapas de Roma", "items": ["Monarquía", "República", "Imperio"] } ],
  "conceptos":  [ { "termino": "Polis", "definicion": "Ciudad-Estado griega" } ] } ] }
```

Las opciones se barajan al mostrarse. Más adelante el docente podrá importar material propio con este mismo
formato (fase 2).

## Identificación del estudiante

Al **entrar al Modo estudio** (no al abrir el juego: las partidas no la necesitan):

1. Curso: 5°A, 6°A, 6°B, 7°A, 8°A, 8°B (lista editable en el panel docente).
2. Número de lista: grilla de botones grandes 1…N (N por curso, editable; por defecto 40).
3. Confirmación: «N.º 12 · 7°A — ¿eres tú?».

La tablet no recuerda al estudiante entre sesiones (son compartidas). Al terminar: «Terminé, que pase el
siguiente» vuelve a la grilla del mismo curso. Nunca se guardan nombres: el docente cruza el número con su
libro de clases.

## Sesión de estudio (≈ 10 minutos)

Elegida la unidad (o la que el docente dejó fija para ese curso), una ruta de desafíos:

1. **Preguntas** — 8 al azar de la unidad (opción múltiple y verdadero/falso), con retroalimentación
   inmediata y la página del texto.
2. **Línea de tiempo** — ordenar 5 hitos (si la unidad tiene 4 o más).
3. **Conceptos** — unir 5 conceptos con su definición.
4. **Ordenar** — una secuencia de la unidad (si tiene).
5. **Segunda oportunidad** — vuelven las preguntas falladas (cuenta aparte: muestra si corrigió).

Resultado: porcentaje y nivel, lo que domina, qué repasar (tema y página) y un consejo.

## Bitácora docente (panel docente, pestaña «Modo estudio»)

- Por curso y unidad: tabla por número de lista (intentos, último y mejor %, nivel, fecha).
- Preguntas con menor logro del curso → «Reforzar en clase» con página del texto.
- Detalle por estudiante: qué falló y consejo.
- Exportar resultados (código para pasar entre tablets, y CSV para planilla). Importar desde otra tablet
  sin duplicar sesiones (cada sesión tiene id).
- Ajustes: cursos y cantidad de estudiantes, unidad fija por curso, borrar resultados (con confirmación).

## Arquitectura

- `js/estudio.js` (puro, con pruebas): armar sesión, corregir cada desafío, puntaje y nivel,
  retroalimentación del estudiante, resumen y consejos del curso, exportar/importar sesiones.
- `js/ui/estudio.js`: pantallas del estudiante (`#estudio`).
- `js/ui/docente.js`: pestaña de bitácoras.
- Almacenamiento: `cc.estudio` → `{ ajustes, sesiones }` (se guardan las últimas 3000 sesiones).
- Chrome 74: sin `?.`, `??` ni `:has()`. Pensado para la Galaxy Tab A 8.0 (962×601).

## Fase 2 (después)

Importar material del docente, preguntas con imagen o fuente, mapas por unidad, más minijuegos.
