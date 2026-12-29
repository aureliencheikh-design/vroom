// Outils communs : hasard, bruit, maths, maillage organique (champ de distance -> surface), textures dessinées.
import * as THREE from 'three';

export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const TAU = Math.PI * 2;
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const PERM = (() => { const r = rng(1919), p = new Float32Array(65536); for (let i = 0; i < 65536; i++) p[i] = r(); return p; })();
const h2 = (x, y) => PERM[((x & 255) << 8) | (y & 255)];
export function noise(x, y) { // bruit de valeur lissé, 0..1
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(h2(xi, yi), h2(xi + 1, yi), u), lerp(h2(xi, yi + 1), h2(xi + 1, yi + 1), u), v);
}
export function fbm(x, y, o = 4) { let a = .5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; } return s / n; }
export function noise3(x, y, z) { return (noise(x + z * .71, y - z * .37) + noise(y + 31.4 + x * .13, z + 7.7) + noise(z - 11.2, x + 3.3 + y * .21)) / 3; }

// ---- Surface nets : transforme une fonction de distance en maillage lisse
export function sdfMesh(sdf, min, max, cell) {
  const nx = Math.ceil((max[0] - min[0]) / cell) + 1, ny = Math.ceil((max[1] - min[1]) / cell) + 1, nz = Math.ceil((max[2] - min[2]) / cell) + 1;
  const F = new Float32Array(nx * ny * nz), id = (x, y, z) => x + nx * (y + ny * z);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++)
    F[id(x, y, z)] = sdf(min[0] + x * cell, min[1] + y * cell, min[2] + z * cell);
  const V = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const f = new Array(8);
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    let m = 0; for (let i = 0; i < 8; i++) { f[i] = F[id(x + C[i][0], y + C[i][1], z + C[i][2])]; if (f[i] < 0) m |= 1 << i; }
    if (m === 0 || m === 255) continue;
    let px = 0, py = 0, pz = 0, n = 0;
    for (const [a, b] of E) if ((f[a] < 0) !== (f[b] < 0)) { const t = f[a] / (f[a] - f[b]); px += lerp(C[a][0], C[b][0], t); py += lerp(C[a][1], C[b][1], t); pz += lerp(C[a][2], C[b][2], t); n++; }
    V[id(x, y, z)] = pos.length / 3;
    pos.push(min[0] + (x + px / n) * cell, min[1] + (y + py / n) * cell, min[2] + (z + pz / n) * cell);
  }
  const quad = (a, b, c, d, flip) => flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d);
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const s = F[id(x, y, z)] < 0;
    if (s !== F[id(x + 1, y, z)] < 0) quad(V[id(x, y - 1, z - 1)], V[id(x, y, z - 1)], V[id(x, y, z)], V[id(x, y - 1, z)], !s);
    if (s !== F[id(x, y + 1, z)] < 0) quad(V[id(x - 1, y, z - 1)], V[id(x - 1, y, z)], V[id(x, y, z)], V[id(x, y, z - 1)], !s);
    if (s !== F[id(x, y, z + 1)] < 0) quad(V[id(x - 1, y - 1, z)], V[id(x, y - 1, z)], V[id(x, y, z)], V[id(x - 1, y, z)], !s);
  }
  const g = new THREE.BufferGeometry(), P = new Float32Array(pos), N = new Float32Array(pos.length), e = cell * .6;
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i], y = P[i + 1], z = P[i + 2];
    const a = sdf(x + e, y, z) - sdf(x - e, y, z), b = sdf(x, y + e, z) - sdf(x, y - e, z), c = sdf(x, y, z + e) - sdf(x, y, z - e), l = Math.hypot(a, b, c) || 1;
    N[i] = a / l; N[i + 1] = b / l; N[i + 2] = c / l;
  }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(idx);
  return g;
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
// Primitive : { a:[x,y,z], b:[x,y,z], r1, r2, k, bone, sx } (capsule à rayon variable)
export function primDist(p, x, y, z) {
  const s = p.sx || 1; const ax = p.a[0], bx = p.b[0] - ax, by = p.b[1] - p.a[1], bz = p.b[2] - p.a[2];
  const X = (x - ax) / s, Y = y - p.a[1], Z = z - p.a[2], L = bx * bx + by * by + bz * bz;
  const t = L ? clamp((X * bx + Y * by + Z * bz) / L) : 0;
  return (Math.hypot(X - bx * t, Y - by * t, Z - bz * t) - lerp(p.r1, p.r2, t)) * Math.min(1, s);
}
export const sdfOf = prims => (x, y, z) => { let d = 1e3; for (const p of prims) { const e = primDist(p, x, y, z); d = d > 1 ? e : smin(d, e, p.k || .02); } return d; };
export function primBounds(prims, pad) {
  const mn = [9e9, 9e9, 9e9], mx = [-9e9, -9e9, -9e9];
  for (const p of prims) for (const [q, r] of [[p.a, p.r1], [p.b, p.r2]]) for (let i = 0; i < 3; i++) { const R = r * (i ? 1 : Math.max(1, p.sx || 1)) + pad; mn[i] = Math.min(mn[i], q[i] - R); mx[i] = Math.max(mx[i], q[i] + R); }
  return [mn, mx];
}
export const P = (a, b, r1, r2, bone = 0, k = .02, sx) => ({ a, b, r1, r2, bone, k, sx });

// ---- Textures dessinées
export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// Texture de bruit répétable (RGB = trois fréquences) partagée par les shaders
export const noiseTex = (() => {
  const n = 256, d = new Uint8Array(n * n * 4), per = (x, y, p, s) => { // bruit périodique
    x *= p / n; y *= p / n; const xi = Math.floor(x), yi = Math.floor(y), u = smooth(0, 1, x - xi), v = smooth(0, 1, y - yi), q = (a, b) => h2(((a % p) + p) % p + s, ((b % p) + p) % p + s * 3);
    return lerp(lerp(q(xi, yi), q(xi + 1, yi), u), lerp(q(xi, yi + 1), q(xi + 1, yi + 1), u), v); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4, a = per(x, y, 8, 1) * .5 + per(x, y, 16, 2) * .25 + per(x, y, 32, 3) * .15 + per(x, y, 64, 4) * .1;
    d[i] = a * 255; d[i + 1] = (per(x, y, 32, 5) * .5 + per(x, y, 64, 6) * .3 + per(x, y, 128, 7) * .2) * 255; d[i + 2] = h2(x, y) * 255; d[i + 3] = (per(x, y, 4, 8) * .6 + per(x, y, 8, 9) * .4) * 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
})();
export const glowTex = canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.12, 'rgba(255,255,255,.55)'); g.addColorStop(.4, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
// Valeurs partagées par toutes les matières : temps, vent, pluie au sol, nuit (0..1), direction et couleur de la lumière principale, lumière du ciel
export const U = { time: { value: 0 }, wind: { value: 1 }, wet: { value: 1 }, night: { value: 0 }, sun: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: new THREE.Color(1, 1, 1) }, amb: { value: new THREE.Color(.4, .5, .7) }, lamp: { value: 1 } };
