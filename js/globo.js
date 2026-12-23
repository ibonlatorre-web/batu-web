/* BATU · globo interactivo del hero
   Gira con el ratón o el dedo, y al tocar un país muestra cuántas personas
   nacidas allí viven en Euskadi (INE, Padrón a 1 de enero de 2022). */
(function () {
  'use strict';

  var svgEl = document.getElementById('globe');
  if (!svgEl || !window.d3 || !window.topojson || !window.BATU_MUNDO) return;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // En el móvil gira a unas 20 imágenes por segundo: se ve igual de suave y gasta menos batería
  var coarse = window.matchMedia('(hover: none)').matches;
  var FRAME = coarse ? 48 : 32;
  var BASEP = coarse ? 0.9 : 0.4; // detalle del trazo en reposo
  var DATA = window.BATU_PAISES || {};
  var NAMES = window.BATU_NOMBRES || {};
  var fmt = new Intl.NumberFormat('es-ES');

  var S = 640;                 // tamaño del viewBox
  var R = S / 2 - 6;           // radio del globo
  var EUSKADI = [-2.6, 43.05]; // lon, lat
  var SPAIN = '724';

  /* Escala secuencial: un solo tono (lila → malva de la marca), de claro a oscuro */
  var BINS = [1000, 5000, 10000, 20000];
  var COLORS = ['#EBD7E6', '#D4A1CA', '#B77CA4', '#935E7A', '#5E3550'];
  var NODATA = '#E7E2E0';
  var LABELS = ['Menos de 1.000', '1.000 – 4.999', '5.000 – 9.999', '10.000 – 19.999', '20.000 o más'];

  function binOf(v) { var i = 0; while (i < BINS.length && v >= BINS[i]) i++; return i; }
  function fillOf(id) {
    if (id === SPAIN) return '#F4C3C9';
    var v = DATA[id];
    return v == null ? NODATA : COLORS[binOf(v)];
  }
  function nameOf(d) { return NAMES[d.id] || (d.properties && d.properties.name) || 'Territorio'; }

  /* ---------- Proyección y capas ---------- */
  var projection = d3.geoOrthographic()
    .scale(R).translate([S / 2, S / 2]).clipAngle(90).precision(BASEP)
    .rotate([12, -28, 0]);
  var path = d3.geoPath(projection);

  var world = topojson.feature(BATU_MUNDO, BATU_MUNDO.objects.countries).features;
  var borders = topojson.mesh(BATU_MUNDO, BATU_MUNDO.objects.countries, function (a, b) { return a !== b; });

  var svg = d3.select(svgEl);
  var gSphere = svg.append('path').datum({ type: 'Sphere' }).attr('class', 'g-sphere');
  var gGrat = svg.append('path').datum(d3.geoGraticule10()).attr('class', 'g-grat');
  var gCountries = svg.append('g').attr('class', 'g-countries')
    .selectAll('path').data(world).join('path')
    .attr('class', 'g-country')
    .attr('fill', function (d) { return fillOf(d.id); });
  var gBorders = svg.append('path').datum(borders).attr('class', 'g-borders');
  var gArc = svg.append('path').attr('class', 'g-arc');
  var gEus = svg.append('g').attr('class', 'g-eus');
  gEus.append('circle').attr('r', 6);
  gEus.append('text').attr('x', 11).attr('y', 4).text('Euskadi');
  svg.append('path').datum({ type: 'Sphere' }).attr('class', 'g-edge');

  var selected = null;
  var tip = document.getElementById('globe-tip');
  var hint = document.getElementById('globe-hint');

  function isVisible(lonlat) {
    var r = projection.rotate();
    return d3.geoDistance(lonlat, [-r[0], -r[1]]) < Math.PI / 2 - 0.02;
  }

  function render() {
    svg.selectAll('.g-sphere, .g-grat, .g-borders, .g-edge').attr('d', path);
    gCountries.attr('d', path);
    var e = projection(EUSKADI);
    gEus.attr('transform', 'translate(' + e[0] + ',' + e[1] + ')')
        .style('display', isVisible(EUSKADI) ? null : 'none');
    if (selected && selected.id !== SPAIN) {
      gArc.attr('d', path({ type: 'LineString', coordinates: [d3.geoCentroid(selected), EUSKADI] }));
    } else {
      gArc.attr('d', null);
    }
    placeTip();
  }

  /* ---------- Etiqueta del país ---------- */
  function placeTip() {
    if (!selected) return;
    var c = centroidOf(selected);
    if (!isVisible(c)) { tip.hidden = true; return; }
    var p = projection(c);
    tip.hidden = false;
    tip.style.left = (p[0] / S * 100) + '%';
    tip.style.top = (p[1] / S * 100) + '%';
  }

  // Centroide útil (Francia, EE. UU. y Rusia tienen territorios lejanos)
  var CENTERS = { '250': [2.4, 46.6], '840': [-98.5, 39.5], '643': [60, 58], '528': [5.3, 52.2], '578': [9, 61], '554': [172.5, -41.5] };
  function centroidOf(d) { return CENTERS[d.id] || d3.geoCentroid(d); }

  function select(d) {
    selected = d;
    gCountries.classed('is-selected', function (x) { return x === d; });
    if (!d) { tip.hidden = true; render(); return; }

    var name = nameOf(d);
    var v = DATA[d.id];
    var html;
    if (d.id === SPAIN) {
      html = '<p class="globe__tipname">España</p><p class="globe__tiptxt">Aquí está Euskadi, el punto donde se encuentran todas estas historias.</p>';
    } else if (v != null) {
      html = '<p class="globe__tipname">' + name + '</p>' +
             '<p class="globe__tipnum">' + fmt.format(v) + '</p>' +
             '<p class="globe__tiptxt">' + (v === 1 ? 'persona nacida' : 'personas nacidas') + ' en ' + name + ' ' + (v === 1 ? 'vive' : 'viven') + ' en Euskadi</p>';
    } else {
      html = '<p class="globe__tipname">' + name + '</p><p class="globe__tiptxt">El padrón no da una cifra propia para este país: lo incluye en «Resto de países».</p>';
    }
    tip.innerHTML = html;
    render();
  }

  /* ---------- Giro automático ---------- */
  var spinning = false;
  var timer = null;
  var lastT = 0;
  function startSpin() {
    if (reduceMotion || spinning) return;
    spinning = true;
    lastT = 0;
    // Mientras gira solo: unas 30 imágenes por segundo y trazo algo menos fino,
    // que a esta velocidad no se nota y ahorra mucho trabajo al navegador
    projection.precision(coarse ? 1.8 : 1.2);
    timer = d3.timer(function (t) {
      if (lastT && t - lastT < FRAME) return;
      var dt = lastT ? Math.min(t - lastT, 100) : 16;
      lastT = t;
      var r = projection.rotate();
      projection.rotate([r[0] + dt * 0.006, r[1], r[2]]);
      render();
    });
  }
  function stopSpin() {
    spinning = false;
    if (timer) { timer.stop(); timer = null; }
    if (projection.precision() !== BASEP) { projection.precision(BASEP); render(); }
  }
  var userTouched = false;
  function interacted() {
    stopSpin();
    if (!userTouched) { userTouched = true; hint.classList.add('is-done'); }
  }

  // Sólo gira mientras el globo está en pantalla
  // y empieza cuando la página ya ha terminado de cargar, para no retrasar lo primero que se ve
  function watchSpin() {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && !userTouched) startSpin(); else stopSpin();
        });
      }, { threshold: 0.1 }).observe(svgEl);
    } else {
      startSpin();
    }
  }
  if (document.readyState === 'complete') setTimeout(watchSpin, 600);
  else window.addEventListener('load', function () { setTimeout(watchSpin, 600); });

  /* ---------- Arrastrar para girar ---------- */
  var drag = null;
  svgEl.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    interacted();
    drag = { x: e.clientX, y: e.clientY, r: projection.rotate(), moved: false, k: 0.28 * S / svgEl.getBoundingClientRect().width };
    svgEl.classList.add('is-dragging');
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
    drag.moved = true;
    var lat = Math.max(-75, Math.min(75, drag.r[1] - dy * drag.k));
    projection.rotate([drag.r[0] + dx * drag.k, lat, 0]);
    render();
  });
  window.addEventListener('pointerup', function () {
    if (!drag) return;
    var moved = drag.moved;
    svgEl.classList.remove('is-dragging');
    // Deja que el click sepa si fue un arrastre
    setTimeout(function () { drag = null; }, 0);
    if (moved) svgEl.dataset.dragged = '1'; else delete svgEl.dataset.dragged;
  });

  /* ---------- Tocar un país ---------- */
  gCountries.on('click', function (e, d) {
    if (svgEl.dataset.dragged) return;
    select(selected === d ? null : d);
  });
  svg.select('.g-sphere').on('click', function () { if (!svgEl.dataset.dragged) select(null); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && selected) select(null); });

  /* ---------- Botones de países: girar hasta el país ---------- */
  function flyTo(d) {
    interacted();
    var c = centroidOf(d);
    var from = projection.rotate();
    var to = [-c[0], Math.max(-60, Math.min(60, -c[1] + 8)), 0];
    // camino más corto en longitud
    while (to[0] - from[0] > 180) to[0] -= 360;
    while (from[0] - to[0] > 180) to[0] += 360;
    select(null);
    if (reduceMotion) { projection.rotate(to); select(d); return; }
    var ip = d3.interpolate(from, to);
    var t0 = d3.now(), dur = 1100;
    var tt = d3.timer(function () {
      var k = Math.min(1, (d3.now() - t0) / dur);
      projection.rotate(ip(d3.easeCubicInOut(k)));
      render();
      if (k >= 1) { tt.stop(); select(d); }
    });
  }
  var byId = {};
  world.forEach(function (d) { byId[d.id] = d; });
  document.querySelectorAll('#quick [data-id]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('#quick [data-id]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      if (byId[b.dataset.id]) flyTo(byId[b.dataset.id]);
    });
  });

  /* ---------- Leyenda y tabla ---------- */
  var legend = document.getElementById('legend');
  if (legend) {
    legend.innerHTML = COLORS.map(function (c, i) {
      return '<span class="legend__bin"><i style="background:' + c + '"></i>' + LABELS[i] + '</span>';
    }).join('') + '<span class="legend__bin"><i style="background:' + NODATA + '"></i>Sin dato propio</span>';
  }
  var tbody = document.querySelector('#globe-table tbody');
  if (tbody) {
    var rows = Object.keys(DATA).map(function (id) { return [NAMES[id] || id, DATA[id]]; })
      .filter(function (r) { return typeof r[0] === 'string' && !/^\d+$/.test(r[0]); })
      .sort(function (a, b) { return b[1] - a[1]; });
    tbody.innerHTML = rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + fmt.format(r[1]) + '</td></tr>'; }).join('');
  }

  render();
})();
