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

/* ---------- Agenda: { id, de: 'cole' | 'yo', tipo?, ev?, tit?, nota?, f, h, lugar?, guia?, sug?, para?, papeles?, hecho?, resp? } ---------- */
const deCatalogo = k => ({ id: k, de: 'cole', ev: k, f: EVENTOS[k].f || proximoJueves(), h: EVENTOS[k].h });
function proximoJueves() { const d = new Date(); d.setDate(d.getDate() + ((4 - d.getDay() + 7) % 7 || 7)); while (/-12-(2|3)|-01-0[1-7]/.test(aIso(d))) d.setDate(d.getDate() + 7); return aIso(d); } // salta las vacaciones de Navidad
const agendaInicial = () => [deCatalogo('reunion'), deCatalogo('albaola')];
const cita = id => E.agenda.find(e => e.id === id);
const citaDe = m => cita(m.ev || Object.keys(EVENTOS).find(k => EVENTOS[k].msg === m.k));
const titulo = e => (e.ev ? tr(EVENTOS[e.ev].t) : e.tit ? `<bdi>${esc(e.tit)}</bdi>` : e.guia ? tr(guia(e.guia).titulo) : e.sug ? t('sug_' + e.sug) : nom(lugar(e.lugar)));
const orden = (a, b) => (a.f + a.h).localeCompare(b.f + b.h);
const delDia = f => E.agenda.filter(e => e.f === f).sort(orden);

/* ---------- Tipos de tarea: cada uno con un color de BATU ---------- */
const HEX = { rojo: '#DA3246', malva: '#935E7A', lila: '#D4A1CA', amarillo: '#FDC950', naranja: '#F08A4B', tinta: '#211A1E' }, COLORES = Object.keys(HEX);
const NOM_TIPO = { clase: 't_clase', tramites: 'tramites', salud: 's_salud', familia: 't_familia' };
const guia = id => GUIAS.find(g => g.id === id);
const tipo = id => E.tipos.find(x => x.id === id) || E.tipos.find(x => x.id === 'familia');
const tipoDe = e => tipo(e.tipo || (e.de === 'cole' ? 'clase' : 'familia'));
const nomTipo = x => (x.nom ? `<bdi>${esc(x.nom)}</bdi>` : t(NOM_TIPO[x.id]));
const col = e => 'c-' + tipoDe(e).c;
/* un día con varios planes se pinta en degradado con sus colores; si son del mismo tipo, de ese color a uno más claro */
const degradado = c => { const x = [...new Set(c.map(e => HEX[tipoDe(e).c]))]; if (x.length < 2) x.push(`color-mix(in srgb, ${x[0]} 30%, #fff)`); return `linear-gradient(135deg, ${x.join(', ')})`; };
/* ideas para no tener que escribir. guia: trámite con pasos; sug: texto traducido; lugar: sitios de BATU */
const IDEAS = {
  clase: () => [{ guia: 'tutoria' }, { sug: 'entregar' }, { sug: 'material' }],
  tramites: () => [{ guia: 'padron' }, { guia: 'salud' }, { sug: 'cita' }, { sug: 'renovar' }],
  salud: () => [{ sug: 'medico' }, { sug: 'vacuna' }, { sug: 'dentista' }],
  familia: () => LUGARES.filter(l => l.ra && l.ciudad === E.ciudad).map(l => ({ lugar: l.id })),
};
const PAPELES = ['dni', 'cita', 'copias'];
/* pasos de la guía y papeles: cuántos están listos */
const preparado = e => { const g = e.guia ? guia(e.guia).pasos.map((_, i) => E.pasos.includes(e.guia + i)) : [], x = [...g, ...(e.papeles || []).map(p => p.ok)]; return x.length ? t('listos', { n: x.filter(Boolean).length, m: x.length }) : ''; };
const quien = e => (e.para ? `<span class="quien" aria-hidden="true">${esc([...e.para][0].toUpperCase())}</span>` : '');
/* la próxima excursión que pide respuesta; si no hay, lo próximo del colegio */
const proximaCole = () => { const x = E.agenda.filter(e => e.de === 'cole' && e.f >= hoy()).sort(orden); return x.find(pideRespuesta) || x[0]; };
const cuadro = (e, c = '') => `<span class="dia-c ${col(e)} ${c}"><b>${deIso(e.f).getDate()}</b><small>${fechaTxt(e.f, { month: 'short' })}</small></span>`;

let mes = null, dia = null; // mes visible (primer día) y día elegido
const verDia = f => { dia = f; mes = f.slice(0, 7) + '-01'; };
const filaCita = (e, extra) => `<li><button class="fila cita ${e.de === 'yo' ? 'mio' : 'cole'} ${e.hecho ? 'ya' : ''}" data-acc="verCita" data-id="${e.id}">${cuadro(e)}
  <span class="cuerpo"><b>${titulo(e)}</b><small>${extra || [horaTxt(e.h), e.hecho ? t('hecho') : preparado(e) || nomTipo(tipoDe(e)), e.para && `<bdi>${esc(e.para)}</bdi>`].filter(Boolean).join(coma())}</small></span>${quien(e)}${ico(e.hecho ? 'check' : 'sig', e.hecho ? '' : 'espejo')}</button></li>`;

function rejilla() {
  const m = deIso(mes), ini = new Date(m); ini.setDate(1 - (m.getDay() + 6) % 7);
  const dias = [...Array(42)].map((_, i) => { const d = new Date(ini); d.setDate(ini.getDate() + i); return d; });
  const n = dias[35].getMonth() === m.getMonth() ? 42 : dias[28].getMonth() === m.getMonth() ? 35 : 28;
  return `<div class="semana" aria-hidden="true">${dias.slice(0, 7).map(d => `<span>${fechaTxt(aIso(d), { weekday: ['ar', 'ur'].includes(E.idioma) ? 'short' : 'narrow' })}</span>`).join('')}</div>
    <div class="dias">${dias.slice(0, n).map(d => {
      const f = aIso(d), c = delDia(f);
      return `<button data-acc="elegirDia" data-f="${f}" class="${d.getMonth() === m.getMonth() ? '' : 'otro'} ${c.length > 1 ? 'lleno varios' : c.length ? 'lleno ' + col(c[0]) : ''} ${f === hoy() ? 'hoy' : ''}" ${c.length > 1 ? `style="--g:${degradado(c)}"` : ''} aria-pressed="${f === dia}" aria-label="${fechaTxt(f)}${c.length ? coma() + c.map(e => `${titulo(e).replace(/<[^>]+>/g, '')} (${nomTipo(tipoDe(e)).replace(/<[^>]+>/g, '')})`).join(coma()) : ''}"><span>${d.getDate()}</span></button>`;
    }).join('')}</div>`;
}

const PANTALLAS_CAL = {
  calendario: () => {
    if (!dia) verDia(hoy());
    if (E.nuevosCal.length) { E.nuevosCal = []; salvar(); }
    const del = delDia(dia), pc = proximaCole(), sig = E.agenda.filter(e => e.f >= hoy() && e.f !== dia).sort(orden).slice(0, 5);
    return { cls: 'p-cal', html: `<div class="rueda"><header class="linea"><h1 class="gran">${t('calendario')}</h1><button class="redondo rojo" data-acc="nuevoPlan" aria-label="${t('anadirPlan')}">${ico('mas')}</button></header>
      ${pc ? `<section class="prox ${col(pc)}"><button class="fila" data-acc="verCita" data-id="${pc.id}">${cuadro(pc)}<span class="cuerpo"><small>${t(pideRespuesta(pc) ? 'proxExc' : 'proxCole')}</small><b>${titulo(pc)}</b><small>${cuando(pc)}</small></span>${ico('sig', 'espejo')}</button>
        ${pideRespuesta(pc) ? (pc.resp ? `<p class="suave">${ico('check')}${t(pc.resp === 'si' ? 'dijisteSi' : 'dijisteNo')}</p>` : `<div class="fila2"><button class="btn mini2" data-acc="responder" data-id="${pc.id}" data-r="si">${t('siPuede')}</button><button class="btn dos mini2" data-acc="responder" data-id="${pc.id}" data-r="no">${t('noPuede')}</button></div>`) : ''}</section>` : ''}
      <div class="mes"><button class="redondo" data-acc="mesAntes" aria-label="${t('mesAntes')}">${ico('atras', 'espejo')}</button><h2 aria-live="polite">${fechaTxt(mes, { month: 'long', year: 'numeric' })}</h2><button class="redondo" data-acc="mesDespues" aria-label="${t('mesDespues')}">${ico('sig', 'espejo')}</button></div>
      ${rejilla()}<div class="leyenda">${E.tipos.map(x => `<span><u class="c-${x.c}"></u>${nomTipo(x)}</span>`).join('')}<button data-acc="verTipos">${t('cambiarColores')}</button></div>
      <h2>${fechaTxt(dia)}</h2>${del.length ? `<ul class="lista">${del.map(e => filaCita(e)).join('')}</ul>` : `<p class="suave">${t('diaLibre')}</p>`}
      <button class="btn dos anade" data-acc="nuevoPlan">${ico('mas')}${t('anadirPlan')}</button>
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
const citaMsg = m => { const e = citaDe(m); return e && !m.yo ? `<button class="adjunto en-cal" data-acc="${E.rol === 'colab' ? 'verCita' : 'irCita'}" data-id="${e.id}">${cuadro(e)}<span class="cuerpo"><b>${t(E.rol === 'colab' ? 'enSuCal' : 'enTuCal')}</b><small>${cuando(e)}</small></span></button>` : ''; };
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
  const e = cita(id), c = e.ev && EVENTOS[e.ev], colab = E.rol === 'colab', l = e.lugar || c?.lugar || (e.guia === 'padron' && E.ciudad === 'ssd' ? 'udalinfo' : ''), x = tipoDe(e);
  const i = hilo('cole').findIndex(m => c?.doc && m.k === c.msg);
  abrirHoja(`${tituloHoja(titulo(e))}<p class="cuando">${cuando(e)}</p>${colab ? '' : `<p class="etiq"><u class="c-${x.c}"></u>${nomTipo(x)}${e.para ? `${coma()}<bdi>${esc(e.para)}</bdi>` : ''}</p>`}
    ${c ? `<p>${tr(c.p)}</p>` : e.nota ? `<p dir="auto">${esc(e.nota)}</p>` : ''}
    ${colab ? `<p class="suave">${estado(e)}</p>` : pideRespuesta(e) ? `<h3 id="pq">${t('puedeIr')}</h3><div class="opc dos" role="radiogroup" aria-labelledby="pq">${['si', 'no'].map(r => `<button role="radio" aria-checked="${e.resp === r}" data-acc="responder" data-id="${id}" data-r="${r}">${t(r === 'si' ? 'si' : 'ninguno')}</button>`).join('')}</div>` : ''}
    ${!colab && !c && (x.id === 'tramites' || e.guia || e.papeles?.length) ? preparar(e) : ''}
    ${i >= 0 ? `<button class="btn dos" data-doc="cole:${i}">${ico('tramites')}${t('verHoja')}</button>` : ''}
    ${l && !colab ? `<button class="btn dos" data-ir="lugar-${l}">${ico('mapa')}${t('verLugar')}</button>` : ''}
    ${colab ? `<button class="texto peligro" data-acc="borrarCita" data-id="${id}">${t('quitarCal')}</button>`
    : e.de === 'cole' ? `<button class="btn dos" data-ir="chat-cole">${ico('chat')}${t('escribirles')}</button>`
    : `<button class="btn dos" data-acc="editarPlan" data-id="${id}">${t('cambiarPlan')}</button><button class="texto peligro" data-acc="borrarCita" data-id="${id}">${t('borrarPlan')}</button>`}`);
}
/* empezar un trámite: los pasos de la guía y los papeles que hay que llevar */
const casilla = (on, acc, id, i, txt, n) => `<li><button role="checkbox" aria-checked="${!!on}" data-acc="${acc}" data-id="${id}" data-i="${i}"><b>${on ? ico('check') : n || ''}</b><span>${txt}</span></button></li>`;
function preparar(e) {
  const g = e.guia && guia(e.guia), ps = e.papeles || [], faltan = PAPELES.filter(k => !ps.some(p => p.k === k));
  return `${g ? `<h3>${t('losPasos')}</h3><ol class="pasos">${g.pasos.map((p, i) => casilla(E.pasos.includes(g.id + i), 'pasoCita', e.id, i, tr(p), i + 1)).join('')}</ol>` : ''}
    <h3>${t('papeles')}</h3>${ps.length ? `<ul class="pasos">${ps.map((p, i) => casilla(p.ok, 'papelOk', e.id, i, p.k ? t('pap_' + p.k) : `<bdi>${esc(p.t)}</bdi>`)).join('')}</ul>` : ''}
    <p class="suave">${t('papelesP')}</p>${faltan.length ? `<div class="chips">${faltan.map(k => `<button data-acc="papelMas" data-id="${e.id}" data-k="${k}">${ico('mas')}${t('pap_' + k)}</button>`).join('')}</div>` : ''}
    <form id="papel" class="enlinea"><input type="hidden" name="cual" value="${e.id}"><input name="txt" maxlength="60" dir="auto" autocomplete="off" aria-label="${t('otroPapel')}" placeholder="${t('otroPapel')}"><button class="redondo rojo" aria-label="${t('anadir')}">${ico('mas')}</button></form>
    <button class="btn" data-acc="hecho" data-id="${e.id}">${e.hecho ? t('noHecho') : ico('check') + t('marcarHecho')}</button>`;
}
/* vuelve a dibujar la hoja abierta sin que salte ni pierda el foco */
function rehacer(fn, foco) {
  const y = $('.hoja')?.scrollTop || 0; pintar(true); fn(); const h = $('.hoja'); h.classList.add('quieta'); h.scrollTop = y;
  if (foco) $(foco, h)?.focus({ preventScroll: true });
}
const campoFecha = (f, h, fijo) => `<div class="dos-campos"><label>${t('dia')}<input type="date" name="f" value="${f}" required ${fijo ? 'readonly tabindex="-1"' : ''}></label><label>${t('hora')}<input type="time" name="h" value="${h}" ${fijo ? 'readonly tabindex="-1"' : ''}></label></div>`;
/* tarjeta del día: cada plan en el color sólido de su tipo */
function hojaDia() {
  abrirHoja(`${tituloHoja(fechaTxt(dia))}<ul class="planes">${delDia(dia).map(e => { const nota = e.ev ? tr(EVENTOS[e.ev].p) : esc(e.nota || ''); return `<li><button class="${col(e)} ${e.hecho ? 'ya' : ''}" data-acc="verCita" data-id="${e.id}"><small>${[horaTxt(e.h), nomTipo(tipoDe(e)), e.para && `<bdi>${esc(e.para)}</bdi>`].filter(Boolean).join(coma())}</small><b>${titulo(e)}</b>${nota ? `<span dir="auto">${nota}</span>` : ''}${e.hecho || preparado(e) ? `<span>${e.hecho ? t('hecho') : preparado(e)}</span>` : ''}${ico(e.hecho ? 'check' : 'sig', e.hecho ? '' : 'espejo')}</button></li>`; }).join('')}</ul>
    <button class="btn" data-acc="nuevoPlan">${ico('mas')}${t('otroPlan')}</button>`);
  $('#hoja').firstChild.classList.add('claro'); $('.hoja').classList.add('carta');
}
/* añadir un plan, paso a paso: primero el tipo; después escribir, la hora y guardar. El día ya está elegido */
let plan = null;
const ICO_TIPO = { clase: 'educacion', tramites: 'tramites', salud: 'corazon', familia: 'casa' };
const nomIdea = i => (i.guia ? tr(guia(i.guia).titulo) : i.sug ? t('sug_' + i.sug) : i.lugar ? tr(lugar(i.lugar).nombre) : '');
function hojaPlan(id, o = {}) {
  const e = id ? cita(id) : null;
  plan = { id: id || '', tipo: e ? tipoDe(e).id : '', tit: e?.tit || '', lugar: e?.lugar || '', guia: e?.guia || '', sug: e?.sug || '', para: e?.para || '', f: e?.f || dia || hoy(), h: e ? e.h : '17:00', conDia: !!e, ...o };
  if (plan.tipo) hojaEscribir(); else hojaTipoPlan();
}
const cabezaPlan = (x, atras) => `<div class="linea">${atras ? `<button type="button" class="redondo" data-acc="planAtras" aria-label="${t('atras')}">${ico('atras', 'espejo')}</button>` : ''}<div class="cab-plan"><small>${plan.conDia ? '' : fechaTxt(plan.f)}</small><h2 id="hojaT">${x}</h2></div><button type="button" class="redondo" data-acc="cerrarHoja" aria-label="${t('cerrar')}">${ico('x')}</button></div>`;
const hojaLimpia = html => { const habia = $('.hoja.limpia'); abrirHoja(html); $('#hoja').firstChild.classList.add('claro'); $('.hoja').classList.add('limpia'); if (habia) $('.hoja').classList.add('quieta'); };
function hojaTipoPlan() {
  hojaLimpia(`${cabezaPlan(t('queEs'))}<div class="cuadros">${E.tipos.map(x => `<button class="c-${x.c}" data-acc="planTipo" data-id="${x.id}">${ico(ICO_TIPO[x.id] || 'marca')}<b>${nomTipo(x)}</b></button>`).join('')}</div>`);
}
function hojaEscribir() {
  const p = plan, x = tipo(p.tipo), ideas = (IDEAS[p.tipo] || (() => []))();
  hojaLimpia(`${cabezaPlan(p.id ? t('cambiarPlan') : nomTipo(x), !p.id && !p.conDia)}<form id="plan" class="hform c-${x.c}" novalidate>
    ${p.id ? `<div class="tipos" role="radiogroup" aria-label="${t('queTipo')}">${E.tipos.map(y => `<button type="button" role="radio" class="c-${y.c}" aria-checked="${y === x}" data-acc="planTipo" data-id="${y.id}"><u></u>${nomTipo(y)}</button>`).join('')}</div>` : ''}
    <input class="escribe" name="tit" maxlength="60" dir="auto" autocomplete="off" enterkeyhint="done" value="${esc(p.tit || nomIdea(p))}" aria-label="${t('quePlan')}" placeholder="${t('quePlan')}" aria-describedby="errPlan"><p class="err" id="errPlan" role="alert"></p>
    ${ideas.length && !p.id ? `<div class="chips ideas">${ideas.map(i => { const [k, v] = Object.entries(i)[0]; return `<button type="button" aria-pressed="${p[k] === v}" data-acc="planIdea" data-k="${k}" data-id="${v}">${esc(nomIdea(i))}</button>`; }).join('')}</div>` : ''}
    ${p.conDia ? campoFecha(p.f, p.h) : `<label class="hora-l"><span>${t('hora')}</span><input type="time" name="h" value="${p.h}"></label>`}
    ${p.id ? `<p class="mini-t" id="pqn">${t('paraQuien')}</p><div class="chips" role="radiogroup" aria-labelledby="pqn">${['', ...E.personas].map(n => `<button type="button" role="radio" aria-checked="${p.para === n}" data-acc="planPara" data-n="${esc(n)}">${n ? `<bdi>${esc(n)}</bdi>` : t('todaFamilia')}</button>`).join('')}</div>
      <div class="enlinea"><input name="persona" maxlength="20" dir="auto" autocomplete="off" aria-label="${t('otraPersona')}" placeholder="${t('otraPersona')}"><button type="button" class="redondo" data-acc="masPersona" aria-label="${t('anadir')}">${ico('mas')}</button></div>` : ''}
    <button class="btn">${t('guardar')}</button></form>`);
}
/* si se cambia el texto de una idea se guarda lo escrito; si se borra, también se olvida la idea */
const leePlan = () => {
  const f = $('#plan'), v = f.tit.value.trim(); plan.h = f.h.value; if (f.f) plan.f = f.f.value;
  if (!v) Object.assign(plan, { lugar: '', guia: '', sug: '' }); plan.tit = v === nomIdea(plan) ? '' : v;
};
const reescribir = foco => { const y = $('.hoja').scrollTop; hojaEscribir(); $('.hoja').scrollTop = y; $(foco, $('#plan'))?.focus({ preventScroll: true }); };
/* tipos y colores: un color para cada tipo. Si ya lo usa otro, se los cambian */
function hojaTipos() {
  abrirHoja(`${tituloHoja(t('tiposT'))}<ul class="lista tipos-l">${E.tipos.map(x => `<li><div class="linea"><b>${nomTipo(x)}</b>${x.nom ? `<button class="redondo" data-acc="borrarTipo" data-id="${x.id}" aria-label="${t('quitarTipo')}">${ico('papelera')}</button>` : ''}</div>
    <div class="muestras" role="radiogroup" aria-label="${x.nom ? esc(x.nom) : t(NOM_TIPO[x.id])}">${COLORES.map(c => `<button role="radio" class="c-${c}" aria-checked="${x.c === c}" aria-label="${t('col_' + c)}" data-acc="colorTipo" data-id="${x.id}" data-c="${c}">${x.c === c ? ico('check') : ''}</button>`).join('')}</div></li>`).join('')}</ul>
    ${E.tipos.length < COLORES.length ? `<form id="tipoNuevo" class="hform"><label for="nomTipo">${t('tipoNuevo')}</label><div class="enlinea"><input id="nomTipo" name="nom" maxlength="20" dir="auto" autocomplete="off" placeholder="${t('tipoPh')}"><button class="redondo rojo" aria-label="${t('anadir')}">${ico('mas')}</button></div></form>` : `<p class="suave">${t('tiposMax')}</p>`}`);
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
  elegirDia: b => { verDia(b.dataset.f); pintar(true); $(`.dias [data-f="${dia}"]`)?.focus({ preventScroll: true }); if (delDia(dia).length) hojaDia(); },
  planTipo: b => {
    const id = b.dataset.id; if ($('#plan')) { leePlan(); if (plan.tipo !== id) Object.assign(plan, { lugar: '', guia: '', sug: '' }); plan.tipo = id; return reescribir(`[data-acc=planTipo][data-id="${id}"]`); }
    Object.assign(plan, { tipo: id, lugar: '', guia: '', sug: '' }); hojaEscribir(); $('#plan').tit.focus({ preventScroll: true });
  },
  planAtras: () => { leePlan(); hojaTipoPlan(); $(`.cuadros [data-id="${plan.tipo}"]`)?.focus(); },
  planIdea: b => { leePlan(); const { k, id } = b.dataset, on = plan[k] !== id; Object.assign(plan, { lugar: '', guia: '', sug: '', tit: '' }); if (on) plan[k] = id; reescribir(`[data-k=${k}][data-id="${id}"]`); },
  planPara: b => { leePlan(); plan.para = b.dataset.n; reescribir('[data-acc=planPara][aria-checked=true]'); },
  masPersona: () => {
    const n = $('#plan').persona.value.trim(); if (!n) return $('#plan').persona.focus();
    leePlan(); if (!E.personas.includes(n)) E.personas.push(n); plan.para = n; salvar(); reescribir('[data-acc=planPara][aria-checked=true]');
  },
  planGuia: b => { const g = guia(b.dataset.id); dia = null; hojaPlan('', { tipo: g.cat === 'educacion' ? 'clase' : 'tramites', guia: g.id, h: '10:00', conDia: true }); },
  verTipos: hojaTipos,
  colorTipo: b => {
    const x = tipo(b.dataset.id), otro = E.tipos.find(y => y.c === b.dataset.c); if (otro) otro.c = x.c; x.c = b.dataset.c; salvar();
    rehacer(hojaTipos, `[data-id="${x.id}"][data-c=${x.c}]`);
  },
  borrarTipo: b => { E.tipos = E.tipos.filter(x => x.id !== b.dataset.id); E.agenda.forEach(e => { if (e.tipo === b.dataset.id) e.tipo = 'familia'; }); salvar(); rehacer(hojaTipos, '#nomTipo'); },
  pasoCita: b => { const { id, i } = b.dataset, k = cita(id).guia + i; E.pasos = E.pasos.includes(k) ? E.pasos.filter(x => x !== k) : [...E.pasos, k]; salvar(); rehacer(() => hojaCita(id), `[data-acc=pasoCita][data-i="${i}"]`); },
  papelOk: b => { const { id, i } = b.dataset, p = cita(id).papeles[i]; p.ok = !p.ok; salvar(); rehacer(() => hojaCita(id), `[data-acc=papelOk][data-i="${i}"]`); },
  papelMas: b => { const { id, k } = b.dataset; ponPapel(id, { k }); },
  hecho: b => { const e = cita(b.dataset.id); e.hecho = !e.hecho; salvar(); cerrarHoja(); pintar(true); avisar(t(e.hecho ? 'hecho' : 'planGuardado')); },
  nuevoPlan: () => hojaPlan(), editarPlan: b => hojaPlan(b.dataset.id), verCita: b => hojaCita(b.dataset.id),
  irCita: b => { verDia(cita(b.dataset.id).f); ir('calendario'); },
  borrarCita: b => { E.agenda = E.agenda.filter(e => e.id !== b.dataset.id); E.nuevosCal = E.nuevosCal.filter(x => x !== b.dataset.id); salvar(); cerrarHoja(); pintar(true); avisar(t('quitadoCal')); },
  responder: b => {
    const { id, r } = b.dataset, e = cita(id); if (e.resp === r) return;
    e.resp = r; mandar('cole', { k: r === 'si' ? 'qPuede' : 'qNoPuede', ev: id, r: r === 'no' ? 'rNoPuede' : id === 'albaola' ? 'rPuede' : 'rApuntado' }); if ($('.hoja')) hojaCita(id); avisar(t('avisadoCole'));
  },
  enviarInfo: hojaEnviar, prepararEnvio: b => hojaEnvio(b.dataset.k),
  conCal: b => { const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', on); $('#fechaEnvio').hidden = !on; },
  oriColab: b => { const m = hilo('cole')[b.dataset.i]; m.oriC = !m.oriC; const y = $('#hilo').scrollTop; pintar(true); $('#hilo').scrollTop = y; },
};
function ponPapel(id, p) { const e = cita(id); (e.papeles ||= []).push({ ...p, ok: false }); salvar(); rehacer(() => hojaCita(id), '#papel [name=txt]'); }
const FORMS_CAL = {
  plan: f => {
    leePlan(); const p = plan, tit = p.tit.trim();
    if (!tit && !p.lugar && !p.guia && !p.sug) { $('#errPlan').textContent = t('faltaPlan'); return f.tit.focus(); }
    if (!p.f) return f.f?.focus();
    const e = p.id ? cita(p.id) : { id: 'p' + Date.now(), de: 'yo' };
    Object.assign(e, { tipo: p.tipo, tit, lugar: p.lugar, guia: p.guia, sug: p.sug, para: p.para, f: p.f, h: p.h }); if (!p.id) E.agenda.push(e);
    salvar(); verDia(e.f); cerrarHoja(); if (ruta()[0] === 'calendario') pintar(true); else ir('calendario');
    avisar(t('planGuardado'));
  },
  papel: f => { const v = f.txt.value.trim(); if (v) ponPapel(f.cual.value, { t: v }); },
  tipoNuevo: f => {
    const nom = f.nom.value.trim(), c = COLORES.find(x => !E.tipos.some(y => y.c === x)); if (!nom || !c) return f.nom.focus();
    const x = { id: 't' + Date.now(), nom, c }; E.tipos.push(x); salvar(); rehacer(hojaTipos, `[data-id="${x.id}"][data-c=${c}]`);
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
