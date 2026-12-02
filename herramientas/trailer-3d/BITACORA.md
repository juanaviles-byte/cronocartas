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
