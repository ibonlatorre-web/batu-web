/* BATU · final de la página: miles de puntos con los colores de la marca
   se juntan hasta dibujar el símbolo de BATU (batu = sumar, en euskera).
   El ratón o el dedo los apartan y vuelven a su sitio. Al salir de la vista
   se dispersan, para volver a juntarse la próxima vez. */
(function () {
  'use strict';
  var box = document.querySelector('.outro');
  if (!box) return;
  var canvas = box.querySelector('canvas');
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var COLORS = ['#FDC950', '#D4A1CA', '#DA3246', '#F3EEEC', '#935E7A', '#FDC950', '#DA3246'];
  var dpr = 1, W = 0, H = 0, pts = [], ready = false;
  var mouse = { x: -1e4, y: -1e4, on: false };
  var together = false, visible = false, running = false;
  var img = new Image();
  img.src = 'img/simbolo-blanco.svg';

  function build() {
    var r = canvas.getBoundingClientRect();
    if (!r.width || !img.complete || !img.naturalWidth) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.round(r.width); H = Math.round(r.height);
    canvas.width = W * dpr; canvas.height = H * dpr;

    // Dibuja el símbolo en un lienzo aparte y toma un punto cada «gap» píxeles
    var sh = Math.min(H * 0.72, W * 0.5);
    var sw = sh * (img.naturalWidth / img.naturalHeight);
    if (sw > W * 0.8) { sw = W * 0.8; sh = sw * img.naturalHeight / img.naturalWidth; }
    var off = document.createElement('canvas');
    off.width = Math.ceil(sw); off.height = Math.ceil(sh);
    var o = off.getContext('2d');
    o.drawImage(img, 0, 0, sw, sh);
    var data = o.getImageData(0, 0, off.width, off.height).data;
    var gap = W < 600 ? 4 : 5;
    var ox = (W - sw) / 2, oy = (H - sh) / 2;
    var targets = [];
    for (var y = 0; y < off.height; y += gap) {
      for (var x = 0; x < off.width; x += gap) {
        if (data[(y * off.width + x) * 4 + 3] > 128) targets.push([ox + x + (Math.random() - .5) * 1.5, oy + y + (Math.random() - .5) * 1.5]);
      }
    }
    var old = pts;
    pts = targets.map(function (t, i) {
      var p = old[i] || scatterPoint({});
      p.tx = t[0]; p.ty = t[1];
      if (!p.c) p.c = COLORS[i % COLORS.length];
      p.s = p.s || (Math.random() < .2 ? 3.2 : 2.3);
      return p;
    });
    ready = true;
  }

  function scatterPoint(p) {
    var a = Math.random() * Math.PI * 2, d = Math.max(W, H) * (0.35 + Math.random() * 0.5);
    p.x = W / 2 + Math.cos(a) * d; p.y = H / 2 + Math.sin(a) * d * 0.6;
    p.vx = 0; p.vy = 0;
    p.d = Math.random() * 0.9; // retraso: no llegan todos a la vez
    return p;
  }
  function scatter() { pts.forEach(scatterPoint); together = false; }

  var t0 = 0;
  function frame(now) {
    if (!visible) { running = false; return; }
    if (!t0) t0 = now;
    var el = (now - t0) / 1000, moving = 0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var R = W < 600 ? 60 : 90, R2 = R * R;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      if (el > p.d) {
        p.vx += (p.tx - p.x) * 0.012; p.vy += (p.ty - p.y) * 0.012;
      }
      if (mouse.on) {
        var dx = p.x - mouse.x, dy = p.y - mouse.y, dd = dx * dx + dy * dy;
        if (dd < R2 && dd > 0.01) { var f = (1 - dd / R2) * 3.2 / Math.sqrt(dd); p.vx += dx * f; p.vy += dy * f; }
      }
      p.vx *= 0.86; p.vy *= 0.86;
      p.x += p.vx; p.y += p.vy;
      if (Math.abs(p.vx) + Math.abs(p.vy) > 0.03 || Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) > 0.5) moving++;
      ctx.fillStyle = p.c;
      ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
    }
    // Cuando todos están quietos y no hay ratón, se para el bucle para no gastar
    if (moving === 0 && !mouse.on) { running = false; return; }
    requestAnimationFrame(frame);
  }
  function wake() { if (visible && ready && !running) { running = true; requestAnimationFrame(frame); } }

  box.addEventListener('pointermove', function (e) {
    var r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true;
    wake();
  }, { passive: true });
  box.addEventListener('pointerleave', function () { mouse.on = false; mouse.x = mouse.y = -1e4; wake(); });

  function onVisible(v) {
    visible = v;
    if (v && !together) { together = true; t0 = 0; box.classList.add('is-on'); clearTimeout(box._d); box._d = setTimeout(function () { box.classList.add('is-done'); }, 1400); wake(); }
    if (!v && together) { scatter(); clearTimeout(box._d); box.classList.remove('is-on', 'is-done'); }
  }

  function init() {
    build();
    if (!ready) return;
    scatter();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { onVisible(es[0].intersectionRatio > 0.3); }, { threshold: [0, 0.3, 0.6] }).observe(box);
    } else { onVisible(true); }
  }
  if (img.complete && img.naturalWidth) init(); else img.addEventListener('load', init);
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { var was = together; build(); if (!was) scatter(); wake(); }, 150); });
})();
