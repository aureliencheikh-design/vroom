// La discrétion : des gens font leur ronde. Ils voient (un vrai champ de vision, arrêté par les murs et les meubles),
// ils entendent (une course, un miaou), ils viennent vérifier, ils courent après la chatte, et ils finissent par se lasser.
import * as THREE from 'three';
import { U, clamp, damp, angDiff, smooth, TAU } from './util.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = V3(), A = V3(), B = V3(), NR = 26, NC = 7, pick = a => a[Math.random() * a.length | 0];
export const RONDE = 0, INTRIGUE = 1, COURSE = 2, PRIS = 3;

const matiere = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, uniforms: { t: U.time, c: { value: new THREE.Color('#ffe2a0') }, k: { value: 1 }, s: { value: 0 } },
  vertexShader: 'attribute vec2 a; varying vec2 v; void main(){ v = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 v; uniform float t, k, s; uniform vec3 c; void main(){ float b = 1. - smoothstep(.8, 1., abs(v.y)), r = v.x, o = smoothstep(.0, .06, r) * (1. - smoothstep(.55, 1., r) * .72);
    float bord = smoothstep(.9, .97, abs(v.y)) * (1. - smoothstep(.985, 1., abs(v.y))) * .5 + smoothstep(.95, .985, r) * .3; float onde = smoothstep(.93, 1., fract(r * 3. - t * (.35 + s * 1.4))) * (.08 + s * .22);
    float a = (b * o * (.17 + s * .15) + bord * (1. - r * .4) + onde * b * (1. - r)) * k; if (a < .004) discard; a *= 1. - s * .3; gl_FragColor = vec4(c * (1. + s * .5), a); }` });
const TEINTE = [new THREE.Color('#ffe9b8'), new THREE.Color('#ffa53a'), new THREE.Color('#ff3b2a')];

export class Guet {
  /** o.pris(garde, chatte) : ce qui se passe quand on est attrapée ; o.retour() : où l'on repart. */
  constructor(g, o = {}) { this.g = g; this.o = o; this.l = []; this.on = true; this.fois = 0; this.vue = 0; this.caches = o.caches || []; this.el = document.createElement('div'); this.el.id = 'guet'; document.body.append(this.el); this.npc = { root: new THREE.Group(), tick: dt => this.tick(dt) }; g.scene.add(this.npc.root); g.npcs.push(this.npc); (g.guets ||= new Set()).add(this); this.om = g.onMeow; g.onMeow = c => { this.om?.(c); this.bruit(c.pos, 10, c); }; }

  /** act : un Actor (people.js) ; route : [[x, z, pause, regard?]…]. */
  garde(act, o) {
    const n = (NR + 1) * NC, geo = new THREE.BufferGeometry(), a = new Float32Array(n * 2), ix = []; for (let i = 0; i <= NR; i++) for (let j = 0; j < NC; j++) { a[(i * NC + j) * 2] = j / (NC - 1); a[(i * NC + j) * 2 + 1] = i / NR * 2 - 1; if (i < NR && j < NC - 1) { const k = i * NC + j; ix.push(k, k + NC, k + 1, k + 1, k + NC, k + NC + 1); } }
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('a', new THREE.BufferAttribute(a, 2)); geo.setIndex(ix); const fan = new THREE.Mesh(geo, matiere()); fan.frustumCulled = false; fan.renderOrder = 3; this.npc.root.add(fan);
    const m = document.createElement('i'); m.innerHTML = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/><circle class="j" cx="20" cy="20" r="17" pathLength="100"/></svg><b></b>'; m.hidden = true; this.el.append(m);
    if (o.mots?.vo) act.w.vo = o.mots.vo; const w = { act, p: act.root.position, i: 0, t: 0, st: RONDE, s: 0, far: 7, fov: .62, v: 1.15, vc: 3.5, oeil: 1.5, tr: [], tete: 0, bal: Math.random() * 9, dit: 0, perd: 0, fan, m, f: 0, ...o }; const r = w.route[0], hy = w.p.y; w.p.set(r[0], hy, r[1]); w.p.y = this.g.phys.floor(r[0], r[1], hy + 1.2, .4); act.root.rotation.y = w.yaw = w.route[1] ? Math.atan2(w.route[1][0] - r[0], w.route[1][1] - r[1]) : r[3] || 0;
    if (w.lampe) { this.g.eng.lamps.push(w.lum = { pos: V3(), color: '#ffe6b0', i: 5, range: 6, on: true, pri: 3 }); } this.l.push(w); return w;
  }
  sol(w) { return this.g.phys.floor(w.p.x, w.p.z, w.p.y + .4, .4); }
  dire(w, k, c = 3.5) { if (w.dit > 0 || !w.mots?.[k]) return; w.dit = c; const t = pick(w.mots[k]); w.act.talkT = 1.4; if (this.g.folk?.say && w.act.w) this.g.folk.say(w.act.w, t, 0, 1, -1); else this.g.bark(w.nom || 'GARDIEN', t); }

  /** Un bruit : ceux qui l'entendent viennent voir. */
  bruit(p, r, c) { if (!this.on || this.g.inCine) return; for (const w of this.l) { if (w.sourd || w.st >= COURSE) continue; const d = Math.hypot(p.x - w.p.x, p.z - w.p.z); if (d < r && Math.abs(p.y - w.p.y) < 5) { w.s = Math.max(w.s, .55); this.va(w, p); } } }
  va(w, p) { if (w.st !== INTRIGUE) { w.st = INTRIGUE; this.g.snd.tone(520, .16, .09, 'triangle', { to: 760 }); this.dire(w, 'quoi'); } w.but = V3(p.x, p.y, p.z); w.t = 0; w.att = .7; }

  /** Ce qu'il y a entre deux points : rien, ou quelque chose. */
  clair(a, b) { const d = a.distanceTo(b), n = Math.max(3, Math.ceil(d / .28)); for (let i = 1; i < n; i++) { const k = i / n; if (this.g.phys.blocked(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k, .02)) return false; } return true; }
  cachee(c) { for (const q of this.caches) if (Math.hypot(c.pos.x - q.x, c.pos.z - q.z) < (q.r || .7) && Math.abs(c.pos.y - (q.y ?? c.pos.y)) < 1) return q; return null; }
  /** De 0 à 1 : à quel point ce garde voit cette chatte, là, maintenant. */
  voit(w, c) { const dx = c.pos.x - w.p.x, dz = c.pos.z - w.p.z, d = Math.hypot(dx, dz), far = w.far * (w.st === COURSE ? 1.5 : 1); if (d > far || (c.hide && !c.boite) || c.carton) return 0; const a = Math.abs(angDiff(w.yaw + w.tete, Math.atan2(dx, dz))); if (a > w.fov * (w.st === COURSE ? 1.4 : 1) && d > .8) return 0; if (this.cachee(c) && d > .9) return 0; A.set(w.p.x, w.p.y + w.oeil, w.p.z); B.set(c.pos.x, c.pos.y + .2, c.pos.z); return this.clair(A, B) ? 1 - .72 * smooth(.12, 1, d / far) : 0; }

  marche(w, x, z, v, dt) { // droit devant, en glissant le long de ce qui gêne
    const dx = x - w.p.x, dz = z - w.p.z, d = Math.hypot(dx, dz); if (d < .12) return true; const yaw = Math.atan2(dx, dz); w.yaw += angDiff(w.yaw, yaw) * Math.min(1, dt * (v > 2 ? 9 : 5)); const k = Math.max(0, Math.cos(angDiff(w.yaw, yaw))), s = Math.min(d, v * dt * k); Q.set(w.p.x + Math.sin(w.yaw) * s, w.p.y, w.p.z + Math.cos(w.yaw) * s); this.g.phys.push(Q, .24, 1.6, .34); w.bl = Math.hypot(Q.x - w.p.x, Q.z - w.p.z) < s * .3 && k > .7 ? (w.bl || 0) + dt : Math.max(0, (w.bl || 0) - dt * 2); w.p.x = Q.x; w.p.z = Q.z; const h = this.sol(w); w.p.y += (h - w.p.y) * Math.min(1, dt * 12); return false; }

  tick(dt) {
    const g = this.g, c = g.cat; if (!this.on) return; if (this.paix > 0 && !g.inCine) this.paix -= dt; let max = 0, pire = 0; const pause = g.inCine && !this.anime;
    for (const w of this.l) {
      if (w.dort) { w.fan.visible = false; w.m.hidden = true; continue; } w.act.update(dt); w.dit -= dt; if (!pause) this.pense(w, c, dt); w.act.root.rotation.y = w.yaw; if (w.act.w) w.act.w.regard = w.st === INTRIGUE && w.but ? w.but : w.st === COURSE ? g.headOf(c) : null;
      if (w.lum) { const yw = w.yaw + w.tete; w.lum.pos.set(w.p.x + Math.sin(yw) * 1.7, w.p.y + 1, w.p.z + Math.cos(yw) * 1.7); } max = Math.max(max, w.s); pire = Math.max(pire, w.st); this.eventail(w, dt); this.repere(w);
    }
    this.vue = max; this.pire = pire; if (pire !== this.pire0) { this.pire0 = pire; this.o.alerte?.(pire); }
  }
  pense(w, c, dt) {
    const g = this.g, v = w.aveugle || this.paix > 0 ? 0 : this.voit(w, c), allure = c.speed > 3.4 ? 1.5 : c.speed < 1.3 ? .6 : 1; w.vu = v;
    if (c.speed > 3.6 && c.ground && w.st === RONDE && !w.sourd) { const d = Math.hypot(c.pos.x - w.p.x, c.pos.z - w.p.z); if (d < 3.2) { w.s = Math.min(.6, w.s + dt * .9); if (w.s > .5) this.va(w, c.pos); } }
    if (v) { w.s = Math.min(1, w.s + dt * v * allure * (w.vif || 1.7)); w.perd = 0; if (w.s > .45 && w.st === RONDE) this.va(w, c.pos); else if (w.st === INTRIGUE && w.but) w.but.copy(c.pos); } else if (w.st !== COURSE) w.s = Math.max(0, w.s - dt * (w.st === INTRIGUE ? .1 : .3));
    if (w.st < COURSE && w.s >= 1) { w.st = COURSE; w.perd = 0; g.snd.tone(300, .1, .14, 'sawtooth', { to: 620 }); g.snd.tone(620, .28, .12, 'square', { to: 560 }); g.pad.rumble?.(.6, .4, 200); this.dire(w, 'hep', 2.5); this.o.repere?.(w); }
    w.tete = damp(w.tete, 0, 4, dt);
    if (w.st === RONDE) {
      if (w.tr.length) { const q = w.tr[w.tr.length - 1]; if (this.marche(w, q[0], q[1], w.v, dt) || w.bl > 1.4) { w.tr.pop(); w.bl = 0; } return; } // il refait le chemin à l'envers
      const r = w.route[w.i]; if (w.t > 0) { w.t -= dt; w.bal += dt; if (r[3] != null) w.yaw += angDiff(w.yaw, r[3]) * Math.min(1, dt * 3); w.tete = Math.sin(w.bal * 1.1) * (w.balaie ?? .5); if (w.t <= 0) w.i = (w.i + 1) % w.route.length; } else if (w.route.length < 2) w.t = 9; else if (this.marche(w, r[0], r[1], w.v, dt) || w.bl > 1.6) { w.bl = 0; w.t = r[2] ?? 1.2; if (!w.t) w.i = (w.i + 1) % w.route.length; } }
    else if (w.st === INTRIGUE) {
      if (w.att > 0) { w.att -= dt; if (w.but) w.yaw += angDiff(w.yaw, Math.atan2(w.but.x - w.p.x, w.but.z - w.p.z)) * Math.min(1, dt * 6); return; } this.trace(w);
      const d = w.but ? Math.hypot(w.but.x - w.p.x, w.but.z - w.p.z) : 0; if (d > .9 && !(w.bl > 1)) this.marche(w, w.but.x, w.but.z, w.v * 1.35, dt); else { w.t += dt; w.tete = Math.sin(w.t * 2.1) * 1.1; if (w.t > 3) { w.st = RONDE; w.t = 0; w.s = 0; w.bl = 0; w.but = null; this.dire(w, 'rien'); } } }
    else if (w.st === COURSE) {
      this.trace(w); const dx = c.pos.x - w.p.x, dz = c.pos.z - w.p.z, d = Math.hypot(dx, dz); if (v) w.but = c.pos.clone(); if (w.but && Math.hypot(w.but.x - w.p.x, w.but.z - w.p.z) > .5 && !(w.bl > .8)) this.marche(w, w.but.x, w.but.z, w.vc, dt); else w.tete = Math.sin(U.time.value * 3) * 1.1;
      if (d < .95 && Math.abs(c.pos.y - w.p.y) < (w.haut || 1.25) && v && !c.jump && !g.lock) { this.prend(w, c); return; } if (!v) { w.perd += dt; if (w.perd > (w.tenace || 3.4)) { w.st = INTRIGUE; w.s = .5; w.t = 1; w.att = 0; w.bl = 0; this.o.seme?.(w); } } else if (Math.abs(c.pos.y - w.p.y) > (w.haut || 1.25) + .3) { w.perd += dt; if (w.perd > 4) { w.st = INTRIGUE; w.s = .4; w.t = .6; w.aveugle = 1; g.wait(4).then(() => { w.aveugle = w.miro; }); this.dire(w, 'rien'); } } }
  }
  trace(w) { const q = w.tr[w.tr.length - 1]; if (!q || Math.hypot(q[0] - w.p.x, q[1] - w.p.z) > .7) { w.tr.push([w.p.x, w.p.z]); if (w.tr.length > 120) w.tr.shift(); } }

  async prend(w, c) { // attrapée : il s'accroupit, il la soulève, et retour au point de départ
    const g = this.g; if (this.occ) return; this.occ = 1; w.st = PRIS; this.fois++; g.cine(true); this.anime = 0; c.hold = true; c.face = Math.atan2(w.p.x - c.pos.x, w.p.z - c.pos.z); c.angry = 1; g.snd.hiss?.(); { const dx = c.pos.x - w.p.x, dz = c.pos.z - w.p.z, d = Math.hypot(dx, dz) || 1, haut = c.pos.y - w.p.y > .7; w.yaw = Math.atan2(dx, dz); const e = haut ? .7 : .98; Q.set(c.pos.x - dx / d * e, w.p.y, c.pos.z - dz / d * e); this.g.phys.push(Q, .2, 1.6, .34); w.p.x = Q.x; w.p.z = Q.z; w.act.root.rotation.y = w.yaw; w.act.kneel = haut ? 0 : 1; w.act.reach = 1; } const s = Math.sin(w.yaw + 1.5), k = Math.cos(w.yaw + 1.5), m = V3((w.p.x + c.pos.x) / 2, w.p.y + .5, (w.p.z + c.pos.z) / 2); let sd = 1; if (!this.clair(m, V3(m.x + s * 2, m.y + .5, m.z + k * 2))) sd = -1; g.shot([m.x + Math.sin(w.yaw + 1.5 * sd) * 2.1, m.y + .4, m.z + Math.cos(w.yaw + 1.5 * sd) * 2.1], [m.x, m.y, m.z], 2.4, [m.x + Math.sin(w.yaw + 1.5 * sd) * 1.75, m.y + .25, m.z + Math.cos(w.yaw + 1.5 * sd) * 1.75]);
    w.dit = 0; this.dire(w, 'pris'); await g.wait(1.9); await g.fade(true, .45); c.hold = false; c.angry = 0; c.face = null; this.calme(); if (this.o.pris) await this.o.pris(w, c, this.fois); this.occ = 0; this.paix = 4; /* le temps de se remettre à l'abri */ g.cine(false); g.snapCam(); await g.fade(false, .4);
  }
  /** Tout le monde reprend sa ronde, comme si de rien n'était. */
  calme() { for (const w of this.l) { w.st = RONDE; w.s = 0; w.t = 0; w.tr.length = 0; w.bl = 0; w.but = null; w.act.kneel = w.act.reach = 0; const r = w.route[w.i = 0]; w.p.set(r[0], this.g.phys.floor(r[0], r[1], (w.y0 ?? w.p.y) + 1, 1), r[1]); } }

  eventail(w, dt) {
    const g = this.g, dist = Math.hypot(g.eng.cam.position.x - w.p.x, g.eng.cam.position.z - w.p.z); w.fan.visible = dist < 45 && !this.discret && !w.secret && !g.inCine; if (!w.fan.visible) return; const u = w.fan.material.uniforms; u.c.value.lerp(TEINTE[Math.min(2, w.st)], Math.min(1, dt * 7)); u.s.value = damp(u.s.value, w.st === COURSE ? 1 : w.s, 6, dt); u.k.value = damp(u.k.value, w.aveugle ? .15 : 1, 5, dt);
    if ((w.f = (w.f + 1) % 2)) { if (w.old) return; } w.old = 1; const P = w.fan.geometry.attributes.position, a0 = w.yaw + w.tete, far = w.far, fov = w.fov; for (let i = 0; i <= NR; i++) { const a = a0 + (i / NR * 2 - 1) * fov, s = Math.sin(a), k = Math.cos(a); let L = far; for (let r = .35; r < far; r += .3) { const x = w.p.x + s * r, z = w.p.z + k * r, h = g.phys.ground(x, z), y = Math.max(h, w.p.y - .6) + .3 + (w.oeil - .3) * (1 - r / far); if (g.phys.blocked(x, y, z, .02)) { L = r; break; } } for (let j = 0; j < NC; j++) { const r = .22 + (L - .22) * j / (NC - 1), x = w.p.x + s * r, z = w.p.z + k * r; P.setXYZ(i * NC + j, x, g.phys.floor(x, z, w.p.y + .25, .3) + .035, z); } } P.needsUpdate = true;
  }
  repere(w) { // un anneau qui se remplit au-dessus de la tête : ? puis !
    const g = this.g, m = w.m; if (w.s < .03 && w.st === RONDE || g.inCine) { m.hidden = true; return; } A.set(w.p.x, w.p.y + 2.12, w.p.z); const q = g.proj(A), W = innerWidth, H = innerHeight; let x = q.x, y = q.y; if (!q.ok || x < 30 || x > W - 30 || y < 30 || y > H - 30) { const dx = (q.v.z < 1 ? 1 : -1) * (x - W / 2), dy = (q.v.z < 1 ? 1 : -1) * (y - H / 2), k = Math.min((W / 2 - 44) / Math.abs(dx || 1), (H / 2 - 60) / Math.abs(dy || 1)); x = W / 2 + dx * Math.min(k, 1e3); y = H / 2 + dy * Math.min(k, 1e3); x = clamp(x, 40, W - 40); y = clamp(y, 50, H - 90); }
    m.hidden = false; m.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; m.className = 'e' + Math.min(2, w.st); m.style.setProperty('--s', (w.st === COURSE ? 100 : w.s * 100).toFixed(0)); const s = w.st === COURSE || w.st === PRIS ? '!' : '?'; if (m.lastChild.textContent !== s) m.lastChild.textContent = s;
  }
  stop() { if (!this.npc) return; this.on = false; const g = this.g; g.guets.delete(this); g.onMeow = this.om; g.npcs = g.npcs.filter(n => n !== this.npc); g.scene.remove(this.npc.root); for (const w of this.l) { w.fan.geometry.dispose(); w.fan.material.dispose(); if (w.act.w) w.act.w.regard = null; if (w.lum) g.eng.lamps = g.eng.lamps.filter(l => l !== w.lum); } this.el.remove(); this.npc = null; }
}
