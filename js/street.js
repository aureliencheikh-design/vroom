// Mobilier de rue : voitures, scooters, vélos, réverbères, colonne Morris, fontaine Wallace, potelets, bacs, cartons, pigeons.
// Voitures, deux-roues, lanternes et petits objets d'après bike-lisbon (© 2026 drcollect, licence MIT, voir LICENCES.txt).
import * as THREE from 'three';
import { TAU, U } from './util.js';
import { G, mat, signTex, sign } from './build.js';
import { cars, carsFar } from './lib/cars.js';
import { moto, cycle, wheelie, eco, carton, cabinet, meter, lampPost, scaffold, sign as roadSign, pigeon, parasol } from './lib/clutter.js';
import { vehicleMaterial } from './lib/vehiclemat.js';
import { clutterMaterial, pictures, CELL } from './lib/cluttermat.js';

let cm = null; const cmat = () => cm ||= clutterMaterial({ value: pictures() }); const geo = {}, make = {
  ...Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => ['car' + i, [() => cars(i)[0], () => carsFar(i)[0], 'v', 26]])),
  ...Object.fromEntries([0, 1, 2, 3].map(i => ['moto' + i, [() => moto(i), () => moto(i, true), 'v', 18]])), bike: [() => cycle(), () => cycle(true), 'v', 16],
  lamp: [() => lampPost(), () => lampPost(true), 'c', 22], wheelie: [() => wheelie(), () => wheelie(true), 'c', 16], eco0: [() => eco(0), () => eco(0, true), 'c', 20], eco1: [() => eco(1), () => eco(1, true), 'c', 20], eco2: [() => eco(2), () => eco(2, true), 'c', 20],
  ...Object.fromEntries([0, 1, 2, 3, 4].map(i => ['carton' + i, [() => carton(i), null, 'c', 40]])), ...Object.fromEntries([0, 1, 2, 3].map(i => ['cabinet' + i, [() => cabinet(i), null, 'c', 60]])), meter: [() => meter(), null, 'c', 60], scaffold0: [() => scaffold(0), null, 'c', 90], scaffold1: [() => scaffold(1), null, 'c', 90], parasol: [() => parasol(), null, 'c', 90],
  ...Object.fromEntries([0, 1, 2, 3, 4].map(i => ['sign' + i, [() => roadSign(i), null, 'c', 60]])),
};
const G_ = k => geo[k] ||= (() => { const [a, b] = make[k]; return [a(), b ? b() : null]; })();
export { CELL };
export class Kit {
  constructor(parent, ph) { this.parent = parent; this.ph = ph; this.by = {}; }
  /** o : color (peinture), cell (image : [colonne, rangée]), s (échelle) */
  add(k, x, y, z, ry = 0, o = {}) { if (this.ph && !o.libre) this.ph.pied([G_(k)[0]], x, y, z, ry, o.s || 1); (this.by[k] ||= []).push([mat(x, y, z, ry, o.s || 1), o]); return this; }
  build(cell = 34) {
    for (const k in this.by) { const zones = {}; for (const e of this.by[k]) (zones[Math.floor(e[0].elements[12] / cell) + '|' + Math.floor(e[0].elements[14] / cell)] ||= []).push(e); for (const z in zones) this.parent.add(group(k, zones[z])); } this.by = {};
  }
}
function inst(g, k, L, inv) {
  g = g.clone(); const v = make[k][2] === 'v', o = new THREE.InstancedMesh(g, v ? vehicleMaterial() : cmat(), L.length), c = new THREE.Color(), ex = new Float32Array(L.length * 2);
  L.forEach(([m, q], i) => { o.setMatrixAt(i, inv ? inv.clone().multiply(m) : m); o.setColorAt(i, c.set(q.color || '#ffffff')); if (!v) ex.set(q.cell || [0, 0], i * 2); }); if (v) { const a = new THREE.InstancedBufferAttribute(new Float32Array(L.length), 1); g.setAttribute('aSpin', a); o.spin = a; } else g.setAttribute('aCell', new THREE.InstancedBufferAttribute(ex, 2)); o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); return o;
}
function group(k, L) { const c = new THREE.Vector3(); L.forEach(([m]) => c.add(new THREE.Vector3().setFromMatrixPosition(m))); c.divideScalar(L.length); const inv = new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z), lod = new THREE.LOD(), [n, f] = G_(k); lod.position.copy(c); lod.addLevel(inst(n, k, L, inv), 0); if (f) lod.addLevel(inst(f, k, L, inv), make[k][3]); else lod.addLevel(new THREE.Object3D(), make[k][3] + 20); return lod; }
/** n exemplaires d'un même objet, déplacés librement à chaque image. */
export function troupe(k, n, colors) { const o = inst(G_(k)[0], k, Array.from({ length: n }, (_, i) => [new THREE.Matrix4().makeScale(0, 0, 0), { color: colors[i % colors.length] }])); o.frustumCulled = false; return o; }
/** Une voiture qui roule : lod avec .spin(angle) pour faire tourner les roues. */
export function movingCar(i, color) { const l = group('car' + i, [[mat(0, 0, 0), { color }]]); l.spin = a => { for (const e of l.levels) if (e.object.spin) { e.object.spin.array[0] = 100 + (a % TAU + TAU) % TAU + .001; e.object.spin.needsUpdate = true; } }; return l; }

// ---- pièces parisiennes
const lathe = (pts, seg = 20) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const potG = lathe([[.055, 0], [.055, .05], [.038, .07], [.036, .78], [.05, .8], [.05, .84], [.034, .86], [.05, .9], [.058, .95], [.05, 1], [.02, 1.02], [0, 1.02]], 12);
export const potelet = (B, x, y, z) => B.add('metal', potG, mat(x, y, z), '#3b3a30');
export function morris(B, parent, x, y, z, ry = 0) {
  const c = '#1f3b30'; B.add('metal', lathe([[.72, 0], [.72, .22], [.66, .26], [.66, .4], [.7, .43], [.7, .48], [.64, .5], [.64, .52]], 28), mat(x, y, z), c); B.add('metal', lathe([[.64, 2.86], [.78, 2.9], [.82, 2.98], [.78, 3.06], [.7, 3.08], [.7, 3.2], [.86, 3.24], [.9, 3.3], [.8, 3.38], [.62, 3.56], [.4, 3.78], [.2, 3.92], [.1, 4], [.08, 4.1], [.13, 4.18], [.06, 4.3], [0, 4.42]], 28), mat(x, y, z), c);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; B.add('metal', G.taper, mat(x + Math.cos(a) * .8, y + 3.14, z + Math.sin(a) * .8, -a, .05, .26, .05), c); }
  const t = signTex('', { w: 2048, h: 1060, extra: (g, w, h) => { const P = [['CIRQUE D’HIVER', '#8c1c24', '#f6d98a', 'Les Chats Volants', 0], ['L’ÉTÉ DES TOITS', '#1d3a5c', '#f2e6cf', 'un film de zinc et de lune', 1], ['BAL DU 19ᵉ', '#d9a02c', '#2a1a14', 'canal de l’Ourcq, minuit', 2], ['LE FANTÔME DU PARC', '#20382c', '#e6e0c4', 'théâtre de la Villette', 3]]; P.forEach(([T, bg, fg, S, k], i) => { const X = i * w / 4; g.fillStyle = '#e9e2d0'; g.fillRect(X, 0, w / 4, h); g.save(); g.beginPath(); g.rect(X + 14, 14, w / 4 - 28, h - 28); g.clip(); g.fillStyle = bg; g.fillRect(X, 0, w / 4, h); g.fillStyle = fg; g.strokeStyle = fg; const cx = X + w / 8, cy = 430; if (k === 0) { for (let r = 0; r < 16; r++) { g.globalAlpha = r % 2 ? .22 : .06; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 700, r / 16 * TAU, (r + 1) / 16 * TAU); g.fill(); } g.globalAlpha = 1; cat(g, cx - 70, cy + 20, 1.5, -.4); cat(g, cx + 90, cy - 110, 1.2, .5); } if (k === 1) { g.beginPath(); g.arc(cx + 60, 250, 90, 0, TAU); g.fill(); g.fillStyle = '#0f2036'; for (let r = 0; r < 5; r++) { g.beginPath(); g.moveTo(X, 560 + r * 22); g.lineTo(X + 90 + r * 80, 430 + r * 30); g.lineTo(X + 200 + r * 90, 620); g.lineTo(X, 720); g.fill(); } g.fillRect(X, 600, w / 4, 160); cat(g, cx - 40, 520, 1.3, 0); } if (k === 2) { for (let r = 0; r < 9; r++) { g.globalAlpha = .9; g.beginPath(); g.arc(cx + Math.cos(r * .7) * 150, cy + Math.sin(r * .7) * 150, 26 + r * 3, 0, TAU); r % 2 ? g.fill() : (g.lineWidth = 8, g.stroke()); } g.font = '700 210px Georgia'; g.textAlign = 'center'; g.fillText('♪', cx, cy + 70); } if (k === 3) { g.globalAlpha = .85; g.beginPath(); g.arc(cx, cy - 60, 110, Math.PI, 0); g.lineTo(cx + 110, cy + 190); for (let r = 0; r < 6; r++) g.lineTo(cx + 110 - (r + .5) * 36.6, cy + (r % 2 ? 190 : 140)); g.lineTo(cx - 110, cy + 190); g.fill(); g.fillStyle = bg; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 40, cy - 60, 17, 26, 0, 0, TAU); g.fill(); } g.globalAlpha = 1; } g.fillStyle = fg; g.textAlign = 'center'; g.font = '700 62px "Josefin Sans",Georgia,serif'; g.fillText(T, cx, 120, w / 4 - 60); g.font = 'italic 34px Georgia,serif'; g.fillText(S, cx, h - 130, w / 4 - 60); g.font = '700 30px Arial,sans-serif'; g.fillText('TOUS LES SOIRS', cx, h - 76); g.restore(); }); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .06})`; g.fillRect(Math.random() * w, 0, 2 + Math.random() * 7, h); } } });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(.645, .645, 2.36, 40, 1, true), new THREE.MeshStandardMaterial({ map: t, roughness: .6, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .12 })); m.position.set(x, y + 1.7, z); m.rotation.y = ry; m.castShadow = true; parent.add(m);
}
function cat(g, x, y, s, r) { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); g.beginPath(); g.ellipse(0, 20, 34, 52, 0, 0, TAU); g.arc(0, -44, 28, 0, TAU); g.moveTo(-27, -52); g.lineTo(-24, -92); g.lineTo(-4, -70); g.moveTo(27, -52); g.lineTo(24, -92); g.lineTo(4, -70); g.fill(); g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(24, 62); g.quadraticCurveTo(80, 60, 62, 6); g.stroke(); g.restore(); }
export function wallace(B, x, y, z) {
  const c = '#1f4634'; B.add('stone', G.cyl, mat(x, y + .06, z, 0, .72, .12, .72), '#8d8474'); B.add('metal', lathe([[.5, .12], [.5, .22], [.44, .26], [.42, .5], [.34, .58], [.3, .72], [.3, 1.12], [.38, 1.18], [.44, 1.24], [.44, 1.3], [.2, 1.32]], 8), mat(x, y, z, .39), c);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78, X = x + Math.cos(a) * .3, Z = z + Math.sin(a) * .3; B.add('metal', lathe([[.03, 0], [.11, .02], [.1, .1], [.085, .32], [.1, .5], [.075, .62], [.09, .74], [.05, .8], [.06, .86], [.07, .93], [.05, 1], [.09, 1.04], [.1, 1.08]], 10), mat(X, y + 1.3, Z), c); B.rod('metal', [X, y + 1.9, Z], [x + Math.cos(a) * .22, y + 2.25, z + Math.sin(a) * .22], .028, c); }
  B.add('metal', lathe([[.44, 2.36], [.5, 2.4], [.5, 2.46], [.42, 2.5], [.38, 2.62], [.26, 2.76], [.12, 2.84], [.07, 2.9], [.1, 2.96], [.05, 3.04], [0, 3.16]], 24), mat(x, y, z), c); B.add('metal', G.cyl, mat(x, y + 1.36, z, 0, .4, .05, .4), c);
}
export const PIGEONS = { geo: () => [0, 1, 2, 3, 4].map(i => pigeon(i)), mat: () => cmat() };
/** Un vol de pigeons : ils picorent, puis s'envolent quand un chat arrive trop près. */
export class Flock {
  constructor(parent, spots, o = {}) { // spots : [x, y, z, nombre]
    this.b = []; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (const [x, y, z, n] of spots) for (let i = 0; i < n; i++) { const a = r() * TAU, q = Math.sqrt(r()) * (1 + n * .16); this.b.push({ hx: x + Math.cos(a) * q, hy: y, hz: z + Math.sin(a) * q, x: x + Math.cos(a) * q, y, z: z + Math.sin(a) * q, yaw: r() * TAU, t: r() * 4, st: 0, p: r() * 9, k: r(), vx: 0, vy: 0, vz: 0 }); }
    this.m = PIGEONS.geo().map(g => { g.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(this.b.length * 2), 2)); const m = new THREE.InstancedMesh(g, cmat(), this.b.length); m.count = 0; m.frustumCulled = false; m.castShadow = true; parent.add(m); return m; }); this.ground = o.ground; this.onFly = null;
  }
  update(dt, t, who) {
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), S = new THREE.Vector3(); this.m.forEach(m => m.count = 0);
    for (const b of this.b) { let near = 99, nx = 0, nz = 0; for (const c of who) { const d = Math.hypot(c.pos.x - b.x, c.pos.z - b.z), run = 1.1 + Math.min(1.6, (c.speed || 0) * .35); if (d / run < near) { near = d / run; nx = b.x - c.pos.x; nz = b.z - c.pos.z; } } let pose = 0, pitch = 0; b.t -= dt;
      if (b.st === 0) { if (near < 1.15) { b.st = 1; const l = Math.hypot(nx, nz) || 1, sp = 3 + b.k * 2.4, a = (b.k - .5) * 1.4; b.vx = (nx * Math.cos(a) - nz * Math.sin(a)) / l * sp; b.vz = (nx * Math.sin(a) + nz * Math.cos(a)) / l * sp; b.vy = 2.6 + b.k * 1.8; b.t = 7 + b.k * 9; this.onFly?.(b); } else { if (b.t < 0) { b.t = .4 + (b.p = (b.p * 7.31 + 1.7) % 9) * .35; b.go = b.p > 5.5 ? 1 : 0; if (b.go) b.yaw += (b.p - 7) * .9; } if (b.go && b.t > 0) { b.x -= Math.sin(b.yaw) * dt * .22; b.z -= Math.cos(b.yaw) * dt * .22; if (Math.hypot(b.x - b.hx, b.z - b.hz) > 1.2) { b.yaw = Math.atan2(b.x - b.hx, b.z - b.hz); } b.bob = Math.sin(t * 16 + b.k * 9) * .3; } pose = b.go ? 0 : Math.sin(t * (4 + b.k * 3) + b.k * 20) > .15 ? 1 : 0; if (this.ground) b.y = this.ground(b.x, b.z); } }
      else if (b.st === 1) { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vy = Math.max(.3, b.vy - dt * 1.1); b.yaw = Math.atan2(-b.vx, -b.vz); pose = 2 + [0, 1, 2, 1][Math.floor(t * 34 + b.k * 9) % 4]; pitch = .35; if (b.t < 0) { b.st = 2; b.t = 3; b.x = b.hx - b.vx * 4; b.z = b.hz - b.vz * 4; b.y = b.hy + 12; b.ox = b.x; b.oz = b.z; } else if (b.y - b.hy > 26) b.hide = 1; }
      else { b.hide = 0; if (near > 3 || b.t < 2.6) b.t -= 0; else b.t += dt; const u = 1 - Math.max(0, b.t) / 3, e = u * u * (3 - 2 * u); b.x = b.ox + (b.hx - b.ox) * e; b.z = b.oz + (b.hz - b.oz) * e; b.y = b.hy + 12 * (1 - e) ** 1.6; b.yaw = Math.atan2(b.ox - b.hx, b.oz - b.hz); pose = 2 + [0, 1, 2, 1][Math.floor(t * (u > .8 ? 34 : 16) + b.k * 9) % 4]; pitch = u > .8 ? .5 : -.1; if (b.t <= 0) { b.st = 0; b.t = 1; } }
      if (b.hide) continue; E.set(pitch, b.yaw, 0); M.compose(V.set(b.x, b.y, b.z), Q.setFromEuler(E), S.setScalar(1.08 + b.k * .14)); const m = this.m[pose]; m.setMatrixAt(m.count++, M); }
    this.m.forEach(m => m.instanceMatrix.needsUpdate = true);
  }
}
