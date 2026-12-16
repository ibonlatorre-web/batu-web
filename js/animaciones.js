/* BATU · animaciones al hacer scroll y al pasar el ratón
   Todo se desactiva si la persona tiene activado «reducir movimiento». */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hasIO = 'IntersectionObserver' in window;

  if (!hasIO) return; // navegador muy antiguo: el contenido ya está en su estado final
  root.classList.add('anim');
  // Con «reducir movimiento» se mantienen los fundidos suaves pero sin desplazamientos
  if (reduceMotion) root.classList.add('calm');

  /* Ejecuta fn una vez, cuando el elemento entra en pantalla */
  function onceVisible(els, fn, opts) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        fn(en.target);
      });
    }, opts || { threshold: 0.25, rootMargin: '0px 0px -8% 0px' });
    Array.prototype.forEach.call(els, function (el) { io.observe(el); });
  }

  /* ---------- 1. Entrada del hero (una sola vez, al cargar) ---------- */
  requestAnimationFrame(function () { root.classList.add('is-loaded'); });

  /* ---------- 2. Aparición al hacer scroll, con escalonado ---------- */
  var revealSel = [
    '.section .label', '.section .h2', '.section .lead', '.manifesto__note',
    '.stat', '.step', '.trust__grid li', '.faq details', '.checks li',
    '.panel', '.form', '.notice', '.contact .h2', '.contact .lead', '.contact .label',
    '.footer__top > *', '.acc__item', '.partners .btn', '.step--cta'
  ].join(',');
  var revealEls = document.querySelectorAll(revealSel);
  Array.prototype.forEach.call(revealEls, function (el) {
    el.classList.add('rv');
    // escalonado entre hermanos que también se animan
    var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.matches(revealSel); });
    var i = Math.min(sibs.indexOf(el), 6);
    el.style.setProperty('--d', (i * 70) + 'ms');
  });
  onceVisible(revealEls, function (el) { el.classList.add('is-in'); }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });

  /* ---------- 3. Contadores rápidos (cifras y panel) ---------- */
  function dots(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function easeOut(t) { return 1 - Math.pow(1 - t, 4); }
  var counters = document.querySelectorAll('[data-count]');
  Array.prototype.forEach.call(counters, function (el) {
    var suffix = el.getAttribute('data-suffix') || '';
    var from = +(el.getAttribute('data-from') || 0);
    el.innerHTML = dots(from) + suffix;
  });
  onceVisible(counters, function (el) {
    var to = +el.getAttribute('data-count');
    var from = +(el.getAttribute('data-from') || 0);
    var suffix = el.getAttribute('data-suffix') || '';
    var dur = Math.abs(to - from) > 1000 ? 1800 : 1200;
    var t0 = performance.now();
    el.closest('.stat') && el.closest('.stat').classList.add('is-counting');
    (function tick(now) {
      var k = Math.min(1, (now - t0) / dur);
      el.innerHTML = dots(Math.round(from + (to - from) * easeOut(k))) + suffix;
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  }, { threshold: 0.6 });

  /* ---------- 4. Manifiesto: las palabras se encienden al hacer scroll ---------- */
  var mtext = document.querySelector('.manifesto__text');
  if (mtext) {
    // envuelve cada palabra en un span, respetando las <strong>
    var words = [];
    (function wrap(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var sp = document.createElement('span');
            sp.className = 'w';
            sp.textContent = part;
            frag.appendChild(sp);
            words.push(sp);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) {
          wrap(n);
        }
      });
    })(mtext);
    mtext.classList.add('is-split');

    var ticking = false;
    function paint() {
      ticking = false;
      var r = mtext.getBoundingClientRect();
      var vh = window.innerHeight;
      // empieza en cuanto el texto asoma por abajo y acaba pronto:
      // todas encendidas cuando el párrafo llega al 55 % de la pantalla
      var p = (vh * 0.95 - r.top) / (vh * 0.4);
      p = Math.max(0, Math.min(1, p));
      var lit = Math.round(p * words.length);
      for (var i = 0; i < words.length; i++) words[i].classList.toggle('on', i < lit);
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
    paint();
  }

  /* ---------- 5. Barra de progreso de lectura en la cabecera ---------- */
  var header = document.getElementById('header');
  if (header) {
    var bar = document.createElement('span');
    bar.className = 'progress';
    bar.setAttribute('aria-hidden', 'true');
    header.appendChild(bar);
    var pt = false;
    window.addEventListener('scroll', function () {
      if (pt) return; pt = true;
      requestAnimationFrame(function () {
        pt = false;
        var max = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.transform = 'scaleX(' + (max > 0 ? window.scrollY / max : 0) + ')';
      });
    }, { passive: true });
  }

  /* ---------- 6. Texto que rueda en los menús (hover) ---------- */
  var rollLinks = document.querySelectorAll('.side a, .nav a:not(.btn), .footer__cols a');
  Array.prototype.forEach.call(rollLinks, function (a) {
    // localiza el texto principal del enlace (sin el número)
    Array.prototype.slice.call(a.childNodes).forEach(function (n) {
      if (n.nodeType !== 3 || !n.textContent.trim()) return;
      var txt = n.textContent.trim();
      var roll = document.createElement('span');
      roll.className = 'roll';
      roll.setAttribute('data-text', txt);
      var inner = document.createElement('span');
      inner.className = 'roll__in';
      inner.textContent = txt;
      roll.appendChild(inner);
      a.replaceChild(roll, n);
    });
  });

  // Lo mismo en los botones: el texto rueda al pasar el ratón
  Array.prototype.forEach.call(document.querySelectorAll('.btn'), function (b) {
    var label = b.querySelector(':scope > span:not(.btn__clip)');
    var txt = (label ? label.textContent : Array.prototype.filter.call(b.childNodes, function (n) { return n.nodeType === 3; }).map(function (n) { return n.textContent; }).join('')).trim();
    if (!txt) return;
    var roll = document.createElement('span');
    roll.className = 'roll';
    roll.setAttribute('data-text', txt);
    var inner = document.createElement('span');
    inner.className = 'roll__in';
    inner.textContent = txt;
    roll.appendChild(inner);
    if (label) { b.replaceChild(roll, label); }
    else {
      Array.prototype.slice.call(b.childNodes).forEach(function (n) { if (n.nodeType === 3) b.removeChild(n); });
      b.insertBefore(roll, b.firstChild);
    }
  });

  /* ---------- 7. Seguir el foco al hacer scroll: enlace lateral activo ---------- */
  var sideLinks = document.querySelectorAll('.nav a[href^="#"]:not(.btn)');
  var sections = Array.prototype.map.call(sideLinks, function (a) { return document.querySelector(a.getAttribute('href')); }).filter(Boolean);
  if (sections.length) {
    var activeIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = '#' + en.target.id;
        Array.prototype.forEach.call(sideLinks, function (a) { a.classList.toggle('is-active', a.getAttribute('href') === id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { activeIO.observe(s); });
  }

  /* ---------- 8. Cámara de realidad aumentada: aparece el personaje ---------- */
  onceVisible(document.querySelectorAll('.cam'), function (el) { el.classList.add('is-on'); }, { threshold: 0.4 });

  /* ---------- 9. Panel de colaborador: el aviso se reparte fila a fila ---------- */
  onceVisible(document.querySelectorAll('.panel'), function (el) { el.classList.add('is-sent'); }, { threshold: 0.4 });

  if (!finePointer || reduceMotion) return; // lo que queda es sólo para ratón y con movimiento


  /* ---------- 11. Móviles con inclinación 3D al pasar el ratón ---------- */
  var tilts = document.querySelectorAll('.phone, .panel, .notice');
  Array.prototype.forEach.call(tilts, function (el) {
    el.classList.add('tilt');
    var host = el.parentNode;
    host.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      x = Math.max(-0.6, Math.min(0.6, x));
      y = Math.max(-0.6, Math.min(0.6, y));
      var max = el.classList.contains('phone') ? 10 : 5;
      el.style.setProperty('--ry', (x * max).toFixed(2) + 'deg');
      el.style.setProperty('--rx', (-y * max).toFixed(2) + 'deg');
      el.style.setProperty('--gx', ((x + 0.5) * 100).toFixed(1) + '%');
      el.style.setProperty('--gy', ((y + 0.5) * 100).toFixed(1) + '%');
      el.classList.add('is-tilting');
    });
    host.addEventListener('pointerleave', function () {
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--rx', '0deg');
      el.classList.remove('is-tilting');
    });
  });
})();
