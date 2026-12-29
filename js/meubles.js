// Les meubles souples du salon, simulés dans Blender : canapé, coussins, plaid, manteaux, chaussures, plantes, livres, rideaux.
import * as THREE from 'three';
import { unzlibSync } from '../vendor/fflate/browser.js';
import { octets } from './lib/octets.js';
import { withBake } from './engine.js';
import { clamp } from './util.js';

const TRAME = `
  vec3 gn=abs(normalize(cross(dFdx(vW),dFdy(vW)))); vec2 tu=gn.y>max(gn.x,gn.z)?vW.xz:gn.x>gn.z?vW.zy:vW.xy; vec2 tq=tu*2100.; float tf=1.-smoothstep(.5,2.4,max(length(dFdx(tq)),length(dFdy(tq))));
  float th=sin(tq.x)*sin(tq.y)*tf; vec2 tg=floor(tu*340.); float tn=fract(sin(dot(tg,vec2(12.9898,78.233)))*43758.5453); float tm=1.-smoothstep(.3,1.6,max(length(dFdx(tu)),length(dFdy(tu)))*340.); diffuseColor.rgb*=1.+.20*th+(tn-.5)*.16*tm;`;
const tissu = side => withBake(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96, envMapIntensity: .6, side }), { key: 'tissu', color: TRAME, light: 'outgoingLight+=bakeAt(vW)*diffuseColor.rgb*.32+diffuseColor.rgb*pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.)*.30;' });
let D = null;
/** Charge le fichier une seule fois. */
export async function meubles() {
  if (D) return D; const b = unzlibSync(await octets('assets/meubles.bin')), v = new DataView(b.buffer, b.byteOffset), nh = v.getUint32(0, true), J = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + nh))); let o = 4 + nh; const geo = {}, prend = (T, n) => { const l = n * T.BYTES_PER_ELEMENT, a = new T(b.slice(o, o + l).buffer); o += l + (4 - l % 4) % 4; return a; };
  for (const k in J) {
    if (k === 'canape') continue; const { lo, hi, n, i } = J[k], q = prend(Uint16Array, n * 3), N = prend(Int8Array, n * 4), C = prend(Uint8Array, n * 4), I = prend(Uint32Array, i), p = new Float32Array(n * 3), c = new Float32Array(n * 3), m = new Float32Array(n * 3);
    for (let a = 0; a < n; a++) { const s = .30 + .70 * Math.pow(C[a * 4 + 3] / 255, .8); for (let d = 0; d < 3; d++) { p[a * 3 + d] = lo[d] + q[a * 3 + d] / 65535 * (hi[d] - lo[d]); m[a * 3 + d] = N[a * 4 + d] / 127; c[a * 3 + d] = (C[a * 4 + d] / 255) ** 2 * s; } }
    const g = geo[k] = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
  }
  for (const s of [-1, 1]) geo['rideau' + s].translate(-s * 1.78, -1.19, -.42);
  const H = J.canape, at = (i, j) => H.h[clamp(i, 0, H.nx - 1) * H.nz + clamp(j, 0, H.nz - 1)];
  const haut = (x, z) => { const u = (x - H.x) / H.p, w = (z - H.z) / H.p, i = Math.floor(u), j = Math.floor(w), a = u - i, e = w - j; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - e) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * e; };
  const mats = { tissu: tissu(THREE.DoubleSide), dur: withBake(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, envMapIntensity: .7, side: THREE.DoubleSide }), { key: 'dur' }), feuille: withBake(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, envMapIntensity: .8, side: THREE.DoubleSide }), { key: 'feuille' }) };
  const pose = (g, F) => { for (const k in mats) { const m = new THREE.Mesh(geo[k], mats[k]); m.position.y = F; m.castShadow = m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; g.add(m); } };
  return D = { geo, haut, pose };
}
