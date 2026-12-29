// Au pied des arbres de Paris : la grille en fonte, sa terre et ses feuilles mortes, posées sur la pente du trottoir et alignées sur la rangée.
import * as THREE from 'three';
import { rng, TAU, canvasTex } from '../util.js';
import { withBake } from '../engine.js';

const N = 512, dessin = bump => (c, s) => {
  const R = rng(77), h = s / 2, G = v => bump ? `rgb(${v},${v},${v})` : `rgb(${v * .2 + 6 | 0},${v * .2 + 7 | 0},${v * .19 + 7 | 0})`; c.fillStyle = G(200); c.fillRect(0, 0, s, s);
  if (!bump) for (let i = 0; i < 2600; i++) { const x = R() * s, y = R() * s, v = R(); c.fillStyle = v < .3 ? 'rgba(96,58,34,.16)' : v < .6 ? 'rgba(140,142,138,.10)' : 'rgba(0,0,0,.16)'; c.fillRect(x, y, 1 + R() * 5, 1 + R() * 5); }
  // cadre et jonction des quatre quarts
  c.strokeStyle = G(20); c.lineWidth = 5; c.strokeRect(9, 9, s - 18, s - 18); c.lineWidth = 3; c.beginPath(); c.moveTo(h, 0); c.lineTo(h, s); c.moveTo(0, h); c.lineTo(s, h); c.stroke();
  // fentes rayonnantes, en trois couronnes, coupées par le cadre
  c.save(); c.beginPath(); c.rect(24, 24, s - 48, s - 48); c.clip(); c.strokeStyle = G(0); c.lineCap = 'round';
  for (const [a, b, n, w] of [[.285, .365, 40, 8], [.392, .478, 56, 8.5], [.508, .60, 72, 9], [.63, .70, 88, 9]]) for (let i = 0; i < n; i++) { const t = (i + .5) / n * TAU; if (Math.abs(Math.sin(2 * t)) < .035) continue; c.lineWidth = w; c.beginPath(); c.moveTo(h + Math.cos(t) * a * s, h + Math.sin(t) * a * s); c.lineTo(h + Math.cos(t) * b * s, h + Math.sin(t) * b * s); c.stroke(); } c.restore();
  // terre au centre
  const r = s * .255; c.fillStyle = bump ? '#606060' : '#2b2018'; c.beginPath(); c.arc(h, h, r, 0, TAU); c.fill(); c.save(); c.clip(); for (let i = 0; i < 1500; i++) { const t = R() * TAU, d = Math.sqrt(R()) * r, v = R(); c.fillStyle = bump ? `rgba(${v * 255 | 0},${v * 255 | 0},${v * 255 | 0},.4)` : v < .5 ? 'rgba(18,12,8,.5)' : 'rgba(92,70,50,.42)'; c.beginPath(); c.arc(h + Math.cos(t) * d, h + Math.sin(t) * d, 1 + R() * 4, 0, TAU); c.fill(); }
  if (!bump) { const g = c.createRadialGradient(h, h, r * .35, h, h, r); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,.1)'); c.fillStyle = g; c.fillRect(0, 0, s, s); } c.restore(); c.strokeStyle = G(bump ? 255 : 235); c.lineWidth = 7; c.beginPath(); c.arc(h, h, r, 0, TAU); c.stroke();
  // feuilles mortes prises dans la fonte
  for (let i = 0; i < 46; i++) { const t = R() * TAU, d = (.15 + R() * .33) * s, x = h + Math.cos(t) * d, y = h + Math.sin(t) * d, q = 7 + R() * 8; c.save(); c.translate(x, y); c.rotate(R() * TAU); c.fillStyle = bump ? '#f0f0f0' : ['#8a4f1c', '#a8691f', '#6e3a18', '#b5852c', '#5c4322'][R() * 5 | 0]; c.beginPath(); c.moveTo(-q, 0); c.quadraticCurveTo(-q * .2, -q * .75, q, 0); c.quadraticCurveTo(-q * .2, q * .75, -q, 0); c.fill(); c.strokeStyle = 'rgba(30,16,6,.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-q, 0); c.lineTo(q, 0); c.stroke(); c.restore(); }
};
let MAT = null; const matiere = () => MAT ||= (() => { const m = canvasTex(N, N, dessin(0)), b = canvasTex(N, N, dessin(1), { linear: true }); return withBake(new THREE.MeshStandardMaterial({ map: m, bumpMap: b, bumpScale: 2.2, roughness: .72, metalness: .25, envMapIntensity: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), { key: 'grille' }); })();

/** Les grilles d'une case : arbres = [{ x, z }], voisins = tous les arbres alentour (pour l'alignement), poteaux = [x, z] à ne pas chevaucher. */
export function grilles(P, arbres, voisins, G3, poteaux = []) {
  const p = [], n = [], u = [], ix = [], K = 5, sol = (x, z) => { const c = P.cls(x, z); return c === 8 || c === 2; };
  for (const a of arbres) { if (!sol(a.x, a.z)) continue; let D = 16, dx = 1, dz = 0; for (const b of voisins) { const x = b.x - a.x, z = b.z - a.z, d = Math.hypot(x, z); if (d > 2.2 && d < D) { D = d; dx = x / d; dz = z / d; } }
    const L = [1.9, 1.6, 1.3, 1.1].find(L => { for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [1, 0], [-1, 0], [0, -1]]) { const s = i * L * .54, t = j * L * .54; if (!sol(a.x + dx * s - dz * t, a.z + dz * s + dx * t)) return false; } return !poteaux.some(([x, z]) => { const u = x - a.x, v = z - a.z; return Math.max(Math.abs(u * dx + v * dz), Math.abs(v * dx - u * dz)) < L / 2 + .24; }); }); if (!L) continue;
    const o = p.length / 3, h = (x, z) => P.ground(x, z) + .012, e = L / 2, gx = (h(a.x - e, a.z) - h(a.x + e, a.z)) / L, gz = (h(a.x, a.z - e) - h(a.x, a.z + e)) / L, l = Math.hypot(gx, 1, gz);
    for (let j = 0; j <= K; j++) for (let i = 0; i <= K; i++) { const s = (i / K - .5) * L, t = (j / K - .5) * L, x = a.x + dx * s - dz * t, z = a.z + dz * s + dx * t; p.push(x, h(x, z), z); n.push(gx / l, 1 / l, gz / l); u.push(i / K, j / K); }
    for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const q = o + j * (K + 1) + i, r = q + K + 1; ix.push(q, r, q + 1, q + 1, r, r + 1); } }
  if (!ix.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, matiere()); m.receiveShadow = true; m.matrixAutoUpdate = false; G3.add(m); return m;
}
