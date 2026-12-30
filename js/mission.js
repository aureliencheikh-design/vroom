// Ce qui sert à toutes les missions : la liste des étapes, les choix, et la bonne façon de repartir quand on s'est fait prendre.
import { clamp } from './util.js';
const $ = s => document.querySelector(s), TOUCH = () => document.body.classList.contains('t');

/** Un choix, à deux ou trois réponses. Clavier : flèches ou chiffres puis E ; manette : stick et A ; souris ou doigt : on touche. */
export function choix(g, titre, L) {
  return new Promise(res => {
    const e = $('#choix'), l0 = g.lock; let i = 0, tenu = 1, fini = 0; g.lock = true; document.exitPointerLock?.(); e.innerHTML = '<p></p><div></div>'; e.classList.toggle('q4', L.length > 3); e.firstChild.textContent = titre; const B = L.map(([a, b], n) => { const q = document.createElement('button'); q.innerHTML = '<b></b><span></span>'; q.firstChild.textContent = a; q.lastChild.textContent = b || ''; q.onclick = () => ok(n); q.onpointerenter = () => mets(n); e.lastChild.append(q); return q; });
    const mets = n => { i = (n + L.length) % L.length; B.forEach((q, k) => q.classList.toggle('sel', k === i)); }; const ok = n => { if (fini) return; fini = 1; mets(n); g.sel = null; g.lock = l0; g.snd.pick(); e.classList.add('ok'); setTimeout(() => { e.hidden = true; e.classList.remove('ok'); }, 260); res(n); };
    e.hidden = false; mets(0); g.sel = { ok: () => { if (!tenu || tenu > .2) ok(i); }, va: mets, get i() { return i; }, prends: ok, n: L.length }; let t = 0;
    g.anims.push(dt => { if (fini) return true; t += dt; const x = (g.keys.right ? 1 : 0) - (g.keys.left ? 1 : 0) + g.stick[0], y = (g.keys.down ? 1 : 0) - (g.keys.up ? 1 : 0) + g.stick[1], v = Math.abs(x) > Math.abs(y) ? x : y; if (Math.abs(v) < .35) tenu = 0; else if (!tenu && t > .25) { tenu = .1; g.snd.tone(700, .05, .05, 'sine'); mets(i + Math.sign(v)); } if ((g.auto || g.vite) && t > .4) ok(g.auto2 || 0); });
  });
}

/** La mission et ses étapes, en haut à gauche. */
export class Etapes {
  constructor(g, titre, L) { this.g = g; this.t = titre; this.L = L.map(x => ({ n: x, k: 0 })); this.i = 0; this.e = $('#etapes'); this.e.hidden = false; this.montre(); }
  montre() { const e = this.e; e.innerHTML = '<b></b><ol></ol><div class="jg" hidden><small></small><u><i></i></u></div>'; e.firstChild.textContent = this.t; this.L.forEach((x, i) => { if (i > this.i + 1) return; const l = document.createElement('li'); l.textContent = x.n; l.className = x.k ? 'ok' : i === this.i ? 'la' : 'ap'; e.children[1].append(l); }); this.j = e.lastChild; }
  /** Étape suivante (ou précise), avec un objectif sur la carte si on en donne un. */
  va(i, obj) { for (let k = 0; k < i; k++) this.L[k].k = 1; this.i = i; this.montre(); this.g.obj = obj || null; this.e.classList.remove('neuf'); void this.e.offsetWidth; this.e.classList.add('neuf'); this.g.snd.tone(660, .12, .06, 'triangle', { to: 880 }); }
  dit(t) { this.L[this.i].n = t; this.montre(); }
  jauge(nom, k, c) { this.j.hidden = k == null; if (k == null) return; this.j.firstChild.textContent = nom; const b = this.j.lastChild.firstChild; b.style.width = (clamp(k) * 100).toFixed(1) + '%'; b.style.background = c || ''; }
  fin() { this.e.hidden = true; this.e.innerHTML = ''; }
}
