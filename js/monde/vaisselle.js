// Ce qu'il y a sur les tables : tasses, verres, assiettes, frites, saucisses. Chaque pièce est un vrai objet, avec son anse, son épaisseur et son contenu.
// Les tables lointaines les montrent d'un bloc ; dès qu'une chatte s'en mêle, gestes.js les sépare pour les pousser, les voler ou les casser.
import * as THREE from 'three';
import { MATS, Batch, G, mat } from '../build.js';
import { withBake } from '../engine.js';
import { TAU } from '../util.js';
const S = o => withBake(new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0, ...o }));
MATS.porc ||= S({ roughness: .22, clearcoat: .8, clearcoatRoughness: .12 });
MATS.verre ||= S({ roughness: .05, transparent: true, opacity: .15, depthWrite: false, side: THREE.DoubleSide, clearcoat: 1, clearcoatRoughness: .05 });
MATS.boire ||= S({ roughness: .12, clearcoat: 1, clearcoatRoughness: .08 });
MATS.mets ||= S({ roughness: .52, clearcoat: .22, clearcoatRoughness: .4 });
const L2 = p => p.map(([x, y]) => new THREE.Vector2(x, y)), tour = (p, n = 26) => new THREE.LatheGeometry(L2(p), n), cache = {}, geo = (k, f) => (cache[k] ||= f());
const g_ = {
  tasse: () => tour([[0, .004], [.019, .003], [.021, 0], [.024, .004], [.033, .024], [.0365, .047], [.037, .052], [.0352, .052], [.034, .046], [.030, .024], [.020, .010], [0, .009]]),
  anse: () => new THREE.TorusGeometry(.014, .0036, 8, 18, Math.PI * 1.25),
  soucoupe: () => tour([[0, .003], [.026, .002], [.030, 0], [.034, .003], [.060, .011], [.0635, .0135], [.0625, .015], [.058, .0135], [.034, .0065], [.024, .0060], [0, .0060]], 32),
  assiette: () => tour([[0, .004], [.060, .003], [.066, 0], [.072, .003], [.102, .013], [.110, .018], [.109, .0205], [.100, .017], [.074, .008], [0, .0075]], 40),
  pinte: () => tour([[0, 0], [.027, 0], [.0285, .004], [.030, .05], [.036, .10], [.0375, .150], [.0362, .150], [.0345, .10], [.0285, .05], [.027, .010], [0, .010]], 30),
  biere: () => tour([[0, .011], [.0265, .011], [.028, .05], [.034, .10], [.0355, .128], [0, .128]], 26),
  mousse: () => tour([[0, .126], [.0355, .127], [.0368, .146], [.034, .153], [.020, .1575], [0, .158]], 26),
  pied: () => tour([[0, .003], [.031, .002], [.032, .004], [.012, .007], [.0042, .012], [.0036, .040], [.0040, .074], [.012, .080], [.026, .092], [.035, .112], [.036, .130], [.031, .160], [.0300, .160], [.0348, .130], [.0338, .113], [.025, .0945], [0, .082]], 30),
  vin: () => tour([[0, .0835], [.0245, .0952], [.0333, .113], [.0342, .124], [0, .124]], 26),
  carafe: () => tour([[0, .003], [.040, 0], [.045, .006], [.046, .06], [.040, .11], [.021, .15], [.0195, .185], [.026, .205], [.0245, .205], [.018, .186], [.0195, .15], [.038, .11], [.044, .06], [.042, .009], [0, .008]], 30),
  eau: () => tour([[0, .009], [.041, .010], [.043, .06], [.0375, .11], [.030, .128], [0, .128]], 24),
  lien: () => new THREE.CapsuleGeometry(.0165, .062, 6, 14),
  frite: () => new THREE.BoxGeometry(.0085, .066, .0085),
  cornet: () => tour([[0, 0], [.024, 0], [.030, .012], [.041, .070], [.0425, .078], [.0405, .078], [.028, .012], [0, .004]], 20),
};
const at = (b, m, k, M, c) => b.add(m, geo(k, g_[k]), M, c);
/** Une saucisse légèrement courbée, brillante, nouée aux deux bouts. */
export const lien = (b, M, c = '#a8452c') => { const q = new THREE.Matrix4(); at(b, 'mets', 'lien', q.multiplyMatrices(M, mat(0, 0, 0, 0, 1, 1, 1, 0, Math.PI / 2)), c); for (const e of [-1, 1]) b.add('mets', G.sph8, q.multiplyMatrices(M, mat(e * .050, 0, 0, 0, .0055)), '#7a2c1c'); };
/** Chaque pièce : (batch, x, y, z, tour) posée sur la table, origine au centre de sa base. */
/** Un grain soufflé : une boule principale, des lobes, un peu de peau dorée. */
export const grain = (b, x, y, z, k = 1, a = 0) => { for (let i = 0; i < 5; i++) { const t = a + i * 1.257, r = i ? .0068 : 0; b.add('std', G.sph8, mat(x + Math.cos(t) * r * k, y + (i ? (i & 1 ? .003 : -.002) : .003) * k, z + Math.sin(t) * r * k, t, (.0088 - i * .0006) * k, (.0075 - (i & 1) * .001) * k, (.0082 - i * .0004) * k), i === 4 ? '#e9c063' : i & 1 ? '#fdf6df' : '#f6e8bd'); } };
/** Le grand pot de pop-corn du cinéma, rayé, plein à ras bord. y : le dessous du pot. */
export function popcorn(b, x, y, z, h = .2, r = .092) {
  const N = 18, r0 = r * .74; for (let i = 0; i < N; i++) b.add('std', new THREE.CylinderGeometry(r, r0, h, 2, 1, true, i / N * Math.PI * 2, Math.PI * 2 / N), mat(x, y + h / 2, z), i & 1 ? '#f4efe4' : '#c2202a');
  b.add('std', new THREE.TorusGeometry(r, .0032, 8, 36), mat(x, y + h, z, 0, 1, 1, 1, Math.PI / 2), '#f7f2e8'); b.cyl('std', x, y + .002, z, r0, .004, '#d8d0c0'); b.cyl('std', x, y + h - .022, z, r * .95, .01, '#e8d08c');
  let n = 0; for (const [R, H, m] of [[.86, -.004, 15], [.66, .010, 12], [.43, .020, 8], [.18, .027, 4]]) for (let i = 0; i < m; i++, n++) { const a = i / m * Math.PI * 2 + R * 9, f = v => v - Math.floor(v), e = f(n * .731); grain(b, x + Math.cos(a) * r * (R + (e - .5) * .08), y + h + H + (f(n * .37) - .5) * .007, z + Math.sin(a) * r * (R + (e - .5) * .08), 1.05 + e * .35, n * 1.7); }
}
export const PIECES = {
  popcorn: (b, x, y, z) => grain(b, x, y, z, 1.25),
  tasse: (b, x, y, z, r = 0) => { const M = mat(x, y, z, r), q = new THREE.Matrix4(), P = (m, k, l, c) => b.add(m, geo(k, g_[k]), q.multiplyMatrices(M, l), c); P('porc', 'soucoupe', mat(0, 0, 0), '#f6f3ec'); P('porc', 'tasse', mat(0, .006, 0), '#f8f6f0'); P('porc', 'anse', mat(.0385, .031, 0, 0, 1, 1, 1, 0, -Math.PI * .62), '#f8f6f0'); b.add('boire', G.cyl, q.multiplyMatrices(M, mat(0, .0475, 0, 0, .0335, .002, .0335)), '#2c1608'); b.add('boire', G.cyl, q.multiplyMatrices(M, mat(0, .0488, 0, 0, .026, .0008, .026)), '#8a5a2e'); b.add('metal', G.sph8, q.multiplyMatrices(M, mat(-.012, .013, .046, 1.3, .011, .002, .0065)), '#d5d9dc'); b.add('metal', G.box, q.multiplyMatrices(M, mat(.022, .0135, .046, 0, .055, .0016, .003)), '#d5d9dc'); },
  biere: (b, x, y, z, r = 0, c = '#e09a20') => { const M = mat(x, y, z, r); b.add('std', G.cyl, mat(x, y + .001, z, 0, .046, .002, .046), '#b8a888'); at(b, 'boire', 'biere', M, c); at(b, 'porc', 'mousse', M, '#fff6e4'); at(b, 'verre', 'pinte', M, '#a8bcc0'); },
  brune: (b, x, y, z, r) => PIECES.biere(b, x, y, z, r, '#a85a16'),
  vin: (b, x, y, z) => { const M = mat(x, y, z); at(b, 'boire', 'vin', M, '#5c0f1c'); at(b, 'verre', 'pied', M, '#a4b6bc'); },
  carafe: (b, x, y, z) => { const M = mat(x, y, z); at(b, 'verre', 'eau', M, '#7fa4ae'); at(b, 'verre', 'carafe', M, '#9fb6b8'); },
  addition: (b, x, y, z, r = 0) => { const M = mat(x, y, z, r), q = new THREE.Matrix4(); b.add('porc', G.box, q.multiplyMatrices(M, mat(0, .004, 0, 0, .10, .008, .065)), '#22252a'); b.add('mets', G.box, q.multiplyMatrices(M, mat(.004, .010, 0, .2, .055, .001, .11)), '#f8f5ea'); b.add('metal', G.cyl, q.multiplyMatrices(M, mat(-.028, .011, .012, 0, .0115, .002, .0115)), '#d0a848'); b.add('metal', G.cyl, q.multiplyMatrices(M, mat(-.022, .013, -.010, 0, .010, .002, .010)), '#c8ccd0'); },
  sel: (b, x, y, z) => { for (const [e, c] of [[-1, '#f2f0ea'], [1, '#2c2826']]) { b.add('verre', G.cyl, mat(x + e * .016, y + .021, z, 0, .011, .042, .011), '#ffffff'); b.add('mets', G.cyl, mat(x + e * .016, y + .013, z, 0, .0095, .024, .0095), c); b.add('metal', G.sph8, mat(x + e * .016, y + .044, z, 0, .0112, .008, .0112), '#c8ccd0'); } },
  assiette: (b, x, y, z, r = 0, c = '#f7f4ee') => at(b, 'porc', 'assiette', mat(x, y, z, r), c),
  frites: (b, x, y, z, r = 0) => { at(b, 'mets', 'cornet', mat(x, y, z, r), '#c8281c'); for (let i = 0; i < 26; i++) { const a = i * 2.4, d = .028 * Math.sqrt((i % 13) / 13), h = (i * .37) % 1; at(b, 'mets', 'frite', mat(x + Math.cos(a) * d, y + .066 + h * .022, z + Math.sin(a) * d, a, 1, 1, 1, Math.cos(a * 1.7) * .32, Math.sin(a * 1.3) * .32), ['#f0c04a', '#e8ae36', '#f4cc62'][i % 3]); } },
  frite: (b, x, y, z, r = 0) => at(b, 'mets', 'frite', mat(x, y + .005, z, r, 1, 1, 1, 0, Math.PI / 2), '#f0c04a'),
  saucisses: (b, x, y, z, r = 0) => { for (let i = 0; i < 3; i++) lien(b, mat(x + (i - 1) * .004, y + .024 + (i === 1 ? .020 : 0), z + (i - 1) * .036, r + (i - 1) * .16)); },
  moutarde: (b, x, y, z) => { b.add('verre', G.cyl, mat(x, y + .022, z, 0, .021, .044, .021), '#ffffff'); b.add('mets', G.cyl, mat(x, y + .016, z, 0, .019, .030, .019), '#d8a020'); b.add('porc', G.cyl, mat(x, y + .048, z, 0, .0225, .010, .0225), '#1f3a2a'); },
  croissant: (b, x, y, z, r = 0) => { for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, a = u * 1.25 + r, k = 1 - Math.abs(u) * .62; b.add('mets', G.sph, mat(x + Math.sin(a) * .052 - Math.sin(r) * .03, y + .006 + .021 * k, z + Math.cos(a) * .052 - Math.cos(r) * .03, a, .0165, .023 * k + .003, .024 * k + .004), i % 2 ? '#b8702a' : '#d08a38'); } },
  croque: (b, x, y, z, r = 0) => { const M = mat(x, y, z, r), q = new THREE.Matrix4(), P = (l, c, m = 'mets', g = G.box) => b.add(m, g, q.multiplyMatrices(M, l), c); P(mat(-.02, .016, 0, 0, .098, .013, .092), '#c88a42'); P(mat(-.02, .025, 0, 0, .102, .006, .096), '#e8a0a0'); P(mat(-.02, .035, 0, 0, .098, .014, .092), '#c88a42'); P(mat(-.02, .044, 0, 0, .092, .006, .086), '#e8b848'); for (let i = 0; i < 9; i++) P(mat(.066 + Math.sin(i * 2.2) * .016, .016 + (i % 3) * .008, Math.cos(i * 1.7) * .04, i, .026, .004, .018, i * .4, i * .7), ['#5a9a34', '#7ab84a', '#3f7a28'][i % 3], 'mets', G.sph8); },
  tarte: (b, x, y, z, r = 0) => { const M = mat(x, y, z, r), q = new THREE.Matrix4(), w = geo('part', () => new THREE.CylinderGeometry(.085, .080, .022, 14, 1, false, 0, .75)); b.add('mets', w, q.multiplyMatrices(M, mat(-.02, .020, -.035)), '#d09848'); b.add('boire', w, q.multiplyMatrices(M, mat(-.020, .032, -.034, 0, .93, .2, .93)), '#c84a20'); for (let i = 0; i < 6; i++) b.add('boire', G.sph8, q.multiplyMatrices(M, mat(.004 + (i % 3) * .013, .036, .000 + (i / 3 | 0) * .020 - (i % 3) * .005, 0, .0085, .006, .0085)), '#a01c28'); },
};
/** Ce que porte chaque sorte de table : [pièce, x, z, tour]. Les lourdes d'abord ; celles qu'une patte peut pousser sont marquées 1. */
export const TABLES = [
  [['tasse', .13, .07, .6, 1], ['tasse', -.15, -.07, 3.6, 1], ['addition', .02, -.17, .3]],
  [['biere', .11, .06, 0, 1], ['brune', -.13, -.05, 0, 1], ['sel', .02, -.18]],
  [['vin', .12, .05, 0, 1], ['vin', -.12, -.10, 0, 1], ['assiette', -.02, .15], ['croque', -.02, .15, .5], ['carafe', .05, -.17, 0, 1]],
  [['tasse', -.13, .09, 2.2, 1], ['assiette', .10, -.10], ['croissant', .10, -.10, .8], ['carafe', -.09, -.16, 0, 1]],
  [['assiette', -.09, .10], ['saucisses', -.09, .10, .4], ['frites', .13, .08, .3, 1], ['biere', .07, -.14, 0, 1], ['moutarde', -.14, -.11, 0, 1]],
  [['tasse', .14, -.08, 5, 1], ['assiette', -.08, .08], ['tarte', -.08, .08, 1.9], ['tasse', -.10, -.15, 1.2, 1]],
];
/** Une table entière d'un bloc (de loin). */
export const garnie = (b, k, y = .751) => { for (const [n, x, z, r] of TABLES[k]) PIECES[n](b, x, y + (/^(croque|croissant|tarte|saucisses)$/.test(n) ? .006 : 0), z, r); };
/** Une pièce seule, prête à bouger. */
export const piece = n => { const g = new THREE.Group(), b = new Batch(1e9); PIECES[n](b, 0, 0, 0, 0); b.build(g); g.traverse(m => { m.frustumCulled = false; if (m.material === MATS.verre) m.castShadow = false; }); return g; };
export const TAILLE = { tasse: [.064, .056], biere: [.046, .155], brune: [.046, .155], vin: [.036, .16], carafe: [.046, .205], frites: [.043, .09], moutarde: [.023, .05], assiette: [.11, .02], addition: [.06, .012], sel: [.03, .05], saucisses: [.06, .06], croissant: [.06, .04], croque: [.08, .05], tarte: [.06, .04], frite: [.03, .01] };
