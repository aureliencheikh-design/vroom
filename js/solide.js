// Rien ne traverse rien : le corps des chattes est un vrai volume, du museau à la croupe, et tout ce qui bouge autour d'elles est solide.
import { angDiff, clamp, damp } from './util.js';

/** Avant et arrière du corps (m), rayon, hauteur qui doit passer. */
const AV = .185, AR = .085, RC = .105, HC = .36, PAS = .32, Q1 = { x: 0, z: 0 }, Q2 = { x: 0, z: 0 }, R0 = { x: 0, z: 0 };
const box = (x, z, hx, hz, y0, y1, ry) => ({ x, z, hx, hz, y0, y1, ry, cs: Math.cos(ry), sn: Math.sin(ry), on: true, vif: 1, noTop: true }), rond = (x, z, r, y0, y1) => ({ x, z, r, y0, y1, on: true, vif: 1, noTop: true });

export class Solides {
  constructor(g) { this.g = g; this.v = []; this.c = []; }
  /** Une fois par image : les gens, les chiens, les vélos et les voitures proches des chattes. */
  maj() {
    const g = this.g, L = g.L, v = this.v, A = g.cat.pos, B = g.mate.pos; v.length = 0; if (g.inCine) return; const pres = (x, z, r) => Math.abs(x - A.x) < r && Math.abs(z - A.z) < r || Math.abs(x - B.x) < r && Math.abs(z - B.z) < r;
    if (g.folk) for (const w of g.folk.all) {
      if (!w.on || w.hidden || w.y == null || w.creux || !pres(w.x, w.z, 3)) continue; const s = (w.look?.scale || 1) * (w.wide || 1), mv = w.busy > 0 ? w.move0 || w.move : w.move, assis = w.sit || w.kind === 'still' && /^(sit|read|drink|lap|talk[LR]|laugh|phoneS|fish|stretch|string|ground)/.test(mv), fx = Math.sin(w.yaw), fz = -Math.cos(w.yaw), k = w.child ? .75 : 1;
      if (w.bike) { v.push(box(w.x + fx * .34, w.z + fz * .34, .16, .82, w.y, w.y + 1.5, Math.atan2(fx, fz))); continue; }
      if (assis) { if (mv === 'ground') v.push(rond(w.x, w.z, .3 * k, w.y - .1, w.y + .85), rond(w.x + fx * .4, w.z + fz * .4, .2 * k, w.y - .1, w.y + .3)); else {
        // de près, chaque mollet et chaque pied compte, là où ils sont vraiment à cette image
        const J = pres(w.x, w.z, 1.5) && g.folk.jambes?.(w); if (J) for (const i of [0, 3]) { const a = J[i], b = J[i + 1], c = J[i + 2], y = w.y - .1, h = w.y + .5; v.push(rond((a.x + b.x) / 2, (a.z + b.z) / 2, .07 * k, y, h), rond(b.x, b.z, .06 * k, y, h), rond(c.x, c.z, .05 * k, y, h)); } else v.push(rond(w.x + fx * .42 * k, w.z + fz * .42 * k, .15 * k, w.y - .1, w.y + .5));
        v.push(rond(w.x, w.z, .24 * k, w.y + .4, w.y + 1.35));
      } continue; }
      v.push(rond(w.x, w.z, (w.ch > 0 ? .17 : .19) * s * k, w.y - .1, w.y + 1.7 * k));
      // tout près, les deux jambes comptent : une boîte tournée comme la personne, qui suit genoux, chevilles et pointes des pieds
      if (pres(w.x, w.z, 1.5)) { const J = g.folk.jambes?.(w); if (J) { let a = .1, b = -.1, c = .1, d = -.1; for (let i = 0; i < 6; i++) { if (J[i].y > w.y + .62) continue; const x = J[i].x - w.x, z = J[i].z - w.z, f = x * fx + z * fz, l = x * fz - z * fx, r = i % 3 === 2 ? .05 : i % 3 ? .065 : .08; a = Math.max(a, f + r); b = Math.min(b, f - r); c = Math.max(c, l + r); d = Math.min(d, l - r); } const m = (a + b) / 2, n = (c + d) / 2; v.push(box(w.x + fx * m + fz * n, w.z + fz * m - fx * n, (c - d) / 2, (a - b) / 2, w.y - .1, w.y + .85, Math.atan2(fx, fz))); } }
    }
    for (const d of g.bet?.chiens || []) if (d.k.root.visible && pres(d.pos.x, d.pos.z, 3)) { const s = d.r.s, a = d.k.yaw, y = d.pos.y; for (const e of [.26, 0, -.2]) v.push(rond(d.pos.x + Math.sin(a) * e * s, d.pos.z + Math.cos(a) * e * s, .13 * s, y - .1, y + .75 * s)); }
    for (const n of g.npcs || []) if (n.pos && n.root?.visible && !n.creux && pres(n.pos.x, n.pos.z, 3)) { const s = n.root.scale.x || 1, a = n.yaw || 0, y = n.pos.y, G = n.spec?.dog || n.spec?.model === 'dog' ? 1.35 : 1; for (const e of [.15, -.07]) v.push(rond(n.pos.x + Math.sin(a) * e * s * G, n.pos.z + Math.cos(a) * e * s * G, .1 * s * G, y - .1, y + .45 * s * G)); }
    for (const m of L.meubles || []) if (m?.o.visible && pres(m.o.position.x, m.o.position.z, 2)) v.push(box(m.o.position.x, m.o.position.z, m.hx, m.hz, m.o.position.y - .1, m.o.position.y + m.h, m.o.rotation.y));
    const V = g.bet?.vanne?.(); if (V?.on && pres(V.x, V.z, 9)) { const y = L.P.h(V.x, V.z); v.push(box(V.x, V.z, .93, 2.2, y - .5, y + 1.9, V.m.rotation.y)); }
    for (const q of L.cars || []) { if (q.m && !q.r && q.d) { if (q.m.visible && pres(q.m.position.x, q.m.position.z, 6)) v.push(box(q.m.position.x, q.m.position.z, .88, 2.1, -1, 1.45, q.m.rotation.y)); } else if (q.r && pres(q.x, q.z, 9)) { const y = L.P.h(q.x, q.z); v.push(q.toit ? box(q.x, q.z, 1.3, q.lon || 6, y - .5, y + (q.toit || 3), q.a) : box(q.x, q.z, .88, 2.08, y - .5, y + 1.45, q.a)); } }
  }
  /** Repousse un point de rayon R hors de tout ; renvoie l'obstacle touché. */
  sors(q, R, y, H, pas = PAS) {
    const ph = this.g.phys; let t = null, hf = 0; for (const c of this.c) { if (!c.on) continue; if (c.hf) { hf = 1; continue; } const [a, b] = ph.loc(c, q.x, q.z); let A = a, B = b;
      if (c.r) { const m = c.r + R, d2 = a * a + b * b; if (d2 >= m * m || !this.gene(c, q, y, H, pas)) continue; const d = Math.sqrt(d2); if (d < 1e-4) A = m; else { A = a * m / d; B = b * m / d; } }
      else { const X = c.hx + R, Z = c.hz + R, ua = Math.abs(a), ub = Math.abs(b); if (ua >= X || ub >= Z || !this.gene(c, q, y, H, pas)) continue; const da = ua - c.hx, db = ub - c.hz; if (da > 0 && db > 0) { const d = Math.hypot(da, db); if (d >= R) continue; A = Math.sign(a) * (c.hx + da * R / d); B = Math.sign(b) * (c.hz + db * R / d); } else { const m = Math.min(c.hx, c.hz); let S = null; if (this.ref && m < .15) { S = ph.loc(c, this.ref.x, this.ref.z); if (c.hx === m ? Math.abs(S[0]) < m : Math.abs(S[1]) < m) S = null; } // une cloison mince : on ressort du côté où se trouve le corps
        if (S && c.hx === m && ub < c.hz) A = Math.sign(S[0]) * X; else if (S && c.hz === m && ua < c.hx) B = Math.sign(S[1]) * Z; else if (X - ua < Z - ub) A = Math.sign(a || 1) * X; else B = Math.sign(b || 1) * Z; } }
      [q.x, q.z] = ph.wor(c, A, B); t = c; if (c.grille) this.gr = c.grille; }
    const S = hf ? (x, z) => this.haut(x, z) : (x, z) => ph.ground(x, z), G = S(q.x, q.z), top = y + pas + .06; if (G > top && G < y + 6) { const e = .08, gx = S(q.x + e, q.z) - S(q.x - e, q.z), gz = S(q.x, q.z + e) - S(q.x, q.z - e), l = Math.hypot(gx, gz); if (l > .02) { const m = Math.min(.12, (G - top) * 2 * e / l); q.x -= gx / l * m; q.z -= gz / l * m; t ||= this.roc; } } return t;
  }
  /** Un point est-il dans la matière ? La caméra s'en sert : elle ne finit jamais dans un meuble, un buisson ou un passant. */
  dans(x, y, z, R = .1) { const ph = this.g.phys, t = c => { if (!c.on || !ph.inside(c, x, z, c.grille ? .05 : R)) return false; const y0 = typeof c.y0 === 'function' ? c.y0(x, z) : c.y0; return y < ph.top(c, x, z) + R * .6 && y > y0 - R * .6; }; for (const c of ph.near(x, z, R)) if (t(c)) return true; for (const c of this.v) if (t(c)) return true; return ph.ground(x, z) > y - .05; }
  roc = { on: true, roc: 1 };
  haut(x, z) { const ph = this.g.phys; let h = ph.ground(x, z); for (const c of this.c) if (c.hf && c.on) { const t = ph.top(c, x, z); if (t > h) h = t; } return h; }
  gene(c, q, y, H, pas) { const t = this.g.phys.top(c, q.x, q.z); if (t <= y + pas) return false; const y0 = typeof c.y0 === 'function' ? c.y0(q.x, q.z) : c.y0; return y0 < y + H; }
  /** De combien un point s'enfonce dans quelque chose. */
  fond(x, z, R, y, H, pas) { Q1.x = x; Q1.z = z; this.sors(Q1, R, y, H, pas); return Math.hypot(Q1.x - x, Q1.z - z); }
  autour(c, r = .75) { const p = c.pos, l = this.c; l.length = 0; for (const q of this.g.phys.near(p.x, p.z, r)) l.push(q); if (!c.geste) for (const q of this.v) if (Math.abs(q.x - p.x) < r + (q.r || q.hz) && Math.abs(q.z - p.z) < r + (q.r || q.hz)) l.push(q); const o = c === this.g.cat ? this.g.mate : c === this.g.mate ? this.g.cat : null; if (c.libre > 0) { if (o && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) > .55) c.libre = 0; } else if (o && !o.hide && !(c === this.g.cat && !(c.wish && Math.abs(c.wish.x) + Math.abs(c.wish.z) > .1)) && !this.g.car?.bag && Math.abs(o.pos.y - p.y) < .45 && !o.jump && !c.jump) { const s = Math.sin(o.yaw), k = Math.cos(o.yaw); for (const e of [AV - .02, -AR]) l.push({ ...rond(o.pos.x + s * e, o.pos.z + k * e, .075, o.pos.y - .1, o.pos.y + .42), amie: 1 }); } return l; }
  /** Là où elle va se poser, le corps entier doit tenir : on décale l'arrivée si besoin. */
  pose(c, t) { const p = c.pos, x = p.x, y = p.y, z = p.z, a = c.yaw; p.x = t.x; p.y = t.y; p.z = t.z; c.yaw = Math.atan2(t.x - x, t.z - z); this.autour(c); this.c = this.c.filter(q => !q.amie); let r = null; if (this.creux(c, RC) > .035) { const l = this.libre(c); if (l && Math.abs(this.g.phys.floor(l[0], l[1], t.y) - t.y) < .12) r = { ...t, x: l[0], z: l[1] }; } p.x = x; p.y = y; p.z = z; c.yaw = a; return r || t; }
  /** Une place à côté de l'autre chatte, sur le même perchoir. */
  voisin(c, t) { const l = this.g.cat.pos, ph = this.g.phys; if (Math.hypot(t.x - l.x, t.z - l.z) > .44 || Math.abs(t.y - l.y) > .5) return t; const p = c.pos, X = p.x, Y = p.y, Z = p.z, a = c.yaw; let r = null; for (const d of [.42, .55, .7]) { for (let i = 0; i < 12 && !r; i++) { const x = l.x + Math.sin(i * .5236) * d, z = l.z + Math.cos(i * .5236) * d; if (Math.abs(ph.floor(x, z, t.y + .1) - t.y) > .1) continue; p.x = x; p.y = t.y; p.z = z; c.yaw = Math.atan2(x - X, z - Z); this.autour(c); this.c = this.c.filter(q => !q.amie); if (this.creux(c, RC) <= .035) r = { ...t, x, z }; } if (r) break; } p.x = X; p.y = Y; p.z = Z; c.yaw = a; return r; }
  /** La pose libre la plus proche, quand elle est coincée. */
  libre(c) { const p = c.pos, x = p.x, z = p.z, a = c.yaw; let r = null; for (const d of [0, .05, .1, .16, .24, .34]) { let m = 9; for (let i = 0; i < (d ? 10 : 1); i++) { p.x = x + Math.sin(i * .6283) * d; p.z = z + Math.cos(i * .6283) * d; for (let k = 0; k < 14; k++) { const v = (k + 1 >> 1) * (k & 1 ? .45 : -.45); if (Math.abs(v) >= m) break; c.yaw = a + v; if (this.creux(c, RC) <= .02) { m = Math.abs(v); r = [p.x, p.z, v]; } } } if (r) break; } p.x = x; p.z = z; c.yaw = a; return r; }
  /** De combien le corps entier s'enfonce, là où il est. */
  creux(c, R) { const p = c.pos, s = Math.sin(c.yaw), k = Math.cos(c.yaw); return Math.max(this.fond(p.x + s * AV, p.z + k * AV, R, p.y, HC), this.fond(p.x - s * AR, p.z - k * AR, R, p.y, HC), this.fond(p.x + s * .05, p.z + k * .05, R, p.y, HC)); }
  gens = { on: true, vif: 1 };
  /** Quelqu'un est dans le corps : elle s'écarte d'un bloc, du côté le plus court, au lieu d'être tirée des deux bouts. */
  ecarte(c, y) {
    const p = c.pos, ph = this.g.phys; let t = 0; for (const q of this.v) { if (!q.on || Math.hypot(q.x - p.x, q.z - p.z) > 1.1 + (q.r || Math.max(q.hx, q.hz)) || !this.gene(q, p, y, HC, PAS)) continue; const s = Math.sin(c.yaw), k = Math.cos(c.yaw), P = [AV, AV / 2, 0, -AR].map(e => [p.x + s * e, p.z + k * e]);
      if (q.r) { const m = q.r + RC, n = AV / 2 - AR / 2; let dx = p.x + s * n - q.x, dz = p.z + k * n - q.z, l = Math.hypot(dx, dz); if (l < .02) { dx = -k; dz = s; l = 1; } dx /= l; dz /= l; let u = 0; for (const [x, z] of P) { const X = x - q.x, Z = z - q.z, b = X * dx + Z * dz, e = X * X + Z * Z; if (e < m * m) u = Math.max(u, -b + Math.sqrt(Math.max(0, b * b - e + m * m))); } if (u > .001) { u = Math.min(u, .3); p.x += dx * u; p.z += dz * u; t = 1; } continue; }
      const X = q.hx + RC, Z = q.hz + RC; let on = 0, m = [0, 0, 0, 0]; for (const [x, z] of P) { const [a, b] = ph.loc(q, x, z); if (Math.abs(a) < X && Math.abs(b) < Z) on = 1; m[0] = Math.max(m[0], X - a); m[1] = Math.max(m[1], X + a); m[2] = Math.max(m[2], Z - b); m[3] = Math.max(m[3], Z + b); } if (!on) continue; let i = 0; for (let j = 1; j < 4; j++) if (m[j] < m[i]) i = j; const u = Math.min(m[i], .3); if (u < .001) continue; const [a, b] = ph.loc(q, p.x, p.z), [nx, nz] = ph.wor(q, a + (i === 0 ? u : i === 1 ? -u : 0), b + (i === 2 ? u : i === 3 ? -u : 0)); p.x = nx; p.z = nz; t = 1; }
    return t;
  }
  /** Fait tenir le corps entier d'une chatte là où elle est : elle glisse le long des murs et tourne avec eux. */
  corps(c) {
    const p = c.pos, y = p.y, x0 = p.x, z0 = p.z, yaw0 = c.yaw, b0 = c.bon; this.autour(c); this.gr = null; this.ref = R0; R0.x = x0; R0.z = z0; if (b0?.ok && Math.abs(b0.x - x0) < .25 && Math.abs(b0.z - z0) < .25) { R0.x = b0.x; R0.z = b0.z; } let hit = null, gx = 0, gz = 0;
    if (this.v.length && this.ecarte(c, y)) hit = this.gens;
    for (let i = 0; i < 5; i++) { const s = Math.sin(c.yaw), k = Math.cos(c.yaw), F = { x: p.x + s * AV, z: p.z + k * AV }, B = { x: p.x - s * AR, z: p.z - k * AR }, h1 = this.sors(F, RC, y, HC), h2 = this.sors(B, RC, y, HC); if (!h1 && !h2) break; hit = h1 || h2; if (h1) { gx += F.x - p.x - s * AV; gz += F.z - p.z - k * AV; } const ux = F.x - B.x, uz = F.z - B.z; if (ux * ux + uz * uz > 1e-3) c.yaw += clamp(angDiff(c.yaw, Math.atan2(ux, uz)), -.4, .4); const s2 = Math.sin(c.yaw), k2 = Math.cos(c.yaw), m = (AV - AR) / 2; p.x = (F.x + B.x) / 2 - s2 * m; p.z = (F.z + B.z) / 2 - k2 * m; Q2.x = p.x + s2 * m; Q2.z = p.z + k2 * m; const mx = Q2.x, mz = Q2.z; if (this.sors(Q2, RC, y, HC)) { p.x += Q2.x - mx; p.z += Q2.z - mz; } }
    const B = c.bon ||= { x: p.x, y: p.y, z: p.z, a: c.yaw, ok: 0 };
    if (hit) { if (this.creux(c, RC) > .035) { // trop étroit pour se retourner : elle garde la pose et recule, comme un vrai chat
        if (B.ok && Math.abs(B.x - x0) < .3 && Math.abs(B.z - z0) < .3 && Math.abs(B.y - p.y) < .35) { const w = c.wish, l = w ? Math.hypot(w.x, w.z) : 0, m = l > .1 ? Math.min(.05, (this.dt || .016) * 1.1) / l : 0; c.yaw = B.a; let fait = 0; for (const [vx, vz] of [[w?.x * m, w?.z * m], [Math.sin(B.a) * m * -.7, Math.cos(B.a) * m * -.7]]) { if (!m) break; p.x = B.x + vx; p.z = B.z + vz; for (let i = 0; i < 4; i++) { const s = Math.sin(c.yaw), k = Math.cos(c.yaw), F = { x: p.x + s * AV, z: p.z + k * AV }, A = { x: p.x - s * AR, z: p.z - k * AR }; if (!this.sors(F, RC, y, HC) & !this.sors(A, RC, y, HC)) break; const a = F.x - p.x - s * AV, b = F.z - p.z - k * AV, a2 = A.x - p.x + s * AR, b2 = A.z - p.z + k * AR; p.x += a + a2; p.z += b + b2; } if (this.creux(c, RC) <= .035 && Math.hypot(p.x - B.x, p.z - B.z) < .12) { fait = 1; break; } } if (!fait) { p.x = B.x; p.z = B.z; if (this.creux(c, RC) > .06) B.ok = 0; else if (l > .1 && (B.t = (B.t || 0) + (this.dt || .016)) > 1.2) { B.ok = 0; B.t = 0; } } else B.t = 0; c.coinc = 1; }
        else { p.x = x0; p.z = z0; c.yaw = yaw0; const L = this.libre(c); if (L) { const k = .4; p.x += (L[0] - x0) * k; p.z += (L[1] - z0) * k; c.yaw += L[2] * k; } else for (let i = 0; i < 3; i++) { Q2.x = p.x; Q2.z = p.z; if (!this.sors(Q2, .085, y, HC)) break; p.x = Q2.x; p.z = Q2.z; } } } }
    if (!hit || this.creux(c, RC) <= .035) { B.x = p.x; B.y = p.y; B.z = p.z; B.a = c.yaw; B.ok = 1; }
    // le nez contre un obstacle : elle s'arrête au lieu de marcher sur place
    const l = Math.hypot(gx, gz), s = Math.sin(c.yaw), k = Math.cos(c.yaw); if (hit?.amie && l > 1e-4) { c.serre = (c.serre || 0) + 1; if (c.serre > 45) { c.libre = 1; c.serre = 0; } } else if (!hit) c.serre = 0; c.nez = l > 1e-4 && (gx * s + gz * k) / l < -.8 ? 1 : 0; c.touche = hit; this.ref = null; return hit;
  }
  /** Quelque chose de bas au-dessus des oreilles : elle se tasse. */
  plafond(c) { const p = c.pos, s = Math.sin(c.yaw), k = Math.cos(c.yaw), ph = this.g.phys; for (const q of this.c) { const b = typeof q.y0 === 'function' ? q.y0(p.x, p.z) : q.y0; if (q.on && b > p.y + .3 && b < p.y + .5 && (ph.inside(q, p.x + s * .2, p.z + k * .2, .06) || ph.inside(q, p.x, p.z, .04))) return 1.1; } return 0; }
  /** Entre deux barreaux : elle vise l'écart, se fait toute mince et passe. */
  devantGrille(c, s, wx, wz) {
    const p = c.pos, L = Math.hypot(s[2] - s[0], s[3] - s[1]), ux = (s[2] - s[0]) / L, uz = (s[3] - s[1]) / L, u = (p.x - s[0]) * ux + (p.z - s[1]) * uz, d = -(p.x - s[0]) * uz + (p.z - s[1]) * ux, e = Math.sign(d) || 1, nx = uz * e, nz = -ux * e; if (u < -.1 || u > L + .1 || wx * nx + wz * nz < .55 || Math.abs(d) > .6) return false;
    const N = 15, k = clamp(Math.round(u / L * N), 1, N - 1), gx = s[0] + ux * k / N * L, gz = s[1] + uz * k / N * L, ph = this.g.phys, X = gx + nx * .5, Z = gz + nz * .5, y = ph.floor(X, Z, p.y + .3, .4); if (Math.abs(y - p.y) > .75 || ph.ground(X, Z) < p.y - .75) return false; this.c = [...ph.near(X, Z, .5)].filter(q => q.on && !q.grille); if (this.fond(X, Z, RC, y, HC) > .04) return false; for (const q of this.v) if (q.r && Math.hypot(q.x - X, q.z - Z) < q.r + RC) return false;
    c.fauf = { gx, gz, nx, nz, ux, uz, d: Math.abs(d), l: (p.x - gx) * ux + (p.z - gz) * uz, t: 0 }; return true;
  }
  faufile(c, dt) { const f = c.fauf, p = c.pos, a = Math.min(1, (f.t += dt) / .22), k = 1 - a * a * (3 - 2 * a); if (f.t > .16) f.d -= dt * 1.25; p.x = f.gx - f.nx * f.d + f.ux * f.l * k; p.z = f.gz - f.nz * f.d + f.uz * f.l * k; c.yaw += angDiff(c.yaw, Math.atan2(f.nx, f.nz)) * Math.min(1, dt * 16); c.speed = 1.25; c.mince = damp(c.mince || 0, 1, 16, dt); c.crouch = Math.max(c.crouch, .35); c.bump = null; c.nez = 0; if (f.d < -.36) { c.fauf = null; c.bon = null; } }
  /** La queue se dresse quand il n'y a pas la place derrière. */
  queue(c, dt) { const s = Math.sin(c.yaw), k = Math.cos(c.yaw), p = c.pos; let u = 0; if (this.c.length) for (const e of [.24, .33]) if (this.fond(p.x - s * e, p.z - k * e, .03, p.y, .3, .1) > 0) { u = 1; break; } c.qMur = damp(c.qMur || 0, u, u ? 14 : 4, dt); }
  /** Un saut peut-il passer sans rien heurter ? Renvoie la hauteur d'arc qui convient, ou -1. */
  arc(c, t, sauf) {
    const p = c.pos, d = Math.hypot(t.x - p.x, t.z - p.z), dy = t.y - p.y; if (d < .1) return 0; const s = (t.x - p.x) / d, k = (t.z - p.z) / d, ph = this.g.phys, l = this.c; l.length = 0; for (const q of ph.near(p.x + s * d / 2, p.z + k * d / 2, d / 2 + .4)) if (q !== sauf && q.on && !q.amie) l.push(q);
    const h0 = Math.max(.22, .3 + d * .05) + (dy > 0 ? 0 : -dy * .12); for (const plus of [0, .3, .65]) { let ok = true; for (let i = 2; i <= 9 && ok; i++) { const u = i / 10, [kx, y] = trajet(u, p.y, t.y, h0 + plus), x = p.x + s * d * kx, z = p.z + k * d * kx; for (const e of [.17, -.08]) if (this.fond(x + s * e, z + k * e, .05, y, .3, .04) > .02) { ok = false; break; } } if (ok) return plus; } return -1;
  }
}
/** Le chemin d'un saut : d'abord vers le haut quand on grimpe, d'abord vers l'avant quand on descend. */
export function trajet(k, a, b, h) { const dy = b - a, top = Math.max(a, b) + h, u = dy > 0 ? .62 : .4, y = k < u ? a + (top - a) * (1 - (1 - k / u) ** 2) : top + (b - top) * ((k - u) / (1 - u)) ** 2, e = 1 + Math.min(Math.abs(dy), 1.7) * (dy > 0 ? 1 : .55); return [dy > 0 ? k ** e : 1 - (1 - k) ** e, y]; }
