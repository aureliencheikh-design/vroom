// Les arbres du parc et des rues : vrais modèles (Poly Haven, CC0), trois niveaux de détail qui se fondent l'un dans l'autre.
import * as THREE from 'three';
import { loadRealProps, FADE } from './lib/realprops.js';
import { mat } from './build.js';

let R = null;
export async function loadNature(renderer) { return R ||= await loadRealProps(renderer); }
export const nature = () => R;
/** Range une forêt : list = { x, y, z, s, ry, k: espèce, v: 0|1 }. Appeler update(œil) régulièrement. */
/** Champ de la caméra vu du dessus : les arbres hors champ ne sont pas dessinés, sauf ceux tout proches dont l'ombre peut entrer dans l'image. */
export const CHAMP = { x: 0, z: 1, c: -1, n: 0 }; const fw = new THREE.Vector3();
export function viser(cam) { cam.getWorldDirection(fw); const h = Math.hypot(fw.x, fw.z), x = fw.x / (h || 1), z = fw.z / (h || 1), a = Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.max(1, cam.aspect)) + .2 + Math.abs(fw.y) * .5, c = h < .75 ? -1 : Math.cos(Math.min(3.1, a)); if (c !== -1 && CHAMP.c !== -1 && CHAMP.x * x + CHAMP.z * z > .9975 && Math.abs(c - CHAMP.c) < .03 || c === -1 && CHAMP.c === -1) return; CHAMP.x = x; CHAMP.z = z; CHAMP.c = c; CHAMP.n++; }
export const vu = (dx, dz, d) => d < 22 || CHAMP.c === -1 || (dx * CHAMP.x + dz * CHAMP.z + 7) / d > CHAMP.c;
export class Forest {
  constructor(parent, list, q = 1) {
    this.sets = []; const by = {}; for (const t of list) (by[t.k + '|' + (t.v | 0)] ||= []).push(t);
    for (const id in by) { const [k, v] = id.split('|'), L = by[id], T = R.trees[k], n = L.length; L.forEach(t => t.m = mat(t.x, t.y, t.z, t.ry, t.s, t.s * (t.sy || 1), t.s));
      const pool = (g, cap, shadow) => { const o = new THREE.InstancedMesh(g.geometry, g.material, Math.min(cap, n)); o.frustumCulled = false; o.castShadow = shadow; o.receiveShadow = true; if (g.depth) o.customDepthMaterial = g.depth; o.count = 0; o.layers.set(0); o.userData.feuille = g === T.near[v].leaf || g === T.mid[v].leaf; parent.add(o); return o; };
      const cn = Math.round(8 + 10 * q), cm = Math.round(24 + 50 * q);
      this.sets.push({ L, near: [pool(T.near[v].wood, cn, false), pool(T.near[v].leaf, cn, false)], mid: [pool(T.mid[v].wood, cm, true), pool(T.mid[v].leaf, cm, true)], far: T.far[v] ? [pool(T.far[v], 9999, false)] : [] }); }
    this.last = new THREE.Vector3(1e9, 0, 0);
  }
  update(eye, force) {
    if (!force && this.vn === CHAMP.n && this.last.distanceToSquared(eye) < 1.5) return; this.last.copy(eye); this.vn = CHAMP.n;
    for (const s of this.sets) { const D = s.L.map(t => [Math.hypot(t.x - eye.x, t.y - eye.y, t.z - eye.z), t]).filter(([d, t]) => vu(t.x - eye.x, t.z - eye.z, d)).sort((a, b) => a[0] - b[0]);
      const fill = (ps, a, b) => { let n = 0; if (!ps.length) return; const cap = ps[0].instanceMatrix.count; for (const [d, t] of D) { if (d < a || d > b || n >= cap) continue; for (const p of ps) p.setMatrixAt(n, t.m); n++; } for (const p of ps) { p.count = n; p.visible = n > 0; p.instanceMatrix.needsUpdate = true; } };
      fill(s.near, 0, FADE.near[1] + 1.5); fill(s.mid, 0, FADE.mid[1] + 1.5); fill(s.far, FADE.mid[0] - 1.5, 1e9); }
  }
}
/** Buissons : le feuillage des arbres, posé à même le sol. list = { x, y, z, s: rayon en mètres, ry, sy, k: 'orange0'… } */
export function plantBushes(parent, list, cell = 60, ph) {
  if (ph) for (const t of list) ph.cyl(t.x, t.z, t.s * .74, t.y - 1, t.y + t.s * (t.sy || .8) * .9, { noTop: true, noCam: true, feuille: 1 });
  const by = {}; for (const t of list) (by[t.k + '|' + Math.floor(t.x / cell) + '|' + Math.floor(t.z / cell)] ||= []).push(t);
  for (const id in by) { const L = by[id], b = R.bushes[L[0].k], o = new THREE.InstancedMesh(b.geometry, b.material, L.length); L.forEach((t, i) => { const s = t.s / b.wide, h = s * (t.sy || .8); o.setMatrixAt(i, mat(t.x, t.y - b.low * h, t.z, t.ry, s, h, s)); }); o.castShadow = o.receiveShadow = true; o.userData.feuille = true; o.customDepthMaterial = b.depth; o.computeBoundingSphere(); parent.add(o); }
}
/** Pose un objet réel (chaise, plante, table…) ; tous partagent une matière. */
export class Props {
  constructor(parent, ph) { this.parent = parent; this.ph = ph; this.by = {}; }
  add(name, x, y, z, ry = 0, s = 1) { if (this.ph) this.ph.pied([R[name].near.geometry], x, y, z, ry, s); (this.by[name] ||= []).push(mat(x, y, z, ry, s)); return this; }
  build(cell = 40) { for (const n in this.by) { const P = R[n], zones = {}; for (const m of this.by[n]) (zones[Math.floor(m.elements[12] / cell) + '|' + Math.floor(m.elements[14] / cell)] ||= []).push(m); for (const z in zones) { const L = zones[z], c = new THREE.Vector3(); L.forEach(m => c.add(new THREE.Vector3().setFromMatrixPosition(m))); c.divideScalar(L.length); const lod = new THREE.LOD(); lod.position.copy(c); const inv = new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z); for (const [g, d] of [[P.near, 0], [P.far, 14 + cell * .5]]) { const o = new THREE.InstancedMesh(g.geometry, g.material, L.length); L.forEach((m, i) => o.setMatrixAt(i, inv.clone().multiply(m))); o.computeBoundingSphere(); o.castShadow = d === 0; o.receiveShadow = true; lod.addLevel(o, d); } this.parent.add(lod); } } this.by = {}; }
}
