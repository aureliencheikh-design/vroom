// Gestes ajoutés aux passants : s'agenouiller pour caresser un chat, courir, danser, s'asseoir dans l'herbe, pêcher.
// Chaque os porte une transformation globale (quaternion, translation) appliquée à la pose de repos ; on repart de « idle » et on tourne membre par membre.
import * as THREE from 'three';
const Q = (x = 0, z = 0, y = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), V = (a) => new THREE.Vector3(...a), TAU = Math.PI * 2;
const JOINTS = { // hanche, genou, cheville, épaule, coude, poignet, base du crâne (côté gauche, x < 0)
  f: [[-.09, .89, .003], [-.098, .458, .003], [-.12, .087, .027], [-.165, 1.36, .055], [-.369, 1.198, .053], [-.523, 1.056, -.032], [0, 1.5, .06]],
  m: [[-.116, .852, -.014], [-.0955, .491, -.018], [-.121, .124, .009], [-.201, 1.416, .018], [-.4055, 1.225, .036], [-.58, 1.046, -.07], [0, 1.57, .022]],
  fc: [[-.058, .674, -.015], [-.07, .391, -.045], [-.087, .087, .004], [-.153, 1.119, .013], [-.33, .966, .028], [-.466, .817, -.063], [0, 1.244, 0]] }; JOINTS.mc = JOINTS.fc;
const S = Math.sin, C = Math.cos;
const SIT = { sit: 1, h: .50, dz: .04, lean: .06, head: .04, tL: [1.5, .10], sL: .06, fL: 0, tR: [1.5, .10], sR: .10, fR: 0, tw: 0 };
/** Réglages d'une pose, u = 0..1 dans le geste. Angles en radians, positifs vers l'avant ; L et R = [avant, écart]. h = hauteur du bassin (part de la jambe). */
const MOVES = {
  kneel: [10, 2.6, null, u => ({ h: .53, dz: .02, lean: .34 + .03 * S(u * TAU), head: .30, tL: [-.12], sL: -1.5, fL: -1.3, tR: [1.42], sR: .02, uL: [.55, .1], lL: 1.0, uR: [.95 + .16 * S(u * TAU), .06], lR: 1.18 + .24 * S(u * TAU + .6), tw: 0 })],
  ground: [6, 5, null, u => ({ h: .16, dz: .05, lean: -.16 + .02 * S(u * TAU), head: .12, tL: [1.95, -.12], sL: .62, fL: .5, tR: [1.72, -.1], sR: 1.3, fR: 1.0, uL: [-.55, .16], lL: -.35, uR: [.75, .1], lR: 1.35, tw: .05 * S(u * TAU) })],
  run: [20, .7, 2.55, u => { const a = u * TAU, sw = S(a), leg = p => { const s = S(p), k = Math.max(0, C(p + .35)); return [s > 0 ? .75 * s : .55 * s, (s > 0 ? .75 * s : .55 * s) - .35 - 1.25 * k * k]; }, [tl, sl] = leg(a), [tr, sr] = leg(a + Math.PI); return { h: .955 + .035 * C(a * 2 + .5), lean: .13, head: -.06, tL: [tl], sL: sl, fL: sl * .8 + .1, tR: [tr], sR: sr, fR: sr * .8 + .1, uL: [-.62 * sw - .1, .1], lL: 1.25 - .5 * sw, uR: [.62 * sw - .1, .1], lR: 1.25 + .5 * sw, tw: .16 * sw }; }],
  dance: [24, 2.03, null, u => { const a = u * TAU, b = a * 2; return { h: .95 - .045 * Math.abs(S(b)), dx: .05 * S(a), lean: .06 + .05 * S(b), head: .12 * S(b * 2), tL: [.2 + .12 * S(a), .06], sL: -.18 + .1 * S(a), fL: 0, tR: [.2 - .12 * S(a), .06], sR: -.18 - .1 * S(a), fR: 0, uL: [1.5 + .5 * S(b), .5], lL: 2.6 + .3 * S(b), uR: [.4 - .4 * S(b), .6], lR: 1.7 - .5 * S(b + 1), tw: .28 * S(a) }; }],
  fish: [6, 6, null, u => ({ sit: 1, h: .50, dz: .04, lean: .16 + .015 * S(u * TAU), head: .05, tL: [1.5, .16], sL: .1, fL: 0, tR: [1.5, .16], sR: .1, fR: 0, uL: [.62, 0], lL: 1.42, uR: [.55, 0], lR: 1.3, tw: 0 })],
  // assis sur un banc : écouter, raconter, rire, lire, boire, s'étirer, se pencher vers un chat (hy > 0 : la tête tourne vers sa gauche)
  sitL: [8, 5.2, null, u => ({ ...SIT, hy: .62 + .06 * S(u * TAU), tw: .16, head: .04 + .05 * Math.max(0, S(u * TAU * 2)), uL: [.30, .12], lL: 1.0, uR: [.42, .02], lR: 1.12 })],
  sitR: [8, 5.6, null, u => ({ ...SIT, hy: -.62 - .06 * S(u * TAU), tw: -.16, head: .04 + .05 * Math.max(0, S(u * TAU * 2)), uL: [.42, .02], lL: 1.12, uR: [.30, .12], lR: 1.0, tL: [1.62, -.06], sL: .42 })],
  talkL: [20, 3.6, null, u => { const a = u * TAU; return { ...SIT, lean: .10 + .04 * S(a), hy: .55 + .10 * S(a * 2), tw: .22, head: .06 * S(a * 3), uL: [.45 + .30 * S(a * 2), .22 + .12 * S(a)], lL: 1.55 + .45 * S(a * 2 + .8), uR: [.50 + .25 * S(a * 2 + 1.5), .10], lR: 1.60 + .40 * S(a * 3) }; }],
  talkR: [20, 3.9, null, u => { const a = u * TAU; return { ...SIT, lean: .10 + .04 * S(a), hy: -.55 - .10 * S(a * 2), tw: -.22, head: .06 * S(a * 3), uR: [.45 + .30 * S(a * 2), .22 + .12 * S(a)], lR: 1.55 + .45 * S(a * 2 + .8), uL: [.40 + .22 * S(a * 3 + 1.5), .10], lL: 1.45 + .35 * S(a * 2) }; }],
  laugh: [16, 1.9, null, u => { const a = u * TAU, q = .5 + .5 * S(a * 4); return { ...SIT, lean: -.10 - .05 * q, head: -.20 - .06 * q, hy: .12 * S(a), uL: [.62, .05], lL: 1.75 + .06 * q, uR: [.35, .12], lR: 1.05, tL: [1.55, .1], sL: .1 }; }],
  read: [10, 7, null, u => ({ ...SIT, lean: .10, head: .30 + .03 * S(u * TAU), hy: .10 * S(u * TAU), uL: [.55, -.06], lL: 1.72, uR: [.55, -.06], lR: 1.72 + .22 * Math.max(0, S(u * TAU) - .75) * 4 })],
  drink: [18, 6, null, u => { const k = Math.max(0, S(u * TAU)) ** .7; return { ...SIT, lean: .04 - .05 * k, head: .06 - .20 * k, uL: [.38, .05], lL: 1.1, uR: [.60 + .55 * k, .16 * k], lR: 1.45 + .85 * k }; }],
  stretch: [20, 5, null, u => { const k = S(u * Math.PI) ** 2; return { ...SIT, lean: .05 - .22 * k, head: .05 - .22 * k, uL: [.4 + 2.35 * k, .35 * k], lL: 1.1 + 1.7 * k, uR: [.4 + 2.45 * k, .35 * k], lR: 1.1 + 1.75 * k, tL: [1.5 - .2 * k, .1], sL: .1 + .35 * k, tR: [1.5 - .2 * k, .1], sR: .1 + .35 * k }; }],
  down: [14, 2.4, null, u => { const a = u * TAU; return { ...SIT, lean: .56 + .03 * S(a), head: .22, hy: -.12, uL: [.75, .06], lL: 1.5, uR: [.35 + .14 * S(a), .10], lR: .45 + .16 * S(a + .5), tw: .12 }; }],
  clap: [12, .62, null, u => { const k = .5 + .5 * C(u * TAU); return { ...SIT, lean: .06, head: -.08, uL: [.85, .10 * k - .10], lL: 1.65, uR: [.85, .10 * k - .10], lR: 1.65 }; }],
  // debout
  wave: [16, 1.5, null, u => { const a = u * TAU; return { h: .995, lean: .08, head: .12, tL: [.03], sL: -.03, fL: 0, tR: [-.03], sR: -.04, fR: 0, uL: [.05, .08], lL: .22, uR: [1.1, .35], lR: 2.15 + .35 * S(a * 2), tw: .04 * S(a) }; }],
  photo: [8, 4, null, u => ({ h: .93, lean: .26 + .02 * S(u * TAU), head: .16, tL: [.42], sL: -.30, fL: 0, tR: [-.02], sR: -.36, fR: .02, uL: [1.05, -.10], lL: 1.75, uR: [1.05, -.10], lR: 1.75, tw: 0 })],
  point: [12, 3.2, null, u => ({ h: .995, lean: .05, head: .10 + .04 * S(u * TAU), tL: [.02], sL: -.03, fL: 0, tR: [-.04], sR: -.04, fR: 0, uL: [.05, .08], lL: .30, uR: [1.18 + .05 * S(u * TAU * 2), -.02], lR: 1.30 + .05 * S(u * TAU * 2), tw: .06 })],
  // musiciens de rue et marchands
  accordeon: [20, 1.36, null, u => { const a = u * TAU, k = .5 + .5 * S(a); return { h: .985, dx: .02 * S(a), lean: .02 + .03 * S(a * 2), head: .12 + .05 * S(a * 2), tL: [.06, .06], sL: -.04, fL: 0, tR: [.02, .06], sR: -.05, fR: 0, uL: [.42, .22 + .34 * k], lL: 1.5, uR: [.42, .16], lR: 1.62, tw: .05 * S(a) }; }],
  guitare: [16, .68, null, u => { const a = u * TAU; return { h: .985, dx: .015 * S(a * .5), lean: .04 + .015 * S(a), head: .20 + .04 * S(a), tL: [.10, .05], sL: -.12, fL: 0, tR: [-.02, .05], sR: -.05, fR: 0, uL: [.55, .42], lL: 1.95, uR: [.22, .34], lR: 1.38 + .16 * S(a * 2), tw: .10 }; }],
  crie: [14, 1.7, null, u => { const a = u * TAU, k = Math.max(0, S(a)); return { h: .99, lean: .06 + .03 * k, head: -.10 - .08 * k, tL: [.10, .05], sL: -.05, fL: 0, tR: [-.05, .04], sR: -.05, fR: 0, uL: [.95, .22], lL: 2.45, uR: [.5 + .7 * k, .35], lR: 1.3 + .4 * k, tw: .12 * S(a) }; }],
  statue: [2, 9, null, () => ({ h: 1, lean: .0, head: .06, tL: [.18], sL: -.05, fL: 0, tR: [-.1], sR: -.12, fR: -.02, uL: [-.2, .5], lL: .4, uR: [1.9, .3], lR: 2.7, tw: .1 })],
  preach: [16, 3.4, null, u => { const a = u * TAU; return { h: .99, lean: .05 + .03 * S(a), head: -.12 + .1 * S(a * 2), tL: [.04], sL: -.02, fL: 0, tR: [-.03], sR: -.03, fR: 0, uL: [.7 + .5 * S(a), .3], lL: 1.7 + .5 * S(a), uR: [.75 + .5 * S(a + 2), .3], lR: 1.8 + .5 * S(a * 2 + 1), tw: .1 * S(a) }; }],
};
export const EXTRA = Object.values(MOVES).reduce((n, m) => n + m[0], 0);
/** read(rangée, os) → { q, t } ; write(rangée, os, q, t). Ajoute les gestes au squelette p nommé k, juste après ses images d'origine. */
export function addPoses(k, p, read, write) {
  const J = JOINTS[k], base = p.row + p.moves.idle.at, B = Array.from({ length: 28 }, (_, b) => read(base, b)); let at = p.frames;
  const put = (b, v) => v.clone().applyQuaternion(B[b].q).add(B[b].t), mir = a => V([-a[0], a[1], a[2]]), side = s => ({ hip: put(0, s < 0 ? V(J[0]) : mir(J[0])), knee: put(s < 0 ? 20 : 24, s < 0 ? V(J[1]) : mir(J[1])), ank: put(s < 0 ? 21 : 25, s < 0 ? V(J[2]) : mir(J[2])), sho: put(3, s < 0 ? V(J[3]) : mir(J[3])), elb: put(s < 0 ? 7 : 14, s < 0 ? V(J[4]) : mir(J[4])), wri: put(s < 0 ? 8 : 15, s < 0 ? V(J[5]) : mir(J[5])) }), LJ = side(-1), RJ = side(1), skull = put(3, V(J[6])), mid = LJ.hip.clone().add(RJ.hip).multiplyScalar(.5), leg = mid.y;
  // direction naturelle de chaque bras au repos, pour viser à partir de la verticale
  const down = (a, b) => { const d = b.clone().sub(a).normalize(); return new THREE.Quaternion().setFromUnitVectors(d, new THREE.Vector3(0, -1, 0)); };
  for (const [name, [n, dur, speed, f]] of Object.entries(MOVES)) {
    p.moves[name] = { at, n, dur, ...(speed ? { speed: speed * leg / .87 } : {}) };
    for (let i = 0; i < n; i++) {
      const o = f(i / n), row = p.row + at + i, out = (b, R, from, to) => { const { q, t } = B[b]; write(row, b, R.clone().multiply(q), t.clone().sub(from).applyQuaternion(R).add(to)); }, hipT = V([o.dx || 0, leg * (o.h - 1), o.dz || 0]), P = (b, R, a, c) => c.clone().sub(a).applyQuaternion(R).add(b);
      const Rp = Q(-(o.lean || 0) * .25, 0, (o.tw || 0) * -.4), Rs = Q(-(o.lean || 0), 0, o.tw || 0), m2 = mid.clone().add(hipT); out(0, Rp, mid, m2); out(1, Q(-(o.lean || 0) * .62, 0, (o.tw || 0) * .4), mid, m2); for (const b of [2, 3, 6, 13]) out(b, Rs, mid, m2); const sk = P(m2, Rs, mid, skull), Rh = Q(-(o.lean || 0) * .55 - (o.head || 0), 0, (o.tw || 0) * .2 + (o.hy || 0)); out(4, Q(-(o.lean || 0) * .8 - (o.head || 0) * .4, 0, (o.tw || 0) * .6 + (o.hy || 0) * .5), skull, sk); out(5, Rh, skull, sk);
      for (const [j, s, T, sh, ft, u, l, bs] of [[LJ, -1, o.tL, o.sL, o.fL, o.uL, o.lL, [20, 21, 22, 23, 7, 8, 9, 10, 11, 12]], [RJ, 1, o.tR, o.sR, o.fR, o.uR, o.lR, [24, 25, 26, 27, 14, 15, 16, 17, 18, 19]]]) {
        const h = P(m2, Rp, mid, j.hip), Rt = Q(T[0], s * (T[1] || 0)), kn = P(h, Rt, j.hip, j.knee), Rk = Q(sh, s * (T[1] || 0) * .3), an = P(kn, Rk, j.knee, j.ank), Rf = Q(ft || 0); out(bs[0], Rt, j.hip, h); out(bs[1], Rk, j.knee, kn); out(bs[2], Rf, j.ank, an); out(bs[3], Rf, j.ank, an);
        const so = P(m2, Rs, mid, j.sho), Ru = Q(u[0], s * (u[1] || 0)).multiply(down(j.sho, j.elb)), el = P(so, Ru, j.sho, j.elb), Rl = Q(l, s * (u[1] || 0) * .3).multiply(down(j.elb, j.wri)), wr = P(el, Rl, j.elb, j.wri); out(bs[4], Ru, j.sho, so); out(bs[5], Rl, j.elb, el); for (let b = 6; b < 10; b++) out(bs[b], Rl, j.wri, wr); }
    } at += n;
  }
}
