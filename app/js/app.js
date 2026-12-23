/* BATU, prototipo. Sin dependencias: cada pantalla es una función que devuelve HTML. */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const CLAVE = 'batu-app-v1';
const nuevo = () => ({
  listo: false, idioma: (IDIOMAS.find(i => (navigator.language || '').startsWith(i.id)) || IDIOMAS[0]).id,
  nombre: '', etapa: 'primaria', ciudad: 'ssd', guardados: [], visitados: [], leidos: [], chatsLeidos: [], pasos: [], chats: {},
  rol: 'familia', idiomaOtro: 'es', agenda: agendaInicial(), nuevosCal: ['reunion', 'albaola'], personas: [],
  tipos: [{ id: 'clase', c: 'rojo' }, { id: 'tramites', c: 'malva' }, { id: 'salud', c: 'lila' }, { id: 'familia', c: 'amarillo' }],
  texto: 0, leerSolo: false, avCole: true, avCultura: true, ubicacion: true,
});
let E = nuevo();
try { E = Object.assign(E, JSON.parse(localStorage.getItem(CLAVE) || '{}')); } catch {}
const salvar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(E)); } catch {} };

/* ---------- Idioma ---------- */
const li = () => Math.max(0, IDIOMAS.findIndex(i => i.id === E.idioma));
const tr = a => a[li()] || a[0];
const t = (k, v = {}) => Object.entries(v).reduce((s, [a, b]) => s.replace(`{${a}}`, b), tr(TEXTOS[k]));
const lugar = id => LUGARES.find(l => l.id === id);

/* ---------- Distancias ---------- */
let gps = null; // posición real, solo si está dentro del mapa de la ciudad
const origen = c => (gps && gps.ciudad === c ? gps.pos : CIUDADES[c].centro);
const redes = {}, arboles = {};
const prepararRed = async c => { await traer(`datos/ruta-${c}.js`); redes[c] ||= new RedAPie(REDES[c]); };
/* camino a pie desde donde está la persona; null si la red aún no se ha cargado */
function camino(l) {
  const r = redes[l.ciudad], o = origen(l.ciudad); if (!r) return null;
  if (arboles[l.ciudad]?.pos !== o) arboles[l.ciudad] = r.desde(o);
  return r.camino(arboles[l.ciudad], l.pos);
}
const minutos = l => {
  if (l.pie && gps?.ciudad !== l.ciudad) return l.pie;
  const r = camino(l); if (r) return r.min;
  const [a, b] = origen(l.ciudad), k = Math.cos(b * Math.PI / 180) * 111.32;
  return Math.max(1, Math.round(Math.hypot((l.pos[0] - a) * k, (l.pos[1] - b) * 111.1) * 1.3 / 4.6 * 60));
};
const aPie = l => t('minPie', { n: minutos(l) });
const coma = () => (IDIOMAS[li()].rtl ? '، ' : ', ');
const sitio = l => `<bdi>${CIUDADES[l.ciudad].nombre}</bdi>${coma()}${aPie(l)}`;

/* ---------- Voz ---------- */
let hablando = false;
function callar() { hablando = false; try { speechSynthesis.cancel(); } catch {} }
function hablar(txt, alFin) {
  callar();
  if (!('speechSynthesis' in window)) { avisar(t('sinVoz')); return false; }
  const cod = IDIOMAS[li()].voz, vs = speechSynthesis.getVoices(), v = vs.find(x => x.lang.replace('_', '-').startsWith(cod.slice(0, 2)));
  if (vs.length && !v) { avisar(t('sinVoz')); return false; }
  const u = new SpeechSynthesisUtterance(txt); u.lang = cod; if (v) u.voice = v; u.rate = .95;
  u.onend = u.onerror = () => { hablando = false; alFin?.(); };
  hablando = true; speechSynthesis.speak(u); return true;
}
try { speechSynthesis.getVoices(); } catch {}

/* ---------- Avisos breves y hoja inferior ---------- */
let tAviso, hAviso = 0;
function avisar(txt) {
  const a = $('#aviso'); a.textContent = txt; a.classList.add('ver'); hAviso = Date.now();
  clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('ver'), 3600);
}
let volverFoco;
function abrirHoja(html) {
  if (!$('#hoja').firstChild) volverFoco = document.activeElement;
  $('#hoja').innerHTML = `<div class="velo" data-acc="cerrarHoja"></div><section class="hoja" role="dialog" aria-modal="true" aria-labelledby="hojaT" tabindex="-1">${html}</section>`;
  $('#app').inert = true; $('.hoja').focus({ preventScroll: true });
}
function cerrarHoja() { $('#hoja').replaceChildren(); $('#app').inert = false; volverFoco?.isConnected && volverFoco.focus(); }

/* ---------- Piezas ---------- */
const fl = ico('flecha', 'espejo');
const btnAtras = `<button class="redondo" data-acc="atras" aria-label="{atras}">${ico('atras', 'espejo')}</button>`;
const cabecera = (tit, extra = '') => `<header class="cab">${btnAtras.replace('{atras}', t('atras'))}<h1>${tit}</h1>${extra}</header>`;
const nav = act => `<nav class="barra">${[['inicio', 'casa', 'inicio'], ['mapa', 'mapa', 'mapa'], ['calendario', 'calendario', 'calendario'], ['chats', 'chat', 'chat'], ['perfil', 'persona', 'perfil']].map(([r, i, k]) =>
  `<button data-ir="${r}" data-raiz ${act === r ? 'aria-current="page"' : ''}>${ico(i)}<span>${t(k)}</span>${(r === 'chats' && sinLeer()) || (r === 'calendario' && E.nuevosCal.length) ? `<b class="punto">${r === 'chats' ? sinLeer() : E.nuevosCal.length}</b>` : ''}</button>`).join('')}</nav>`;
const sinLeer = () => CHATS.filter(c => !E.chatsLeidos.includes(c.id) && c.id !== 'batu').length;
const avisosVis = () => AVISOS.filter(a => (a.tipo === 'cole' ? E.avCole : E.avCultura) && !(E.etapa === 'ninguno' && a.cat === 'educacion'));
const avisosNuevos = () => avisosVis().filter(a => !E.leidos.includes(a.id));
const nom = l => esc(tr(l.nombre));
const filaLugar = l => `<li><button class="fila" data-ir="lugar-${l.id}"><span class="mini">${miniatura(l)}</span><span class="cuerpo"><b><bdi>${nom(l)}</bdi></b><small>${sitio(l)}</small></span>${E.visitados.includes(l.id) ? `<span class="hecho" title="${t('yaVisitado')}">${ico('check')}</span>` : ico('sig', 'espejo')}</button></li>`;
const filaGuia = g => `<li><button class="fila" data-guia="${g.id}"><span class="mini ${g.cat}">${ico(g.cat)}</span><span class="cuerpo"><b>${tr(g.titulo)}</b><small>${t(g.cat)}</small></span>${ico('sig', 'espejo')}</button></li>`;
const inicial = () => esc((E.nombre.trim()[0] || 'B').toUpperCase());

/* ---------- 1 a 14. Pantallas ---------- */
let filtro = { q: '', cat: 'todo', cerca: false, nuevos: false }, pagina = 0, pestana = 'guardados', elegido = null, mapa = null, limpiar = null, borrador = {};

const PANTALLAS = {
  ...PANTALLAS_CAL,
  idioma: () => ({ cls: 'p-idioma', html: `
    ${E.listo ? `<header class="cab">${btnAtras.replace('{atras}', t('atras'))}</header>` : ''}
    <div class="rueda"><img class="logo" src="img/logo-batu-negro.svg" alt="BATU"><h1>${t('idiomaTitulo')}</h1><p class="suave">${t('idiomaNota')}</p>
    <div class="idiomas" role="radiogroup" aria-label="${t('idioma')}">${IDIOMAS.map(i => `<button role="radio" aria-checked="${i.id === E.idioma}" data-idioma="${i.id}" lang="${i.id}"><bdi>${i.nombre}</bdi>${i.id !== 'es' ? `<small lang="es" dir="ltr">${i.es}</small>` : ''}<i></i></button>`).join('')}</div></div>
    <footer class="pie"><button class="btn" data-acc="finIdioma">${t('continuar')}${fl}</button></footer>` }),

  presentacion: () => ({ cls: 'p-pres pres' + pagina, html: `
    <header class="cab"><span></span><button class="texto" data-acc="finPres">${t('saltar')}</button></header>
    <div class="escena" aria-hidden="true">${[
      () => { const o = E.idioma === 'eu' ? 0 : 1; return `<div class="burb de" lang="${o ? 'eu' : 'es'}" dir="ltr">${M.rReunion[o]}</div><div class="burb a">${tr(M.rReunion)}</div>`; },
      () => `<ol class="pasitos">${GUIAS[1].pasos.map((p, i) => `<li><b>0${i + 1}</b><span>${tr(p)}</span></li>`).join('')}</ol>`,
      () => `<svg class="recorte" viewBox="0 0 504.3 388.7"><defs><clipPath id="rc"><path d="${ARCO}" transform="rotate(180 252 194)"/><circle cx="252.6" cy="107" r="55"/></clipPath></defs><image href="img/peine.webp" x="-40" y="-250" width="590" height="885" clip-path="url(#rc)" preserveAspectRatio="xMidYMid slice"/></svg><img class="tambor" src="img/tambor-mayor.svg" alt="">`,
    ][pagina]()}</div>
    <div class="dicho"><h1>${t(`pres${pagina + 1}t`)}</h1><p>${t(`pres${pagina + 1}p`)}</p></div>
    <footer class="pie"><div class="puntos" aria-hidden="true">${[0, 1, 2].map(i => `<i class="${i === pagina ? 'on' : ''}"></i>`).join('')}</div><button class="btn" data-acc="sigPres">${pagina < 2 ? t('siguiente') : t('continuar')}${fl}</button></footer>` }),

  'perfil-nuevo': () => {
    const b = borrador = { papel: 'familia', nombre: E.nombre, etapa: E.etapa, ciudad: E.ciudad, ...borrador }, colab = b.papel === 'colab';
    const op = (campo, vs) => vs.map(([v, n]) => `<button type="button" role="radio" aria-checked="${b[campo] === v}" data-campo="${campo}" data-valor="${v}">${n}</button>`).join('');
    return { cls: 'p-form', html: `${cabecera(E.listo ? t('editarPerfil') : '')}
      <form class="rueda" id="form" novalidate>${E.listo ? '' : `<h1 class="gran">${t('perfilNuevoT')}</h1>`}<p class="suave">${t('perfilNuevoP')}</p>
      ${E.listo ? '' : `<h2 id="l0">${t('quienEres')}</h2><div class="opc dos" role="radiogroup" aria-labelledby="l0">${op('papel', [['familia', t('familia')], ['colab', t('colaborador')]])}</div>`}
      <label for="nombre">${t('tuNombre')}</label><input id="nombre" name="nombre" autocomplete="given-name" maxlength="24" value="${esc(b.nombre)}" aria-describedby="err"><p class="err" id="err" role="alert"></p>
      ${colab ? `<p class="suave">${t('colabQue')}</p>` : `<h2 id="l1">${t('dondeVives')}</h2><div class="opc dos" role="radiogroup" aria-labelledby="l1">${op('ciudad', Object.entries(CIUDADES).map(([k, c]) => [k, c.nombre]))}</div>
      <h2 id="l2">${t('hijos')}</h2><div class="opc" role="radiogroup" aria-labelledby="l2">${op('etapa', ['infantil', 'primaria', 'secundaria', 'ninguno'].map(k => [k, t(k)]))}</div>`}</form>
      <footer class="pie"><button class="btn" form="form">${E.listo ? t('guardarCambios') : t('crearPerfil') + fl}</button></footer>` };
  },

  inicio: () => {
    const n = avisosNuevos(), a = n[0], pc = E.etapa !== 'ninguno' && proximaCole();
    return { cls: 'p-inicio', html: `<div class="rueda">
      <header class="saludo"><div><h1><bdi>Kaixo${E.nombre ? `, ${esc(E.nombre)}` : ''}</bdi></h1><p>${t('queNecesitas')}</p></div>
        <button class="redondo" data-ir="avisos" aria-label="${t('avisos')} (${n.length})">${ico('campana')}${n.length ? `<b class="punto">${n.length}</b>` : ''}</button></header>
      <button class="caja-busca" data-buscar="todo">${ico('lupa')}<span>${t('buscaPh')}</span></button>
      ${pc ? `<button class="prox enInicio" data-acc="irCita" data-id="${pc.id}">${cuadro(pc)}<span class="cuerpo"><small>${t(pideRespuesta(pc) ? 'proxExc' : 'proxCole')}</small><b>${titulo(pc)}</b></span>${ico('sig', 'espejo')}</button>` : ''}
      ${a ? `<button class="destacado" data-aviso="${a.id}"><span class="de-quien"><img src="img/icono-app-180.png" alt=""><span><b>${a.cat === 'educacion' ? t('avisoNuevo') : t('avisos')}</b>${a.cat === 'educacion' && E.idioma !== 'eu' ? `<small>${t('traducido')}</small>` : ''}</span></span><strong>${tr(a.t)}</strong><span class="paso">${tr(a.p)}${fl}</span></button>` : ''}
      <div class="losas">
        <button class="cultura" data-buscar="cultura">${ico('cultura')}<b>${t('cultura')}</b><span>${t('culturaP')}</span></button>
        <button class="educacion" data-buscar="educacion">${ico('educacion')}<b>${t('educacion')}</b><span>${t('educacionP')}</span></button>
        <button class="tramites" data-buscar="tramites">${ico('tramites')}<b>${t('tramites')}</b><span>${t('tramitesP')}</span></button>
        <button class="chat" data-ir="chats" data-raiz>${ico('chat')}<b>${t('chat')}</b><span>${t('chatP')}</span>${sinLeer() ? `<b class="punto">${sinLeer()}</b>` : ''}</button>
      </div>
      <button class="guia" data-guia="tutoria"><img src="img/familia.webp" alt=""><b>${tr(GUIAS[0].titulo)}</b>${ico('sig', 'espejo')}</button>
      </div>${nav('inicio')}` };
  },

  mapa: () => ({ cls: 'p-mapa', html: `<h1 class="oculto">${t('mapa')}</h1><div class="lienzo" id="lienzo"></div>
      <div class="sobre"><div class="linea"><div class="opc dos ciud" role="radiogroup" aria-label="${t('dondeVives')}">${Object.entries(CIUDADES).map(([k, c]) => `<button role="radio" aria-checked="${E.ciudad === k}" data-ciudad="${k}">${c.nombre}</button>`).join('')}</div>
        <button class="redondo" data-ir="buscar" aria-label="${t('buscarLugar')}">${ico('lupa')}</button></div>
        <div class="chips">${['todo', 'cultura', 'educacion', 'tramites'].map(c => `<button aria-pressed="${filtro.cat === c}" data-cat="${c}">${t(c)}</button>`).join('')}</div></div>
      <p class="carga-mapa" id="cargaMapa" role="status">${t('cargandoMapa')}</p>
      <div class="abajo"><div class="mandos"><button class="redondo" id="brujula" data-acc="norte" hidden aria-label="${t('norte')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l4 9H8z" fill="#DA3246"/><path d="M12 21l4-9H8z" fill="#A69CA1"/></svg></button>
        <button class="redondo tres" id="tres" data-acc="tres" aria-pressed="false" aria-label="${t('ver3d')}">3D</button>
        <button class="redondo mira" data-acc="ubicar" aria-label="${t('miUbicacion')}">${ico('mira')}</button></div><ul class="ficha" id="ficha"></ul></div>
      <a class="credito" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap, Overture</a>
      ${nav('mapa')}`, listo: montarMapa }),

  buscar: () => ({ cls: 'p-buscar', html: `${cabecera(t('buscar'))}
      <div class="filtros"><label class="caja-busca">${ico('lupa')}<span class="oculto">${t('buscar')}</span><input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="${t('buscaPh')}" value="${esc(filtro.q)}"></label>
      <div class="chips">${['todo', 'cultura', 'educacion', 'tramites'].map(c => `<button aria-pressed="${filtro.cat === c}" data-cat="${c}">${t(c)}</button>`).join('')}</div>
      <div class="chips fina"><button aria-pressed="${filtro.cerca}" data-filtro="cerca">${ico('mapa')}${t('cerca')}</button><button aria-pressed="${filtro.nuevos}" data-filtro="nuevos">${ico('check')}${t('sinVisitar')}</button></div></div>
      <div class="rueda" id="res" aria-live="polite">${resultados()}</div>` }),

  lugar: id => {
    const l = lugar(id), g = E.guardados.includes(id);
    return { cls: 'p-lugar', html: `<div class="rueda"><div class="foto">${imagen(l, nom(l))}</div>
      <div class="cab flota">${btnAtras.replace('{atras}', t('atras'))}<button class="redondo" data-guardar="${id}" aria-pressed="${g}" aria-label="${t('guardar')}">${ico('marca')}</button></div>
      <article><h1><bdi>${nom(l)}</bdi></h1><p class="meta"><span class="tag ${l.cat}">${t(l.cat)}</span><span>${sitio(l)}</span></p>
      ${E.visitados.includes(id) ? `<p class="visto">${ico('check')}${t('yaVisitado')}</p>` : ''}
      <button class="oir" data-acc="oir" data-id="${id}"><i>${ico('play')}</i><span><b>${t('escuchar')}</b><small><bdi>${IDIOMAS[li()].nombre}</bdi></small></span></button>
      <p class="cuento">${tr(l.texto)}</p>
      ${l.ra ? `<div class="pista"><img src="${PERSONAJES[l.ciudad]}" alt=""><p>${t('camaraNota')}</p></div>` : ''}
      ${l.autor ? `<p class="autoria">${t(l.nota || 'foto')} <a href="${l.autor[1]}" target="_blank" rel="noopener"><bdi>${l.autor[0]}</bdi></a></p>` : ''}</article></div>
      <footer class="pie fila2">${l.ra ? `<button class="btn" data-ir="camara-${id}">${ico('camara')}${t('abrirCamara')}</button>` : `<button class="btn" data-ir="chat-${l.chat}">${ico('chat')}${t('escribirles')}</button>`}
      <button class="btn dos" data-ruta="${id}">${ico('ruta', 'espejo')}${t('comoLlegar')}</button></footer>`,
      listo: () => { if (E.leerSolo) oir(id); } };
  },

  camara: id => {
    const l = lugar(id);
    return { cls: 'p-camara', html: `<div class="fondo">${imagen(l)}<video id="video" playsinline muted autoplay></video></div>
      <div class="cab flota"><button class="redondo" data-acc="atras" aria-label="${t('cerrar')}">${ico('x')}</button><h1><bdi>${nom(l)}</bdi></h1></div>
      <div class="marco" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="actor" id="actor" hidden><div class="bocadillo" aria-live="polite"><p id="frase"></p><div class="linea"><button class="mudo" data-acc="vozRa" aria-label="${t('escuchar')}">${ico('voz')}</button><button class="btn mini2" data-acc="sigRa"></button></div></div><img src="${PERSONAJES[l.ciudad]}" alt="" draggable="false" id="muneco"><small class="tip">${t('arrastra')}</small></div>
      <footer class="pie" id="pieCam"><p id="notaCam">${t('apunta')}</p><button class="btn" data-acc="llamar">${t('llamar')}</button></footer>`,
      listo: () => montarCamara(l) };
  },

  guardados: () => {
    const ids = E[pestana], total = LUGARES.filter(l => l.ra).length;
    return { cls: 'p-guardados', html: `${cabecera(t('misLugares'))}<div class="rueda">
      <div class="progreso"><strong aria-hidden="true" dir="ltr">${E.visitados.length}<small>/${total}</small></strong><p>${t('progreso', { n: E.visitados.length, m: total })}</p><div class="tira" aria-hidden="true"><i style="width:${E.visitados.length / total * 100}%"></i></div></div>
      <div class="opc dos" role="tablist">${['guardados', 'visitados'].map(k => `<button role="tab" aria-selected="${pestana === k}" data-pest="${k}">${t(k)}</button>`).join('')}</div>
      ${ids.length ? `<ul class="lista">${ids.map(i => filaLugar(lugar(i))).join('')}</ul>` : `<div class="vacio"><p>${t(pestana === 'guardados' ? 'vacioGuardados' : 'vacioVisitados')}</p><button class="btn dos" data-ir="mapa" data-raiz>${t('verMapa')}</button></div>`}</div>` };
  },

  chats: () => ({ cls: 'p-chats', html: `<div class="rueda"><h1 class="gran">${t('mensajes')}</h1><ul class="lista">${CHATS.map(c => {
      const m = hilo(c.id).at(-1), nuevo = c.id !== 'batu' && !E.chatsLeidos.includes(c.id);
      return `<li><button class="fila" data-ir="chat-${c.id}"><span class="avatar ${c.color}">${avatar(c.id)}</span><span class="cuerpo"><b>${t(c.id)}</b><small class="corta">${m.txt ? esc(m.txt) : tr(M[m.k])}</small></span>${nuevo ? '<b class="punto">1</b>' : `<small>${m.h}</small>`}</button></li>`;
    }).join('')}</ul></div>${nav('chats')}` }),

  chat: id => {
    const c = CHATS.find(x => x.id === id), usados = hilo(id).map(m => m.k);
    return { cls: 'p-chat', html: `<header class="cab">${btnAtras.replace('{atras}', t('atras'))}<span class="avatar ${c.color}">${avatar(id)}</span><div><h1>${t(id)}</h1><small>${t(id === 'batu' ? 'respondeTu' : 'respondeEu')}</small></div></header>
      <div class="rueda hilo" id="hilo" role="log">${id === 'batu' ? '' : `<p class="nota">${t('chatBanner')}</p>`}${hilo(id).map((m, i) => burbuja(id, m, i)).join('')}${escribe === id ? `<div class="burb de puntitos" aria-label="${t('escribiendo')}"><i></i><i></i><i></i></div>` : ''}</div>
      <footer class="pie redactar"><div class="chips">${c.opciones.filter(o => !usados.includes(o[0])).map(o => `<button data-opcion="${o[0]}">${tr(M[o[0]])}</button>`).join('')}</div>
      <form id="enviar"><input id="msg" aria-label="${t('escribePh')}" placeholder="${t('escribePh')}" autocomplete="off" enterkeyhint="send" maxlength="400" dir="auto" value="${esc(borrador['c' + id] || '')}"><button class="redondo rojo" aria-label="${t('enviar')}">${ico('enviar')}</button></form></footer>`,
      listo: () => { if (!E.chatsLeidos.includes(id)) { E.chatsLeidos.push(id); salvar(); } $('#hilo').scrollTop = 1e6; } };
  },

  avisos: () => {
    const v = avisosVis();
    return { cls: 'p-avisos', html: `${cabecera(t('avisos'))}<div class="rueda">${v.length ? '' : `<div class="vacio"><p>${t('sinAvisos')}</p><button class="btn dos" data-ir="ajustes">${t('ajustes')}</button></div>`}
      ${['hoy', 'semana'].map(g => { const x = v.filter(a => a.grupo === g); return x.length ? `<h2>${t(g)}</h2><ul class="lista">${x.map(a => `<li><button class="fila ${E.leidos.includes(a.id) ? '' : 'nuevo'}" data-aviso="${a.id}"><span class="mini ${a.cat}">${ico(a.cat)}</span><span class="cuerpo"><b>${tr(a.t)}</b><small>${tr(a.p)}</small></span>${ico('sig', 'espejo')}</button></li>`).join('')}</ul>` : ''; }).join('')}
      ${avisosNuevos().length ? `<button class="texto" data-acc="leerTodo">${t('marcarLeido')}</button>` : ''}</div>` };
  },

  perfil: () => ({ cls: 'p-perfil', html: `<div class="rueda"><header class="tarjeta"><span class="cara">${inicial()}</span><h1><bdi>${esc(E.nombre || 'BATU')}</bdi></h1><p><bdi>${CIUDADES[E.ciudad].nombre}</bdi>${E.etapa !== 'ninguno' ? coma() + t(E.etapa) : ''}</p><button class="btn dos mini2" data-ir="perfil-nuevo">${t('editarPerfil')}</button></header>
      <ul class="lista menu">${[['guardados', 'marca', t('misLugares'), t('progreso', { n: E.visitados.length, m: LUGARES.filter(l => l.ra).length })], ['avisos', 'campana', t('avisos'), avisosNuevos().length || ''], ['idioma', 'globo', t('idioma'), `<bdi>${IDIOMAS[li()].nombre}</bdi>`], ['colab', 'educacion', t('vistaColab'), t('demo')], ['ajustes', 'ajustes', t('ajustes'), '']].map(([r, i, n, s]) => `<li><button class="fila" data-ir="${r}">${ico(i)}<span class="cuerpo"><b>${n}</b>${s ? `<small>${s}</small>` : ''}</span>${ico('sig', 'espejo')}</button></li>`).join('')}</ul></div>${nav('perfil')}` }),

  ajustes: () => {
    const sw = (k, i, n) => `<li><button class="fila" role="switch" aria-checked="${E[k]}" data-sw="${k}">${ico(i)}<span class="cuerpo"><b>${n}</b></span><span class="sw"></span></button></li>`;
    const ln = (at, i, n, s = '', c = '') => `<li><button class="fila ${c}" ${at}>${ico(i)}<span class="cuerpo"><b>${n}</b>${s ? `<small>${s}</small>` : ''}</span>${c ? '' : ico('sig', 'espejo')}</button></li>`;
    return { cls: 'p-ajustes', html: `${cabecera(t('ajustes'))}<div class="rueda">
      <h2>${t('ajTexto')}</h2><ul class="lista menu">${ln('data-ir="idioma"', 'globo', t('idioma'), `<bdi>${IDIOMAS[li()].nombre}</bdi>`)}
        <li class="fila alta">${ico('letra')}<span class="cuerpo"><b id="tt">${t('tamTexto')}</b><span class="opc tres" role="radiogroup" aria-labelledby="tt">${['normal', 'grande', 'muyGrande'].map((k, i) => `<button role="radio" aria-checked="${E.texto === i}" data-texto="${i}" aria-label="${t(k)}" style="font-size:${15 + i * 4}px">A</button>`).join('')}</span></span></li>
        ${sw('leerSolo', 'voz', t('leerSolo'))}</ul>
      <h2>${t('avisos')}</h2><ul class="lista menu">${sw('avCole', 'educacion', t('avCole'))}${sw('avCultura', 'cultura', t('avCultura'))}</ul>
      <h2>${t('privacidad')}</h2><ul class="lista menu">${sw('ubicacion', 'mira', t('usarUbicacion'))}${ln('data-acc="pedirBorrar"', 'papelera', t('borrarDatos'), '', 'peligro')}</ul>
      <h2>${t('sobre')}</h2><ul class="lista menu">${ln('data-acc="verPres"', 'play', t('verPres'))}<li><a class="fila" href="mailto:contactobatu@gmail.com">${ico('correo')}<span class="cuerpo"><b>${t('escribenos')}</b><small dir="ltr">contactobatu@gmail.com</small></span></a></li></ul>
      <p class="suave fin">${t('version')}</p>
      <section class="outro" aria-label="Hizkuntzak elkartu, bideak zabaldu"><canvas aria-hidden="true"></canvas><p class="outro__txt" lang="eu" dir="ltr"><span>Hizkuntzak</span> <span>elkartu,</span> <span>bideak</span> <span>zabaldu</span></p></section></div>`,
      listo: () => { limpiar = montarParticulas($('.outro')); } };
  },
};

/* ---------- Buscador ---------- */
const limpio = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function resultados() {
  const q = limpio(filtro.q.trim()), ok = (...x) => !q || x.some(a => limpio([].concat(a).join(' ')).includes(q));
  const cat = x => filtro.cat === 'todo' || x.cat === filtro.cat;
  const ls = LUGARES.filter(l => cat(l) && ok(l.nombre, tr(l.texto), CIUDADES[l.ciudad].nombre, tr(TEXTOS[l.cat])) && (!filtro.cerca || (l.ciudad === E.ciudad && minutos(l) <= 15)) && (!filtro.nuevos || !E.visitados.includes(l.id)))
    .sort((a, b) => (b.ciudad === E.ciudad) - (a.ciudad === E.ciudad) || minutos(a) - minutos(b));
  const gs = filtro.cerca || filtro.nuevos ? [] : GUIAS.filter(g => cat(g) && ok(tr(g.titulo), g.pasos.map(tr), tr(TEXTOS[g.cat])));
  if (!ls.length && !gs.length) return `<div class="vacio"><p>${t('sinResultados')}</p></div>`;
  return (gs.length ? `<h2>${t('guias')}</h2><ul class="lista">${gs.map(filaGuia).join('')}</ul>` : '') + (ls.length ? `<h2>${t('lugares')}</h2><ul class="lista">${ls.map(filaLugar).join('')}</ul>` : '');
}
function hojaGuia(id) {
  const g = GUIAS.find(x => x.id === id);
  abrirHoja(`<div class="linea"><h2 id="hojaT">${tr(g.titulo)}</h2><button class="redondo" data-acc="cerrarHoja" aria-label="${t('cerrar')}">${ico('x')}</button></div>
    <ol class="pasos">${g.pasos.map((p, i) => { const k = id + i, h = E.pasos.includes(k); return `<li><button role="checkbox" aria-checked="${h}" data-paso="${k}" data-g="${id}"><b>${h ? ico('check') : i + 1}</b><span>${tr(p)}</span></button></li>`; }).join('')}</ol>
    <button class="btn dos" data-acc="planGuia" data-id="${id}">${ico('calendario')}${t('ponerDia')}</button>
    <button class="btn" data-ir="${g.ir}">${ico('chat')}${t('escribirles')}</button>`);
}

/* ---------- Mapa ---------- */
async function montarMapa() {
  const c = E.ciudad, caja = $('#lienzo'), l = elegido && lugar(elegido);
  let vivo = true; limpiar = () => { vivo = false; mapa?.quitar(); mapa = null; destino = null; };
  const pide = rutaPend; rutaPend = false;
  try {
    await Promise.all([prepararMapa(c), prepararRed(c)]); if (!vivo) return;
    mapa = new MapaBatu(caja, c, {
      centro: c === 'ssd' ? [-1.9907, 43.3162] : [-2.6727, 42.8482], zoom: c === 'ssd' ? 12.7 : 15, alTocar: tocarSitio,
      alGirar: (g, tres) => { const b = $('#brujula'); b.hidden = Math.abs(g) < 1 && !tres; b.firstChild.style.rotate = `${-g}deg`; $('#tres').setAttribute('aria-pressed', tres); },
    });
  } catch (e) { console.warn(e); if (vivo) $('#cargaMapa').textContent = t('sinMapa'); return; }
  const m = mapa.m, visto = () => { if (vivo && m.isSourceLoaded('zonas') && m.isSourceLoaded('calles')) { m.off('render', visto); $('#cargaMapa')?.remove(); } };
  m.once('style.load', () => m.on('render', visto));
  pines(); if (l && l.ciudad === c) { elegir(l.id, true); if (pide) trazar(); }
}
/* ---------- Ruta a pie ---------- */
let sitioSel = null, destino = null, rutaPend = false, geoPedida = false;
const btnRuta = () => `<button class="redondo" data-acc="trazar" aria-label="${t('comoLlegar')}">${ico('ruta', 'espejo')}</button>`;
const fichaLugar = l => filaLugar(l).replace('<li>', '<li class="conruta">').replace('</li>', btnRuta() + '</li>');
function distancia(m) {
  if (m < 995) return t('metros', { n: Math.round(m / 10) * 10 });
  const n = (m / 1000).toFixed(1); return t('km', { n: IDIOMAS[li()].rtl ? n : n.replace('.', ',') });
}
function trazar() {
  const l = elegido ? lugar(elegido) : sitioSel; if (!mapa || !l) return;
  const d = { ciudad: E.ciudad, pos: l.pos, nombre: elegido ? nom(l) : esc(l.n) }, r = camino(d);
  if (!r) return avisar(t('sinRuta'));
  destino = d; mapa.marcar(elegido ? null : l.pos); mapa.trazar(r);
  $('#ficha').innerHTML = `<li class="ruta"><div class="ruta-t"><span class="cuerpo"><b>${t('minPie', { n: r.min })}<i>${distancia(r.m)}</i></b><small>${t(gps?.ciudad === E.ciudad ? 'desdeTi' : 'desdeCentro')}</small><small class="hasta">${t('hasta')} <bdi>${d.nombre}</bdi></small></span>
    <button class="redondo" data-acc="cerrarRuta" aria-label="${t('cerrarRuta')}">${ico('x')}</button></div>
    <a href="https://maps.apple.com/?daddr=${l.pos[1]},${l.pos[0]}&dirflg=w" target="_blank" rel="noopener">${t('abrirMapas')}</a></li>`;
  if (E.ubicacion && !gps && !geoPedida && navigator.geolocation) { geoPedida = true; ubicar(true); }
}
function quitarRuta() { if (destino) { destino = null; mapa?.trazar(null); } }
function cerrarRuta() { quitarRuta(); if (elegido) elegir(elegido); else tocarSitio(sitioSel); }
/* Un sitio cualquiera del mapa: nombre, tipo y minutos a pie */
function tocarSitio(s) {
  if (!s && destino) return; // con la ruta abierta, un toque en vacío no la cierra
  quitarRuta(); sitioSel = s; mapa.marcar(s && s.pos);
  elegido = null; document.querySelectorAll('.pin.on').forEach(p => p.classList.remove('on'));
  $('#ficha').innerHTML = s ? `<li class="fila sitio"><span class="sitio-i" style="--c:${SITIOS[s.t][0]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SITIOS[s.t][1]}"/></svg></span><span class="cuerpo"><b><bdi>${esc(s.n)}</bdi></b><small>${t('s_' + s.t)}${coma()}${aPie({ ciudad: E.ciudad, pos: s.pos })}</small></span>
    ${btnRuta()}</li>` : '';
}
function pines() {
  mapa.vaciar();
  const yo = document.createElement('span'); yo.className = 'yo'; mapa.poner(origen(E.ciudad), yo);
  for (const l of LUGARES.filter(x => x.ciudad === E.ciudad && (filtro.cat === 'todo' || x.cat === filtro.cat)).sort((a, b) => b.pos[1] - a.pos[1])) { // de norte a sur: el de delante tapa menos
    const b = document.createElement('button'); b.className = `pin ${l.cat}`; b.dataset.pin = l.id; b.dataset.orden = LUGARES.indexOf(l);
    b.setAttribute('aria-label', tr(l.nombre)); b.innerHTML = `<i>${miniatura(l)}</i><span><bdi>${nom(l)}</bdi></span>`;
    if (l.id === elegido) b.classList.add('on');
    mapa.poner(l.pos, b);
  }
  mapa.dibujar(); mapa.reservar();
}
function elegir(id, ya) {
  if (!mapa) return;
  quitarRuta(); mapa.marcar(null); elegido = id; const l = lugar(id);
  document.querySelectorAll('.pin').forEach(p => p.classList.toggle('on', p.dataset.pin === id));
  $('#ficha').innerHTML = fichaLugar(l);
  mapa.volar(l.pos, Math.max(mapa.zoom, ya ? 16 : 15.5), 120);
}
/* callado: al pedir una ruta, si no hay ubicación se sale del centro sin avisar */
function ubicar(callado) {
  callado = callado === true;
  if (!E.ubicacion) return avisar(t('ubicacionApagada'));
  if (!navigator.geolocation) return avisar(t('sinUbicacion'));
  navigator.geolocation.getCurrentPosition(p => {
    if (!mapa) return;
    const pos = [p.coords.longitude, p.coords.latitude];
    if (mapa.dentro(pos)) gps = { ciudad: E.ciudad, pos }; else { gps = null; if (callado) return; avisar(t('fueraZona')); }
    pines(); if (destino) return trazar();
    mapa.volar(origen(E.ciudad), 16); if (elegido) $('#ficha').innerHTML = fichaLugar(lugar(elegido));
  }, e => { if (callado) return; avisar(t(e.code === 1 ? 'sinUbicacion' : 'fueraZona')); mapa?.volar(origen(E.ciudad), 16); }, { enableHighAccuracy: true, timeout: 8000 });
}

/* ---------- Cámara con personaje ---------- */
let ra = null;
async function montarCamara(l) {
  const mio = ra = { l, n: -1, flujo: null, voz: false };
  limpiar = () => { mio.flujo?.getTracks().forEach(x => x.stop()); if (ra === mio) ra = null; callar(); };
  mover($('#actor'), $('#muneco'));
  try {
    const f = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    if (ra !== mio) return f.getTracks().forEach(x => x.stop());
    mio.flujo = f; const v = $('#video'); v.srcObject = f; v.classList.add('ver'); v.play().catch(() => {});
  } catch { if (ra === mio && ra.n < 0) $('#notaCam').textContent = t('sinCamara'); }
}
function frase() {
  const s = tr(ra.l.ra[ra.n]); $('#frase').textContent = s;
  $('#actor [data-acc=sigRa]').textContent = ra.n < ra.l.ra.length - 1 ? t('siguiente') : t('terminar');
  if (ra.voz) hablar(s);
}
function mover(caja, asa) {
  let a, x = 0, y = 0;
  asa.addEventListener('pointerdown', e => { $('.tip')?.remove(); a = [e.clientX - x, e.clientY - y]; asa.setPointerCapture(e.pointerId); });
  asa.addEventListener('pointermove', e => {
    if (!a) return; const m = $('#movil'), W = m.clientWidth, H = m.clientHeight;
    x = Math.max(-W * .3, Math.min(W * .3, e.clientX - a[0])); y = Math.max(-H * .22, Math.min(H * .06, e.clientY - a[1]));
    caja.style.translate = `${x}px ${y}px`;
  });
  for (const ev of ['pointerup', 'pointercancel']) asa.addEventListener(ev, () => { a = null; });
}

/* ---------- Chat simulado ---------- */
let escribe = null;
const avatar = id => (id === 'batu' ? simbolo() : ico(id === 'cole' ? 'educacion' : 'tramites'));
const hora = () => new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
const hilo = id => (E.chats[id] ||= CHATS.find(c => c.id === id).inicio.map(k => ({ k, h: '10:24' })));
/* a quien ya tenía el chat abierto le llega también el documento nuevo */
for (const c of CHATS) for (const [i, k] of c.inicio.entries()) if (E.chats[c.id] && !E.chats[c.id].some(m => m.k === k)) {
  E.chats[c.id].splice(i, 0, { k, h: '10:24' }); E.chatsLeidos = E.chatsLeidos.filter(x => x !== c.id);
}
const docIdioma = m => (m.ori && E.rol !== 'colab' ? 1 : li());
const docRuta = (k, i) => `docs/${DOCS[k].archivo}-${IDIOMAS[i].id}`;
function hojaDoc(id, i) {
  const m = hilo(id)[i], n = docIdioma(m), r = docRuta(m.k, n);
  abrirHoja(`<div class="linea"><h2 id="hojaT">${DOCS[m.k].nombre[n]}</h2><button class="redondo" data-acc="cerrarHoja" aria-label="${t('cerrar')}">${ico('x')}</button></div>
    <button class="papel" data-acc="ampliarDoc" aria-label="${t('tocaZoom')}"><img src="${r}.webp" width="1075" height="1520" alt=""></button>
    ${self === top ? `<a class="btn" href="${r}.pdf" target="_blank" rel="noopener">${t('abrirPdf')}</a>` : `<p class="suave">${t('tocaZoom')}</p>`}`);
  $('.hoja').classList.add('doc');
}
const adjunto = (id, m, i) => (DOCS[m.k] ? `<button class="adjunto" data-doc="${id}:${i}"><img src="${docRuta(m.k, docIdioma(m))}.webp" alt=""><span class="cuerpo"><b>${DOCS[m.k].nombre[docIdioma(m)]}</b><small>${t('pdf1')}</small></span></button>` : '');
function burbuja(id, m, i) {
  if (m.yo) return `<div class="burb a"><p dir="auto">${m.txt ? esc(m.txt) : tr(M[m.k])}</p>${sobreCita(m)}</div><small class="pieb a">${m.h}</small>`;
  const doble = id !== 'batu' && E.idioma !== 'eu' && !m.txt;
  return `<div class="burb de"><p ${m.ori && doble ? 'lang="eu" dir="ltr"' : 'dir="auto"'}>${m.txt ? esc(m.txt) : m.ori && doble ? M[m.k][1] : tr(M[m.k])}</p>${adjunto(id, m, i)}${citaMsg(m)}</div><small class="pieb">${m.h}${m.txt ? ` <span>${t('sinTraducir')}</span>` : ''}${doble ? ` <span>${t('traducido')}</span> <button data-ori="${i}">${t(m.ori ? 'verTraduccion' : 'verOriginal')}</button>` : ''}</small>`;
}
function mandar(id, m) {
  const c = CHATS.find(x => x.id === id), par = c.opciones.find(o => o[0] === m.k);
  if (m.k === 'qPuede' && !m.ev && cita('albaola')) { m.ev = 'albaola'; cita('albaola').resp = 'si'; }
  hilo(id).push({ yo: 1, h: hora(), ...m }); delete borrador['c' + id]; escribe = id; salvar(); pintar(true);
  setTimeout(() => {
    if (!E.chats[id]) return; // se borraron los datos mientras tanto
    hilo(id).push({ k: m.r || (par ? par[1] : id === 'batu' ? 'bHola' : 'gracias'), h: hora() });
    if (escribe === id) escribe = null;
    const r = ruta(); if (r[0] !== 'chat' || r[1] !== id) E.chatsLeidos = E.chatsLeidos.filter(x => x !== id);
    salvar();
    if (['chat', 'chats', 'inicio'].includes(r[0])) { const ab = document.activeElement?.id === 'msg'; pintar(true); if (ab) $('#msg')?.focus(); }
  }, 1500);
}

function oir(id) {
  const b = $('.oir'); if (!b) return;
  const pon = on => { if (!b.isConnected) return; b.querySelector('i').innerHTML = ico(on ? 'stop' : 'play'); b.querySelector('b').textContent = t(on ? 'parar' : 'escuchar'); };
  if (hablando) { callar(); pon(false); } else pon(hablar(`${tr(lugar(id).nombre)}. ${tr(lugar(id).texto)}`, () => pon(false)));
}

/* ---------- Navegación: cada pantalla tiene su #dirección ---------- */
const PRIMERAS = ['idioma', 'presentacion', 'perfil-nuevo'];
let prof = 0, dir = 'ad';
function ruta() {
  const h = location.hash.slice(1), [a, ...b] = h.split('-');
  if (['lugar', 'camara', 'chat'].includes(a)) { const id = b.join('-'); if (a === 'chat' ? CHATS.some(c => c.id === id) : lugar(id) && (a === 'lugar' || lugar(id).ra)) return [a, id]; }
  const r = PANTALLAS[h] && !['lugar', 'camara', 'chat'].includes(h) ? h : '';
  if (!E.listo && !PRIMERAS.includes(r)) return ['idioma'];
  return [r || (E.rol === 'colab' ? 'colab' : 'inicio')];
}
function ir(r, { raiz = false, cambia = false } = {}) {
  cerrarHoja(); dir = raiz ? 'raiz' : 'ad';
  if (location.hash.slice(1) === r) return pintar();
  if (cambia) { location.replace('#' + r); } else { prof++; location.hash = r; }
}
const PADRE = { 'perfil-nuevo': () => (E.listo ? 'perfil' : 'presentacion'), presentacion: () => 'idioma', idioma: () => (E.rol === 'colab' ? 'colab' : 'ajustes'), colab: () => 'perfil', 'colab-chat': () => 'colab', camara: id => 'lugar-' + id, chat: () => 'chats', lugar: () => 'mapa', ajustes: () => 'perfil', guardados: () => 'perfil' };
function atras() {
  dir = 'at';
  if (prof > 0) { prof--; history.back(); } else { const [r, id] = ruta(); location.replace('#' + (PADRE[r]?.(id) || 'inicio')); }
}
function pintar(quieto) {
  const [r, id] = ruta(), rol = r.startsWith('colab') ? 'colab' : r === 'idioma' ? E.rol : 'familia';
  if (rol !== E.rol) cambiarRol(rol); // cada pantalla es de la familia o del colaborador
  const app = $('#app'), L = IDIOMAS[li()], sc = quieto && $('.rueda', app)?.scrollTop;
  limpiar?.(); limpiar = null; if (!quieto) callar();
  document.documentElement.lang = L.id; document.documentElement.dir = L.rtl ? 'rtl' : 'ltr';
  document.documentElement.dataset.texto = E.texto;
  const p = PANTALLAS[r](id);
  app.className = `${p.cls} ${quieto ? '' : 'entra-' + dir}`; app.innerHTML = p.html;
  if (quieto && sc) { const x = $('.rueda', app); if (x) x.scrollTop = sc; }
  p.listo?.();
  const au = $('.aura'), sitioAu = { idioma: 'idioma', presentacion: 'pres' + pagina, 'perfil-nuevo': 'form', inicio: 'inicio' }[r];
  $('#movil').dataset.p = sitioAu || '';
  au.classList.toggle('off', !sitioAu || sitioAu === 'pres1' || sitioAu === 'pres2'); window.despertarTinta?.();
  if (!quieto) { app.style.animation = 'none'; void app.offsetWidth; app.style.animation = ''; }
  $('#indice').innerHTML = INDICE.map(([h, n]) => `<li><button data-salto="${h}" ${(id && h.split('-')[0] === r) || h === r ? 'aria-current="page"' : ''}>${n}</button></li>`).join('');
  dir = 'ad';
}
const INDICE = [['idioma', 'Idioma'], ['presentacion', 'Presentación'], ['perfil-nuevo', 'Crear perfil'], ['inicio', 'Inicio'], ['mapa', 'Mapa'], ['buscar', 'Buscador y filtros'], ['lugar-peine', 'Ficha del lugar'], ['camara-peine', 'Cámara con personaje'], ['guardados', 'Mis lugares'], ['chats', 'Mensajes'], ['chat-cole', 'Chat con el centro'], ['avisos', 'Avisos'], ['perfil', 'Perfil'], ['ajustes', 'Ajustes'], ['calendario', 'Calendario'], ['colab', 'Colaborador'], ['colab-chat', 'Chat del colaborador']];

/* ---------- Acciones ---------- */
const ACC = {
  ...ACC_CAL,
  atras, cerrarHoja,
  ampliarDoc: b => b.classList.toggle('grande'),
  finIdioma: () => (E.listo ? atras() : (pagina = 0, ir('presentacion'))),
  sigPres: () => { if (pagina < 2) { pagina++; pintar(); } else ACC.finPres(); },
  finPres: () => { pagina = 0; if (E.listo) atras(); else ir('perfil-nuevo'); },
  verPres: () => { pagina = 0; ir('presentacion'); },
  ubicar, trazar, cerrarRuta, tres: () => mapa?.inclinar(), norte: () => mapa?.norte(), oir: b => oir(b.dataset.id),
  llamar: () => { ra.n = 0; $('#pieCam').hidden = true; $('.marco').hidden = true; $('#actor').hidden = false; frase(); },
  sigRa: () => {
    if (ra.n < ra.l.ra.length - 1) { ra.n++; $('.tip')?.remove(); return frase(); }
    if (!E.visitados.includes(ra.l.id)) { E.visitados.unshift(ra.l.id); salvar(); }
    avisar(t('visitadoOk')); atras();
  },
  vozRa: () => { ra.voz = !ra.voz; $('.mudo').setAttribute('aria-pressed', ra.voz); if (ra.voz) { if (!hablar(tr(ra.l.ra[ra.n]))) { ra.voz = false; $('.mudo').setAttribute('aria-pressed', false); } } else callar(); },
  leerTodo: () => { E.leidos = AVISOS.map(a => a.id); salvar(); pintar(true); },
  pedirBorrar: () => abrirHoja(`<h2 id="hojaT">${t('borrarT')}</h2><p>${t('borrarP')}</p><button class="btn" data-acc="borrar">${t('borrarDatos')}</button><button class="btn dos" data-acc="cerrarHoja">${t('cancelar')}</button>`),
  borrar: () => { const i = E.idioma; E = nuevo(); E.idioma = i; borrador = {}; gps = null; elegido = null; escribe = null; salvar(); prof = 0; ir('idioma', { cambia: true }); },
};
document.addEventListener('click', e => {
  const b = e.target.closest('button, [data-acc]'); if (!b) return;
  const d = b.dataset;
  if (d.acc) ACC[d.acc](b);
  else if (d.salto) { if (!E.listo && !PRIMERAS.includes(d.salto)) { E.listo = true; E.nombre ||= 'Amina'; salvar(); } if (d.salto === 'presentacion') pagina = 0; ir(d.salto, { raiz: true }); }
  else if (d.ir) ir(d.ir, { raiz: 'raiz' in d });
  else if (d.idioma) { E.idioma = d.idioma; salvar(); pintar(true); $(`[data-idioma=${d.idioma}]`).focus({ preventScroll: true }); }
  else if (d.campo) { borrador[d.campo] = d.valor; pintar(true); $(`[data-valor=${d.valor}]`).focus({ preventScroll: true }); }
  else if (d.buscar) { filtro = { q: '', cat: d.buscar, cerca: false, nuevos: false }; ir('buscar'); }
  else if (d.guia) hojaGuia(d.guia);
  else if (d.paso) { E.pasos = E.pasos.includes(d.paso) ? E.pasos.filter(x => x !== d.paso) : [...E.pasos, d.paso]; salvar(); hojaGuia(d.g); $(`[data-paso=${d.paso}]`).focus(); }
  else if (d.aviso) { const a = AVISOS.find(x => x.id === d.aviso); if (!E.leidos.includes(a.id)) E.leidos.push(a.id); salvar(); if (a.guia) { pintar(true); hojaGuia(a.guia); } else ir(a.ir); }
  else if (d.ruta) { const l = lugar(d.ruta); elegido = l.id; rutaPend = true; filtro.cat = 'todo'; if (E.ciudad !== l.ciudad) { E.ciudad = l.ciudad; salvar(); } ir('mapa'); }
  else if (d.pin) elegir(d.pin);
  else if (d.ciudad) { E.ciudad = d.ciudad; elegido = null; salvar(); pintar(true); }
  else if (d.cat) { filtro.cat = d.cat; if (mapa) { if (elegido && d.cat !== 'todo' && lugar(elegido).cat !== d.cat) { quitarRuta(); elegido = null; $('#ficha').innerHTML = ''; } pines(); } else $('#res').innerHTML = resultados(); document.querySelectorAll('[data-cat]').forEach(x => x.setAttribute('aria-pressed', x.dataset.cat === d.cat)); }
  else if (d.filtro) { filtro[d.filtro] = !filtro[d.filtro]; b.setAttribute('aria-pressed', filtro[d.filtro]); $('#res').innerHTML = resultados(); }
  else if (d.guardar) { const on = !E.guardados.includes(d.guardar); E.guardados = on ? [d.guardar, ...E.guardados] : E.guardados.filter(x => x !== d.guardar); b.setAttribute('aria-pressed', on); salvar(); avisar(t(on ? 'guardado' : 'quitado')); }
  else if (d.pest) { pestana = d.pest; pintar(true); }
  else if (d.opcion) mandar(ruta()[1], { k: d.opcion });
  else if (d.doc) { const [c, i] = d.doc.split(':'); hojaDoc(c, +i); }
  else if (d.ori) { const id = ruta()[1], m = hilo(id)[d.ori]; m.ori = !m.ori; salvar(); const y = $('#hilo').scrollTop; pintar(true); $('#hilo').scrollTop = y; }
  else if (d.texto) { E.texto = +d.texto; salvar(); pintar(true); }
  else if (d.sw) { E[d.sw] = !E[d.sw]; if (d.sw === 'ubicacion' && !E.ubicacion) gps = null; salvar(); b.setAttribute('aria-checked', E[d.sw]); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'q') { filtro.q = e.target.value; $('#res').innerHTML = resultados(); }
  if (e.target.id === 'nombre') { borrador.nombre = e.target.value; $('#err').textContent = ''; }
  if (e.target.id === 'msg') borrador['c' + ruta()[1]] = e.target.value;
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'form') {
    const n = borrador.nombre.trim(); if (!n) { $('#err').textContent = t('faltaNombre'); return $('#nombre').focus(); }
    if (borrador.papel === 'colab') { // la familia de la demo es Amina, que usa árabe
      Object.assign(E, { nombreCole: n, nombre: 'Amina', listo: true, rol: 'colab', idiomaOtro: E.idioma === 'ar' ? 'es' : 'ar' }); borrador = {}; salvar(); prof = 0; return ir('colab', { cambia: true });
    }
    const era = E.listo; Object.assign(E, { nombre: n, etapa: borrador.etapa, ciudad: borrador.ciudad, listo: true }); borrador = {}; elegido = null; salvar();
    if (era) { avisar(t('perfilGuardado')); atras(); } else { prof = 0; ir('inicio', { cambia: true }); }
  }
  FORMS_CAL[e.target.id]?.(e.target);
  if (e.target.id === 'enviar') { const v = $('#msg').value.trim(); if (v) { mandar(ruta()[1], { txt: v }); $('#msg').focus(); } }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#hoja').firstChild) cerrarHoja();
  const g = e.target.closest?.('[role=radiogroup]');
  if (g && /^Arrow/.test(e.key)) { e.preventDefault(); const x = [...g.querySelectorAll('[role=radio]')], i = x.indexOf(e.target), n = x[(i + (/Down|Right/.test(e.key) ? 1 : -1) + x.length) % x.length]; n.focus(); n.click(); }
});
addEventListener('hashchange', () => { if (ruta()[0] !== 'perfil-nuevo') delete borrador.nombre, delete borrador.etapa, delete borrador.ciudad, delete borrador.papel; if ($('#hoja').firstChild) cerrarHoja(); if (Date.now() - hAviso > 500) $('#aviso').classList.remove('ver'); pintar(); });
const encajar = () => $('#movil').style.setProperty('--z', Math.min(1, (innerHeight - 56) / 852));
addEventListener('resize', encajar); encajar();
pintar();
/* si hay una versión nueva, la app se recarga sola cuando no se está escribiendo ni hay una hoja abierta */
if ('serviceWorker' in navigator && location.protocol === 'https:' && self === top) {
  const sw = navigator.serviceWorker, habia = !!sw.controller; let nueva = false;
  const renovar = () => { if (nueva && !$('#hoja').firstChild && ruta()[0] !== 'camara' && !document.activeElement?.matches('input')) { nueva = false; location.reload(); } };
  sw.addEventListener('controllerchange', () => { if (habia) { nueva = true; renovar(); } });
  sw.register('sw.js', { updateViaCache: 'none' }).then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {});
  addEventListener('hashchange', renovar); document.addEventListener('click', () => setTimeout(renovar, 400));
}
/* deja el mapa preparado cuando el móvil está libre, para que se abra al momento */
addEventListener('load', () => setTimeout(() => Promise.all([prepararMapa(E.ciudad), prepararRed(E.ciudad)]).catch(() => {}), 2500));
