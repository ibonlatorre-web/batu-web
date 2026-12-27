/* ==========================================================
   BATU · Asistente de demostración (chatbot sin servidor)
   Las respuestas están escritas aquí. Busca palabras clave
   en lo que escribe la persona y elige la mejor respuesta.
   Aparece al salir del hero y se esconde al volver a él.
   ========================================================== */
(function () {
  var hero = document.querySelector('.hero2');

  /* ---------- Temas ----------
     Las respuestas, en 15 idiomas, están en js/chatbot-idiomas.js.
     Aquí: palabras clave para entender lo que se escribe (en castellano;
     además, en cada idioma valen las palabras de sus preguntas rápidas),
     enlace a la sección de la web y preguntas que se ofrecen después. */
  var I18N = window.BATU_BOT_I18N || {};
  var KB = [
    { id: 'que', generic: true, k: ['que es', 'batu', 'app', 'aplicacion', 'para que sirve', 'de que va', 'explica'], go: '#sobre', next: ['precio', 'idiomas', 'como'] },
    { id: 'precio', k: ['cuanto cuesta', 'precio', 'gratis', 'gratuita', 'pagar', 'coste', 'cuesta', 'dinero', 'euros', 'quien paga', 'financia', 'negocio', 'cost', 'free', 'price', 'gratuit', 'gratuito', 'prix', 'prezzo', 'preço'], next: ['entidades', 'conseguir', 'que'] },
    { id: 'idiomas', k: ['idioma', 'idiomas', 'lengua', 'traduce', 'traduccion', 'arabe', 'rumano', 'urdu', 'frances', 'euskera', 'ingles', 'escuchar', 'audio', 'voz', 'leer', 'language'], go: '#sobre', next: ['como', 'revision', 'avisos'] },
    { id: 'como', generic: true, k: ['como funciona', 'funciona', 'empezar', 'empiezo', 'registro', 'primeros pasos', 'acabo de llegar', 'recien llegad', 'por donde', 'start'], go: '#como-funciona', next: ['avisos', 'tramites', 'mapa'] },
    { id: 'avisos', k: ['aviso', 'avisos', 'colegio', 'escuela', 'ikastola', 'instituto', 'profesor', 'tutor', 'excursion', 'reunion', 'autorizacion', 'hijos', 'hijo', 'hija', 'school'], go: '#familias', next: ['conseguir', 'revision', 'tramites'] },
    { id: 'tramites', k: ['tramite', 'empadron', 'padron', 'tarjeta sanitaria', 'medico', 'osakidetza', 'ayuda', 'ayudas', 'papeles', 'documento', 'nie', 'residencia', 'oficina', 'cita', 'lanbide'], go: '#familias', next: ['mapa', 'revision', 'urgencia'] },
    { id: 'mapa', k: ['mapa', 'cerca', 'donde esta', 'servicios', 'recursos', 'sitios', 'lugares', 'biblioteca', 'centro de salud', 'barrio', 'map'], go: '#cultura', next: ['cultura', 'ra', 'tramites'] },
    { id: 'cultura', k: ['cultura', 'tradicion', 'costumbre', 'fiesta', 'olentzero', 'mari domingi', 'tamborrada', 'historia', 'museo', 'monumento', 'culture'], go: '#cultura', next: ['ra', 'mapa'] },
    { id: 'ra', k: ['realidad aumentada', 'camara', 'personaje', 'tambor', 'peine', 'chillida', 'enfocar', 'camera'], go: '#cultura', next: ['cultura', 'idiomas'] },
    { id: 'entidades', k: ['soy un colegio', 'centro educativo', 'entidad', 'ayuntamiento', 'ong', 'asociacion', 'colaborador', 'colaborar', 'servicios sociales', 'programa de acogida', 'panel'], go: '#entidades', next: ['piloto', 'precio', 'revision'] },
    { id: 'piloto', k: ['piloto', 'probar', 'pruebo', 'probarlo', 'prueba', 'demo', 'contratar', 'implantar', 'mi centro', 'interesa', 'pilot'], go: '#contacto', next: ['entidades', 'precio'] },
    { id: 'conseguir', k: ['descargar', 'descarga', 'instalar', 'conseguir', 'android', 'iphone', 'ios', 'play store', 'app store', 'bajar', 'download'], next: ['avisos', 'piloto'] },
    { id: 'revision', k: ['fiable', 'error', 'revision', 'revisa', 'humana', 'automatic', 'inteligencia artificial', 'confiar', 'correcto', 'calidad', 'sustituye', 'sustituir', 'reemplaza', 'abogado'], next: ['privacidad', 'tramites'] },
    { id: 'privacidad', k: ['privacidad', 'datos', 'proteccion', 'seguridad', 'seguro', 'rgpd', 'personal', 'privacy', 'data'], next: ['revision', 'como'] },
    { id: 'cifras', k: ['cuantos', 'cuantas', 'cifra', 'estadistica', 'migrantes', 'inmigrantes', 'extranjeros', 'poblacion'], go: '#inicio', next: ['que', 'idiomas'] },
    { id: 'equipo', k: ['equipo', 'quien', 'quienes', 'creadores', 'estudiantes', 'ceinpro', 'ikasenpresa', 'proyecto', 'team'], go: '#equipo', next: ['que', 'piloto'] },
    { id: 'contacto', k: ['contacto', 'contactar', 'hablar con', 'persona', 'humano', 'email', 'correo', 'telefono', 'llamar', 'contact'], go: '#contacto', next: ['piloto', 'que'] },
    { id: 'urgencia', k: ['urgencia', 'urgente', 'emergencia', 'peligro', 'violencia', '112', 'hospital', 'emergency', 'urgence'], next: ['tramites'] }
  ];

  /* Saludos, gracias y despedidas en varios idiomas: se contestan en el idioma elegido */
  var HELLO = ['hola', 'buenas', 'kaixo', 'egun on', 'hello', 'hi', 'bonjour', 'salut', 'buna', 'ola', 'olá', 'ciao', 'privet', 'привет', 'привіт', 'здравейте', 'مرحبا', 'السلام', 'اهلا', '你好', 'გამარჯობა', 'salaam', 'nanga def'];
  var THANKS = ['gracias', 'eskerrik', 'thanks', 'thank', 'merci', 'multumesc', 'obrigado', 'obrigada', 'grazie', 'спасибо', 'дякую', 'благодаря', 'شكرا', 'شکریہ', '谢谢', 'მადლობა', 'jerejef', 'jërëjëf', 'vale', 'ok', 'genial', 'perfecto'];
  var BYE = ['adios', 'agur', 'hasta luego', 'chao', 'bye', 'au revoir', 'ciao', 'tchau', 'пока', 'до свидания', 'مع السلامة', 'خدا حافظ', '再见', 'ნახვამდის'];
  var START = ['que', 'precio', 'idiomas', 'entidades', 'ra', 'equipo'];
  var LANGS = ['es', 'eu', 'ar', 'fr', 'en', 'ro', 'pt', 'ur', 'wo', 'zh', 'ru', 'uk', 'ka', 'bg', 'it'];
  var lang = null;
  function T() { return I18N[lang || 'es'] || I18N.es; }

  function norm(s) {
    return ' ' + s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,;:()"'«»“”„。，？！、؟،]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  }
  function nonLatin(k) { return /[^\x00-\x7f]/.test(k); }
  function hit(text, key) { return text.indexOf(' ' + key) !== -1 || (nonLatin(key) && text.indexOf(key) !== -1); }
  function word(text, key) { key = norm(key).trim(); return text.indexOf(' ' + key + ' ') !== -1 || (nonLatin(key) && text.indexOf(key) !== -1); }
  function find(id) { for (var i = 0; i < KB.length; i++) if (KB[i].id === id) return KB[i]; return null; }

  /* En el idioma elegido también valen las palabras (de 4 letras o más) de sus preguntas rápidas */
  function langKeys(id) {
    var l = T().l[id] || '';
    return norm(l).trim().split(' ').filter(function (w) { return w.length >= 4 || nonLatin(w) && w.length >= 2; });
  }

  /* ---------- Preguntas frecuentes (js/chatbot-faq.js) ----------
     ~650 formas de preguntar en castellano, euskera e inglés, agrupadas
     en 88 respuestas. Se compara por raíces de palabra (las 6 primeras
     letras), con peso según lo rara que es cada palabra y tolerando
     una letra cambiada, de más o de menos (faltas de ortografía). */
  var FAQ = window.BATU_BOT_FAQ || [];
  var STOP = ' de la el los las un una unos unas y o a en con por para que se me mi mis te tu tus su sus es son al del lo le les ya si no como hay muy mas pero yo tengo tiene puedo puede hace esta este esto eso ese aqui donde cuando quien cual ha he the a an and or to of in on for is are am do does i my me you your it can how what where when who with be at this that there have has batu soy estoy somos eta edo da dira bat ez bai nire zure du dut naiz zer nola non noiz nor ere baina oso '.split(' ');
  var STOPSET = {}; STOP.forEach(function (w) { if (w) STOPSET[w] = 1; });
  function stems(s) {
    var out = [];
    norm(s).trim().split(' ').forEach(function (w) {
      w = w.replace(/[^a-z0-9ñ]/g, '');
      if (w.length < 2 || STOPSET[w]) return;
      out.push(w.length > 6 ? w.slice(0, 6) : w);
    });
    return out;
  }
  var DF = {}, EX = [];
  FAQ.forEach(function (g, gi) {
    g[1].forEach(function (q) {
      var st = stems(q), seen = {};
      st.forEach(function (x) { if (!seen[x]) { seen[x] = 1; DF[x] = (DF[x] || 0) + 1; } });
      EX.push({ g: gi, s: Object.keys(seen) });
    });
  });
  function idf(x) { return Math.log(1 + EX.length / (DF[x] || 1)); }
  function oneOff(a, b) { // ¿se parecen salvo una letra?
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0, j = 0, d = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++d > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return d + (a.length - i) + (b.length - j) <= 1;
  }
  var WORDS = {};
  FAQ.forEach(function (g) { g[1].forEach(function (q) { norm(q).trim().split(' ').forEach(function (w) { if (w.length >= 5) WORDS[w] = 1; }); }); });
  var WLIST = Object.keys(WORDS);
  function fix(w) { // corrige una palabra larga que no conocemos (una letra de diferencia)
    if (w.length < 5 || WORDS[w] || STOPSET[w]) return w;
    for (var i = 0; i < WLIST.length; i++) if (oneOff(w, WLIST[i])) return WLIST[i];
    return w;
  }
  function fixText(s) { return norm(s).trim().split(' ').map(fix).join(' '); }
  function faqMatch(raw) {
    var q = {}, qw = 0;
    stems(fixText(raw)).forEach(function (x) { if (!q[x]) { q[x] = 1; qw += idf(x); } });
    if (!qw) return null;
    var best = null, score = 0;
    EX.forEach(function (e) {
      var common = 0, ew = 0;
      e.s.forEach(function (x) { var w = idf(x); ew += w; if (q[x]) common += w; });
      if (!common) return;
      var s = common / Math.sqrt(qw * ew);
      if (s > score) { score = s; best = e.g; }
    });
    return best === null ? null : { g: FAQ[best], score: score };
  }
  /* En euskera e inglés se contesta en ese idioma; en portugués e italiano, en
     castellano; en el resto de idiomas, en inglés (estas respuestas solo existen en 3) */
  var FAQ_LANG = { es: 2, eu: 3, en: 4, pt: 2, it: 2 };
  function faqReply(m) { return { text: m.g[FAQ_LANG[lang] || 4], next: ['como', 'avisos', 'contacto'] }; }

  function reply(item) { return { html: T().a[item.id], go: item.go, next: item.next }; }

  function answer(raw) {
    var t = norm(raw);
    var best = null, score = 0, hits = 0;
    KB.forEach(function (it) {
      var s = 0;
      it.k.forEach(function (k) { if (hit(t, norm(k).trim())) s += k.indexOf(' ') > -1 ? 2 : 1; });
      if (lang !== 'es') langKeys(it.id).forEach(function (k) { if (hit(t, k)) s += 1; });
      var r = s;
      if (it.generic) s *= 0.3; // las respuestas generales ceden ante las concretas
      if (s > score) { score = s; best = it; hits = r; }
    });
    var short = t.trim().split(' ').length <= 4;
    if (short) {
      if (HELLO.some(function (k) { return word(t, k); })) {
        if (best && score > 0) return reply(best);
        return { text: T().ui.ask, next: START.slice(0, 4) };
      }
      if (THANKS.some(function (k) { return word(t, k); })) return { text: T().ui.ty, next: ['piloto', 'contacto'] };
      if (BYE.some(function (k) { return word(t, k); })) return { text: T().ui.by };
    }
    var fm = faqMatch(raw);
    var own = lang === 'es' || lang === 'eu' || lang === 'en'; // idiomas con respuesta propia
    var f = fm ? fm.score : 0;
    // un tema de la web con dos o más palabras clave gana, salvo que la pregunta frecuente sea casi idéntica
    if (!own && best && score > 0) return reply(best); // en los otros 12 idiomas, primero lo que tiene traducción
    if (hits >= 2 && f < 0.75) return reply(best);
    if (f >= (own ? 0.5 : 0.8)) return faqReply(fm);
    // si el tema solo coincide por una palabra suelta, gana la pregunta frecuente parecida
    if (own && f >= 0.3 && hits <= 1) return faqReply(fm);
    if (best && score > 0) return reply(best);
    if (f >= 0.28) return faqReply(fm);
    return { text: T().ui.fb, next: ['que', 'precio', 'idiomas', 'contacto'] };
  }

  /* ---------- Interfaz ---------- */
  var root = document.createElement('div');
  root.className = 'bot';
  root.innerHTML =
    '<button class="bot__fab" type="button" aria-expanded="false" aria-controls="bot-panel" aria-label="Abrir el asistente de BATU">' +
      '<svg class="bot__ic bot__ic--chat" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg>' +
      '<svg class="bot__ic bot__ic--x" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
      '<span class="bot__dot" aria-hidden="true"></span>' +
    '</button>' +
    '<p class="bot__teaser" aria-hidden="true"></p>' +
    '<section class="bot__panel" id="bot-panel" role="dialog" aria-label="Asistente de BATU" hidden>' +
      '<header class="bot__head">' +
        '<span class="bot__avatar"><img src="img/simbolo-blanco.svg" alt="" width="22" height="17"></span>' +
        '<div><p class="bot__name">Asistente BATU</p><p class="bot__status"><i></i><span></span></p></div>' +
        '<button class="bot__lang" type="button" hidden><svg class="bot__ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg><span></span></button>' +
        '<button class="bot__close" type="button" aria-label="Cerrar el asistente"><svg class="bot__ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '</header>' +
      '<div class="bot__log" role="log" aria-live="polite"></div>' +
      '<div class="bot__chips"></div>' +
      '<form class="bot__form" autocomplete="off">' +
        '<label class="sr-only" for="bot-input">Pregunta</label>' +
        '<input id="bot-input" class="bot__input" type="text" maxlength="200" disabled>' +
        '<button class="bot__send" type="submit" aria-label="Enviar" disabled><svg class="bot__ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg></button>' +
      '</form>' +
      '<p class="bot__foot"></p>' +
    '</section>';
  document.body.appendChild(root);

  var fab = root.querySelector('.bot__fab');
  var panel = root.querySelector('.bot__panel');
  var log = root.querySelector('.bot__log');
  var chips = root.querySelector('.bot__chips');
  var form = root.querySelector('.bot__form');
  var input = root.querySelector('.bot__input');
  var send = root.querySelector('.bot__send');
  var teaser = root.querySelector('.bot__teaser');
  var langBtn = root.querySelector('.bot__lang');
  var started = false, busy = false, teased = false;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Textos de la interfaz en el idioma elegido */
  function applyUI() {
    var u = T().ui;
    root.querySelector('.bot__status span').textContent = u.st;
    var foot = root.querySelector('.bot__foot'); foot.textContent = u.ft; foot.dir = T().dir || 'ltr';
    root.querySelector('.bot__status').dir = T().dir || 'ltr';
    teaser.textContent = u.te;
    input.placeholder = lang ? u.ph : 'Elige un idioma · Choose a language';
    input.disabled = send.disabled = !lang;
    if (lang) {
      input.setAttribute('lang', lang); input.dir = T().dir || 'ltr';
      langBtn.hidden = false; langBtn.querySelector('span').textContent = lang.toUpperCase();
      langBtn.setAttribute('aria-label', u.lang + ': ' + T().n);
    }
  }

  function scrollDown() { log.scrollTop = log.scrollHeight; }
  function addUser(text) {
    var m = document.createElement('div'); m.className = 'bot__msg bot__msg--me';
    if (lang) { m.setAttribute('lang', lang); m.dir = 'auto'; }
    var p = document.createElement('p'); p.textContent = text; m.appendChild(p);
    log.appendChild(m); scrollDown();
  }
  function addBot(r) {
    var m = document.createElement('div'); m.className = 'bot__msg bot__msg--bot';
    m.setAttribute('lang', lang || 'es'); m.dir = T().dir || 'ltr';
    if (r.html) m.innerHTML = r.html; else if (r.node) m.appendChild(r.node); else { var p = document.createElement('p'); p.textContent = r.text; m.appendChild(p); }
    if (r.go) {
      var a = document.createElement('a'); a.className = 'bot__go'; a.href = r.go;
      a.innerHTML = '<span></span><svg class="bot__ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
      a.firstChild.textContent = T().ui.go;
      a.addEventListener('click', function () { if (window.innerWidth < 640) close(); });
      m.appendChild(a);
    }
    log.appendChild(m); scrollDown();
    setChips(r.next || []);
  }
  function typing(ms, then) {
    var t = document.createElement('div'); t.className = 'bot__msg bot__msg--bot bot__typing';
    t.innerHTML = '<span></span><span></span><span></span>';
    log.appendChild(t); scrollDown();
    setTimeout(function () { t.remove(); then(); }, ms);
  }
  function setChips(ids) {
    chips.innerHTML = '';
    chips.setAttribute('lang', lang || 'es'); chips.dir = T().dir || 'ltr';
    ids.forEach(function (id) {
      var label = T().l[id]; if (!label) return;
      var b = document.createElement('button'); b.type = 'button'; b.textContent = label;
      b.addEventListener('click', function () { ask(label, find(id)); });
      chips.appendChild(b);
    });
  }
  function ask(text, item) {
    if (busy || !lang || !text.trim()) return;
    busy = true; setChips([]);
    addUser(text);
    var r = item ? reply(item) : answer(text);
    var len = (r.html || r.text || '').replace(/<[^>]+>/g, '').length;
    typing(Math.min(1600, 450 + len * 4), function () { addBot(r); busy = false; });
  }

  /* Primer paso: elegir idioma (15 idiomas, cada uno escrito en su propia lengua) */
  function langPicker() {
    var box = document.createElement('div'); box.className = 'bot__langs';
    LANGS.forEach(function (code) {
      var d = I18N[code]; if (!d) return;
      var b = document.createElement('button'); b.type = 'button';
      b.setAttribute('lang', code); if (d.dir) b.dir = d.dir;
      b.innerHTML = '<b></b><span></span>';
      b.firstChild.textContent = d.n; b.lastChild.textContent = code.toUpperCase();
      if (code === lang) b.className = 'is-on';
      b.addEventListener('click', function () { choose(code); });
      box.appendChild(b);
    });
    return box;
  }
  function askLanguage() {
    busy = true; setChips([]);
    typing(lang ? 400 : 700, function () {
      var wrap = document.createElement('div');
      var p = document.createElement('p'); p.innerHTML = '<strong>Elige tu idioma</strong> · Hizkuntza aukeratu · <span lang="ar" dir="rtl">اختر لغتك</span> · Choose your language';
      wrap.appendChild(p); wrap.appendChild(langPicker());
      var m = document.createElement('div'); m.className = 'bot__msg bot__msg--bot bot__msg--wide'; m.appendChild(wrap);
      log.appendChild(m); scrollDown(); busy = false;
      var first = m.querySelector('button'); if (first && root.classList.contains('is-open')) first.focus({ preventScroll: true });
    });
  }
  function choose(code) {
    if (busy) return;
    var olds = log.querySelectorAll('.bot__langs button');
    Array.prototype.forEach.call(olds, function (b) { b.disabled = true; b.classList.toggle('is-on', b.getAttribute('lang') === code); });
    lang = code; applyUI();
    addUser(T().n);
    busy = true;
    typing(600, function () {
      addBot({ text: T().ui.hi });
      typing(800, function () { addBot({ text: T().ui.ask, next: START }); busy = false; input.focus({ preventScroll: true }); });
    });
  }
  langBtn.addEventListener('click', function () { if (!busy) askLanguage(); });

  function open() {
    panel.hidden = false;
    requestAnimationFrame(function () { root.classList.add('is-open'); });
    fab.setAttribute('aria-expanded', 'true');
    teaser.classList.remove('is-on');
    root.classList.add('was-opened');
    if (!started) { started = true; askLanguage(); }
    else setTimeout(function () { if (lang) input.focus({ preventScroll: true }); }, reduce ? 0 : 250);
  }
  function close() {
    root.classList.remove('is-open');
    fab.setAttribute('aria-expanded', 'false');
    setTimeout(function () { if (!root.classList.contains('is-open')) panel.hidden = true; }, reduce ? 0 : 260);
  }
  fab.addEventListener('click', function () { root.classList.contains('is-open') ? close() : open(); });
  root.querySelector('.bot__close').addEventListener('click', function () { close(); fab.focus(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('is-open')) { close(); fab.focus(); } });
  form.addEventListener('submit', function (e) { e.preventDefault(); var v = input.value; input.value = ''; ask(v); });
  applyUI();

  /* ---------- Aparece al salir del hero y se esconde al volver ---------- */
  function show(on) {
    root.classList.toggle('is-shown', on);
    if (!on) { close(); teaser.classList.remove('is-on'); }
    else if (!teased) {
      teased = true;
      setTimeout(function () { if (root.classList.contains('is-shown') && !root.classList.contains('was-opened')) teaser.classList.add('is-on'); }, 900);
      setTimeout(function () { teaser.classList.remove('is-on'); }, 6000);
    }
  }
  if (hero && 'IntersectionObserver' in window) {
    var enHero = true, enPie = false;
    var logoPie = document.querySelector('.pie__logo');
    var ver = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.target === hero) enHero = e.isIntersecting; else enPie = e.isIntersecting;
      });
      // si la conversación está abierta, no se cierra al llegar al pie
      show(!enHero && (!enPie || root.classList.contains('is-open')));
    }, { threshold: 0.15 });
    ver.observe(hero);
    if (logoPie) ver.observe(logoPie);
  } else show(true);
})();
