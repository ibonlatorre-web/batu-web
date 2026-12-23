/* Mapa interactivo de Donostia y Vitoria-Gasteiz.
   Motor: MapLibre GL (lib/). Datos: OpenStreetMap y Overture Maps (datos/mapa-*.js).
   No usa claves ni servidores externos: todo va dentro de la app. */
const carga = {};
const traer = (url, tipo = 'script') => carga[url] ||= new Promise((ok, mal) => {
  const e = document.createElement(tipo);
  if (tipo === 'link') { e.rel = 'stylesheet'; e.href = url; } else e.src = url;
  e.onload = ok; e.onerror = () => { delete carga[url]; e.remove(); mal(new Error(url)); };
  document.head.prepend(e);
});
const LETRA = ['Figtree Medium', 'Figtree Semibold'];
const prepararMapa = ciudad => Promise.all([
  traer('lib/maplibre-gl.css', 'link'), traer('lib/maplibre-gl.js'), traer(`datos/mapa-${ciudad}.js`),
  ...LETRA.map(f => document.fonts.load(`16px "${f}"`, 'aşñ').catch(() => {})),
]);

/* Iconos de los sitios: color y dibujo en una cuadrícula de 24 */
const SITIOS = {
  comer: ['#C9621C', 'M8 5v5M6 5v3.500a2 2 0 0 0 4 0V5M8 11v8M16 19v-6h-2.500V8.500C13.5 6.500 14.500 5 16 5z'],
  bar: ['#C9621C', 'M6 9h9v5a3.500 3.500 0 0 1-3.500 3.500h-2A3.500 3.500 0 0 1 6 14zM15 10.500h1.500a2 2 0 0 1 0 4H15M9 6.500V5M12 6.500V5'],
  tienda: ['#3F6FB5', 'M6.500 9h11l1 10h-13zM9 11V8a3 3 0 0 1 6 0v3'],
  salud: ['#DA3246', 'M12 6v12M6 12h12'],
  hotel: ['#B4508F', 'M5 7v11M5 15.500h14V18M19 15.500V13a2 2 0 0 0-2-2h-6v4.500M8 12.500h.01'],
  cultura: ['#935E7A', 'M5 10l7-4.500 7 4.500zM5.500 18.500h13M8 10.500v7.500M12 10.500v7.500M16 10.500v7.500'],
  escuela: ['#5B5560', 'M4.500 10.500L12 7l7.500 3.500L12 14zM8 12.500V16c2.500 1.800 5.500 1.800 8 0v-3.500'],
  servicio: ['#5B5560', 'M6.500 19V6h11v13zM10 9.500h.01M14 9.500h.01M10 13h.01M14 13h.01M12 19v-2.500'],
  templo: ['#7D6E78', 'M12 5v14M8 9.500h8'],
  bus: ['#2F7FA8', 'M7 6h10v10.500H7zM7 12h10M9 19v-2.500M15 19v-2.500'],
  tren: ['#2F7FA8', 'M8 5.500h8v10H8zM8 11h8M9.500 15.500L7.500 19M14.500 15.500l2 3.500'],
  parking: ['#3F6FB5', 'M9.500 18.500v-13H13a3.500 3.500 0 0 1 0 7.500H9.500'],
};
function iconoSitio(t, lado = 22) {
  const r = 3, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = lado * r;
  x.scale(r, r); x.beginPath(); x.arc(lado / 2, lado / 2, lado / 2 - .5, 0, 7); x.fillStyle = '#fff'; x.fill();
  x.beginPath(); x.arc(lado / 2, lado / 2, lado / 2 - 2, 0, 7); x.fillStyle = SITIOS[t][0]; x.fill();
  const k = (lado - 7) / 24; x.translate(3.500, 3.500); x.scale(k, k); x.strokeStyle = '#fff'; x.lineWidth = 2.300; x.lineCap = x.lineJoin = 'round';
  x.stroke(new Path2D(SITIOS[t][1])); return x.getImageData(0, 0, c.width, c.height);
}

const VACIO = { type: 'FeatureCollection', features: [] };
function estiloMapa(d) {
  const z = (...p) => ['interpolate', ['exponential', 1.5], ['zoom'], ...p];
  const es = (...v) => ['in', ['get', 'r'], ['literal', v]], redondo = { 'line-cap': 'round', 'line-join': 'round' };
  const sin = n => ['!=', ['coalesce', ['get', 'f'], 0], n], tunel = ['==', ['get', 'f'], 1];
  const zona = (id, tipos, color, extra = {}) => ({ id, type: 'fill', source: 'zonas', filter: ['in', ['get', 't'], ['literal', tipos]], paint: { 'fill-color': color, ...extra } });
  const via = (id, filtro, color, ancho, extra = {}, mas = {}) => ({ id, type: 'line', source: 'calles', filter: filtro, layout: redondo, paint: { 'line-color': color, 'line-width': ancho, ...extra }, ...mas });
  const A = { calle: [12, .5, 14, 1.800, 16, 7, 18, 20, 20, 60], media: [11, 1, 14, 4, 16, 11, 18, 28, 20, 80], grande: [11, 1.600, 14, 5.500, 16, 14, 18, 34, 20, 90], fina: [14, .4, 16, 3, 18, 9, 20, 28] };
  const borde = a => a.map((v, i) => (i % 2 ? v + (a[i - 1] < 14 ? .8 : 2) : v));
  const texto = (color, tam, extra = {}) => ({ layout: { 'text-field': ['get', 'n'], 'text-font': [LETRA[0]], 'text-size': tam, ...extra }, paint: { 'text-color': color, 'text-halo-color': '#fff', 'text-halo-width': 1.500 } });
  const nombreVia = (id, filtro, tam, desde) => ({ id, type: 'symbol', source: 'calles', minzoom: desde, filter: ['all', ['has', 'n'], filtro], ...texto('#5E5459', tam, { 'symbol-placement': 'line', 'symbol-spacing': 280, 'text-max-angle': 32, 'text-padding': 6 }) });
  const fuente = (data, mas = {}) => ({ type: 'geojson', data, tolerance: .3, maxzoom: 16, ...mas });
  return {
    version: 8, light: { anchor: 'viewport', color: '#fff', intensity: .16, position: [1.2, 200, 35] },
    sources: { zonas: fuente(d.zonas), calles: fuente(d.calles), edificios: fuente(d.edificios), nombres: fuente(d.nombres), sitios: fuente(d.sitios), huecos: { type: 'geojson', data: VACIO }, ruta: { type: 'geojson', data: VACIO } },
    layers: [
      { id: 'tierra', type: 'background', paint: { 'background-color': '#F6F2EF' } },
      zona('industria', ['industria'], '#EFEAE8'), zona('hierba', ['hierba'], '#E1EDD5'), zona('bosque', ['bosque'], '#CFE4C2'),
      zona('escuela', ['escuela'], '#F7E9D2'), zona('hospital', ['hospital'], '#F9DFE0'), zona('parque', ['parque'], '#CDE8BF'), zona('juego', ['juego', 'campo'], '#BFE0B4'),
      zona('arena', ['arena'], '#FBEBC2'), zona('roca', ['roca'], '#DED7D2'), zona('agua', ['agua'], '#AFDCEB'), zona('plaza', ['plaza'], '#FCFAF9'),
      { id: 'arroyos', type: 'line', source: 'calles', filter: ['in', ['get', 't'], ['literal', ['arroyo', 'rio']]], paint: { 'line-color': '#AFDCEB', 'line-width': z(12, .6, 16, 2.500, 19, 8) } },
      via('tuneles', ['all', tunel, ['<', ['coalesce', ['get', 'r'], 99], 8]], '#D9CFD2', z(...A.fina), { 'line-dasharray': [2, 2] }, { minzoom: 13, layout: {} }),
      via('sendas', ['all', es(8), sin(1)], '#D2C4BE', z(14, .6, 16, 1.300, 18, 3, 20, 8), { 'line-dasharray': [2, 1.500] }, { minzoom: 14.500, layout: {} }),
      via('escaleras', ['all', es(9), sin(1)], '#C4B3AE', z(15, 1.500, 18, 6, 20, 16), { 'line-dasharray': [.35, .35] }, { minzoom: 15.500, layout: {} }),
      { id: 'edificios', type: 'fill', source: 'edificios', minzoom: 14, paint: { 'fill-color': '#E9E1DE', 'fill-outline-color': '#D3C7C4', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 14.700, 1] } },
      via('b-fina', ['all', es(7), sin(1)], '#E0D6D4', z(...borde(A.fina)), {}, { minzoom: 14 }),
      via('b-calle', ['all', es(5, 6), sin(1)], '#DDD2D0', z(...borde(A.calle)), {}, { minzoom: 13 }),
      via('b-media', ['all', es(3, 4), sin(1)], '#D8CBC9', z(...borde(A.media))),
      via('b-grande', ['all', es(1, 2), sin(1)], '#E5BE5C', z(...borde(A.grande))),
      via('fina', ['all', es(7), sin(1)], '#FFFFFF', z(...A.fina), {}, { minzoom: 14 }),
      via('peatonal', ['all', es(6), sin(1)], '#F8F1EC', z(...A.calle), {}, { minzoom: 13 }),
      via('calle', ['all', es(5), sin(1)], '#FFFFFF', z(...A.calle)),
      via('media', ['all', es(3, 4), sin(1)], '#FFFFFF', z(...A.media)),
      via('grande', ['all', es(1, 2), sin(1)], '#FFE29A', z(...A.grande)),
      via('tren', ['all', es(20, 21), sin(1)], '#A99AA2', z(12, 1, 16, 2.500, 19, 6), {}, { layout: {} }),
      via('traviesas', ['all', es(20), sin(1)], '#FFFFFF', z(12, .4, 16, 1.300, 19, 4), { 'line-dasharray': [4, 4] }, { minzoom: 14, layout: {} }),
      { id: 'edificios3d', type: 'fill-extrusion', source: 'edificios', minzoom: 14, layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': ['interpolate', ['linear'], ['get', 'h'], 0, '#F0E9E6', 40, '#DFD3D0'], 'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 14, 0, 14.800, ['get', 'h']], 'fill-extrusion-opacity': .92 } },
      { id: 'ruta-borde', type: 'line', source: 'ruta', filter: ['==', ['get', 't'], 'ruta'], layout: redondo, paint: { 'line-color': '#fff', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 7, 17, 13] } },
      { id: 'ruta', type: 'line', source: 'ruta', filter: ['==', ['get', 't'], 'ruta'], layout: redondo, paint: { 'line-color': '#DA3246', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 4, 17, 8] } },
      { id: 'ruta-suelta', type: 'line', source: 'ruta', filter: ['==', ['get', 't'], 'suelta'], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#DA3246', 'line-width': 4, 'line-dasharray': [.1, 2] } },
      nombreVia('n-calle', es(5, 6), ['interpolate', ['linear'], ['zoom'], 15, 11, 19, 15], 15),
      nombreVia('n-grande', es(1, 2, 3, 4), ['interpolate', ['linear'], ['zoom'], 13, 11, 19, 16], 13.200),
      { id: 'sitios', type: 'symbol', source: 'sitios', minzoom: 13, filter: ['>=', ['zoom'], ['step', ['get', 'p'], 13, .5, 14.500, 2, 15.300, 4.500, 16, 6, 16.500]],
        layout: { 'icon-image': ['get', 't'], 'icon-size': ['interpolate', ['linear'], ['zoom'], 14, .75, 17, 1], 'text-field': ['coalesce', ['get', 'n'], ''], 'text-font': [LETRA[0]], 'text-size': ['interpolate', ['linear'], ['zoom'], 14, 11, 18, 13], 'text-variable-anchor': ['left', 'right', 'top', 'bottom'], 'text-radial-offset': 1.050, 'text-justify': 'auto', 'text-max-width': 8, 'text-optional': true, 'symbol-sort-key': ['get', 'p'], 'icon-padding': 5 },
        paint: { 'text-color': ['match', ['get', 't'], ...Object.entries(SITIOS).filter(([k]) => k !== 'parking').flatMap(([k, v]) => [k, v[0]]), '#3F6FB5'], 'text-halo-color': '#fff', 'text-halo-width': 1.500 } },
      { id: 'n-parque', type: 'symbol', source: 'nombres', filter: ['all', ['!=', ['get', 't'], 'agua'], ['>=', ['zoom'], ['get', 'z']]], ...texto(['match', ['get', 't'], 'plaza', '#6B5F65', '#3F7A3C'], 12, { 'text-max-width': 7 }) },
      { id: 'n-agua', type: 'symbol', source: 'nombres', filter: ['==', ['get', 't'], 'agua'], ...texto('#2F7FA8', 14, { 'text-max-width': 7, 'text-letter-spacing': .04 }), minzoom: 12 },
      /* sitio reservado bajo los lugares de BATU, para que otros nombres no los tapen */
      { id: 'huecos', type: 'symbol', source: 'huecos', layout: { 'icon-image': ['get', 'i'], 'icon-anchor': 'top', 'icon-offset': [0, -58], 'icon-allow-overlap': true, 'icon-padding': 0 } },
    ],
  };
}

class MapaBatu {
  constructor(caja, ciudad, { centro, zoom, alTocar, alGirar }) {
    const d = MAPAS[ciudad]; this.b = d.b;
    if (ciudad === 'ssd' && !d.mar) { // más mar al norte, para que los lugares de la costa no queden bajo los filtros
      const [o, , e, n] = d.b, s = n + (d.mar = .01);
      d.zonas.features.push({ type: 'Feature', properties: { t: 'agua' }, geometry: { type: 'Polygon', coordinates: [[[o, n], [e, n], [e, s], [o, s], [o, n]]] } });
    } this.pines = [];
    const m = this.m = new maplibregl.Map({
      container: caja, style: estiloMapa(d), center: centro, zoom, maxZoom: 19.500, minZoom: 12, maxPitch: 60,
      maxBounds: [[d.b[0], d.b[1]], [d.b[2], d.b[3] + (d.mar || 0)]], attributionControl: false, fadeDuration: 150, renderWorldCopies: false,
    });
    m.on('error', e => console.warn('mapa:', e.error?.message));
    m.on('styleimagemissing', e => {
      if (e.id.startsWith('hueco-') && !m.hasImage(e.id)) { const w = +e.id.slice(6); m.addImage(e.id, { width: w, height: 80, data: new Uint8Array(w * 80 * 4) }); }
      if (SITIOS[e.id] && !m.hasImage(e.id)) m.addImage(e.id, iconoSitio(e.id), { pixelRatio: 3 }); });
    m.on('click', e => {
      const { x, y } = e.point, f = m.queryRenderedFeatures([[x - 10, y - 10], [x + 10, y + 10]], { layers: ['sitios'] }).find(q => q.properties.n);
      alTocar(f ? { ...f.properties, pos: f.geometry.coordinates } : null);
    });
    m.on('move', () => this.dibujar());
    const giro = () => {
      const tres = m.getPitch() > 8;
      if (tres !== this.tres && m.getLayer('edificios3d')) { this.tres = tres; m.setLayoutProperty('edificios3d', 'visibility', tres ? 'visible' : 'none'); }
      alGirar(m.getBearing(), tres);
    };
    m.on('pitch', giro); m.on('rotate', giro);
  }
  quitar() { this.m.remove(); }
  dentro([x, y]) { const b = this.b; return x > b[0] && x < b[2] && y > b[1] && y < b[3]; }
  get zoom() { return this.m.getZoom(); }
  /* oculta el nombre de un lugar si taparía a otro; al ampliar vuelve a salir */
  dibujar() {
    const puestos = [];
    for (const { el, pos } of [...this.pines].sort((a, b) => b.el.classList.contains('on') - a.el.classList.contains('on') || a.el.dataset.orden - b.el.dataset.orden)) {
      if (el.tagName !== 'BUTTON') continue;
      const p = this.m.project(pos);
      el.classList.toggle('mudo-n', puestos.some(q => Math.abs(q.x - p.x) < 110 && Math.abs(q.y - p.y) < 62));
      puestos.push(p);
    }
  }
  poner(pos, el) { this.pines.push({ el, pos, mk: new maplibregl.Marker({ element: el, anchor: 'top-left' }).setLngLat(pos).addTo(this.m) }); }
  vaciar() { this.pines.forEach(p => p.mk.remove()); this.pines = []; }
  reservar() {
    const pon = () => this.m.getSource('huecos')?.setData({ type: 'FeatureCollection', features: this.pines.map(({ el, pos }) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: pos }, properties: { i: `hueco-${Math.max(44, Math.min(190, Math.round(el.textContent.length * 7.4)))}` } })) });
    this.m.isStyleLoaded() ? pon() : this.m.once('load', pon);
  }
  /* r: resultado de RedAPie.camino, o null para quitar la ruta */
  trazar(r) {
    const linea = (t, c) => ({ type: 'Feature', properties: { t }, geometry: { type: 'LineString', coordinates: c } });
    const datos = r ? { type: 'FeatureCollection', features: [linea('ruta', r.linea), ...r.sueltos.map(s => linea('suelta', s))] } : VACIO;
    this.trazo = datos; const pon = () => this.m.getSource('ruta')?.setData(this.trazo);
    this.m.getSource('ruta') ? pon() : this.m.once('style.load', pon);
    if (!r) return;
    const b = new maplibregl.LngLatBounds(); [...r.linea, ...r.sueltos.flat()].forEach(p => b.extend(p));
    this.m.fitBounds(b, { padding: { top: 175, bottom: 215, left: 56, right: 64 }, maxZoom: 17, duration: 800 });
  }
  /* aro sobre el sitio tocado */
  marcar(pos) {
    this.aro?.remove(); this.aro = null; if (!pos) return;
    const el = document.createElement('span'); el.className = 'aro'; this.aro = new maplibregl.Marker({ element: el }).setLngLat(pos).addTo(this.m);
  }
  /* abajo: píxeles tapados por la ficha, para centrar en la zona visible */
  volar(pos, zoom = this.zoom, abajo = 0) { this.m.easeTo({ center: pos, zoom, offset: [0, -abajo / 2], duration: 700 }); }
  inclinar() { this.m.easeTo(this.m.getPitch() > 8 ? { pitch: 0, duration: 600 } : { pitch: 55, zoom: Math.max(16, this.zoom), duration: 800 }); }
  norte() { this.m.easeTo({ bearing: 0, pitch: 0, duration: 500 }); }
}
