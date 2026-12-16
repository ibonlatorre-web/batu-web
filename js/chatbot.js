/* ==========================================================
   BATU · Asistente de demostración (chatbot sin servidor)
   Las respuestas están escritas aquí. Busca palabras clave
   en lo que escribe la persona y elige la mejor respuesta.
   Aparece al salir del hero y se esconde al volver a él.
   ========================================================== */
(function () {
  var hero = document.querySelector('.hero2');

  /* ---------- Base de respuestas ----------
     k: palabras clave (sin tildes, en minúsculas; vale el principio de palabra)
     a: respuesta (HTML propio, nunca texto del usuario)
     go: enlace a una sección de la web
     next: preguntas que se ofrecen después */
  var KB = [
    { id: 'que', generic: true, k: ['que es', 'batu', 'app', 'aplicacion', 'para que sirve', 'de que va', 'explica'],
      a: '<p><strong>BATU</strong> es una app gratuita y multilingüe para familias migrantes recién llegadas a Euskadi.</p><p>Reúne en un solo sitio lo que les llega por vías distintas, <strong>avisos del colegio, trámites, ayudas y costumbres</strong>, y lo convierte en pasos que se entienden, en su propia lengua.</p><p>«Batu» significa <em>sumar</em> en euskera.</p>',
      go: ['#sobre', 'Qué es BATU'], next: ['precio', 'idiomas', 'como'] },
    { id: 'precio', k: ['cuanto cuesta', 'precio', 'gratis', 'gratuita', 'pagar', 'coste', 'cuesta', 'dinero', 'euros', 'suscripcion'],
      a: '<p>Para las familias, <strong>0 €</strong>. Siempre.</p><p>Las funciones de colaboración (enviar avisos traducidos, chat con las familias, revisión humana…) las financian los <strong>colegios, ayuntamientos y programas de acogida</strong> que contratan el servicio. Así ninguna familia tiene que asumir ese coste.</p>',
      next: ['entidades', 'conseguir', 'que'] },
    { id: 'quien-paga', k: ['quien paga', 'financia', 'modelo de negocio', 'negocio', 'ingresos', 'rentable'],
      a: '<p>BATU es gratis para las familias y se financia con las <strong>entidades</strong>: colegios, ayuntamientos y programas de acogida.</p><p>Ellas pagan por el perfil Colaborador, que les ahorra traducir cada aviso a mano y les permite llegar a todas sus familias.</p>',
      go: ['#entidades', 'Ver el perfil Colaborador'], next: ['entidades', 'piloto'] },
    { id: 'idiomas', k: ['idioma', 'idiomas', 'lengua', 'lenguas', 'traduce', 'traduccion', 'arabe', 'rumano', 'urdu', 'frances', 'euskera', 'ingles', 'wolof', 'amazigh'],
      a: '<p>Ahora mismo, <strong>castellano, euskera, árabe, rumano, urdu y francés</strong>, entre otros.</p><p>Todo se puede <strong>leer o escuchar</strong>, y los relatos llevan subtítulos. Puedes cambiar de idioma cuando quieras.</p><p>En la sección «Qué es BATU» tienes un aviso del colegio que cambia de idioma, para que lo veas en acción.</p>',
      go: ['#sobre', 'Ver el aviso traducido'], next: ['escuchar', 'revision', 'como'] },
    { id: 'escuchar', k: ['escuchar', 'audio', 'leer', 'no se leer', 'analfabet', 'voz', 'oir', 'subtitulo'],
      a: '<p>Sí. Cada contenido tiene un botón para <strong>escucharlo en tu idioma</strong>. Es pensado para quien lee con dificultad o prefiere oírlo mientras hace otra cosa.</p><p>Los relatos de cultura llevan además subtítulos.</p>',
      next: ['idiomas', 'cultura'] },
    { id: 'como', generic: true, k: ['como funciona', 'funciona', 'empezar', 'empiezo', 'registro', 'registrarme', 'cuenta', 'primeros pasos', 'acabo de llegar', 'recien llegad', 'por donde'],
      a: '<p>El primer acceso son <strong>tres pasos</strong>, sin registros largos:</p><ol><li><strong>Elige tu idioma.</strong></li><li><strong>Cuéntanos tu situación</strong> con una sola pregunta, por ejemplo «Soy parte de una familia recién llegada».</li><li><strong>Recibe tu pantalla de inicio</strong> con cultura, educación, trámites y chat, ordenados según lo que necesitas hoy.</li></ol>',
      go: ['#como-funciona', 'Ver cómo funciona'], next: ['avisos', 'tramites', 'mapa'] },
    { id: 'avisos', k: ['aviso', 'avisos', 'colegio', 'escuela', 'ikastola', 'instituto', 'profesor', 'tutor', 'excursion', 'reunion', 'autorizacion', 'circular', 'deberes', 'hijos', 'hijo', 'hija'],
      a: '<p>Cuando el colegio envía un aviso, BATU te lo muestra <strong>en tu idioma y explicado</strong>: qué hay que hacer, cuándo y qué llevar.</p><p>Excursiones, reuniones, fiestas, autorizaciones… Y si tienes dudas, puedes <strong>hablar con el centro por chat</strong>.</p><p>Para recibirlos, tu colegio tiene que colaborar con BATU.</p>',
      go: ['#familias', 'Ver «Para familias»'], next: ['conseguir', 'revision', 'tramites'] },
    { id: 'tramites', k: ['tramite', 'tramites', 'empadron', 'padron', 'tarjeta sanitaria', 'medico', 'osakidetza', 'ayuda', 'ayudas', 'papeles', 'documento', 'nie', 'residencia', 'oficina', 'cita', 'lanbide', 'rgi', 'ingreso minimo'],
      a: '<p>BATU tiene <strong>fichas de trámites</strong> que te llevan de la duda al siguiente paso: empadronamiento, tarjeta sanitaria, ayudas…</p><p>Cada ficha te dice <strong>qué documentos preparar y a qué oficina ir</strong>. Están hechas a partir de fuentes oficiales y revisadas por especialistas.</p><p>BATU te orienta, pero el trámite lo haces con la administración que corresponda.</p>',
      go: ['#familias', 'Ver «Primeros trámites»'], next: ['sustituye', 'mapa', 'revision'] },
    { id: 'mapa', k: ['mapa', 'cerca', 'donde esta', 'servicios', 'recursos', 'sitios', 'lugares', 'biblioteca', 'centro de salud', 'barrio', 'municipio'],
      a: '<p>El <strong>mapa de tu municipio</strong> marca servicios, recursos y lugares de interés cerca de casa: centros de salud, oficinas, bibliotecas… y también los lugares culturales que merece la pena visitar.</p>',
      go: ['#cultura', 'Ver el mapa de Donostia'], next: ['cultura', 'ra', 'tramites'] },
    { id: 'cultura', k: ['cultura', 'tradicion', 'costumbre', 'fiesta', 'fiestas', 'olentzero', 'mari domingi', 'tamborrada', 'euskadi', 'historia', 'museo', 'monumento'],
      a: '<p>BATU cuenta <strong>la historia de los lugares y las tradiciones</strong> de tu nuevo hogar, para que entiendas por qué importan a quienes viven allí.</p><p>Desde el mapa puedes ir a un lugar cultural, leer una explicación breve y abrir la cámara para que te lo cuente un personaje.</p>',
      go: ['#cultura', 'Ver «Cultura»'], next: ['ra', 'mapa'] },
    { id: 'ra', k: ['realidad aumentada', 'camara', 'personaje', 'tambor', 'tambor mayor', 'peine', 'chillida', 'enfocar'],
      a: '<p>Así funciona la realidad aumentada:</p><ol><li>Buscas un lugar cultural en el <strong>mapa</strong>, por ejemplo el Peine del Viento.</li><li>Lees una <strong>explicación breve</strong>.</li><li>Pulsas «Abrir cámara», enfocas el lugar y aparece el <strong>tambor mayor</strong>, que te lo explica con un bocadillo de cómic en tu idioma.</li></ol><p>La idea es que el mapa anime a la gente a salir a conocer su ciudad.</p>',
      go: ['#cultura', 'Ver los tres pasos'], next: ['cultura', 'idiomas'] },
    { id: 'entidades', k: ['soy un colegio', 'centro educativo', 'entidad', 'entidades', 'ayuntamiento', 'ong', 'asociacion', 'colaborador', 'colaborar', 'trabajo en', 'servicios sociales', 'programa de acogida', 'panel'],
      a: '<p>Con el <strong>perfil Colaborador</strong>, los centros y entidades escriben un aviso una vez y cada familia lo recibe en su idioma.</p><ul><li>Subes el documento original y BATU reparte versiones adaptadas.</li><li>Revisión humana cuando el contenido es sensible.</li><li>Contactos y preferencias de idioma de las familias en un solo lugar.</li><li>Chat y documentos compartidos.</li></ul>',
      go: ['#entidades', 'Ver el panel de colaborador'], next: ['piloto', 'precio', 'revision'] },
    { id: 'piloto', k: ['piloto', 'probar', 'pruebo', 'probarlo', 'prueba', 'demo', 'contratar', 'implantar', 'mi centro', 'apuntar', 'interesa'],
      a: '<p>¡Genial! Para un piloto en tu centro, déjanos tus datos en el <strong>formulario de contacto</strong> y te escribimos.</p><p>Cuéntanos cuántas familias tenéis y qué idiomas hablan, así preparamos la propuesta a medida.</p>',
      go: ['#contacto', 'Ir al formulario'], next: ['entidades', 'precio'] },
    { id: 'conseguir', k: ['descargar', 'descarga', 'instalar', 'conseguir', 'android', 'iphone', 'ios', 'play store', 'app store', 'donde la', 'bajar'],
      a: '<p>La información de cultura, educación y trámites está disponible <strong>desde el primer día</strong>.</p><p>Para recibir los avisos de tu colegio traducidos o hablar con profesionales, pregunta en tu centro o entidad si ya colaboran con BATU.</p><p><em>BATU es un proyecto académico (Ikasenpresa 2026) y la app está en fase de prototipo.</em></p>',
      next: ['avisos', 'piloto'] },
    { id: 'revision', k: ['fiable', 'fiabilidad', 'error', 'errores', 'revision', 'revisa', 'humana', 'automatic', 'inteligencia artificial', 'ia', 'confiar', 'correcto', 'calidad'],
      a: '<p>En BATU, la claridad nunca va en contra del rigor:</p><ul><li><strong>Avisos confirmados</strong> por el propio centro.</li><li>Trámites y ayudas a partir de <strong>fuentes oficiales</strong>.</li><li><strong>Revisión lingüística y especializada</strong> de cada contenido.</li><li>Revisión humana cuando el contenido es sensible o necesita precisión.</li></ul>',
      next: ['privacidad', 'sustituye'] },
    { id: 'privacidad', k: ['privacidad', 'datos', 'proteccion', 'seguridad', 'seguro', 'rgpd', 'personal', 'policia', 'compartir mis'],
      a: '<p>La información personal y los documentos de las familias se tratan con la <strong>máxima protección</strong>.</p><p>BATU solo pregunta lo justo para ayudarte, y no hace falta un registro largo para empezar.</p>',
      next: ['revision', 'como'] },
    { id: 'sustituye', k: ['sustituye', 'sustituir', 'reemplaza', 'en vez de', 'servicios sociales', 'trabajadora social', 'abogado', 'legal'],
      a: '<p>No. BATU <strong>no sustituye</strong> al colegio ni a los servicios sociales.</p><p>Te ayuda a entender la información y te dice a quién acudir. Las decisiones y los trámites se siguen haciendo con el centro, el ayuntamiento o la entidad correspondiente.</p>',
      next: ['tramites', 'revision'] },
    { id: 'cifras', k: ['cuantos', 'cuantas', 'cifra', 'cifras', 'datos de', 'estadistica', 'migrantes', 'inmigrantes', 'extranjeros', 'alumnos', 'poblacion', 'marruecos', 'colombia'],
      a: '<p>Algunas cifras que nos mueven:</p><ul><li><strong>330.451</strong> personas nacidas en el extranjero viven en Euskadi, el 14,8 % de la población (Eustat, 2026).</li><li>Unos <strong>56.000</strong> alumnos de origen migrante en el curso 2024/25.</li><li>Los países de origen más frecuentes son Marruecos, Colombia, Nicaragua, Rumanía y Bolivia (INE, 2022).</li></ul><p>En el globo del principio puedes tocar cada país.</p>',
      go: ['#inicio', 'Ver el globo'], next: ['que', 'idiomas'] },
    { id: 'equipo', k: ['equipo', 'quien', 'quienes', 'creadores', 'estudiantes', 'ceinpro', 'ikasenpresa', 'proyecto', 'clase', 'concurso'],
      a: '<p>BATU es un proyecto de <strong>Ikasenpresa</strong> creado por seis estudiantes de Ceinpro: Unai, Ibon A., Ane, Saioa, Ibon L. y Zigor.</p><p>Animación 3D, diseño de contenido, coordinación de diseño, dirección de arte, diseño visual y modelado 3D.</p>',
      go: ['#equipo', 'Conocer al equipo'], next: ['que', 'piloto'] },
    { id: 'contacto', k: ['contacto', 'contactar', 'hablar con', 'persona', 'humano', 'email', 'correo', 'telefono', 'llamar', 'escribir'],
      a: '<p>Puedes escribirnos desde el <strong>formulario de contacto</strong> al final de la página. Te respondemos personas, no bots. 🙂</p>',
      go: ['#contacto', 'Ir a contacto'], next: ['piloto', 'que'] },
    { id: 'urgencia', k: ['urgencia', 'urgente', 'emergencia', 'peligro', 'violencia', 'me pegan', 'ayuda ya', '112', 'hospital'],
      a: '<p><strong>Si es una emergencia, llama al 112.</strong> Es gratuito, funciona las 24 horas y atiende en varios idiomas.</p><p>BATU es una herramienta de información y no puede atender urgencias.</p>',
      next: ['tramites'] }
  ];

  /* Saludos en varios idiomas: el bot contesta en el mismo */
  var HELLO = [
    { k: ['hola', 'buenas', 'buenos dias', 'buenas tardes', 'hey', 'ey'], a: '¡Hola! 👋 ¿En qué te puedo ayudar?' },
    { k: ['kaixo', 'egun on', 'arratsalde on'], a: 'Kaixo! 👋 Oraingoz gaztelaniaz erantzuten dut demo honetan, baina aplikazioa euskaraz ere badago. Zertan lagun zaitzaket?' },
    { k: ['hello', 'hi', 'good morning'], a: 'Hi! 👋 This demo answers in Spanish, but the BATU app speaks your language. How can I help?' },
    { k: ['bonjour', 'salut'], a: 'Bonjour ! 👋 Cette démo répond en espagnol, mais l’application BATU est aussi en français. Comment puis-je vous aider ?' },
    { k: ['buna', 'salut'], a: 'Bună! 👋 Această demonstrație răspunde în spaniolă, dar aplicația BATU este și în română. Cu ce te pot ajuta?' },
    { k: ['مرحبا', 'السلام', 'اهلا'], a: 'مرحبًا! 👋 هذا العرض يجيب بالإسبانية، لكن تطبيق BATU متوفر أيضًا بالعربية. كيف يمكنني مساعدتك؟', rtl: true }
  ];
  var THANKS = ['gracias', 'eskerrik asko', 'eskerrik', 'thank', 'merci', 'multumesc', 'genial', 'perfecto', 'vale', 'ok', 'guay'];
  var BYE = ['adios', 'agur', 'hasta luego', 'chao', 'bye'];

  var LABEL = { que: '¿Qué es BATU?', precio: '¿Cuánto cuesta?', idiomas: '¿En qué idiomas está?', como: '¿Cómo empiezo?',
    avisos: 'Avisos del colegio', tramites: 'Trámites', mapa: 'El mapa', cultura: 'Cultura', ra: 'Realidad aumentada',
    entidades: 'Soy un colegio o entidad', piloto: 'Quiero un piloto', conseguir: '¿Cómo la consigo?', revision: '¿Es fiable?',
    privacidad: 'Mis datos', sustituye: '¿Sustituye a los servicios?', cifras: 'Cifras', equipo: '¿Quién está detrás?',
    contacto: 'Hablar con una persona', escuchar: '¿Se puede escuchar?', 'quien-paga': '¿Quién paga?' };
  var START = ['que', 'precio', 'idiomas', 'entidades', 'ra', 'equipo'];

  function norm(s) {
    return ' ' + s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,;:()"'«»]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  }
  function hit(text, key) { return text.indexOf(' ' + key) !== -1 || (/[^\x00-\x7f]/.test(key) && text.indexOf(key) !== -1); }
  function word(text, key) { key = norm(key).trim(); return text.indexOf(' ' + key + ' ') !== -1 || (/[^\x00-\x7f]/.test(key) && text.indexOf(key) !== -1); }
  function find(id) { for (var i = 0; i < KB.length; i++) if (KB[i].id === id) return KB[i]; return null; }

  function answer(raw) {
    var t = norm(raw);
    var best = null, score = 0;
    KB.forEach(function (it) {
      var s = 0;
      it.k.forEach(function (k) { if (hit(t, norm(k).trim())) s += k.indexOf(' ') > -1 ? 2 : 1; });
      if (it.generic) s *= 0.3; // las respuestas generales ceden ante las concretas
      if (s > score) { score = s; best = it; }
    });
    var short = t.trim().split(' ').length <= 4;
    // saludos, gracias y despedidas: solo en mensajes cortos y con palabras completas
    if (short) {
      for (var h = 0; h < HELLO.length; h++) if (HELLO[h].k.some(function (k) { return word(t, k); })) {
        if (best && score > 0) return { html: '<p>¡Hola! 👋</p>' + best.a, go: best.go, next: best.next };
        return { text: HELLO[h].a, rtl: HELLO[h].rtl, next: START.slice(0, 4) };
      }
      if (THANKS.some(function (k) { return word(t, k); })) return { text: '¡A ti! Si te surge otra duda, aquí estoy.', next: ['piloto', 'contacto'] };
      if (BYE.some(function (k) { return word(t, k); })) return { text: '¡Agur! Gracias por pasarte por BATU. 👋' };
    }
    if (best && score > 0) return { html: best.a, go: best.go, next: best.next };
    return { html: '<p>Uy, eso no lo tengo claro. 🤔 Soy un asistente de demostración y sé de BATU: precios, idiomas, colegios, trámites, cultura…</p><p>Prueba con una de estas preguntas:</p>', next: ['que', 'precio', 'idiomas', 'contacto'] };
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
    '<p class="bot__teaser" aria-hidden="true">¿Dudas? Pregúntame 👋</p>' +
    '<section class="bot__panel" id="bot-panel" role="dialog" aria-label="Asistente de BATU" hidden>' +
      '<header class="bot__head">' +
        '<span class="bot__avatar"><img src="img/simbolo-blanco.svg" alt="" width="22" height="17"></span>' +
        '<div><p class="bot__name">Asistente BATU</p><p class="bot__status"><i></i>En línea · responde al momento</p></div>' +
        '<button class="bot__close" type="button" aria-label="Cerrar el asistente"><svg class="bot__ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '</header>' +
      '<div class="bot__log" role="log" aria-live="polite"></div>' +
      '<div class="bot__chips"></div>' +
      '<form class="bot__form" autocomplete="off">' +
        '<label class="sr-only" for="bot-input">Escribe tu pregunta</label>' +
        '<input id="bot-input" class="bot__input" type="text" maxlength="200" placeholder="Escribe tu pregunta…">' +
        '<button class="bot__send" type="submit" aria-label="Enviar"><svg class="bot__ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg></button>' +
      '</form>' +
      '<p class="bot__foot">Demo · respuestas preparadas por el equipo de BATU</p>' +
    '</section>';
  document.body.appendChild(root);

  var fab = root.querySelector('.bot__fab');
  var panel = root.querySelector('.bot__panel');
  var log = root.querySelector('.bot__log');
  var chips = root.querySelector('.bot__chips');
  var form = root.querySelector('.bot__form');
  var input = root.querySelector('.bot__input');
  var teaser = root.querySelector('.bot__teaser');
  var started = false, busy = false, teased = false;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function scrollDown() { log.scrollTop = log.scrollHeight; }
  function addUser(text) {
    var m = document.createElement('div'); m.className = 'bot__msg bot__msg--me';
    var p = document.createElement('p'); p.textContent = text; m.appendChild(p);
    log.appendChild(m); scrollDown();
  }
  function addBot(r) {
    var m = document.createElement('div'); m.className = 'bot__msg bot__msg--bot';
    if (r.html) m.innerHTML = r.html; else { var p = document.createElement('p'); p.textContent = r.text; if (r.rtl) p.dir = 'rtl'; m.appendChild(p); }
    if (r.go) {
      var a = document.createElement('a'); a.className = 'bot__go'; a.href = r.go[0];
      a.innerHTML = '<span></span><svg class="bot__ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
      a.firstChild.textContent = r.go[1];
      a.addEventListener('click', function () { if (window.innerWidth < 640) close(); });
      m.appendChild(a);
    }
    log.appendChild(m); scrollDown();
    setChips(r.next || []);
  }
  function typing(ms, then) {
    var t = document.createElement('div'); t.className = 'bot__msg bot__msg--bot bot__typing';
    t.innerHTML = '<span></span><span></span><span></span>'; t.setAttribute('aria-label', 'Escribiendo');
    log.appendChild(t); scrollDown();
    setTimeout(function () { t.remove(); then(); }, ms);
  }
  function setChips(ids) {
    chips.innerHTML = '';
    ids.forEach(function (id) {
      if (!LABEL[id]) return;
      var b = document.createElement('button'); b.type = 'button'; b.textContent = LABEL[id];
      b.addEventListener('click', function () { ask(LABEL[id], find(id)); });
      chips.appendChild(b);
    });
  }
  function ask(text, item) {
    if (busy || !text.trim()) return;
    busy = true; setChips([]);
    addUser(text);
    var r = item ? { html: item.a, go: item.go, next: item.next } : answer(text);
    var len = (r.html || r.text || '').replace(/<[^>]+>/g, '').length;
    typing(Math.min(1600, 450 + len * 4), function () { addBot(r); busy = false; });
  }
  function greet() {
    started = true;
    typing(700, function () {
      addBot({ text: '¡Hola! Soy el asistente de BATU. 👋' });
      typing(900, function () {
        addBot({ html: '<p>Te ayudo con lo que quieras saber de la app: <strong>cuánto cuesta, en qué idiomas está, cómo funciona en un colegio</strong>… Elige una pregunta o escribe la tuya.</p>', next: START });
      });
    });
  }

  function open() {
    panel.hidden = false;
    requestAnimationFrame(function () { root.classList.add('is-open'); });
    fab.setAttribute('aria-expanded', 'true');
    teaser.classList.remove('is-on');
    root.classList.add('was-opened');
    if (!started) greet();
    setTimeout(function () { input.focus({ preventScroll: true }); }, reduce ? 0 : 250);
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
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { show(!e.isIntersecting); });
    }, { threshold: 0.15 }).observe(hero);
  } else show(true);
})();
