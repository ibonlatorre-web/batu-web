/* Logo del pie: el punto de la «A» sale botando por las letras y vuelve a casa.
   Principios de animación que sigue: anticipación, estirar y aplastar sin cambiar
   el volumen, arcos con gravedad constante, y las letras reaccionan con un muelle.
   Se lanza al ver el logo por primera vez, al pasar el ratón por encima o al tocarlo.
   En m.html solo se lanza al tocar. */
(function () {
  'use strict';
  var svg = document.querySelector('.pie__logo svg');
  if (!svg || document.documentElement.classList.contains('ligero')) return;
  var punto = svg.querySelector('.salto-punto');
  var letras = [].slice.call(svg.querySelectorAll('.salto-letra'));
  var chispas = svg.querySelector('.salto-chispas');

  var R = 26.55, CASA = [323.57, 135.89], G = 2500;
  var ROJO = '#DA3246', AMARILLO = '#FDC950', LILA = '#D4A1CA', MALVA = '#935E7A';
  var cajas, tramos, golpes, TOTAL;

  /* ---------- La coreografía ---------- */
  function preparar() {
    cajas = letras.map(function (l) { return l.getBBox(); });
    var B = cajas[0], T = cajas[2], U = cajas[3];
    var paradas = [
      { x: CASA[0], y: CASA[1] },
      { x: B.x + B.width * 0.42, y: B.y - R, letra: 0, alto: 120, color: AMARILLO },
      { x: T.x + T.width * 0.5,  y: T.y - R, letra: 2, alto: 130, color: LILA },
      { x: U.x + U.width - 30,   y: U.y - R, letra: 3, alto: 85,  color: MALVA },
      { x: CASA[0], y: CASA[1], alto: 130, color: AMARILLO }
    ];
    var t = 0.24; // anticipación
    tramos = []; golpes = [];
    for (var i = 1; i < paradas.length; i++) {
      var a = paradas[i - 1], b = paradas[i];
      var cima = Math.min(a.y, b.y) - b.alto;
      var subida = Math.sqrt(2 * (a.y - cima) / G), bajada = Math.sqrt(2 * (b.y - cima) / G);
      tramos.push({ t0: t, dur: subida + bajada, subida: subida, a: a, b: b, cima: cima, color: b.color });
      t += subida + bajada;
      if (b.letra !== undefined) {
        golpes.push({ t: t, letra: b.letra, x: b.x, y: b.y + R, color: b.color, fuerza: 1 });
        t += 0.075; // contacto
      }
    }
    // Vuelta a casa: dos botes cada vez más pequeños
    golpes.push({ t: t, letra: 1, x: CASA[0], y: 0, color: AMARILLO, fuerza: 0.8, casa: true });
    [24, 7].forEach(function (alto) {
      t += 0.06;
      var medio = Math.sqrt(2 * alto / G);
      tramos.push({ t0: t, dur: medio * 2, subida: medio, a: paradas[4], b: paradas[4], cima: CASA[1] - alto, color: ROJO });
      t += medio * 2;
    });
    // Celebración: una ola corta que recorre las letras desde la A
    [1, 0, 2, 3].forEach(function (l, i) { golpes.push({ t: t + 0.05 + i * 0.07, letra: l, fuerza: 0.45, ola: true }); });
    TOTAL = t + 1.1;
  }

  function muelle(x) { return x < 0 ? 0 : Math.sin(x * 21) * Math.exp(-x * 7.5); }

  /* Deforma el punto a lo largo de un ángulo conservando el área */
  function ponerPunto(x, y, estira, angulo, color) {
    punto.setAttribute('transform', 'translate(' + x + ' ' + y + ') rotate(' + angulo + ') scale(' + estira + ' ' + (1 / estira) + ') rotate(' + (-angulo) + ') translate(' + (-CASA[0]) + ' ' + (-CASA[1]) + ')');
    punto.style.fill = color;
  }
  /* Aplastado contra una superficie: la base del punto no se mueve */
  function aplastar(x, base, k, color) {
    var sx = 1 + 0.42 * k, sy = 1 / sx;
    punto.setAttribute('transform', 'translate(' + x + ' ' + (base - R * sy) + ') scale(' + sx + ' ' + sy + ') translate(' + (-CASA[0]) + ' ' + (-CASA[1]) + ')');
    punto.style.fill = color;
  }

  function dibujar(t) {
    /* punto */
    var puesto = false, i;
    if (t < 0.24) {
      var k = t < 0.18 ? Math.sin((t / 0.18) * Math.PI / 2) : 1 - (t - 0.18) / 0.06;
      aplastar(CASA[0], CASA[1] + R + 7 * k, k * 0.9, ROJO); puesto = true;
    }
    for (i = 0; i < tramos.length && !puesto; i++) {
      var s = tramos[i];
      if (t >= s.t0 && t <= s.t0 + s.dur) {
        var u = t - s.t0, d = u - s.subida;
        var x = s.a.x + (s.b.x - s.a.x) * (u / s.dur);
        var y = s.cima + 0.5 * G * d * d;
        var vx = (s.b.x - s.a.x) / s.dur, vy = G * d;
        var v = Math.sqrt(vx * vx + vy * vy);
        ponerPunto(x, y, 1 + Math.min(0.42, v / 2600), Math.atan2(vy, vx) * 180 / Math.PI, s.color);
        puesto = true;
      }
    }
    for (i = 0; i < golpes.length && !puesto; i++) {
      var g = golpes[i];
      if (!g.ola && t >= g.t && t < g.t + 0.08) {
        var q = Math.sin(Math.PI * (t - g.t) / 0.08);
        if (g.casa) aplastar(CASA[0], CASA[1] + R + 5 * q, q, ROJO);
        else aplastar(g.x, g.y + 9 * q, q, g.color);
        puesto = true;
      }
    }
    if (!puesto) { punto.removeAttribute('transform'); punto.style.fill = ''; }

    /* letras */
    letras.forEach(function (l, n) {
      var dy = 0, giro = 0, sy = 1, b = cajas[n];
      golpes.forEach(function (g) {
        if (g.letra !== n) return;
        var m = muelle(t - g.t) * g.fuerza;
        if (g.ola) { dy -= 17 * m; sy += 0.05 * m; }
        else {
          dy += 17 * m; sy -= 0.11 * m;
          giro += g.casa ? 0 : ((g.x - (b.x + b.width / 2)) / b.width) * 11 * m;
        }
      });
      if (n === 1 && t < 0.3) { var p = Math.sin(Math.PI * Math.min(1, t / 0.3)); sy -= 0.06 * p; }
      var cx = b.x + b.width / 2, base = b.y + b.height;
      l.setAttribute('transform', 'translate(' + cx + ' ' + (base + dy) + ') rotate(' + giro + ') scale(' + (2 - sy) + ' ' + sy + ') translate(' + (-cx) + ' ' + (-base) + ')');
    });

    /* chispas en cada golpe */
    var lineas = '';
    golpes.forEach(function (g) {
      var e = (t - g.t) / 0.34;
      if (g.ola || e < 0 || e > 1) return;
      var sale = 1 - Math.pow(1 - e, 3), sigue = e * e;
      [-165, -130, -90, -50, -15].forEach(function (a) {
        var c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180);
        var r1 = 34 + 46 * sigue, r2 = 34 + 46 * sale;
        if (r2 - r1 > 1) lineas += '<path stroke="' + g.color + '" d="M' + (g.x + c * r1) + ' ' + (g.y + s * r1) + 'L' + (g.x + c * r2) + ' ' + (g.y + s * r2) + '"/>';
      });
    });
    chispas.innerHTML = lineas;
  }

  /* ---------- Cuándo se lanza ---------- */
  var activo = false, listoDesde = 0;
  function saltar() {
    if (activo || performance.now() < listoDesde) return;
    activo = true;
    preparar();
    var inicio = null;
    requestAnimationFrame(function paso(ahora) {
      if (inicio === null) inicio = ahora;
      var t = (ahora - inicio) / 1000;
      if (t < TOTAL) { dibujar(t); requestAnimationFrame(paso); }
      else { dibujar(TOTAL); activo = false; listoDesde = performance.now() + 600; }
    });
  }
  // En el móvil (data-solo-toque) no se mueve nada solo: solo al tocar
  var soloToque = svg.parentNode.hasAttribute('data-solo-toque');
  svg.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') saltar(); });
  svg.addEventListener('click', saltar);
  if (!soloToque && 'IntersectionObserver' in window) {
    var visto = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { visto.disconnect(); setTimeout(saltar, 250); }
    }, { threshold: 0.7 });
    visto.observe(svg);
  }
  // Para grabar fotogramas sueltos en las pruebas
  window.BATU_SALTO = { total: function () { preparar(); return TOTAL; }, cuadro: function (t) { activo = true; dibujar(t); } };
})();
