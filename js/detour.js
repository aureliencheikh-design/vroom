// Au milieu de l'histoire : le pont levé pour la nuit, un banc à Stalingrad, et le lendemain, une manif pour sauver ce banc.
import * as THREE from 'three';
import { U } from './util.js';
import { manif, PLACE } from './monde/manif.js';
const V = 'VROOM', C = 'CHLIBIDI', V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** Chaque réplique nouvelle de ce passage. */
const DIT = {
  pont: [[V, 'Le pont est levé. Et à cette heure-ci, personne ne va le baisser.'], [C, 'On verra demain. Tu dors debout.'], [V, 'Je ne dors pas. Je ferme les yeux avec mépris.'], [C, 'Il y a un banc, au bout du canal. Viens.']],
  nuit: [[V, 'C’est petit, un banc.'], [C, 'Il est à nous. Pour cette nuit.'], [V, 'Ta queue est de mon côté.'], [C, 'Dors, Vroom.']],
  loin: [C, 'Pas par là. Le banc d’abord.'], retour: [[V, 'Toujours en l’air, ce pont. On ne va pas encore dormir dehors.'], [C, 'Il y a un levier rouge sur le coffret. J’entends la machine, dessous.']] };

export async function detour(g) {
  if (g.recit0) return; g.recit0 = 1; const F = g.F, act = g.active; let la = true; const suite = () => la && g.F === F && g.state !== 'home' && g.state !== 'title'; g.save();
  try {
    g.cine(true); const { vroom: v, chlibidi: c } = g.cats, z = g.cat.pos.z; for (const [q, x, y] of [[v, .35, Math.PI + .25], [c, -.35, Math.PI - .2]]) { g.place(q, x, z, y); q.mode = 'sit'; q.lookAt = V3(0, 4.4, z - 14); }
    g.shot([2.6, 1.1, z + 2.6], [0, 2.6, z - 9], 5, [2.2, .9, z + 2.2], [0, 3.2, z - 9]); await g.wait(1.7); if (!suite()) return;
    await g.say(DIT.pont, { noCam: 1, each: i => { if (i === 1) { v.lookAt = null; c.lookAt = g.headOf(v); g.shot([.95, .5, z - 1.5], [0, .32, z], 12, [.7, .46, z - 1.3], [0, .32, z]); } if (i === 3) v.lookAt = g.headOf(c); } }); if (!suite()) return;
    await g.fade(true, .9); if (!suite()) return; const [bx, bz] = PLACE.banc; g.fixH = 1; await g.go('monde', [bx, bz]); if (!suite()) return; g.recit = 1; g.control(act); await g.poser(bx - 3, bz); if (!suite()) return; g.rainT = 0; U.wet.value = .5; g.eng.setTime(g.tod = 1, true); g.goal(null); g.cine(true);
    // ---- la nuit, sur le banc
    const by = g.L.P.ground(bx, bz), dort = (q, u, y) => { g.place(q, bx - .2, bz + u, y, by + .5); q.pos.y = by + .45; q.mode = 'lie'; q.lie = 1; q.lockMode = q.hold = true; q.face = y; q.lookAt = null; q.ctl = 'stay'; }; dort(v, .3, -1.75); dort(c, -.34, -1.3); g.snd.mood = 'nuit';
    g.shot([bx - 4.6, by + 1.5, bz - 2.6], [bx, by + .8, bz], 11, [bx - 2.2, by + .85, bz - .9], [bx, by + .6, bz]); await g.wait(.5); await g.fade(false, 1.4); await g.card('Place de Stalingrad', 'Trois heures du matin', 3); if (!suite()) return;
    await g.say(DIT.nuit, { noCam: 1, each: i => { if (i === 2) { v.lookAt = g.headOf(c); g.shot([bx - 1.5, by + .72, bz + .5], [bx - .1, by + .58, bz], 9, [bx - 1.3, by + .68, bz + .35], [bx - .1, by + .58, bz]); } } }); if (!suite()) return;
    v.lookAt = null; for (const q of [v, c]) q.sleep = true; g.snd.purr(1); await g.wait(2.6); if (!suite()) return; await g.fade(true, 1.3); g.snd.purr(0); if (!suite()) return;
    // ---- le lendemain
    for (const q of [v, c]) { q.sleep = q.lockMode = q.hold = false; q.lie = 0; q.mode = 'stand'; q.face = null; } g.fixH = -.28; g.eng.setTime(g.tod = -.28, true); U.wet.value = 0; await g.card('Le lendemain, vers midi', 'Deux croissants volés plus tard', 3.4); if (!suite()) return;
    g.manif = manif(g); g.manif.loin = DIT.loin; await g.manif.debut(async () => { la = false; await retour(g, F, act); });
  } finally { g.recit0 = 0; }
}
/** Le soir venu : on revient devant le pont, là où l'histoire en était. */
export async function retour(g, F, act) {
  g.sauveM(); g.fixH = undefined; g.F = F; F.manif = 1; await g.go('city'); g.control(act); const c = g.cat, m = g.mate; g.place(c, 0, -150, Math.PI, 3); g.place(m, .7, -149.6, Math.PI, 3); m.ctl = 'follow'; for (const q of [c, m]) { q.mode = 'stand'; q.hold = q.lockMode = false; q.lookAt = null; q.face = null; } g.safe.copy(c.pos); g.lock = false; g.goal('bridge'); g.bondUI(); g.snapCam(); $hud(); g.cine(false); g.save(); await g.fade(false, 1); for (const [w, t] of DIT.retour) g.bark(w, t);
}
const $hud = () => { document.querySelector('#hud').hidden = false; };
