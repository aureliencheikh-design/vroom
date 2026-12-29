// La radio des chats et des souris : six stations, leurs chansons, deux animateurs, et un cadran qu'on tourne partout dans Paris.
import { clamp, lerp } from './util.js';
const $ = s => document.querySelector(s), R = Math.random, V = 'VROOM', C = 'CHLIBIDI';
/** Les stations, dans l'ordre du cadran. La première laisse la musique du jeu. */
export const STATIONS = [
  { k: 'jeu', nom: 'Musique du jeu', f: 87.6, sous: 'Radio éteinte', p: [] },
  { k: 'rcs', nom: 'Radio Chats & Souris', f: 88.9, sous: 'Raoul et Mimolette', p: ['rcs1', 'rcs2', 'rcs3'], anime: 1 },
  { k: 'gout', nom: 'Gouttière FM', f: 93.7, sous: 'Rap de toit', p: ['rap1', 'rap2'] },
  { k: 'croq', nom: 'Disco Croquette', f: 97.4, sous: 'La gamelle est pleine', p: ['dis1', 'dis2'] },
  { k: 'club', nom: 'Souris Club', f: 101.9, sous: 'Le chat dort', p: ['clu1', 'clu2'] },
  { k: 'acc', nom: 'Accordéon Griffé', f: 105.5, sous: 'Bal de gouttière', p: ['acc1', 'acc2'] },
  { k: 'lou', nom: 'Ronron Lounge', f: 107.3, sous: 'Ne bougez plus', p: ['lou1', 'lou2'] }];
/** Les chansons : titre, interprète, durée utile en secondes. */
export const CHANSONS = {
  rcs1: ['Miaou la gouttière', 'Édith Griaf', 85.55], rcs2: ['Tu m’auras pas', 'Mimi et le Gros', 85.55], rcs3: ['Ronron toute la nuit', 'Les Moustaches Masquées', 85.19],
  rap1: ['Dix-neuvième griffe', 'MC Gouttière', 82.94], rap2: ['Croquettes premium', 'Tonton Moustache', 88.35],
  dis1: ['Gamelle Fever', 'Les Bee Griffes', 84.64], dis2: ['Canapé neuf', 'La Féline Électrique', 85.39],
  clu1: ['Fromage', 'DJ Raclette', 87.64], clu2: ['Petit trou dans le mur', 'DJ Souricette', 84.85],
  acc1: ['La valse des poubelles', 'Dédé le Matou', 84.85], acc2: ['Rue Archereau', 'Djangriffe', 88.35],
  lou1: ['Sieste de 14 h à 19 h', 'Lo-Félin', 84.64], lou2: ['Pluie sur le zinc', 'Lo-Félin', 85.13] };
/** Ce que Raoul et Mimolette racontent entre deux chansons. */
const ANTENNE = [
  [['RAOUL', 'Radio Chats et Souris, quatre-vingt-huit neuf. La seule radio où l’animateur a promis de ne pas manger l’animatrice.'], ['MIMOLETTE', 'Par écrit. Devant notaire. Avec un chien comme témoin.']],
  [['RAOUL', 'La météo. Soleil sur le rebord de la fenêtre, de quatorze heures à quatorze heures dix.'], ['MIMOLETTE', 'Prévoyez de vous décaler toutes les trois minutes.']],
  [['MIMOLETTE', 'Info trafic. Un aspirateur roule à contresens dans le couloir.'], ['RAOUL', 'Montez sur un meuble, et attendez la fin.']],
  [['RAOUL', 'L’horoscope. Scottish Fold : aujourd’hui, vous ferez la tête.'], ['MIMOLETTE', 'Comme hier.'], ['RAOUL', 'Et comme demain. Les astres sont formels.']],
  [['MIMOLETTE', 'Le grand jeu de l’antenne ! Qui a cassé le vase ?'], ['RAOUL', 'Le vent.'], ['MIMOLETTE', 'Bonne réponse ! Vous gagnez un autre vase !']],
  [['RAOUL', 'Cette émission vous est offerte par les Croquettes Raoul. Croquettes Raoul : c’est pas bon, mais c’est l’heure.']],
  [['MIMOLETTE', 'À louer : trou dans le mur, rue de Flandre. Deux centimètres carrés, vue sur frigo.'], ['RAOUL', 'Je peux visiter ?'], ['MIMOLETTE', 'Non.']],
  [['RAOUL', 'Un auditeur demande si je ronronne à l’antenne.'], ['MIMOLETTE', 'C’est la climatisation.'], ['RAOUL', 'On n’a pas la climatisation.']],
  [['MIMOLETTE', 'La Bourse. Le gruyère monte, la croquette stagne.'], ['RAOUL', 'Et le thon ?'], ['MIMOLETTE', 'Le thon est en boîte.']],
  [['RAOUL', 'Il est l’heure de manger.'], ['MIMOLETTE', 'Tu as mangé il y a six minutes.'], ['RAOUL', 'C’était un autre moi.']],
  [['MIMOLETTE', 'Culture. Ce soir, à la fenêtre du salon : le rideau.'], ['RAOUL', 'J’ai pleuré. Ensuite, j’ai grimpé.']],
  [['RAOUL', 'Petite annonce. Perdues : deux chattes grises, quartier Archereau. L’une fait la tête.'], ['MIMOLETTE', 'Et l’autre fait la fête. Tenez bon, les filles !']],
  [['RAOUL', 'Sport. Course du couloir, trois heures du matin. Douze allers-retours, aucune raison.'], ['MIMOLETTE', 'Un record de la discipline.']],
  [['MIMOLETTE', 'Le conseil beauté. Pour déposer vos poils, préférez un manteau noir.'], ['RAOUL', 'On est gris. Ça marche sur tout.']]];
/** Les flashs : ce que les deux chattes viennent de faire passe à la radio. */
const FLASH = {
  casse: [['MIMOLETTE', 'Flash info ! Une tasse vient de tomber. La gravité nie toute responsabilité.'], ['RAOUL', 'On recherche deux suspectes grises. Très grises.']],
  vol: [['RAOUL', 'Flash info ! Vol de nourriture en terrasse. Le client avait des frites. Il a des regrets.'], ['MIMOLETTE', 'Toutes nos pensées vont aux frites.']],
  griffe: [['MIMOLETTE', 'Flash info ! Un mollet a été griffé en pleine rue.'], ['RAOUL', 'Le mollet l’avait cherché. Il dépassait.']],
  pipi: [['RAOUL', 'Flash info ! Un coin de rue vient de changer de propriétaire. C’est signé.'], ['MIMOLETTE', 'C’est même encore humide.']],
  caca: [['MIMOLETTE', 'Flash info ! Une œuvre d’art a été déposée sur la voie publique.'], ['RAOUL', 'L’artiste a gratté autour, puis s’est enfuie en courant.']],
  chien: [['MIMOLETTE', 'Flash info ! Un chien a couru derrière deux chattes.'], ['RAOUL', 'Il a perdu. Il dit qu’il a glissé.']],
  bain: [['RAOUL', 'Flash info ! Une chatte s’est jetée à l’eau. Volontairement.'], ['MIMOLETTE', 'Elle va bien. Les poissons, un peu moins.']],
  etal: [['RAOUL', 'Flash info ! Un étal de fruits s’est renversé tout seul.'], ['MIMOLETTE', 'Tout seul, avec deux oreilles et des moustaches.']],
  prise: [['MIMOLETTE', 'Flash info ! Une chatte a été attrapée, câlinée, puis relâchée.'], ['RAOUL', 'La honte. On est avec toi, camarade.']],
  seme: [['RAOUL', 'Flash info ! Des humains ont poursuivi une chatte. Ils ont maintenant un point de côté.'], ['MIMOLETTE', 'Rien ne sert de courir. Surtout sur deux pattes.']],
  taxi: [['MIMOLETTE', 'Flash info ! Une voiture roule avec une chatte sur le toit.'], ['RAOUL', 'Elle n’a pas payé. Elle a miaulé, c’est pareil.']],
  bagarre: [['RAOUL', 'Flash info ! Vroom et Chlibidi se sont encore battues.'], ['MIMOLETTE', 'Score du match : beaucoup de poils partout.']] };
/** Ce qu'en pensent les deux chattes quand on change de station. */
const AVIS = {
  jeu: [[V, 'Le silence. Mon morceau préféré.']], rcs: [[C, 'Monte le son !'], [V, 'Ils parlent trop. Surtout la souris.']], gout: [[V, 'Ça, c’est de la musique. Ça boude en rythme.']],
  croq: [[C, 'Du disco ! Regarde mes hanches !'], [V, 'J’ai vu. Je ne peux plus l’oublier.']], club: [[V, 'Il n’y a que du boum.'], [C, 'C’est le principe, mamie !']], acc: [[V, 'De l’accordéon. Il ne manque que le béret.'], [C, 'Et la baguette. J’ai faim.']], lou: [[C, 'Ça donne envie de dormir.'], [V, 'Enfin une radio qui me comprend.']] };
const MUET = ['titre', 'grotte', 'club', 'fin', 'sieste', 'calme'];
export class Radio {
  constructor(g) {
    this.g = g; g.radio = this; g.snd.radio = this; this.E = {}; this.sig = 1; this.buf = new Map(); this.dit = new Set(); this.att = []; this.dernier = -99; this.i = 0; delete g.opt.poste; this.pr = -1;
    const e = this.el = document.createElement('div'); e.id = 'poste'; e.setAttribute('aria-live', 'polite'); e.innerHTML = '<div class="cad"><i></i></div><b></b><span></span><p></p>'; document.body.append(e); for (const s of STATIONS.slice(1)) { const m = document.createElement('u'); m.style.left = this.x(s.f) + '%'; e.firstChild.prepend(m); }
  }
  x(f) { return (f - 87) / 21 * 100; }
  get st() { return STATIONS[this.i]; }
  /** La radio joue-t-elle en ce moment ? Certaines scènes gardent la musique du jeu. */
  get libre() { const g = this.g; return !!this.scene || (g.state !== 'title' && g.state !== 'home' && !MUET.includes(g.snd.mood) && !g.manif && !g.L?.inn && (g.L?.name !== 'appart' || this.nee)); }
  bus() {
    if (this.o) return this.o; const s = this.g.snd, c = s.ctx, o = this.o = c.createGain(), lp = this.lp = c.createBiquadFilter(), hp = this.hp = c.createBiquadFilter(), n = c.createBufferSource(), bp = c.createBiquadFilter(), ng = this.ng = c.createGain(); lp.type = 'lowpass'; lp.frequency.value = 20000; hp.type = 'highpass'; hp.frequency.value = 20; o.gain.value = .6; this.vo = c.createGain(); this.vo.gain.value = 1.5; const vh = c.createBiquadFilter(); vh.type = 'highpass'; vh.frequency.value = 210; this.vo.connect(vh).connect(lp);
    o.connect(lp).connect(hp).connect(s.mlp); n.buffer = s.nb; n.loop = true; bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = .35; ng.gain.value = 0; n.connect(bp).connect(ng).connect(s.mlp); n.start(); return o; }
  /** La qualité de réception, de 0 (du sable) à 1 (clair). */
  /** Chaque niveau commence radio éteinte : elle ne joue que si on l'allume soi-même (N). */
  range() { this.i = 0; this.scene = 0; this.boutons?.(); }
  /** Avant d'avoir trouvé l'antenne : Radio Chats & Souris est réglée, mais on n'entend que du sable. */
  essai() { this.nee = 0; this.i = 1; this.coupe(.1); this.signal(.12); }
  signal(s) { this.sig = clamp(s); if (!this.g.snd.on) return; this.scene = 1; this.bus(); const t = this.g.snd.ctx.currentTime, k = this.sig; this.lp.frequency.setTargetAtTime(lerp(600, 20000, k * k * k), t, .12); this.hp.frequency.setTargetAtTime(lerp(1100, 20, Math.min(1, k * 1.15)), t, .12); this.o.gain.setTargetAtTime(k * k, t, .12); this.ng.gain.setTargetAtTime((1 - k) * .13, t, .12); }
  net() { this.sig = 1; if (!this.o) return; const t = this.g.snd.ctx.currentTime; this.lp.frequency.setTargetAtTime(20000, t, .1); this.hp.frequency.setTargetAtTime(20, t, .1); this.o.gain.setTargetAtTime(.6, t, .1); this.ng.gain.setTargetAtTime(0, t, .08); }
  async son(n) { let p = this.buf.get(n); if (!p) { const c = this.g.snd.ctx; p = fetch(`assets/son/${n}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => c.decodeAudioData(b)).catch(e => { console.warn('radio', n, e.message); return null; }); this.buf.set(n, p); for (const k of this.buf.keys()) if (this.buf.size > 2 && k !== n && k !== this.ec?.n) this.buf.delete(k); } return p; }
  coupe(f = .25) { const e = this.ec; if (!e) return; this.ec = null; const c = this.g.snd.ctx, t = c.currentTime; if (e.s) { e.g.gain.cancelScheduledValues(t); e.g.gain.setTargetAtTime(0, t, f / 3); try { e.s.stop(t + f * 1.5); } catch { } } for (const s of e.v) try { s.stop(); } catch { } if (this.dire) { this.dire = null; this.bulle(''); } }
  /** Où en est le programme d'une station : il tourne même quand on n'écoute pas. */
  prog(s, now) { const e = this.E[s.k] ||= { i: R() * s.p.length | 0, t0: now - R() * 25 }; let d; while (now - e.t0 > (d = CHANSONS[s.p[e.i]][2]) - .2) { e.t0 += d; e.i = (e.i + 1) % s.p.length; e.neuf = 1; } return e; }
  /** Appelée cinq fois par seconde par le son. Renvoie vrai quand la radio remplace la musique du jeu. */
  tic() {
    const s = this.st, snd = this.g.snd, c = snd.ctx; if (!s.p.length || !this.libre) { if (this.ec) this.coupe(1.2); this.sable(0); return false; }
    this.bus(); const now = c.currentTime, e = this.prog(s, now), n = s.p[e.i]; if (!this.ec || this.ec.n !== n || this.ec.k !== s.k) { const suite = this.ec?.k === s.k; this.coupe(suite ? 1 : .2); this.lance(s, e, n, suite); }
    this.flash(now); return true;
  }
  sable(k) { if (this.ng && !this.scene) this.ng.gain.setTargetAtTime(k, this.g.snd.ctx.currentTime, .05); }
  lance(s, e, n, suite) {
    const snd = this.g.snd, c = snd.ctx, me = this.ec = { n, k: s.k, v: [] }; this.son(n).then(b => { if (this.ec !== me) return; if (!b) { if (s.p.length > 1) { s.p = s.p.filter(x => x !== n); delete this.E[s.k]; this.ec = null; } return; } const S = c.createBufferSource(), G = c.createGain(), at = Math.max(0, c.currentTime - e.t0), frais = at < 1.5; S.buffer = b; G.gain.value = 0; S.connect(G).connect(this.o); S.start(0, Math.min(at, Math.max(0, b.duration - .5))); me.s = S; me.g = G; G.gain.setTargetAtTime(1, c.currentTime, suite ? .3 : .12); if (suite || frais) this.titre();
      if (s.anime && frais && !this.scene) this.cause(this.att.shift() || this.pioche(), 1.2); });
  }
  pioche() { let L = ANTENNE.filter(a => !this.dit.has(a)); if (!L.length) { this.dit.clear(); L = ANTENNE; } const a = L[this.dit.size ? R() * L.length | 0 : 0]; this.dit.add(a); return a; }
  /** Les animateurs parlent par-dessus la chanson, qui baisse le temps de les laisser finir. */
  cause(L, d = 0) {
    const snd = this.g.snd, c = snd.ctx, me = this.ec; if (!me || this.dire) return false; const D = L.map(([w, t]) => snd.parole(t, w === 'RAOUL' ? 'r0' : 'r1', { muet: 1 })); if (D.some(x => !x)) return false; const jeton = this.dire = {}; me.g?.gain.setTargetAtTime(.2, c.currentTime + d * .6, .25); let t = d;
    L.forEach(([w, x], i) => { this.g.wait(t).then(() => { if (this.dire !== jeton || this.ec !== me) return; snd.parole(x, w === 'RAOUL' ? 'r0' : 'r1', { vol: 1, out: this.vo, src: q => me.v.push(q) }); this.bulle(x, w); }); t += D[i] + .22; });
    this.g.wait(t).then(() => { if (this.dire !== jeton) return; this.dire = null; this.bulle(''); if (this.ec === me) me.g?.gain.setTargetAtTime(1, c.currentTime, .5); }); return true;
  }
  /** Une bêtise vient d'arriver : elle passera à l'antenne. */
  nouvelle(k) { const f = FLASH[k]; if (!f || (this.vus ||= {})[k] > this.g.time - 420) return; this.vus[k] = this.g.time; if (this.att.length < 2) this.att.push(f); this.qd = this.g.time + 5 + R() * 4; }
  flash(now) { const g = this.g; if (!this.st.anime || this.scene || !this.att.length || g.time < this.qd || g.time - this.dernier < 75 || g.inCine || g.bk || g.barkQ.length || this.dire || !this.ec?.g || CHANSONS[this.ec.n][2] - (now - this.E.rcs.t0) < 16) return; const f = this.att[0]; if (this.cause(f, .7)) { [0, .1, .2, .34].forEach((d, i) => g.snd.tone([880, 1108, 1318, 1760][i], .22, .05, 'square', { t: now + d, lp: 3000, out: this.vo })); } this.att.shift(); this.dernier = g.time; }
  titre() { const s = this.st, n = this.ec && CHANSONS[this.ec.n]; this.montre(n ? `« ${n[0]} », ${n[1]}` : s.sous, 5); }
  montre(t, d = 5) { const e = this.el, s = this.st; e.querySelector('.cad i').style.left = this.x(s.f) + '%'; e.children[1].textContent = s.p.length ? `${String(s.f.toFixed(1)).replace('.', ',')}  ${s.nom}` : s.nom; e.children[2].textContent = t; e.classList.add('on'); clearTimeout(this.tm); this.tm = setTimeout(() => { if (!this.dire) e.classList.remove('on'); }, d * 1000); }
  bulle(t, w) { const p = this.el.lastChild; p.textContent = t ? `${w === 'RAOUL' ? 'Raoul' : 'Mimolette'} : ${t.replace(/\|/g, ' ')}` : ''; if (t) this.el.classList.add('on'); else { clearTimeout(this.tm); this.tm = setTimeout(() => { if (!this.dire) this.el.classList.remove('on'); }, 900); } }
  /** Passe à la station suivante (ou à une station donnée). */
  change(k) {
    const g = this.g, L = g.L; if (L?.name === 'appart' && !this.nee) { g.hint('Pas encore de radio ici. Il va falloir en réveiller une.', 4); return; }
    this.i = k === undefined ? (this.i + 1) % STATIONS.length : Math.max(0, STATIONS.findIndex(s => s.k === k)); this.scene = 0; if (g.snd.on) { this.bus(); this.net(); this.coupe(.12); const t = g.snd.ctx.currentTime; if (this.st.p.length) { this.ng.gain.setValueAtTime(.12, t); this.ng.gain.setTargetAtTime(0, t + .22, .07); } g.snd.tone(1900, .03, .05, 'square', { lp: 4000 }); }
    if (!this.libre && this.st.p.length) this.montre(MUET.includes(g.snd.mood) || g.L?.inn ? 'Ça ne capte pas ici. Elle revient dehors.' : this.st.sous, 4); else this.montre(this.st.sous, 6); this.boutons?.(); const st = this.st; g.wait(1.3).then(() => { if (this.st !== st) return; if (st.p.length && this.libre) this.titre(); const a = AVIS[st.k]; if (a && !g.inCine && !g.barkQ.length && !g.bk && !(this.av ||= {})[st.k]) { this.av[st.k] = 1; for (const [w, x] of a) g.bark(w, x); } });
  }
  /** La naissance de la radio, dans l'appartement : l'antenne accroche enfin quelque chose. */
  async naissance() {
    const g = this.g; this.i = 1; this.signal(.15); await g.wait(.7); this.coupe(.3); this.signal(.75); this.ng?.gain.setTargetAtTime(.012, g.snd.ctx.currentTime, .2);
    await g.say([['RAOUL', 'Allô ? Est-ce que ça gratte ? Ça gratte.'], ['MIMOLETTE', 'On est à l’antenne, Raoul.'], ['RAOUL', 'Bonsoir Paris ! Ici Radio Chats et Souris ! La seule radio où j’ai promis de ne pas manger l’animatrice.'], ['MIMOLETTE', 'Par écrit !'], ['RAOUL', 'Et on commence avec une chanson pour toutes celles qui viennent d’emménager.']], { noCam: 1 });
    this.nee = 1; this.scene = 0; this.net(); if (g.snd.on) { this.E.rcs = { i: 0, t0: g.snd.ctx.currentTime }; this.dit.add(ANTENNE[0]); } this.montre('« Miaou la gouttière », Édith Griaf', 6);
  }
}
