// La musique du jeu : elle suit ce qui se passe, elle laisse des silences, et elle s'efface dès que quelqu'un parle.
import { clamp } from './util.js';
/** Les pistes : volume qui les met toutes au même niveau, et durée de la boucle pour les anciennes (les autres se jouent une fois, du début à la fin). */
export const PISTES = {
  accueil: [1], parc1: [1], parc2: [1], paris1: [1], paris2: [1], nuit1: [1], nuit2: [1], infiltre: [1], course: [1], betise: [1], mission: [1], tension: [1], tendre: [1], manif: [1],
  grotte: [.72, 63.1579], club: [.39, 61.9355], fin: [.56, 66.5217], sieste: [.74, 46.3636] };
/** Les humeurs. p : les pistes ; n : à quel point on l'entend ; s : le silence entre deux morceaux, en secondes ; f : la durée du fondu ; tient : le temps qu'elle reste après la fin de l'action. */
export const HUMEURS = {
  accueil: { p: ['accueil'], n: .95, s: [2, 4], f: 2.5 },
  parc: { p: ['parc1', 'parc2'], n: .5, s: [14, 30], f: 4 }, paris: { p: ['paris1', 'paris2'], n: .5, s: [16, 34], f: 4 }, nuit: { p: ['nuit1', 'nuit2'], n: .55, s: [14, 32], f: 5 },
  infiltre: { p: ['infiltre'], n: .62, s: [5, 11], f: 2, tient: 3 }, tension: { p: ['tension'], n: .7, s: [3, 6], f: 1.2, tient: 4 }, course: { p: ['course'], n: .85, s: [0, 0], f: .7, tient: 5 },
  betise: { p: ['betise'], n: .62, s: [30, 60], f: 1.4, tient: 1 }, mission: { p: ['mission'], n: .55, s: [8, 16], f: 2, tient: 2 }, tendre: { p: ['tendre'], n: .7, s: [6, 12], f: 3 }, manif: { p: ['manif'], n: .5, s: [9, 18], f: 2 },
  grotte: { p: ['grotte'], n: .6, s: [0, 0], f: 3 }, club: { p: ['club'], n: 1, s: [0, 0], f: 1.2 }, fin: { p: ['fin'], n: .85, s: [0, 0], f: 3 }, sieste: { p: ['sieste'], n: .8, s: [0, 0], f: 3 }, calme: { p: ['parc2', 'paris2'], n: .5, s: [10, 20], f: 3 } };
const SCENE = ['grotte', 'club', 'fin', 'sieste', 'calme'], VIVE = ['course', 'tension', 'betise'];

export class Musique {
  constructor(g) { this.g = g; this.h = null; this.vu = null; this.tv = 0; this.bet = 0; this.ou = {}; this.sil = 0; this.k = 1; this.dern = {}; }
  /** Une bêtise vient d'arriver : la musique s'en amuse un moment. */
  betise() { this.bet = this.g.time + 22; }
  /** Ce qui se passe, là, maintenant. */
  humeur() {
    const g = this.g, m = g.snd.mood, L = g.L; if (g.state === 'title' || g.state === 'home') return 'accueil'; if (m === 'fin') return 'fin';
    if (g.manif?.air) return g.manif.air; if (g.danse || m === 'sieste') return g.danse ? 'club' : 'sieste';
    const gu = [...g.guets || []].filter(u => u.on && g.npcs.includes(u.npc)), pire = gu.reduce((a, u) => Math.max(a, u.pire || 0), 0); if (pire === 2) return 'course'; if (g.coup?.air) return g.coup.air; if (pire === 1) return 'tension';
    const p = g.cat.pos, pres = (o, r) => Math.hypot(o.x - p.x, o.z - p.z) < r; if (!L?.inn && (g.vie?.chiens?.some(d => d.st === 'chasse' && pres(d.pos, 16)) || g.folk?.all?.some(w => w.on && w.ch > 0 && !w.hidden && pres(w, 14)))) return 'course';
    if (gu.length) return 'infiltre'; if (SCENE.includes(m)) return m; if (L?.inn) return 'calme'; if (g.coup || g.mission) return 'mission'; if (this.bet > g.time) return 'betise';
    if (L?.name === 'city' && !g.F.dog && g.F.street && L.dog && pres(L.dog, 13)) return 'tension'; if (g.tod > .62) return 'nuit'; return L?.name === 'park' || L?.name === 'appart' ? 'parc' : 'paris';
  }
  /** Appelée cinq fois par seconde par le son. */
  tic(s) {
    const c = s.ctx, t = c.currentTime, v = this.humeur(), A = HUMEURS[this.h]; if (v !== this.vu) { this.vu = v; this.tv = t; }
    const att = !this.h || v === 'accueil' || this.h === 'accueil' ? 0 : v === 'course' ? .2 : VIVE.includes(v) ? .4 : Math.max(.8, A?.tient || 0);
    if (v !== this.h && t - this.tv >= att) this.passe(s, v, t);
    const H = HUMEURS[this.h]; if (!H) return; const l = s.live;
    if (!s.cur && t > this.sil) { const n = this.suit(H); this.lance(s, n, H, H.f); }
    else if (l && l === s.cur && l.end && t > l.end - .2) { s.cur = s.live = null; this.ou[l.n] = 0; this.sil = t + H.s[0] + Math.random() * (H.s[1] - H.s[0]); }
    const calme = !VIVE.includes(this.h) && this.g.state === 'play' && this.g.cat.idle > 25 ? .7 : 1; if (calme !== this.k) { this.k = calme; if (s.live) s.live.g.gain.setTargetAtTime(this.vol(s.live.n), t, 1.5); }
  }
  vol(n) { return PISTES[n][0] * HUMEURS[this.h].n * this.k; }
  suit(H) { const p = H.p; if (p.length < 2) return p[0]; const d = this.dern[this.h], i = d === undefined ? Math.random() * p.length | 0 : (d + 1) % p.length; this.dern[this.h] = i; return p[i]; }
  passe(s, v, t) {
    const de = this.h, H = HUMEURS[v]; this.h = v; const o = s.live, f = VIVE.includes(v) || v === 'accueil' ? H.f : Math.max(H.f, HUMEURS[de]?.f || 0);
    if (o && H.p.includes(o.n)) { o.g.gain.setTargetAtTime(this.vol(o.n), t, f / 3); return; }
    if (o) { this.ou[o.n] = o.end && o.end - t > 12 ? t - o.t0 + o.de : 0; } this.eteint(s, f);
    // après l'action, on laisse souffler avant de remettre une promenade
    const apres = VIVE.includes(de) && !VIVE.includes(v) && H.s[1] > 0; this.sil = t + (apres ? 3 + Math.random() * 4 : de && !VIVE.includes(v) && H.s[1] > 12 ? f * .5 : 0);
  }
  eteint(s, f) { const o = s.live, t = s.ctx.currentTime; if (o) { o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, f / 3); try { o.s.stop(t + f * 1.7); } catch { } } s.live = s.cur = null; }
  lance(s, n, H, f) {
    const c = s.ctx, me = s.cur = { n }; s.track(n).then(b => {
      if (s.cur !== me) return; if (!b) { s.cur = null; this.sil = c.currentTime + 20; return; } const boucle = PISTES[n][1], S = c.createBufferSource(), G = c.createGain(), t = c.currentTime, de = boucle ? .24 : clamp(this.ou[n] || 0, 0, b.duration - 12); S.buffer = b;
      if (boucle) { S.loop = true; S.loopStart = .24; S.loopEnd = .24 + boucle; } G.gain.value = 0; G.gain.setTargetAtTime(this.vol(n), t, de > .3 || boucle ? f / 3 : .35); S.connect(G).connect(s.mlp); S.start(0, de); Object.assign(me, { s: S, g: G, t0: t, de, end: boucle ? 0 : t + b.duration - de }); s.live = me; s.garde(n); });
  }
}
