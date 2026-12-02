# Genera el terreno real de una parada.
#   python3 gen_region.py nombre lon0 lat0 ancho_grados alto_grados [--fuente tiles|nasa] [--zalt 10] [--zcol 11]
#
# fuente tiles (la buena):
#   relieve  AWS Terrain Tiles (terrarium): altura = R*256 + G + B/256 - 32768 (metros)
#   color    Sentinel-2 cloudless 2016 de EOX (capa s2cloudless_3857, CC BY 4.0). Se verifica en el
#            GetCapabilities que la capa sea la de 2016 antes de bajar nada.
#   costas   la del propio Sentinel-2 (el respaldo nasa usa Natural Earth 10m)
# fuente nasa (respaldo, baja resolución): topografía y Blue Marble de la NASA (img/).
#
# Salida en region/: <nombre>-alt.bin (float32 N×N, unidades de escena / EXAGERA), <nombre>-color.jpg,
# <nombre>-tierra.png y <nombre>.json
import sys, os, json, math, io, argparse, concurrent.futures as cf
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

AQUI = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument('nombre'); ap.add_argument('lon0', type=float); ap.add_argument('lat0', type=float)
ap.add_argument('aw', type=float); ap.add_argument('ah', type=float)
ap.add_argument('--fuente', default='tiles', choices=['tiles', 'nasa'])
ap.add_argument('--zalt', type=int, default=10)     # zoom del relieve (9–11)
ap.add_argument('--zcol', type=int, default=11)     # zoom del color
ap.add_argument('--N', type=int, default=1024)      # grilla de alturas (= vértices de la malla por lado)
ap.add_argument('--NC', type=int, default=4096)     # textura de color
ap.add_argument('--exag', type=float, default=4.0)  # exageración vertical sobre la escala real del mapa
ap.add_argument('--desierto', action='store_true')   # verde solo junto a los ríos (quita riego circular y oasis artificiales)
ap.add_argument('--rios', action='store_true')       # cava los ríos principales (Natural Earth) como agua
ap.add_argument('--nieve', type=float, default=0)    # cota (m) desde la que hay nieve (el mosaico 2016 es de verano)
ap.add_argument('--exag-cumbre', type=float, default=0)   # exageración propia del cerro más alto (el Fuji: 1,5)
ap.add_argument('--crater', type=float, default=0)        # cota (m) donde se corta la cumbre y se abre el cráter
ap.add_argument('--lago-min', type=int, default=0)   # lagos de altura más chicos que esto (px de la malla de color) quedan como tierra
ap.add_argument('--paredes', action='store_true')   # fiordos: la ladera cae casi vertical al agua (sin rampa de orilla)
ap.add_argument('--caminos', action='store_true')   # carreteras en laderas (Noruega): líneas claras, largas y finas, con cualquier pendiente
ap.add_argument('--valles', action='store_true')   # tapa pueblos y caminos claros en los valles angostos del bosque (Japón)
ap.add_argument('--sat', type=float, default=1.08)   # saturación final del color (Japón: verde menos intenso)
ap.add_argument('--depurar', action='store_true')    # guarda region/<nombre>-moderno.png con lo que se tapó
A = ap.parse_args()
nombre, lon0, lat0, aw, ah, N, NC = A.nombre, A.lon0, A.lat0, A.aw, A.ah, A.N, A.NC
W0, E0, S0, N0 = lon0 - aw/2, lon0 + aw/2, lat0 - ah/2, lat0 + ah/2
EXAGERA_ESCENA = 38            # el mismo factor que usa escena3d.html (h * 38 = unidades)
M_POR_UNIDAD = 111_000 / 100   # 1 grado de latitud = 100 unidades de escena

# ---------------- tiles (Web Mercator) ----------------
CACHE = os.path.join(AQUI, 'cache')
TERRARIUM = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
EOX_CAPAS = 'https://tiles.maps.eox.at/wmts/1.0.0/WMTSCapabilities.xml'
EOX_2016 = 's2cloudless_3857'   # la capa sin año es la de 2016; las de 2018 en adelante son NC y no sirven
EOX = 'https://tiles.maps.eox.at/wmts/1.0.0/' + EOX_2016 + '/default/g/{z}/{y}/{x}.jpg'

def sesion():
    import requests
    s = requests.Session(); s.headers['User-Agent'] = 'cronocartas-trailer/1.0 (uso educativo)'
    return s

def verificar_capa_2016(s):
    """Confirma en el GetCapabilities que la capa que vamos a usar es Sentinel-2 cloudless 2016."""
    import xml.etree.ElementTree as ET
    r = s.get(EOX_CAPAS, timeout=60); r.raise_for_status()
    ns = {'w': 'http://www.opengis.net/wmts/1.0', 'o': 'http://www.opengis.net/ows/1.1'}
    for capa in ET.fromstring(r.content).iter('{http://www.opengis.net/wmts/1.0}Layer'):
        ident = capa.findtext('o:Identifier', namespaces=ns)
        if ident == EOX_2016:
            texto = ' '.join(filter(None, [capa.findtext('o:Title', namespaces=ns), capa.findtext('o:Abstract', namespaces=ns)]))
            print('EOX', ident, '→', texto)
            if '2016' not in texto: sys.exit(f'La capa {EOX_2016} no dice 2016 en su descripción; me detengo.')
            return
    sys.exit(f'No encontré la capa {EOX_2016} en el GetCapabilities de EOX; me detengo.')

def baja(s, url, ruta):
    if os.path.exists(ruta): return open(ruta, 'rb').read()
    import requests, time
    for intento in range(6):
        try: r = s.get(url, timeout=60)
        except requests.exceptions.ConnectionError as e:   # corte pasajero: se reintenta; un 403 de política, no
            if '403' in str(e): sys.exit(f'Bloqueado por la red: {url.split("/")[2]}')
            time.sleep(3 * (intento + 1)); continue
        if r.status_code == 200:
            os.makedirs(os.path.dirname(ruta), exist_ok=True); open(ruta, 'wb').write(r.content); return r.content
        if r.status_code == 404: return None
        if r.status_code in (403, 407):   # bloqueo de red: no se reintenta
            sys.exit(f'Bloqueado ({r.status_code}): {url.split("/")[2]} — {r.text[:120]}')
        import time; time.sleep(2 * (intento + 1))
    r.raise_for_status()

def merc(lon, lat, z):
    n = 2 ** z
    x = (lon + 180) / 360 * n
    y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    return x, y

def mosaico(s, plantilla, z, carpeta, decodificar):
    """Arma el mosaico de tiles que cubre la región y devuelve (imagen, x0, y0) en píxeles del mundo a ese zoom."""
    x0, y0 = merc(W0, N0, z); x1, y1 = merc(E0, S0, z)
    tx = range(int(x0) - 1, int(x1) + 2); ty = range(int(y0) - 1, int(y1) + 2)
    pedidos = [(x, y) for y in ty for x in tx]
    print(f'{carpeta} z{z}: {len(pedidos)} tiles')
    def uno(xy):
        x, y = xy
        datos = baja(s, plantilla.format(z=z, x=x, y=y), os.path.join(CACHE, carpeta, str(z), str(x), f'{y}.bin'))
        return xy, (decodificar(datos) if datos else None)
    piezas = {}
    with cf.ThreadPoolExecutor(4) as ex:
        for xy, a in ex.map(uno, pedidos): piezas[xy] = a
    muestra = next(a for a in piezas.values() if a is not None)
    T = muestra.shape[0]
    out = np.zeros((len(ty) * T, len(tx) * T) + muestra.shape[2:], np.float32)
    for (x, y), a in piezas.items():
        if a is not None: out[(y - ty[0]) * T:(y - ty[0] + 1) * T, (x - tx[0]) * T:(x - tx[0] + 1) * T] = a
    return out, tx[0] * T, ty[0] * T, T

def a_grilla(img, ox, oy, T, z, n, orden=3):
    """Remuestrea un mosaico Mercator a la grilla lon/lat regular n×n de la región."""
    lons = np.linspace(W0, E0, n); lats = np.linspace(N0, S0, n)
    px = (lons + 180) / 360 * (2 ** z) * T - ox - .5
    py = (1 - np.arcsinh(np.tan(np.radians(lats))) / np.pi) / 2 * (2 ** z) * T - oy - .5
    yy, xx = np.meshgrid(py, px, indexing='ij')
    if img.ndim == 2: return ndimage.map_coordinates(img, [yy, xx], order=orden, mode='nearest')
    return np.stack([ndimage.map_coordinates(img[..., c], [yy, xx], order=orden, mode='nearest') for c in range(img.shape[2])], -1)

def terrarium(datos):
    a = np.asarray(Image.open(io.BytesIO(datos)).convert('RGB')).astype(np.float32)
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768

def jpg(datos):
    return np.asarray(Image.open(io.BytesIO(datos)).convert('RGB')).astype(np.float32)

# ---------------- máscara de tierra (Natural Earth 10m) ----------------
def mascara(n):
    mask = Image.new('L', (n, n), 0); d = ImageDraw.Draw(mask)
    P = lambda lon, lat: ((lon - W0) / aw * n, (N0 - lat) / ah * n)
    def anillos(g):
        if g['type'] == 'Polygon': yield g['coordinates']
        else: yield from g['coordinates']
    for f in json.load(open('/tmp/ne/geojson/ne_10m_land.geojson'))['features']:
        for poly in anillos(f['geometry']):
            xs = [c[0] for c in poly[0]]; ys = [c[1] for c in poly[0]]
            if max(xs) < W0 - 1 or min(xs) > E0 + 1 or max(ys) < S0 - 1 or min(ys) > N0 + 1: continue
            d.polygon([P(*c) for c in poly[0]], fill=255)
            for h in poly[1:]: d.polygon([P(*c) for c in h], fill=0)
    for f in json.load(open('/tmp/ne/geojson/ne_10m_lakes.geojson'))['features']:
        for poly in anillos(f['geometry']):
            xs = [c[0] for c in poly[0]]
            if max(xs) < W0 or min(xs) > E0: continue
            d.polygon([P(*c) for c in poly[0]], fill=0)
    return np.asarray(mask.filter(ImageFilter.GaussianBlur(n / 850))).astype(np.float32) / 255

RIO = None
def lineas_rios(n, ancho_px, rango=5):
    """Rasteriza los ríos principales de Natural Earth en una grilla n×n."""
    img = Image.new('L', (n, n), 0); d = ImageDraw.Draw(img)
    P = lambda lon, lat: ((lon - W0) / aw * n, (N0 - lat) / ah * n)
    for f in json.load(open('/tmp/ne/geojson/ne_10m_rivers_lake_centerlines.geojson'))['features']:
        if (f['properties'].get('scalerank') or 9) > rango: continue
        g = f['geometry']; ls = [g['coordinates']] if g['type'] == 'LineString' else g['coordinates']
        for l in ls:
            if any(W0 - .5 <= c[0] <= E0 + .5 and S0 - .5 <= c[1] <= N0 + .5 for c in l):
                d.line([P(*c) for c in l], fill=255, width=max(1, int(round(ancho_px))))
    return np.asarray(img) > 127

def parches(color, ok, tapa, bajo, **_):
    """Rellena cada zona tapada copiando de una sola vez el grano de un trozo de suelo natural cercano
    (un mismo desplazamiento para toda la zona, así la copia es continua y no se repiten sellos).
    Del trozo copiado se toma solo el detalle fino; el tono general es el del relleno suave (bajo)."""
    n = color.shape[0]
    detalle = color - np.stack([ndimage.gaussian_filter(color[..., c], 10) for c in range(3)], -1)
    out = bajo.copy()
    lab, k = ndimage.label(tapa); objs = ndimage.find_objects(lab)
    rng = np.random.default_rng(3)
    for i, sl in enumerate(objs, 1):
        if sl is None: continue
        ys, xs = np.nonzero(lab[sl] == i); ys = ys + sl[0].start; xs = xs + sl[1].start
        tam = max(sl[0].stop - sl[0].start, sl[1].stop - sl[1].start)
        R = int(min(900, max(48, 2.5 * tam))); paso = max(4, tam // 12)
        pend = np.ones(len(ys), bool)
        for ronda in range(4):
            idx = np.nonzero(pend)[0]
            if len(idx) == 0: break
            mu = idx if len(idx) <= 600 else rng.choice(idx, 600, replace=False)
            sy, sx = ys[mu], xs[mu]
            mejor, pm = None, -1
            for dy in range(-R, R + 1, paso):
                for dx in range(-R, R + 1, paso):
                    if abs(dy) < tam * .5 and abs(dx) < tam * .5: continue
                    ty, tx = sy + dy, sx + dx
                    dentro = (ty >= 0) & (ty < n) & (tx >= 0) & (tx < n)
                    if dentro.mean() < .9: continue
                    f = ok[ty[dentro], tx[dentro]].mean() * dentro.mean() - .05 * math.hypot(dy, dx) / R
                    if f > pm: mejor, pm = (dy, dx), f
            if mejor is None or pm < .3: break
            dy, dx = mejor
            ty, tx = ys[idx] + dy, xs[idx] + dx
            v_ = (ty >= 0) & (ty < n) & (tx >= 0) & (tx < n)
            v_[v_] = ok[ty[v_], tx[v_]]
            sel = idx[v_]
            out[ys[sel], xs[sel]] = bajo[ys[sel], xs[sel]] + detalle[ys[sel] + dy, xs[sel] + dx]
            pend[sel] = False
    return out

def limpiar_desierto(color, mar, metros, tapa, sat, v, sdl, px_m):
    """Paisaje de río en el desierto (Egipto): la llanura de inundación queda verde y sin ciudades; todo el
    desierto se rehace con su propio color de fondo (sin pueblos nuevos, parcelas, riego ni caminos)."""
    n = color.shape[0]; r, g, b = color[..., 0], color[..., 1], color[..., 2]
    # 1) la llanura del río: plana y apenas más alta que el río más cercano (relieve real), unida al verde del río
    rio_n = lineas_rios(metros.shape[0], 1.5)
    dist, (iy, ix) = ndimage.distance_transform_edt(~rio_n, return_indices=True)
    llano = (metros <= metros[iy, ix] + 7) & (dist * px_m * n / metros.shape[0] < 25_000)
    llano = ndimage.zoom(llano.astype(np.float32), n / metros.shape[0], order=1) > .5
    verde = ndimage.binary_closing((g > r + 3) & (g >= b) & ~mar, iterations=2)
    rio = ndimage.binary_dilation(lineas_rios(n, 3), iterations=int(round(4000 / px_m)))
    lab, k = ndimage.label(verde); junto = np.unique(lab[rio & verde]); junto = junto[junto > 0]
    valle = ndimage.binary_fill_holes(ndimage.binary_closing((np.isin(lab, junto) | llano) & ~mar, iterations=6))
    valle = ndimage.binary_opening(valle, iterations=3)
    # el agua del Nilo y sus brazos, tal como se ve en la imagen (oscura y azulada, junto a las líneas del río)
    global RIO
    cerca_rio = ndimage.binary_dilation(lineas_rios(n, 3), iterations=int(round(2500 / px_m)))
    agua_r = cerca_rio & (color.max(-1) < 125) & (b >= r - 2) & ~mar
    agua_r = ndimage.binary_closing(ndimage.binary_opening(agua_r, iterations=1), iterations=2)
    lab, k = ndimage.label(agua_r); tam = ndimage.sum(agua_r, lab, range(1, k + 1))
    agua_r = np.isin(lab, 1 + np.where(tam >= 60)[0])
    # donde la ciudad lo tapa (El Cairo), el río se completa con la línea de Natural Earth (solo para el brillo)
    ne = lineas_rios(n, 5) & valle & ~ndimage.binary_dilation(agua_r, iterations=int(round(1500 / px_m)))
    RIO = (RIO if RIO is not None else np.zeros_like(agua_r)) | agua_r | ne
    # 2) en el valle: ciudades y pueblos grandes → campo de alrededor (el río queda)
    base = valle & (sat < .36) & (v > .42) & (sdl > 6)
    urb = ndimage.binary_fill_holes(ndimage.uniform_filter(base.astype(np.float32), 11) > .33)
    urb = ndimage.binary_dilation(urb | (tapa & valle), iterations=2) & ~ndimage.binary_dilation(agua_r, iterations=1)
    ok = valle & ~urb & (g > r) & (color.max(-1) > 70)          # fuente: campo verde (no el agua del río)
    bajo = np.zeros_like(color); falta = np.ones(ok.shape, bool)
    for sig in (30, 90, 250):   # ciudades grandes (El Cairo) necesitan buscar más lejos
        w = ndimage.gaussian_filter(ok.astype(np.float32), sig)
        prom = np.stack([ndimage.gaussian_filter(color[..., c] * ok, sig) for c in range(3)], -1) / np.maximum(w, 1e-5)[..., None]
        usar = falta & (w > .05); bajo[usar] = prom[usar]; falta &= ~usar; del prom, w
    lleno = parches(color, ok, urb, bajo, umbral=.8)
    cv = color * (1 - urb[..., None]) + lleno * urb[..., None]; del lleno, bajo
    import gc; gc.collect()
    # 3) desierto: se conserva el desierto natural (arena, mesetas, uadis) y solo se tapan pueblos nuevos,
    #    parcelas, canteras y caminos: zonas con grano fino o grises, y líneas finas
    lum = color.mean(-1)
    lineas = ((ndimage.white_tophat(lum, size=5) > 14) | (ndimage.black_tophat(lum, size=5) > 14))
    raro = (sdl > 10) | (sat < .27) | lineas
    dsr = ~valle & ~mar
    mod = dsr & (ndimage.uniform_filter((raro & dsr).astype(np.float32), 9) > .3)
    mod = ndimage.binary_closing(mod, iterations=2)
    lab, k = ndimage.label(mod); tam = ndimage.sum(mod, lab, range(1, k + 1))
    mod = ndimage.binary_dilation(np.isin(lab, 1 + np.where(tam >= 20)[0]), iterations=2) & dsr
    okd = dsr & ~mod
    w = ndimage.gaussian_filter(okd.astype(np.float32), 25)
    bajo = np.stack([ndimage.gaussian_filter(color[..., c] * okd, 25) for c in range(3)], -1) / np.maximum(w, 1e-4)[..., None]
    for sig in (80, 250):   # huecos grandes
        hueco = mod & (w < .05)
        if not hueco.any(): break
        w2 = ndimage.gaussian_filter(okd.astype(np.float32), sig)
        b2 = np.stack([ndimage.gaussian_filter(color[..., c] * okd, sig) for c in range(3)], -1) / np.maximum(w2, 1e-5)[..., None]
        bajo[hueco] = b2[hueco]; w = np.where(hueco, w2, w)
    des = color * (1 - mod[..., None]) + parches(color, okd, mod, bajo, umbral=.9) * mod[..., None]
    # 4) desierto natural: beige y ocre pálido, roca expuesta en pendientes y manchas, dunas suaves y el relieve
    #    sombreado con el mismo sol de la escena (oeste-suroeste, bajo): la capa 2016 lo trae plano y amarillo limón
    met = ndimage.zoom(metros, n / metros.shape[0], order=1)
    gy, gx = np.gradient(ndimage.gaussian_filter(met, 2.0), px_m)
    pend = np.hypot(gx, gy)
    L = np.array([-.82, .30, .48]); L /= np.linalg.norm(L)
    K = 4.0
    nn = np.sqrt((K * gx) ** 2 + (K * gy) ** 2 + 1)
    sombra = np.clip(1 + ((-K * gx * L[0] - K * gy * L[1] + L[2]) / nn - L[2]) * 1.1, .72, 1.15)
    rng = np.random.default_rng(21)
    def campo(sig, forma=None):
        f = ndimage.gaussian_filter(rng.standard_normal((n, n)).astype(np.float32), sig if forma is None else forma)
        return (f - f.mean()) / f.std()
    ocre = np.clip(.45 + .35 * campo(70) + .15 * campo(18), 0, 1)[..., None]
    roca = np.clip(pend * 9 + (campo(30) - 1.1) * .3, 0, .45)[..., None]
    dunas = campo(None, (30, 6)) * .6 + campo(None, (70, 14)) * .4       # ondulaciones suaves norte–sur
    beige, ocre_c, roca_c = np.array([216, 199, 164]), np.array([203, 169, 120]), np.array([146, 124, 98])
    base_c = beige * (1 - ocre) + ocre_c * ocre
    base_c = base_c * (1 - roca) + roca_c * roca
    lumd = des.mean(-1); lrel = np.clip(lumd / np.maximum(ndimage.gaussian_filter(lumd, 40), 1), .8, 1.2) ** 1.3
    des = base_c * lrel[..., None] * (1 + .022 * dunas[..., None]) * sombra[..., None]
    wv = ndimage.gaussian_filter(valle.astype(np.float32), 2)[..., None]
    out = cv * wv + des * (1 - wv)
    out = np.where(mar[..., None], color, out)
    print(f'desierto: valle {valle.mean() * 100:.1f}%, ciudades del valle {urb.mean() * 100:.1f}%, desierto tapado {mod.mean() * 100:.1f}%')
    return out, urb | mod

def limpiar_moderno(color, mar, metros, desierto):
    """Tapa lo moderno de la imagen satelital: ciudades, pistas, carreteras anchas y, en el desierto, el riego
    (círculos y parcelas verdes lejos de los ríos). Lo reemplaza por el color del suelo de alrededor."""
    n = color.shape[0]
    mx = color.max(-1); mn = color.min(-1); v = mx / 255; sat = (mx - mn) / (mx + 1)
    lum = color.mean(-1)
    sdl = np.sqrt(np.maximum(ndimage.uniform_filter(lum ** 2, 5) - ndimage.uniform_filter(lum, 5) ** 2, 0))
    # pendiente real (m/m) para no confundir roca gris de montaña con ciudad
    met = ndimage.zoom(metros, n / metros.shape[0], order=1)
    px_m = aw * math.cos(math.radians(lat0)) * 111_000 / n
    gy, gx = np.gradient(met); pend = np.hypot(gx, gy) / px_m
    # ciudad y pistas: claras, poco saturadas, con grano fino (manzanas, techos) y en terreno plano.
    # Se mira la densidad en una ventana para no tocar rocas claras sueltas.
    base = (v > .55) & (sat < .34) & (sdl > 9) & (pend < .12) & ~mar
    urb = ndimage.uniform_filter(base.astype(np.float32), 15) > .4
    urb = ndimage.binary_fill_holes(ndimage.binary_closing(urb, iterations=3))
    lab, k = ndimage.label(urb); tam = ndimage.sum(urb, lab, range(1, k + 1))
    urb = np.isin(lab, 1 + np.where(tam >= 30)[0])
    # carreteras y pistas: líneas finas claras y grises (sombrero de copa morfológico)
    linea = (ndimage.white_tophat(lum, size=5) > 18) & (sat < .2) & (pend < .1) & ~mar
    lab, k = ndimage.label(linea); tam = ndimage.sum(linea, lab, range(1, k + 1))
    linea = np.isin(lab, 1 + np.where(tam >= 25)[0])
    # nubes y sus sombras (el mosaico 2016 tiene algunas en Japón): blanco poco saturado; se tapan igual
    lum_ = color.mean(-1)
    claro = lum_ - ndimage.gaussian_filter(lum_, 25)                 # mucho más claro que lo que lo rodea
    nube = (((v > .78) & (sat < .2)) | ((claro > 28) & (sat < .3) & (v > .4))) & ~mar
    if A.nieve: nube &= met < A.nieve - 100
    nube = ndimage.binary_opening(nube, iterations=1)
    lab, k = ndimage.label(nube); tam = ndimage.sum(nube, lab, range(1, k + 1))
    nube = ndimage.binary_dilation(np.isin(lab, 1 + np.where(tam >= 15)[0]), iterations=8)   # bordes de nube y su halo
    tapa = ndimage.binary_dilation(urb | linea, iterations=2) | nube
    if A.valles:   # cintas claras de pueblos, campos y caminos por el fondo de los valles: más claras que el bosque de al lado
        cinta = (ndimage.white_tophat(lum, size=17) > 20) & (sat < .34) & (pend < .12) & ~mar
        lab, k = ndimage.label(cinta); tam = ndimage.sum(cinta, lab, range(1, k + 1))
        tapa |= ndimage.binary_dilation(np.isin(lab, 1 + np.where(tam >= 20)[0]), iterations=3)
    if A.caminos:
        fino = (ndimage.white_tophat(lum, size=7) > 10) & (sat < .3) & ~mar & (met < (A.nieve or 9e9) - 200)
        lab, k = ndimage.label(fino)
        largas = np.zeros(k + 1, bool)
        for i, sl in enumerate(ndimage.find_objects(lab), 1):
            if sl is None: continue
            diag = math.hypot(sl[0].stop - sl[0].start, sl[1].stop - sl[1].start)
            area = (lab[sl] == i).sum()
            largas[i] = diag >= 28 and area < 4.5 * diag       # largas y finas: caminos, no manchas de roca
        cam = largas[lab]
        print(f'caminos en laderas: {cam.mean() * 100:.2f}%')
        tapa |= ndimage.binary_dilation(cam, iterations=3)
    if desierto:
        return limpiar_desierto(color, mar, metros, tapa, sat, v, sdl, px_m)
    # relleno: promedio del suelo que rodea (convolución normalizada, de cerca a lejos) + grano natural
    ok = (~tapa & ~mar).astype(np.float32)
    lleno = color.copy(); falta = tapa.copy()
    for sig in (6, 18, 50, 140):
        if not falta.any(): break
        w = ndimage.gaussian_filter(ok, sig)
        prom = np.stack([ndimage.gaussian_filter(color[..., c] * ok, sig) for c in range(3)], -1) / np.maximum(w, 1e-4)[..., None]
        usar = falta & (w > .02)
        lleno[usar] = prom[usar]; falta &= ~usar
    lleno = parches(color, ok > 0, tapa, lleno)
    borde = ndimage.gaussian_filter(tapa.astype(np.float32), 1.5)[..., None]
    print(f'moderno tapado: {tapa.mean() * 100:.1f}% de la imagen')
    return color * (1 - borde) + lleno * borde, tapa

def guardar(h, color, m):
    os.makedirs(os.path.join(AQUI, 'region'), exist_ok=True)
    h.astype('<f4').tofile(os.path.join(AQUI, 'region', f'{nombre}-alt.bin'))
    Image.fromarray(np.clip(color, 0, 255).astype(np.uint8)).save(os.path.join(AQUI, 'region', f'{nombre}-color.jpg'), quality=93)
    Image.fromarray((m * 255).astype(np.uint8)).save(os.path.join(AQUI, 'region', f'{nombre}-tierra.png'))
    if RIO is not None:   # máscara del río para el brillo del agua en la escena
        r_ = ndimage.gaussian_filter(RIO.astype(np.float32), .8)
        Image.fromarray((np.clip(r_ * 1.4, 0, 1) * 255).astype(np.uint8)).save(os.path.join(AQUI, 'region', f'{nombre}-rio.png'))
    json.dump({'lon0': lon0, 'lat0': lat0, 'aw': aw, 'ah': ah, 'N': N, 'hmax': float(h.max()), 'fuente': A.fuente},
              open(os.path.join(AQUI, 'region', f'{nombre}.json'), 'w'))
    print(nombre, A.fuente, 'altura máx', float(h.max()), 'color', color.shape)

# ======================================================================
if A.fuente == 'tiles':
    s = sesion()
    import requests
    try: verificar_capa_2016(s)
    except requests.exceptions.ProxyError as e: sys.exit(f'Bloqueado por la red: tiles.maps.eox.at ({e.__context__ or e})')
    # relieve real en metros
    dem, ox, oy, T = mosaico(s, TERRARIUM, A.zalt, 'terrarium', terrarium)
    metros = a_grilla(dem, ox, oy, T, A.zalt, N); del dem
    # color Sentinel-2 cloudless 2016
    col, ox, oy, T = mosaico(s, EOX, A.zcol, 's2c2016', jpg)
    color = a_grilla(col, ox, oy, T, A.zcol, NC).astype(np.float32); del col
    import gc; gc.collect()
    # Costa: el mar de la capa 2016 es un relleno azul oscuro casi plano. Se detecta en la imagen misma
    # (oscuro, azulado y sin textura), así la costa calza al píxel con el color. Luego se crece hacia el
    # agua costera azulada que toca ese mar, para que no quede un borde oscuro.
    mx = color.max(-1); r, b = color[..., 0], color[..., 2]
    sd = np.sqrt(np.maximum(ndimage.uniform_filter(mx ** 2, 7) - ndimage.uniform_filter(mx, 7) ** 2, 0))
    g0 = color[..., 1]
    mar = (mx < 100) & (b > r + 20) & (b >= g0 - 3) & (sd < 6)   # azul ≥ verde: la sombra del bosque no es mar
    mar = ndimage.binary_closing(ndimage.binary_opening(mar, iterations=2), iterations=2)
    lab, n = ndimage.label(mar); tam = ndimage.sum(mar, lab, range(1, n + 1))
    mar = np.isin(lab, 1 + np.where(tam > 400)[0])
    mar = ndimage.binary_propagation(mar, mask=mar | ((mx < 115) & (b > r + 8) & (b >= g0 - 3)))
    # aguas costeras con sedimento (turquesa o verdosas) y lagos: oscuras, azuladas respecto del rojo, lisas
    g_ = color[..., 1]
    agua = (mx < 125) & (b > r + 12) & (g_ > r + 8) & (b >= g_ - 3) & (sd < 8)   # azul ≥ verde: no confunde bosque oscuro
    plano = None
    if True:
        met_nc = ndimage.zoom(metros, NC / metros.shape[0], order=1)
        gyy, gxx = np.gradient(met_nc, aw * math.cos(math.radians(lat0)) * 111_000 / NC)
        plano = np.hypot(gxx, gyy) < .03          # el agua es plana: las sombras del bosque en laderas no
        agua &= plano; mar &= plano | (met_nc < 1)
        del gyy, gxx
    agua = ndimage.binary_opening(agua, iterations=2)
    # y el mar abierto según la batimetría (más de 3 m bajo el nivel del mar y unido al borde de la imagen);
    # las depresiones del interior (Fayum, uadi Natrun) no se inundan
    bajo0 = ndimage.binary_opening(ndimage.zoom(metros, NC / metros.shape[0], order=1) < -3, iterations=2)
    lab, n = ndimage.label(bajo0)
    borde_ids = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); borde_ids = borde_ids[borde_ids > 0]
    # (solo las que además se ven como agua en la imagen: la depresión de Qattara toca el borde y es tierra)
    ve_agua = agua | mar
    for i in borde_ids:
        comp = lab == i
        if (ve_agua & comp).sum() > .2 * comp.sum(): agua |= comp
    lab, n = ndimage.label(agua); tam = ndimage.sum(agua, lab, range(1, n + 1))
    mar |= np.isin(lab, 1 + np.where(tam > 400)[0])
    mar = ndimage.binary_dilation(mar, iterations=2)
    # Lagos de altura (Kawaguchi, Kastoria...): no son mar. Quedan como tierra plana a la cota de su orilla y
    # brillan como agua (máscara del río); si no, se hundirían hasta el nivel del mar como un foso.
    met_nc = ndimage.zoom(metros, NC / metros.shape[0], order=1)
    lab, n = ndimage.label(mar)
    borde_ids = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    lagos = np.zeros_like(mar); cota_lago = np.zeros((NC, NC), np.float32)
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        if i in borde_ids or sl is None: continue
        comp = lab[sl] == i
        if comp.sum() < A.lago_min: mar[sl] &= ~comp; continue   # charcos sueltos en laderas: tierra
        orilla = ndimage.binary_dilation(comp, iterations=3) & ~comp
        z = np.percentile(met_nc[sl][orilla], 20) if orilla.any() else np.median(met_nc[sl][comp])
        if z < 5: continue                       # bajo el nivel del mar o casi (Qarun, lagunas costeras): sigue como agua
        dentro = met_nc[sl][comp]
        if np.percentile(dentro, 90) - np.percentile(dentro, 10) > 45:   # un lago es plano: si el relieve sube adentro,
            mar[sl] &= ~comp; continue                                  # era sombra de ladera, no agua: queda como tierra
        lagos[sl] |= comp; cota_lago[sl][comp] = z
    if lagos.any():
        mar &= ~lagos
        RIO = (RIO if RIO is not None else np.zeros_like(lagos)) | lagos
        print(f'lagos de altura: {lagos.mean() * 100:.2f}%')
    LAGOS = (lagos, cota_lago)
    del met_nc
    # islotes de pocos píxeles se volverían agujas con la exageración vertical: se quitan
    tierra_nc = ~mar
    lab, n = ndimage.label(tierra_nc); tam = ndimage.sum(tierra_nc, lab, range(1, n + 1))
    tierra_nc = np.isin(lab, 1 + np.where(tam >= 12 * (NC / N) ** 2)[0])
    # distancia con signo a la costa (en píxeles de la malla): da una línea de agua suave, sin escalones
    sd = (ndimage.distance_transform_edt(tierra_nc) - ndimage.distance_transform_edt(~tierra_nc)) * (N / NC)
    sd = np.asarray(Image.fromarray(sd.astype(np.float32)).resize((N, N), Image.BOX))
    m = np.clip(sd / 1.5 + .5, 0, 1)
    # relieve sin picos sueltos (filtro de mediana) y apenas suavizado
    metros = ndimage.gaussian_filter(ndimage.median_filter(metros, 3), .6)
    costa = np.clip(sd / 3, 0, 1); costa = costa * costa * (3 - 2 * costa)
    # alturas: metros reales → unidades de escena, con exageración vertical. La orilla sube de a poco desde el
    # agua y el fondo marino baja de a poco (plataforma): la costa no cae como un muro.
    if A.crater:   # cumbre plana cortada por el cráter (el DEM a esta escala la redondea)
        cy, cx = np.unravel_index(np.argmax(metros), metros.shape)
        pxk = aw * math.cos(math.radians(lat0)) * 111 / N
        rk = np.hypot(*(np.mgrid[0:N, 0:N] - np.array([cy, cx])[:, None, None])) * pxk
        metros = np.where(rk < 1.2, np.minimum(metros, A.crater), metros)
        metros = metros - 240 * np.clip(1 - (rk / .38) ** 2, 0, 1)
    exag_px = np.full(metros.shape, A.exag, np.float32)
    if A.exag_cumbre:   # el cerro más alto con su silueta real: base ancha, laderas cóncavas (menos exagerado)
        cy, cx = np.unravel_index(np.argmax(metros), metros.shape)
        pxk = aw * math.cos(math.radians(lat0)) * 111 / N
        rk = np.hypot(*(np.mgrid[0:N, 0:N] - np.array([cy, cx])[:, None, None])) * pxk
        t_ = np.clip((rk - 20) / 12, 0, 1); t_ = t_ * t_ * (3 - 2 * t_)
        exag_px = A.exag_cumbre + (A.exag - A.exag_cumbre) * t_
    hm = np.maximum(metros, 0) / M_POR_UNIDAD * exag_px / EXAGERA_ESCENA
    if A.paredes: costa = np.clip(sd / 2.5, 0, 1) ** .6   # la ladera baja continua y empinada hasta el agua, sin escalón en la orilla
    h = np.where(sd > 0, hm * (costa if A.paredes else (.25 + .75 * costa) * np.clip(sd / 1.5, 0, 1)) + 0.0045 * np.clip(sd / 2, 0, 1),
                 -0.0016 * np.clip(-sd, 0, 1) - 0.018 * np.clip(-sd / 10, 0, 1))
    if LAGOS[0].any():   # el lago, plano a la cota de su orilla
        lg = np.asarray(Image.fromarray(LAGOS[0].astype(np.float32)).resize((N, N), Image.BOX))
        cz = np.asarray(Image.fromarray(LAGOS[1]).resize((N, N), Image.BOX)) / np.maximum(lg, 1e-3)
        hl = cz / M_POR_UNIDAD * exag_px / EXAGERA_ESCENA + 0.0045
        h = np.where(lg > .5, hl, h)
    if A.rios:   # ríos principales como agua (el Nilo y sus brazos)
        cauce = ndimage.gaussian_filter(lineas_rios(N, 2.2).astype(np.float32), .7)
        h = h * (1 - cauce) + cauce * -0.004
    # tope de pendiente: con la exageración vertical, cumbres aisladas junto al mar (p. ej. el monte Athos)
    # quedan como agujas. Ningún píxel puede subir más de PEND sobre su vecino más bajo.
    PEND = 0.04
    for _ in range(40): h = np.minimum(h, ndimage.grey_erosion(h, size=3) + PEND)
    # sin ciudades, pistas ni riego moderno
    color, tapa = limpiar_moderno(color, mar, np.maximum(metros, 0), A.desierto)
    if A.depurar:
        vista = color.copy(); vista[tapa] = vista[tapa] * .4 + np.array([255, 0, 0]) * .6
        Image.fromarray(np.clip(vista, 0, 255).astype(np.uint8)).resize((2048, 2048)).save(os.path.join(AQUI, 'region', f'{nombre}-moderno.png'))
    # color: bajo el agua se extiende el color de tierra más cercano (lo tapa el agua de la escena)
    idx = ndimage.distance_transform_edt(mar, return_distances=False, return_indices=True)
    color = color[idx[0], idx[1]]
    if A.nieve:   # nieve de primavera: densa en la cumbre, en lenguas irregulares por las quebradas, rala hacia abajo
        met = ndimage.zoom(np.maximum(metros, 0), NC / metros.shape[0], order=1)
        pxm = aw * math.cos(math.radians(lat0)) * 111_000 / NC
        gy_, gx_ = np.gradient(met, pxm); pend_ = np.hypot(gx_, gy_)
        # quebradas: zonas cóncavas (laplaciano positivo) guardan nieve más abajo
        conc = ndimage.gaussian_filter(ndimage.laplace(ndimage.gaussian_filter(met, 3)), 2)
        conc = np.clip(conc / (conc.std() + 1e-6), -2.5, 2.5)
        rng = np.random.default_rng(5)
        def ruido(sig):
            f = ndimage.gaussian_filter(rng.standard_normal((NC, NC)).astype(np.float32), sig); return f / f.std()
        # lenguas que bajan: ruido alargado en la dirección de la pendiente, armado en coordenadas polares
        cy, cx = np.unravel_index(np.argmax(met), met.shape)
        yy_, xx_ = np.mgrid[0:NC, 0:NC]
        ang = (np.arctan2(yy_ - cy, xx_ - cx) + np.pi) / (2 * np.pi) * 1440; rad = np.hypot(yy_ - cy, xx_ - cx)
        polar = ndimage.gaussian_filter(rng.standard_normal((1441, 400)).astype(np.float32), (7, 9), mode='wrap'); polar /= polar.std()
        lenguas = ndimage.map_coordinates(polar, [ang, np.clip(rad / 4, 0, 399)], order=1)
        lenguas *= np.clip(1.4 - rad * pxm / 15000, 0, 1) if A.exag_cumbre else 1   # solo en el cono principal (el Fuji)
        cota = met + lenguas * 230 + conc * 160 + ruido(6) * 110 + ruido(1.5) * 40
        espesor = np.clip((cota - A.nieve) / 600, 0, 1)                     # 0 en el límite, 1 bien arriba
        rala = np.clip(ruido(1.8) * .7 + .35 + espesor * 1.6, 0, 1)          # abajo la nieve queda en manchones sueltos
        k_n = np.clip((cota - A.nieve) / 260, 0, 1) * rala * (.6 + .4 * espesor) * np.clip(1.35 - pend_ * .55, .45, 1)
        k_n *= np.clip((met - (A.nieve - 150)) / 250, 0, 1)        # nunca bajo la cota: nada de vetas en cerros bajos
        nieve = np.array([234, 238, 244], np.float32) * (.9 + .1 * np.clip(1 - pend_, 0, 1))[..., None]
        color = color * (1 - k_n[..., None]) + nieve * k_n[..., None]
    # gradación suave (sin inventar detalle): un poco de contraste y calidez
    c = 255 * np.power(np.clip(color / 255, 0, 1), .92)
    lum = c.mean(-1, keepdims=True); color = lum + (c - lum) * A.sat
    guardar(h, color, m)
else:
    # ---- respaldo NASA (lo de antes, pero sin depender de rutas fijas) ----
    def recorte(img, interp, n):
        a = np.asarray(img).astype(np.float32); H, Wd = a.shape[:2]
        xs = (np.linspace(W0, E0, n) + 180) / 360 * Wd - .5
        ys = (90 - np.linspace(N0, S0, n)) / 180 * H - .5
        yy, xx = np.meshgrid(ys, xs, indexing='ij')
        if a.ndim == 2: return ndimage.map_coordinates(a, [yy, xx], order=interp, mode='nearest')
        return np.stack([ndimage.map_coordinates(a[..., c], [yy, xx], order=interp, mode='nearest') for c in range(a.shape[2])], -1)
    m = mascara(N)
    col = recorte(Image.open(os.path.join(AQUI, 'img/earth-blue-marble.jpg')), 3, N)
    topo = recorte(Image.open(os.path.join(AQUI, 'img/earth-topology.png')), 3, N) / 255.0
    rng = np.random.default_rng(int(abs(lon0 * 1000 + lat0)))
    def ruido(oct=7):
        r = np.zeros((N, N), np.float32); a = 1.0
        for o in range(oct):
            sz = 4 * 2 ** o; g = rng.random((sz + 3, sz + 3)).astype(np.float32)
            r += a * ndimage.zoom(g, (N + 3 * N / sz) / (sz + 3), order=3)[:N, :N]; a *= .5
        return (r - r.mean()) / r.std()
    rd = ruido(); rd2 = ruido(5); alt = np.clip(topo, 0, 1); cresta = 1 - np.abs(ruido(8))
    h = alt * 1.0 + (0.02 + 0.35 * alt) * rd * 0.10 + np.abs(rd2) * 0.008 + cresta ** 2 * (0.006 + alt * .25) * .5
    h = np.maximum(h, 0) + 0.006 + np.clip(ndimage.distance_transform_edt(m > .5) / 40, 0, 1) * 0.01
    hl = h.copy(); h = h * m - (1 - m) * 0.02
    bueno = (m > .98) & (col[..., 2] < np.maximum(col[..., 0], col[..., 1]) + 6)
    idx = ndimage.distance_transform_edt(~bueno, return_distances=False, return_indices=True)
    col = col[idx[0], idx[1]]
    col = np.stack([ndimage.gaussian_filter(col[..., k], 2.5) for k in range(3)], -1)
    gy, gx = np.gradient(hl * 60); pend = np.clip(np.hypot(gx, gy) * 1.6, 0, 1)[..., None]
    roca = np.array([128, 116, 98], np.float32); nieve = np.array([238, 240, 244], np.float32)
    c = col * (1 - .55 * pend) + roca * .55 * pend
    nv = np.clip((hl - .25) / .04, 0, 1)[..., None]; c = c * (1 - nv) + nieve * nv
    c = c * (1 + ruido(6)[..., None] * .07)
    c = 255 * np.power(np.clip(c / 255, 0, 1), .8) * 1.08
    lum = c.mean(-1, keepdims=True); c = lum + (c - lum) * 1.15
    c = c * m[..., None] + np.array([18, 40, 62]) * (1 - m[..., None])
    guardar(h, c, m)
