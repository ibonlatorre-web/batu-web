/* Calendario de las familias y vista de colaborador (el colegio).
   No hay servidor: las dos vistas comparten los datos guardados en este móvil. */

/* ---------- Fechas ---------- */
const LOCALES = { es: 'es-ES', eu: 'eu-ES', ar: 'ar-MA-u-nu-latn', ro: 'ro-RO', ur: 'ur-PK-u-nu-latn', fr: 'fr-FR' };
const aIso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const deIso = f => { const [a, m, d] = f.split('-').map(Number); return new Date(a, m - 1, d); };
const hoy = () => aIso(new Date());
/* muchos navegadores no traen las fechas en euskera */
const EU_MES = ['urtarrila', 'otsaila', 'martxoa', 'apirila', 'maiatza', 'ekaina', 'uztaila', 'abuztua', 'iraila', 'urria', 'azaroa', 'abendua'], EU_DIA = ['igandea', 'astelehena', 'asteartea', 'asteazkena', 'osteguna', 'ostirala', 'larunbata'];
const euskaraz = (d, op) => {
  const m = EU_MES[d.getMonth()], w = EU_DIA[d.getDay()];
  if (op.year) return `${d.getFullYear()}ko ${m}`;
  if (op.day) return `${m}k ${d.getDate()}, ${w}`;
  return op.month ? m.slice(0, 3) : ['Ig', 'Al', 'Ar', 'Az', 'Og', 'Or', 'Lr'][d.getDay()];
};
const fechaTxt = (f, op = { weekday: 'long', day: 'numeric', month: 'long' }) => { const s = E.idioma === 'eu' ? euskaraz(deIso(f), op) : new Intl.DateTimeFormat(LOCALES[E.idioma] || 'es-ES', op).format(deIso(f)); return s[0].toUpperCase() + s.slice(1); };
const horaTxt = h => (h ? h.replace(/^0/, '') : '');
const cuando = e => `${fechaTxt(e.f)}${e.h ? coma() + horaTxt(e.h) : ''}`;

/* ---------- Agenda: { id, de: 'cole' | 'yo', ev?, tit?, nota?, f, h, lugar?, resp? } ---------- */
const deCatalogo = k => ({ id: k, de: 'cole', ev: k, f: EVENTOS[k].f || proximoJueves(), h: EVENTOS[k].h });
function proximoJueves() { const d = new Date(); d.setDate(d.getDate() + ((4 - d.getDay() + 7) % 7 || 7)); while (/-12-(2|3)|-01-0[1-7]/.test(aIso(d))) d.setDate(d.getDate() + 7); return aIso(d); } // salta las vacaciones de Navidad
const agendaInicial = () => [deCatalogo('reunion'), deCatalogo('albaola')];
const cita = id => E.agenda.find(e => e.id === id);
const citaDe = m => cita(m.ev || Object.keys(EVENTOS).find(k => EVENTOS[k].msg === m.k));
const titulo = e => (e.ev ? tr(EVENTOS[e.ev].t) : e.tit ? `<bdi>${esc(e.tit)}</bdi>` : nom(lugar(e.lugar)));
const orden = (a, b) => (a.f + a.h).localeCompare(b.f + b.h);
const delDia = f => E.agenda.filter(e => e.f === f).sort(orden);

const clase = de => (de === 'yo' ? 'mio' : 'cole');
let mes = null, dia = null; // mes visible (primer día) y día elegido
const verDia = f => { dia = f; mes = f.slice(0, 7) + '-01'; };
const filaCita = (e, extra) => `<li><button class="fila cita ${clase(e.de)}" data-acc="verCita" data-id="${e.id}"><span class="dia-c"><b>${deIso(e.f).getDate()}</b><small>${fechaTxt(e.f, { month: 'short' })}</small></span>
  <span class="cuerpo"><b>${titulo(e)}</b><small>${extra || `${e.h ? horaTxt(e.h) + coma() : ''}${t(e.de === 'cole' ? 'cole' : 'planTuyo')}`}</small></span>${ico('sig', 'espejo')}</button></li>`;

function rejilla() {
  const m = deIso(mes), ini = new Date(m); ini.setDate(1 - (m.getDay() + 6) % 7);
  const dias = [...Array(42)].map((_, i) => { const d = new Date(ini); d.setDate(ini.getDate() + i); return d; });
  const n = dias[35].getMonth() === m.getMonth() ? 42 : dias[28].getMonth() === m.getMonth() ? 35 : 28;
  return `<div class="semana" aria-hidden="true">${dias.slice(0, 7).map(d => `<span>${fechaTxt(aIso(d), { weekday: ['ar', 'ur'].includes(E.idioma) ? 'short' : 'narrow' })}</span>`).join('')}</div>
    <div class="dias">${dias.slice(0, n).map(d => {
      const f = aIso(d), c = delDia(f);
      return `<button data-acc="elegirDia" data-f="${f}" class="${d.getMonth() === m.getMonth() ? '' : 'otro'} ${f === hoy() ? 'hoy' : ''}" aria-pressed="${f === dia}" aria-label="${fechaTxt(f)}${c.length ? coma() + c.map(e => (e.ev ? tr(EVENTOS[e.ev].t) : esc(e.tit || ''))).join(coma()) : ''}">${d.getDate()}<i>${[...new Set(c.map(e => e.de))].map(x => `<u class="${clase(x)}"></u>`).join('')}</i></button>`;
    }).join('')}</div>`;
}

const PANTALLAS_CAL = {
  calendario: () => {
    if (!dia) verDia(hoy());
    if (E.nuevosCal.length) { E.nuevosCal = []; salvar(); }
    const del = delDia(dia), sig = E.agenda.filter(e => e.f >= hoy() && e.f !== dia).sort(orden).slice(0, 5);
    return { cls: 'p-cal', html: `<div class="rueda"><header class="linea"><h1 class="gran">${t('calendario')}</h1><button class="redondo rojo" data-acc="nuevoPlan" aria-label="${t('anadirPlan')}">${ico('mas')}</button></header>
      <div class="mes"><button class="redondo" data-acc="mesAntes" aria-label="${t('mesAntes')}">${ico('atras', 'espejo')}</button><h2 aria-live="polite">${fechaTxt(mes, { month: 'long', year: 'numeric' })}</h2><button class="redondo" data-acc="mesDespues" aria-label="${t('mesDespues')}">${ico('sig', 'espejo')}</button></div>
      ${rejilla()}<p class="leyenda"><span><u class="cole"></u>${t('cole')}</span><span><u class="mio"></u>${t('tusPlanes')}</span></p>
      <h2>${fechaTxt(dia)}</h2>${del.length ? `<ul class="lista">${del.map(e => filaCita(e)).join('')}</ul>` : `<p class="suave">${t('diaLibre')}</p>`}
      <button class="btn dos" data-acc="nuevoPlan">${ico('mas')}${t('anadirPlan')}</button>
      ${sig.length ? `<h2>${t('proximos')}</h2><ul class="lista">${sig.map(e => filaCita(e)).join('')}</ul>` : ''}</div>${nav('calendario')}` };
  },

  colab: () => {
    const m = hilo('cole').at(-1), env = E.agenda.filter(e => e.de === 'cole' && e.f >= hoy()).sort(orden);
    return { cls: 'p-colab', html: `<div class="rueda"><header class="linea"><div><h1 class="gran">${E.nombreCole ? `<bdi>${esc(E.nombreCole)}</bdi>` : t('colaborador')}</h1><p class="suave">${E.nombreCole ? t('colaborador') + coma() : ''}${t('cole')}${coma()}${tr(CURSO)}</p></div><button class="redondo" data-ir="idioma" aria-label="${t('idioma')}">${ico('globo')}</button></header>
      <p class="demo">${t('demoColab')}</p>
      <button class="btn" data-acc="enviarInfo">${ico('enviar')}${t('enviarInfo')}</button>
      <h2>${t('familias')}</h2><ul class="lista"><li><button class="fila" data-ir="colab-chat"><span class="avatar lila">${inicial()}</span><span class="cuerpo"><b><bdi>${esc(E.nombre || 'Amina')}</bdi></b><small class="corta">${m.txt ? esc(m.txt) : tr(M[m.k])}</small></span><small>${m.h}</small></button></li></ul>
      <h2>${t('enCalendario')}</h2>${env.length ? `<ul class="lista">${env.map(e => filaCita(e, estado(e))).join('')}</ul>` : `<p class="suave">${t('nadaEnviado')}</p>`}</div>
      <footer class="pie"><button class="btn dos" data-ir="calendario" data-raiz>${ico('persona')}${t('verFamilia')}</button></footer>` };
  },

  'colab-chat': () => ({ cls: 'p-chat', html: `<header class="cab">${btnAtras.replace('{atras}', t('atras'))}<span class="avatar lila">${inicial()}</span><div><h1><bdi>${esc(E.nombre || 'Amina')}</bdi></h1><small>${t('escribeEn')} <bdi>${idiomaFamilia().nombre}</bdi></small></div></header>
    <div class="rueda hilo" id="hilo" role="log"><p class="nota">${t('colabBanner')}</p>${hilo('cole').map(burbujaColab).join('')}</div>
    <footer class="pie redactar"><button class="btn dos" data-ir="chat-cole">${ico('persona')}${t('verFamilia')}</button>
      <form id="enviarCole"><button type="button" class="redondo" data-acc="enviarInfo" aria-label="${t('enviarInfo')}">${ico('mas')}</button><input id="msgCole" aria-label="${t('escribePh')}" placeholder="${t('escribePh')}" autocomplete="off" enterkeyhint="send" maxlength="400" dir="auto"><button class="redondo rojo" aria-label="${t('enviar')}">${ico('enviar')}</button></form></footer>`,
    listo: () => { $('#hilo').scrollTop = 1e6; } }),
};

/* ---------- Familia y colaborador ---------- */
const idiomaFamilia = () => IDIOMAS.find(i => i.id === E.idiomaOtro) || IDIOMAS[0];
/* cada papel recuerda su idioma */
function cambiarRol(r) { [E.idioma, E.idiomaOtro] = [E.idiomaOtro, E.idioma]; E.rol = r; salvar(); }
const estado = e => { const n = `<bdi>${esc(E.nombre || 'Amina')}</bdi>: `; return `${horaTxt(e.h)}${e.h ? coma() : ''}${!pideRespuesta(e) ? t('enviado') : n + t(e.resp ? 'resp_' + e.resp : 'resp_nada')}`; };
const pideRespuesta = e => !!(e.ev && EVENTOS[e.ev].permiso);

/* tarjeta de la cita dentro de un mensaje */
const citaMsg = m => { const e = citaDe(m); return e && !m.yo ? `<button class="adjunto en-cal" data-acc="${E.rol === 'colab' ? 'verCita' : 'irCita'}" data-id="${e.id}"><span class="dia-c"><b>${deIso(e.f).getDate()}</b><small>${fechaTxt(e.f, { month: 'short' })}</small></span><span class="cuerpo"><b>${t(E.rol === 'colab' ? 'enSuCal' : 'enTuCal')}</b><small>${cuando(e)}</small></span></button>` : ''; };
function burbujaColab(m, i) {
  const f = IDIOMAS.indexOf(idiomaFamilia()), otro = m.yo && !m.txt && f !== li();
  if (!m.yo) return `<div class="burb a"><p dir="auto">${m.txt ? esc(m.txt) : tr(M[m.k])}</p>${adjunto('cole', m, i)}${citaMsg(m)}</div><small class="pieb a">${m.h}</small>`;
  return `<div class="burb de"><p ${m.oriC && otro ? `lang="${idiomaFamilia().id}"` : ''} dir="auto">${m.txt ? esc(m.txt) : M[m.k][m.oriC && otro ? f : li()]}</p>${sobreCita(m)}</div>
    <small class="pieb">${m.h}${otro ? ` <span>${t('traducidoDe')} <bdi>${idiomaFamilia().nombre}</bdi></span> <button data-acc="oriColab" data-i="${i}">${t(m.oriC ? 'verTraduccion' : 'verOriginal')}</button>` : ''}</small>`;
}
/* en una respuesta de la familia: de qué excursión habla */
const sobreCita = m => { const e = m.ev && cita(m.ev); return e ? `<small class="sobre-cita">${titulo(e)}</small>` : ''; };

/* ---------- Hojas ---------- */
const tituloHoja = x => `<div class="linea"><h2 id="hojaT">${x}</h2><button class="redondo" data-acc="cerrarHoja" aria-label="${t('cerrar')}">${ico('x')}</button></div>`;
function hojaCita(id) {
  const e = cita(id), c = e.ev && EVENTOS[e.ev], colab = E.rol === 'colab', l = e.lugar || c?.lugar;
  const i = hilo('cole').findIndex(m => c?.doc && m.k === c.msg);
  abrirHoja(`${tituloHoja(titulo(e))}<p class="cuando">${cuando(e)}</p>
    ${c ? `<p>${tr(c.p)}</p>` : e.nota ? `<p dir="auto">${esc(e.nota)}</p>` : ''}
    ${colab ? `<p class="suave">${estado(e)}</p>` : pideRespuesta(e) ? `<h3 id="pq">${t('puedeIr')}</h3><div class="opc dos" role="radiogroup" aria-labelledby="pq">${['si', 'no'].map(r => `<button role="radio" aria-checked="${e.resp === r}" data-acc="responder" data-id="${id}" data-r="${r}">${t(r === 'si' ? 'si' : 'ninguno')}</button>`).join('')}</div>` : ''}
    ${i >= 0 ? `<button class="btn dos" data-doc="cole:${i}">${ico('tramites')}${t('verHoja')}</button>` : ''}
    ${l && !colab ? `<button class="btn dos" data-ir="lugar-${l}">${ico('mapa')}${t('verLugar')}</button>` : ''}
    ${colab ? `<button class="texto peligro" data-acc="borrarCita" data-id="${id}">${t('quitarCal')}</button>`
    : e.de === 'cole' ? `<button class="btn dos" data-ir="chat-cole">${ico('chat')}${t('escribirles')}</button>`
    : `<button class="btn dos" data-acc="editarPlan" data-id="${id}">${t('cambiarPlan')}</button><button class="texto peligro" data-acc="borrarCita" data-id="${id}">${t('borrarPlan')}</button>`}`);
}
const campoFecha = (f, h, fijo) => `<div class="dos-campos"><label>${t('dia')}<input type="date" name="f" value="${f}" required ${fijo ? 'readonly tabindex="-1"' : ''}></label><label>${t('hora')}<input type="time" name="h" value="${h}" ${fijo ? 'readonly tabindex="-1"' : ''}></label></div>`;
function hojaPlan(id) {
  const e = id ? cita(id) : { f: dia && dia >= hoy() ? dia : hoy(), h: '17:00' };
  abrirHoja(`${tituloHoja(t(id ? 'cambiarPlan' : 'anadirPlan'))}<form id="plan" class="hform" novalidate><input type="hidden" name="cual" value="${id || ''}"><input type="hidden" name="lugar" value="${e.lugar || ''}">
    <label>${t('quePlan')}<input name="tit" maxlength="60" dir="auto" autocomplete="off" value="${esc(e.tit || '')}" aria-describedby="errPlan"></label><p class="err" id="errPlan" role="alert"></p>
    <p class="mini-t">${t('oElige')}</p><div class="chips fotos">${LUGARES.filter(l => l.ra && l.ciudad === E.ciudad).map(l => `<button type="button" aria-pressed="${e.lugar === l.id}" data-acc="planLugar" data-id="${l.id}">${miniatura(l)}<span>${nom(l)}</span></button>`).join('')}</div>
    ${campoFecha(e.f, e.h)}<button class="btn">${t('guardarPlan')}</button><p class="suave">${t('soloTu')}</p></form>`);
}
/* el colegio elige qué enviar: algo preparado (ya traducido) o un texto suyo */
function hojaEnviar() {
  const ks = Object.keys(EVENTOS).filter(k => !cita(k));
  abrirHoja(`${tituloHoja(t('enviarInfo'))}<p class="suave">${t('eligeEnvio')}</p><ul class="lista">${ks.map(k => `<li><button class="fila" data-acc="prepararEnvio" data-k="${k}"><span class="mini ${EVENTOS[k].doc ? 'educacion' : 'cultura'}">${ico(EVENTOS[k].doc ? 'tramites' : 'calendario')}</span><span class="cuerpo"><b>${tr(EVENTOS[k].t)}</b><small>${EVENTOS[k].doc ? t('conPdf') : fechaTxt(EVENTOS[k].f || proximoJueves())}</small></span>${ico('sig', 'espejo')}</button></li>`).join('')}
    <li><button class="fila" data-acc="prepararEnvio" data-k=""><span class="mini tramites">${ico('mas')}</span><span class="cuerpo"><b>${t('otraCosa')}</b><small>${t('sinTraducirP')}</small></span>${ico('sig', 'espejo')}</button></li></ul>`);
}
function hojaEnvio(k) {
  const v = EVENTOS[k], doc = v?.doc;
  abrirHoja(`${tituloHoja(v ? tr(v.t) : t('otraCosa'))}<form id="envio" class="hform" novalidate><input type="hidden" name="k" value="${k}">
    ${v ? `<p>${tr(M[v.msg])}</p>` : `<label>${t('titulo')}<input name="tit" maxlength="60" dir="auto" autocomplete="off" aria-describedby="errEnvio"></label><p class="err" id="errEnvio" role="alert"></p><label>${t('mensaje')}<input name="txt" maxlength="300" dir="auto" autocomplete="off"></label>`}
    ${doc ? `<div class="adjunto"><img src="docs/${DOCS[v.msg].archivo}-${IDIOMAS[li()].id}.webp" alt=""><span class="cuerpo"><b>${DOCS[v.msg].nombre[li()]}</b><small>${t('pdf1')}</small></span></div>` : ''}
    <button type="button" class="fila" role="switch" aria-checked="true" data-acc="conCal">${ico('calendario')}<span class="cuerpo"><b>${t('ponerCal')}</b></span><span class="sw"></span></button>
    <div id="fechaEnvio">${campoFecha(v?.f || proximoJueves(), v?.h || '17:00', !!doc)}</div>
    <button class="btn">${ico('enviar')}${t('enviarFam')}</button></form>`);
}
/* añade un mensaje del colegio al chat y, si toca, la cita al calendario de la familia */
function enviarColegio(m, c) {
  if (c) { E.agenda.push(c); E.nuevosCal.push(c.id); m.ev = c.id; }
  hilo('cole').push({ ...m, h: hora() }); E.chatsLeidos = E.chatsLeidos.filter(x => x !== 'cole'); salvar();
}

/* ---------- Acciones y formularios ---------- */
const moverMes = n => { const d = deIso(mes); d.setMonth(d.getMonth() + n); mes = aIso(d); pintar(true); };
const ACC_CAL = {
  mesAntes: () => { moverMes(-1); $('[data-acc=mesAntes]').focus(); }, mesDespues: () => { moverMes(1); $('[data-acc=mesDespues]').focus(); },
  elegirDia: b => { verDia(b.dataset.f); pintar(true); $(`[data-f="${dia}"]`)?.focus({ preventScroll: true }); },
  nuevoPlan: () => hojaPlan(), editarPlan: b => hojaPlan(b.dataset.id), verCita: b => hojaCita(b.dataset.id),
  irCita: b => { verDia(cita(b.dataset.id).f); ir('calendario'); },
  planLugar: b => { const on = b.getAttribute('aria-pressed') !== 'true', f = $('#plan'); f.lugar.value = on ? b.dataset.id : ''; f.querySelectorAll('[data-acc=planLugar]').forEach(x => x.setAttribute('aria-pressed', on && x === b)); $('#errPlan').textContent = ''; },
  borrarCita: b => { E.agenda = E.agenda.filter(e => e.id !== b.dataset.id); E.nuevosCal = E.nuevosCal.filter(x => x !== b.dataset.id); salvar(); cerrarHoja(); pintar(true); avisar(t('quitadoCal')); },
  responder: b => {
    const { id, r } = b.dataset, e = cita(id); if (e.resp === r) return;
    e.resp = r; mandar('cole', { k: r === 'si' ? 'qPuede' : 'qNoPuede', ev: id, r: r === 'no' ? 'rNoPuede' : id === 'albaola' ? 'rPuede' : 'rApuntado' }); hojaCita(id); avisar(t('avisadoCole'));
  },
  enviarInfo: hojaEnviar, prepararEnvio: b => hojaEnvio(b.dataset.k),
  conCal: b => { const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', on); $('#fechaEnvio').hidden = !on; },
  oriColab: b => { const m = hilo('cole')[b.dataset.i]; m.oriC = !m.oriC; const y = $('#hilo').scrollTop; pintar(true); $('#hilo').scrollTop = y; },
};
const FORMS_CAL = {
  plan: f => {
    const tit = f.tit.value.trim(), l = f.lugar.value;
    if (!tit && !l) { $('#errPlan').textContent = t('faltaPlan'); return f.tit.focus(); }
    if (!f.f.value) return f.f.focus();
    const e = f.cual.value ? cita(f.cual.value) : { id: 'p' + Date.now(), de: 'yo' };
    Object.assign(e, { tit, lugar: l, f: f.f.value, h: f.h.value }); if (!f.cual.value) E.agenda.push(e);
    salvar(); verDia(e.f); cerrarHoja(); if (ruta()[0] === 'calendario') pintar(true); else ir('calendario'); avisar(t('planGuardado'));
  },
  envio: f => {
    const k = f.k.value, con = $('[data-acc=conCal]').getAttribute('aria-checked') === 'true';
    const tit = f.tit?.value.trim(), txt = f.txt?.value.trim();
    if (!k && !tit) { $('#errEnvio').textContent = t('faltaTitulo'); return f.tit.focus(); }
    if (con && !f.f.value) return f.f.focus();
    enviarColegio(k ? { k: EVENTOS[k].msg } : { txt: txt ? `${tit}. ${txt}` : tit }, con && { ...(k ? deCatalogo(k) : { id: 'c' + Date.now(), de: 'cole', tit, nota: txt }), f: f.f.value, h: f.h.value });
    ir('colab-chat'); avisar(t(con ? 'enviadoCal' : 'enviadoChat'));
  },
  enviarCole: () => { const v = $('#msgCole').value.trim(); if (v) { enviarColegio({ txt: v }); pintar(true); $('#hilo').scrollTop = 1e6; $('#msgCole').focus(); } },
};
