/* ==========================================================
   BATU · Prueba de realidad aumentada en la web
   Abre la cámara (con permiso), pone al tambor mayor encima
   y le hace hablar en el idioma elegido. Si no hay cámara,
   usa la foto del Peine del Viento.
   La cámara solo funciona en https, en localhost o abriendo
   el archivo en el propio ordenador.
   ========================================================== */
(function () {
  var dlg = document.getElementById('arx');
  var openBtn = document.getElementById('arx-open');
  if (!dlg || !openBtn) return;

  var video = document.getElementById('arx-video');
  var photo = document.getElementById('arx-photo');
  var stage = document.getElementById('arx-stage');
  var actor = document.getElementById('arx-actor');
  var bubble = document.getElementById('arx-bubble');
  var msg = document.getElementById('arx-msg');
  var langsBox = document.getElementById('arx-langs');
  var speakBtn = document.getElementById('arx-speak');
  var closeBtn = document.getElementById('arx-close');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var FRASES = [
    { code: 'es', name: 'ES', voice: 'es-ES', t: '¡Hola! Soy el tambor mayor de BATU. Cuando visites un lugar, te lo explicaré en tu idioma.' },
    { code: 'eu', name: 'EU', voice: 'eu-ES', t: 'Kaixo! BATUko danbor nagusia naiz. Leku bat bisitatzen duzunean, zure hizkuntzan azalduko dizut.' },
    { code: 'ar', name: 'عربي', voice: 'ar', dir: 'rtl', t: 'مرحبًا! أنا قائد الطبول في BATU. عندما تزور مكانًا، سأشرحه لك بلغتك.' },
    { code: 'fr', name: 'FR', voice: 'fr-FR', t: 'Bonjour ! Je suis le tambour-major de BATU. Quand tu visites un lieu, je te l’explique dans ta langue.' },
    { code: 'ro', name: 'RO', voice: 'ro-RO', t: 'Bună! Sunt tamburul-major de la BATU. Când vizitezi un loc, ți-l explic în limba ta.' },
    { code: 'en', name: 'EN', voice: 'en-GB', t: 'Hi! I’m BATU’s drum major. When you visit a place, I’ll explain it in your language.' }
  ];

  var stream = null, current = 0, typing = null, appearTimer = null, lastFocus = null;

  /* Botones de idioma */
  FRASES.forEach(function (f, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = f.name;
    b.setAttribute('lang', f.code);
    b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
    b.addEventListener('click', function () { setLang(i, true); });
    langsBox.appendChild(b);
  });

  function setLang(i, talk) {
    current = i;
    Array.prototype.forEach.call(langsBox.children, function (b, j) { b.setAttribute('aria-pressed', String(i === j)); });
    var f = FRASES[i];
    bubble.setAttribute('lang', f.code);
    if (f.dir) bubble.setAttribute('dir', f.dir); else bubble.removeAttribute('dir');
    typeText(f.t);
    if (talk) { stopVoice(); if (speakBtn.getAttribute('aria-pressed') === 'true') say(); }
  }

  /* Texto que se escribe letra a letra, como un bocadillo que va hablando */
  function typeText(t) {
    clearInterval(typing);
    if (reduce) { bubble.textContent = t; return; }
    var chars = Array.from(t), n = 0;
    bubble.textContent = '';
    bubble.classList.add('is-typing');
    typing = setInterval(function () {
      n += 2;
      bubble.textContent = chars.slice(0, n).join('');
      if (n >= chars.length) { clearInterval(typing); bubble.classList.remove('is-typing'); }
    }, 28);
  }

  /* Voz del navegador, si tiene una para ese idioma */
  var synth = window.speechSynthesis;
  function findVoice(tag) {
    if (!synth) return null;
    var vs = synth.getVoices(), base = tag.split('-')[0];
    return vs.filter(function (v) { return v.lang.replace('_', '-').toLowerCase() === tag.toLowerCase(); })[0] ||
           vs.filter(function (v) { return v.lang.toLowerCase().indexOf(base) === 0; })[0] || null;
  }
  function say() {
    if (!synth) return;
    var f = FRASES[current];
    var v = findVoice(f.voice);
    if (!v) { showMsg('Tu navegador no tiene voz en este idioma. El texto sí está traducido.'); return; }
    var u = new SpeechSynthesisUtterance(f.t);
    u.voice = v; u.lang = v.lang; u.rate = 1;
    u.onend = function () { actor.classList.remove('is-talking'); };
    actor.classList.add('is-talking');
    synth.speak(u);
  }
  function stopVoice() { if (synth) synth.cancel(); actor.classList.remove('is-talking'); }
  if (!synth) speakBtn.hidden = true;
  speakBtn.setAttribute('aria-pressed', 'false');
  speakBtn.addEventListener('click', function () {
    var on = speakBtn.getAttribute('aria-pressed') !== 'true';
    speakBtn.setAttribute('aria-pressed', String(on));
    if (on) say(); else stopVoice();
  });

  function showMsg(t) {
    msg.textContent = t;
    msg.classList.toggle('is-on', !!t);
  }

  /* Cámara: trasera en el móvil, la que haya en el portátil */
  function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('sin-api'));
    return navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false })
      .then(function (s) {
        stream = s;
        video.srcObject = s;
        var st = s.getVideoTracks()[0].getSettings ? s.getVideoTracks()[0].getSettings() : {};
        // Si es la cámara frontal (o la del portátil), como un espejo
        video.classList.toggle('is-mirror', st.facingMode !== 'environment');
        video.hidden = false; photo.hidden = true;
        return video.play();
      });
  }
  function usePhoto(err) {
    video.hidden = true; photo.hidden = false;
    var denied = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
    showMsg(denied
      ? 'No tenemos permiso para usar la cámara. Te lo enseñamos con una foto del Peine del Viento.'
      : 'No hemos podido abrir la cámara aquí. Te lo enseñamos con una foto del Peine del Viento.');
  }
  function stopCamera() {
    if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    stream = null; video.srcObject = null;
  }

  function appear() {
    dlg.classList.add('is-scanning');
    clearTimeout(appearTimer);
    appearTimer = setTimeout(function () {
      dlg.classList.remove('is-scanning');
      dlg.classList.add('is-on');
      setLang(current, false);
    }, reduce ? 0 : 1300);
  }

  function open() {
    lastFocus = document.activeElement;
    dlg.hidden = false;
    document.documentElement.classList.add('arx-lock');
    showMsg('');
    actor.style.translate = '';
    bubble.textContent = '';
    dlg.classList.remove('is-on');
    closeBtn.focus();
    startCamera().catch(usePhoto).then(appear);
  }
  function close() {
    clearTimeout(appearTimer); clearInterval(typing);
    stopVoice(); stopCamera();
    dlg.classList.remove('is-on', 'is-scanning');
    dlg.hidden = true;
    document.documentElement.classList.remove('arx-lock');
    if (lastFocus) lastFocus.focus();
  }
  openBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  document.addEventListener('keydown', function (e) {
    if (dlg.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') { // el foco no sale de la ventana
      var f = dlg.querySelectorAll('button:not([hidden])');
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* El personaje se puede arrastrar por la pantalla */
  var drag = null;
  actor.addEventListener('pointerdown', function (e) {
    var cur = (actor.style.translate || '0px 0px').split(' ');
    drag = { x: e.clientX - parseFloat(cur[0] || 0), y: e.clientY - parseFloat(cur[1] || 0) };
    actor.setPointerCapture(e.pointerId);
    actor.classList.add('is-dragging');
  });
  actor.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var r = stage.getBoundingClientRect();
    var x = Math.max(-r.width * .4, Math.min(r.width * .4, e.clientX - drag.x));
    var y = Math.max(-r.height * .5, Math.min(r.height * .1, e.clientY - drag.y));
    actor.style.translate = x + 'px ' + y + 'px';
  });
  function endDrag() { drag = null; actor.classList.remove('is-dragging'); }
  actor.addEventListener('pointerup', endDrag);
  actor.addEventListener('pointercancel', endDrag);
})();
