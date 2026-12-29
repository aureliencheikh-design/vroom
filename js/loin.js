// Vu de loin, un décor n'a pas besoin de tous ses triangles : on en prépare des versions plus simples, calculées pendant le jeu, un petit bout à la fois.
import * as THREE from 'three';
const V = new THREE.Vector3(), PAS = [.003, .0045, .009]; // taille des cases, en part de la distance à laquelle chaque version sert
const DIST = [45, 110, 330];
const simple = o => o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && o.geometry?.index && o.geometry.index.count > 5400 && o.geometry.groups.length < 2 && !o.geometry.morphAttributes.position && o.geometry.attributes.position?.isBufferAttribute && !o.userData.loinNon;
/** Surface continue (rocher, colline) ou à arêtes vives (immeuble, colonne), où chaque face a ses propres sommets ? */
const continu = g => { const P = g.attributes.position, n = Math.min(P.count, 3000), u = new Set(); for (let i = 0; i < n; i++) u.add(P.getX(i).toFixed(3) + '|' + P.getY(i).toFixed(3) + '|' + P.getZ(i).toFixed(3)); return u.size / n > .93; };
/** Regroupe les sommets par petites cases et jette les triangles écrasés. Seul l'ordre de dessin change : les sommets restent partagés. */
export function* reduit(g, pas, lisse) {
  const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, I = g.index, n = P.count, to = new Uint32Array(n), M = new Map(), S = new Set();
  const b = g.boundingBox || (g.computeBoundingBox(), g.boundingBox), x0 = b.min.x, y0 = b.min.y, z0 = b.min.z, nx = Math.ceil((b.max.x - x0) / pas) + 2, ny = Math.ceil((b.max.y - y0) / pas) + 2;
  for (let i = 0; i < n; i++) { // surface continue : la case suffit ; arêtes vives : on garde aussi l'orientation et la couleur
    let k = Math.round((P.getX(i) - x0) / pas) + nx * (Math.round((P.getY(i) - y0) / pas) + ny * Math.round((P.getZ(i) - z0) / pas)); if (!lisse) k = k * 27 * 27 + (N ? Math.round(N.getX(i)) + 1 + 3 * (Math.round(N.getY(i)) + 1) + 9 * (Math.round(N.getZ(i)) + 1) : 0) + 27 * (C ? Math.round(C.getX(i) * 2) % 3 + 3 * (Math.round(C.getY(i) * 2) % 3) + 9 * (Math.round(C.getZ(i) * 2) % 3) : 0);
    const a = M.get(k); if (a === undefined) { M.set(k, i); to[i] = i; } else to[i] = a; if ((i & 2047) === 2047) yield; }
  const R = new Uint32Array(I.count); let m = 0; for (let i = 0; i < I.count; i += 3) { const a = to[I.getX(i)], c = to[I.getX(i + 1)], d = to[I.getX(i + 2)]; if (a !== c && c !== d && a !== d) { R[m++] = a; R[m++] = c; R[m++] = d; } if ((i / 3 & 4095) === 4095) yield; }
  return R.slice(0, m);
}
export class Loin {
  constructor(scene) { this.scene = scene; this.L = []; this.t = 0; this.vus = new WeakSet(); this.bias = 1; this.on = true; }
  chercher() { this.L = this.L.filter(e => !e.mort); this.scene.traverse(o => { if (this.vus.has(o) || !simple(o)) return; this.vus.add(o); const g = o.geometry; g.boundingSphere || g.computeBoundingSphere(); this.ajoute(o, g); }); }
  ajoute(o, g) { const e = { o, g, v: [g, null, null, null], n: 1, mort: false }; let fini = 0; e.fin = () => { if (fini) return; fini = 1; e.mort = true; for (const x of e.v) if (x) x.dispose(); }; g.addEventListener('dispose', e.fin); this.L.push(e); }
  /** Prépare la suite pendant `ms` millisecondes au plus. */
  travaille(ms) {
    const T = performance.now(); while (performance.now() - T < ms) {
      if (!this.job) { let b = null; for (const e of this.L) { if (e.mort || e.n > 3) continue; if (e.voulu >= e.n && (!b || e.g.index.count > b.g.index.count)) b = e; } if (!b) return; b.s ||= b.o.getWorldScale(V).x || 1; b.lisse ??= continu(b.g); this.job = { e: b, it: reduit(b.g, DIST[b.n - 1] * PAS[b.n - 1] * (b.lisse ? 1 : .4) / b.s, b.lisse) }; }
      const { e, it } = this.job; if (e.mort) { this.job = null; continue; } const r = it.next(); if (r.done) { this.job = null; const av = (e.v[e.n - 1] || e.g).index.count; if (r.value.length < av * .75 && r.value.length > 0) { const g = new THREE.BufferGeometry(); for (const k in e.g.attributes) g.setAttribute(k, e.g.attributes[k]); g.setIndex(new THREE.BufferAttribute(r.value, 1)); g.boundingSphere = e.g.boundingSphere; g.boundingBox = e.g.boundingBox; g.userData = e.g.userData; g.addEventListener('dispose', e.fin); e.v[e.n] = g; } else e.v[e.n] = e.v[e.n - 1]; e.n++; }
    }
  }
  /** Pendant l'écran de chargement : on prend de l'avance, les plus gros morceaux d'abord. */
  avance(cam, ms) { this.t1 = 0; this.pasT = false; this.update(cam); this.pasT = false; this.travaille(ms); }
  update(cam, dt) {
    if (!this.on) return; const T = performance.now(); if (!this.t1 || T - this.t1 > 1300) { this.t1 = T; this.chercher(); } this.travaille(2.5); if (this.pasT) { this.pasT = false; return; } this.pasT = true;
    for (const e of this.L) { if (e.mort) continue; V.copy(e.g.boundingSphere.center).applyMatrix4(e.o.matrixWorld); e.s ||= e.o.matrixWorld.getMaxScaleOnAxis(); const d = (V.distanceTo(cam.position) - e.g.boundingSphere.radius * e.s) * ((e.lisse ??= continu(e.g)) ? this.bias : Math.min(this.bias, 1.3)), h = e.k ? .94 : 1; let k = d > DIST[2] ? 3 : d > DIST[1] ? 2 : d > DIST[0] ? 1 : 0; if (k < (e.k || 0) && d > DIST[e.k - 1] * h) k = e.k; e.voulu = k; const g = e.v[Math.min(k, e.n - 1)]; if (g && e.o.geometry !== g) { e.o.geometry = g; } e.k = k; }
  }
}
