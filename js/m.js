/* BATU · versión para móvil. Sin animaciones automáticas ni librerías. */
(function () {
  'use strict';
  var V = '20261227h';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Portada fija; cada apartado se abre en su propia pantalla ---------- */
  var ALIAS = { inicio: '', centros: 'centros', equipo: 'quienes', sobre: 'quienes', redes: 'quienes', familias: 'app', 'como-funciona': 'app', cultura: 'app', entidades: 'centros', preguntas: 'contacto' };
  var panes = $$('.pane'), abierto = '', dentro = false;
  function show() {
    var id = location.hash.slice(1);
    var nombre = id in ALIAS ? ALIAS[id] : id;
    var pane = nombre && $('[data-pane="' + nombre + '"]');
    if (!pane) nombre = '';
    var antes = abierto;
    if (nombre !== antes) $$('video').forEach(function (v) { v.pause(); });
    abierto = nombre;
    // al cerrar, la pantalla baja y se desvanece antes de desaparecer
    var sale = antes && !nombre && document.documentElement.classList.contains('anim') && $('[data-pane="' + antes + '"]');
    panes.forEach(function (s) { s.classList.remove('saliendo'); });
    if (sale) {
      sale.classList.add('saliendo');
      setTimeout(function () { if (abierto !== antes) sale.classList.remove('is-open', 'saliendo'); }, 180);
    }
    panes.forEach(function (s) {
      var on = s === pane;
      if (s !== sale) s.classList.toggle('is-open', on);
      $('.pane__h', s).setAttribute('aria-expanded', String(on));
      $('.pane__t', s).inert = !!nombre;
    });
    $('.cab').inert = !!nombre;
    if (!pane) {
      if (antes) $('[data-pane="' + antes + '"] .pane__h').focus({ preventScroll: true });
      return;
    }
    var caja = $('.pane__b', pane), destino = id in ALIAS && id !== nombre && document.getElementById(id);
    caja.scrollTop = 0;
    if (destino) caja.scrollTop = destino.getBoundingClientRect().top - $('.bar', caja).offsetHeight;
    if (nombre !== antes) $('.volver', caja).focus({ preventScroll: true });
  }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.addEventListener('hashchange', function () { dentro = true; show(); });
  panes.forEach(function (s) {
    $('.pane__h', s).addEventListener('click', function () { location.hash = s.getAttribute('data-pane'); });
    // Volver: igual que el gesto de atrás del iPhone
    $('.volver', s).addEventListener('click', function () {
      if (dentro) history.back();
      else { history.replaceState(null, '', location.pathname + location.search); show(); }
    });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && abierto && !$('.bot.is-open')) $('.pane.is-open .volver').click(); });
  // Un enlace al apartado en el que ya estás también lleva allí
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); show(); }
  });
  show();

  /* ---------- Aviso en varios idiomas ---------- */
  var N = {
    es: ['ltr', 'Aviso del colegio, traducido del euskera', 'Excursión del jueves', 'Salida a las 9:00 desde la puerta principal. Lleva almuerzo y agua.', 'Siguiente paso', 'Entrega la autorización firmada antes del miércoles'],
    eu: ['ltr', 'Ikastetxeko oharra, jatorrizko testua', 'Osteguneko irteera', 'Irteera 9:00etan, sarrera nagusitik. Eraman hamaiketakoa eta ura.', 'Hurrengo urratsa', 'Eman sinatutako baimena asteazkena baino lehen'],
    ar: ['rtl', 'إشعار المدرسة، مترجم من الباسكية', 'رحلة يوم الخميس', 'الانطلاق الساعة 9:00 من الباب الرئيسي. أحضر وجبة خفيفة وماء.', 'الخطوة التالية', 'سلّم الإذن الموقّع قبل يوم الأربعاء'],
    fr: ['ltr', 'Avis de l’école, traduit du basque', 'Sortie de jeudi', 'Départ à 9 h depuis l’entrée principale. Prévoyez un goûter et de l’eau.', 'Étape suivante', 'Rendez l’autorisation signée avant mercredi'],
    ro: ['ltr', 'Anunț de la școală, tradus din bască', 'Excursia de joi', 'Plecarea la ora 9:00, de la intrarea principală. Luați o gustare și apă.', 'Pasul următor', 'Predați autorizația semnată până miercuri']
  };
  var body = $('#n-body'), langs = $$('.langs button');
  langs.forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.getAttribute('data-lang'), n = N[k];
      body.dir = n[0]; body.lang = k;
      body.classList.remove('cambia'); void body.offsetWidth; body.classList.add('cambia');
      ['meta', 'title', 'text', 'label', 'step'].forEach(function (f, i) { $('#n-' + f).textContent = n[i + 1]; });
      langs.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    });
  });

  /* ---------- Busca tu país ---------- */
  var P = window.BATU_PAISES, NOM = window.BATU_NOMBRES, sel = $('#pais');
  if (P && NOM) {
    Object.keys(P).filter(function (c) { return NOM[c] && P[c] > 0; })
      .sort(function (a, b) { return NOM[a].localeCompare(NOM[b], 'es'); })
      .forEach(function (c) { var o = document.createElement('option'); o.value = c; o.textContent = NOM[c]; sel.appendChild(o); });
    sel.addEventListener('change', function () {
      var out = $('#pais-out');
      out.textContent = '';
      if (!sel.value) return;
      var b = document.createElement('b'); b.textContent = String(P[sel.value]).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      out.appendChild(b); out.appendChild(document.createTextNode(' personas nacidas en ' + NOM[sel.value] + ' viven en Euskadi.'));
    });
  } else sel.closest('.pick').hidden = true;

  /* ---------- Apartados de la app ---------- */
  var seg = $$('.seg button');
  seg.forEach(function (b) {
    b.addEventListener('click', function () {
      seg.forEach(function (x) {
        var on = x === b;
        x.setAttribute('aria-selected', String(on));
        document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
      });
    });
  });

  /* ---------- Asistente: se descarga solo si se pide ---------- */
  var ask = $('#ask'), loaded = null;
  function add(tag, attrs) {
    return new Promise(function (ok, ko) {
      var el = document.createElement(tag);
      Object.keys(attrs).forEach(function (k) { el[k] = attrs[k]; });
      el.onload = ok; el.onerror = ko; document.head.appendChild(el);
    });
  }
  function openBot() { var f = $('.bot__fab'); if (f && !$('.bot.is-open')) f.click(); }
  ask.addEventListener('click', function () {
    ask.disabled = true;
    loaded = loaded || add('link', { rel: 'stylesheet', href: 'css/m-bot.css?v=' + V })
      .then(function () { return add('script', { src: 'js/chatbot-idiomas.js' }); })
      .then(function () { return add('script', { src: 'js/chatbot-faq.js' }); })
      .then(function () { return add('script', { src: 'js/chatbot.js' }); });
    loaded.then(function () { ask.disabled = false; openBot(); })
      .catch(function () { loaded = null; ask.disabled = false; ask.textContent = 'No se ha podido abrir. Toca para reintentar'; });
  });
  // Los enlaces del asistente cierran el panel al ir a la sección
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.bot__go')) { var x = $('.bot__close'); if (x) x.click(); }
  });

  /* ---------- Formulario de contacto (Web3Forms, igual que en la versión de ordenador) ---------- */
  var W3F_KEY = 'e7e34766-141a-4d23-9a6c-09e885e9836f', MAIL = 'contactobatu@gmail.com';
  var form = $('#form');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('#f-name'), email = $('#f-email'), ok = $('#f-ok'), msg = $('#form-msg'), btn = $('button[type=submit]', form);
    var errors = [];
    [name, email].forEach(function (el) { el.closest('.field').classList.remove('has-error'); el.removeAttribute('aria-invalid'); });
    ok.closest('.check').classList.remove('has-error');
    if (!name.value.trim()) errors.push(name);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) errors.push(email);
    errors.forEach(function (el) { el.closest('.field').classList.add('has-error'); el.setAttribute('aria-invalid', 'true'); });
    if (!ok.checked) ok.closest('.check').classList.add('has-error');
    msg.className = 'form__msg';
    if (errors.length || !ok.checked) {
      msg.classList.add('is-error');
      msg.textContent = errors.length ? 'Revisa tu nombre y tu correo electrónico.' : 'Para enviar el mensaje, acepta el uso de tus datos.';
      (errors[0] || ok).focus();
      return;
    }
    if ($('#f-web').value) return; // robot
    var first = name.value.trim().split(' ')[0], perfil = $('#f-type').value;
    btn.disabled = true;
    msg.textContent = 'Enviando…';
    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        access_key: W3F_KEY, subject: 'Web BATU · ' + perfil + ' · ' + name.value.trim(), from_name: 'Web de BATU',
        replyto: email.value.trim(), nombre: name.value.trim(), email: email.value.trim(), perfil: perfil,
        mensaje: $('#f-msg').value.trim() || '(sin mensaje)'
      })
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.success) throw j; }); })
      .then(function () { msg.className = 'form__msg is-ok'; msg.textContent = 'Gracias, ' + first + '. Te responderemos en tu correo.'; form.reset(); })
      .catch(function () { msg.className = 'form__msg is-error'; msg.innerHTML = 'No se ha podido enviar. Escríbenos a <a href="mailto:' + MAIL + '">' + MAIL + '</a>.'; })
      .then(function () { btn.disabled = false; });
  });
})();
