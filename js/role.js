// À qui le tour : dit, à chaque étape, laquelle des deux chattes doit agir, et pourquoi elle.
const $ = s => document.querySelector(s), v = 'vroom', c = 'chlibidi', d = 'duo', VR = 'VROOM', CH = 'CHLIBIDI', TOUCH = matchMedia('(pointer:coarse)').matches;
/** Les petites quêtes de Paris : la vedette, la raison, et ce qu'elle dit en partant. */
export const PETITES = {
  pigeons: [c, 'Les pigeons, c’est une affaire personnelle', [CH, 'Les pigeons, c’est personnel. Je m’en charge.']],
  course: [c, 'C’est elle la plus rapide', [CH, 'Une course ? Regarde bien, tu ne verras que ma queue.']],
  faim: [v, 'Personne ne trouve à manger comme elle', [VR, 'À manger ? Laisse faire la professionnelle.']],
  perdu: [v, 'C’est elle qui a le meilleur nez', [VR, 'Perdu ? Rien n’est perdu, avec mon nez.']],
  chaton: [c, 'Elle seule saute assez haut, et elle est plus douce', [CH, 'C’est haut, et il est tout petit. J’y vais.']] };
/** Les grandes missions, étape par étape (et, si besoin, selon la partie en cours). */
const COUPS = {
  sardine: [[c, 'La plus discrète repère les vendeurs'], [d, 'On choisit le plan'], S => S.plan === 2 ? [c, 'Elle vole pendant que Vroom fait la mignonne'] : [v, 'Quatre kilos de poisson : il faut du muscle'], [d, 'Celle qui est poursuivie lance le bar à l’autre'], [d, 'On partage']],
  pirate: [[v, 'Ses oreilles pliées entendent tout, dit-elle'], [c, 'C’est elle qui grimpe'], [c, 'Sur les toits, elle est chez elle'], [d, 'À vous l’antenne']],
  debat: [[c, 'La plus discrète passe par les coulisses'], [c, 'Elle a la patte légère'], [v, 'Elle a des choses à dire'], [d, 'On file']],
  musee: [[c, 'La plus fine passe entre les rayons'], [v, 'Il faut du poids sur la dalle'], [c, 'Elle seule passe sous la grille'], [c, 'Vroom tient la grille, elle vole le poisson'], [c, 'Elle court vers la sortie']] };
const pres = (g, p, r) => p && Math.hypot(p.x - g.cat.pos.x, p.z - g.cat.pos.z) < r;
const RECIT = {
  wake: [v, 'Elle vient de se réveiller'], out: [d, 'La cascade est coupée'], temple: [d, 'On cherche de l’aide là-haut'], back: [d, 'La Sibylle a dit : ensemble'], fence: [d, 'À deux, le grillage cède'], tunnel: [d, 'On suit les rails'], club: [d, 'On suit la musique'],
  dance: [c, 'Vroom l’a dit au DJ : elle danse très bien'], exit: [d, 'La grille est levée'], ave: [d, 'On traverse ensemble'], street: [d, 'La maison est au bout'],
  valve: g => { const o = g.gro?.ou ?? 0; return !g.F.mani0 ? [c, 'Elle seule saute jusqu’à la roue'] : o === 1 || o === 3 ? [c, 'Elle remonte la manivelle jusqu’à la roue'] : o === 2 ? [v, 'Elle porte la manivelle, sans courir'] : [v, 'Son nez retrouve la manivelle']; },
  three: g => { const F = g.F, L = g.L;
    if (g.et?.t === 'Le nom') return [c, 'Corbac en veut à celle qui a pris la médaille'];
    if (!F.med && pres(g, L.crowFoot, 16)) return L.crowAway?.() ? [c, 'Elle grimpe au nid pendant que Vroom occupe Corbac'] : [v, 'Elle flatte Corbac pour le faire descendre'];
    if (!F.aff && pres(g, L.gui, 16)) return !F.trunk ? [v, 'Elle seule est assez lourde pour pousser la malle'] : F.rideau ? [d, 'Il y a quelque chose au fond de la scène'] : L.corde?.() === 2 ? [v, 'La dernière corde demande un contrepoids'] : [c, 'Elle tire les deux premières cordes'];
    if (!F.foul && pres(g, L.rosa, 18)) return L.rosaMode?.() === 'charm' ? [c, 'Elle file au comptoir pendant que Vroom occupe le serveur'] : [v, 'Personne ne résiste à ses roulades'];
    return [d, 'Trois souvenirs, dans l’ordre que tu veux']; },
  dog: g => g.F.dogSeen ? [c, 'Elle seule atteint le pot de fleurs'] : [d, 'Un gros chien garde le passage'],
  bridge: g => g.F.holding ? [c, 'Elle traverse pendant que Vroom tient le levier'] : [v, 'Il faut du poids pour tenir le levier'],
  door: g => g.F.inter ? [d, 'Miaulez l’une après l’autre, très fort'] : [d, 'Chlibidi grimpe sur le dos de Vroom'] };
const SALON = t => /cartons/.test(t) ? [d, 'Robert les porte toutes les deux'] : /antenne/.test(t) ? [c, 'Elle seule grimpe sur le frigo'] : /drapeaux/.test(t) ? [v, 'C’est la guerre, et c’est son salon'] : [d, 'Pour une fois, elles sont d’accord'];
const MANIF = S => S.ph === 1 ? [d, 'On va parler à Nadia'] : S.ph === 2 ? S.porte ? [c, 'Elle rapporte le mégaphone'] : [c, 'Elle grimpe sur le toit du camion'] : S.ph === 3 ? [d, 'Chlibidi fait les yeux doux, Vroom mord les mollets'] : S.ph === 4 ? [d, 'Il faut deux chattes endormies sur ce banc'] : S.but ? [d, 'Vite, rattrapez-les'] : null;

export class Tour {
  constructor(g) { this.g = g; this.t = 0; this.k = ''; }
  /** [vroom | chlibidi | duo, raison], ou rien quand il n'y a pas de mission. */
  qui() {
    const g = this.g, L = g.L; if (!L || g.state !== 'play') return null; if (g.manif) return MANIF(g.manif);
    if (g.coup) { const T = COUPS[g.coup.q?.id], x = T && g.coup.et && !g.coup.et.e.hidden && T[g.coup.et.i]; return typeof x === 'function' ? x(g.coup) : x || null; }
    if (L.name === 'monde') { const p = g.mission && PETITES[g.mission.q?.t]; return p ? p.slice(0, 2) : null; }
    if (L.name === 'appart') return $('#goal').hidden ? null : SALON($('#goalT').textContent);
    const x = RECIT[g.goalK]; return typeof x === 'function' ? x(g) : x || null;
  }
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = .2; const g = this.g, e = $('#tour'), q = this.qui(); if (!q) { if (!e.hidden) e.hidden = true; this.k = ''; return; } if (g.inCine) return;
    const autre = q[0] !== d && q[0] !== g.active, k = q[0] + q[1], K = k + autre + g.pad.on; if (this.K === K && !e.hidden) return; this.K = K; e.hidden = false; const [i, b, s, m] = e.children;
    b.textContent = q[0] === v ? 'À Vroom' : q[0] === c ? 'À Chlibidi' : 'Toutes les deux'; s.textContent = q[1]; const n = q[0] === v ? 'Vroom' : 'Chlibidi'; m.innerHTML = !autre || !g.switchOk || g.noSwap ? '' : TOUCH ? `Touche les portraits pour jouer ${n}` : `<kbd>${g.pad.on ? 'Y' : 'Tab'}</kbd> pour jouer ${n}`;
    e.className = q[0] === v ? 'v' : q[0] === c ? 'c' : 'd'; e.classList.toggle('autre', autre); if (k !== this.k) { this.k = k; void e.offsetWidth; e.classList.add('neuf'); g.snd.tone(q[0] === v ? 494 : 659, .14, .05, 'triangle', { to: q[0] === v ? 587 : 784 }); }
  }
}
