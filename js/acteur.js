// Le jeu d'acteur des passants : chaque intention (« attendre », « raconter », « s'asseoir ») devient une suite de vrais gestes captés,
// différente pour chacun ; la tête suit ce qui l'intéresse et la bouche bouge quand on parle.
import { clamp, damp, angDiff } from './util.js';
const pick = a => a[Math.random() * a.length | 0];
/** intention → [gestes de fond, petits gestes glissés entre deux, attente moyenne avant un petit geste (s)] */
const JEU = {
  idle: [['idle0', 'idle1', 'idle2', 'idle3', 'idle4'], ['look0', 'look1', 'hair', 'scratch', 'yawn', 'legs', 'dust', 'face', 'arms', 'cough'], 9],
  look: [['idle4', 'idle0', 'idle2'], ['look0', 'look1', 'look0', 'look1', 'think'], 3], listen: [['listen0', 'listen1', 'listen2', 'listen3'], ['shrug', 'non'], 14],
  talk: [['talk0', 'talk1', 'talk2', 'talk3', 'talk4', 'talk5'], ['shrug'], 16], fache: [['fache', 'talk3'], ['non'], 9], point: [['prez'], null, 0], crie: [['talk3', 'fache', 'ouais'], ['coucou'], 9],
  phone: [['sms'], null, 0], appel: [['appel'], null, 0], photo: [['foto'], null, 0], wave: [['coucou'], null, 0], rire: [['rire', 'rire2'], null, 0], boit: [['verre'], ['boit'], 6], casque: [['casque'], null, 0], ivre: [['ivre'], null, 0], ouais: [['ouais', 'ouais2'], null, 0], applau: [['applau'], null, 0],
  dance: [['danse0', 'danse1', 'danse2', 'danse3'], null, 0], kneel: [['caresse', 'accroupi'], null, 0],
  sit: [['ass0', 'ass1', 'ass2'], ['assLook', 'assTete', 'assHair', 'assYawn', 'assCough', 'assFace', 'assDust', 'assThink'], 11], sit2: [['ass1', 'ass0'], ['assLook', 'assFace', 'assThink', 'assHair'], 9], lap: [['ass2', 'assSms'], ['assLook', 'assDust'], 12],
  tab: [['tab0', 'tab1'], ['tabLook', 'tabThink'], 8], sitL: [['ecoute0', 'ecoute1'], ['assShrug'], 14], sitR: [['ecoute1', 'ecoute0'], ['assShrug'], 14], talkL: [['dit0', 'dit1', 'dit2', 'dit3'], null, 0], talkR: [['dit1', 'dit0', 'dit3', 'dit2'], null, 0],
  rale: [['assShrug', 'dit3', 'dit2'], null, 0], laugh: [['assRire', 'assRire2'], null, 0], read: [['assSms'], null, 0], drink: [['assBoit'], null, 0], stretch: [['assYawn'], null, 0], sms: [['assSms'], null, 0], phoneS: [['assAppel'], null, 0],
};
const MARCHE = { f: ['walk0', 'walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6', 'walk7', 'walk8', 'walk9', 'walk0', 'walk2'], m: ['walk0', 'walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6', 'walk7', 'walk8', 'walk9', 'walk1', 'walk3'] }, COURSE = ['run0', 'run1', 'run2', 'run3'];
/** Une démarche à soi : tirée une fois pour toutes, avec la vitesse à laquelle cette personne a vraiment été captée. */
export function demarche(w, P) {
  const M = P.moves, h = (w.id * 7919 + (w.seed || 0)) >>> 0, l = w.run ? COURSE : MARCHE[P.female ? 'f' : 'm'], ok = n => M[n]?.speed; let g;
  if (w.gaitK) g = [w.gaitK].filter(ok)[0]; else if (w.lead) { const v = w.lead.v; g = [...new Set(l)].filter(ok).sort((a, b) => Math.abs(M[a].speed - v) - Math.abs(M[b].speed - v))[w.child ? 0 : h % 2]; } else { const L = l.filter(ok); g = L[h % L.length]; }
  w.gait = g || (w.run && M.run ? 'run' : 'walk'); if (!w.lead && !w.weird && !w.vfix && M[w.gait]) w.v = M[w.gait].speed * (w.scale ?? w.look.scale) * (.94 + (h % 13) / 100);
}
/** Choisit le geste en cours. s : l'intention ; renvoie { m, p } : mouvement et avancement. */
export function joue(w, s, dt, P) {
  const M = P.moves, A = w.jeu ||= { s: null, m: 'idle', t: 0, p: 0, next: 0 }; if (s === 'walk' || s === 'run') { if (A.s !== s) { A.s = s; } if (!w.gait) demarche(w, P); const g = s === 'run' && !w.gait.startsWith('run') ? (M.run1 ? 'run1' : 'run') : s === 'walk' && w.gait.startsWith('run') ? 'walk0' : w.gait; A.m = M[g] ? g : s; A.p = w.phase; return A; }
  const J = JEU[s === 'phone' && w.sit ? 'sms' : s === 'clap' && !w.sit ? 'applau' : s === 'drink' && !w.sit ? 'boit' : s === 'laugh' && !w.sit ? 'rire' : s === 'sit' && w.tb ? 'tab' : s], has = n => M[n]?.capt;
  if (!J || !J[0].some(has)) { if (A.s !== s) { A.s = s; A.t = 0; } A.m = M[s] ? s : 'idle'; A.t += dt * (w.pace ?? 1); A.p = (w.phase0 || w.id * .37) + (M[A.m].dur ? A.t / M[A.m].dur : 0); return A; }
  // s'accroupir pour un chat, puis se relever : deux vrais gestes entre les poses
  if (s === 'kneel' && A.s !== 'kneel' && has('baisse')) { A.s = 'kneel'; A.m = 'baisse'; A.un = 1; A.t = 0; A.t0 = 0; A.vit = P.female ? 1.25 : 2; A.next = 1e9; } else if (A.s === 'kneel' && s !== 'kneel' && has('releve') && A.m !== 'releve') { A.m = 'releve'; A.un = 1; A.t = 0; A.t0 = 0; }
  if (A.m === 'releve' && A.s === 'kneel') { A.t += dt * (P.female ? 1.3 : 2); if (A.t < M.releve.dur - .3) { A.p = Math.min(.985, A.t / M.releve.dur); return A; } A.s = null; } else if (A.m === 'baisse') { A.t += dt * (A.vit || 1); if (A.t < M.baisse.dur - .25) { A.p = Math.min(.985, A.t / M.baisse.dur); return A; } }
  const go = (m, un) => { A.m = m; A.un = un; A.t = 0; A.t0 = un ? 0 : Math.random() * M[m].dur; }, L = J[0].filter(has);
  if (A.s !== s) { A.s = s; const k = L[(w.id * 5 + (w.k_ = (w.k_ || 0) + 1)) % L.length]; go(k, false); if (s === 'photo' || s === 'wave' || s === 'laugh' || s === 'rire' || s === 'drink' || s === 'stretch') A.t0 = 0; A.next = J[2] * (.4 + Math.random()); }
  else if (A.un && A.t > M[A.m].dur - .35) { go(pick(L), false); A.next = J[2] * (.6 + Math.random() * .9); }
  else if (!A.un && J[1] && A.t > A.next) { const l = J[1].filter(has); if (l.length) go(pick(l), true); else A.next = 1e9; }
  else if (!A.un && A.t > M[A.m].dur * 1.4 + 6 && L.length > 1) go(pick(L.filter(x => x !== A.m)), false);
  A.t += dt * (w.pace ?? 1); A.p = (A.t0 + A.t) / M[A.m].dur; return A;
}
/** Où regarder : son voisin de conversation, un chat qui passe, quelqu'un qui arrive, ou rien de spécial. */
export function regarde(w, F, dt, t, cats) {
  const e = w.e, lx = w.x, lz = w.z, ly = (w.headP.y || (w.y || 0) + 1.55); let T = null, k = 3.4, max = 1.15;
  if (w.regard) T = w.regard; else if (w.talk2 && w.talk2.duo && !w.lead0) { const o = w.talk2.a === w ? w.talk2.b : w.talk2.a; T = o.headP; if (w.kind === 'walk') { max = .75; if (((t * .35 + w.id) % 1) < .45) T = null; } else if (((t * .17 + w.id * .3) % 1) > .8) T = null; }
  if (!T && !w.run) for (const c of cats) { const dx = c.pos.x - lx, dz = c.pos.z - lz, d = Math.hypot(dx, dz); if (d < (w.st === 'see' || w.st === 'pet' ? 6 : 3.6) && c.ground !== undefined) { T = V; V.x = c.pos.x; V.y = c.pos.y + .25; V.z = c.pos.z; k = 4.5; break; } }
  if (!T && w.kind !== 'actor') { w.gl = (w.gl ?? Math.random() * 5) - dt; if (w.gl < 0) { w.gl = 2.5 + Math.random() * 6; w.gA = Math.random() < .55 ? 0 : (Math.random() - .5) * (w.kind === 'walk' ? .9 : 1.5); w.gP = (Math.random() - .6) * .16; } }
  let a = w.gA || 0, p = w.gP || 0; if (T) { const dx = T.x - lx, dz = T.z - lz, d = Math.hypot(dx, dz) || .1; a = angDiff(w.yaw, Math.atan2(dx, -dz)); if (Math.abs(a) > 2.1) { a = 0; p = 0; } else { a = clamp(a, -max, max); p = clamp(Math.atan2(T.y - ly, d), -.75, .5); } }
  if (w.weird === 1 && w.look0) a = p = 0; w.hy = damp(w.hy || 0, a, k, dt); w.hp = damp(w.hp || 0, p, k, dt); e.hy = w.hy; e.hp = w.hp;
  // la bouche : des syllabes, avec des silences, au rythme d'une vraie phrase
  if (w.talkT > 0) { const q = t * 5.1 + w.id * 1.7, syl = Math.max(0, Math.sin(q * 6.283)) * (.55 + .45 * Math.sin(q * 1.9 + 1)), mot = Math.sin(q * 1.31) > -.72 ? 1 : 0; w.jw = damp(w.jw || 0, syl * mot * 1.15, 26, dt); } else w.jw = w.jeu?.m === 'yawn' || w.jeu?.m === 'assYawn' ? damp(w.jw || 0, Math.sin(clamp(w.jeu.t / 6, 0, 1) * Math.PI) * 1.7, 5, dt) : /ire/.test(w.jeu?.m || '') ? damp(w.jw || 0, .75 + .3 * Math.sin(t * 17), 8, dt) : damp(w.jw || 0, 0, 14, dt);
  e.jaw = w.jw;
}
const V = { x: 0, y: 0, z: 0 };
