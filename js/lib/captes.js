// Mouvements captés sur de vraies personnes (Microsoft Rocketbox, licence MIT, voir LICENCES.txt), préparés par bake.mjs.
// Le fichier garde les rotations des os et la place du bassin ; ici on recalcule la place de chaque os pour les quatre squelettes : femme, homme, fille, garçon.
import { octets } from './octets.js';
import { unzlibSync } from '../../vendor/fflate/browser.js';
export async function captes(url) {
  const b = unzlibSync(await octets(url)), v = new DataView(b.buffer, b.byteOffset), [nh, nf, nm] = [0, 4, 8].map(i => v.getUint32(i, true)), head = JSON.parse(new TextDecoder().decode(b.subarray(12, 12 + nh)));
  const plan = (o, n) => { const h = n / 2, r = new Int16Array(h); for (let i = 0; i < h; i++) r[i] = b[o + i] | b[o + h + i] << 8; return r; }; head.f = plan(12 + nh, nf); head.m = plan(12 + nh + nf, nm); return head;
}
/** Combien d'images de plus pour le squelette k ? */
export const enPlus = (M, k) => Object.values(M.info[k[0]]).reduce((s, e) => s + (k.length > 1 && !e.kid ? 0 : e.n), 0);
/** Écrit ces images à partir de la rangée `at` et les ajoute aux mouvements de p. write(rangée, os, qx, qy, qz, qw, tx, ty, tz) */
export async function poser(M, k, p, at, write, breathe) {
  const s = k[0], kid = k.length > 1, I = M.info[s], N = M.rows[s], a = M[s], NB = M.par.length, sk = M.sk[k], P = sk.p, C = sk.c, acc = new Float32Array((NB * 3 + 3) * N); { let o = 0; for (let c = 0; c < NB * 3 + 3; c++) { let v = 0; for (let i = 0; i < N; i++) { v += a[o++]; acc[c * N + i] = v / 8192; } } } await breathe();
  const q = new Float32Array(NB * 4), T = new Float32Array(NB * 3), rot = (b, x, y, z, o, j) => { const X = q[b * 4], Y = q[b * 4 + 1], Z = q[b * 4 + 2], W = q[b * 4 + 3], ux = Y * z - Z * y + W * x, uy = Z * x - X * z + W * y, uz = X * y - Y * x + W * z; o[j] = x + 2 * (Y * uz - Z * uy); o[j + 1] = y + 2 * (Z * ux - X * uz); o[j + 2] = z + 2 * (X * uy - Y * ux); }, r = [0, 0, 0];
  for (const [n, e] of Object.entries(I)) {
    if (kid && !e.kid) continue; await breathe(); p.moves[n] = { at: at - p.row, n: e.n, dur: e.dur, sit: e.sit, capt: 1, ...(e.speed ? { speed: e.speed * (kid ? e.kid[0] : 1) } : {}) };
    for (let i = 0; i < e.n; i++) {
      const f = e.at + i; for (let b = 0; b < NB; b++) { let x = acc[b * 3 * N + f], y = acc[(b * 3 + 1) * N + f], z = acc[(b * 3 + 2) * N + f], w = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)); if (C) { const [X, Y, Z, W] = C[b], x0 = x, y0 = y, z0 = z, w0 = w; x = w0 * X + x0 * W + y0 * Z - z0 * Y; y = w0 * Y - x0 * Z + y0 * W + z0 * X; z = w0 * Z + x0 * Y - y0 * X + z0 * W; w = w0 * W - x0 * X - y0 * Y - z0 * Z; } q[b * 4] = x; q[b * 4 + 1] = y; q[b * 4 + 2] = z; q[b * 4 + 3] = w; }
      const g = kid ? e.kid[0] : 1, R = NB * 3; for (let b = 0; b < NB; b++) { const u = M.par[b]; if (u < 0) { T[0] = acc[R * N + f] * g; T[1] = acc[(R + 1) * N + f] * g + (kid ? e.kid[1] : 0); T[2] = acc[(R + 2) * N + f] * g; } else { rot(u, P[b][0] - P[u][0], P[b][1] - P[u][1], P[b][2] - P[u][2], r, 0); T[b * 3] = T[u * 3] + r[0]; T[b * 3 + 1] = T[u * 3 + 1] + r[1]; T[b * 3 + 2] = T[u * 3 + 2] + r[2]; } }
      for (let b = 0; b < NB; b++) { rot(b, P[b][0], P[b][1], P[b][2], r, 0); write(at + i, b, q[b * 4], q[b * 4 + 1], q[b * 4 + 2], q[b * 4 + 3], T[b * 3] - r[0], T[b * 3 + 1] - r[1], T[b * 3 + 2] - r[2]); }
    } at += e.n;
  } return at;
}
/** Os du crâne et ligne des lèvres au repos : [x, y, z] de la nuque, [y, z, demi-largeur] de la bouche (regard vers −z). */
export const VISAGE = { f: [[0, 1.5, .02], [1.5452, -.066, .0265]], m: [[0, 1.57, -.01], [1.6131, -.132, .0277]], fc: [[0, 1.244, 0], [1.2722, -.0505, .0229]], mc: [[0, 1.244, -.02], [1.2722, -.095, .0229]] };
