// Fenêtre glissante de 320 m autour des chats : hauteur, nature du sol et lumière des réverbères, relues par toutes les matières.
// Les textures se répètent : une case qui sort d'un côté laisse sa place à celle qui entre de l'autre.
import * as THREE from 'three';
import { bakeU } from '../engine.js';
import { clamp, smooth } from '../util.js';
import { CURB } from './plan.js';
export const N = 400, CELL = .8, ST = 64, W = N * CELL;
const md = (a, n) => ((a % n) + n) % n;
export class Fen {
  constructor(P, r) {
    this.P = P; this.cell = CELL; const n = N * N; this.H = new Float32Array(n); this.path = new Float32Array(n); this.rock = new Float32Array(n); this.ao = new Float32Array(n); this.bake = new Float32Array(n * 3); this.m8 = new Uint8Array(n * 4); this.b8 = new Uint8Array(n * 4);
    const ok = r.extensions.has('OES_texture_float_linear'), mk = (d, f, t, l = 1) => { const x = new THREE.DataTexture(d, N, N, f, t); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.magFilter = x.minFilter = l ? THREE.LinearFilter : THREE.NearestFilter; x.needsUpdate = true; return x; }; this.tH = mk(this.H, THREE.RedFormat, THREE.FloatType, ok); this.tMask = mk(this.m8, THREE.RGBAFormat, THREE.UnsignedByteType); this.tBake = mk(this.b8, THREE.RGBAFormat, THREE.UnsignedByteType); this.ext = new THREE.Vector4(-CELL / 2, -CELL / 2, W, W); this.x0 = this.z0 = 0; this.w = this.d = W;
  }
  use() { bakeU.tBake.value = this.tBake; bakeU.tH.value = this.tH; bakeU.uExt.value.copy(this.ext); }
  k(i, j) { return md(j, N) * N + md(i, N); }
  at(A, x, z) { const u = x / CELL, v = z / CELL, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j; return (A[this.k(i, j)] * (1 - f) + A[this.k(i + 1, j)] * f) * (1 - g) + (A[this.k(i, j + 1)] * (1 - f) + A[this.k(i + 1, j + 1)] * f) * g; }
  h(x, z) { return this.P.ground(x, z); }
  slope(x, z) { const e = .5; return Math.hypot(this.P.h(x + e, z) - this.P.h(x - e, z), this.P.h(x, z + e) - this.P.h(x, z - e)); }
  each(x, z, r, f) { for (let j = Math.floor((z - r) / CELL); j <= (z + r) / CELL; j++) for (let i = Math.floor((x - r) / CELL); i <= (x + r) / CELL; i++) { const d = Math.hypot(i * CELL - x, j * CELL - z); if (d < r) f(this.k(i, j), d); } }
  light(x, y, z, r, color, k = 1) { this.lit(-1e9, -1e9, 1e9, x, y, z, r, color, k); }
  lit(X, Z, S, x, y, z, r, color, k) { const c = new THREE.Color(color); for (let j = Math.max(Math.ceil(Z / CELL), Math.floor((z - r) / CELL)); j <= (z + r) / CELL && j * CELL < Z + S; j++) for (let i = Math.max(Math.ceil(X / CELL), Math.floor((x - r) / CELL)); i <= (x + r) / CELL && i * CELL < X + S; i++) { const d = Math.hypot(i * CELL - x, j * CELL - z); if (d > r) continue; const q = this.k(i, j), dy = y - this.H[q]; if (dy < -1) continue; const D = Math.hypot(d, Math.max(dy, .6)), a = k * 9 * (Math.max(dy, .6) / D) / (D * D + 1.5) * (1 - smooth(r * .55, r, d)); this.bake[q * 3] += c.r * a; this.bake[q * 3 + 1] += c.g * a; this.bake[q * 3 + 2] += c.b * a; } }
  /** Remplit la case de 64 m qui commence en (X, Z) : lampes = [[x, y, z, rayon, couleur, force]…], arbres = [[x, z, rayon]…]. */
  *fill(X, Z, lamps, trees) {
    const P = this.P, t = P.tile(X + 1, Z + 1), i0 = Math.ceil(X / CELL), j0 = Math.ceil(Z / CELL), i1 = Math.ceil((X + ST) / CELL), j1 = Math.ceil((Z + ST) / CELL); this.busy = (this.busy || 0) + 1;
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const x = i * CELL, z = j * CELL, q = this.k(i, j), c = t ? t.cls[clamp((z - t.oz) * 2 | 0, 0, 511) * 512 + clamp((x - t.ox) * 2 | 0, 0, 511)] : 8; this.H[q] = P.h(x, z) + (c === 1 ? 0 : c === 3 ? -3 : CURB); this.path[q] = c === 1 ? 1 : c === 6 ? 0 : .55; this.rock[q] = 0; this.ao[q] = 0; this.bake[q * 3] = this.bake[q * 3 + 1] = this.bake[q * 3 + 2] = 0; } yield;
    for (const [x, z, r] of trees) for (let j = Math.max(j0, Math.floor((z - r) / CELL)); j < j1 && j * CELL < z + r; j++) for (let i = Math.max(i0, Math.floor((x - r) / CELL)); i < i1 && i * CELL < x + r; i++) { const d = Math.hypot(i * CELL - x, j * CELL - z) / r; if (d < 1) { const q = this.k(i, j); this.ao[q] = Math.max(this.ao[q], .75 * (1 - d)); } } yield;
    let n = 0; for (const [x, y, z, r, c, k] of lamps) { this.lit(X, Z, ST, x, y, z, r, c, k); if (++n % 12 === 0) yield; }
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const q = this.k(i, j), m = q * 4; this.m8[m] = clamp(this.path[q]) * 255; this.m8[m + 1] = 0; this.m8[m + 2] = clamp(this.ao[q]) * 255; this.m8[m + 3] = 255; for (let c = 0; c < 3; c++) this.b8[m + c] = clamp(this.bake[q * 3 + c] / 4) * 255; this.b8[m + 3] = 255; }
    this.busy--; this.tH.needsUpdate = this.tMask.needsUpdate = this.tBake.needsUpdate = true;
  }
}
