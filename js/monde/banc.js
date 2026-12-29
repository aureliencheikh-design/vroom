// Le banc parisien, double, vert, lattes vernies et pieds en fonte : celui des boulevards, et le dernier de Stalingrad.
import * as THREE from 'three';
import { G, mat } from '../build.js';
const LT = {}, latte = (w, t, len, b = .007) => LT[w + '_' + len] ||= (() => { const a = new THREE.Shape(); a.moveTo(-w / 2 + b, -t / 2 + b); a.lineTo(w / 2 - b, -t / 2 + b); a.lineTo(w / 2 - b, t / 2 - b); a.lineTo(-w / 2 + b, t / 2 - b); return new THREE.ExtrudeGeometry(a, { depth: len - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 2 }).translate(0, 0, -len / 2 + b).rotateY(Math.PI / 2); })();
/** Pose un banc de longueur `len` dans le lot `b`, au pied (x, y, z), le long de X tourné de ry. */
export function davioud(b, len = 2.1, x = 0, y = 0, z = 0, ry = 0) {
  const M0 = mat(x, y, z, ry), at = (...a) => mat(...a).premultiply(M0), S1 = latte(.105, .034, len), S2 = latte(.125, .03, len), V = '#2f6b45', FO = '#1f4a30', q = Math.PI / 2;
  const tige = (A, B, r, X) => { const a = new THREE.Vector3(X, A[1], A[0]), c = new THREE.Vector3(X, B[1], B[0]), d = c.clone().sub(a), l = d.length(); b.add('laque', G.cyl, new THREE.Matrix4().compose(a.add(c).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(r, l, r)).premultiply(M0), FO); };
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) b.add('laque', S1, at(0, .452 - (i === 2 ? .008 : 0), s * (.105 + i * .118), 0, 1, 1, 1, i === 2 ? s * .12 : 0), V); for (let i = 0; i < 2; i++) b.add('laque', S2, at(0, .66 + i * .165, s * (.072 + i * .03), 0, 1, 1, 1, q + s * .17), V); }
  for (const e of [-1, 0, 1]) { const X = e * (len / 2 - .22); for (const s of [-1, 1]) { tige([s * .36, .425], [s * .2, .24], .019, X); tige([s * .2, .24], [s * .25, .08], .019, X); tige([s * .25, .08], [s * .335, .02], .019, X); b.add('laque', G.box, at(X, .012, s * .335, 0, .075, .024, .1), FO); tige([0, .43], [s * .115, .86], .015, X); tige([s * .2, .24], [0, .3], .014, X); for (let k = 0; k < 3; k++) b.add('laque', G.sph8, at(X, .47 - (k === 2 ? .008 : 0), s * (.105 + k * .118), 0, .009), '#b8a24a'); } tige([-.39, .425], [.39, .425], .017, X); tige([0, .43], [0, .3], .019, X); }
}
/** Le banc des jardins de Paris, à une seule assise : fines lattes qui suivent la courbe du dos, pieds de fonte cambrés. Même assise que l'ancien : z de -.17 à .2, à .48 du sol. */
export function jardin(b, len = 1.9, x = 0, y = 0, z = 0, ry = 0) {
  const M0 = mat(x, y, z, ry), at = (...a) => mat(...a).premultiply(M0), S = latte(.05, .026, len, .006), V = '#2d6240', FO = '#17231c', q = Math.PI / 2;
  // la courbe : du nez de l'assise jusqu'en haut du dossier, [z, y, pente]
  const C = [[.222, .447, 1.05], [.186, .474, .32], [.126, .481, .05], [.066, .479, -.05], [.006, .474, -.08], [-.054, .470, -.03], [-.114, .471, .06], [-.170, .478, .34], [-.214, .512, .92], [-.243, .564, q - .26], [-.258, .622, q - .24], [-.274, .684, q - .25], [-.290, .746, q - .25], [-.306, .808, q - .24], [-.322, .870, q - .27], [-.344, .929, q - .48]];
  for (const [cz, cy, p] of C) b.add('laque', S, at(0, cy, cz, 0, 1, 1, 1, p), V);
  const tige = (A, B, r, X) => { const a = new THREE.Vector3(X, A[1], A[0]), c = new THREE.Vector3(X, B[1], B[0]), d = c.clone().sub(a), l = d.length(); b.add('laque', G.cyl, new THREE.Matrix4().compose(a.add(c).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(r, l * 1.04, r)).premultiply(M0), FO); };
  const suite = (P, r, X) => { for (let i = 0; i + 1 < P.length; i++) { tige(P[i], P[i + 1], r, X); b.add('laque', G.sph8, at(X, P[i + 1][1], P[i + 1][0], 0, r), FO); } };
  for (const e of [-1, 0, 1]) { const X = e * (len / 2 - .17);
    suite([[.215, .425], [.18, .452], [.06, .459], [-.09, .450], [-.170, .454], [-.230, .492], [-.267, .565], [-.328, .84], [-.362, .925]], .016, X); // le berceau, sous les lattes
    suite([[.17, .452], [.205, .36], [.165, .22], [.19, .09], [.255, .018]], .019, X); suite([[-.17, .454], [-.20, .34], [-.185, .22], [-.25, .10], [-.345, .018]], .019, X); suite([[.165, .22], [.0, .275], [-.185, .22]], .013, X); // jambes et traverse
    for (const s of [.262, -.352]) b.add('laque', G.box, at(X, .008, s, 0, .07, .022, .085), FO); for (const [cz, cy] of [C[2], C[5]]) b.add('laque', G.sph8, at(X, cy + .012, cz, 0, .007), '#b8a24a'); }
}
