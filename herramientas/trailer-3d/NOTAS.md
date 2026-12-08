# Tráiler 3D «El Ocaso de los Dioses» — estado al 1-dic-2026

## Idea aprobada
- Estructura de la intro de Game of Thrones: la cámara vuela sobre el mapa y en cada parada el edificio se levanta pieza por pieza.
- Todo es realista; nada es mecánico ni de bronce. El mapa tiene relieve y textura reales, y cada civilización usa sus materiales:
  - Grecia: mármol del Pentélico y caliza.
  - Egipto: caliza y arenisca.
  - Japón: madera, con el torii laqueado en rojo.
  - Escandinavia: madera oscura, tepe y piedra.
  - Teotihuacan: piedra volcánica con estuco.
  - China: madera lacada, teja vidriada y jade.
- Solo arquitectura y elementos culturales reales; nada de las cartas ni del arte del juego.
- Sin rostros reconocibles, sin violencia gráfica y sin copiar diseños ni música de la serie.
- Música: audio/tema/ocaso.ogg («Ignis», Scott Buckley, CC BY 4.0), de unos 64 s, en 1920×1080 a 30 fps.
- Paradas en el orden de la rueda: Olimpo → Nilo → Yōkai → Asgard → Quinto Sol → Jade. Al final, el anillo, el logo y el título.

## Archivos
- escena3d.html: escena three.js. window.draw(t) devuelve el JPEG del segundo t. Por ahora solo hace la parada de Grecia.
- paradas.js: maquetas y texturas procedurales. Partenón con medidas reales sobre la roca de la Acrópolis, armado en ola. Entrada: construirParadas.
- gen_region.py: genera el terreno de cada parada en region/<nombre>-{alt.bin,color.jpg,tierra.png}.json. Hoy usa la topografía y Blue Marble de la NASA (img/) y las costas Natural Earth 10m (/tmp/ne).
- foto.py: python3 foto.py escena3d.html t1 t2 … genera cuadro-<t>.jpg (Playwright + swiftshader, unos 3 s por cuadro).
- prueba2d/: versión 2D anterior, descartada.

## Para reconstruir el entorno
    cd t3d && npm i three@0.170 three-globe
    mkdir -p img && cp node_modules/three-globe/example/img/{earth-blue-marble.jpg,earth-topology.png} img/
    git clone --depth 1 --filter=blob:none --sparse https://github.com/nvkelso/natural-earth-vector /tmp/ne
    cd /tmp/ne && git sparse-checkout set --no-cone /geojson/ne_10m_land.geojson /geojson/ne_10m_rivers_lake_centerlines.geojson /geojson/ne_10m_lakes.geojson
    python3 gen_region.py grecia 23.2 38.6 5 4.4

## Siguiente paso: subir la resolución
1. Relieve: AWS Terrain Tiles (terrarium) en https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png. La altura en metros es (R*256 + G + B/256) - 32768. Usar zoom 9–11 por parada. Crédito: Mapzen/AWS Terrain Tiles; las fuentes incluyen SRTM, GMTED, ETOPO1 y otras.
2. Color: Sentinel-2 cloudless **2016** de EOX, que es CC BY 4.0 y permite uso comercial con crédito. Los años posteriores son NC y no sirven. Crédito: «Sentinel-2 cloudless – https://s2maps.eu by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016)». Confirmar la URL WMTS exacta de la capa 2016.
3. Render en 4K o con supersampling; malla de 1024 por lado; texturas de material de 2048.
4. Después: las otras 5 paradas, la transición desde el globo (Blue Marble), el anillo final, los textos y la música.

## Estado de la resolución (1-dic-2026, tarde)
- Hecho: supersampling (escena3d.html?ss=2 dibuja a 3840×2160 y reduce; &sal=2 saca 4K), malla de un vértice por dato (1024 por lado), texturas de material de 2048 con 7 octavas, anisotropía máxima. Unos 10 s por cuadro con 2 CPU.
- gen_region.py ya trae el modo --fuente tiles (terrarium z10 + s2cloudless_3857 z11, con caché en cache/). Antes de bajar nada, verifica en el GetCapabilities que la capa sea la de 2016. --fuente nasa es el respaldo.
- Dominios abiertos (17:44). Grecia generada con --fuente tiles: terrarium z10 (342 tiles), S2 2016 z11 (1120 tiles), color de 4096. La costa sale del propio Sentinel-2 (el relleno de mar de 2016); se quitan islotes que serían agujas, mediana contra picos y rampa hacia la costa. Exageración vertical 4×.
- El GetCapabilities de EOX confirma: s2cloudless_3857 = «Sentinel-2 cloudless layer for 2016», CC BY 4.0, atribución «EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016)».
- Crédito EOX anterior, según su blog de 2024 para la capa 2016: «Sentinel-2 cloudless - https://s2maps.eu by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016 & 2017)».
- audio/tema/ocaso.ogg dura 192 s; hay que elegir el tramo de unos 64 s.

## Ajustes de Grecia (1-dic, 18:30)
- Tope de pendiente en gen_region.py (PEND 0.04): elimina agujas como el monte Athos.
- Roca de la Acrópolis = malla local fundida con el terreno (rocaAcropolis en paradas.js): textura satelital en el borde, color del suelo, estratos, grietas, talud; nivela el terreno bajo ella (reg.aplanar). En 23,79 E 38,03 N (lo más cerca de la Acrópolis real donde cabe sin tocar el mar).
- Partenón a escala .24; mármol con paleta de tonos por pieza, sillares con juntas y chorreado (UV en metros), picado; oclusión ambiental GTAO (composer).
- Cámara se acerca en 5 s.

## Generador y escena para todas las paradas (1-dic, noche)
- gen_region.py tapa lo moderno: ciudades y pistas (claras, poco saturadas, grano fino, planas) y carreteras;
  rellena copiando de una vez el grano de suelo natural cercano (parches coherentes, sin sellos).
  --desierto: el valle (llano del río por relieve + verde unido al río) queda verde y sin ciudades; en el desierto solo
  se tapan pueblos nuevos, parcelas, riego, canteras y caminos; tono de arena natural. --rios cava los ríos de Natural Earth.
- Costa: distancia con signo a la costa → línea de agua suave, orilla que sube de a poco y plataforma submarina (sin muro).
- Mar: también aguas turquesa/verdosas y batimetría negativa unida al borde (si además se ve agua en la imagen).
- Shader del terreno: en laderas empinadas, color desenfocado + grano de roca triplanar (sin rayas estiradas).
- Cámara: nunca a menos de 60 de distancia ni 19 de altura (cuadro «cerca» de Grecia). ?parada=olimpo|nilo
- Egipto: python3 gen_region.py egipto 30.4 30.1 3.6 3.4 --fuente tiles --desierto --rios --exag 8
  Keops, Kefrén, Micerinos (granito en la base), 3 pirámides de reinas, Esfinge (×1,8, sin rasgos en el rostro).
  Complejo a 30,99 E (unos 13 km al oeste del real) para que todo quede en el desierto con el Nilo al este.
  Fuera del mapa: desierto (no mar). Lago Qarun (Fayum) visible: es real.

## Egipto ajustado y Japón (1-dic, 20 h)
- Egipto: disposición real (Keops NE, Kefrén centro +10 m sobre terraza, Micerinos SO con G3-a/b/c al sur en fila,
  Esfinge ×2,2 al este de Kefrén con calzada y templo del valle de granito). Desierto: beige/ocre, roca, dunas y relieve
  sombreado horneado (sol O-SO). Nilo: máscara region/egipto-rio.png → agua lisa con brillo en el shader del terreno
  (sin --rios). Revestimiento con hiladas de tono propio, manchas y polvo, relieve de juntas (bumpMap). Sol de tarde.
- reg.nivelar sube o baja el suelo (y actualiza la grilla); 'sobre' por edificio (m respecto de la base; 'libre' = sigue el suelo).
- Japón: python3 gen_region.py japon 138.75 35.35 1.6 1.3 --fuente tiles --zalt 11 --zcol 12 --exag 2.4 --nieve 2400
  (nubes del mosaico tapadas; agua solo en terreno plano y azul ≥ verde; nieve con lenguas radiales en el Fuji).
  Pagoda de cinco pisos (madera, teja gris, sōrin de bronce), torii myōjin bermellón con kasagi negro, cedros.
  Fujiyoshida (35,485 N 138,80 E). Cámara con teleobjetivo (fov 19) desde el NE, más baja (altoMin 14) pero lejos (96).
- Horizonte: franja suave del color de la niebla en la línea del horizonte (sin corte mar/cielo).

## Japón 2.ª vuelta y lagos (1-dic, 22 h)
- Japón: --exag 2.5 --nieve 2100 --sat .72. Nieve: cota + lenguas polares + quebradas (cóncavo) + manchones ralos abajo.
  Sitio a escala .045 (pagoda ≈1,5 u, el Fuji ≈8,5 u). Cámara: teleobjetivo que se cierra (fov 30→10), llega en 4 s,
  altoMin 12, distancia 72. Pagoda bermellón con yeso blanco, ménsulas, cabios de puntas blancas, barandas; sugi en capas.
  Cielo: esfera con niebla (sin franja); se quitó la franja del horizonte.
- Generador: lagos de altura (no tocan el borde y su orilla está a ≥5 m) quedan planos a la cota de su orilla y brillan como
  agua (se suman a la máscara *-rio.png). Grecia y Egipto regenerados con esto.
- Egipto: templo del valle con sillares de granito rojizo moteado; calzada con su largo real (bloques de caliza sin estirar).

## Reglas del proyecto Cronocartas
- No hacer push sin confirmación.
- Nunca commitear docs/Cronocartas-propuesta-e-implicancias.pdf.

## Escandinavia (parada 'asgard')
- Región: `python3 gen_region.py noruega 7.25 61.3 1.6 0.9 --fuente tiles --zalt 11 --zcol 12 --exag 3.3 --nieve 1300 --sat .85 --valles --caminos --lago-min 1500 --paredes`
  (--paredes: la ladera cae casi vertical al agua; --caminos tapa carreteras en laderas; --lago-min deja como tierra los charcos chicos).
- Sitio: Kaupanger (7.2252 E, 61.1843 N). `recortes` abre en fiordo el espolón cónico frente al sitio.
- Casa larga E–O (tablas verticales reales, contrafuertes, puerta al sur, tejuelas con relieve, cumbrera curva, lumbrera y humo);
  drakkar E–O amarrado a un muelle N–S; armado legible: quilla → roda y codaste → tracas → cuadernas y cubierta → mástil que se iza →
  verga y vela que se despliega → jarcia → escudos → timón (modos 'coloca', 'iza', 'despliega' en animar()).
- Terreno del fiordo en el shader (`zonas: [límite del bosque, roca, intensidad, bosque]`): bosque oscuro bajo, farallones grises,
  brezal y nieve en cumbres; relieve fino por normales (`relieveH`).
- Luz: sol [20°, 316°] dorado (se eligió con un barrido de sombras: ilumina casa y barco), cielo de Sky (no plano) para que el agua
  (Water.js, `reflejo`) refleje montañas y cielo; `bruma` baja con máscara por altura del terreno; `cascadas` trazadas por máxima pendiente.
- Cámara a ras del agua: `cerca: .03` (plano cercano) para que el agua no se recorte.
- Depuración: foto.py acepta `sondeo`, `mapa:R,n`, `horiz`, `js:<expresión>` (window.A() da el estado de la parada).

## Cambios generales (dic. 2026)
- Detalle de suelo de cerca en todas las paradas (pasto/grava/guijarros a la escala de cada parada; se apaga con la distancia).
- La oclusión ambiental se calcula sin el agua ni el cielo (quita la línea tenue del horizonte en Japón).
- Japón: cedros sin facetas (icosaedro subdividido con vértices fundidos); explanada de tierra y grava con borde irregular y difuso.

## Sesión nocturna del 2 de diciembre de 2026
- Bitácora completa en BITACORA.md; cuadros de revisión en revision/ (hoja de contacto: revision/hoja-de-contacto.jpg).
- Regiones nuevas:
  - Teotihuacan: `python3 gen_region.py teotihuacan -98.84 19.69 .5 .4 --fuente tiles --zalt 12 --zcol 13 --exag 2 --valles --caminos`
  - China (Wudang): `python3 gen_region.py china 111.0 32.4 .6 .45 --fuente tiles --zalt 12 --zcol 13 --exag 2.2 --valles --caminos --lago-min 1500 --sat .85` (se borró china-rio.png)
  - Noruega (actual): `python3 gen_region.py noruega 7.25 61.3 1.6 0.9 --fuente tiles --zalt 11 --zcol 12 --exag 3.0 --nieve 1300 --sat .85 --valles --caminos --lago-min 1500 --paredes`
- Paradas: olimpo, nilo, yokai, asgard, quintosol, jade; cierre en cierre.html.

## Sesión del 2 de diciembre (ciclo de día y noche)
- Regiones nuevas:
  - Noruega (actual, exageración 2): `python3 gen_region.py noruega 7.25 61.3 1.6 0.9 --fuente tiles --zalt 11 --zcol 12 --exag 2.0 --nieve 1300 --sat .85 --valles --caminos --lago-min 1500 --paredes`
  - Terreno lejano: `python3 gen_region.py noruega-lejos 7.25 61.3 5.0 2.4 --fuente tiles --zalt 9 --zcol 10 --N 512 --NC 2048 --exag 2.0 --nieve 1300 --sat .85 --valles --caminos --lago-min 200` (se borró noruega-lejos-rio.png)
  - `python3 gen_region.py teotihuacan-lejos -98.84 19.69 3.0 2.4 --fuente tiles --zalt 9 --zcol 10 --N 512 --NC 2048 --exag 2 --valles --caminos`
  - `python3 gen_region.py china-lejos 111.0 32.4 2.4 1.8 --fuente tiles --zalt 9 --zcol 10 --N 512 --NC 2048 --exag 2.2 --valles --caminos --sat .85`
- Globo: `python3 foto.py "globo.html?tramo=vuelo" 1.4 2.3 3.2` (0–4,5 s) y `python3 foto.py "globo.html?tramo=cierre" 0.6 7.8` (0–8 s).
- Japón dura ahora hasta t = 9,6 (la salida con el ocaso tras el Fuji).
- `cierre.html` se reemplazó por `globo.html?tramo=cierre`.

## Vuelta de vegetación, globo y línea de tiempo (8 de diciembre)
- `vegetacion.js`: instancias por especie (InstancedMesh) que se colocan según el índice de verde y el brillo del satélite,
  la altura, la pendiente y la distancia al agua. Excluye el agua, los edificios (sus cajas más un margen) y las calzadas.
  Las especies se agrupan en bosquetes con ruido suave (`escGrupo`, `agrupar: false` lo apaga) y se desvanecen hacia el
  borde del área. Los campos (`parcelas`: campo, arrozal, milpa) son paños de 3×3 celdas que siguen el relieve, con bordes
  suaves y semitransparentes. Se plantan primero y los árboles no caen dentro. La configuración va en `vegetacion` de cada
  parada en `paradas.js`; `?sinveg` la apaga.
- Terreno: `dunas` (Egipto) agrega relieve de dunas en la arena del shader.
- Regiones nuevas para el globo (se versionan como las demás regiones; las teselas de origen no):
  `python3 gen_region.py globo-noruega 8.0 61.0 14 7 --fuente tiles --zalt 8 --zcol 9 --N 512 --NC 4096 --exag 3 --nieve 1300 --sat .9 --paredes`
  `python3 gen_region.py globo-china 113.0 32.6 9 5.5 --fuente tiles --zalt 8 --zcol 10 --N 512 --NC 4096 --exag 3 --sat .9 --valles`
  `globo.html` las pone como parches sobre el Blue Marble: tierra con relieve y fiordos plateados a la luz de la luna.
- `linea-de-tiempo.json`: tramo de música (ocaso.ogg, 95–159 s, fundidos 0,5/1 s), tramos del tráiler y marcas.
  El clímax (música 154,5 s = tráiler 59,5 s) cae en el cierre a 4,5 s: el sol estalla sobre el limbo.
  El cierre dura 9 s (`MARCAS` en globo.html). El sonido sigue en espera; el comando de ffmpeg está en el JSON.

## Viajes entre paradas y video de prueba (8 de diciembre, tarde)
- `paso-nubes.js`: paso por las nubes común a `escena3d.html` y `globo.html` (tintes, tramos de cada parada y duración del paso).
- `globo.html?tramo=viaje&de=<parada>&a=<parada>&dur=4.16`: un viaje. `globo.html?tramo=cierre`: el cierre de 9 s.
- `video/render.py` lee `linea-de-tiempo.json` y renderiza cada tramo a 1280×720 y 30 cuadros/s; `video/armar.sh` une
  los cuadros en orden, corta la música (75–159 s) y arma `trailer-prueba-84s-720p.mp4`.

## Orden nuevo y cierre hacia el sol (8 de diciembre, tarde)
- `paso-nubes.js` define también `ORDEN` (el recorrido), `CIERRE` (tiempos locales del cierre en Yōkai) y `CREDITOS`.
- El cierre se dibuja en `escena3d.html?parada=yokai` después de su tiempo 9,6 (hasta 17,5).
- `focoRadio` en una parada limita la «obra» a las piezas cercanas al centro (la cámara se acerca a esa pieza).
