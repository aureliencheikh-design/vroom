// Le Centquatre, côté rue Curial : pierre blonde et bandes de brique, grandes baies cintrées, porche au milieu et lettres blanches sur panneaux noirs.
// Proportions relevées sur des photos de rue Panoramax (2024 et 2025, référence visuelle seulement).
import * as THREE from 'three';
import { Batch, G } from '../build.js';
import { canvasTex } from '../util.js';
import { pan, extraMais } from '../residence.js';
const PIERRE = '#d3bf98', BRIQUE = '#a87256', SOCLE = '#8d6e4c', TAILLE = '#e0d2b2', FER = '#23272a', MOT = 'CENTQUAR';
/** Où commence la façade refaite, le long du mur (avant, c'est Le Curial), et où est le porche. */
export const DEBUT = 10.4, PORCHE = 44; const CAFE = [31.2, 40.8, 4.1], RA = 2.45, NA = 3.4;
export const est104 = (ax, az, bx, bz, L) => L > 68 && L < 76 && Math.abs(ax + 538) < 3 && Math.abs(az + 1255) < 3;
const M = {}, mats = () => {
  if (M.lettres) return M; const N = MOT.length;
  const T = canvasTex(1024, 176, (c, w, h) => { c.fillStyle = '#121314'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; [...MOT].forEach((l, i) => { const x = (i + .5) * w / N; c.save(); c.translate(x, h / 2 + 6); c.scale(.86, 1.18); c.font = '700 138px Jost,Futura,"Century Gothic",Arial,sans-serif'; c.fillStyle = '#f6f2e6'; c.fillText(l, 0, 0); c.restore(); c.fillStyle = '#121314'; for (const y of [.36, .4]) c.fillRect(i * w / N, h * y, w / N, 2.4); }); }); T.anisotropy = 8;
  M.lettres = new THREE.MeshStandardMaterial({ map: T, emissiveMap: T, emissive: '#fff4dc', emissiveIntensity: .28, roughness: .7 });
  const H = canvasTex(512, 640, (c, w, h) => { // la halle, vue depuis le porche : fermes de fonte, verrière, pavés, promeneurs
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#dfeaf0'); g.addColorStop(.45, '#f3e8cc'); g.addColorStop(.62, '#b89c74'); g.addColorStop(1, '#6b5b49'); c.fillStyle = g; c.fillRect(0, 0, w, h); const X = w / 2, Y = h * .58;
    c.fillStyle = '#c9b590'; c.beginPath(); c.moveTo(0, h * .1); c.lineTo(X - 34, Y - 62); c.lineTo(X - 34, Y + 8); c.lineTo(0, h * .92); c.fill(); c.beginPath(); c.moveTo(w, h * .1); c.lineTo(X + 34, Y - 62); c.lineTo(X + 34, Y + 8); c.lineTo(w, h * .92); c.fill();
    for (let i = 0; i < 7; i++) { const k = 1 / (1 + i * .75), a = X * 1.02 * k + 20, y0 = Y - h * .52 * k, yb = Y + h * .38 * k; c.strokeStyle = `rgba(40,48,52,${.95 - i * .08})`; c.lineWidth = 15 * k + 1.5; c.beginPath(); c.moveTo(X - a, yb); c.lineTo(X - a, y0 + a * .5); c.quadraticCurveTo(X - a, y0, X, y0 - a * .16); c.quadraticCurveTo(X + a, y0, X + a, y0 + a * .5); c.lineTo(X + a, yb); c.stroke(); }
    c.strokeStyle = 'rgba(60,70,76,.5)'; c.lineWidth = 2; for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(X + i * 7, Y - 74); c.lineTo(X + i * 90, 0); c.stroke(); }
    c.lineCap = 'round'; for (const [x, k, q] of [[214, 1, '#3a4656'], [231, .95, '#6a3a34'], [296, .72, '#4a4a3e'], [322, 1.2, '#2e3a34']]) { const y = Y + 26 * k; c.strokeStyle = '#2a2624'; c.lineWidth = 4 * k; for (const e of [-1, 1]) { c.beginPath(); c.moveTo(x, y - 14 * k); c.lineTo(x + e * 4 * k, y + 10 * k); c.stroke(); } c.strokeStyle = q; c.lineWidth = 10 * k; c.beginPath(); c.moveTo(x, y - 27 * k); c.lineTo(x, y - 14 * k); c.stroke(); c.fillStyle = '#c89a78'; c.beginPath(); c.arc(x, y - 36 * k, 4.2 * k, 0, 7); c.fill(); } });
  M.halle = new THREE.MeshStandardMaterial({ map: H, emissiveMap: H, emissive: '#ffffff', emissiveIntensity: .34, roughness: .9 });
  const P = canvasTex(1024, 128, (c, w, h) => { c.fillStyle = '#121314'; c.fillRect(0, 0, w, h); c.fillStyle = '#f6f2e6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '600 74px Jost,Futura,Arial,sans-serif'; c.fillText('LE CENTQUATRE', w * .4, h / 2 + 4, w * .66); c.font = '400 38px Jost,Futura,Arial,sans-serif'; c.fillText('lieu d’art, entrée libre', w * .855, h / 2 + 4, w * .25); }); P.anisotropy = 8;
  M.plaque = new THREE.MeshStandardMaterial({ map: P, emissiveMap: P, emissive: '#ffffff', emissiveIntensity: .35, roughness: .6 }); return Object.assign(M, extraMais());
};
/** La façade, posée devant le mur nu de l'immeuble. sol(u) : hauteur du trottoir au pied du mur, par rapport à y0. */
export function centquatre(ax, az, bx, bz, y0, H, sol, r) {
  const B = new Batch(1e9), f = pan(B, ax, az, bx, bz, y0, -1), L = f.L, g = new THREE.Group(), X = mats(), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, f.ry + Math.PI, 0)), un = new THREE.Vector3(1, 1, 1), ici = (u, y, n) => new THREE.Matrix4().compose(new THREE.Vector3(...f.at(u, y, n)), Q, un), loc = (x, y, z, a, w, h, d) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, a)), new THREE.Vector3(w, h, d));
  const mur = (a, b, c, d, m, q, n = .02, p = .1) => { if (b - a > .02 && d - c > .02) f.box(m, (a + b) / 2, (c + d) / 2, n, b - a, d - c, p, q); };
  const hc = CAFE[2] + sol(36);
  // un pan de mur percé par le café et par le porche
  const bande = (c, d, m, q, n, p) => { const y = (c + d) / 2, k = y < NA ? RA : y < NA + RA ? Math.sqrt(RA * RA - (y - NA) ** 2) : 0; let S = [[DEBUT, L]]; if (k) S = S.flatMap(([a, b]) => [[a, PORCHE - k], [PORCHE + k, b]]); if (c < hc - .06) S = S.flatMap(([a, b]) => b < CAFE[0] || a > CAFE[1] ? [[a, b]] : [[a, CAFE[0]], [CAFE[1], b]]); for (const [a, b] of S) mur(a, b, c, d, m, q, n, p); };
  bande(-1.6, 1.4, 'concrete', SOCLE, .02, .1); bande(1.4, Math.min(NA, hc), 'std', PIERRE); if (hc < NA) bande(hc, NA, 'std', PIERRE); for (let i = 0; i < 10; i++) bande(NA + i * .245, NA + (i + 1) * .245, 'std', PIERRE); mur(DEBUT, L, NA + 2.45, H, 'std', PIERRE);
  for (let y = 1.75; y < H - .7; y += .86) if (Math.abs(y - 7.5) > .4) bande(y, y + .24, 'std', BRIQUE, .026, .1);
  bande(1.36, 1.52, 'std', TAILLE, .03, .12); mur(DEBUT, L, 7.36, 7.64, 'std', TAILLE, .1, .24); mur(DEBUT, L, 7.64, 7.74, 'std', TAILLE, .14, .34); mur(DEBUT, L, H - .42, H - .1, 'std', TAILLE, .12, .3); mur(DEBUT, L, H - .1, H + .06, 'std', TAILLE, .22, .52); for (let u = DEBUT + .4; u < L; u += .85) f.box('std', u, H - .5, .16, .2, .2, .3, TAILLE);
  // baies cintrées de l'étage, à claveaux de brique et de pierre
  const arc = (m, u, y, n, w, hs, c, k = 1) => { const R = w / 2, s = new THREE.Shape(); s.moveTo(-R, 0); s.lineTo(R, 0); s.lineTo(R, hs); s.absarc(0, hs, R, 0, Math.PI); s.lineTo(-R, 0); const q = new THREE.ShapeGeometry(s, 14), v = q.attributes.uv, P = q.attributes.position; for (let i = 0; i < v.count; i++) v.setXY(i, P.getX(i) / w + .5, P.getY(i) / (hs + R)); B.add(m, q, ici(u, y, n), c || '#ffffff', k); };
  const claveaux = (u, y, R, n, N, e, p) => { const T = ici(u, y, n); for (let i = 0; i < N; i++) { const a = (i + .5) / N * Math.PI, q = R + e / 2; B.add('std', G.box, T.clone().multiply(loc(Math.cos(a) * q, Math.sin(a) * q, 0, a, e, Math.PI * (R + e * .6) / N, p)), i % 2 ? BRIQUE : TAILLE); } };
  const baie = u => { const w = 1.9, R = w / 2, y = 8.45, hs = H - 1.75 - y - R; arc('std', u, y - .02, .075, w + .1, hs, FER); arc('vitre', u, y, .08, w - .06, hs, '#2a343c'); if (r() < .5) arc('lum', u, y, .083, w - .1, hs, ['#ffdca8', '#ffe9c8', '#ffcf90'][r() * 3 | 0], .85); for (const x of [-.32, .32]) f.box('metal', u + x, y + hs / 2 + .3, .1, .05, hs + .7, .05, FER); for (let i = 1; i < 5; i++) f.box('metal', u, y + hs * i / 4, .1, w - .06, .05, .05, FER); claveaux(u, y + hs, R + .03, .07, 9, .34, .12); f.box('std', u, y - .1, .12, w + .5, .18, .26, TAILLE); };
  const U = []; for (let k = 0; k < 8; k++) U.push([PORCHE - 5.4 - k * 3.4, 'QUATRE'[k]]); for (let k = 0; k < 7; k++) U.push([PORCHE + 5.4 + k * 3.4, 'TNEC'[k]]); baie(PORCHE); baie(PORCHE - 2.7); baie(PORCHE + 2.7);
  for (const [u, l] of U) {
    if (u < DEBUT + 1.2 || u > L - 1.2) continue; baie(u); const y = sol(u), libre = u < CAFE[0] - 1 || u > CAFE[1] + 1;
    if (l) { const i = MOT.indexOf(l), q = new THREE.PlaneGeometry(1.8, 2.4), v = q.attributes.uv; for (let j = 0; j < 4; j++) v.setX(j, (i + v.getX(j)) / MOT.length); f.box('std', u, 6, .07, 1.9, 2.5, .06, '#121314'); B.add('lettres', q, ici(u, 6, .105)); }
    if (libre) { const porte = l && u % 2 > 1, b = porte ? y : 1.55, t = 4.2; f.box('metal', u, (b + t) / 2, .06, 1.62, t - b, .08, FER); f.plan('vitre', u, (b + t) / 2 + .02, .105, 1.46, t - b - .16, '#1e262c'); if (r() < .6) f.plan('lum', u, (b + t) / 2 + .02, .108, 1.44, t - b - .18, '#ffd9a0', .55); for (let i = -2; i <= 2; i++) f.box('metal', u + i * .3, (b + t) / 2, .115, .035, t - b - .1, .03, FER); f.box('metal', u, b + (t - b) * .68, .115, 1.5, .06, .035, FER); f.box('std', u, t + .16, .06, 2, .3, .14, TAILLE); }
  }
  // le porche : claveaux, piédroits, halle au fond et grille ouvragée
  const y = sol(PORCHE), bas = Math.min(0, y); arc('halle', PORCHE, bas, .03, RA * 2, NA - bas); claveaux(PORCHE, NA, RA - .02, .08, 17, .5, .16); for (const e of [-1, 1]) for (let i = 0, q = bas; q < NA; i++, q += .42) f.box('std', PORCHE + e * (RA + .2), Math.min(NA, q + .42) / 2 + q / 2, .07, i % 2 ? .62 : .46, Math.min(NA, q + .42) - q, .14, i % 2 ? BRIQUE : TAILLE);
  for (let i = -8; i <= 8; i++) { const x = i * .285, h = Math.min(2.5, NA - bas); f.box('metal', PORCHE + x, bas + h / 2, .09, .035, h, .035, FER); } for (const q of [.12, 1.2, 2.45]) f.box('metal', PORCHE, bas + q, .09, RA * 2 - .04, .06, .045, FER); f.box('metal', PORCHE, bas + 1.25, .1, .1, 2.5, .06, FER);
  f.box('std', PORCHE, 6.62, .08, 4.9, .66, .08, '#121314'); { const q = new THREE.PlaneGeometry(4.8, .6); B.add('plaque', q, ici(PORCHE, 6.62, .125)); } for (const e of [-1, 1]) { f.box('metal', PORCHE + e * 1.6, 7.1, .3, .05, .05, .5, FER); f.box('glow', PORCHE + e * 1.6, 7.06, .52, .16, .06, .16, '#ffe2b0', 1.6); }
  B.build(g, X); g.traverse(o => { if (o.isMesh) { if (o.material === X.lum || o.material === X.lettres || o.material === X.halle || o.material === X.plaque) o.castShadow = false; o.matrixAutoUpdate = false; } }); return g;
}
