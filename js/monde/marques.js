// Peinture au sol : couloirs de bus, pistes cyclables, lignes de voie, flèches, « 30 », places de parking et lignes de feu.
import * as THREE from 'three';
import { canvasTex, noiseTex } from '../util.js';
import { withBake } from '../engine.js';
import { along, lenOf } from './plan.js';

const fr = v => v - Math.floor(v), BUS = 0, VELO = 1, DROIT = 2, TOURNE = 3, TRENTE = 4, CHEVRON = 5, PLEIN = 6;
let MT = null;
/** Les pochoirs : huit cases de 256 px, blanc sur transparent. */
const pochoirs = () => canvasTex(1024, 512, c => {
  const at = (i, f) => { c.save(); c.translate(i % 4 * 256 + 128, (i >> 2) * 256 + 128); c.beginPath(); c.rect(-126, -126, 252, 252); c.clip(); f(); c.restore(); }; c.fillStyle = c.strokeStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineCap = 'butt';
  const mot = (t, w) => { c.font = '900 250px Arial, Helvetica, sans-serif'; const k = w / c.measureText(t).width; c.scale(k, 1.12); c.fillText(t, 0, 12); };
  at(BUS, () => mot('BUS', 236)); at(TRENTE, () => mot('30', 214));
  at(VELO, () => { c.lineWidth = 15; for (const x of [-62, 62]) { c.beginPath(); c.arc(x, 48, 42, 0, 7); c.stroke(); } c.lineWidth = 14; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-62, 48); c.lineTo(-30, -30); c.lineTo(38, -30); c.lineTo(-4, 48); c.lineTo(-62, 48); c.moveTo(-4, 48); c.lineTo(-36, -48); c.moveTo(62, 48); c.lineTo(30, -62); c.lineTo(58, -70); c.stroke(); c.fillRect(-60, -62, 44, 14); });
  const tete = (x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, -62); c.lineTo(44, 14); c.lineTo(-44, 14); c.fill(); c.restore(); };
  at(DROIT, () => { c.fillRect(-14, -50, 28, 172); tete(0, -62, 0); }); at(TOURNE, () => { c.fillRect(-46, -40, 26, 162); c.save(); c.translate(-33, 0); c.scale(.72, .9); tete(0, -72, 0); c.restore(); c.fillRect(-46, 18, 92, 24); c.save(); c.scale(.9, .72); tete(64, 42, Math.PI / 2); c.restore(); });
  at(CHEVRON, () => { for (const y of [-52, 34]) { c.beginPath(); c.moveTo(0, y - 44); c.lineTo(92, y + 34); c.lineTo(92, y + 72); c.lineTo(0, y - 6); c.lineTo(-92, y + 72); c.lineTo(-92, y + 34); c.fill(); } }); at(PLEIN, () => c.fillRect(-128, -128, 256, 256));
}, { linear: true });
const mat = () => MT ||= withBake(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, envMapIntensity: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -5 }), { key: 'pochoir', uniforms: { tN: { value: noiseTex }, tG: { value: pochoirs() } }, vpars: 'attribute vec2 aB;varying vec2 vB;', vert: 'vB=aB;', fpars: 'uniform sampler2D tN,tG;varying vec2 vB;',
  color: `{float d=distance(cameraPosition,vW),us=texture2D(tN,vW.xz*.83).g*.5+texture2D(tN,vW.xz*.19).r*.35+texture2D(tN,vW.zx*3.1).b*.25;float a=texture2D(tG,vB).a*step(.5,texture2D(tG,vB).a+.04);if(a<.45||us<mix(.44,.36,smoothstep(12.,45.,d)))discard;diffuseColor.rgb*=.62+.46*us;}` });
const BL = new THREE.Color('#c4c4be'), VERT = new THREE.Color('#2f6b4a'), JAUNE = new THREE.Color('#c8a22a');

/** Peint les rues d'une tuile. Quads : la classe de sol.js. */
export function* marques(P, t, Quads, G) {
  const Q = new Quads(), e = [], deg = new Map(); let n = 0; for (const r of t.roads) for (const k of [r.a, r.b]) deg.set(k, (deg.get(k) || 0) + 1);
  // une case peinte : milieu (x, z), sens de la marche (dx, dz), largeur, longueur
  const case_ = (i, x, z, dx, dz, w, l, col = BL, y = .014) => { const rx = -dz * w / 2, rz = dx * w / 2, fx = dx * l / 2, fz = dz * l / 2, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + rx * a + fx * b, z + rz * a + fz * b]); if (C.some(p => P.cls(p[0], p[1]) !== 1)) return false; Q.add(...C.map(p => [p[0], P.h(p[0], p[1]) + y, p[1]]), [0, 1, 0], col); const u = i % 4 / 4, v = 1 - (i >> 2) / 2, m = i === PLEIN ? .06 : .003; Q.b.push(u + m, v - .5 + m, u + .25 - m, v - .5 + m, u + .25 - m, v - m, u + m, v - m); return true; };
  const pres = (x, z, d) => t.cross.some(c => Math.hypot(c[0] - x, c[1] - z) < d);
  for (const r of t.roads) {
    if (r.c > 6 || r.hw < 2.2) continue; const L = lenOf(r.p), m0 = deg.get(r.a) > 2 ? 7 : 1.2, m1 = deg.get(r.b) > 2 ? 7 : 1.2, H = r.hw, h = fr(r.a * .618 + r.b * .377); if (L < 9) continue;
    const en = (s, off) => { along(r.p, s, e); return [e[0] - e[3] * off, e[1] + e[2] * off, e[2], e[3]]; }, pose = (i, s, off, w, l, col, y) => { const [x, z, dx, dz] = en(s, off); return !pres(x, z, 3.2 + l / 2) && case_(i, x, z, dx, dz, w, l, col, y); };
    const ligne = (off, w, plein, vide, col) => { const pas = plein + vide; for (let s = m0 + plein / 2 + (vide ? h * pas : 0); s < L - m1 - plein / 2; s += pas) { const [x, z, dx, dz] = en(s, off); if (!pres(x, z, 2.6)) case_(PLEIN, x, z, dx, dz, w, plein + (vide ? 0 : .05), col); } };
    if (r.c <= 2 && H > 4.6) { // grande avenue : piste cyclable à droite, couloir de bus, voies
      const pi = H - 1.75, bu = pi - 3.25; ligne(pi, .16, 3, 0); ligne(bu, .24, 3, 0); if (bu > -H + 4.5) ligne((bu - H) / 2, .13, 3, 5);
      for (let s = m0 + 5 + h * 9; s < L - m1 - 4; s += 27) { if (pose(PLEIN, s, H - .92, 1.35, 3.2, VERT, .012)) { pose(VELO, s - .55, H - .92, 1.02, 1.55, BL, .017); pose(CHEVRON, s + .9, H - .92, .9, 1.1, BL, .017); } }
      for (let s = m0 + 11 + h * 20; s < L - m1 - 5; s += 46) pose(BUS, s, pi - 1.62, 2.3, 3.6); if (L > 34) for (const o of [(bu - H) * .25 + bu * .5, (bu - H) * .75 - bu * .0]) if (o > -H + 1 && o < bu - .8) pose(DROIT, L - m1 - 12, o, 1.1, 4.4);
    } else if (r.c <= 4 && H > 3.4) { // rue passante : stationnement, vélos dans la voie, flèche avant le carrefour
      for (const sd of H > 3.3 ? [-1, 1] : [1]) for (let s = Math.max(m0, 5.4); s < L - Math.max(m1, 5); s += 5.2) { pose(PLEIN, s, sd * (H - 2.02), .55, .1); pose(PLEIN, s, sd * (H - 1.1), 1.7, .1); }
      for (let s = m0 + 8 + h * 14; s < L - m1 - 4; s += 38) { pose(VELO, s, Math.max(.9, H - 2.75), .95, 1.5); pose(CHEVRON, s + 1.7, Math.max(.9, H - 2.75), .8, 1); } if (L > 40 && h > .35) pose(h > .7 ? TOURNE : DROIT, L - m1 - 10, H > 3.8 ? 1.4 : 0, 1.05, 4.2);
    } else { if (L > 26 && h < .6 && H > 2.4) pose(TRENTE, m0 + 6, 0, 1.7, 2.6); for (let s = m0 + 16 + h * 12; s < L - m1 - 4; s += 44) { pose(VELO, s, .5, .9, 1.45); pose(CHEVRON, s + 1.6, .5, .75, .95); } }
    // zone de livraison : le cadre jaune, de temps en temps
    if (r.c >= 3 && r.c <= 5 && h > .55 && L > 45) { const s = L * .5, o = H - 1.05; for (const d of [-4.4, 4.4]) pose(PLEIN, s + d, o, 1.8, .12, JAUNE, .018); for (let d = -3.9; d < 4; d += 1.3) pose(PLEIN, s + d, o - .9, .12, .8, JAUNE, .018); }
    if (++n % 24 === 0) yield;
  }
  // l'effet des feux : une ligne pointillée en travers, juste avant le passage piéton, du côté où l'on arrive
  for (const [x, z, a, w] of t.cross) { if (!t.sig.some(s => Math.hypot(s[0] - x, s[1] - z) < 9)) continue; const q = a / 256 * Math.PI * 2, dx = Math.sin(q), dz = Math.cos(q), h = w / 10; for (const sd of [1, -1]) for (let u = .45; u < h - .2; u += .9) case_(PLEIN, x - dx * sd * 2.35 - dz * sd * u, z - dz * sd * 2.35 + dx * sd * u, dx, dz, .5, .3); }
  const o = Q.mesh(mat()); if (o) { o.renderOrder = 1; G.add(o); } t.nm = Q.i.length / 6;
}
