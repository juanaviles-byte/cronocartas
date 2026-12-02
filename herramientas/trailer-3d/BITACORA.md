# Bitácora — sesión nocturna del tráiler 3D (2 de diciembre de 2026)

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
