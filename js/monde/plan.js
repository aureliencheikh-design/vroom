// Le plan de Paris : lecture des tuiles compactes (immeubles, rues, arbres, commerces d'OpenStreetMap et d'Overture Maps), relief, nature du sol.
// Repère : mètres, x vers l'est, z vers le sud. Une tuile fait 256 m ; le détail se construit par cases de 64 m.
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const octets = s => { const a = atob(s), o = new Uint8Array(a.length); for (let i = 0; i < o.length; i++) o[i] = a.charCodeAt(i); return o; };

export const T = 256, LAY = ['road', 'cob', 'wat', 'grav', 'pit', 'gras', 'bal', 'slab'], CLS = { road: 1, cob: 2, wat: 3, grav: 4, pit: 5, gras: 6, bal: 7, slab: 8 };
const POINTS = [['lamp', 1], ['tree', 2], ['bench', 1], ['bin', 1], ['wall', 1], ['cross', 2], ['bike', 1], ['moto', 1], ['bus', 1], ['hyd', 1], ['post', 1], ['velib', 1], ['sig', 1], ['metro', 1], ['wc', 1], ['glas', 1], ['jet', 1], ['plate', 3], ['tomb', 2], ['boll', 2], ['boat', 2]];
export const WAY = 0, CURB = .14, DOWN = 1.15; // hauteur du trottoir, niveau de l'eau sous les quais
const TXT = new TextDecoder();
class Rd { // lecteur d'entiers compacts
  constructor(b) { this.b = b; this.i = 0; }
  u() { let v = 0, s = 0, c; do { c = this.b[this.i++]; v |= (c & 127) << s; s += 7; } while (c & 128); return v; }
  z() { const v = this.u(); return v & 1 ? -(v + 1) / 2 : v / 2; }
  ring(ox, oz) { const n = this.u(), o = new Float32Array(n * 2); let a = 0, b = 0; for (let i = 0; i < n; i++) { a += this.z(); b += this.z(); o[i * 2] = ox + a / 10; o[i * 2 + 1] = oz + b / 10; } return o; }
}
function decode(b, ox, oz) {
  const r = new Rd(b), t = { ox, oz, lay: {}, b: [], shops: [] };
  for (const l of LAY) { const n = r.u(), a = t.lay[l] = []; for (let i = 0; i < n; i++) { const m = r.u(), p = []; for (let k = 0; k < m; k++) p.push(r.ring(ox, oz)); a.push(p); } }
  const n = r.u(); for (let i = 0; i < n; i++) {
    const h = { st: b[r.i++], nf: b[r.i++], h: r.u() / 10, r: [], k: [], id: i, s: ((ox * 7 + oz * 13 + i * 97) % 9973 + 9973) % 9973 / 9973 }, m = r.u();
    for (let k = 0; k < m; k++) { const q = r.ring(ox, oz); h.r.push(q); h.k.push(b.subarray(r.i, r.i += q.length / 2)); }
    const s = r.u(); for (let k = 0; k < s; k++) { const o = { b: h, r: r.u(), e: r.u(), u: r.u() / 10, w: r.u() / 10, k: b[r.i++] }, l = r.u(); o.n = TXT.decode(b.subarray(r.i, r.i += l)); t.shops.push(o); (h.shops ||= []).push(o); }
    t.b.push(h);
  }
  for (const [k, np] of POINTS) { const m = r.u(), a = t[k] = []; for (let i = 0; i < m; i++) { const o = [ox + r.u() / 10, oz + r.u() / 10]; for (let q = 0; q < np; q++) o.push(r.u()); a.push(o); } }
  for (const k of ['roads', 'foot', 'step']) { const m = r.u(), a = t[k] = []; for (let i = 0; i < m; i++) { const o = { c: r.u(), hw: r.u() / 10, n: r.u(), a: r.u(), b: r.u() }; o.p = r.ring(ox, oz); a.push(o); } }
  return t;
}
export class Plan {
  async load(base = 'assets/ville/') {
    this.base = base; const m = this.m = await (await fetch(base + 'monde.json')).json(); this.names = m.names; this.has = new Set(m.tiles); this.x0 = m.x0; this.z0 = m.z0; this.files = {}; this.tiles = new Map();
    // relief : grille de 32 m adoucie en grille de 8 m (spline), puis lue en bilinéaire
    const R = m.relief, h = new Int16Array(octets(R.h).buffer), k = 4, nx = this.nx = (R.nx - 1) * k + 1, nz = this.nz = (R.nz - 1) * k + 1, H = this.H = new Float32Array(nx * nz), w = f => [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6], W = [0, 1, 2, 3].map(i => w(i / k)); this.hx = R.x; this.hz = R.z; this.hc = R.c / k;
    const mid = new Float32Array(nx * R.nz), g = (i, j) => h[clamp(j, 0, R.nz - 1) * R.nx + clamp(i, 0, R.nx - 1)] / 100 - 40; for (let j = 0; j < R.nz; j++) for (let i = 0; i < nx; i++) { const a = i / k | 0, q = W[i % k]; mid[j * nx + i] = g(a - 1, j) * q[0] + g(a, j) * q[1] + g(a + 1, j) * q[2] + g(a + 2, j) * q[3]; }
    for (let j = 0; j < nz; j++) { const a = j / k | 0, q = W[j % k], r = [-1, 0, 1, 2].map(d => clamp(a + d, 0, R.nz - 1) * nx); for (let i = 0; i < nx; i++) H[j * nx + i] = mid[r[0] + i] * q[0] + mid[r[1] + i] * q[1] + mid[r[2] + i] * q[2] + mid[r[3] + i] * q[3]; }
    return this;
  }
  /** Altitude du terrain, sans le trottoir. */
  h(x, z) { if (x > 5000) return 0; const u = clamp((x - this.hx) / this.hc, 0, this.nx - 1.001), v = clamp((z - this.hz) / this.hc, 0, this.nz - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * this.nx + i, H = this.H, n = this.nx; return (H[k] * (1 - f) + H[k + 1] * f) * (1 - g) + (H[k + n] * (1 - f) + H[k + n + 1] * f) * g; }
  norm(x, z, o) { const e = 5, a = (this.h(x - e, z) - this.h(x + e, z)) / (2 * e), b = (this.h(x, z - e) - this.h(x, z + e)) / (2 * e), l = Math.hypot(a, 1, b); o[0] = a / l; o[1] = 1 / l; o[2] = b / l; return o; }
  water(x, z) { return this.h(x, z) - DOWN; }
  key(x, z) { return `${Math.floor((x - this.x0) / T)}_${Math.floor((z - this.z0) / T)}`; }
  /** Tuile décodée (promesse la première fois). */
  get(k) { const t = this.tiles.get(k); if (t || !this.has.has(k)) return t || null; const [i, j] = k.split('_').map(Number), f = `v${i >> 2}_${j >> 2}`; const p = (this.files[f] ||= fetch(this.base + f + '.json').then(r => r.json()).catch(e => { delete this.files[f]; throw e; })).then(d => { const t = decode(octets(d[k]), this.x0 + i * T, this.z0 + j * T); t.k = k; this.tiles.set(k, t); this.classes(t); return t; }); this.tiles.set(k, p); p.catch(() => this.tiles.delete(k)); return p; }
  tile(x, z) { const l = this.der; if (l && x >= l.ox && x < l.ox + T && z >= l.oz && z < l.oz + T) return l; const t = this.tiles.get(this.key(x, z)); return t && !t.then ? this.der = t : null; }
  /** Nature du sol, dessinée une fois par tuile à 50 cm près. */
  classes(t) {
    const n = 512, o = t.cls = new Uint8Array(n * n).fill(8), rows = Array.from({ length: n }, () => []);
    for (const l of ['gras', 'bal', 'pit', 'grav', 'cob', 'wat', 'road']) for (const p of t.lay[l]) {
      let lo = n, hi = -1; for (const r of p) for (let i = 0; i < r.length; i += 2) { const k = (i + 2) % r.length; let x0 = (r[i] - t.ox) * 2, y0 = (r[i + 1] - t.oz) * 2, x1 = (r[k] - t.ox) * 2, y1 = (r[k + 1] - t.oz) * 2; if (y0 === y1) continue; if (y0 > y1) [x0, y0, x1, y1] = [x1, y1, x0, y0]; const a = Math.max(0, Math.ceil(y0 - .5)), b = Math.min(n - 1, Math.ceil(y1 - .5) - 1), m = (x1 - x0) / (y1 - y0); for (let y = a; y <= b; y++) rows[y].push(x0 + (y + .5 - y0) * m); if (a < lo) lo = a; if (b > hi) hi = b; }
      for (let y = lo; y <= hi; y++) { const q = rows[y].sort((a, b) => a - b); for (let i = 0; i + 1 < q.length; i += 2) o.fill(CLS[l], y * n + Math.max(0, Math.ceil(q[i] - .5)), y * n + Math.max(0, Math.min(n, Math.ceil(q[i + 1] - .5)))); q.length = 0; }
    }
  }
  /** Le bord exact des trottoirs et des quais, à 12,5 cm près : 1 chaussée, 2 eau, 3 margelle. Deux bits par point. */
  fin(t) {
    const n = 2048, o = new Uint8Array(n * n / 4), rows = Array.from({ length: n }, () => []), set = (y, a, b, v) => { let i = y * n + a; const e = y * n + b, w = v * 85; while (i < e && i & 3) { const s = (i & 3) * 2; o[i >> 2] = o[i >> 2] & ~(3 << s) | v << s; i++; } if (e - i >= 4) { o.fill(w, i >> 2, e >> 2); i = e & ~3; } while (i < e) { const s = (i & 3) * 2; o[i >> 2] = o[i >> 2] & ~(3 << s) | v << s; i++; } };
    const peint = (rs, v) => { let lo = n, hi = -1; for (const r of rs) for (let i = 0; i < r.length; i += 2) { const k = (i + 2) % r.length; let x0 = (r[i] - t.ox) * 8, y0 = (r[i + 1] - t.oz) * 8, x1 = (r[k] - t.ox) * 8, y1 = (r[k + 1] - t.oz) * 8; if (y0 === y1) continue; if (y0 > y1) [x0, y0, x1, y1] = [x1, y1, x0, y0]; const a = Math.max(0, Math.ceil(y0 - .5)), b = Math.min(n - 1, Math.ceil(y1 - .5) - 1), m = (x1 - x0) / (y1 - y0); for (let y = a; y <= b; y++) rows[y].push(x0 + (y + .5 - y0) * m); if (a < lo) lo = a; if (b > hi) hi = b; }
      for (let y = lo; y <= hi; y++) { const q = rows[y].sort((a, b) => a - b); for (let i = 0; i + 1 < q.length; i += 2) { const a = Math.max(0, Math.ceil(q[i] - .5)), b = Math.min(n, Math.ceil(q[i + 1] - .5)); if (b > a) set(y, a, b, v); } q.length = 0; } };
    const bord = (a, c, u) => Math.abs(a - c) < .05 && (Math.abs(a - u) < .06 || Math.abs(a - u - T) < .06);
    for (const p of t.lay.wat) for (const r of p) for (let i = 0; i < r.length; i += 2) { const k = (i + 2) % r.length, ax = r[i], az = r[i + 1], bx = r[k], bz = r[k + 1], D = Math.hypot(bx - ax, bz - az); if (D < .04 || bord(ax, bx, t.ox) || bord(az, bz, t.oz)) continue; const nx = (bz - az) / D, nz = -(bx - ax) / D; if (this.cls((ax + bx) / 2 + nx * .7, (az + bz) / 2 + nz * .7) === 1) continue; peint([[ax, az, bx, bz, bx + nx * .72, bz + nz * .72, ax + nx * .72, az + nz * .72]], 3); }
    for (const p of t.lay.wat) peint(p, 2); for (const p of t.lay.road) peint(p, 1); for (const p of t.lay.road) for (const r of p) for (let i = 0; i < r.length; i += 2) { const k = (i + 2) % r.length, ax = r[i], az = r[i + 1], bx = r[k], bz = r[k + 1], D = Math.hypot(bx - ax, bz - az); if (D < .04 || bord(ax, bx, t.ox) || bord(az, bz, t.oz)) continue; const nx = (bz - az) / D * .28, nz = -(bx - ax) / D * .28; peint([[ax, az, bx, bz, bx + nx, bz + nz, ax + nx, az + nz]], 0); } t.fin = o;
  }
  _f(x, z) { const t = this.tile(x, z); if (!t) return 0; if (!t.fin) { const c = t.cls[clamp((z - t.oz) * 2 | 0, 0, 511) * 512 + clamp((x - t.ox) * 2 | 0, 0, 511)]; return c === 1 ? 1 : c === 3 ? 2 : 0; } const i = clamp((z - t.oz) * 8 | 0, 0, 2047) * 2048 + clamp((x - t.ox) * 8 | 0, 0, 2047); return t.fin[i >> 2] >> (i & 3) * 2 & 3; }
  cls(x, z) { const t = this.tile(x, z); if (!t) return 8; if (t.fin) { const f = this._f(x, z); if (f === 1) return 1; if (f === 2) return 3; const c = t.cls[clamp((z - t.oz) * 2 | 0, 0, 511) * 512 + clamp((x - t.ox) * 2 | 0, 0, 511)]; return c === 1 || c === 3 ? 8 : c; } return t.cls[clamp((z - t.oz) * 2 | 0, 0, 511) * 512 + clamp((x - t.ox) * 2 | 0, 0, 511)]; }
  /** Sol sous les pattes : chaussée plus basse que le trottoir, fond des canaux. */
  ground(x, z) { const h = this.h(x, z); if (x > 5000) return h + CURB; if (this._f(x, z) === 2) return h - DOWN - 1.9; const e = .0625, u = (x - e) * 8, v = (z - e) * 8, f = u - Math.floor(u), g = v - Math.floor(v), k = a => a === 1 ? 0 : a ? CURB + .16 : CURB, X = Math.floor(u) / 8 + e, Z = Math.floor(v) / 8 + e; return h + (k(this._f(X, Z)) * (1 - f) + k(this._f(X + .125, Z)) * f) * (1 - g) + (k(this._f(X, Z + .125)) * (1 - f) + k(this._f(X + .125, Z + .125)) * f) * g; }
}
export const lenOf = p => { let l = 0; for (let i = 2; i < p.length; i += 2) l += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return l; };
/** Position à la distance s le long d'une ligne brisée : [x, z, dx, dz]. */
export function along(p, s, o = []) { for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], l = Math.hypot(dx, dz) || 1e-6; if (s <= l || i === p.length - 2) { const k = clamp(s / l, 0, 1); o[0] = p[i - 2] + dx * k; o[1] = p[i - 1] + dz * k; o[2] = dx / l; o[3] = dz / l; return o; } s -= l; } return o; }
