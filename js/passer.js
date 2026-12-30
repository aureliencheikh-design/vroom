// Touche de test : passe l'étape en cours, et elle seule. Maintenir la croix vers le bas, ou K au clavier.
// Une scène parlée défile en accéléré ; une étape à jouer est faite à la place du joueur, avec les vrais gestes, pour que la suite s'enchaîne comme d'habitude.
import * as THREE from 'three';
const $ = s => document.querySelector(s), V3 = (x, y, z) => new THREE.Vector3(x, y, z), OU = a => typeof a.pos === 'function' ? a.pos() : a.pos;
export class Passer {
  constructor(g) { this.g = g; this.libre = 0; this.min = 0; this.t = 0; const e = this.e = document.createElement('div'); e.id = 'passe'; e.hidden = true; e.style.cssText = 'position:fixed;left:50%;top:12%;transform:translateX(-50%);z-index:9;padding:.45em 1.1em;border-radius:2em;background:#000a;color:#fff;font-weight:600;pointer-events:none'; e.textContent = 'Test : étape passée'; document.body.append(e); }
  /** Avance vite jusqu'à ce que la main soit rendue, et au moins `min` secondes de jeu. */
  file(min = .5) { const g = this.g; this.min = min; this.libre = this.t = 0; if (!g.vite) { g.vite = 1; this.son(0); } this.e.hidden = false; }
  son(k) { const s = this.g.snd; if (s.on) s.master?.gain.setTargetAtTime(k ? s.vol : 0, s.ctx.currentTime, k ? .25 : .03); }
  fin() { const g = this.g; g.vite = 0; g.barkQ.length = 0; this.son(1); clearTimeout(this.c); this.c = setTimeout(() => { if (!g.vite) this.e.hidden = true; }, 900); }
  /** Un pas de temps rejoué en accéléré. */
  pas(dt = .05) { const g = this.g; g.update(dt); g.barks(dt); this.t += dt; this.min -= dt; this.libre = g.inCine || g.mash || g.lock || g.sel ? 0 : this.libre + dt; if (this.t > 240 || g.state !== 'play' || !$('#end').hidden || (this.libre > .35 && this.min <= 0)) this.fin(); }
  update() { const t0 = performance.now(); for (let i = 0; i < 12 && this.g.vite && !this.g.loading && performance.now() - t0 < 18; i++) this.pas(); }
  /** Une place libre à côté d'un point, à la même hauteur. */
  place(q, r0 = .5, pas) { const P = this.g.phys; for (const r of [r0, r0 * .7, r0 * 1.5, r0 * 2.2]) for (let k = 0; k < 12; k++) { const a = k * TAU12 + .7, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r, y = P.floor(x, z, q.y + .4); if (Math.abs(y - q.y) > .5 || P.blocked(x, y + .18, z, .13) || (pas && Math.hypot(x - pas.x, z - pas.z) < .35)) continue; return V3(x, y, z); } return V3(q.x, P.floor(q.x, q.z, q.y + .4), q.z); }
  /** Pose les deux chattes près d'un point ; celle qui tient quelque chose ne bouge pas. */
  va(q, pile) { const g = this.g, c = g.cat, m = g.mate, p = pile ? V3(q.x, g.phys.floor(q.x, q.z, q.y + .4), q.z) : this.place(q); c.ride = null; g.place(c, p.x, p.z, Math.atan2(q.x - p.x, q.z - p.z), p.y + .05); if (!m.hold && !m.lockMode && m.ctl !== 'stay') { const o = this.place(q, .9, p); g.place(m, o.x, o.z, c.yaw, o.y + .05); } g.snapCam(); }
  /** Fait un geste de l'histoire à la place du joueur, avec la chatte qui en est capable. */
  fais(id, w, min) { const g = this.g, a = g.acts.get(id); if (!a) return false; const k = a.who || w; if (k && g.active !== k) g.control(k); if (a.cond && !a.cond()) return false; this.va(OU(a)); this.file(min); Promise.resolve(a.run(g.cat)).catch(e => console.warn('passer', id, e)); return true; }
  /** Va à un endroit qui déclenche la suite. */
  vers(x, y, z) { this.va(V3(x, y, z), true); this.file(.8); return true; }
  press() {
    const g = this.g; if (g.state !== 'play' || g.loading || g.busyR || g.vite || !$('#end').hidden || !$('#map').hidden || !$('#shop').hidden || g.carte?.on || g.journal?.on || g.carnet?.on) return;
    if (g.napping) g.napping = false; if (g.sel || g.inCine || g.mash) return this.file(); let ok = false; try { ok = this.etape(); } catch (e) { console.warn('passer', e); }
    if (ok === null) return g.hint('Rien à passer ici : aucune mission en cours.', 4); if (!ok) this.file(4);
  }
  etape() {
    const g = this.g, L = g.L; if (g.manif) return g.manif.passe(this); if (g.coup) return g.coup.passe?.(this); if (g.passeMi?.()) { this.file(.2); return true; }
    if (L.name === 'appart') { const f = g.acteP; if (!f) return false; g.acteP = null; this.file(f() || 1); return true; }
    if (L.name === 'park') return this.parc(); if (L.name === 'city') return this.ville(); return null;
  }
  parc() {
    const g = this.g, F = g.F, L = g.L; if (!F.met) return this.fais('met', 'vroom');
    if (!F.valve) { const o = g.gro?.ou ?? 0; return !F.mani0 || o === 3 ? this.fais('valve') : o === 2 ? this.fais('pose') : this.fais('mani', o === 1 ? 'chlibidi' : 'vroom'); }
    if (!F.out) return this.vers(8, 1.1, 26); if (!F.sib) return this.fais('sib');
    if (!F.med || !F.aff || !F.foul) {
      if (g.et?.t === 'Le nom') { if (g.et.i === 0) { g.finPique(); this.file(.4); return true; } return this.fais('rends', 'chlibidi'); }
      const c = g.cat.pos, k = [['med', L.crowFoot], ['aff', L.gui], ['foul', L.rosa]].filter(q => !F[q[0]]).sort((a, b) => Math.hypot(a[1].x - c.x, a[1].z - c.z) - Math.hypot(b[1].x - c.x, b[1].z - c.z)); const n = L.crowAway?.() && !F.med ? 'med' : L.rosaMode?.() === 'charm' && !F.foul ? 'foul' : k[0][0];
      if (n === 'med') return this.fais(L.crowAway() ? 'medal' : 'charmC'); if (n === 'foul') return this.fais(L.rosaMode() === 'charm' ? 'scarf' : 'charmW');
      if (!F.trunk) return this.fais('trunk'); if (F.rideau) return this.fais('poster'); this.cordes(); return true; }
    if (!F.sib2) return this.fais('sib'); if (!F.fence) return this.fais('fence'); const T = L.tunnel; return this.vers(T.x, T.y, T.z);
  }
  /** Les cordes qui restent, dans le bon ordre. */
  async cordes() { const g = this.g; this.file(14); for (let k = 0; k < 40 && !g.F.rideau && g.L.corde; k++) { const n = ['lune', 'gendarme', 'guignol'][g.L.corde()]; if (!n) return; const a = g.acts.get('rope' + n); if (!a || !a.cond()) { await g.wait(.3); continue; } if (a.who) g.control(a.who); this.va(OU(a)); this.min = 4; await a.run(g.cat); } }
  ville() {
    const g = this.g, F = g.F, Z = g.L.Z; if (!F.club) return F.riton ? this.file(1) || g.passeClub?.() || true : this.fais('riton'); if (!F.street) return this.vers(0, .1, Z.tunnel - 4); if (!F.dog) return this.fais('pot');
    if (!F.ave) return this.vers(0, .1, Z.ave1 - 5); if (!F.manif) return this.vers(0, .1, -149.5); if (!F.bridge) return this.fais(F.holding ? 'lev2' : 'lev1'); if (!F.arch) return this.vers(0, .1, -205); if (!F.inter) return this.fais('inter');
    const d = g.L.door; this.va(V3(d.x + 1.3, d.y, d.z + .3)); this.file(3); g.lastMeow.vroom = g.lastMeow.chlibidi = g.time; g.meow(); return true;
  }
}
const TAU12 = Math.PI / 6;
