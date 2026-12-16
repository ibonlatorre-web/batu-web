/* BATU · fondo del hero en WebGL: manchas de color de marca que respiran
   y que el ratón (o el dedo) remueve como tinta en agua.
   - Una textura pequeña guarda el «remolino» que deja el cursor y se va
     calmando sola; el dibujo final deforma las manchas con ella.
   - Se dibuja a baja resolución (las manchas son difusas) y solo mientras el
     hero está en pantalla. Si no hay WebGL, se quedan las manchas en CSS. */
(function () {
  'use strict';
  var aura = document.querySelector('.aura');
  var hero = document.querySelector('.hero2');
  if (!aura || !hero) return;

  function start() {
    var canvas = document.createElement('canvas');
    canvas.className = 'aura__gl';
    canvas.setAttribute('aria-hidden', 'true');
    var gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
    if (!gl) return;
    // Sin tarjeta gráfica (dibujo por software) no compensa: se quedan las manchas en CSS
    var dbg = gl.getExtension('WEBGL_debug_renderer_info');
    var gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return;

    var VS = 'attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';

    // Remolino: se arrastra a sí mismo, se apaga poco a poco y recibe el empujón del cursor
    var FS_FLOW = [
      'precision mediump float;varying vec2 uv;',
      'uniform sampler2D prev;uniform vec2 m;uniform vec2 mv;uniform float on;uniform float asp;',
      'vec2 dec(vec4 c){return c.xy*2.-1.;}',
      'void main(){',
      '  vec2 v=dec(texture2D(prev,uv));',
      '  vec2 q=uv-v*.012;',
      '  vec2 a=dec(texture2D(prev,q));',
      '  vec2 px=vec2(1./128.);',
      '  vec2 b=(dec(texture2D(prev,q+vec2(px.x,0.)))+dec(texture2D(prev,q-vec2(px.x,0.)))+dec(texture2D(prev,q+vec2(0.,px.y)))+dec(texture2D(prev,q-vec2(0.,px.y))))*.25;',
      '  v=mix(a,b,.35)*.972;',
      '  vec2 d=uv-m;d.x*=asp;',
      '  float g=exp(-dot(d,d)/.006)*on;',
      '  v+=mv*g;',
      '  v=clamp(v,-1.,1.);',
      '  gl_FragColor=vec4(v*.5+.5,0.,1.);',
      '}'
    ].join('\n');

    // Dibujo: cinco manchas de color que respiran, deformadas por ruido y por el remolino
    var FS_DRAW = [
      'precision mediump float;varying vec2 uv;',
      'uniform sampler2D flow;uniform float t;uniform float asp;',
      'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
      '  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
      'float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}',
      'vec3 blob(vec2 p,vec2 c,float r,vec3 col,inout float w,inout float o){float k=smoothstep(r,r*.15,length(p-c));o*=1.-k*.92;float q=k*k;w+=q;return col*q;}',
      'void main(){',
      '  vec2 v=texture2D(flow,uv).xy*2.-1.;',
      '  vec2 p=uv;',
      '  p-=v*.3;',
      '  float tt=t*.05;',
      '  vec2 wq=vec2(fbm(p*2.2+vec2(tt,-tt)),fbm(p*2.2+vec2(5.2-tt,1.3+tt)));',
      '  p+=(wq-.5)*.22;',
      '  p.x=(p.x-.5)*asp+.5;',
      '  float br=sin(t*.55)*.5+.5, br2=sin(t*.47+2.)*.5+.5;',
      '  float w=0.,o=1.;vec3 c=vec3(0.);',
      '  c+=blob(p,vec2(.25+.035*sin(t*.21),.70+.03*cos(t*.17)),.36+.04*br,vec3(.992,.788,.314),w,o);',
      '  c+=blob(p,vec2(.13+.03*cos(t*.19),.42+.03*sin(t*.23)),.24+.03*br2,vec3(.855,.196,.275),w,o);',
      '  c+=blob(p,vec2(.78+.035*cos(t*.23),.62+.035*sin(t*.2)),.38+.04*br2,vec3(.831,.631,.792),w,o);',
      '  c+=blob(p,vec2(.50+.035*sin(t*.18),.13+.03*cos(t*.26)),.32+.035*br,vec3(.941,.541,.294),w,o);',
      '  c+=blob(p,vec2(.82+.03*sin(t*.3),.26+.02*cos(t*.21)),.22+.03*br,vec3(.576,.369,.478),w,o);',
      '  vec3 col=c/max(w,1e-3);',
      '  float a=(1.-o)*.95;',
      '  vec2 e=uv-.5;a*=smoothstep(.5,.40,length(e));',
      '  a*=.92+.08*h(uv*512.+t);',
      '  gl_FragColor=vec4(col*a,a);',
      '}'
    ].join('\n');

    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { throw new Error(gl.getShaderInfoLog(s)); }
      return s;
    }
    function prog(fs) {
      var p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < n; i++) { var nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); }
      return { p: p, u: u };
    }
    var pFlow, pDraw;
    try { pFlow = prog(FS_FLOW); pDraw = prog(FS_DRAW); } catch (err) { return; }

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    var FS = 128;
    function target() {
      var tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      var px = new Uint8Array(FS * FS * 4);
      for (var i = 0; i < px.length; i += 4) { px[i] = 128; px[i + 1] = 128; px[i + 3] = 255; }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, FS, FS, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex: tex, fb: fb };
    }
    var A = target(), B = target();

    aura.insertBefore(canvas, aura.firstChild);
    aura.classList.add('aura--gl');

    var coarse = !window.matchMedia('(pointer: fine)').matches;
    var W = 0, H = 0, asp = 1;
    function size() {
      var r = aura.getBoundingClientRect();
      // Las manchas son difusas: con media resolución basta y se nota mucho en el rendimiento
      var s = Math.min(1, (coarse ? 320 : 520) / Math.max(r.width, r.height, 1));
      W = Math.max(64, Math.round(r.width * s)); H = Math.max(64, Math.round(r.height * s));
      canvas.width = W; canvas.height = H; asp = W / H;
    }
    size();
    window.addEventListener('resize', size);

    // Ratón / dedo en coordenadas de la textura (0..1, y hacia arriba)
    var m = [0.5, 0.5], mv = [0, 0], pending = [0, 0], lastMove = -1e9, hasPrev = false, prev = [0, 0];
    hero.addEventListener('pointermove', function (e) {
      var r = aura.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height;
      if (hasPrev) { pending[0] += (x - prev[0]) * 22; pending[1] += (y - prev[1]) * 22; }
      prev = [x, y]; hasPrev = true; m = [x, y];
      lastMove = performance.now();
      wake();
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { hasPrev = false; });

    var visible = true, running = false, t0 = performance.now(), last = 0;
    function frame(now) {
      if (!visible) { running = false; return; }
      requestAnimationFrame(frame);
      // A 60 fps mientras se mueve el ratón; si no, a 30 (las manchas solo respiran)
      var active = !coarse && now - lastMove < 2500;
      if (!active && now - last < 31) return;
      last = now;

      mv = [Math.max(-1, Math.min(1, pending[0])), Math.max(-1, Math.min(1, pending[1]))];
      pending = [0, 0];

      gl.viewport(0, 0, FS, FS);
      gl.bindFramebuffer(gl.FRAMEBUFFER, B.fb);
      gl.useProgram(pFlow.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.tex);
      gl.uniform1i(pFlow.u.prev, 0);
      gl.uniform2f(pFlow.u.m, m[0], m[1]);
      gl.uniform2f(pFlow.u.mv, mv[0], mv[1]);
      gl.uniform1f(pFlow.u.on, (mv[0] || mv[1]) ? 1 : 0);
      gl.uniform1f(pFlow.u.asp, asp);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      var tmp = A; A = B; B = tmp;

      gl.viewport(0, 0, W, H);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(pDraw.p);
      gl.bindTexture(gl.TEXTURE_2D, A.tex);
      gl.uniform1i(pDraw.u.flow, 0);
      gl.uniform1f(pDraw.u.t, (now - t0) / 1000);
      gl.uniform1f(pDraw.u.asp, asp);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function wake() { if (visible && !running) { running = true; requestAnimationFrame(frame); } }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; wake(); }).observe(hero);
    }
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); aura.classList.remove('aura--gl'); canvas.remove(); visible = false; });
    wake();
  }

  // Arranca cuando la página ya ha cargado, para no retrasar lo primero que se ve
  function later() {
    if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 2500 });
    else setTimeout(start, 800);
  }
  if (document.readyState === 'complete') later();
  else window.addEventListener('load', later);
})();
