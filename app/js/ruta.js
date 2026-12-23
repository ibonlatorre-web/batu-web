/* Rutas a pie sobre la red de calles, sendas y escaleras de cada ciudad (datos/ruta-*.js).
   Se calculan en el propio móvil, sin conexión. */
const VEL = 4.6 / 3.6; // metros por segundo
const PESO_VIA = [1, 1.35, 1.12]; // normal, escaleras, avenida: para preferir calles tranquilas
class RedAPie {
  constructor(d) {
    const [ox, oy] = d.o; this.kx = Math.cos(oy / 1e6 * Math.PI / 180) * .11132; this.ky = .1111;
    this.ox = ox; this.oy = oy; this.n = d.n.length / 2;
    this.tramos = d.a.map(([a, b, t, ...r]) => {
      let x = d.n[2 * a], y = d.n[2 * a + 1]; const p = [[x, y]];
      for (let i = 0; i < r.length; i += 2) p.push([x += r[i], y += r[i + 1]]);
      p.push([d.n[2 * b], d.n[2 * b + 1]]);
      const q = p.map(v => [v[0] * this.kx, v[1] * this.ky]), ac = [0];
      for (let i = 1; i < q.length; i++) ac.push(ac[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
      return { a, b, t, q, ac, m: ac.at(-1) };
    });
    this.sale = Array.from({ length: this.n }, () => []);
    this.tramos.forEach((e, i) => { this.sale[e.a].push(i); this.sale[e.b].push(i); });
  }
  aM([lon, lat]) { return [(lon * 1e6 - this.ox) * this.kx, (lat * 1e6 - this.oy) * this.ky]; }
  aPos([x, y]) { return [(x / this.kx + this.ox) / 1e6, (y / this.ky + this.oy) / 1e6]; }
  /* punto de la red más cercano */
  pegar(pos) {
    const [x, y] = this.aM(pos); let mejor = { d: Infinity };
    this.tramos.forEach((e, i) => {
      for (let j = 1; j < e.q.length; j++) {
        const [ax, ay] = e.q[j - 1], [bx, by] = e.q[j], dx = bx - ax, dy = by - ay;
        const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), px = ax + u * dx, py = ay + u * dy, d = Math.hypot(px - x, py - y);
        if (d < mejor.d) mejor = { d, i, m: e.ac[j - 1] + u * (e.ac[j] - e.ac[j - 1]) };
      }
    });
    return mejor;
  }
  /* parte del tramo entre los metros m1 y m2, en ese sentido */
  trozo(e, m1, m2) {
    const en = m => { let j = 1; while (j < e.ac.length - 1 && e.ac[j] < m) j++; const u = (m - e.ac[j - 1]) / (e.ac[j] - e.ac[j - 1] || 1); return e.q[j - 1].map((v, k) => v + (e.q[j][k] - v) * u); };
    const lo = Math.min(m1, m2), hi = Math.max(m1, m2), r = [en(lo), ...e.q.filter((_, j) => e.ac[j] > lo && e.ac[j] < hi), en(hi)];
    return m1 > m2 ? r.reverse() : r;
  }
  /* Dijkstra desde un punto a toda la ciudad */
  desde(pos) {
    const s = this.pegar(pos), e = this.tramos[s.i], coste = new Float64Array(this.n).fill(Infinity), por = new Int32Array(this.n).fill(-1);
    const h = [], mete = (c, n) => { let i = h.push([c, n]) - 1; while (i) { const p = (i - 1) >> 1; if (h[p][0] <= c) break; h[i] = h[p]; i = p; } h[i] = [c, n]; };
    const saca = () => { const r = h[0], u = h.pop(); if (h.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= h.length) break; if (k + 1 < h.length && h[k + 1][0] < h[k][0]) k++; if (h[k][0] >= u[0]) break; h[i] = h[k]; i = k; } h[i] = u; } return r; };
    const w = PESO_VIA[e.t]; coste[e.a] = s.m * w; coste[e.b] = (e.m - s.m) * w; mete(coste[e.a], e.a); mete(coste[e.b], e.b);
    while (h.length) {
      const [c, n] = saca(); if (c > coste[n]) continue;
      for (const i of this.sale[n]) {
        const g = this.tramos[i], o = g.a === n ? g.b : g.a, k = c + g.m * PESO_VIA[g.t];
        if (k < coste[o]) { coste[o] = k; por[o] = i; mete(k, o); }
      }
    }
    return { pos, s, coste, por };
  }
  camino(arbol, pos) {
    const f = this.pegar(pos), s = arbol.s, e = this.tramos[f.i], w = PESO_VIA[e.t]; let partes = [], m = 0, seg = 0;
    const suma = (g, l) => { m += l; seg += l / VEL * (g.t === 1 ? 1.5 : 1); };
    if (f.i === s.i) { partes = [this.trozo(e, s.m, f.m)]; suma(e, Math.abs(s.m - f.m)); } else {
      let n = arbol.coste[e.a] + f.m * w <= arbol.coste[e.b] + (e.m - f.m) * w ? e.a : e.b;
      if (!isFinite(arbol.coste[n])) return null;
      partes.push(this.trozo(e, n === e.a ? 0 : e.m, f.m)); suma(e, n === e.a ? f.m : e.m - f.m);
      while (arbol.por[n] >= 0) { const g = this.tramos[arbol.por[n]]; partes.push(g.b === n ? g.q : [...g.q].reverse()); suma(g, g.m); n = g.b === n ? g.a : g.b; }
      const i = this.tramos[s.i]; partes.push(this.trozo(i, s.m, n === i.a ? 0 : i.m)); suma(i, n === i.a ? s.m : i.m - s.m);
      partes.reverse();
    }
    const linea = partes.flat().filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > .05).map(p => this.aPos(p));
    m += s.d + f.d; seg += (s.d + f.d) / VEL;
    return { linea, m, min: Math.max(1, Math.round(seg / 60)), sueltos: [[arbol.pos, linea[0]], [linea.at(-1), pos]] };
  }
}
