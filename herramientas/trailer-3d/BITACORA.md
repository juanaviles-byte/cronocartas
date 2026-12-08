# Bitácora — revisión del video de 84 s: Japón cerca, cierre al sol, Egipto y globo (8 de diciembre de 2026, noche)

Video nuevo: `video/trailer-prueba-v4-720p.mp4` (84 s, 720p, música «Ignis» 75–159 s, sin efectos de sonido).
Cada punto pasó por un subagente revisor (3 vueltas como máximo). Cuadros de cada vuelta en `revision4/<punto>/v1|v2|v3/`.

## Error encontrado de paso (afectaba al video anterior)
- En la configuración de Egipto, un comentario `//` quedó a mitad de línea y anulaba niebla, cielo, luz del sol,
  exposición, gradación, viñeta y dunas. Por eso Egipto se veía lavado en el video v3. Corregido (el comentario va al final
  de la línea). Regla desde ahora: nunca un `//` a mitad de línea en los objetos de configuración.

## 1. Japón, cámara cerca (65–70 s)
- Causa del 15 %: la medida tomaba una caja que incluía la explanada y los cedros (3,5 de ancho), no solo pagoda + torii.
  Ahora la obra se fija a mano (`obraFija`: centro y ancho de pagoda + torii) y se pide 34 % del ancho (`fraccionObra`).
- Medido por el revisor: pagoda + torii ocupan ≈41 % del ancho mientras se levantan. Después se abre al Fuji como antes.
- El torii ya no se superpone con la pagoda (ángulo de cámara −58°/−64°) y se despejó el vano del torii (se quitaron los
  cedros puestos a mano que quedaban detrás, en la línea de vista).
- Revisor, vuelta 3: aprobado el vano y el ancho. Marcó un «salto de luz» en el cuadro 3.6: venía de una prueba intermedia
  del cierre que movía el sol; ya revertido (verificado: sombras hacia la derecha en toda la toma).
- **No resuelto (menor):** una copa oscura con forma de huevo en el bosque del fondo (arriba al centro, cuadro 3.6);
  no alcancé a confirmar si es la copa de un árbol o un objeto suelto. Sin tocar.

## 2. Cierre al sol en el cenit (75–80 s)
- La cámara sube y cabecea hacia arriba en su propio acimut (el horizonte no gira). El sol del cierre está alto y por
  delante: entra por el borde superior y baja hacia el centro; el Fuji sale por abajo.
- Cielo dibujado: azul en los bordes, claro alrededor del sol; cubre también la franja de bruma del render bajo el
  horizonte con una máscara suave (sin línea dura, sin banda gris pareja, sin salto de tono).
- Sol con disco intenso, halo cálido y rayos suaves que crecen. Del azul se pasa al dorado (la zona cálida crece desde el
  sol, con un anillo blanco cálido → celeste, nunca un gris) y destello blanco breve (≈0,25 s) en el clímax 79,5 s.
- Logo, título, créditos y fundido en los mismos tiempos. El fondo dorado conserva el sol y los rayos detrás del logo.
- Revisor, vuelta 3: **APROBADO** (todos los cuadros). Notas menores: el cuadro de 76,5 s es solo cielo azul (de tránsito);
  los azules de los bordes quedaron algo menos profundos que «azul profundo», para no tener un salto de tono.

## 3. Egipto, luz (53–59 s)
- Sol a 40° desde el sur-suroeste (antes 55°): caras con luz y sombra distintas; sombras cortas detrás de las pirámides.
- Arena más oscura (tinte de dunas), exposición 0,58, relleno de cielo bajado (0,20 → 0,12) para más contraste.
- Subtítulo: banda oscura suave detrás del título; la banda se queda mientras el texto se desvanece.
- Revisor, vuelta 3: **APROBADO**. Menores: en 55,4 s las caras de la pirámide a medio armar se distinguen poco; en 60,9 s,
  mientras se desvanece, el subtítulo se lee «justo».

## 4. Globo: tierras negras al acercarse (39 s y 48 s)
- Causa: los tonos oscuros del Blue Marble (selvas, montañas) quedaban casi negros de cerca, y la noche era muy oscura.
  Ahora se levantan los tonos oscuros de la tierra (máscara tierra/mar sacada del Blue Marble) y la noche es «de luna».
- Nubes: se desvanecen hacia el limbo del globo, y la tierra rasante del borde se apaga hacia el fondo (sin franjas
  estiradas). El anillo de la atmósfera se apaga gradualmente al bajar.
- Revisor, vuelta 3: tierras negras resuelto. Quedaban trozos de nube estirados en el limbo; después de la vuelta 3 se
  ensanchó el desvanecimiento y se oscureció el limbo (verificado por mí en cuadros, **sin cuarta vuelta del revisor**).

## 5. Globo de cerca pixelado (36 s)
- La cámara del viaje arranca más alta (no se ve la textura tan de cerca) y el paso de nubes cubre todo el cuadro al
  empezar.
- Revisor, vuelta 3: pedido cumplido. Quedaba una franja naranja estirada en el borde del globo: es Arabia vista de canto
  en el limbo. Se corrigió con el oscurecimiento del limbo (punto 4), **sin cuarta vuelta del revisor**.

## 6. Menores (12–13 s)
- Franjas azules al bajar a México: eran la cara interior de la atmósfera vista de muy cerca; la atmósfera se oculta cerca
  del suelo. Resuelto.
- Gris azulado sin textura cerca de 13 s: la entrada en la nube es más corta (×1,15 del paso en vez de ×1,8), las cimas
  iluminadas por la luna tienen más contraste y el tono es menos saturado (más nocturno).
- Revisor, vuelta 3: **APROBADO**. Menor: la nube sigue difusa (sin bordes nítidos); por eso es corta.
  En el video, el paso completo por la nube nocturna (subida del globo + bajada a Teotihuacan) dura ≈1,2 s, ahora con
  zonas claras y oscuras; si todavía se lee como niebla, el siguiente paso sería acortar también la bajada de la escena.

## Pendiente
- Render final y sonido: en espera, como pediste.
- Tu revisión del video v4.

# Bitácora — nuevo orden, cierre hacia el sol y cámara cerca durante el armado (8 de diciembre de 2026, tarde)

## Lo pedido y lo hecho
1. **Orden nuevo** (la rueda de ventajas desde Asgard): Asgard → Quinto Sol → Jade → Olimpo → Nilo → Yōkai.
   El arco de luz:
   - Asgard: noche, con aurora y fogón (sin cambios).
   - Quinto Sol: antes del alba, con el primer resplandor (sin cambios).
   - Jade: amanecer con niebla (sin cambios).
   - Olimpo: de mañana. Sol a 24° desde el este (antes 17° desde el oeste-noroeste).
   - Nilo: pleno día. Sol a 55° (antes 28°), exposición bajada de 0,64 a 0,48 para compensar.
   - Yōkai: el sol sube de 42° hasta el cenit (87°). Quité el ocaso detrás del Fuji.
2. **Cierre desde Japón**: al terminar la parada, la cámara está frente al Fuji, sube y gira hacia el sol en el cenit.
   Un resplandor crece desde el sol hasta llenar el cuadro. En el clímax (154,5 s de la pieza = 79,5 s del tráiler) hay un
   destello blanco y queda un campo de luz dorada: claro en el centro y ámbar hacia los bordes. Sobre él aparecen el logo
   de Cronocartas (79,6 s), «El Ocaso de los Dioses» (80,4 s) y los créditos (81,1 s), y el cuadro funde a negro de 83,2
   a 84 s. Reemplaza el cierre desde la órbita, que queda en `globo.html` pero ya no se usa.
3. **Cámara cerca durante el armado**: mientras se levanta, la construcción ocupa al menos un 30 % del ancho del cuadro.
   La cámara se acerca a la obra por la misma línea de vista y, al terminar el armado, se abre al paisaje en 2,2 s.
   - Reemplaza la regla anterior de nitidez del terreno: de cerca, la imagen satelital se ve más blanda.
   - La obra se mide al cargar: su caja terminada. En Teotihuacan se toma solo la Pirámide del Sol (`focoRadio`), no
     toda la ciudad.
   - Grecia y Egipto ya cumplían la medida, así que casi no cambian.
4. **Viajes y línea dorada** en el nuevo orden, de 4,5 s cada uno. El sol de cada viaje sigue el arco de luz.
   - En el viaje de Egipto a Japón el sol avanza hacia el este para que el viaje siga de día: es un tiempo invertido
     que no se nota.
   - `linea-de-tiempo.json` quedó con los tramos, la luz de cada parada y las marcas (ocaso.ogg de 75 a 159 s).

## Sin revisor esta vuelta
- Lo revisé con cuadros sueltos de cada parada, de los viajes y del cierre. No hubo subagentes revisores en esta vuelta.

---

# Bitácora — viajes entre paradas y video de 84 s (8 de diciembre de 2026, tarde)

## Lo pedido y lo hecho
1. **Transiciones entre todas las paradas**: al terminar cada parada, la cámara sube 0,6 s y entra en una capa de nubes que
   cubre el cuadro. El viaje sobre el globo empieza en esa misma nube: sale de ella, sube hasta la órbita (170–240 unidades,
   el globo entero a la vista), gira hasta la siguiente civilización mientras una línea de luz dorada traza el recorrido (los
   tramos ya hechos quedan tenues) y baja hasta entrar de nuevo en las nubes. La parada siguiente empieza en esa nube y la
   cámara baja hasta el mapa en relieve.
   - El paso por las nubes es un solo dibujo (`paso-nubes.js`) que usan la escena y el globo, con ruido de semilla fija: en
     el corte, los dos lados muestran exactamente la misma imagen, así que no se nota el salto entre globo y mapa.
   - El tinte de la nube sigue la luz de cada momento: día, ocaso de Japón, noche de Escandinavia, antes del alba y salida del
     sol en Teotihuacan, alba de China y madrugada del cierre.
   - El sol del globo en cada viaje se mueve hacia el oeste para que la luz de llegada coincida con la de la parada.
   - Cerca del suelo, el horizonte queda nivelado; en órbita, el norte queda arriba para reconocer la geografía.
2. **Duración de 84 s**: música `ocaso.ogg` del segundo 75 al 159, con fundidos de 0,5 y 1 s. Paradas sin acortar
   (cada una suma 0,6 s de subida a las nubes); viajes de 4,16 s; cierre de 75 a 84. El clímax (154,5 s de la pieza) cae en
   79,5 s del tráiler = cierre 4,5 s, el sol estallando sobre el limbo. `linea-de-tiempo.json` quedó con todos los tramos.
3. **Títulos**: cada nombre aparece en el instante en que se levanta la primera pieza de su construcción (se calcula al
   cargar la parada), con un destello cálido que se apaga en 1,4 s. Se va antes de la subida a las nubes, así que ya no se
   cuela sobre la parada siguiente.
4. **Globo**: muestra los colores reales del Blue Marble. De día, iluminado por el sol (con el reflejo en el mar contenido);
   de noche, los mismos colores tenues y fríos a la luz de la luna, con la nieve sin chispear. Las nubes tienen bordes suaves
   encima de la Tierra. La subida del cierre es un solo movimiento continuo (interpolación Catmull-Rom con la altura en
   escala logarítmica) y el detalle de las nubes cambia de forma continua con la altura, sin saltos.
5. **Exposición**: Escandinavia y Teotihuacan, un 25 % más.

## Aproximaciones
- La textura Blue Marble es de invierno: Siberia, Escandinavia y los Alpes se ven nevados.
- La duración de los viajes es la misma para todos (4,16 s), sea corto (Grecia–Egipto) o largo (Teotihuacan–China).
- Entre Teotihuacan (sale el sol) y China (alba) el sol se mueve hacia el oeste durante el viaje: es un tiempo comprimido.

## Durante el render
- El océano y los bosques del Blue Marble quedaban casi negros de día. Se levantaron los tonos oscuros (más en tierra) y
  se rehicieron los tres primeros viajes.
- En Escandinavia, Japón y Teotihuacan la primera pieza se levanta mientras todavía hay nubes. El título espera a que
  la cámara salga de ellas (inicio + 0,75 s) y se rehízo el arranque de esas tres paradas.

## Sin revisor esta vuelta
- Lo revisé con cuadros sueltos de cada viaje, de los cortes (cuadros consecutivos en 8,8, 12,96, 35,92 y 75 s: la nube
  es la misma a ambos lados) y del cierre. No hubo subagentes revisores en esta vuelta.
- Video: `video/trailer-prueba-84s-720p.mp4`, 1280×720, 30 cuadros/s, 84 s, H.264 y AAC, sin efectos de sonido.

---

# Bitácora — correcciones y video de prueba (8 de diciembre de 2026, mañana)

Por indicación del cliente ya no se insiste con las especies: desde la cámara aérea basta con la textura del bosque.

## Correcciones
- **Globo, vuelo**: los continentes salen de una máscara limpia de tierra y mar (`img/earth-tierra.png`, sacada del Blue
  Marble). De noche la tierra es gris plata pareja con su relieve y el mar es azul muy oscuro, sin manchas pardas.
  - El vuelo quedó entero de noche: el sol se corrió al oeste, unos 15–25° de longitud.
  - Nubes blancas con borde definido y núcleos densos.
  - Los «puntitos azulados» sobre Europa eran píxeles de nieve y de pequeños lagos del Blue Marble que chispeaban con la luz
    de luna. La nieve ahora se limita y el mar sale de la máscara, así que desaparecieron.
- **Inicio del cierre**: el mar de nubes es azulado, de madrugada, y el cielo pasa de azul profundo arriba al primer
  resplandor dorado en el horizonte, hacia donde saldrá el sol. La bruma dorada de la atmósfera entra recién con el sol.
- **Teotihuacan, inicio**: la vegetación tiene menos de la mitad de densidad y es más oscura. La luz de luna es más tenue
  (intensidad 7, exposición 1,55) y conserva las sombras que marcan la pirámide.
- **Egipto**:
  - Las palmeras quedan a una copa de distancia del agua. Además, el cauce oscuro de la imagen satelital cuenta como agua,
    así que no hay palmeras sobre el Nilo.
  - Los papiros van en la orilla.
  - Campos con bordes irregulares (ruido en el borde y vértices corridos), en franjas alargadas y con tres variantes de
    textura.
- **Escandinavia**: hay un claro alrededor de la casa larga (margen de exclusión 0,4); no quedan árboles junto a la puerta.

## Video de prueba
- `video/trailer-prueba-720p.mp4`: 1280×720, 30 cuadros/s, 64 s, H.264, con `ocaso.ogg` del segundo 95 al 159 (fundido
  de 0,5 s al entrar y de 1 s al salir), sin efectos de sonido.
- Se arma con `video/render.py` (cuadros en dos procesos en paralelo) y `video/armar.sh` (fundidos de 0,4 s en los cortes
  de `linea-de-tiempo.json` y la música). Los cuadros no se versionan.

---

# Bitácora — vuelta del 8 de diciembre de 2026 (vegetación, globo, Escandinavia, línea de tiempo)

Mismo protocolo: un subagente revisor por parada (y uno para el globo), que solo vio los cuadros y `revision3/REGLAS.md`;
3 vueltas como máximo. Cuadros en `revision3/<parada>/v1..v3`, hoja nueva en `revision3/hoja-de-contacto.jpg`
(se arma con `revision3/hoja.py`).

## Línea de tiempo y música (`linea-de-tiempo.json`)
- Música: `audio/ocaso.ogg` de 95 a 159 s (64 s), con fundido de entrada de 0,5 s y de salida de 1 s. El comando de ffmpeg
  está en el JSON y no se ejecutó (el sonido sigue en espera).
- Picos medidos en la pieza: 139,5 s (tráiler 44,5: primer rayo en Teotihuacan), 150,5 s (55,5: el cierre sale de las
  nubes) y **154,5 s = tráiler 59,5 s: clímax**, que coincide con el sol estallando sobre el limbo (cierre 4,5 s).
- Tramos: Grecia 0–8,2 · Egipto 8,2–16,4 · Japón 16,4–25,8 · vuelo 25,8–30,2 · Escandinavia 30,2–38,5 ·
  Teotihuacan 38,5–46,8 · China 46,8–55 · cierre 55–64.
- El cierre pasó a 9 s (`MARCAS` en globo.html): sale de las nubes a 0,5, el sol estalla a 4,5, logo 5,0, título 5,8,
  créditos 6,2 y fundido a negro de 8,2 a 9.

## Vegetación (todas las paradas)
Hecho
- `vegetacion.js`: instancias por especie, ubicadas por el verde y el brillo del satélite, la altura, la pendiente y la
  distancia al agua. Nunca en el agua, sobre edificios ni sobre calzadas. Se agrupan en bosquetes con claros, varían en
  tamaño y color y se desvanecen hacia el borde (sin corte circular).
- Campos (Egipto), arrozales (Japón) y milpas (Teotihuacan): paños que siguen el relieve, con bordes suaves, agrupados.
  Se plantan primero y los árboles no caen dentro.
- Grecia: olivos, cipreses y matorral bajo. Egipto: palmeras datileras (penacho grande) en bosquetes y en la orilla,
  papiros y juncos en el agua somera, campos en la franja verde. Japón: sugi y pinos. Escandinavia: pino silvestre y
  abedul, oscuros de noche. Teotihuacan: nopales, magueyes, pirules y milpas. China: pinos en las crestas y bambú.
Aproximaciones
- **Escala exagerada a propósito**: cada árbol es varias veces más grande que el real (como los edificios). A tamaño real
  medirían menos de un píxel desde la cámara aérea.
- Los cedros junto a la pagoda pasaron de 16–24 a 10–15 unidades de altura, para quedar más bajos que la pagoda.
Sin resolver (después de 3 vueltas)
- Los revisores aprueban la agrupación, la ubicación y el desvanecimiento. A la distancia de la cámara siguen viendo las
  copas como esferas o motas y no distinguen las especies: nopal, maguey y pirul en Teotihuacan; pino y bambú en China;
  cipreses en Grecia. Para lograrlo harían falta modelos con más detalle o imposters con textura.
- Grecia: el final está aprobado. En el inicio quedan algunas copas grandes y claras en el primer plano del sur de Ática.
- Egipto: el revisor ve las palmeras como un cordón junto al cauce y pocas en la llanura. Ve algunos penachos sobre el
  agua y los campos todavía como cuadraditos. El desierto oeste le sigue pareciendo plano. Los trazos negros del este
  vienen del relieve de roca de antes y no se tocaron.
- Japón: el inicio quedó aprobado con reservas. Quedan los cedros del templo (oscuros, con sombra dura), un borde
  diagonal del bosque en el final y restos muy tenues de una fila de arrozales.
- Teotihuacan: las milpas del final (al salir el sol) se siguen leyendo como lotes más claros que el suelo.
- China: algunas motas asoman sobre las bandas de niebla en el inicio.
- Escandinavia: el inicio quedó aprobado en vegetación. En el final, un bosquete llega hasta la puerta de la casa larga
  (convendría un claro de 15–20 m). El revisor repite observaciones de geometría que no se tocaron por regla: la
  plataforma, el muelle sin pilotes, la roda y el codaste finos, el agua lavanda y las costas como losas en el inicio.

## Escandinavia
- El drakkar tiene cubierta de tablas de proa a popa, ajustada al casco y por encima de la línea de flotación: no se ve agua
  dentro del barco (confirmado por el revisor).
- Más luz de luna y de fogón, y un final algo más cercano dentro de la regla (dist. 11,5, alto 5,4). La casa larga y el
  drakkar se leen en el final. En el inicio siguen pequeños por la regla de cámara.

## Teotihuacan
- Inicio con luna más fuerte y sombras (luzSol 10, sombra 0,55, exposición 1,9). El revisor lee la pirámide en 3,2 s.
  En 1,0 s la pirámide todavía está en construcción y no muestra los cuerpos.

## Egipto
- Dunas: relieve fino (cordones y ondulaciones) solo en la arena del shader, menos saturación (gradación saturate 0,95) y
  sol a 28° desde el sur-sureste.

## Globo
- Vuelo: nubes con frentes y remolinos, bordes definidos y sombra propia. Relieve de la topografía NASA. La luna alumbra
  el lado de noche desde el suroeste de la cámara: tierra gris azulada y mar oscuro.
- Llegada a Noruega: parche de alta resolución (AWS Terrain Tiles + Sentinel-2 cloudless 2016) con los fiordos en plata
  bajo la luna. El revisor confirma que se leen los fiordos y los glaciares.
- Inicio del cierre: parche de China con relieve bajo un mar de nubes con huecos y topes en relieve. Los rayos del sol ya
  no caen sobre la Tierra.
Sin resolver (globo, después de 3 vueltas)
- El clímax a 4,5 s quedó aprobado. Los créditos están completos (Natural Earth, NASA, AWS Terrain Tiles, EOX Sentinel-2
  cloudless 2016), aunque el revisor los ve tenues en el cuadro de 8,6 s, que ya está dentro del fundido.
- Inicio del cierre: el revisor ve el mar de nubes con huecos, pero sin bordes netos, y no reconoce China (es antes del
  alba y el suelo está oscuro).
- Vuelo: el revisor sigue viendo las nubes como humo y unos puntitos azulados en Europa a 3,0 s. Se quitó el reflejo de luna
  en los lagos, que era la causa sospechada, y no cambió. Quedan por identificar.

---

# Bitácora — ajustes del 2 de diciembre de 2026 (ciclo de día y noche, cierre del sol)

Mismo protocolo: cada parada se revisó con un subagente que solo vio los cuadros y la lista de reglas, máximo 3 vueltas.
Cuadros de cada vuelta en `revision2/<parada>/` (`v1..v3`, `final-*`) y la hoja nueva en `revision2/hoja-de-contacto.jpg`.

## Regla de cámara de los inicios
«No más baja que el inicio de Grecia» se tradujo a una medida: cuántos píxeles de la imagen satelital caben en el alto del
cuadro. En el inicio de Grecia caben ≈515 px de textura en 1.080 px de pantalla (aumento ≈2,1×). Cada inicio se alejó hasta
no pasar ese aumento según la resolución real de su región (Japón ≈27 unidades, Escandinavia ≈19, Teotihuacan ≈14,
China ≈12; Egipto ya cumplía). Consecuencia: los edificios se ven más chicos en el inicio. En Teotihuacan y China se
compensó en parte con la escala (ver abajo); en Japón y Escandinavia no se tocó la geometría.

## Línea de tiempo supuesta para el ciclo (64 s)
Grecia 0–8,5 · Egipto 8,5–17 · Japón 17–26,5 (el ocaso, en los últimos ~1,8 s) · vuelo sobre el globo 26,5–31 (la noche
cruza Asia y Europa entre los s 28 y 30) · Escandinavia 31–39,5 · Teotihuacan 39,5–48 · China 48–56,5 · cierre 56,5–64.
Se ajusta cuando elijas el tramo de música.

## Egipto (3 vueltas)
Hecho
- Luz, bruma y contraste vuelven a lo aprobado: bruma 0,0028 → 0,0018 (la de la noche anterior era 0,0042), exposición
  0,64, gradación de contraste y saturación cálida; viñeta más suave.
- Los «triángulos oscuros semitransparentes» eran las sombras largas de las pirámides (sol a 16° desde el oeste), que desde
  la cámara alta se leían como láminas. El sol pasó a 32° desde el sur-suroeste: las sombras caen detrás de las pirámides.
- Pirámides de las reinas de Keops (G1-a, G1-b, G1-c) en fila norte-sur al este de Keops. Posición de G1-b de sus
  coordenadas (29,97833 N, 31,13611 E: 187 m al este y 93 m al sur del centro de Keops); G1-a y G1-c aproximadas.
- Templos funerarios al pie de Keops y Kefrén y dos calzadas en terraplén (sus muros llegan al suelo, ya no flotan).
- La degradación del cielo ya no se pinta sobre el terreno cuando el horizonte queda fuera del cuadro (era el «velo azul»).
Decisiones / aproximaciones
- **Inventado/aproximado**: la calzada de Keops (dirección ≈14° al norte del este, largo acortado para terminar al pie de la
  meseta de este mapa) y su templo del valle (hoy bajo el pueblo; solo se conocen restos), y las medidas de los templos.
No resuelto
- El revisor siguió viendo algo lavado el desierto frente a la referencia (la cámara alta muestra mucho más desierto).
- Base de granito de Micerinos y tamaño de la Esfinge: vienen de la versión aprobada, no se tocaron.

## Teotihuacan (3 vueltas)
Hecho
- Pirámide del Sol: cinco cuerpos en talud (≈48°) con terrazas de 6–7 m; piedra de grano fino sin la cuadrícula de bloques.
- Escala de la ciudad 0,004 → 0,006 (más presencia; la disposición sigue siendo la real).
- Antes del alba: cielo propio (estrellas, resplandor naranja al este-noreste), luz azul difusa sin sombras en el inicio; al
  final el primer rayo enciende pirámides y plataformas mientras el valle sigue en sombra.
- Final desde el oeste-noroeste mirando al este: la calzada cruza por delante, la Luna a la izquierda, el sol en el
  horizonte. Terreno lejano real alrededor del mapa (nuevo), así el horizonte son cerros y no el borde.
No resuelto
- La pirámide sigue chica en el cuadro (≈11 % del ancho) por la regla de cámara.
- Las plataformas de la calzada se leen como cajas repetidas.
- El tono general del final es más sepia que azul.

## China (3 vueltas)
Hecho
- Pabellón de estela (beiting) nuevo: planta cuadrada, muros rojos con puertas en arco en los cuatro lados, doble alero y
  techo a media cola de teja rígida con perfil cóncavo, esquinas levantadas, tejas canal en relieve, aristas y hastial
  integrado. El techo alto llega al final del armado, así se ve la estela adentro mientras se arma.
- Estela sobre una tortuga (bixi) en lugar del disco; el «jade» queda en el verde de la teja.
- Amanecer: sol bajo desde el este (izquierda del final), niebla en los valles, terreno lejano real en el horizonte.
- Escala 0,045 → 0,07.
Decisiones
- La estela es una losa lisa con remate semicircular, sin los dragones tallados; la tortuga, sin rasgos.
No resuelto
- El revisor pide el conjunto del Palacio Zixiao (patios y salas); solo se hizo el pabellón, como pediste.
- El pico Tianzhu no destaca; el bosque se ve pardo con la luz del amanecer; la terraza todavía se lee algo como losa.

## Escandinavia (3 vueltas)
Hecho
- Noche: luz de luna fría desde el oeste, estrellas, aurora boreal al norte (también en el reflejo del fiordo) y el fogón
  de la casa larga encendido (luz por la puerta entreabierta, resplandor en el humo y sobre el suelo).
- Relieve regenerado con exageración 2,0 (antes 3,0) y terreno lejano real: desapareció el cerro piramidal.
- Inicio a ≈40–45° desde el oeste-suroeste; final a ≈18° sobre el fiordo mirando al norte, con la casa y el barco al centro.
- Cascadas sin brillo propio de noche; agua más oscura.
No resuelto
- Relieve todavía «redondeado», sin paredes rocosas marcadas (resolución del DEM).
- La casa y el barco son chicos en ambos cuadros; el techo alto de la casa no se distingue a esa distancia.
- La aurora todavía se lee como una franja a lo ancho del cielo; el revisor la quiere en cortinas plegadas.
- El drakkar aparece con la vela ya izada en el cuadro de inicio.

## Japón (3 vueltas; solo luz y cámara, sin tocar la geometría)
- Día con el sol alto; al salir (≈1,8 s después del final aprobado) la cámara baja al este-noreste del Fuji y el sol se pone
  justo detrás de la cumbre (como el «Fuji diamante»). Desde Fujiyoshida el sol real no se pone tras el Fuji: por eso la
  salida se mira desde el este-noreste.
- Inicio más alejado por la regla de cámara. El sol sale del sureste y recorre el cielo hasta el oeste-suroeste durante la
  parada (las sombras giran), para que la pagoda no quede a contraluz en el inicio.
No resuelto
- En la salida, unos puntos claros del mosaico satelital se leen como luces con la luz naranja; el paso del día al ocaso
  en ~1,8 s puede verse brusco (hay que mirarlo en movimiento); el mar termina en una línea dura en el horizonte.
- 3.ª vuelta: el revisor todavía ve la luz del día fría y apagada (parece día nublado), la pagoda muy chica en el inicio
  y el terreno cercano blando; en la salida, la cara nevada del Fuji iluminada aunque el sol está detrás, y la mitad
  inferior casi negra. También marcó parcelas y trazos modernos en la imagen satelital del inicio.

## Vuelo sobre el globo y cierre (`globo.html?tramo=vuelo` / `?tramo=cierre`; 3 vueltas)
- Globo con la textura Blue Marble (NASA), nubes procedurales, atmósfera y terminador. Sin luces de ciudades.
- Vuelo: sube desde Japón ya de noche, la noche cruza Asia y Europa y se baja sobre Noruega a la luz de la luna.
- Cierre: sin anillo. Sale de las nubes de China, sube hasta ver la curvatura y el sol aparece al ras del horizonte con
  halo, rayos suaves y la atmósfera dorada; encima el logo y el título, abajo los créditos (Natural Earth, NASA (Blue
  Marble), AWS Terrain Tiles, EOX Sentinel-2 cloudless 2016, «Ignis»).
- Las paradas como puntos de luz: se probaron y no se leían bien (desde esa vista solo entran 3–4 de las 6 y caen bajo los
  créditos); se quitaron.
- `cierre.html` (el anillo) se borró.
- Después de la 3.ª vuelta: el sol ahora sube a lo largo del cierre (antes bajaba hacia el limbo y se leía como ocaso).
No resuelto (el revisor aprobó solo el último cuadro del cierre)
- Vuelo: Groenlandia y el hielo del norte quedan iluminados cerca de la llegada; la llegada a Noruega es muy oscura y
  no se reconocen los fiordos; las nubes procedurales se ven blandas.
- Cierre: al comienzo, el mar de nubes se ve gris sepia y no se reconoce China; la cara de la Tierra queda oscura (el sol
  está detrás); los rayos se dibujan por encima del planeta.

## Cambios de motor
- Luz por claves en cada parada (`luces`): sol o luna, cielo, niebla, exposición, entorno, degradado y fogón cambian con el
  tiempo; cúpula propia para noche y alba (estrellas, aurora, luna, resplandor y disco del sol).
- Terreno lejano de baja resolución alrededor del mapa (`terrenoLejano`): `teotihuacan-lejos`, `china-lejos`, `noruega-lejos`.
- `solTerreno`: el valle queda en sombra mientras lo alto recibe el primer sol.
- `gradacion`, `vineta`, `banda`, `resplandor` por parada; niebla en valles configurable (`bruma`).

## Sesión anterior (noche del 1 al 2 de diciembre)

Trabajo sin supervisión según el protocolo: cada parada se revisó con un subagente revisor que solo vio los cuadros
(no el código), con la lista de reglas del cliente; máximo 3 vueltas por parada. Cuadros de cada vuelta en `revision/<parada>/`.

## Escandinavia (Kaupanger, Sognefjord)
Vueltas de revisión: 3 (+ correcciones rápidas finales sin nueva revisión). Cuadros: `revision/escandinavia/v1..v3`, `final-*`.

Hecho
- Tomas aéreas oblicuas (≈45° en el armado; el final, ≈30°, sube y mira al NNE para encuadrar las montañas reales:
  Hurrungane (2.000–2.400 m) al NE y el borde sur del Jostedalsbreen al N). Se decidió el final más tendido que 45°
  porque a 45° las cumbres a 40–50 km no entran en el cuadro.
- Relieve regenerado con exageración 3,0 (antes 3,3: a vista aérea se volvía jorobas y agujas) y orilla de fiordo
  continua y empinada (`--paredes` nuevo: sin escalón en la línea de agua).
- Nieve a su altura real: la del mosaico Sentinel-2 + generador sobre 1.300 m y manchones en el sombreador desde ~1.400 m.
  Bosque oscuro bajo ~850 m, roca gris en paredes y sobre ~1.150 m, brezal gris verde en el fjell.
- Agua: espejo plano con Fresnel real (rf0 0,1; antes 0,3 la dejaba celeste pálido); reflejo calza con la orilla.
- Cascadas: dos saltos casi a plomo desde la arista de la pared norte hasta el fiordo (núcleo con chorros animados,
  velo ancho tenue, rocío); se quitaron las cintas largas que se leían como caminos.
- Bruma: jirones alargados, opacidad ≤ 0,16.
- Casa larga: muros bajos (1,7 m), techo de ~55°, cumbrera curva, tejuelas con relieve, contrafuertes, puerta, humo;
  sobre la terraza costera junto al muelle; la terraza solo rebaja el suelo (sin plataforma ni pedestal).
- Drakkar: tracas con sombra de solape marcada, brea oscura bajo la flotación.
- Rótulo: se mantiene «Asgard» (nombre de facción del juego, igual que Olimpo/Nilo/Yōkai); el subtítulo nombra Kaupanger.
- Luz: sol a 20° (no 5–10°): con el sol más bajo los cerros del oeste dejan en sombra la casa y el barco (se midió).

No resuelto (lo marcó el revisor)
- El cerro de la orilla este frente al sitio se ve como una pirámide lisa: es el relieve real del mapa (DEM) exagerado;
  no se inventó otra montaña. Mejoraría con un DEM más fino.
- Con cámara cercana, la imagen satelital se ve blanda en las laderas próximas (límite de resolución de la textura).
- La costa todavía marca un canto donde el agua toca la pared en algunos tramos.
- La bruma sigue leyéndose algo plana en el agua; el bosque no tiene árboles individuales (a esta escala serían de 1 km).
- Antes de que se levante la casa se ve la terraza rebajada como un plano oscuro.

## Teotihuacan (parada «Quinto Sol»)
Vueltas de revisión: 3 (+ ajuste final de material sin nueva revisión). Cuadros: `revision/teotihuacan/`.

Hecho
- Región nueva `teotihuacan` (−98,84; 19,69; 0,5° × 0,4°; DEM z12, color z13, exageración 2; se taparon pueblos, caminos y
  campos de la imagen 2016). Fuera del mapa, tierra (no mar).
- Disposición real a escala única (ESC 0,004; edificios ≈4× respecto del terreno, como convención):
  Pirámide del Sol 222 × 225 m, 64 m, cinco cuerpos en talud, escalinata al poniente con alfardas; eje de la ciudad girado
  15,5° al este del norte; la calzada pasa 240 m al oeste del centro del Sol; la Luna 751 m al norte por el eje
  (calculado de las coordenadas reales de ambas pirámides); Luna 140 × 150 m, 43 m, cuatro cuerpos, mira al sur.
- Calzada de 40 m en tramos que suben hacia el norte, con muros transversales (como la real).
- Materiales: piedra volcánica (tezontle rojizo, basalto gris) con enlucido de cal conservado a grandes manchas y
  pintura roja muy gastada; tableros más enlucidos; piso de cal apisonada con tierra encima.
- El suelo dentro de la ciudad se suaviza (la ciudad estaba nivelada) y las terrazas se solapan para no dejar zanjas.
- Cámara a ≈45° sobre el Sol; final a ≈40° mirando al norte por la calzada, con la Luna y el Cerro Gordo al fondo.

Decisiones e invenciones (aproximadas, sin plano exacto)
- Plataforma adosada del Sol (38 × 72 m, dos cuerpos): dimensiones aproximadas.
- Plataformas de talud-tablero a los lados de la calzada: conjuntos de tamaño y separación variables, en posición aproximada
  (la calzada real está flanqueada por conjuntos, pero no se copió un plano exacto).
- Plaza de la Luna: doce plataformas y altar central en disposición esquemática.
- Recinto del Sol: plataformas bajas al norte, sur y oriente (frente abierto al poniente, hacia la calzada).

No resuelto (lo marcó el revisor)
- Bordes de la plaza del Sol y de los tramos de la calzada: la malla del terreno (≈50 m por vértice) corta los bordes y
  deja un canto dentado en algunos tramos.
- La textura satelital se ve blanda de cerca y quedan algunas retículas agrícolas lejanas (al fondo a la derecha).
- El patrón de manchas de cal todavía se repite en las caras grandes del Sol.
- Conos volcánicos rojizos (canteras de tezontle actuales en la imagen) al oeste: es relieve real; el color es de la foto.

## China (parada «Jade»)
Vueltas de revisión: 3. Cuadros: `revision/china/`.

Hecho
- Lugar elegido: Palacio Zixiao, montes Wudang (Hubei), dinastía Ming (1413): conjunto taoísta real entre montañas, con
  arquitectura de madera lacada y teja vidriada. Región nueva `china` (111,0; 32,4; 0,6° × 0,45°; exageración 2,2).
- Pabellón de estela de planta cuadrada y doble alero, siguiendo la tipología de los pabellones de estela imperial de Wudang:
  terraza de piedra con escalinatas, muros de cal roja con vano en arco, columnas lacadas, ménsulas pintadas,
  teja vidriada verde, techo alto a media cola (xieshan) con hastiales, caballete y remates.
- Cuadro final hacia el sur, con el pico Tianzhu (Cumbre Dorada, 1.612 m) en el eje.

Decisiones e invenciones (te lo aviso)
- El pabellón no copia un edificio concreto: es la tipología (los pabellones de estela de Zixiao y Yuxu hoy no conservan su
  techo). Medidas aproximadas (13 m de lado, ~15 m de alto). Teja verde (la amarilla era imperial; Wudang tuvo ambas).
- El disco bi de jade sobre su pedestal, delante del pabellón, es un elemento simbólico añadido por el pedido de «algún
  elemento de jade»; no hay constancia de un bi en ese lugar.
- Remates del caballete (chiwen) simplificados como volutas.

No resuelto (lo marcó el revisor)
- El alero inferior todavía se ve algo blando (curvatura de tela) y con juntas oscuras entre faldones.
- El relieve real de Wudang, a esta escala, son crestas parecidas entre sí; el Tianzhu no destaca tanto como en fotos
  (no se exageró la cumbre para no inventar un pico).
- Textura satelital blanda de cerca, sombras de laderas fuera de cuadro y escalinata con aspecto de madera.
- El hastial rojo queda algo despegado del faldón.

## Grecia, Egipto y Japón (ya aprobadas; solo se aplicaron las reglas nuevas de cámara)
Vueltas de revisión: 1 cada una (+ ajustes de luz y encuadre sin nueva revisión). Cuadros: `revision/olimpo|nilo|yokai/`.

Hecho
- Las tres pasan a cámara por claves: inicio aéreo oblicuo ≈43–45° sobre el edificio mientras se arma; el final se abre al
  paisaje (Grecia ≈32°, Egipto ≈33°, Japón ≈25° para que el Fuji se lea de perfil). Antes Grecia y Egipto se acercaban
  al edificio al final; ahora es al revés, como el resto. Nunca se acerca más que el cuadro «cerca» aprobado.
- Japón: más luz de relleno (la pagoda se veía negra). Egipto: final reencuadrado y con más bruma para que no se vea el borde del mapa.

No resuelto (lo marcó el revisor; no se tocó para no rehacer lo ya aprobado sin tu visto bueno)
- Grecia: la cella del Partenón en obra sobresale de la columnata en el cuadro de armado; fustes lisos sin acanaladuras;
  la roca de la Acrópolis se lee algo como pedestal; costas de islas con canto.
- Egipto: desde el oblicuo, Keops y Kefrén parecen tocarse (la distancia es la real); faltan las tres pirámides de las
  reinas de Keops (solo están las de Micerinos); la calzada se ve corta junto a la Esfinge; la sombra de Keops en obra.
- Japón: el Fuji visto a 25° se lee más puntiagudo que con la cámara baja aprobada; quedan trazas de campos y una franja
  urbana en la costa; cedros todavía algo cónicos; el torii no está en el eje de la pagoda.

## Cierre
Vueltas de revisión: 3 (+ un ajuste de luz). Página nueva `cierre.html` (misma interfaz `draw(t)` que la escena).
- Un anillo de bronce con escamas (alude al uróboro del logo sin copiar su dibujo; nada de esfera armilar ni astrolabio)
  gira visto a ≈45°; en su cara plana están grabadas las seis paradas en sus tipografías. Desde 3 s aparece el logo, luego
  el título «El Ocaso de los Dioses» y los créditos:
  Natural Earth · NASA · AWS Terrain Tiles (Mapzen / Tilezen); Sentinel-2 cloudless 2016 de EOX IT Services GmbH
  (contiene datos modificados de Copernicus Sentinel 2016), CC BY 4.0; Música: «Ignis», Scott Buckley (CC BY 4.0).
- El crédito de música queda puesto aunque el sonido está en espera; se quita fácil si cambias la pista.
- No resuelto: las escamas siguen siendo un patrón regular (textura, no relieve modelado); el texto grabado mira a la
  cámara en vez de seguir la curva (se eligió por legibilidad).

## Cambios generales del motor (afectan a todas las paradas)
- Cámara por claves en todas; `cerca`/`lejos` por parada; `exposicion` y `degradado` del cielo por parada.
- Agua con reflejo (Water.js, Fresnel realista) solo en Escandinavia; las demás conservan su agua.
- Sombreador del terreno: `zonas` (bosque, roca, nieve, relieve fino por normales), `sinNieve`, grano fino de laderas.
- Terrazas: huellas giradas (`rotHuellas`), nivel `'medio'`, terrazas que solo rebajan (`bajar`), `suavizado` del suelo
  dentro de un sitio, `recortes` (abrir un cerro en agua), `cascadas` en salto, `bruma` con máscara por altura.
- gen_region.py: `--paredes`, `--caminos`, `--lago-min`.
- Herramientas de depuración en foto.py: `sondeo`, `mapa:R,n`, `rayo:x,y`, `js:<expresión>`.

## Pendiente
- Render final y sonido: en espera, como pediste (elegir el tramo de 64 s de ocaso.ogg).
- Tu revisión de las tres paradas nuevas y del cierre, y decidir si se corrigen los «no resueltos» de las aprobadas.
- Regenerar regiones: los comandos están en NOTAS.md; las teselas no se suben (se bajan de AWS y EOX al regenerar).

## Cómo ver los cuadros
- Hoja de contacto: `revision/hoja-de-contacto.jpg`. Cuadros por parada: `revision/<parada>/final-inicio.jpg` y `final-final.jpg`.
- Volver a sacar un cuadro: `python3 foto.py "escena3d.html?ss=2&parada=<olimpo|nilo|yokai|asgard|quintosol|jade>" <t>`
  o `python3 foto.py "cierre.html?ss=2" <t>` (requiere `npm install` y Chrome con Playwright).
