// Les instruments des musiciens de rue : guitare classique, accordéon musette, étui ouvert avec ses pièces.
import * as THREE from 'three';
import { G, mat } from '../build.js';
import { fr } from './rue.js';

const V2 = (x, y) => new THREE.Vector2(x, y), HP = Math.PI / 2;
/** Un contour symétrique à partir de son profil droit, du bas vers le haut. */
const contour = (P, e = 0) => { const D = P.map(([x, y]) => V2(x === 0 ? 0 : x + e, y + (y > 0 ? e : -e) * (x === 0 ? 1 : .5))), s = new THREE.Shape(); s.moveTo(0, D[0].y); s.splineThru(D.slice(1)); s.splineThru(D.slice(0, -1).reverse().map(p => V2(-p.x, p.y))); return s; };
const plaque = (s, h, bv = .003, n = 14) => new THREE.ExtrudeGeometry(s, { depth: h - 2 * bv, bevelEnabled: bv > 0, bevelSize: bv, bevelThickness: bv, bevelOffset: -bv, bevelSegments: 2, curveSegments: n }).translate(0, 0, bv);
const CAISSE = [[0, -.250], [.110, -.238], [.182, -.165], [.186, -.085], [.140, .015], [.120, .068], [.130, .128], [.137, .178], [.098, .226], [0, .240]];

/** Guitare debout, table vers +z, le chevalet en bas ; les cotes sont celles qu'attend la main du musicien. */
export function guitare(b) {
  b.add('laque', plaque(contour(CAISSE), .090), mat(0, 0, -.046), '#5a2c18'); // éclisses et fond
  b.add('std', plaque(contour(CAISSE, .0015), .005, .0015), mat(0, 0, .0425), '#efe2c4'); b.add('laque', plaque(contour(CAISSE, -.003), .004, .001), mat(0, 0, .046), '#cf9a55'); for (let i = -9; i <= 9; i++) { const x = i * .0165, y0 = Math.abs(x) > .16 ? -.17 : Math.abs(x) > .11 ? -.21 : -.235, y1 = Math.abs(x) > .125 ? -.05 : Math.abs(x) > .1 ? .19 : .222; b.box('laque', x + Math.sin(i * 7) * .003, (y0 + y1) / 2, .04995, .0011, y1 - y0, .0005, '#b98244'); } // filet clair et table en épicéa
  b.add('std', new THREE.CircleGeometry(.043, 40), mat(0, .058, .0506), '#0d0806'); for (const [r, t, c] of [[.046, .0022, '#3a1c10'], [.051, .0016, '#efe2c4'], [.055, .0022, '#7a3018'], [.060, .0014, '#efe2c4']]) b.add('std', new THREE.TorusGeometry(r, t, 6, 48), mat(0, .058, .0502, 0, 1, 1, .5), c);
  b.box('laque', 0, -.112, .055, .125, .022, .009, '#2a1510'); b.box('std', 0, -.112, .0605, .076, .003, .004, '#f4ecd8'); // chevalet, sillet
  b.box('laque', 0, .415, .035, .046, .42, .021, '#6a3a20'); b.box('laque', 0, .378, .0505, .052, .50, .007, '#1d110d'); for (let k = 1; k < 16; k++) { const y = .628 - .74 * (1 - Math.pow(2, -k / 12)); b.box('metal', 0, y, .0545, .051, .0016, .0018, '#cfd3d6'); }
  b.box('std', 0, .629, .054, .05, .005, .008, '#f4ecd8'); b.add('laque', plaque((() => { const s = new THREE.Shape(); s.moveTo(-.025, 0); s.bezierCurveTo(-.036, .02, -.037, .05, -.034, .15); s.quadraticCurveTo(-.017, .163, 0, .152); s.quadraticCurveTo(.017, .163, .034, .15); s.bezierCurveTo(.037, .05, .036, .02, .025, 0); return s; })(), .016, .002), mat(0, .632, .036, 0, 1, 1, 1, -.2), '#4a2414');
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const y = .668 + k * .038, z = .036 - k * .0075; b.add('metal', G.cyl, mat(s * .043, y, z, 0, .003, .02, .003, 0, HP), '#d8b866'); b.add('std', G.sph8, mat(s * .056, y, z, 0, .0075, .009, .006), '#f4ecd8'); b.add('metal', G.cyl, mat(s * .016, y, z + .014, 0, .004, .01, .004, HP), '#d8b866'); }
  for (let k = 0; k < 6; k++) { const x = (k - 2.5) / 2.5; b.rod('metal', [x * .029, -.112, .0625], [x * .0205, .631, .0585], .00085 + (k < 3 ? .0003 : 0), k < 3 ? '#c9a46a' : '#eceff0'); }
}
/** Guitare électrique, mêmes cotes que la classique. */
export function electrique(b, c = '#9c1a22') {
  const s = new THREE.Shape(); s.moveTo(0, -.225); s.splineThru([[.09, -.232], [.155, -.18], [.158, -.09], [.118, -.01], [.122, .06], [.150, .130], [.140, .172], [.108, .165], [.066, .105], [.030, .085], [-.030, .085], [-.064, .125], [-.108, .215], [-.142, .222], [-.152, .165], [-.124, .07], [-.118, 0], [-.152, -.085], [-.150, -.18], [-.085, -.232], [0, -.225]].map(p => V2(...p)));
  b.add('laque', plaque(s, .044, .006, 22), mat(0, 0, .006), c); const g = new THREE.Shape(); g.moveTo(-.052, .082); g.splineThru([[-.088, .12], [-.098, .04], [-.062, -.03], [.03, -.07], [.085, -.135], [.115, -.10], [.075, -.01], [.052, .082]].map(p => V2(...p))); b.add('laque', plaque(g, .003, .0006, 18), mat(0, 0, .0495), '#f3efe4');
  for (const [y, a] of [[.045, 0], [-.012, 0], [-.066, .14]]) { b.add('laque', G.box, mat(0, y, .0545, 0, .078, .017, .008, 0, a), '#f8f5ec'); for (let k = 0; k < 6; k++) b.add('metal', G.sph8, mat((k - 2.5) * .0115, y + (k - 2.5) * .0115 * a, .0588, 0, .0022, .0022, .001), '#c8ccd0'); }
  b.box('metal', 0, -.118, .055, .08, .03, .009, '#c8ccd0'); for (const [x, y] of [[.066, -.102], [.088, -.130], [.112, -.158]]) b.add('std', G.cyl, mat(x, y, .057, 0, .0095, .011, .0095, HP), '#f8f5ec'); b.rod('metal', [.045, -.09, .055], [.058, -.07, .078], .0016, '#c8ccd0');
  b.box('laque', 0, .36, .042, .044, .56, .019, '#d9a860'); b.box('laque', 0, .36, .0535, .046, .56, .005, '#2a1710'); for (let k = 1; k < 21; k++) { const y = .628 - .74 * (1 - Math.pow(2, -k / 12)); b.box('metal', 0, y, .0565, .045, .0014, .0016, '#cfd3d6'); if ([3, 5, 7, 9, 12, 15, 17].includes(k)) b.add('std', G.cyl, mat(0, y + .012, .0562, 0, .0034, .0008, .0034, HP), '#f4ecd8'); }
  const t = new THREE.Shape(); t.moveTo(-.024, 0); t.splineThru([[-.030, .03], [-.040, .075], [-.030, .15], [.004, .178], [.036, .152], [.034, .12], [.022, .085], [.030, .05], [.024, 0]].map(p => V2(...p))); b.add('laque', plaque(t, .015, .002, 14), mat(0, .638, .036, 0, 1, 1, 1, -.08), '#d9a860'); for (let k = 0; k < 6; k++) { const y = .668 + k * .019; b.add('metal', G.cyl, mat(-.041 + k * .001, y, .042, 0, .0026, .018, .0026, 0, HP), '#d0d4d8'); b.add('metal', G.sph8, mat(-.054, y, .042, 0, .0062, .0075, .0045), '#d0d4d8'); b.add('metal', G.cyl, mat(-.018 + k * .001, y, .054, 0, .0032, .009, .0032, HP), '#d0d4d8'); }
  for (let k = 0; k < 6; k++) { const x = (k - 2.5) / 2.5; b.rod('metal', [x * .029, -.112, .0618], [x * .0195, .636, .0595], .0008, '#eceff0'); }
}
/** Accordéon à deux rangées de touches, soufflet ouvert. */
export function accordeon(b) {
  const bloc = (() => { const s = new THREE.Shape(), w = .095, h = .17, r = .03; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); return plaque(s, .1, .008, 6); })();
  for (const s of [-1, 1]) { b.add('laque', bloc, mat(s * .14 - .05, 0, 0, HP), '#8e1420'); for (const y of [-.172, .172]) b.box('metal', s * .14, y * .985, 0, .088, .006, .13, '#d8b04a'); b.box('metal', s * .0905, 0, 0, .003, .33, .182, '#d8b04a'); }
  for (let i = 0; i < 10; i++) { const x = -.083 + i * .0184; for (const k of [-1, 1]) b.add('std', G.box, mat(x + k * .0045, 0, 0, 0, .0024, .318, .172, 0, k * .025), i & 1 ? '#5a0f18' : '#1b1b1f'); b.box('metal', x + .0092, 0, 0, .002, .324, .176, '#c9ccd0'); }
  for (let k = 0; k < 7; k++) for (let i = 0; i < 2; i++) b.add('metal', G.torus, mat(.1905, -.12 + k * .04, -.03 + i * .06, HP, .014), '#d8b04a'); // grille ajourée
  for (let i = 0; i < 17; i++) for (let k = 0; k < 3; k++) b.add('std', G.sph8, mat(.17 - k * .02, -.15 + i * .0185 + k * .006, .099, 0, .0072, .0072, .004), (i + k) % 5 ? '#f6f2e8' : '#141416'); // boutons nacrés
  b.box('laque', .148, 0, .094, .07, .32, .008, '#1d1012');
}
/** L'étui posé au sol, ouvert : couvercle du côté -z, garni de velours, pièces et billets. */
export function etui(b) {
  const P = [[0, -.52], [.13, -.505], [.212, -.42], [.214, -.32], [.165, -.21], [.150, -.15], [.160, -.09], [.150, -.02], [.092, .04], [.078, .14], [.078, .36], [.082, .47], [.060, .52], [0, .53]], coque = '#17151a', velours = '#7c1626';
  const L = mat(0, 0, 0, 0, 1, 1, 1, -HP).multiply(mat(0, 0, 0, 0, 1, 1, 1, 0, HP)); // le long de x, à plat
  const bac = h => { const s = contour(P); s.holes.push(new THREE.Path(contour(P, -.016).getPoints(18))); return plaque(s, h, .003, 18); };
  const pose = (M, dessus) => { b.add('laque', plaque(contour(P, -.004), dessus ? .04 : .008, .002, 18), M.clone().multiply(mat(0, dessus ? -.032 : 0, 0)).multiply(L), coque); b.add('laque', bac(.075), M.clone().multiply(L), coque); b.add('std', plaque(contour(P, -.014), .006, 0, 18), M.clone().multiply(mat(0, .008, 0)).multiply(L), velours); if (dessus) for (const [x, z] of [[.36, .213], [-.1, .079], [-.42, .081]]) b.add('metal', G.box, M.clone().multiply(mat(x, .062, z, 0, .034, .024, .008)), '#c8a94e'); };
  pose(mat(0, 0, 0), 1); // le couvercle : la même coque, retournée, ouverte à cent degrés autour de la charnière
  pose(mat(0, .078, -.212).multiply(mat(0, 0, 0, 0, 1, 1, 1, -1.82)).multiply(mat(0, .078, .212)).multiply(mat(0, 0, 0, 0, 1, 1, 1, Math.PI)), 0);
  for (let i = 0; i < 34; i++) { const x = .4 - fr(i * 3.1) * .38 - (i % 7 === 0 ? .4 : 0), z = (fr(i * 5.7) - .5) * (x < .03 ? .1 : .27), y = .0165 + (i % 4) * .0012, k = i % 3; b.cyl('metal', x, y, z, k ? .0122 : .0105, .0024, k ? '#dcb457' : '#b87446'); if (k === 1) b.cyl('metal', x, y + .0004, z, .0078, .0022, '#d4d8da'); }
  for (const [x, z, r, c] of [[.36, -.07, .5, '#93a59a'], [.12, -.07, -.5, '#c08c80']]) { b.add('std', G.box, mat(x, .024, z, r, .118, .0012, .062, .03, .02), c); b.add('std', G.box, mat(x, .0248, z, r, .108, .0012, .052, .03, .02), '#dfe0d2'); b.add('std', G.cyl, mat(x, .0252, z, r, .015, .0012, .015, .03, .02), c); }
}
