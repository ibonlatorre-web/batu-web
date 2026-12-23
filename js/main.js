/* BATU · interacciones de la página */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Cabecera: borde al hacer scroll ---------- */
  var header = document.getElementById('header');
  var hero = document.getElementById('inicio');
  function onScroll() {
    header.classList.toggle('is-scrolled', window.scrollY > 8);
    // Con el hero del globo, la barra superior aparece al pasar el hero
    if (header.classList.contains('header--auto') && hero) {
      header.classList.toggle('is-visible', hero.getBoundingClientRect().bottom < 80);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Menú móvil ---------- */
  var menuBtn = document.getElementById('menu-btn');
  var nav = document.getElementById('nav');
  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  }
  menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Hero: aviso del colegio en varios idiomas ---------- */
  var notices = {
    es: { dir: 'ltr', meta: 'Traducido del euskera', title: 'Excursión del jueves', text: 'Salida a las 9:00 desde la puerta principal. Lleva almuerzo y agua.', label: 'Siguiente paso', step: 'Entrega la autorización firmada antes del miércoles' },
    eu: { dir: 'ltr', meta: 'Jatorrizko testua', title: 'Osteguneko irteera', text: 'Irteera 9:00etan, sarrera nagusitik. Eraman hamaiketakoa eta ura.', label: 'Hurrengo urratsa', step: 'Eman sinatutako baimena asteazkena baino lehen' },
    ar: { dir: 'rtl', meta: 'مترجم من الباسكية', title: 'رحلة يوم الخميس', text: 'الانطلاق الساعة 9:00 من الباب الرئيسي. أحضر وجبة خفيفة وماء.', label: 'الخطوة التالية', step: 'سلّم الإذن الموقّع قبل يوم الأربعاء' },
    fr: { dir: 'ltr', meta: 'Traduit du basque', title: 'Sortie de jeudi', text: 'Départ à 9 h depuis l’entrée principale. Prévoyez un goûter et de l’eau.', label: 'Étape suivante', step: 'Rendez l’autorisation signée avant mercredi' },
    ro: { dir: 'ltr', meta: 'Tradus din bască', title: 'Excursia de joi', text: 'Plecarea la ora 9:00, de la intrarea principală. Luați o gustare și apă.', label: 'Pasul următor', step: 'Predați autorizația semnată până miercuri' }
  };
  var order = ['es', 'eu', 'ar', 'fr', 'ro'];

  var notice = document.getElementById('notice');
  if (notice) {
    var body = document.getElementById('notice-body');
    var stepBox = notice.querySelector('.notice__step');
    var titleEl = body.querySelector('.notice__title');
    var textEl = body.querySelector('.notice__text');
    var labelEl = document.getElementById('notice-step-label');
    var stepEl = document.getElementById('notice-step');
    var metaEl = notice.querySelector('.notice__time');
    var tabs = notice.querySelectorAll('[data-lang]');
    var current = 'es';
    var timer = null;
    var userPicked = false;

    function render(lang) {
      var n = notices[lang];
      titleEl.textContent = n.title;
      textEl.textContent = n.text;
      labelEl.textContent = n.label;
      stepEl.textContent = n.step;
      metaEl.textContent = n.meta;
      body.setAttribute('dir', n.dir);
      stepBox.setAttribute('dir', n.dir);
      body.setAttribute('lang', lang);
      stepBox.setAttribute('lang', lang);
      notice.setAttribute('dir', n.dir === 'rtl' ? 'rtl' : 'ltr');
      notice.querySelector('.notice__head').setAttribute('dir', 'ltr');
      notice.querySelector('.notice__langs').setAttribute('dir', 'ltr');
      tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t.dataset.lang === lang)); });
    }

    function show(lang) {
      if (lang === current) return;
      current = lang;
      if (reduceMotion) { render(lang); return; }
      body.classList.add('is-out');
      stepBox.classList.add('is-out');
      setTimeout(function () {
        render(lang);
        body.classList.remove('is-out');
        stepBox.classList.remove('is-out');
      }, 220);
    }

    function next() { show(order[(order.indexOf(current) + 1) % order.length]); }
    function start() { if (!reduceMotion && !userPicked && !timer) timer = setInterval(next, 3200); }
    function stop() { clearInterval(timer); timer = null; }

    tabs.forEach(function (t) {
      t.addEventListener('click', function () { userPicked = true; stop(); show(t.dataset.lang); });
    });
    notice.addEventListener('mouseenter', stop);
    notice.addEventListener('mouseleave', start);
    notice.addEventListener('focusin', stop);

    render('es');
    metaEl.textContent = notices.es.meta;
    setTimeout(start, 1600);
  }

  /* ---------- Familias: acordeón suave que cambia la pantalla del móvil ---------- */
  var acc = document.getElementById('acc');
  var accImg = document.getElementById('acc-img');
  var screen = document.getElementById('acc-screen');
  if (acc && accImg && screen) {
    var items = acc.querySelectorAll('.acc__item');
    var swapTimer = null;
    var incoming = null;

    // Precarga de las pantallas para que el cambio no parpadee
    items.forEach(function (it) { var im = new Image(); im.src = it.dataset.img; });

    function showScreen(src, alt) {
      if (accImg.getAttribute('src') === src && !incoming) return;
      clearTimeout(swapTimer);
      if (incoming) { incoming.remove(); incoming = null; }

      // La pantalla nueva entra por encima con un fundido y un leve desplazamiento
      incoming = document.createElement('img');
      incoming.className = 'screen__next';
      incoming.src = src;
      incoming.alt = '';
      screen.appendChild(incoming);
      screen.classList.add('is-changing');
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { incoming && incoming.classList.add('is-on'); });
      });

      swapTimer = setTimeout(function () {
        accImg.src = src;
        accImg.alt = alt;
        if (incoming) { incoming.remove(); incoming = null; }
        screen.classList.remove('is-changing');
      }, reduceMotion ? 260 : 720);
    }

    function openItem(item) {
      items.forEach(function (it) {
        var open = it === item;
        var panel = it.querySelector('.acc__panel');
        it.classList.toggle('is-open', open);
        it.querySelector('.acc__btn').setAttribute('aria-expanded', String(open));
        if (open) panel.removeAttribute('inert'); else panel.setAttribute('inert', '');
      });
      placePhone(item);
      showScreen(item.dataset.img, item.dataset.alt);
    }

    // En el iPhone (≤ 900 px) el móvil va dentro del apartado abierto, debajo del texto,
    // para que al tocar otro apartado se vea el cambio de pantalla sin tener que bajar
    var famSection = acc.closest('.families');
    var famVisual = famSection && famSection.querySelector('.families__visual');
    var famPhone = famVisual && famVisual.querySelector('.phone');
    var narrow = window.matchMedia('(max-width: 900px)');
    function placePhone(item) {
      if (!famPhone) return;
      item = item || acc.querySelector('.acc__item.is-open');
      if (narrow.matches && item) {
        var inner = item.querySelector('.acc__inner');
        var media = inner.querySelector('.acc__media');
        if (!media) { media = document.createElement('div'); media.className = 'acc__media'; inner.appendChild(media); }
        if (famPhone.parentNode !== media) media.appendChild(famPhone);
        famSection.classList.add('is-inline');
      } else if (!narrow.matches && famPhone.parentNode !== famVisual) {
        famVisual.appendChild(famPhone);
        famSection.classList.remove('is-inline');
      }
    }
    placePhone();
    if (narrow.addEventListener) narrow.addEventListener('change', function () { placePhone(); });

    items.forEach(function (it) {
      it.querySelector('.acc__btn').addEventListener('click', function () {
        if (!it.classList.contains('is-open')) openItem(it);
      });
    });
  }

  /* ---------- Formulario de contacto ----------
     La web no tiene servidor: Web3Forms (web3forms.com) recibe el formulario
     y lo reenvía a contactobatu@gmail.com. La clave de acceso es pública por
     diseño: solo sirve para enviar a ese correo. */
  var W3F_KEY = 'e7e34766-141a-4d23-9a6c-09e885e9836f';
  var MAIL = 'contactobatu@gmail.com';
  var form = document.getElementById('form');
  if (form) {
    var msg = document.getElementById('form-msg');
    var btn = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.querySelector('#f-name');
      var email = form.querySelector('#f-email');
      var ok = form.querySelector('#f-ok');
      var errors = [];

      [name, email].forEach(function (el) { el.closest('.field').classList.remove('has-error'); el.removeAttribute('aria-invalid'); });
      ok.closest('.check').classList.remove('has-error');

      if (!name.value.trim()) { errors.push(name); }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) { errors.push(email); }
      errors.forEach(function (el) { el.closest('.field').classList.add('has-error'); el.setAttribute('aria-invalid', 'true'); });
      if (!ok.checked) { ok.closest('.check').classList.add('has-error'); }

      msg.className = 'form__msg';
      if (errors.length || !ok.checked) {
        msg.classList.add('is-error');
        msg.textContent = errors.length ? 'Revisa tu nombre y tu correo electrónico.' : 'Para enviar el mensaje, acepta el uso de tus datos.';
        (errors[0] || ok).focus();
        return;
      }
      if (form.querySelector('#f-web').value) return; // robot

      var first = name.value.trim().split(' ')[0];
      var perfil = form.querySelector('#f-type').value;
      var data = {
        access_key: W3F_KEY,
        subject: 'Web BATU · ' + perfil + ' · ' + name.value.trim(),
        from_name: 'Web de BATU',
        replyto: email.value.trim(),
        nombre: name.value.trim(),
        email: email.value.trim(),
        perfil: perfil,
        mensaje: form.querySelector('#f-msg').value.trim() || '(sin mensaje)'
      };
      btn.disabled = true;
      msg.textContent = 'Enviando…';
      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      }).then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.success) throw j; }); })
        .then(function () {
          msg.className = 'form__msg is-ok';
          msg.textContent = 'Gracias, ' + first + '. Te responderemos en tu correo.';
          form.reset();
        })
        .catch(function () {
          msg.className = 'form__msg is-error';
          msg.innerHTML = 'No se ha podido enviar. Escríbenos a <a href="mailto:' + MAIL + '">' + MAIL + '</a>.';
        })
        .then(function () { btn.disabled = false; });
    });
  }
})();

/* Onda al pulsar los botones (respuesta visible al toque) */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.addEventListener('pointerdown', function (e) {
    var b = e.target.closest && e.target.closest('.btn');
    if (!b) return;
    var clip = b.querySelector('.btn__clip');
    if (!clip) { clip = document.createElement('span'); clip.className = 'btn__clip'; b.appendChild(clip); }
    var r = b.getBoundingClientRect();
    var dot = document.createElement('span');
    dot.className = 'btn__ripple';
    dot.style.left = (e.clientX - r.left) + 'px';
    dot.style.top = (e.clientY - r.top) + 'px';
    clip.appendChild(dot);
    dot.addEventListener('animationend', function () { dot.remove(); });
  });
})();

/* Realidad aumentada: el bocadillo del personaje cambia de idioma */
(function () {
  var b = document.getElementById('cam-bubble');
  if (!b) return;
  var frases = [
    { lang: 'es', t: '¡Hola! Esto es el Peine del Viento. Lo hizo el escultor Eduardo Chillida en 1977.' },
    { lang: 'eu', t: 'Kaixo! Hau Haizearen Orrazia da. Eduardo Chillida eskultoreak egin zuen 1977an.' },
    { lang: 'ar', dir: 'rtl', t: 'مرحبًا! هذا هو «مشط الريح». صنعه النحات إدواردو تشيليدا عام 1977.' },
    { lang: 'fr', t: 'Bonjour ! Voici le Peigne du Vent, créé par le sculpteur Eduardo Chillida en 1977.' },
    { lang: 'ro', t: 'Bună! Acesta este Pieptenele Vântului, creat de sculptorul Eduardo Chillida în 1977.' }
  ];
  var i = 0;
  setInterval(function () {
    if (document.hidden) return;
    b.classList.add('is-out');
    setTimeout(function () {
      i = (i + 1) % frases.length;
      var f = frases[i];
      b.textContent = f.t;
      b.setAttribute('lang', f.lang);
      if (f.dir) b.setAttribute('dir', f.dir); else b.removeAttribute('dir');
      b.classList.remove('is-out');
    }, 300);
  }, 3200);
})();

/* Equipo: cada persona se sienta en su silla */
(function () {
  var team = document.querySelector('.team');
  var row = document.getElementById('team-row');
  if (!team || !row) return;
  var members = Array.prototype.slice.call(row.querySelectorAll('.member'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  team.classList.add('is-ready');

  function seat(i) {
    members[i].classList.add('is-seated');
    if (i === members.length - 1) setTimeout(function () { team.classList.add('is-full'); }, reduce ? 0 : 600);
  }
  function start() {
    members.forEach(function (m, i) { setTimeout(function () { seat(i); }, reduce ? 0 : 250 + i * 380); });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); start(); }
    }, { threshold: 0.35 });
    io.observe(row);
  } else start();

  /* Vuelta de moneda (solo si ya está sentada y no está girando) */
  function flip(m) {
    if (!m.classList.contains('is-seated') || m.classList.contains('is-flipping')) return;
    m.classList.add('is-flipping');
  }

  /* Activar a una persona: ratón, teclado o toque */
  function activate(m) {
    members.forEach(function (x) { x.classList.toggle('is-active', x === m); });
    row.classList.toggle('has-active', !!m);
  }
  members.forEach(function (m) {
    m.addEventListener('mouseenter', function () { activate(m); flip(m); });
    m.querySelector('.member__coin').addEventListener('animationend', function () { m.classList.remove('is-flipping'); });
    m.addEventListener('focus', function () { activate(m); });
    m.addEventListener('click', function () {
      userTouched = true;
      var off = m.classList.contains('is-active') && matchMedia('(hover: none)').matches;
      activate(off ? null : m);
      if (!off) flip(m);
    });
  });

  // En el iPhone no hay «pasar el ratón»: cuando están todos sentados, cada
  // persona da su vuelta y enseña su papel por turnos, hasta que toques una
  var userTouched = false, turn = -1, tour = null, teamVisible = false;
  function tourStep() {
    if (userTouched || !teamVisible || !team.classList.contains('is-full')) return;
    turn = (turn + 1) % members.length;
    activate(members[turn]); flip(members[turn]);
  }
  if (window.matchMedia('(hover: none)').matches && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      teamVisible = es[0].isIntersecting;
      if (teamVisible && !tour) tour = setInterval(tourStep, 2400);
      if (!teamVisible) { clearInterval(tour); tour = null; if (!userTouched) activate(null); }
    }, { threshold: 0.5 }).observe(row);
  }
  row.addEventListener('mouseleave', function () { activate(null); });
  row.addEventListener('focusout', function (e) { if (!row.contains(e.relatedTarget)) activate(null); });
  document.addEventListener('click', function (e) { if (!row.contains(e.target)) activate(null); });
})();

/* Hero: las manchas de color siguen al cursor, cada una a su ritmo */
(function () {
  var hero = document.querySelector('.hero2');
  var blobs = document.querySelectorAll('.aura__b');
  if (!hero || !blobs.length || !window.matchMedia('(pointer: fine)').matches) return;
  var k = [0.10, -0.07, 0.14, 0.2]; // cuánto se mueve cada una (las negativas, al revés)
  var tx = 0, ty = 0, x = 0, y = 0, running = false;
  function step() {
    x += (tx - x) * 0.06; y += (ty - y) * 0.06; // movimiento suave, con inercia
    for (var i = 0; i < blobs.length; i++) blobs[i].style.translate = (x * k[i]).toFixed(1) + 'px ' + (y * k[i]).toFixed(1) + 'px';
    if (Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3) requestAnimationFrame(step); else running = false;
  }
  function go() { if (!running) { running = true; requestAnimationFrame(step); } }
  hero.addEventListener('pointermove', function (e) {
    var r = document.getElementById('globe-wrap').getBoundingClientRect();
    tx = e.clientX - (r.left + r.width / 2);
    ty = e.clientY - (r.top + r.height / 2);
    go();
  });
  hero.addEventListener('pointerleave', function () { tx = 0; ty = 0; go(); });
})();

/* Móviles: marco real de iPhone 18 Pro con grosor y reflejo, que gira con
   el ratón. Se mueve aunque el sistema pida reducir animaciones: es un
   giro suave que solo sigue al cursor. */
(function () {
  var phones = document.querySelectorAll('.phone');
  var touchPhones = [];
  var fine = window.matchMedia('(pointer: fine)').matches;
  var DEPTH = fine ? 7 : 0; // en táctil, sin capas de grosor: el iPhone va mucho más suelto
  Array.prototype.forEach.call(phones, function (ph) {
    var frag = document.createDocumentFragment();
    for (var i = DEPTH; i >= 1; i--) {
      var l = document.createElement('i');
      l.className = 'phone__layer' + (i === DEPTH ? ' phone__layer--back' : '');
      l.style.setProperty('--z', i * 1.3);
      l.setAttribute('aria-hidden', 'true');
      frag.appendChild(l);
    }
    var sh = document.createElement('i'); sh.className = 'phone__shadow'; sh.setAttribute('aria-hidden', 'true');
    frag.insertBefore(sh, frag.firstChild);
    ph.insertBefore(frag, ph.firstChild);
    var bezel = document.createElement('img');
    bezel.className = 'phone__bezel'; bezel.alt = ''; bezel.setAttribute('aria-hidden', 'true');
    bezel.src = ph.classList.contains('phone--black') ? 'img/iphone-black.webp' : 'img/iphone-silver.webp';
    bezel.width = 700; bezel.height = 1431; bezel.decoding = 'async';
    var glass = document.createElement('i'); glass.className = 'phone__glass'; glass.setAttribute('aria-hidden', 'true');
    ph.appendChild(bezel); ph.appendChild(glass);

    if (!fine) { touchPhones.push(ph); return; }
    var host = ph.closest('.ar__step') || ph.parentNode;
    var idle;
    host.addEventListener('pointermove', function (e) {
      var r = ph.getBoundingClientRect();
      var x = Math.max(-0.7, Math.min(0.7, (e.clientX - r.left) / r.width - 0.5));
      var y = Math.max(-0.7, Math.min(0.7, (e.clientY - r.top) / r.height - 0.5));
      ph.classList.add('is-moving');
      clearTimeout(idle); idle = setTimeout(function () { ph.classList.remove('is-moving'); }, 200);
      ph.style.setProperty('--ry', (x * 34).toFixed(2) + 'deg');
      ph.style.setProperty('--rx', (-y * 16).toFixed(2) + 'deg');
      ph.style.setProperty('--gx', ((x + 0.5) * 100).toFixed(1) + '%');
      ph.style.setProperty('--gy', ((y + 0.5) * 100).toFixed(1) + '%');
      ph.style.setProperty('--sheen', (70 - x * 60).toFixed(1) + '%');
    });
    host.addEventListener('pointerleave', function () {
      ph.classList.remove('is-moving');
      ['--ry', '--rx', '--gx', '--gy', '--sheen'].forEach(function (k) { ph.style.removeProperty(k); });
    });
  });

  /* Sin ratón (iPhone): los móviles giran solos según dónde estén en la pantalla,
     al hacer scroll o al deslizar el carrusel de Cultura */
  if (!touchPhones.length) return;
  var ticking = false;
  function tilt() {
    ticking = false;
    var vw = window.innerWidth, vh = window.innerHeight;
    touchPhones.forEach(function (ph) {
      var r = ph.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) return;
      var x = Math.max(-1, Math.min(1, (r.left + r.width / 2 - vw / 2) / vw * 2));
      var y = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh * 2));
      ph.style.setProperty('--ry', (-6 - x * 26).toFixed(2) + 'deg');
      ph.style.setProperty('--rx', (3 - y * 7).toFixed(2) + 'deg');
      ph.style.setProperty('--sheen', (70 + x * 40 + y * 20).toFixed(1) + '%');
    });
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(tilt); } }
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  document.querySelectorAll('.ar').forEach(function (a) { a.addEventListener('scroll', req, { passive: true }); });
  req();
})();

/* Redes: carrusel de Instagram sobre un cilindro que gira solo.
   Gira también con «reducir movimiento», como el resto de la web (petición de ibon).
   Al pasar el ratón frena; los vídeos solo se reproducen cuando están de frente. */
(function () {
  var ring = document.querySelector('.ring');
  if (!ring) return;
  var track = ring.querySelector('.ring__track');
  var base = Array.prototype.slice.call(track.children);
  // Se duplican las tarjetas para que el cilindro sea más ancho y el giro más suave
  var touch = window.matchMedia('(hover: none)').matches;
  if (!touch || window.innerWidth > 700) base.forEach(function (li) { track.appendChild(li.cloneNode(true)); });
  var cards = Array.prototype.slice.call(track.children);
  var n = cards.length, step = 360 / n;
  var vids = cards.map(function (c) { return c.querySelector('video'); });
  var angle = 0, speed = 0, target = 1, visible = false, last = 0, R = 0;
  var DEG_PER_S = 7;

  function measure() {
    var w = cards[0].offsetWidth;
    R = Math.round((w + 26) / 2 / Math.tan(Math.PI / n));
    track.style.transform = 'translateZ(' + (-R) + 'px)';
  }

  function draw() {
    for (var i = 0; i < n; i++) {
      var a = i * step + angle;
      a = ((a + 180) % 360 + 360) % 360 - 180;       // -180..180, 0 = de frente
      var c = Math.cos(a * Math.PI / 180);
      var el = cards[i];
      var op = c <= 0.15 ? 0 : Math.min(1, (c - 0.15) / 0.35);
      el.style.transform = 'rotateY(' + a.toFixed(2) + 'deg) translateZ(' + R + 'px)';
      el.style.opacity = op.toFixed(3);
      if (!touch) el.style.filter = 'brightness(' + (0.72 + 0.28 * Math.max(0, c) * Math.max(0, c)).toFixed(3) + ')';
      el.classList.toggle('is-front', Math.abs(a) < step / 2);
      var v = vids[i];
      if (v) {
        var on = visible && c > 0.35;
        if (on && v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else if (!on && !v.paused) v.pause();
      }
    }
  }

  function tick(t) {
    var dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    speed += (target - speed) * Math.min(1, dt * 3);
    angle -= DEG_PER_S * speed * dt;
    draw();
    if (visible) requestAnimationFrame(tick); else last = 0;
  }

  ring.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') target = 0.12; });
  ring.addEventListener('pointerleave', function () { target = 1; });
  ring.addEventListener('focus', function () { target = 0.12; });
  ring.addEventListener('blur', function () { target = 1; });

  measure();
  draw();
  window.addEventListener('resize', function () { measure(); draw(); });
  new IntersectionObserver(function (es) {
    var was = visible;
    visible = es[0].isIntersecting;
    if (visible && !was) requestAnimationFrame(tick);
    if (!visible) draw();
  }, { rootMargin: '100px' }).observe(ring);
})();

/* El botón rojo del asistente se pone amarillo cuando pasa por encima de la sección roja de Redes */
(function () {
  var sec = document.getElementById('redes');
  if (!sec) return;
  var raf = 0;
  function check() {
    raf = 0;
    var bot = document.querySelector('.bot');
    var fab = bot && bot.querySelector('.bot__fab');
    if (!fab) return;
    var r = sec.getBoundingClientRect(), f = fab.getBoundingClientRect();
    var y = f.top + f.height / 2;
    bot.classList.toggle('on-red', y > r.top && y < r.bottom);
  }
  function req() { if (!raf) raf = requestAnimationFrame(check); }
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  req();
})();

/* Menú: al pulsar un enlace, su número y su título vuelan hasta la sección
   (View Transitions). Sin soporte, el navegador hace el scroll suave de siempre. */
(function () {
  if (!document.startViewTransition) return;
  var links = document.querySelectorAll('.side a[href^="#"], .nav a[href^="#"]:not(.btn)');
  var busy = false;
  function setName(el, n) { if (el) el.style.viewTransitionName = n; }
  Array.prototype.forEach.call(links, function (a) {
    a.addEventListener('click', function (e) {
      var target = document.querySelector(a.getAttribute('href'));
      if (!target || busy || e.metaKey || e.ctrlKey || e.shiftKey) return;
      var label = target.querySelector('.label');
      var title = target.querySelector('h2');
      if (!title) return;
      e.preventDefault();
      busy = true;
      var num = a.querySelector(':scope > span:not(.roll)');
      var text = a.querySelector('.roll') || a;
      setName(num, 'vt-num'); setName(text, 'vt-title');
      var nav = document.getElementById('nav');
      var vt = document.startViewTransition(function () {
        setName(num, ''); setName(text, '');
        if (num) setName(label, 'vt-num');
        setName(title, 'vt-title');
        if (nav) nav.classList.remove('is-open');
        var html = document.documentElement, sb = html.style.scrollBehavior;
        html.style.scrollBehavior = 'auto';
        target.scrollIntoView({ block: 'start' });
        html.style.scrollBehavior = sb;
        history.pushState(null, '', a.getAttribute('href'));
      });
      vt.finished.finally(function () { setName(label, ''); setName(title, ''); busy = false; });
    });
  });
})();

/* Logo del menú: «telón de marca». Tres franjas (amarillo, lila, rojo) cubren la
   pantalla, aparece el símbolo de BATU, la página vuelve arriba por detrás y el
   telón se retira mostrando el hero, que repite su animación de entrada. */
(function () {
  var links = document.querySelectorAll('.header__logo, .footer__up, .hero2__logo');
  if (!links.length || !document.body.animate) return;
  var busy = false;
  var EASE = 'cubic-bezier(.7, 0, .25, 1)';

  function bounce(img) {
    if (!img) return;
    img.animate([{ transform: 'none' }, { transform: 'translateY(-6px) rotate(-6deg)' }, { transform: 'translateY(0) rotate(3deg)' }, { transform: 'none' }], { duration: 500, easing: 'ease-out' });
  }

  function curtain() {
    busy = true;
    var c = document.createElement('div');
    c.className = 'curtain';
    c.setAttribute('aria-hidden', 'true');
    c.innerHTML = '<i class="curtain__b curtain__b--1"></i><i class="curtain__b curtain__b--2"></i><i class="curtain__b curtain__b--3"></i>' +
      '<img class="curtain__logo" src="img/simbolo-blanco.svg" alt="" width="120" height="93">';
    document.body.appendChild(c);
    var bands = c.querySelectorAll('.curtain__b');
    var logo = c.querySelector('.curtain__logo');

    // Entrada: suben una tras otra
    var ins = Array.prototype.map.call(bands, function (b, i) {
      return b.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 520, delay: i * 70, easing: EASE, fill: 'both' });
    });
    logo.animate([
      { opacity: 0, transform: 'translate(-50%, -50%) scale(.5) rotate(-12deg)' },
      { opacity: 1, transform: 'translate(-50%, -50%) scale(1.08) rotate(2deg)', offset: .7 },
      { opacity: 1, transform: 'translate(-50%, -50%) scale(1) rotate(0)' }
    ], { duration: 520, delay: 330, easing: 'ease-out', fill: 'both' });

    ins[ins.length - 1].finished.then(function () {
      // Por detrás del telón: arriba del todo y el hero, listo para entrar otra vez
      var html = document.documentElement, sb = html.style.scrollBehavior;
      html.style.scrollBehavior = 'auto';
      window.scrollTo(0, 0);
      html.style.scrollBehavior = sb;
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
      html.classList.remove('is-loaded');
      return new Promise(function (r) { setTimeout(r, 380); });
    }).then(function () {
      logo.animate([{ opacity: 1, transform: 'translate(-50%, -50%) scale(1)' }, { opacity: 0, transform: 'translate(-50%, -80%) scale(.9)' }], { duration: 300, easing: 'ease-in', fill: 'both' });
      // Salida: se retiran hacia arriba, primero la de delante
      var outs = Array.prototype.map.call(bands, function (b, i) {
        return b.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }], { duration: 560, delay: 120 + (bands.length - 1 - i) * 70, easing: EASE, fill: 'both' });
      });
      setTimeout(function () { document.documentElement.classList.add('is-loaded'); }, 260);
      return outs[0].finished;
    }).then(function () { c.remove(); busy = false; });
  }

  Array.prototype.forEach.call(links, function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      if (busy) return;
      // Si ya estás arriba, el logo solo hace un pequeño saludo
      if (window.scrollY < 40) { bounce(a.querySelector('img')); return; }
      curtain();
    });
  });
})();

/* Cultura en el iPhone: puntos que indican en qué paso del carrusel estás */
(function () {
  var ar = document.querySelector('.ar');
  var dots = document.querySelectorAll('.ar__dots i');
  if (!ar || !dots.length) return;
  var steps = ar.querySelectorAll('.ar__step'), t = false;
  ar.addEventListener('scroll', function () {
    if (t) return; t = true;
    requestAnimationFrame(function () {
      t = false;
      var mid = ar.getBoundingClientRect().left + ar.clientWidth / 2, best = 0, bd = 1e9;
      steps.forEach(function (st, i) { var r = st.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid); if (d < bd) { bd = d; best = i; } });
      dots.forEach(function (d, i) { d.classList.toggle('is-on', i === best); });
    });
  }, { passive: true });
})();
